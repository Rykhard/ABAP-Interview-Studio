"""Assemble the portable pages without rebuilding the printable study material."""
import hashlib
import json
import re
from html import escape
from pathlib import Path

from build_readme import write_readme
from build_sources import heading_anchor, question_path, write_sources
from build_tools import account_script, build_tools
from code_examples import load_examples, write_example_guide
from diagram_assets import build_diagram_assets, diagram_theme_css, pack_diagrams
from guided_lessons import load_lessons, write_lesson_guide
from job_catalog import write_catalog
from reading_index import reading_index
from localization import localized_payloads, read_json
from study_assets import shared_assets
from study_catalog import ordered_modules, catalog
from study_topics import topic_catalog
from theme_visuals import build_dark_visuals


def payload(data):
    """Keep authored text inside its inert HTML data block."""
    return json.dumps(data, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')


def opening_directory(skills, topics, russian):
    """Offer real topic links while the browser is still receiving the question bank."""
    by_id = {topic['id']: topic for topic in topics}
    titles_ru = {topic['id']: topic['title'] for topic in russian}

    def label(en, ru):
        if en == ru:
            return escape(en)
        return f'<span lang="en">{escape(en)}</span><span lang="ru">{escape(ru)}</span>'

    count_label = label('Question count', 'Количество вопросов')
    groups = []
    for number, skill in enumerate(skills, start=1):
        rows = []
        for key in skill['topics']:
            topic = by_id[key]
            count = sum(len(section['questionIds']) for section in topic['sections'])
            title = label(topic['title'], titles_ru[key])
            rows.append(
                f'<li><a class="topic-card" href="#topic={escape(key)}"><strong>{title}</strong>'
                f'<span class="card-count"><span class="sr-only">{count_label} </span>{count}</span>'
                '<span aria-hidden="true">›</span></a></li>'
            )
        groups.append(
            f'<section class="subject-group"><h3><span class="topic-icon" aria-hidden="true">{number:02}</span>'
            f'{label(skill["title"], skill["titleRu"])}</h3>'
            f'<p class="skill-summary">{label(skill["summary"], skill["summaryRu"])}</p>'
            f'<ul class="topic-index">{"".join(rows)}</ul></section>'
        )
    return '\n'.join(groups)


def library_script(root):
    library = root / 'src/library'

    def source(name):
        return (library / name).read_text(encoding='utf-8-sig')

    app = source('studio.js')
    for feature in ('reading', 'search', 'quiz', 'library', 'code', 'motion', 'calm', 'learning', 'navigation'):
        app = app.replace(f'__{feature.upper()}_APP__', source(f'studio-{feature}.js'))
    lessons = source('studio-lessons.js')
    app = app.replace('__LESSON_APP__', lessons) + '\n' + source('studio-language.js')

    # Share a single application across locales. Only presentation strings vary.
    collections = source('studio-collections.js')
    job = """prepareJobAssistant({$,esc,byId,topics,learningLevelOrder,learningLevel,learningLevels,
        learningText,jobCollections,hasSession:()=>!!activeSession,
        startJobPractice(selected,title) {
          storeFilters();mode='train';savedOnly=false;lessonLibrary=false;restoreFilters();
          beginPractice(selected,'recall',title,'job');
        }});"""

    app = app.replace('__COLLECTION_APP__', collections) + '\n' + job

    bootstrap = '\n'.join((
        source('studio-data.js'),
        source('studio-job.js'),
        source('studio-horizon.js'),
        source('studio-scenes.js'),
        source('studio-locale-bootstrap.js'),
        (root / 'src/shared/search-terms.js').read_text(encoding='utf-8'),
        (root / 'src/shared/technical-text.js').read_text(encoding='utf-8'),
    ))
    account = account_script(root)
    app += '\n' + source('studio-personal.js') + '\nmountStudyAccount();'
    return bootstrap + '\n' + account, '{\n' + app + '\n}'


def library_styles(root):
    folder = root / 'src/library/styles'

    def sheets(*names):
        return '\n'.join((folder / f'{name}.css').read_text(encoding='utf-8') for name in names)

    return {
        '__LANGUAGE_CSS__': sheets('language'),
        '__HORIZON_CSS__': '\n'.join((
            (root / 'src/shared/typography.css').read_text(encoding='utf-8'),
            (root / 'src/shared/theme.css').read_text(encoding='utf-8'),
            (root / 'src/shared/technical-text.css').read_text(encoding='utf-8'),
            sheets('horizon', 'reading'),
            (root / 'src/shared/account.css').read_text(encoding='utf-8'),
        )),
        '__MOTION_CSS__': sheets('motion'),
        '__CODE_CSS__': sheets('code-examples'),
        '__USABILITY_CSS__': sheets('usability'),
        '__BASE_CSS__': sheets('base'),
        '__PRACTICE_CSS__': sheets('practice'),
        '__CALM_CSS__': sheets('calm', 'learning', 'job-preparation'),
        '__LIBRARY_CSS__': sheets('library'),
        '__SIMPLIFY_CSS__': '\n'.join((sheets('simplify', 'diagrams'), diagram_theme_css(), sheets('selects'))),
        '__LESSON_CSS__': sheets('lessons', 'scenes'),
    }


def write_studio(root, modules, visual_metadata, quiz_items):
    public = root / 'public'
    write_catalog(root, modules)
    build_dark_visuals(public, visual_metadata)
    diagrams = build_diagram_assets(root, visual_metadata)
    questions = {q['id'] for module in modules for q in module['questions']}
    lessons = load_lessons(root, questions)
    examples = load_examples(root, questions)
    write_lesson_guide(public, lessons)
    write_example_guide(public, examples)

    topics = topic_catalog(modules)
    learning = read_json(root / 'content/curriculum.json')
    russian = localized_payloads(root, modules, topics, examples, lessons, quiz_items, visual_metadata)
    shared, compact, compact_ru = shared_assets({
        'study-data': modules, 'code-data': examples, 'lesson-data': lessons,
    }, russian)
    translations = read_json(root / 'content/ru/ui.json')
    build_tools(root, modules, russian, topics, learning, quiz_items)
    helpers, application = library_script(root)
    template = (root / 'src/library/template.html').read_text(encoding='utf-8-sig')
    values = {
        **library_styles(root),
        '__APP_HELPERS__': helpers,
        '__APP__': application,
        '__OPENING_TOPICS__': opening_directory(learning['skills'], topics, russian['topic-data']),
        '__SHARED_DATA__': payload(shared),
        '__DATA__': payload(compact['study-data']),
        '__TOPICS__': payload(topics),
        '__TRACKS__': payload(catalog(modules)),
        '__LEARNING_DATA__': payload(learning),
        '__READING_DATA__': payload(reading_index(root, modules, topics, learning)),
        '__RU_DATA__': payload(compact_ru),
        '__UI_RU_DATA__': payload(translations),
        '__VISUALS__': payload(visual_metadata),
        '__DIAGRAM_DATA__': payload(pack_diagrams(diagrams)),
        '__CODE_DATA__': payload(compact['code-data']),
        '__LESSON_DATA__': payload(compact['lesson-data']),
        '__QUIZ__': payload(quiz_items),
        '__INTERACTIVE_DATA__': payload({
            'en': read_json(public / 'visuals/interactive-scenes.json'),
            'ru': read_json(root / 'content/ru/interactive-scenes.json'),
        }),
    }
    for token, value in values.items():
        template = template.replace(token, value)
    # A content revision stays stable across repeated builds and preview promotions.
    revision = hashlib.sha256(template.encode('utf-8')).hexdigest()[:16]
    template = template.replace('__LIBRARY_REVISION__', revision, 1)
    if re.search(r'__(?!INSTANCE__)[A-Z][A-Z_]+__', template):
        raise ValueError('Unresolved application template token')
    (public / 'START_HERE.html').write_text(template, encoding='utf-8', newline='\n')
    write_topic_map(public, modules, topics, learning)
    write_readme(root, topics, questions, visual_metadata, quiz_items, lessons, examples)
    return write_sources(public, modules, topics, examples, lessons)


def write_topic_map(root, modules, topics, learning):
    questions = {q['id']: (m, q) for m in modules for q in m['questions']}
    lines = [
        '# Study topic map', '',
        'Choose a subject, then a topic or question. The learning levels describe the task. '
        'Core covers the basics, Applied asks you to use them and Advanced covers complex scenarios. '
        'The interview rubric is separate.', '',
        '| Subject | Jump to a topic |', '| --- | --- |',
    ]
    by_id = {topic['id']: topic for topic in topics}
    ordered = []
    for skill in learning['skills']:
        members = [by_id[key] for key in skill['topics']]
        ordered.extend(members)
        links = [f"[{t['title']}](#{heading_anchor(t['title'])})" for t in members]
        lines.append(f"| {skill['title']} | {' · '.join(links)} |")
    lines.append('')
    for topic in ordered:
        count = sum(len(section['questionIds']) for section in topic['sections'])
        lines.extend([f"## {topic['title']}", '', f"{count} questions. {topic['description']}", ''])
        for section in topic['sections']:
            lines.extend([f"### {section['title']}", '', '| Question | Level |', '| --- | --- |'])
            for ident in section['questionIds']:
                module, question = questions[ident]
                title = ident + ' - ' + question['question']
                label = title.replace('|', r'\|')
                level = learning['questions'][ident]['level']
                lines.append(f"| [{label}]({question_path(module, question)}) | {level} |")
            lines.append('')
    (root / 'study/Topic_Map.md').write_text('\n'.join(lines), encoding='utf-8')


if __name__ == '__main__':
    root = Path(__file__).resolve().parents[1]
    english = root / 'content/en'
    modules = ordered_modules([read_json(path) for path in sorted((english / 'questions').glob('*.json'))])
    visuals = read_json(root / 'public/visuals/catalog.json')
    quizzes = [item for path in sorted((english / 'quiz').glob('*.json')) for item in read_json(path)]
    write_studio(root, modules, visuals, quizzes)
    print(f'Built offline studio: {len(topic_catalog(modules))} topics, '
          f'{sum(len(m["questions"]) for m in modules)} questions, {len(quizzes)} challenges')
