# Development and contribution

The web build uses Python's standard library. Use Python 3.12 and Node.js 22.13 or newer for development. The browser has no third-party runtime packages.

## Set up a checkout

```sh
python -m venv .venv
# Activate the virtual environment in your shell.
python -m pip install --only-binary=:all: -r scripts/requirements-checks.txt
npm ci --ignore-scripts
npx playwright install chromium
```

Use `npm.cmd` and `npx.cmd` on Windows if script execution policy blocks PowerShell launchers. Set `CHROME_PATH` to an installed Chrome executable for local diagnostics.

The checks use the same PDF reader as CI. To rebuild printable files or app icons, install `scripts/requirements-publishing.txt` in a separate environment for these tools. The [security guide](https://github.com/Rykhard/ABAP-Interview-Studio/blob/main/.github/SECURITY.md) explains the dependency review and trusted input requirements.

## Folders and outputs

Use `src/` and `content/` for browser behavior and learning material. The portable edition lives in `public/`. The web builder regenerates its three HTML pages and selected guides. Its `docs/` and `review/` directories include the public maintenance notes and the source register. The root README and portable start guide come from `scripts/build_readme.py`.

Local checks and Pages use `dist/`. This ignored build includes the runtime worker and generated headers. Run browser tests through `npm run test:browser` to load `tests/playwright.config.cjs`.

## Choose a source

- For reading content, edit paired files under `content/en/` and `content/ru/`. See [Learning](Learning.md) and [Localization](Localization.md). Keep IDs, existing Anki first fields, answer keys and code aligned.
- For the visual atlas, select one to three source titles per diagram in `content/atlas.json`. Use the English reference titles from the questions linked to that diagram. The generator resolves their current URLs for the gallery and printable atlas. The validation script checks the links on every PDF page.
- For coding tasks and quick rounds, use `content/coding/` and `content/interview/`. Both contain bilingual records. Read the [tool guide](Interview_Tools.md) before changing an expected result or the interpreter.
- For the interface, start in `src/library/`, `src/coding/` or `src/interview/`. Search normalization and common tool components live in `src/shared/`. Build order is documented in [Architecture](Architecture.md).
- For runtime matching, review [Job preparation](Job_Preparation.md). Use synthetic requirements for tests. Keep service bindings, private samples and browser exports out of Git.

## Build and preview

To regenerate the SVG, ICO and touch icon from the open-book design, use `python scripts/build_icon.py`.

Run `python scripts/build.py` after editing teaching material or illustrations. This refreshes the committed guides, diagrams, Anki decks, PDF files and HTML pages. The review date in `scripts/study_catalog.py` controls the default PDF metadata. The web build below also refreshes both README files without the PDF toolchain.

```sh
python scripts/build_site.py
node tests/serve.cjs
```

Open [the local preview](http://127.0.0.1:8794/). It uses the generated response headers. Stop it with Ctrl+C before the Playwright run, which starts its own server. To check the portable edition, open `public/START_HERE.html` directly and follow both tool links.

## Verify the change

```sh
python -m unittest discover -s tests -p 'test_*.py'
python scripts/validate.py
npm run check:syntax
npm test
npm run eval:job
npm run check:pages
npm run test:accounts
npm run test:browser
```

Build the Pages Functions before running the browser suite. The account tests use a loopback server and a fresh workerd D1 database. Google, GitHub and Firebase responses are synthetic. No external email is sent. The production database and provider credentials are unnecessary. Review [the account service](https://github.com/Rykhard/ABAP-Interview-Studio/blob/main/server/accounts/README.md) before changing identity, storage or session policy.

Inspect both languages, narrow screens, keyboard operation, themes and reduced motion. Check the first result for IDs, common terms, near spellings and exact code fragments. Verify that local work still functions without a provider account. Browser tests cannot establish SAP activation, ABAP Unit or runtime behavior.

Review the staged sources and generated output. Run `python scripts/public_safety.py` after staging new files. The check scans files tracked by Git. After committing, run `python tests/check_generated.py` to compare the rebuilt web files with `HEAD`, allowing for CRLF/LF differences.

The [Quality workflow](https://github.com/Rykhard/ABAP-Interview-Studio/actions/workflows/quality.yml) runs on pull requests and pushes to `main` with read-only repository permissions and pinned actions. Cloudflare builds from `main` independently of the workflow. The [deployment guide](Deployment.md) covers publication and verification.
