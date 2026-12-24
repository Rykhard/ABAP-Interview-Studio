"""Verify comparison defaults and bilingual tables before publishing."""
import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from reading_index import reading_index
from study_topics import topic_catalog


class ReadingTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.modules = [json.loads(p.read_text(encoding='utf-8'))
                       for p in sorted((ROOT / 'content/en/questions').glob('*.json'))]
        cls.topics = topic_catalog(cls.modules)
        cls.learning = json.loads((ROOT / 'content/curriculum.json').read_text(encoding='utf-8'))
        cls.graph = reading_index(ROOT, cls.modules, cls.topics, cls.learning)

    def test_each_question_has_one_distinct_default_comparison_partner(self):
        questions = {q['id'] for module in self.modules for q in module['questions']}
        partners = self.graph['comparisonPartners']
        self.assertEqual(set(self.graph), {'comparisonPartners', 'comparisons'})
        self.assertEqual(questions, set(partners))
        for question, partner in partners.items():
            with self.subTest(question=question):
                self.assertIsInstance(partner, str)
                self.assertIn(partner, questions)
                self.assertNotEqual(partner, question)
        self.assertEqual(partners['RAP-08'], 'RAP-03')
        self.assertEqual(self.graph, reading_index(
            ROOT, self.modules[::-1], self.topics, self.learning))

    def test_each_matrix_has_two_headers_and_aligned_bilingual_rows(self):
        comparisons = self.graph['comparisons']
        anchors = {pair['ids'][0] for pair in comparisons}
        self.assertEqual(len(anchors), len(comparisons))
        self.assertTrue({'ODATA-13', 'RAP-08', 'SQL-04', 'ABAP-01', 'FIORI-02'} <= anchors)
        for pair in comparisons:
            with self.subTest(question=pair['ids'][0]):
                self.assertTrue(set(pair['ids']) <= self.graph['comparisonPartners'].keys())
                self.assertGreaterEqual(len(pair['en']), 4)
                self.assertEqual(len(pair['ru']), len(pair['en']))
                for en, ru in zip(pair['en'], pair['ru']):
                    self.assertEqual(len(en), 3)
                    self.assertEqual(len(ru), 3)
                    self.assertNotEqual(en[0], ru[0])
                    self.assertFalse(any('<script' in value.lower() for value in en + ru))
                for lang in ('en', 'ru'):
                    self.assertNotEqual(pair[lang][0][1], pair[lang][0][2])

    def test_publication_rejects_bad_links_and_incomplete_translations(self):
        data = json.loads((ROOT / 'content/reading.json').read_text(encoding='utf-8'))
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'content').mkdir()

            def rejects(payload):
                (root / 'content/reading.json').write_text(json.dumps(payload), encoding='utf-8')
                with self.assertRaises(ValueError):
                    reading_index(root, self.modules, self.topics, self.learning)

            rejects({**data, 'links': ['RAP-08 RAP-08']})
            rejects({**data, 'links': ['RAP-08 MISSING-99']})
            rejects({**data, 'comparisons': data['comparisons'] * 2})
            data['comparisons'][0]['ru'].pop()
            rejects(data)
