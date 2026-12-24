# Study library review, 24 December 2026

This revision compares the study bank with commit `4d11fe65`. The library is for developers refreshing a topic before a technical conversation. Reading, looking up a specific question and inspecting code are the primary activities.

## Published subject catalogue

The [topic map](../study/Topic_Map.md) now groups 425 questions into 17 topics and 67 sections under six subject areas. The English and Russian editions use the same IDs and source URLs. The 346 retained questions from the original edition all have revised short answers. The redesign adds 79 new questions. The seven retired personal interview prompts are absent from the active catalogue.

| Current check | English | Russian |
| --- | ---: | ---: |
| Questions with short answers, details, pitfalls and references | 425 | 425 |
| Mean short answer length in words | 36.9 | 31.5 |
| Longest short answer in words | 45 | 41 |
| Reference notes across 411 question source URLs | 654 | 654 |
| Multiple-choice scenarios with individual explanations | 148 | 148 |
| Yes/no prompts with reasoning and follow-ups | 248 | 248 |
| Prepared comparisons | 12 | 12 |
| Live coding exercises | 119 | 119 |

[The source register](Sources.md) also covers lessons, examples and module reading. Each question appears once in the topic tree. Every topic offers optional practice and a reading path. Checks compare ID coverage, levels, answer keys, paired sources and repeated text. A similar pair of security questions became a protocol comparison and a concrete [Gateway save failure](https://abap-interview-studio.pages.dev/#q-ODATA-09). The [SAP Gateway documentation](https://help.sap.com/docs/r/68bf513362174d54b58cddec28794093/7.5.23/en-US/b35c22518bc72214e10000000a44176d.html) describes the token exchange.

The follow-up builds on `751de22`, which retired the stories section and left 369 questions. The six new modules cover IAM, Adobe Forms, Cloud Integration, AI-assisted development, technical leadership and ABAP tooling. OData has its own topic. Search and interviewer tests cover the new vocabulary and existing question IDs.

## Horizon edition

The starting point is `492681b`. All 425 study IDs stay in the catalogue. The new directory puts ABAP SQL and performance next to CDS. Security and IAM are the main entry for access topics. DCL stays alongside CDS, and the RAP material still covers behavior authorization. Adobe Forms sits with integration and output.

All 425 questions have editorial links to related material. There are 240 groups of two to four questions. Learning prerequisites and close matches from the same section fill the remaining places. The 12 comparison tables use aligned rows in both languages. A custom comparison reads the original answers directly. The new coding paths include five SQL and six EML exercises with 88 synthetic examples. The earlier coding bank remains accessible. The additional 48 rapid prompts cover Core ABAP and RAP equally.

## Initial review at `e17d89e`

| Check | English | Russian |
| --- | ---: | ---: |
| Previously published questions reviewed | 353 | 353 |
| Revised short answers | 353 | 353 |
| Revised explanations and examples | 353 | 353 |
| Previous mean short answer length in words | 57.1 | 45.6 |
| Revised mean for those same questions | 37.7 | 32.5 |
| Original quiz prompts reviewed and rewritten | 123 | 123 |
| Revised option explanations | 492 | 492 |
| New study questions | 23 | 23 |

Word counts split on whitespace, including technical identifiers. Technical accuracy was reviewed separately. That revision contained 376 questions across 12 topics, 132 optional multiple-choice scenarios, 111 code examples and 28 guided lessons. Six personal experience prompts require the reader's own evidence. The other 370 questions include references.

## What changed

- Leads with a direct answer. Readers can open a worked example, limits, optional follow-ups and evidence. The English and Russian versions use the same technical IDs and code.
- Reworked technical explanations of RAP transaction ownership, failures, drafts, ETags, authorization, ABAP internal tables, SQL cardinality, memory, CDS test doubles, remote retries, RFC and IDoc recovery.
- Checked RAP function examples against the [SAP implementation contract](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/ae03d12ff94a45bca1303f1d1d165cb9.html). The examples call out omitted response handling. Check generated response types against the target release.
- Added [OData compared with RFC](../topics/07-odata-fiori.md), including service metadata, business messages and transaction boundaries.
- Added [SAP Fiori and SAPUI5](../topics/26-fiori-ui5.md) with ten questions, three code walkthroughs, a reading path and five scenarios. The descriptor example assumes [SAPUI5 1.110 or newer](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/71a855cfc8ad43b2b19f03bcce65bef4.html?locale=en-US&state=PRODUCTION&version=1.149).
- Added [architect interviews](../topics/27-sap-architecture.md) with twelve original scenarios, follow-ups, assessment criteria, a reading path and four optional quizzes. The cases draw on [SAP requirements and risk management](https://learning.sap.com/courses/intelligent-enterprise-architecture-fundamentals/handling-requirements-risk-and-decision-management), [integration assessment](https://learning.sap.com/courses/introducing-the-architectural-methodologies/exploring-sap-integration-solution-advisory-methodology_cebaef26-ccb1-4686-9454-d43915ded270), migration, service resilience and operations. They represent recurring responsibilities. No interview frequency ranking is implied.
- Preserved question IDs, original quiz keys and existing Anki first fields. The importer can recognize older cards even where the browser and handbook now use a more precise title.

## Second review of the initial release

The final pass covered all 376 question pairs, all 528 multiple-choice options, 111 worked examples, 135 lesson steps and 70 visuals. We checked cases where the order of operations changes the answer. These include the difference between activating a draft and saving it, when to resolve a late number with `CONVERT KEY OF`, which requests in an OData batch succeed together, and what to do when an update has no changed fields. The Russian texts, labels and descriptions were reviewed against the same examples as the English originals.

Each language has 565 reading notes across 337 distinct URLs. Each note identifies a point to check in its source. Tests guard against repeated guidance under one question. The review replaced generic landing pages and indirect references with focused lessons where possible, including [Clean Core levels and ATC priorities](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) and [save options in managed RAP](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-data-access-in-managed-business-objects_e4707eaa-55bd-4e46-9b84-5c1f3946a9fd). External documentation can move or require sign-in.

At that initial review, the [optional interview tools](../docs/Interview_Tools.md) contained 108 coding tasks and 140 yes/no prompts. The rapid prompts split evenly between yes and no. Each points to a source question and includes an explanation and a follow-up. That version checked 975 input sets. We also exercised the fixed reference solutions using a local ABAP transpiler. Neither checker provides SAP runtime validation.

## Verification and limits

The December 24 link review covered 450 distinct HTTPS destinations across questions, examples, lessons and module reading, with fragments grouped by page. Eighteen links to retired SAP Learning pages were updated in both languages and the printable and offline materials. The replacement pages opened with the expected titles. This check covers reachability at review time. It cannot confirm every anchor, release difference or future sign-in requirement.

Each of the 70 illustrations has a short reading list drawn from the questions it explains. The gallery and PDF use the same 170 links. For example, the paging diagram covers OData queries, total count and the RAP paging interface.

The release checks compare source and compiled data, localized structure, example code and line ranges, topic membership, prerequisite paths, quiz keys, links, Anki backs, PDF text and browser journeys. The build rejects unapproved assets and recognizable credential patterns in published text. Browser progress belongs to the current browser and origin.

Editorial and documentation checks cannot establish compatibility with every SAP release. Examples include illustrative objects, partial methods and service contracts. Confirm availability, activation, permissions and business outcomes in a suitable SAP test system before reusing a fragment. No SAP activation, ABAP Unit, ATC or production benchmark is claimed.
