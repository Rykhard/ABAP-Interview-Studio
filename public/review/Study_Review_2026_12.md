# Study library review, 24 December 2026

The library is for developers refreshing a topic before a technical conversation. Start with a short answer, then choose a worked example, an implementation or the reference material.

## Published subject catalogue

The [topic map](../study/Topic_Map.md) groups 475 questions into 18 topics and 75 sections across six subject areas. The English and Russian editions share IDs and source URLs. Each question appears once in the topic tree. Every topic offers optional practice and a reading path.

| Current check | English | Russian |
| --- | ---: | ---: |
| Questions with short answers, explanations, pitfalls and references | 475 | 475 |
| Mean short answer length in words | 36.4 | 31.2 |
| Longest short answer in words | 45 | 41 |
| Reference notes across 480 question source URLs | 747 | 747 |
| Questions with a worked code example | 189 | 189 |
| Code examples and walkthrough steps | 120 / 284 | 120 / 284 |
| Guided lessons and steps | 32 / 154 | 32 / 154 |
| Interactive examples and steps | 6 / 25 | 6 / 25 |
| Multiple-choice scenarios with individual explanations | 160 | 160 |
| Yes/no prompts with reasoning and follow-ups | 300 | 300 |
| Prepared comparisons | 25 | 25 |
| Live coding exercises | 119 | 119 |

## Explanation and enhancement review

The update retains all 425 study IDs from `905469e`. The [Enhancements, BAdIs and workflow](https://abap-interview-studio.pages.dev/#topic=extensions) topic contains 39 questions in seven sections. It includes 24 new questions on classic exits, explicit and implicit enhancement options, BAdI selection, instance lifetimes and transaction boundaries. The [earlier workflow link](https://abap-interview-studio.pages.dev/#topic=workflow) opens the approval section.

The other 26 new questions bring the combined Fiori and UI5 bank to 36. [SAP Fiori](https://abap-interview-studio.pages.dev/#topic=fiori) covers floorplans, annotations, navigation and actions. [SAPUI5](https://abap-interview-studio.pages.dev/#topic=ui5) covers bindings, controllers, OData V4, messages, performance and testing. Each topic has 18 questions. The reading map links all 475 questions in 280 editorial groups.

The review covered both languages of all 475 cards, including their short answers, explanations, pitfalls, reference notes and any follow-up criteria. Of the 425 earlier cards, 30 needed copy or technical corrections and six more needed source changes alone. The 389 remaining cards retain their original wording. Every card uses the same updated reader. The emphasis marks technical names without changing the underlying text. More detail and code remain optional.

For example, the RAP material separates a read of the transactional buffer from a database read. The [BAdI example](https://abap-interview-studio.pages.dev/#q-ENH-17) explains what happens to a handle when a filter value changes. The [SAPUI5 create example](https://abap-interview-studio.pages.dev/#q-FIORI-36) follows an unsuccessful validation through correction and resubmission.

## Guided study and verification

All 28 earlier lessons have revised instructions. Four new lessons cover BAdI filters, class post-exits, dependent value help and a rejected UI5 create request. [Guided lessons](https://abap-interview-studio.pages.dev/#view=lessons) now supports filtering by topic and searching by term or linked question ID. Each step shows the effect on sample data. Six lessons also offer an interactive variation.

The review of 120 paired code examples covered their stated prerequisites, lines, steps and expected outcomes. In particular, the PATCH example preserves a confirmed update even if the body cannot be decoded. The asynchronous RFC example distinguishes a single outstanding task from a coordinator storing several results. The release also adds 12 multiple-choice scenarios and 52 yes/no prompts. The review covered all 640 choices per language and their explanations, plus 300 rapid prompts, answer keys and follow-ups. Similar prompts now test separate decisions, such as selecting a form technology and diagnosing a failed delivery.

The checks compare displayed text, URLs, step order and linked questions with the source records. Automated browser tests exercise light and dark layouts at phone and desktop widths. The lessons and exercises run locally with illustrative data. The review did not include SAP activation, ABAP Unit or ATC in a connected SAP system.

## Earlier releases

The redesign retained 346 questions from `4d11fe65`, revised their short answers and retired seven personal interview prompts. The six new modules covered IAM, Adobe Forms, Cloud Integration, AI-assisted development, technical leadership and ABAP tooling. OData gained a dedicated topic. Two similar security questions became a protocol comparison and a concrete [Gateway save failure](https://abap-interview-studio.pages.dev/#q-ODATA-09). The [SAP Gateway documentation](https://help.sap.com/docs/r/68bf513362174d54b58cddec28794093/7.5.23/en-US/b35c22518bc72214e10000000a44176d.html) describes the token exchange.

The initial Horizon edition kept all 425 questions from `492681b`. The directory put ABAP SQL and performance next to CDS. Security and IAM became the main entry for access topics. DCL stayed alongside CDS, and the RAP material retained behavior authorization. Adobe Forms joined integration and output. The release added 240 related groups, 12 comparisons, five SQL and six EML exercises with 88 synthetic examples, plus 48 Core ABAP and RAP prompts.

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

On December 24, all 538 HTTPS destinations in the [source register](Sources.md) returned a successful response. The register includes questions, examples, lessons and module reading. Earlier work replaced eighteen retired SAP Learning pages across both languages and the printable and offline materials. This check covers reachability at review time. It cannot confirm every anchor, release difference or future sign-in requirement.

Each of the 70 illustrations has a short reading list drawn from the questions it explains. The gallery and PDF use the same 170 links. For example, the paging diagram covers OData queries, total count and the RAP paging interface.

The release checks compare source and compiled data, localized structure, example code and line ranges, topic membership, prerequisite paths, quiz keys, links, Anki backs, PDF text and browser journeys. The build rejects unapproved assets and recognizable credential patterns in published text. Browser progress belongs to the current browser and origin.

Editorial and documentation checks cannot establish compatibility with every SAP release. Examples include illustrative objects, partial methods and service contracts. Confirm availability, activation, permissions and business outcomes in a suitable SAP test system before reusing a fragment. No SAP activation, ABAP Unit, ATC or production benchmark is claimed.
