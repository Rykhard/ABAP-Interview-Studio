"""Prevent accidental publication of recognizable credentials. Never report values."""
import re
import subprocess
from pathlib import Path

PRIVATE_FILENAMES = {
    '.env', '.npmrc', '.dev.vars', 'id_rsa', 'id_ed25519', 'default-env.json',
    'wrangler.local.jsonc', 'abap-study-progress.json',
}
PRIVATE_EXTENSIONS = {'.p12', '.pfx', '.key', '.pem', '.jks'}
PATTERNS = [
    rb'-----BEGIN (?:OPENSSH |RSA |EC |DSA |ENCRYPTED )?PRIVATE KEY-----',
    rb'\b(?:gh[pousr]_[A-Za-z0-9]{36,255}|github_pat_[A-Za-z0-9_]{80,255})\b',
    rb'\b(?:AKIA|ASIA)[A-Z0-9]{16}\b',
    rb'\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{32,255}\b',
    rb'\b(?:xox[abprs]-[A-Za-z0-9-]{25,256}|AIza[A-Za-z0-9_-]{35})\b',
    rb'\bGOCSPX-[a-zA-Z0-9_-]{20,}\b',
    rb'(?i)\b(?:BETTER_AUTH_SECRET|GOOGLE_CLIENT_SECRET|GITHUB_CLIENT_SECRET|FIREBASE_WEB_API_KEY|'
    rb'client_secret|JOB_RATE_SECRET|CLOUDFLARE_API_(?:TOKEN|KEY)|OPENAI_API_KEY|GITHUB_TOKEN|'
    rb'AWS_SECRET_ACCESS_KEY|CF_API_(?:TOKEN|KEY))["\x27]?\s*[:=]\s*["\x27]?[a-zA-Z0-9_+./=-]{16,}',
]
CREDENTIALS = [re.compile(item) for item in PATTERNS]


def reject_credentials(files):
    """Check selected paths only. Raise before output is written, even for nested files."""
    scanned = set()
    for name, path in files.items():
        leaf = path.name.lower()
        if (leaf in PRIVATE_FILENAMES or leaf.endswith('.secrets.json') or
                (leaf.startswith(('client_secret', 'studio-account-')) and leaf.endswith('.json')) or
                path.suffix.lower() in PRIVATE_EXTENSIONS or
                leaf.startswith(('.env.', '.dev.vars.'))):
            raise ValueError(f'Private configuration in public files: {name}')
        if path in scanned or path.suffix.lower() in {'.png', '.ico', '.pdf'}:
            continue
        scanned.add(path)
        data = path.read_bytes()
        if any(pattern.search(data) for pattern in CREDENTIALS):
            raise ValueError(f'Possible credential in public file: {name}')


def check_repository(root):
    paths = subprocess.check_output(['git', 'ls-files', '-z'], cwd=root).decode('utf-8')
    files = {name: root / name for name in paths.split('\0') if name}
    for name, path in files.items():
        if not path.resolve().is_relative_to(root) or path.is_symlink():
            raise ValueError(f'Unexpected path in public repository: {name}')
    reject_credentials(files)
    print(f'Checked {len(files)} tracked paths and scanned text for credential patterns.')


if __name__ == '__main__':
    check_repository(Path(__file__).resolve().parents[1])
