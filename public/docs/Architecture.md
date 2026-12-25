# Architecture and maintenance

The [library](../START_HERE.html), [coding workspace](../coding.html) and [interviewer](../interview.html) are independent static pages. They work over HTTPS and from an extracted folder. Stable question IDs connect the pages, browser progress, URLs, translations and printable editions.

## Source layout

| Area | Source | Responsibility |
| --- | --- | --- |
| Reading | `content/en/`, `content/ru/` | Paired question modules, quizzes, lessons and code walkthroughs |
| Curriculum | `content/curriculum.json`, `scripts/study_topics.py` | Skill groups, bilingual search keywords, topic membership, levels and reading paths |
| Library | `src/library/` | Reading modes, navigation, diagrams, practice and saved collections |
| Styles | `src/library/styles/` | Theme, responsive layout, code, diagrams and reduced motion |
| Shared code | `src/shared/` | Term normalization and bilingual search, common tool markup and interaction |
| Live coding | `content/coding/`, `src/coding/` | Exercise data, editor and bounded ABAP interpreter |
| Interviewer | `content/interview/`, `src/interview/` | Local ranking, editable plans and rapid rounds |
| Diagrams | `scripts/illustrations/`, `public/visuals/`, `scripts/diagram_assets.py` | Accessible descriptions, SVG validation, shared markup and language variants |
| Optional job assistant | `functions/api/prepare-job.js`, `server/` | Match anonymous requirements to existing question IDs |
| Optional accounts | `functions/api/account/`, `functions/api/auth/`, `server/accounts/` | Handle identity, study data, optional drafts and shared lists |
| Storage adapter | `src/shared/account.js`, `src/shared/sync.js` | Separate guest storage from a signed-in workspace and reconcile concurrent changes |
| Offline edition | `public/` | All portable pages, guides, illustrations, downloads and public documentation |
| Tests | `tests/` | Browser and unit checks, local preview and synthetic evaluation fixtures |

## Build sequence

1. `scripts/build.py` loads the English bank, rebuilds illustrations and writes the English study and print exports. It builds the browser pages after rendering diagrams so the localized labels match the current images.
2. `scripts/build_web.py` loads the curriculum, validates translations, indexes code and lesson associations, and assembles `public/START_HERE.html`. The compiler joins feature scripts in a defined order. One controller serves both languages and reads the selected payload. The label dictionary and technical formatter are shared.
3. `scripts/build_tools.py` assembles `public/coding.html` and `public/interview.html`. The latter gets the current study answers and evaluation criteria by ID. The [tool guide](Interview_Tools.md) describes the two local workflows.
4. `scripts/build_site.py` rebuilds the web layer with the standard library, then runs `scripts/publication.py`. The packager selects public files, checks local links, scans for recognizable credential patterns, generates the content security policy, and writes the manifest and ZIP. Cloudflare publishes only the generated `dist/` directory and the configured Pages Function.

## Client behavior

The offline reader stores a shared URL index and the original source listings once. `scripts/study_assets.py` creates the table and `src/library/studio-data.js` restores references as each localized payload is parsed. The build compares the reconstructed data with the original records. Technical identifiers are formatted only at render time. The text formatter escapes the source before adding markup.

The main page caches parsed JSON and prepares its bilingual search index during idle time. If the reader starts typing early, the same iterator continues in small scheduled steps. Only the latest query renders, and exact question IDs can open immediately. Local filtering and whole-library search use the same normalized vocabulary. Technical IDs have priority over partial matches. Reading order is independent of the order used to assemble practice sessions. The full diagram payload is embedded for offline use and parsed on demand. The library has regression budgets of 5.4 MB raw and 1.08 MB gzip.

The sidebar updates the open sections and selection in place. Explicitly opening another branch leaves the previous one open, so the control stays under the pointer. The library still accepts earlier links to the workflow sections. A topic and its short answers share the same left edge. Zen centers the reader without the sidebar.

The static library and its search index load without an account API call for guests. Bookmarks, collections, preferences and progress use browser storage. Hosted guest reading history is opt-in. The portable files keep their own local state.

An open tab can outlive a deployment because topic links change only the URL fragment. The web build embeds a content revision in the library and exposes it on the static root as `X-Studio-Revision`. Returning to the hosted library or navigating within it can trigger a `HEAD /` check at most once every ten minutes. The check omits credentials and the referrer, skips local files and leaves reading available if it fails. A different revision offers an update next to Search or inside the mobile menu. Only the reader can trigger the reload. Pending account edits must save first. The new page restores the reading view and loads the latest saved data for the current identity.

An authenticated request uses a Better Auth session and the independent `USER_DB` binding. A hint cookie only tells the page to request a session. The service derives the owner from the verified session, checks each request and returns study data without code drafts. Signed-in data lives in page memory. Importing local records requires a separate action. The build shares one catalog-aware validation contract across the browser and the server.

Edits are grouped for a short interval. A conditional SQL write accepts only the version the reader last saw. A stale page loads the newer record, merges independent edits and asks before replacing conflicting changes. The UI shows pending edits, retries, conflicts and remote changes. A saved draft has its own version. A read-only share contains just a snapshot of question IDs and expires after seven days.

The [job assistant](Job_Preparation.md) sends text only on submission. The interviewer ranks questions locally. The hosted coding simulator uses a dedicated Web Worker with a timeout. Portable files run the same interpreter with operation limits. Interview notes and responses stay in memory. A signed-in learner may explicitly save one coding draft at a time. See the [privacy notice](../privacy.html) for storage choices.

## Maintenance boundaries

Generated HTML and exports are tracked so the repository archive works offline. Edit source data or templates and regenerate the outputs. The packager rejects missing assets, paths outside the project, hidden public files and unexpected files in `dist/`. It leaves unexpected files in place for inspection.

The ZIP uses a fixed entry order and timestamps. The PDF builder defaults its metadata to the review date and honors `SOURCE_DATE_EPOCH`. Reproducibility still depends on the rendering toolchain. The [development guide](Development.md) lists the checks.

The library keeps study position and selected examples across a language switch. Test the reading flow and the optional simulations in both languages. Keep localized content in the paired source files and shared labels in `content/ru/ui.json`.
