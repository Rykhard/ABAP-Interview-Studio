"""Assemble the two optional offline tools from the same reviewed source data as the library."""
import json
import re
from pathlib import Path

GROUPS = ('tables', 'records', 'strings', 'rules', 'aggregates', 'joins', 'sql', 'eml')
SCALARS = ('string', 'i', 'abap_bool')
EXERCISE_TEXT = {'title', 'task', 'hint', 'why', 'probe'}
IDENTIFIER = re.compile(r'[a-z][a-z0-9_]{0,29}')


def require(condition, context):
    if not condition:
        raise ValueError(f'Invalid learning tool data: {context}')


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def bilingual(item, keys, context):
    for locale in ('en', 'ru'):
        text = item.get(locale)
        require(isinstance(text, dict) and set(text) == keys, f'{context} {locale} fields')
        require(all(isinstance(value, str) and value == value.strip() and value and '\n' not in value
                    for value in text.values()), f'{context} {locale} text')
        if locale == 'ru':
            require(all(re.search('[А-Яа-яЁё]', value) for value in text.values()), f'{context} missing RU text')
        else:
            require(not any(re.search('[А-Яа-яЁё]', value) for value in text.values()), f'{context} mixed EN fields')
        require(text['probe'].endswith('?'), f'{context} probe')


def validate_value(value, name, types, key):
    if name.endswith('[]'):
        require(isinstance(value, list) and len(value) <= 1024, key)
        for row in value:
            validate_value(row, name[:-2], types, key)
    elif name == 'i':
        require(type(value) is int and -2**31 <= value < 2**31, key)
    elif name == 'string':
        require(type(value) is str and len(value) <= 8192, key)
    elif name == 'abap_bool':
        require(type(value) is bool, key)
    else:
        require(name in types and isinstance(value, dict) and value.keys() == types[name].keys(), key)
        for field, component in types[name].items():
            validate_value(value[field], component, types, key)


def exercises(root, questions):
    result = []
    ids = set()
    for group in GROUPS:
        for item in read(root / 'content/coding' / f'{group}.json'):
            key = item['id']
            require(re.fullmatch(r'[A-Z]{2,4}-\d\d', key) and key not in ids, key)
            ids.add(key)
            require(set(item) - {'types'} == {'id', 'group', 'level', 'minutes', 'related', 'en', 'ru',
                                               'inputs', 'output', 'solution', 'cases'}, key)
            require(item['group'] == group and item['level'] in ('core', 'applied', 'advanced'), key)
            require(type(item['minutes']) is int and 3 <= item['minutes'] <= 25, key)
            require(1 <= len(item['related']) <= 3 and set(item['related']) <= questions.keys(), key)
            require(len(set(item['related'])) == len(item['related']), key + ' duplicate related card')
            bilingual(item, EXERCISE_TEXT, key)
            types = item.get('types', {})
            for name, fields in types.items():
                require(IDENTIFIER.fullmatch(name) and name.startswith('ty_') and fields, key)
                for field, component in fields.items():
                    require(IDENTIFIER.fullmatch(field) and component in SCALARS, key)
            require(item['inputs'] and 'result' not in item['inputs'], key)
            for name, kind in {**item['inputs'], 'result': item['output']}.items():
                require(IDENTIFIER.fullmatch(name), key)
                require(kind.removesuffix('[]') in (*SCALARS, *types.keys()), key)
            require(item['solution'].strip().endswith('.') and len(item['solution']) <= 12000, key)
            require(len(item['cases']) >= 5, key)
            unique = set()
            answers = set()
            for case in item['cases']:
                require(set(case) == {'in', 'out'} and case['in'].keys() == item['inputs'].keys(), key)
                unique.add(json.dumps(case['in'], sort_keys=True))
                answers.add(json.dumps(case['out'], sort_keys=True))
                for name, kind in item['inputs'].items():
                    validate_value(case['in'][name], kind, types, key + ' ' + name)
                validate_value(case['out'], item['output'], types, key + ' result')
            require(len(answers) > 1 and len(unique) == len(item['cases']), key + ' varied fixtures')
            result.append(item)
    require(len(ids) >= 100, 'exercise coverage')
    for locale in ('en', 'ru'):
        for field in ('title', 'task'):
            require(len({x[locale][field] for x in result}) == len(ids), f'{locale} unique {field}')
    require(len({x['solution'] for x in result}) == len(ids), 'repeated reference')
    return result


def account_script(root):
    # Defer constructing the catalog sets until a guest explicitly requests a transfer.
    shared = root / 'src/shared'
    schema = (shared / 'account-data.mjs').read_text(encoding='utf-8')
    require(schema.count('export function accountSchema(') == 1, 'account validation contract')
    ids = json.dumps(read(root / 'server/accounts/ids.json'), separators=(',', ':')).replace('<', '\\u003c')
    return '\n'.join([
        schema.replace('export function accountSchema(', 'function accountSchema('),
        'let deviceSchema;',
        'const guestSchema = () => deviceSchema ??= accountSchema(' + ids + ');',
        *((shared / name).read_text(encoding='utf-8') for name in ('sync.js', 'account.js', 'account-panel.js')),
    ])


def page(root, name, title, source_name, data, programs):
    def source(filename):
        folder = 'shared' if filename.startswith(('tools-', 'technical-text.', 'account')) or filename in ('search-terms.js', 'typography.css', 'theme.css') else name
        return (root / 'src' / folder / filename).read_text(encoding='utf-8-sig')

    reading = name == 'interview'
    helpers = ['technical-text.js'] if reading else []
    styles = ['technical-text.css'] if reading else []
    account = account_script(root)
    tool = '\n'.join(source(file) for file in ('search-terms.js', 'tools-common.js', *helpers, *programs))
    script = account + '\nStudioAccount.start(localStorage => {\n' + tool + '\n});'
    css = '\n'.join(source(file) for file in ('typography.css', 'theme.css', 'tools-common.css', *styles, source_name + '.css', 'account.css'))
    require('</script' not in script.lower() and '</style' not in css.lower(), name + ' unsafe embed')
    payload = json.dumps({'page': name, **data}, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    html = (source('tools-template.html')
            .replace('__TOOL_NAME__', name)
            .replace('__PAGE_TITLE__', title)
            .replace('__TOOL_CSS__', css)
            .replace('__PROGRAM__', script)
            .replace('__TOOL_DATA__', payload))
    (root / 'public' / (name + '.html')).write_text(html, encoding='utf-8', newline='\n')


def interview_data(root, topics, russian, en, ru, learning, tasks):
    labels = {item['id']: item['title'] for item in russian['topic-data']}
    fields = ('question', 'answer', 'pitfall', 'followups', 'signals', 'evidence')
    titles, prompts, membership = [], [], {}
    for topic in topics:
        family = topic['id']
        titles.append({'id': family, 'en': topic['title'], 'ru': labels[family]})
        for section in topic['sections']:
            for key in section['questionIds']:
                require(key not in membership, key + ' unique topic')
                membership[key] = family
                item = {'id': key, 'topic': family, 'section': section['id'],
                        'level': learning['questions'][key]['level'].lower(),
                        'senior': en[key]['level'] == 'Senior'}
                if keywords := learning['questions'][key].get('keywords'):
                    item['keywords'] = keywords
                for lang, source in [('en', en), ('ru', ru)]:
                    item[lang] = {k: source[key][k] for k in fields if k in source[key]}
                    require(all(item[lang][k].strip() for k in fields[:3]), key + ' interview text')
                require(item['en'].keys() == item['ru'].keys(), key + ' interview alignment')
                prompts.append(item)
    require(membership.keys() == en.keys() == ru.keys(), 'question coverage')

    rapid = []
    used = set()
    for source in ('foundations', 'platform', 'product', 'interfaces', 'forms', 'cpi', 'iam', 'ai', 'delivery',
                   'core-rap', 'enhancements', 'fiori-practice'):
        for item in read(root / 'content/interview' / f'{source}.json'):
            key = item['questionId']
            require(key in membership and key not in used and en[key].get('references'), key + ' rapid source')
            used.add(key)
            require(set(item) == {'questionId', 'correct', 'ru', 'en'} and type(item['correct']) is bool, key)
            bilingual(item, {'question', 'why', 'probe'}, key)
            require(all(item[lang]['question'].endswith('?') for lang in ('en', 'ru')), key + ' yes/no')
            rapid.append(item)
    for field in ('question', 'why', 'probe'):
        for lang in ('en', 'ru'):
            require(len({x[lang][field] for x in rapid}) == len(rapid), f'{lang} duplicate rapid {field}')
    for family in set(membership.values()):
        items = [q for q in rapid if membership[q['questionId']] == family]
        require(len(items) >= 10 and abs(2 * sum(q['correct'] for q in items) - len(items)) <= 1,
                family + ' rapid coverage and balance')
    short_tasks = [{**{k: task[k] for k in ('id', 'group', 'level', 'minutes', 'related')},
                    **{lang: task[lang]['title'] for lang in ('en', 'ru')}} for task in tasks]
    return {'topics': titles, 'questions': prompts, 'rapid': rapid, 'exercises': short_tasks}


def build_tools(root, modules, russian, topics, learning, quiz_items):
    en = {q['id']: q for m in modules for q in m['questions']}
    ru = {q['id']: q for m in russian['study-data'] for q in m['questions']}
    tasks = exercises(root, en)
    linked = {qid for task in tasks for qid in task['related']}
    related = {key: {'en': en[key]['question'], 'ru': ru[key]['question']} for key in sorted(linked)}
    interview = interview_data(root, topics, russian, en, ru, learning, tasks)
    # The account service accepts only catalog IDs. The server never needs question text.
    ids = {
        'questions': sorted(en),
        'topics': sorted(topic['id'] for topic in topics),
        'quizzes': sorted(item['id'] for item in quiz_items),
        'rapid': sorted(item['questionId'] for item in interview['rapid']),
        'exercises': sorted(task['id'] for task in tasks),
    }
    (root / 'server/accounts/ids.json').write_text(
        json.dumps(ids, indent=2) + '\n', encoding='utf-8', newline='\n')
    page(root, 'coding', 'Live coding', 'live-coding', {'tasks': tasks, 'topics': related},
         ['abap-simulator.js', 'live-coding.js'])
    page(root, 'interview', 'Interviewer', 'interviewer', interview,
         ['interview-planner.js', 'interviewer.js'])
