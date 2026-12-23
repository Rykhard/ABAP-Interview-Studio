"""Editorial checks for the two published versions of the study library."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LANGUAGES = {lang: ROOT / 'content' / lang for lang in ('en', 'ru')}


def normalize(text):
    # Keep syntax such as the leading slash in an absolute UI5 binding.
    return ' '.join(text.split()).casefold().rstrip('.?!')


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


class StudyCopyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.questions = {
            lang: [item for path in sorted((folder / 'questions').glob('[0-9][0-9]-*.json'))
                   for item in read(path)['questions']]
            for lang, folder in LANGUAGES.items()
        }

    def test_prompts_and_short_answers_are_distinct(self):
        for lang, questions in self.questions.items():
            self.assertTrue(questions, lang)
            for field in ('question', 'answer'):
                seen = {}
                for item in questions:
                    value = normalize(item[field])
                    self.assertTrue(value, (lang, item['id'], field))
                    self.assertNotIn(value, seen, (lang, field, item['id'], seen.get(value)))
                    seen[value] = item['id']

    def test_short_view_has_one_answer_and_separate_detail(self):
        for lang, questions in self.questions.items():
            for item in questions:
                with self.subTest(lang=lang, question=item['id']):
                    self.assertEqual(len(item['answer'].strip().splitlines()), 1)
                    self.assertNotEqual(normalize(item['answer']), normalize(item['detail']))
                    self.assertNotEqual(normalize(item['answer']), normalize(item['pitfall']))

    def test_distinct_choices_with_explanations_in_both_languages(self):
        for lang, folder in LANGUAGES.items():
            items = [item for path in (folder / 'quiz').glob('*.json') for item in read(path)]
            self.assertTrue(items, lang)
            for item in items:
                with self.subTest(lang=lang, quiz=item['id']):
                    choices = item['options']
                    self.assertEqual(len({normalize(opt['text']) for opt in choices}), 4)
                    self.assertEqual(sum(opt['id'] == item['correctOption'] for opt in choices), 1)
                    for option in choices:
                        self.assertTrue(normalize(option['explanation']))
                        self.assertNotEqual(normalize(option['text']), normalize(option['explanation']))

    def test_topic_map_links_resolve_to_the_correct_exported_heading(self):
        index = (ROOT / 'public/study/Topic_Map.md').read_text(encoding='utf-8')
        links = re.findall(r'^\| \[([\w-]+) - .*?\]\(\.\./topics/([^/#]+\.md)#([^)]+)\)', index, re.M)
        self.assertCountEqual([row[0] for row in links], [q['id'] for q in self.questions['en']])
        headings = {}
        for path in (ROOT / 'public/topics').glob('*.md'):
            for line in path.read_text(encoding='utf-8').splitlines():
                if line.startswith('## '):
                    title = line[3:]
                    anchor = re.sub(r'[^\w -]', '', title).lower().replace(' ', '-')
                    headings[(path.name, anchor)] = title.split()[0]
        for ident, path, anchor in links:
            self.assertEqual(headings.get((path, anchor)), ident, (ident, path))

    def test_multiple_sources_on_one_card_have_distinct_guidance(self):
        for lang, questions in self.questions.items():
            for item in questions:
                notes = [normalize(ref['note']) for ref in item.get('references', [])]
                self.assertNotIn('', notes, (lang, item['id']))
                self.assertEqual(len(notes), len(set(notes)), (lang, item['id']))

    def test_source_register_covers_the_library_with_working_backlinks(self):
        register = (ROOT / 'public/review/Sources.md').read_text(encoding='utf-8')
        destinations = set()
        expected = set()
        for path in (LANGUAGES['en'] / 'questions').glob('*.json'):
            module = read(path)
            destinations.update(source['url'] for source in module['sources'])
            for question in module['questions']:
                expected.update((ref['url'], question['id']) for ref in question.get('references', []))
        for folder, label in [('examples', 'Code'), ('lessons', 'Lesson')]:
            for path in (LANGUAGES['en'] / folder).glob('*.json'):
                for item in read(path):
                    citation = f"{label} · {item['title']}"
                    expected.update((ref['url'], citation) for ref in item['references'])
        actual = set()
        urls = set()
        for url, row in re.findall(r'^\| \[.*?\]\((https?://[^)]+)\) \| (.+) \|$', register, re.M):
            urls.add(url)
            for title, target in re.findall(r'\[([^]]+)\]\(([^)]+)\)', row):
                if '#' in target:
                    actual.add((url, title))
        self.assertSetEqual(actual, expected)
        self.assertSetEqual(urls, destinations | {url for url, _ in expected})

        files = {}
        for label, target in re.findall(r'\[([^]]+)\]\((?!https?://)([^)]+)\)', register):
            relative, _, fragment = target.partition('#')
            path = ROOT / 'public/review' / (relative or 'Sources.md')
            if path not in files:
                headings = re.findall(r'^#{1,2} (.+)$', path.read_text(encoding='utf-8'), re.M)
                files[path] = {re.sub(r'[^\w -]', '', h).lower().replace(' ', '-'): h for h in headings}
            if fragment:
                heading = files[path].get(fragment)
                self.assertIsNotNone(heading, (label, target))
                if re.fullmatch(r'[A-Z]+-\d+', label):
                    self.assertTrue(heading.startswith(label + ' '), (label, heading))
                elif label.startswith(('Code · ', 'Lesson · ')):
                    self.assertEqual(heading, label.partition(' · ')[2])


if __name__ == '__main__':
    unittest.main()
