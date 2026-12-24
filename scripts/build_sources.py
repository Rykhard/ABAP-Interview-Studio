"""Index teaching references by topic and link them back to the material they support."""
import re


def atlas_references(visuals, questions, selection):
    """Resolve each illustration's reading list from its own question references."""
    expected = {visual['id'] for visual in visuals}
    if set(selection) != expected:
        raise ValueError(f'Atlas selection differs from the catalogue: {sorted(expected ^ set(selection))}')

    result = {}
    for visual in visuals:
        key = visual['id']
        titles = selection[key]
        if not isinstance(titles, list) or not 1 <= len(titles) <= 3:
            raise ValueError(f'{key} needs one to three sources')
        sources = {}
        for ident in visual['questions']:
            for ref in questions[ident]['references']:
                title, url = ref['title'], ref['url']
                if title in titles and sources.setdefault(title, url) != url:
                    raise ValueError(f'{key} has an ambiguous source title: {title}')
        for title in titles:
            if title not in sources:
                raise ValueError(f'{key} has no linked question citing {title}')
        if len({sources[title] for title in titles}) != len(titles):
            raise ValueError(f'{key} repeats a source')
        result[key] = [{'title': title, 'url': sources[title]} for title in titles]
    return result


def heading_anchor(title):
    """Match the GitHub anchors used by the plain-text headings in these guides."""
    return re.sub(r'[^\w -]', '', title).lower().replace(' ', '-')


def question_path(module, question):
    anchor = heading_anchor(question['id'] + ' ' + question['question'])
    return f"../topics/{module['id']}.md#{anchor}"


def link(label, target):
    text = label.replace('|', r'\|').replace('[', r'\[').replace(']', r'\]')
    return f'[{text}]({target})'


def add_source(section, source, citation):
    _, citations = section.setdefault(source['url'], (source['title'], []))
    if citation not in citations:
        citations.append(citation)


def write_sources(root, modules, topics, examples, lessons):
    """Return the number of distinct URLs, even when a source spans topics."""
    sections = {topic['title']: {} for topic in topics}
    subject = {ident: topic['title'] for topic in topics for group in topic['sections']
               for ident in group['questionIds']}
    for module in modules:
        for question in module['questions']:
            ident = question['id']
            citation = link(ident, question_path(module, question))
            for source in question.get('references', []):
                add_source(sections[subject[ident]], source, citation)

    for items, kind, guide in ((examples, 'Code', 'Code_Examples'), (lessons, 'Lesson', 'Guided_Lessons')):
        for item in items:
            target = f"../study/{guide}.md#{heading_anchor(item['title'])}"
            citation = link(f"{kind} · {item['title']}", target)
            for title in dict.fromkeys(subject[ident] for ident in item['questions']):
                for source in item['references']:
                    add_source(sections[title], source, citation)

    used = {url for section in sections.values() for url in section}
    extra = {}
    for module in modules:
        for source in module['sources']:
            if source['url'] not in used:
                citation = link(module['title'], f"../topics/{module['id']}.md")
                add_source(extra, source, citation)
    if extra:
        sections['Further reading'] = extra
    distinct = len(used) + len(extra)
    lines = [
        '# Study sources by topic', '',
        f'The library uses **{distinct} distinct source URLs**. Choose a topic, then open a source or '
        'follow a question ID, example or lesson to see how it is used. A shared document appears '
        'once in each relevant section.', '',
        '[Study library](../README.md) · [Question map](../study/Topic_Map.md) · '
        '[Content review](Study_Review_2026_12.md) · [Interview tools](../docs/Interview_Tools.md)', '',
        'Check the applicable SAP product, edition and release. A classic ABAP example does not '
        'establish cloud availability. Some SAP Notes require a customer login. This register '
        'does not claim full-text access to restricted material.', '',
        '| Section | Sources |', '| --- | ---: |',
    ]
    for title, section in sections.items():
        lines.append(f"| {link(title, '#' + heading_anchor(title))} | {len(section)} |")
    for title, section in sections.items():
        lines.extend(['', f'## {title}', ''])
        if section:
            lines.extend(['| Source | Used in |', '| --- | --- |'])
            for url, (name, citations) in sorted(section.items(), key=lambda row: row[1][0].casefold()):
                lines.append(f"| {link(name, url)} | {' · '.join(citations)} |")
        else:
            lines.append('Use examples from your own experience for these questions.')
        lines.extend(['', '[Back to sections](#study-sources-by-topic)'])
    (root / 'review/Sources.md').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    return distinct
