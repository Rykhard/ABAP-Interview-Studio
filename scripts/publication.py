"""Package the portable app using an explicit, validated publication boundary."""
import base64
import hashlib
import json
import re
import shutil
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import unquote
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo
from public_safety import reject_credentials

PUBLIC_DIRECTORIES = {
    'assets': {'.svg', '.png', '.ico', '.woff2'},
    'visuals': {'.svg', '.png', '.json', '.md'},
    'pdf': {'.pdf'}, 'flashcards': {'.tsv', '.png'},
    'study': {'.md'}, 'topics': {'.md'}, 'review': {'.md'}, 'docs': {'.md'},
}


class InlineAssets(HTMLParser):
    """Hash only the portable document's executable blocks and style sheets."""

    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.hashes = {'script': set(), 'style': set()}
        self.block = None

    def handle_starttag(self, tag, attrs):
        if tag not in self.hashes:
            return
        if tag == 'script' and dict(attrs).get('type') == 'application/json':
            return
        if attrs:
            raise ValueError(f'Unexpected {tag} attributes in the static build')
        self.block = tag

    def handle_data(self, text):
        if self.block:
            digest = hashlib.sha256(text.encode('utf-8')).digest()
            self.hashes[self.block].add("'sha256-" + base64.b64encode(digest).decode('ascii') + "'")

    def handle_endtag(self, tag):
        if tag == self.block:
            self.block = None


def static_headers(files):
    """Read with universal newlines to match browser HTML parsing on every OS."""
    template = files['_headers'].read_text(encoding='utf-8')
    assets = InlineAssets()
    for name in ('index.html', '404.html', 'coding.html', 'interview.html', 'privacy.html'):
        if name in files:
            html = files[name].read_text(encoding='utf-8')
            assets.feed(html)
            if name == 'index.html':
                # Returning tabs can compare the static root with a HEAD request.
                revision = re.search(r'<html\b[^>]* data-library-revision="([0-9a-f]{16})"(?=\s|>)', html[:512])
                if revision:
                    template = template.rstrip() + '\n\n/\n  X-Studio-Revision: ' + revision[1] + '\n'
    assets.close()
    for tag, hashes in assets.hashes.items():
        marker = f'__{tag.upper()}_HASHES__'
        if marker in template and not hashes:
            raise ValueError(f'Missing inline {tag} in the static build')
        template = template.replace(marker, ' '.join(sorted(hashes)))
    if any(len(line) > 2000 for line in template.splitlines()):
        raise ValueError('Static header exceeds the Pages line limit')
    return template.encode('utf-8')


def publication_files(root):
    """Select public assets and reject escaped paths before writing any output."""
    root = root.resolve()
    public = root / 'public'
    files = {'index.html': public / 'START_HERE.html'}
    for name in ('START_HERE.html', 'README.md', '404.html', '_headers'):
        files[name] = public / name
    for name in ('coding.html', 'interview.html', 'privacy.html', '_routes.json'):
        if (public / name).is_file():
            files[name] = public / name
    for directory, extensions in PUBLIC_DIRECTORIES.items():
        for path in (public / directory).rglob('*'):
            if path.is_file() and path.suffix.lower() in extensions:
                files[path.relative_to(public).as_posix()] = path

    # Keep licensing next to the fonts without exposing arbitrary text files.
    for family in ('golos', 'jetbrains'):
        name = f'assets/fonts/{family}-OFL.txt'
        if (public / name).is_file():
            files[name] = public / name

    # Only the interpreter is served from outside the portable edition.
    if 'coding.html' in files:
        files['assets/abap-simulator.js'] = root / 'src/coding/abap-simulator.js'
    for name, source in files.items():
        if source.resolve() != source:
            raise ValueError('Publication source must be a regular path: ' + name)
        if not source.is_file():
            raise ValueError('Missing publication asset: ' + name)
        if source.stat().st_size > 25 * 1024 * 1024:
            raise ValueError('Cloudflare asset exceeds 25 MiB: ' + name)
        if any(part.startswith('.') or part in {'originals', 'tasks', 'scripts', 'src', 'content', 'tests'}
               for part in Path(name).parts):
            raise ValueError('Non-public path selected: ' + name)
    if len(files) + 1 > 1000:
        raise ValueError('Publication exceeds the 1,000-file dashboard upload limit.')
    return files


def local_target(root, base, target):
    if target.startswith(('https:', 'http:', 'mailto:', '#', 'data:')) or '${' in target:
        return None
    relative = unquote(target.split('#')[0].split('?')[0])
    if not relative:
        return None
    candidate = (root / base / relative).resolve()
    if not candidate.is_relative_to(root.resolve()):
        raise ValueError('Local link escapes publication root: ' + target)
    return candidate.relative_to(root.resolve()).as_posix()


def validate_links(root, files):
    for page in ('START_HERE.html', 'coding.html', 'interview.html', 'privacy.html'):
        if page not in files:
            continue
        html = files[page].read_text(encoding='utf-8')
        for target in re.findall(r'(?:href|src)="([^"{}]+)"', html):
            name = local_target(root, Path(), target)
            if name and name not in files:
                raise ValueError(f'HTML references an unpublished asset: {page} -> {name}')
    for name, source in files.items():
        if source.suffix == '.md':
            for target in re.findall(r'\]\(([^)]+)\)', source.read_text(encoding='utf-8')):
                linked = local_target(root, Path(name).parent, target)
                if linked and linked not in files:
                    raise ValueError(f'Markdown references an unpublished asset: {name} -> {linked}')


def package_site(root):
    """Copy validated assets; preserve unexpected output for manual inspection."""
    root = root.resolve()
    output = root / 'dist'
    if output.resolve() != output:
        raise ValueError('dist must be a real directory inside the repository')
    files = publication_files(root)
    reject_credentials(files)
    validate_links(root, files)
    headers = static_headers(files)
    existing = {p.relative_to(output).as_posix() for p in output.rglob('*') if p.is_file()}
    unexpected = existing - set(files) - {'deployment-manifest.json'}
    if unexpected:
        raise ValueError('Unexpected files in dist; inspect them before rebuilding: '
                         + ', '.join(sorted(unexpected)))
    for name in [*files, 'deployment-manifest.json']:
        if not (output / name).resolve().is_relative_to(output):
            raise ValueError('Publication destination escapes dist: ' + name)
    archive_path = root / 'dist.zip'
    if archive_path.is_symlink():
        raise ValueError('dist.zip must not be a symbolic link')
    output.mkdir(exist_ok=True)
    manifest = []
    for name, source in sorted(files.items()):
        destination = output / name
        destination.parent.mkdir(parents=True, exist_ok=True)
        if name == '_headers':
            destination.write_bytes(headers)
        else:
            shutil.copyfile(source, destination)
        data = destination.read_bytes()
        manifest.append({'path': name, 'bytes': len(data),
                         'sha256': hashlib.sha256(data).hexdigest()})
    (output / 'deployment-manifest.json').write_text(
        json.dumps(manifest, indent=2) + '\n', encoding='utf-8', newline='\n')
    # Fixed metadata makes identical input bytes produce an identical ZIP.
    with ZipFile(archive_path, 'w', compression=ZIP_DEFLATED) as archive:
        for name in sorted([*files, 'deployment-manifest.json']):
            entry = ZipInfo(name, date_time=(1980, 1, 1, 0, 0, 0))
            entry.compress_type = ZIP_DEFLATED
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, (output / name).read_bytes())
    return {'output': 'dist', 'files': len(manifest) + 1,
            'bytes': sum(item['bytes'] for item in manifest), 'zip': 'dist.zip',
            'largest_asset': max(manifest, key=lambda item: item['bytes'])['path']}
