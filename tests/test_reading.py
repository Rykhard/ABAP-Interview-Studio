"""Verify the reading graph against original source modules before publishing."""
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

    def test_connections_exist_once_and_use_stable_identifiers(self):
        questions = {q['id'] for module in self.modules for q in module['questions']}
        links = self.graph['related']
        self.assertEqual(questions, set(links))
        for key, ids in links.items():
            with self.subTest(question=key):
                self.assertIn(len(ids), (1, 2, 3))
                self.assertEqual(len(ids), len(set(ids)))
                self.assertTrue(set(ids) <= questions - {key})
        self.assertEqual(links['RAP-08'][:2], ['RAP-03', 'RAP-05'])
        self.assertIn('RFC-02', links['ODATA-13'])
        self.assertIn('ADV-07', links['FIORI-07'])
        self.assertIn('FIORI-07', links['OPS-06'])
        self.assertIn('SQL-04', links['SQL-03'])
        self.assertIn('ARCH-11', links['ARCH-12'])
        self.assertIn('DEVCORE-03', links['ARCH-05'])
        self.assertIn('SRAP-08', links['SRAP-01'])
        self.assertEqual(self.graph, reading_index(
            ROOT, self.modules[::-1], self.topics, self.learning))

    def test_each_matrix_has_two_headers_and_aligned_bilingual_rows(self):
        comparisons = self.graph['comparisons']
        anchors = {pair['ids'][0] for pair in comparisons}
        self.assertEqual(len(anchors), len(comparisons))
        self.assertTrue({'ODATA-13', 'RAP-08', 'SQL-04', 'ABAP-01', 'FIORI-02'} <= anchors)
        for pair in comparisons:
            with self.subTest(question=pair['ids'][0]):
                self.assertTrue(set(pair['ids']) <= self.graph['related'].keys())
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
