"""Generate the public repository guide from canonical curriculum counts."""
import json
from study_catalog import is_cloud
from study_topics import topic_catalog
from guided_lessons import load_lessons


def write_readme(root, modules, questions, visuals, date, quizzes):
    topics = topic_catalog(modules)
    task_count = sum(len(json.loads(path.read_text(encoding='utf-8-sig'))) for path in (root / 'coding').glob('*.json'))
    rapid_count = sum(len(json.loads(path.read_text(encoding='utf-8-sig'))) for path in (root / 'interviews').glob('*.json'))
    cloud = sum(len(m['questions']) for m in modules if is_cloud(m))
    lessons = load_lessons(root, {q['id'] for q in questions})
    lesson_questions = {qid for lesson in lessons for qid in lesson['questions']}
    rap_ids = {qid for topic in topics if topic['id'] == 'rap' for section in topic['sections'] for qid in section['questionIds']}
    text = f"""# ABAP Interview Studio

An English/Russian interview preparation app focused on ABAP Cloud, RAP and Clean Core, with classic ABAP, OO patterns, CDS, SQL/HANA, SAP Fiori, SAPUI5, integration, operations and architecture decisions.

**{len(questions)} study questions, {len(quizzes)} authored multiple-choice challenges, {len(visuals)} teaching visuals and {len(topics)} topics.** ABAP Cloud, RAP and Clean Core form the largest curriculum track: {cloud} questions. Content reviewed {date}.

## Open the app

Open the hosted app: **https://abap-interview-studio.pages.dev/**. Cloudflare Pages publishes successful builds from this repository's `main` branch automatically. See [Deployment](docs/Deployment.md) for build settings and verification.

For offline use, download this repository, keep its folders together and open `START_HERE.html`. GitHub's file viewer does not execute the app.

[Browse SAP Fiori](https://abap-interview-studio.pages.dev/#topic=fiori) · [Explore architect scenarios](https://abap-interview-studio.pages.dev/#topic=architect) · [Compare OData and RFC](https://abap-interview-studio.pages.dev/#q-ODATA-13)

## Browse and review

- Switch EN/RU in the top bar. Questions, explanations, practice choices, worked-example steps and interface text are authored in both languages. Technical identifiers and executable code stay unchanged. Language switching preserves the current question, lesson step and ongoing practice session. See [Localization](docs/Localization.md) for scope and maintenance.
- Open a topic to scan its questions and short answers. Select a question for an example, common pitfalls and references. Filter by Core, Applied or Advanced and sort by recommended order or question ID. The {len(topics)} optional topic paths include prerequisites, named next steps and a final checkpoint. Opened questions are tracked separately from readiness. See [Learning design](docs/Learning.md).
- Open a question's code example, select a step to highlight its lines, and read what happens. Use the larger code view or copy the excerpt. Explanation shows a compact diagram preview with an enlarged viewer. Teaching fragments state their prerequisites and link to primary sources.
- Switch between light and dark with the animated sun/moon control. Reading preferences include system appearance, larger answer text and a focus mode that hides topic navigation. Theme and reading choices stay in this browser.
- Save questions into a personal collection, resume the last opened question and move between neighboring questions in a subtopic.
- Choose Explanation, Code or Step by step where available. The explanation starts with the short answer and one concrete example; extended material is in one optional details section. Visual references open directly in a readable diagram viewer, without tiny previews.
- Open Guided lessons in the sidebar to browse {len(lessons)} authored examples linked to {len(lesson_questions)} questions, covering RAP/CDS/Clean Core, LUW/locks, RFC/workers, HTTP/JSON, IDoc/AIF, patterns, SQL and testing. Each step changes the current process stage and example data. Values illustrate scenarios; they are not a live SAP simulation.
- Guided views are also available after revealing a practice answer. One step navigator follows changing example data, showing previous values when a state changes. Sources and scope remain available.
- Choose questions, short answers or full answers. Your selection persists across visits. Reading preferences provide a global Explanation/Code default; questions without code fall back to Explanation. Step by step remains a question-specific choice.
- Search the whole library with Ctrl+K / Cmd+K. The text filter narrows the current view. Both understand bilingual technical terms, common spellings, IDs and code fragments.
- Interview practice covers every question: answer aloud, reveal the model and self-rate 0-3.
- Multiple-choice practice has four authored options with explanations. First-correct-concept XP stays separate from spoken readiness. RAP contains {len(rap_ids)} study questions, of which {sum(q['questionId'] in rap_ids for q in quizzes)} have multiple-choice challenges.
- Search during practice and use Resume practice to return to the same session within the page. Reload preserves saved progress, not an unfinished session queue.
- Progress and saved questions stay in this browser; devices do not synchronize automatically. Downloadable study materials remain in the repository.

## Optional interview tools

- [Live coding](https://abap-interview-studio.pages.dev/coding) offers {task_count} original ABAP tasks. Write a method body, run the supplied cases locally, compare results and open an explained solution. The bounded interpreter handles an ABAP subset. A passing run covers the supplied inputs only.
- [Interviewer](https://abap-interview-studio.pages.dev/interview) builds editable question plans for Junior, Middle, Senior and Architect roles. Select the vacancy, refine the topics and add optional live coding. A bank of {rapid_count} yes/no questions supports 10, 15 or 20 prompts with explanations and follow-ups.
- Both tools work offline. Vacancy keywords, interview notes and code drafts stay in the current page. See the [tool guide](docs/Interview_Tools.md) for limitations and the difference between study and presentation modes.

## Study formats

| Resource | Purpose |
| --- | --- |
| [Handbook](pdf/ABAP_Interview_Handbook.pdf) | Complete answers and references |
| [Senior mock](pdf/ABAP_Cloud_Senior_Mock.pdf) | Six connected interview cases |
| [Quick revision](pdf/ABAP_Quick_Revision.pdf) | Essential decisions and foundations |
| [Practice workbook](pdf/ABAP_Practice_Workbook.pdf) | Supporting scenarios and study routes |
| [Visual atlas](pdf/ABAP_Visual_Atlas.pdf) | Illustrated mechanisms and failure boundaries |
| [Text Anki](flashcards/ABAP_Interview_Anki.tsv) | Full question bank |
| [Illustrated Anki](flashcards/ABAP_Interview_Illustrated_Anki.tsv) | Same questions; copy PNGs from flashcards/media |
| [Senior Anki](flashcards/ABAP_Cloud_Senior_Anki.tsv) | Focused Cloud senior subset |
| [Study plan](study/Study_Plan.md) | Topic paths, decisions and example-based review |
| [Topic map](study/Topic_Map.md) | Question-by-question curriculum |
| [Worked code examples](study/Code_Examples.md) | Code excerpts, explanations, outcomes and sources |

Choose one full Anki edition; the senior deck is a subset rather than extra unique questions.

## Topics

| Topic | Questions |
| --- | ---: |
"""
    for topic in topics:
        text += f"| {topic['title']} | {sum(len(s['questionIds']) for s in topic['sections'])} |\n"
    text += """
## Evidence

Technical questions carry primary references and release/context notes. Personal-story prompts require your own truthful project evidence. See the [bilingual content and interface review](review/Study_Review_2026_12.md), [window functions, memory and estimation review](review/Windows_Memory_Estimation_2026_10_13.md), [Core and Applied coverage review](review/Core_Applied_Coverage_2026_10_13.md), [180-prompt comparison](review/Attachment_Coverage_2026_10_13.md), [October content and reading review](review/Content_Review_2026_10.md), [plain-language revision](review/Plain_Language_Review.md), [earlier content review](review/Review_Findings.md), [source register](review/Sources.md), [market research](review/Market_Research.md) and [visual provenance](review/Visual_Provenance.md). Examples are study scenarios; no SAP runtime execution or production performance result is claimed.

## Build and deploy

Run `python scripts/build_site.py` to create the static `dist` directory and `dist.zip`. The hosting build needs Python's standard library only. For Cloudflare Pages use project `abap-interview-studio`, production branch `main`, build command `python scripts/build_site.py` and output directory `dist`. See the [deployment guide](docs/Deployment.md).

For content changes, edit `content/*.json` and `quiz/*.json`, install `requirements.txt`, regenerate with `python scripts/build.py`, and run `python scripts/validate.py` before building the site. Existing question IDs keep browser progress and Anki updates compatible. The app source is in `scripts/study-template.html`, `scripts/studio*.js`, `scripts/library.css`, `scripts/calm.css`, `scripts/lessons.css`, `lessons/*.json`, `scripts/practice.css` and `scripts/usability.css`.

This public repository contains the reviewed app and publishable study materials. Personal source documents, old private Git history, credentials and learner progress exports are excluded.
"""
    (root / 'README.md').write_text(text, encoding='utf-8')
