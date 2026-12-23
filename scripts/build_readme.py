"""Generate the repository overview from the published curriculum."""
import json

from code_examples import load_examples
from guided_lessons import load_lessons
from study_topics import topic_catalog


def records(folder):
    return [item for path in sorted(folder.glob('*.json'))
            for item in json.loads(path.read_text(encoding='utf-8-sig'))]


def write_readme(root, modules, questions, visuals, date, quizzes):
    topics = topic_catalog(modules)
    sections = sum(len(topic['sections']) for topic in topics)
    tasks = records(root / 'content/coding')
    checks = sum(len(task['cases']) for task in tasks)
    rapid = records(root / 'content/interview')
    ids = {question['id'] for question in questions}
    lessons = load_lessons(root, ids)
    examples = load_examples(root, ids)
    site = 'https://abap-interview-studio.pages.dev'
    repo = 'https://github.com/Rykhard/ABAP-Interview-Studio'

    text = f"""# ABAP Interview Studio

[![Quality]({repo}/actions/workflows/quality.yml/badge.svg?branch=main)]({repo}/actions/workflows/quality.yml)

An English and Russian study library for SAP developers and technical interviewers. Browse **{len(questions)} questions in {len(topics)} topics**, read the short answer, then open a worked example, a common pitfall or the source documentation.

**[Open in English]({site}/?lang=en) · [Open in Russian]({site}/?lang=ru) · [Live coding]({site}/coding) · [Interviewer]({site}/interview)**

[![The study library with four subject groups, topic counts and bilingual search](assets/preview/library.png)]({site}/)

## Find a question

Start with the [topic map](study/Topic_Map.md) or press `Ctrl/Cmd + K` in the app. Search by question ID, a bilingual technical term or an ABAP fragment. Sort topics by subject, title or question count. Save a shortlist and return to it in the same browser.

| Start here | What you can review |
| --- | --- |
| [ABAP and OO]({site}/#topic=abap) | Table keys, object design, exceptions and [SQL performance]({site}/#topic=sql) |
| [RAP]({site}/#topic=rap) | Business objects, draft activation, EML and the save sequence |
| [SAP Fiori and SAPUI5]({site}/#topic=fiori) | Fiori elements, annotations, navigation and binding paths |
| [OData or RFC]({site}/#q-ODATA-13) | Service contracts, messages and transaction boundaries |
| [SAP architecture]({site}/#topic=architect) | Integration choices, migrations, recovery and trade-offs |

The [study plan](study/Study_Plan.md) helps navigate {sections} sections. Explore {len(examples)} [code walkthroughs](study/Code_Examples.md), {len(lessons)} [guided lessons](study/Guided_Lessons.md), {len(visuals)} [visuals](visuals/README.md) and {len(quizzes)} optional multiple-choice scenarios. Find [sources by topic](review/Sources.md) or see the [bilingual review](review/Study_Review_2026_12.md) for checks and limitations. Study content reviewed {date}.

## Practice and interviews

- **[Live coding]({site}/coding)** includes {len(tasks)} original tasks with {checks} test cases. Write a method body, inspect each result and compare it with an explained solution. The browser runs a limited ABAP interpreter. Verify production code on the target SAP release.
- **[Interviewer]({site}/interview)** builds an editable plan for Junior, Middle, Senior or Architect roles. Add a coding task or a round of 10, 15 or 20 prompts from a bank of {len(rapid)} yes/no questions. Each includes a reason and a follow-up.
- The [tool guide](docs/Interview_Tools.md) explains what stays in memory and how to share a question without showing the answer. The optional [job assistant](docs/Job_Preparation.md) uses a separate hosted service.

## Take it offline

[Download the repository]({repo}/archive/refs/heads/main.zip), extract the archive and open `START_HERE.html`. Keep the folders together. Reading, search, live coding and interviews work without an account or connection. Browser progress stays on the current device and origin.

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

[Architecture](docs/Architecture.md) · [Writing content](docs/Learning.md) · [Localization](docs/Localization.md) · [Deployment](docs/Deployment.md) · [Security]({repo}/blob/main/SECURITY.md)
"""
    (root / 'README.md').write_text(text, encoding='utf-8', newline='\n')
