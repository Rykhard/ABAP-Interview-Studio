"""Publication regressions: excluded files, escaped links and repeatable output."""
import base64
import hashlib
import json
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from publication import local_target, package_site, publication_files, static_headers
from public_safety import reject_credentials


class PublicationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.public = self.root / 'public'
        self.public.mkdir()
        for name in ('START_HERE.html', 'README.md', '404.html', '_headers'):
            (self.public / name).write_text('Public fixture', encoding='utf-8')

    def test_private_sources_are_not_selected(self):
        for name in ('README.md', 'coding.html', 'assets/old.svg', 'public/config.json',
                     'public/assets/other.js', 'tasks/note.md', 'content/en/questions/module.json', 'src/library/template.html', '.env', 'tests/test.js'):
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text('Private fixture', encoding='utf-8')
        self.assertEqual(set(publication_files(self.root)),
                         {'index.html', 'START_HERE.html', 'README.md', '404.html', '_headers'})

    def test_nested_hidden_assets_are_rejected(self):
        path = self.root / 'public/assets/.private/secret.svg'
        path.parent.mkdir(parents=True)
        path.write_text('<svg/>', encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'Non-public'):
            publication_files(self.root)

    def test_synthetic_credentials_block_packaging_without_echoing_content(self):
        private_markers = [
            'ghp_' + 'f' * 36,
            'JOB_RATE_SECRET=' + 'example' * 4,
            'GOCSPX-' + 'sample' * 5,
            'BETTER_AUTH_SECRET=' + 'example' * 6,
            'FIREBASE_WEB_API_KEY=' + 'example' * 6,
            'GITHUB_CLIENT_SECRET=' + 'example' * 6,
            'GOOGLE_CLIENT_SECRET=' + 'example' * 6,
            '"client_secret": "' + 'fake' * 10 + '"',
            '"CLOUDFLARE_API_TOKEN": "' + 'fake' * 10 + '"',
            '-----BEGIN ' + 'PRIVATE KEY-----',
        ]
        for marker in private_markers:
            with self.subTest(kind=marker[:3]):
                (self.public / 'README.md').write_text(marker, encoding='utf-8')
                with self.assertRaisesRegex(ValueError, 'credential.*README.md') as failure:
                    package_site(self.root)
                self.assertNotIn(marker, str(failure.exception))
                self.assertFalse((self.root / 'dist').exists())

    def test_secret_binding_names_and_instructions_are_safe(self):
        (self.public / 'README.md').write_text(
            'Configure JOB_RATE_SECRET in Pages. Use env.JOB_RATE_SECRET in the function.',
            encoding='utf-8')
        package_site(self.root)

    def test_local_configuration_and_progress_cannot_be_published(self):
        names = ('nested/Project.SECRETS.json', 'wrangler.local.jsonc', '.env.local',
                 '.dev.vars.production', '.npmrc', 'id_ed25519', 'default-env.json',
                 'abap-study-progress.json', 'key.P12', 'client_secret_1.json',
                 'nested/studio-account-2026-01-01.json')
        for name in names:
            with self.subTest(name=name):
                path = self.root / name
                path.parent.mkdir(parents=True, exist_ok=True)
                path.write_bytes(b'{}')
                with self.assertRaisesRegex(ValueError, 'Private configuration'):
                    reject_credentials({name: path})

    def test_encoded_link_cannot_escape(self):
        with self.assertRaisesRegex(ValueError, 'escapes'):
            local_target(self.root, Path(), '%2e%2e/private.txt')
        self.assertEqual(local_target(self.root, Path('docs'), '../README.md#read'), 'README.md')
        self.assertIsNone(local_target(self.root, Path(), 'https://example.com/'))

    def test_unpublished_link_fails_before_output(self):
        (self.public / 'README.md').write_text('[Private](tasks/private.md)', encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'unpublished'):
            package_site(self.root)
        self.assertFalse((self.root / 'dist').exists())

    def test_unexpected_output_is_preserved(self):
        path = self.root / 'dist/keep.txt'
        path.parent.mkdir()
        path.write_text('Keep me', encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'Unexpected files'):
            package_site(self.root)
        self.assertEqual(path.read_text(), 'Keep me')

    def test_repeatable_zip_and_manifest(self):
        package_site(self.root)
        first = (self.root / 'dist.zip').read_bytes()
        package_site(self.root)
        self.assertEqual(first, (self.root / 'dist.zip').read_bytes())
        for item in json.loads((self.root / 'dist/deployment-manifest.json').read_text()):
            data = (self.root / 'dist' / item['path']).read_bytes()
            self.assertEqual(item['sha256'], hashlib.sha256(data).hexdigest())
            self.assertEqual(item['bytes'], len(data))

    def test_hashes_cover_local_scripts_and_styles_only(self):
        source = (Path(__file__).resolve().parents[1] / 'public/_headers').read_bytes()
        (self.public / '_headers').write_bytes(source)
        (self.public / 'START_HERE.html').write_bytes(
            b'<script>first\r\nline</script><script type="application/json">{}</script>'
            b'<style>h1{color:navy}</style><script>next()</script>')
        (self.public / '404.html').write_bytes(b'<style>p{margin:0}</style>')
        headers = static_headers(publication_files(self.root)).decode()
        policy = next(line for line in headers.splitlines() if 'Content-Security-Policy:' in line)
        rules = {rule.split()[0]: rule.split()[1:] for rule in policy.split(':', 1)[1].split(';')}

        def digest(data):
            return "'sha256-" + base64.b64encode(hashlib.sha256(data).digest()).decode() + "'"

        self.assertCountEqual(rules['script-src'], [digest(b'first\nline'), digest(b'next()')])
        self.assertCountEqual(rules['style-src'], [digest(b'h1{color:navy}'), digest(b'p{margin:0}')])
        for rule in ('default-src', 'object-src', 'base-uri', 'frame-ancestors', 'script-src-attr', 'form-action'):
            self.assertEqual(rules[rule], ["'none'"])
        for rule in ('connect-src', 'font-src', 'worker-src'):
            self.assertEqual(rules[rule], ["'self'"])
        self.assertNotIn('__', policy)
        self.assertNotIn('unsafe-eval', policy)

    def test_only_the_library_can_set_the_static_root_revision(self):
        source = self.public / 'START_HERE.html'
        (self.public / '404.html').write_text('<html data-library-revision="abcd1234abcd1234">')
        files = publication_files(self.root)
        for value in ('short', 'A' * 16, '0' * 16 + '",\r\n  X-Other: invalid'):
            source.write_text(f'<html data-library-revision="{value}">', encoding='utf-8')
            self.assertNotIn('X-Studio-Revision', static_headers(files).decode())
        source.write_text('<html lang="en" data-library-revision="1234567890abcdef">')
        headers = static_headers(files).decode()
        self.assertIn('\n/\n  X-Studio-Revision: 1234567890abcdef\n', headers)
        self.assertEqual(headers.count('X-Studio-Revision:'), 1)

    def test_unexpected_executable_script_fails_the_build(self):
        (self.public / 'START_HERE.html').write_text('<script src="https://example.org/a.js"></script>', encoding='utf-8')
        with self.assertRaisesRegex(ValueError, 'Unexpected script'):
            package_site(self.root)


if __name__ == '__main__':
    unittest.main()
