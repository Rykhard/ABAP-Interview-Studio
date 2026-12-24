"""Validate side-by-side comparisons and pick one default partner per question."""
import json
import re
from collections import Counter, defaultdict
from math import log


def reading_index(root, modules, topics, learning):
    data = json.loads((root / 'content/reading.json').read_text(encoding='utf-8'))
    questions = {q['id']: q for module in modules for q in module['questions']}
    sections = {key: group['questionIds'] for topic in topics for group in topic['sections']
                for key in group['questionIds']}
    curated = defaultdict(list)

    def connect(ids):
        if len(set(ids)) != len(ids) or len(ids) < 2 or not set(ids) <= questions.keys():
            raise ValueError(f'Invalid comparison group {ids}')
        for key in ids:
            curated[key].extend(other for other in ids if other != key)

    for cluster in data['links']:
        connect(cluster.split())
    anchors = set()
    for comparison in data['comparisons']:
        ids = comparison['ids']
        if ids[0] in anchors:
            raise ValueError(f'Duplicate comparison {ids[0]}')
        anchors.add(ids[0])
        connect(ids)
        for locale in ('en', 'ru'):
            rows = comparison[locale]
            if len(rows) < 4 or len(rows) != len(comparison['en']):
                raise ValueError(f'Incomplete comparison {ids[0]}')
            for row in rows:
                if len(row) != 3 or not all(isinstance(s, str) and s.strip() and len(s) <= 165 for s in row):
                    raise ValueError(f'Invalid comparison row {row}')
                if locale == 'ru' and not re.search('[а-яА-Я]', row[0]):
                    raise ValueError(f'Missing label translation {row}')
    for path in learning['paths']:
        for key, prerequisites in path.get('prerequisites', {}).items():
            for other in prerequisites:
                connect([key, other])

    # Prefer authored bridges across subjects. Fill remaining places from
    # the same section using distinctive shared words and source documents.
    terms = {}
    frequency = Counter()
    for key, q in questions.items():
        terms[key] = set(re.findall(r'[a-z][a-z0-9_]{2,}', (q['question'] + ' ' + q['answer']).lower()))
        terms[key].update(source['url'] for source in q['references'])
        frequency.update(terms[key])
    weights = {term: log(len(questions) / count) for term, count in frequency.items()}
    partners = {}
    for key in questions:
        def score(other):
            return sum(weights[t] for t in sorted(terms[key] & terms[other]))

        if curated[key]:
            partners[key] = curated[key][0]
            continue
        candidates = [other for other in sections[key] if other != key]
        if not candidates:
            raise ValueError(f'Missing comparison partner for {key}')
        partners[key] = min(candidates, key=lambda other: (-score(other), other))
    return {'comparisonPartners': partners, 'comparisons': data['comparisons']}
