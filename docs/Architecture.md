# Architecture and maintenance

## Runtime

Reading, search, saved lists and practice work in a static, offline-first app.
The generated `START_HERE.html` works over HTTPS and directly through `file://`.
An optional [Pages Function](Job_Preparation.md) can match a job description
to published questions. Reading needs no API key or account.
Question IDs are durable keys for bookmarks, progress, routing and translations.

| Layer | Source of truth | Responsibility |
| --- | --- | --- |
| Curriculum | `content/`, `quiz/`, `examples/`, `lessons/`, `visuals/` | Authored teaching records and primary references |
| Learning design | `curriculum/learning.json`, `scripts/studio-learning.js` | Independent learning levels, optional ordered paths, prerequisites and checkpoints |
| Translation | `locales/ru/` | Reviewed text; preserve technical IDs and code |
| Data access | `scripts/studio-data.js` | Parse each embedded payload once, select locale by reference, index question associations |
| Navigation/state | `scripts/studio.js`, `studio-calm.js`, `studio-language.js` | Routes, filters, saved preferences and session handoff |
| Features | `studio-search.js`, `studio-reading.js`, `studio-code.js`, `studio-lessons.js`, `studio-scenes.js`, `studio-quiz.js` | Search, learning formats and practice |
| Shared search | `scripts/search-terms.js` | Normalize bilingual terms, support common spellings and resolve exact IDs before keyword matches |
| Live coding | `coding/`, `abap-simulator.js`, `live-coding.js` | Review a task, run a bounded interpreter and compare expected results |
| Interviewer | `interviews/`, `interview-planner.js`, `interviewer.js` | Build and edit local plans, ask questions and review yes/no prompts |
| Presentation | `study-template.html`, `library.css` and component styles, `studio-motion.js` | Semantic controls, responsive layout and reduced-motion support |
| Compilation | `scripts/build_web.py`, `scripts/build_tools.py` | Validate translations and assemble three portable documents |
| Publication | `scripts/publication.py` | Validate allowlist/links, copy assets, hash manifest and deterministic ZIP |

Source JavaScript fragments are composed at build time in a deliberate order.
They are not independently loadable ES modules. Data helpers precede locale
selection, which precedes feature initialization. Source-expression localization
still compiles an EN and RU branch; syntax checks cover both branches. Changing
that localization system is a separate migration, not a prerequisite for these
performance improvements.

The [two optional tools](Interview_Tools.md) use separate generated documents, `coding.html` and `interview.html`. The planner consumes the canonical short answers and assessment guidance. The coding page contains both the exercise bank and a bounded ABAP interpreter. On HTTPS a fresh worker runs each submission, with a timeout. Portable files fall back to the same interpreter in the page. No remote execution or matching service is involved. The planning inputs, notes, attempts and drafts have page lifetime.

## Performance decisions

- Embedded JSON uses compact serialization and escapes `<` before insertion.
- The data cache avoids repeated parse/stringify cycles during locale selection.
- Diagram data is parsed when a diagram is first needed. It remains embedded for
  offline use; this defers CPU work rather than eliminating its download bytes.
- Global search and within-topic filtering share a lazy bilingual index. Both run locally.
- Code and visual associations are indexed once by question ID rather than
  scanning all records on each rendered answer.
- Motion updates existing scene objects and respects `prefers-reduced-motion`.
- Tests budget portable HTML at 5.4 MB raw and 1.08 MB gzip. These are regression
  limits, not a promise about page speed on every device.

The current payload still includes both languages and all diagram sources.
If curriculum growth exceeds the budget, introduce a separate hosted loader with
versioned assets while preserving the portable artifact. Avoid adding asynchronous
network dependencies to `file://` mode incidentally.

## Build and publication boundary

`python scripts/build_site.py` builds the web artifact using the Python standard
library. Full PDF/Anki regeneration is separate: `python scripts/build.py` needs
the pinned dependencies in `requirements.txt`. Generated exports remain committed
because offline downloads are a product feature. Do not edit generated HTML or
study guides as their source.

The packager is importable without side effects. It rejects escaped source and
destination paths, missing local links, hidden publication files and unexpected
files in `dist`. It does not delete unexpected user files. The manifest records
every published asset hash. Publication checks text files for likely credentials before copying. The generated `_headers` contains hashes of all three pages’ inline scripts and styles. Only the simulator is additionally published as a standalone worker script. With identical input bytes and the same Python/zlib
toolchain, ZIP metadata and ordering are deterministic. PDF regeneration has its
own toolchain and metadata; byte-identical PDFs are not claimed.

## Remaining technical debt

The client still has shared feature state, dense legacy source formatting and CSS
overrides accumulated during design iterations. A future feature should extract
the state it owns behind a small interface and consolidate the CSS it touches.
Do not reformat or replace the entire app without behavior coverage. Source-text
localization is guarded against stale replacements but remains more fragile than
explicit message keys; a gradual message-key migration is the preferred next
architectural step. These limitations are documented, not represented as fixed.
