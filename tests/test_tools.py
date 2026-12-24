"""Regression checks for the learning tools and their public files."""
import base64
import hashlib
import json
import sys
import tempfile
import unittest
from copy import deepcopy
from pathlib import Path
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import build_tools
from publication import publication_files, static_headers


class ExerciseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.questions = {q['id']: q for path in (ROOT / 'content/en/questions').glob('[0-9][0-9]-*.json')
                         for q in build_tools.read(path)['questions']}
        cls.bank = {group: build_tools.read(ROOT / 'content/coding' / (group + '.json'))
                    for group in build_tools.GROUPS}

    def reject(self, mutate, reason):
        bank = deepcopy(self.bank)
        mutate(bank['tables'])
        with patch.object(build_tools, 'read', side_effect=lambda path: bank[path.stem]):
            with self.assertRaisesRegex(ValueError, reason):
                build_tools.exercises(ROOT, self.questions)

    def test_editing_one_task_cannot_shadow_another(self):
        self.reject(lambda rows: rows[1].update(id=rows[0]['id']), 'TAB-01')
        self.reject(lambda rows: rows[1]['en'].update(title=rows[0]['en']['title']), 'unique title')
        self.reject(lambda rows: rows[1]['ru'].update(task=rows[0]['ru']['task']), 'unique task')
        self.reject(lambda rows: rows[1].update(solution=rows[0]['solution']), 'repeated reference')

    def test_reject_incomplete_or_untranslated_instructions(self):
        self.reject(lambda rows: rows[0]['ru'].pop('hint'), 'ru fields')
        self.reject(lambda rows: rows[0]['ru'].update(probe=rows[0]['en']['probe']), 'missing RU text')
        self.reject(lambda rows: rows[0]['en'].update(why=' '), 'en text')
        self.reject(lambda rows: rows[0].update(related=['MISSING-01']), 'TAB-01')
        self.reject(lambda rows: rows[0].update(related=rows[0]['related'][:1] * 2), 'duplicate related')
        self.reject(lambda rows: rows[0].update(minutes=7.5), 'TAB-01')

    def test_reject_repeated_input_even_with_a_different_expected_value(self):
        def repeat(rows):
            cases = rows[0]['cases']
            cases[-1]['in'] = cases[0]['in']

        self.reject(repeat, 'varied fixtures')
        self.reject(lambda rows: rows[0]['cases'][0].update(out=None), 'TAB-01 result')

    def test_scalar_ranges_booleans_and_row_shapes(self):
        row = {'count': 1, 'ready': False}
        schema = {'ty_row': {'count': 'i', 'ready': 'abap_bool'}}
        build_tools.validate_value([row], 'ty_row[]', schema, 'valid')
        for bad in (dict(row, count=True), dict(row, count=2**31), dict(row, ready=1),
                    dict(row, count=-2**31 - 1), dict(row, extra=''), {'ready': False}):
            with self.subTest(row=bad), self.assertRaisesRegex(ValueError, 'row'):
                build_tools.validate_value([bad], 'ty_row[]', schema, 'row')


class ToolPublicationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        for directory in ('src/coding', 'src/shared', 'public/assets'):
            (self.root / directory).mkdir(parents=True)
        for name in ('README.md', 'START_HERE.html', '404.html'):
            (self.root / 'public' / name).write_text('Reading page', encoding='utf-8')
        (self.root / 'public/_headers').write_bytes((ROOT / 'public/_headers').read_bytes())

    def test_worker_is_explicit_and_other_scripts_stay_private(self):
        for name in ('src/coding/abap-simulator.js', 'src/shared/other.js', 'public/assets/other.js'):
            (self.root / name).write_text('/* test */', encoding='utf-8')
        self.assertFalse(any(k.endswith('.js') for k in publication_files(self.root)))
        for page in ('coding', 'interview'):
            (self.root / 'public' / f'{page}.html').write_text(
                f'<style>.{page}{{display:block}}</style><script>{page}()</script>', encoding='utf-8')
        files = publication_files(self.root)
        self.assertEqual([k for k in files if k.endswith('.js')], ['assets/abap-simulator.js'])
        self.assertEqual(files['assets/abap-simulator.js'], (self.root / 'src/coding/abap-simulator.js').resolve())
        policy = static_headers(files).decode()
        self.assertIn("worker-src 'self'", policy)
        for page in ('coding', 'interview'):
            for code in (f'{page}()', f'.{page}{{display:block}}'):
                digest = base64.b64encode(hashlib.sha256(code.encode()).digest()).decode()
                self.assertIn("'sha256-" + digest + "'", policy)

    def test_coding_page_needs_the_local_worker(self):
        (self.root / 'public/coding.html').write_text('Exercise', encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'Missing publication asset'):
            publication_files(self.root)

    def test_instructions_are_embedded_as_data_even_when_they_contain_markup(self):
        for name in ('tools-template.html', 'tools-common.css', 'tools-common.js', 'search-terms.js', 'typography.css', 'theme.css',
                     'sync.js', 'account.js', 'account-panel.js', 'account.css', 'account-data.mjs', 'live-coding.css', 'live-coding.js'):
            folder = 'src/coding' if name.startswith('live-coding') else 'src/shared'
            (self.root / folder / name).write_bytes((ROOT / folder / name).read_bytes())
        schema_ids = Path('server/accounts/ids.json')
        (self.root / schema_ids.parent).mkdir(parents=True, exist_ok=True)
        (self.root / schema_ids).write_bytes((ROOT / schema_ids).read_bytes())
        payload = {'tasks': ['</script><em>sample</em>']}
        build_tools.page(self.root, 'coding', 'Live coding', 'live-coding', payload, ['live-coding.js'])
        page = (self.root / 'public/coding.html').read_text(encoding='utf-8')
        self.assertNotIn(payload['tasks'][0], page)
        self.assertIn(json.dumps(payload['tasks'][0]).replace('<', '\\u003c'), page)


if __name__ == '__main__':
    unittest.main()
