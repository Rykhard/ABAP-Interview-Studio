"""Generate the repository overview from the published curriculum."""
import json

from study_catalog import REVIEW_DATE


def records(folder):
    return [item for path in sorted(folder.glob('*.json'))
            for item in json.loads(path.read_text(encoding='utf-8-sig'))]


def write_readme(root, topics, questions, visuals, quizzes, lessons, examples):
    sections = sum(len(topic['sections']) for topic in topics)
    skills = json.loads((root / 'content/curriculum.json').read_text(encoding='utf-8'))['skills']
    tasks = records(root / 'content/coding')
    matrices = json.loads((root / 'content/reading.json').read_text(encoding='utf-8'))['comparisons']
    checks = sum(len(task['cases']) for task in tasks)
    rapid = records(root / 'content/interview')
    site = 'https://abap-interview-studio.pages.dev'
    repo = 'https://github.com/Rykhard/ABAP-Interview-Studio'

    by_id = {topic['id']: topic['title'] for topic in topics}
    rows = []
    for skill in skills:
        links = [f"[{by_id[key]}]({site}/#topic={key})" for key in skill['topics']]
        rows.append(f"| {skill['title']} | {' · '.join(links)} |")
    skill_table = '\n'.join(rows)

    text = f"""# ABAP Interview Studio

[![Quality]({repo}/actions/workflows/quality.yml/badge.svg?branch=main)]({repo}/actions/workflows/quality.yml)

An English and Russian study library for SAP developers and technical interviewers. Browse **{len(questions)} questions in {len(topics)} topics** across {len(skills)} subject areas, read the short answer, then open a worked example, a common pitfall or the source documentation.

**[Open in English]({site}/?lang=en) · [Open in Russian]({site}/?lang=ru) · [Live coding]({site}/coding) · [Interviewer]({site}/interview)**

[![The study library with subject areas, topic counts and bilingual search](public/assets/preview/library.png)]({site}/)

## Find a question

Start with the [topic map](public/study/Topic_Map.md) or press `Ctrl/Cmd + K` in the app. Search by question ID, a bilingual technical term or an ABAP fragment. Try [OData vs RFC]({site}/#q-ODATA-13), [MCP]({site}/#q-AI-04) or [a CDS annotation]({site}/#q-FIORI-03). Sort topics by subject, title or question count. Save a shortlist, mark what you know and use **My learning** to choose your level, topics and next questions.

- **Quick view** reveals the answer and a pitfall inside search results.
- **Focus** opens a question with its list alongside it. Use the left and right arrow keys to move through the list. **Zen** hides navigation while you read.
- **Related questions** connect ideas such as [EML]({site}/#q-RAP-08), the transactional buffer and the save sequence.
- **Compare** offers {len(matrices)} prepared comparisons or a side-by-side view of any two questions.

| Subject | Open a topic |
| --- | --- |
{skill_table}

The [study plan](public/study/Study_Plan.md) helps navigate {sections} sections. Explore {len(examples)} [code walkthroughs](public/study/Code_Examples.md), {len(lessons)} [guided lessons](public/study/Guided_Lessons.md), {len(visuals)} [visuals](public/visuals/README.md) and {len(quizzes)} optional multiple-choice scenarios. Find [sources by topic](public/review/Sources.md) or see the [bilingual review](public/review/Study_Review_2026_12.md) for checks and limitations. Study content reviewed {REVIEW_DATE}.

## Practice and interviews

- **[Live coding]({site}/coding)** opens with three short paths for internal tables, [SQL joins]({site}/coding#DBQ-03) and [RAP EML]({site}/coding#EMLX-01). All {len(tasks)} exercises and {checks:,} test cases remain available. Try a solution and inspect each result. The browser runs a limited ABAP interpreter. Verify production code on the target SAP release.
- **[Interviewer]({site}/interview)** builds an editable plan for Junior, Middle, Senior or Architect roles. Add a coding task or a round of 10, 15 or 20 prompts from a bank of {len(rapid)} yes/no questions. Use Core ABAP, RAP, both or the interview plan. Save a template or choose your own rapid round. Each prompt includes a reason and a follow-up.
- The [tool guide](public/docs/Interview_Tools.md) explains what stays in memory and how to share a question without showing the answer. The optional [job assistant](public/docs/Job_Preparation.md) uses a separate hosted service.

## Keep your place

Reading works without registration. Guests keep bookmarks, study settings, collections and results in their browser. Guest reading history is optional. Open **Account → Privacy and cookies** to manage this device.

On the hosted site, **Account** lists the sign-in methods the operator has enabled. A signed-in reader can sync study progress and templates across devices, import guest data by choice and save individual coding drafts. Share a read-only list of questions for seven days or revoke the link sooner. Interview notes, vacancy text and candidate responses stay outside the account.

[Privacy notice]({site}/privacy) · [Account setup and recovery](server/accounts/README.md)

## Take it offline

[Download the repository]({repo}/archive/refs/heads/main.zip), extract it and open [`public/START_HERE.html`](public/START_HERE.html) in a browser. The [`public/`](public/) folder contains the whole portable edition. Keep its files together. Reading, search, live coding and interviews work without an account or connection. Browser progress stays on the current device and origin.

| Format | Downloads |
| --- | --- |
| Reference | [Handbook](public/pdf/ABAP_Interview_Handbook.pdf) · [Quick revision](public/pdf/ABAP_Quick_Revision.pdf) · [Visual atlas](public/pdf/ABAP_Visual_Atlas.pdf) |
| Practice | [Workbook](public/pdf/ABAP_Practice_Workbook.pdf) · [Senior mock interview](public/pdf/ABAP_Cloud_Senior_Mock.pdf) |
| Anki | [Text](public/flashcards/ABAP_Interview_Anki.tsv) · [Illustrated](public/flashcards/ABAP_Interview_Illustrated_Anki.tsv) · [Senior subset](public/flashcards/ABAP_Cloud_Senior_Anki.tsv) |

Choose one full Anki edition. For illustrated cards, copy the PNG files from `public/flashcards/media` to the Anki media folder. The printable and Anki editions are in English.

## Repository map

| Folder | Contents |
| --- | --- |
| [`content/`](content/) | Questions, lessons, quizzes, [reading paths](content/curriculum.json), [comparisons](content/reading.json), exercises and rapid prompts in English and Russian |
| [`src/`](src/) | [Product brief](src/PRODUCT.md), [design notes](src/DESIGN.md), library, coding editor, interviewer and shared search |
| [`public/`](public/) | Offline entry pages, study guides, print editions, diagrams and [references](public/review/Sources.md) |
| [`scripts/`](scripts/) | Content builders, illustrations and publication checks |
| [`functions/`](functions/) and [`server/`](server/) | Optional Pages services, Better Auth, catalog validation and D1 migrations |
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
"""
    (root / 'README.md').write_text(text, encoding='utf-8', newline='\n')

    portable = f"""# ABAP Interview Studio · Offline edition

Open [START_HERE.html](START_HERE.html) in a browser. Keep the files in this folder together when moving or copying the library. You can study in English or Russian without an account.

| Open | Contents |
| --- | --- |
| [Topic map](study/Topic_Map.md) | {len(questions)} questions across {len(skills)} skill groups, {len(topics)} topics and {sections} sections |
| [Code examples](study/Code_Examples.md) | {len(examples)} annotated examples and their sources |
| [Guided lessons](study/Guided_Lessons.md) | {len(lessons)} lessons for a structured review |
| [Live coding](coding.html) | {len(tasks)} exercises in a browser simulator for a subset of ABAP |
| [Interviewer](interview.html) | Editable plans, short rounds and a candidate view |
| [Handbook](pdf/ABAP_Interview_Handbook.pdf) | Printable English answers |
| [Flashcards](flashcards/ABAP_Interview_Anki.tsv) | Text deck for Anki |

[Source register](review/Sources.md) · [Study plan](study/Study_Plan.md) · [Tool guide](docs/Interview_Tools.md) · [Project on GitHub]({repo})
"""
    (root / 'public/README.md').write_text(portable, encoding='utf-8', newline='\n')
