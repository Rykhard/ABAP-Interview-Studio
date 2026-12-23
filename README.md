# ABAP Interview Studio

[![Quality](https://github.com/Rykhard/ABAP-Interview-Studio/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/Rykhard/ABAP-Interview-Studio/actions/workflows/quality.yml)

An English and Russian study library for SAP developers and technical interviewers. Browse **369 questions in 11 topics**, read the short answer, then open a worked example, a common pitfall or the source documentation.

**[Open in English](https://abap-interview-studio.pages.dev/?lang=en) · [Open in Russian](https://abap-interview-studio.pages.dev/?lang=ru) · [Live coding](https://abap-interview-studio.pages.dev/coding) · [Interviewer](https://abap-interview-studio.pages.dev/interview)**

[![The study library with four subject groups, topic counts and bilingual search](assets/preview/library.png)](https://abap-interview-studio.pages.dev/)

## Find a question

Start with the [topic map](study/Topic_Map.md) or press `Ctrl/Cmd + K` in the app. Search by question ID, a bilingual technical term or an ABAP fragment. Sort topics by subject, title or question count. Save a shortlist and return to it in the same browser.

| Start here | What you can review |
| --- | --- |
| [ABAP and OO](https://abap-interview-studio.pages.dev/#topic=abap) | Table keys, object design, exceptions and [SQL performance](https://abap-interview-studio.pages.dev/#topic=sql) |
| [RAP](https://abap-interview-studio.pages.dev/#topic=rap) | Business objects, draft activation, EML and the save sequence |
| [SAP Fiori and SAPUI5](https://abap-interview-studio.pages.dev/#topic=fiori) | Fiori elements, annotations, navigation and binding paths |
| [OData or RFC](https://abap-interview-studio.pages.dev/#q-ODATA-13) | Service contracts, messages and transaction boundaries |
| [SAP architecture](https://abap-interview-studio.pages.dev/#topic=architect) | Integration choices, migrations, recovery and trade-offs |

The [study plan](study/Study_Plan.md) helps navigate 47 sections. Explore 111 [code walkthroughs](study/Code_Examples.md), 28 [guided lessons](study/Guided_Lessons.md), 70 [visuals](visuals/README.md) and 132 optional multiple-choice scenarios. Find [sources by topic](review/Sources.md) or see the [bilingual review](review/Study_Review_2026_12.md) for checks and limitations. Study content reviewed 23 December 2026.

## Practice and interviews

- **[Live coding](https://abap-interview-studio.pages.dev/coding)** includes 108 original tasks with 975 test cases. Write a method body, inspect each result and compare it with an explained solution. The browser runs a limited ABAP interpreter. Verify production code on the target SAP release.
- **[Interviewer](https://abap-interview-studio.pages.dev/interview)** builds an editable plan for Junior, Middle, Senior or Architect roles. Add a coding task or a round of 10, 15 or 20 prompts from a bank of 140 yes/no questions. Each includes a reason and a follow-up.
- The [tool guide](docs/Interview_Tools.md) explains what stays in memory and how to share a question without showing the answer. The optional [job assistant](docs/Job_Preparation.md) uses a separate hosted service.

## Take it offline

[Download the repository](https://github.com/Rykhard/ABAP-Interview-Studio/archive/refs/heads/main.zip), extract the archive and open `START_HERE.html`. Keep the folders together. Reading, search, live coding and interviews work without an account or connection. Browser progress stays on the current device and origin.

| Format | Downloads |
| --- | --- |
| Reference | [Handbook](pdf/ABAP_Interview_Handbook.pdf) · [Quick revision](pdf/ABAP_Quick_Revision.pdf) · [Visual atlas](pdf/ABAP_Visual_Atlas.pdf) |
| Practice | [Workbook](pdf/ABAP_Practice_Workbook.pdf) · [Senior mock interview](pdf/ABAP_Cloud_Senior_Mock.pdf) |
| Anki | [Text](flashcards/ABAP_Interview_Anki.tsv) · [Illustrated](flashcards/ABAP_Interview_Illustrated_Anki.tsv) · [Senior subset](flashcards/ABAP_Cloud_Senior_Anki.tsv) |

Choose one full Anki edition. For illustrated cards, copy the PNG files from `flashcards/media` to the Anki media folder. The printable and Anki editions are in English.

## Repository map

| Path | Purpose |
| --- | --- |
| `content/en/` and `content/ru/` | Paired questions, quizzes, lessons, code explanations and localization |
| `content/coding/` and `content/interview/` | Bilingual coding fixtures and rapid prompts |
| `curriculum/` | Study levels, prerequisites and reading paths |
| `src/library/`, `src/coding/`, `src/interview/` | Browser source for each page |
| `src/shared/` | Search terms and common tool components |
| `scripts/` | Python builders, diagram generators and publication checks |
| `functions/api/` and `server/` | Optional Pages Function, matching logic and D1 schema |
| `tests/` | Browser tests, data tests, service checks and evaluation fixtures |
| `docs/` and `review/` | Maintenance guides, [sources](review/Sources.md) and dated reviews |

Edit the sources first. The three root HTML files, topic guides, generated diagrams, PDFs and decks are committed so a checkout is usable offline. The web build uses only the Python standard library.

```sh
python scripts/build_site.py
node tests/serve.cjs
```

Open [localhost](http://127.0.0.1:8794/). For a full rebuild or a pull request, follow the [development guide](docs/Development.md).

[Architecture](docs/Architecture.md) · [Writing content](docs/Learning.md) · [Localization](docs/Localization.md) · [Deployment](docs/Deployment.md) · [Security](https://github.com/Rykhard/ABAP-Interview-Studio/blob/main/SECURITY.md)
