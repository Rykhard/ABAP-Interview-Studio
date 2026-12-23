# ABAP Interview Studio

[![Quality](https://github.com/Rykhard/ABAP-Interview-Studio/actions/workflows/quality.yml/badge.svg?branch=main)](https://github.com/Rykhard/ABAP-Interview-Studio/actions/workflows/quality.yml)

An English and Russian study library for SAP developers and technical interviewers. Browse **425 questions in 17 topics** grouped by 9 skills, read the short answer, then open a worked example, a common pitfall or the source documentation.

**[Open in English](https://abap-interview-studio.pages.dev/?lang=en) · [Open in Russian](https://abap-interview-studio.pages.dev/?lang=ru) · [Live coding](https://abap-interview-studio.pages.dev/coding) · [Interviewer](https://abap-interview-studio.pages.dev/interview)**

[![The study library with skill groups, topic counts and bilingual search](public/assets/preview/library.png)](https://abap-interview-studio.pages.dev/)

## Find a question

Start with the [topic map](public/study/Topic_Map.md) or press `Ctrl/Cmd + K` in the app. Search by question ID, a bilingual technical term or an ABAP fragment. Try [OData vs RFC](https://abap-interview-studio.pages.dev/#q-ODATA-13), [MCP](https://abap-interview-studio.pages.dev/#q-AI-04) or [a CDS annotation](https://abap-interview-studio.pages.dev/#q-FIORI-03). Sort topics by skill, title or question count. Save a shortlist and return to it in the same browser.

| Skill | Open a topic |
| --- | --- |
| ABAP & RAP | [ABAP, OO & patterns](https://abap-interview-studio.pages.dev/#topic=abap) · [RAP business objects](https://abap-interview-studio.pages.dev/#topic=rap) |
| CDS & APIs | [CDS modeling & security](https://abap-interview-studio.pages.dev/#topic=cds) · [OData & SAP Gateway](https://abap-interview-studio.pages.dev/#topic=odata) |
| S/4HANA & extensibility | [ABAP Cloud architecture](https://abap-interview-studio.pages.dev/#topic=cloud) · [Clean Core & extensibility](https://abap-interview-studio.pages.dev/#topic=clean-core) · [Enhancements & workflow](https://abap-interview-studio.pages.dev/#topic=extensions) |
| UI & forms | [SAP Fiori & SAPUI5](https://abap-interview-studio.pages.dev/#topic=fiori) · [Adobe Forms](https://abap-interview-studio.pages.dev/#topic=forms) |
| Integration | [SAP interfaces & BTP](https://abap-interview-studio.pages.dev/#topic=integration) · [SAP Integration Suite](https://abap-interview-studio.pages.dev/#topic=cpi) |
| IAM & security | [Roles & authorizations](https://abap-interview-studio.pages.dev/#topic=iam) |
| Testing & performance | [ABAP Unit & ATC](https://abap-interview-studio.pages.dev/#topic=quality) · [SQL & HANA performance](https://abap-interview-studio.pages.dev/#topic=sql) |
| AI-assisted development | [AI tools for ABAP](https://abap-interview-studio.pages.dev/#topic=ai) |
| Architecture & delivery | [SAP solution architecture](https://abap-interview-studio.pages.dev/#topic=architect) · [Technical leadership](https://abap-interview-studio.pages.dev/#topic=delivery) |

The [study plan](public/study/Study_Plan.md) helps navigate 67 sections. Explore 111 [code walkthroughs](public/study/Code_Examples.md), 28 [guided lessons](public/study/Guided_Lessons.md), 70 [visuals](public/visuals/README.md) and 148 optional multiple-choice scenarios. Find [sources by topic](public/review/Sources.md) or see the [bilingual review](public/review/Study_Review_2026_12.md) for checks and limitations. Study content reviewed 23 December 2026.

## Practice and interviews

- **[Live coding](https://abap-interview-studio.pages.dev/coding)** includes 108 original tasks with 975 test cases. Write a method body, inspect each result and compare it with an explained solution. The browser runs a limited ABAP interpreter. Verify production code on the target SAP release.
- **[Interviewer](https://abap-interview-studio.pages.dev/interview)** builds an editable plan for Junior, Middle, Senior or Architect roles. Add a coding task or a round of 10, 15 or 20 prompts from a bank of 200 yes/no questions. Each includes a reason and a follow-up.
- The [tool guide](public/docs/Interview_Tools.md) explains what stays in memory and how to share a question without showing the answer. The optional [job assistant](public/docs/Job_Preparation.md) uses a separate hosted service.

## Take it offline

[Download the repository](https://github.com/Rykhard/ABAP-Interview-Studio/archive/refs/heads/main.zip), extract it and open [`public/START_HERE.html`](public/START_HERE.html) in a browser. The [`public/`](public/) folder contains the whole portable edition. Keep its files together. Reading, search, live coding and interviews work without an account or connection. Browser progress stays on the current device and origin.

| Format | Downloads |
| --- | --- |
| Reference | [Handbook](public/pdf/ABAP_Interview_Handbook.pdf) · [Quick revision](public/pdf/ABAP_Quick_Revision.pdf) · [Visual atlas](public/pdf/ABAP_Visual_Atlas.pdf) |
| Practice | [Workbook](public/pdf/ABAP_Practice_Workbook.pdf) · [Senior mock interview](public/pdf/ABAP_Cloud_Senior_Mock.pdf) |
| Anki | [Text](public/flashcards/ABAP_Interview_Anki.tsv) · [Illustrated](public/flashcards/ABAP_Interview_Illustrated_Anki.tsv) · [Senior subset](public/flashcards/ABAP_Cloud_Senior_Anki.tsv) |

Choose one full Anki edition. For illustrated cards, copy the PNG files from `public/flashcards/media` to the Anki media folder. The printable and Anki editions are in English.

## Repository map

| Folder | Contents |
| --- | --- |
| [`content/`](content/) | Questions, lessons, quizzes, [reading paths](content/curriculum.json), exercises and rapid prompts in English and Russian |
| [`src/`](src/) | [Product brief](src/PRODUCT.md), library, coding editor, interviewer and shared search |
| [`public/`](public/) | Offline entry pages, study guides, print editions, diagrams and [references](public/review/Sources.md) |
| [`scripts/`](scripts/) | Content builders, illustrations and publication checks |
| [`functions/`](functions/) and [`server/`](server/) | Optional Pages API, matching logic and D1 schema |
| [`tests/`](tests/) | Browser scenarios, unit checks, evaluation fixtures and local preview server |
| [`.github/`](.github/) | Quality workflow, contribution template and [security policy](.github/SECURITY.md) |

## Run locally

The web build uses the Python standard library. Run these commands from the repository root.

```sh
python scripts/build_site.py
node tests/serve.cjs
```

Open [localhost](http://127.0.0.1:8794/). For a full rebuild or a pull request, follow the [development guide](public/docs/Development.md).

[Architecture](public/docs/Architecture.md) · [Writing content](public/docs/Learning.md) · [Localization](public/docs/Localization.md) · [Deployment](public/docs/Deployment.md) · [Security](.github/SECURITY.md)
