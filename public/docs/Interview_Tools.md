# Live coding and interviewer guide

The [study library](../START_HERE.html) remains the home page. The two optional tools run in English and Russian and also work when the folder is opened offline. There is no SAP connection or external AI service in either tool.

## Live coding

[Open the coding workspace](../coding.html). Switch among **Internal tables**, **SELECT & JOIN** and **RAP · EML**. The first path covers seven common tasks. The other paths contain five queries and six EML exercises. **All tasks** lets you search the complete bank by ID, technique or title. Start with the problem and its input and result types. Write the method body only. Assign the answer to `result`, then use **Run checks** or Ctrl/Cmd + Enter. The simulator resets the inputs and result for each case. Select a failing case to compare the values. A reported line is a link back into the editor.

- **Hint** suggests an approach. **Show solution** opens a separate example with an explanation. Running or copying the example leaves the draft in place.
- An independent solution can use a different algorithm. The checker compares results, including table order. It does not award a pass based on a keyword or textual match.
- Switching tasks or languages on the same page retains drafts in memory. Reloading clears unsaved edits. When signed in, choose **Account draft** to save, load or delete a solution for the current exercise. The editor never uploads code automatically. Study progress follows your guest browser or signed-in account. Coding in candidate mode has no account controls or progress sync.
- Use only invented examples. Never paste credentials, private code or customer data.

The full bank has 119 tasks with 1,063 fixed cases across eight groups. The original six groups cover internal table access and ordering, record updates, text and imports, business rules, grouping and totals, and matching related datasets. Each task has a reference solution, at least five independent inputs, a follow-up question and related study cards. Estimates in minutes are suggestions.

### SQL and EML exercises

[DBQ-03](../coding.html#DBQ-03) joins order and customer rows. Use the named in-memory tables in the prompt. Check the column order, missing matches, duplicates and sort keys. The SQL subset supports the individual tasks in this path. It has no database, optimizer or execution plan.

[EMLX-03](../coding.html#EMLX-03) updates a ticket priority and reads it back. The non-draft teaching object has a local buffer with a few explicit business rules. Check `FAILED` before using a read result. A warning in `REPORTED` can accompany a successful update. Every input starts with a fresh buffer. There is no SAP object, lock, authorization check, transaction commit or live persistence.

For the full language, see [ABAP SQL joins](https://help.sap.com/docs/abap-cloud/abap-keyword/ABAPSELECT_JOIN.html) and [Entity Manipulation Language](https://help.sap.com/docs/abap-cloud/abap-rap/entity-manipulation-language-eml).

### Scope of the checker

The local interpreter accepts a bounded subset of ABAP. Open **Syntax** for the supported statement families. It handles integers, strings, booleans, structures with scalar components, local tables and selected expressions and statements. Inputs and table results use standard tables with empty keys. An unspecified sort order among equal keys is checked a second time with reversed ties. See SAP's [empty key rules](https://help.sap.com/docs/abap-cloud/abap-keyword/itab-empty-table-key).

A pass means every supplied example matched. A finite set of cases cannot prove correctness or efficiency. The checker can reject valid ABAP outside its grammar and accept fragments that require changes for SAP activation. The checker omits SAP classes, system services and many type and conversion rules. Use ADT and a suitable test system for actual syntax checks, ABAP Unit, ATC, authorizations and performance testing.

The browser parses submissions as data. It never evaluates them as JavaScript. The hosted version uses a [same-origin worker](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/worker-src) with a 4.5-second outer timeout. The portable file uses the embedded bounded interpreter. Limits include 12,000 source characters, 3,200 tokens, 1,024 rows per table, 8,192 characters per string, 42 nesting levels and a per-case operation budget.

## Interviewer

[Open the interviewer](../interview.html). Select a vacancy profile and a candidate level. Use a short, anonymous list of requirements to influence ranking, then review the proposed plan. The optional text box uses local keyword matching. It is separate from the library's [job assistant](Job_Preparation.md).

1. Choose 5, 8 or 12 questions. Apply topic limits if the interview is specialized. A narrow filter can yield fewer questions. Review what the keyword matcher recognized. It cannot reliably interpret every requirement, negation or seniority signal in a job description.
2. Add, replace, reorder or remove questions. The manual picker can use the whole study library. **Copy questions** copies only the ordered question text. Reuse an agreed core set for the same position. Templates retain a neutral title, role, profile, topic IDs, ordered questions and optional exercise. They exclude the vacancy, marks, notes and responses.
3. Start the interview. Ask the question first. Reveal follow-ups, the model answer and any available assessment criteria when useful. **Questions only** hides notes and guidance for screen sharing.
4. Use a live coding task when the role calls for it. The separate interview tab hides hints, answers and study navigation. The site is an open study resource. These display controls cannot enforce exam security, prevent AI use or conceal the publicly available solution bank.
5. The optional quick round draws 10, 15 or 20 prompts from a bank of 300. The pool includes 52 questions on enhancements, SAP Fiori and SAPUI5. Choose **By plan**, **Core ABAP**, **RAP** or **ABAP + RAP**. The two dedicated pools have 40 prompts each. Each answer has a reason, a follow-up and a link to the source card. The 20-second timer is optional and can be paused. It never submits an answer or changes a score. Ask the candidate to explain why an answer changes under a different condition.
6. Review observations and open questions. The tool makes no hiring recommendation. Notes and responses are kept only in the current page. Replacing the plan clears notes after confirmation. Use **Clear notes & marks** on the summary or reload when finished.

### A reusable quick round

Open **Pick & save questions** or **My rounds**. Filter by topic or search for a word or study ID. Check prompts in the order you want to ask them. Start the selection directly, or give it a neutral name and save it. Reopen or delete a named round in the same dialog. A saved round contains its name and ordered prompt IDs. Templates and rounds are local for guests and sync when signed in. Avoid personal or vacancy data in names, especially on a shared device. Responses, candidate notes and the vacancy text stay out of saved rounds.

| Level | Listen for |
| --- | --- |
| Junior | An accurate explanation and a small example |
| Middle | An implementation sequence and a meaningful edge case |
| Senior | Failure handling, alternatives, and concrete evidence from delivery |
| Architect | System boundaries, measurable constraints, risk ownership and recovery |

## Basis and maintenance

The selection reflects recurring ABAP work and interview formats, without claiming a measured ranking of employer questions. The team reviewed SAP's [internal table examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md), [constructor expressions](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/05_Constructor_Expressions.md), [string operations](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/07_String_Processing.md), [community coding challenge](https://community.sap.com/t5/technology-blog-posts-by-sap/sap-community-code-challenge-dive-into-the-basics-of-abap/ba-p/13546101) and guidance on [structured interviews](https://www.opm.gov/policy-data-oversight/assessment-and-selection/structured-interviews/). Questions, fixtures and solutions were written for this site.

Edit `content/coding/*.json` for tasks and `content/interview/*.json` for rapid prompts. The interview guide reuses canonical answers, pitfalls, follow-ups and evidence. Keep IDs stable. Run `python scripts/build_site.py` before browser tests. The build validates bilingual fields, membership, fixture types, unique inputs and polarity coverage. `npm test` exercises the simulator on all references, alternate answers, boundary conditions and invalid input. `npm run test:browser` checks the hosted worker, portable fallback, multilingual editing and interview flows.
