# Clean Core levels and extensibility

Compare extension choices using the actual SAP edition, API and business process. Check which dependencies may break during an upgrade and who will address them.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## CORE-01 What does Clean Core mean for an ABAP developer?

**Level:** Core

**Short answer:** I first check whether standard configuration meets the need. If custom code is necessary, I choose supported APIs and extension points, identify upgrade risks and track exceptions. Clean Core also applies to business processes, data and integration.

**Reasoning and example:** An approval needs an extra rule. If configuration cannot express it, find a supported extension point that runs before approval. Record the contract and rerun the approval and rejection cases after an upgrade.

**Avoid this mistake:** Readable ABAP and deployment on BTP can both help, but neither removes a dependency on SAP internals.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Look at the upgrade risks behind the levels. Which API or extension point does your code depend on?

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

## CORE-02 What do Clean Core levels A, B, C and D mean?

**Level:** Core

**Short answer:** A uses released interfaces and extension points under their contracts. B uses SAP-designated classic APIs and supported classic techniques. C depends on internal SAP objects without a stability commitment. D uses objects or techniques SAP explicitly advises against.

**Reasoning and example:** An order read through a released CDS entity can qualify for A. A designated classic API may be B. A read of an unclassified internal SAP table can be C. An unsupported direct update to that table can be D.

SAP treats A and B as Clean Core, C as conditional and D as outside Clean Core. Check the target product, development model and operation. Prefer A, assess B, control C exceptions and prioritize replacing D.

**Avoid this mistake:** An API without an ABAP Cloud release may still qualify for B or C. Verify the classification and the intended use.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Compare the four levels. Which dependencies are released, classic, internal or explicitly discouraged?

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

## CORE-03 How do the levels map to ATC messages?

**Level:** Core

**Short answer:** For the standard Clean Core Usage of APIs check, A has no usage finding. B produces priority 3 information, C a priority 2 warning and D a priority 1 error. This mapping is specific to the check and its configured classification data.

**Reasoning and example:** ATC shows no findings. Before claiming A, verify that Usage of APIs actually ran with current data for the target release. A priority 2 security finding in a different check has a different meaning.

SAP Note 3565942 covers the relevant checks. Also consider Allowed SAP enhancement technologies and Critical statements for techniques the API catalog cannot detect. Verify the variant and available updates in the ATC system.

**Avoid this mistake:** An empty finding list cannot establish security or functional correctness.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Check the ATC priorities under Clean Core Usage of APIs. Which levels produce information, a warning or an error?
- [SAP: Clean Core classification catalog and ATC checks](https://github.com/SAP/abap-atc-cr-cv-s4hc/blob/main/README.md) - The README links objectClassifications_SAP.json to the checks introduced by SAP Note 3565942.
- [SAP TechEd exercise on Clean Core findings](https://github.com/SAP-samples/teched2025-DT260/blob/main/exercises/ex3/README.md) - Compare ATC findings for released, classic, internal and discouraged dependencies.

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

## CORE-04 Why is a classic API Level B rather than Level A?

**Level:** Advanced

**Short answer:** SAP can designate an API for classic development without releasing it for ABAP Cloud. That can qualify the dependency for B. Calling it from ABAP for Cloud Development still requires an appropriate release contract and visibility.

**Reasoning and example:** A function module listed as Classic API may be suitable in Standard ABAP on Private Edition. Check its release state before calling it from a cloud-language class. The same classic implementation may be unavailable in Public Edition.

Check the exact object, consumer, product and operation. If a custom wrapper is permitted, include its underlying dependency in the assessment.

**Avoid this mistake:** A BAPI prefix alone proves neither level B nor a C1 release.

**Read and verify this answer:**

- [SAP Clean Core ATC levels and setup](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/creating-tier-2-cloud-apis_a75bf2cd-815c-42bb-8d3b-2bba4931ecad) - Check the release contract and visibility required for local use in ABAP for Cloud Development.
- [SAP Cloudification Repository](https://github.com/SAP/abap-atc-cr-cv-s4hc) - Find the SAP object by name and type. Does the classification catalog list it as a Classic API?

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

<details>
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

</details>

## CORE-05 What does responsible Level C use look like?

**Level:** Advanced

**Short answer:** Level C means relying on SAP internals that can change. If the product and policy permit an exception, explain the missing alternative, isolate the dependency, assign an owner and test the affected process. Set a trigger for replacing it.

**Reasoning and example:** A report needs a field missing from suitable APIs. Where permitted, isolate the internal read behind a narrow interface. Before an upgrade, compare the affected totals and see whether SAP now offers a released replacement.

**Avoid this mistake:** An approved exception leaves the compatibility risk with the team that owns the extension.

**Read and verify this answer:**

- [SAP Clean Core ATC levels and setup](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/creating-tier-2-cloud-apis_a75bf2cd-815c-42bb-8d3b-2bba4931ecad) - Check what the readiness variant flags for internal calls. Assess whether your product and policy allow an exception separately.

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

<details>
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

</details>

## CORE-06 What belongs to Level D and what would you do first?

**Level:** Core

**Short answer:** Level D includes explicitly discouraged objects and techniques, such as unsupported direct writes to SAP business tables and modifications to SAP code. Confirm the affected operation. Replace the highest-impact active paths first and test the full process before rollout.

**Reasoning and example:** A report updates a document status directly. The new status looks correct, but the code may have skipped locks, permission checks, related records and change history. Replace the update with the supported business operation and compare the complete document.

**Avoid this mistake:** A successful SQL statement alone says nothing about the document's business consistency.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Review the Level D examples, including unsupported writes to SAP tables. Which change would you replace first?

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

## CORE-07 Are A through D the same as the old three tiers?

**Level:** Core

**Short answer:** No. The three tiers described how to organize ABAP Cloud development, API wrappers and classic extensions. Clean Core levels A to D classify actual dependencies and techniques. Review the calls inside each layer to determine their levels.

**Reasoning and example:** A tier 3 extension can call a classic API rated B. A tier 2 wrapper can call an internal SAP object rated C or use a discouraged technique rated D. Check the actual implementation in Private Edition or on-premise.

**Avoid this mistake:** A tier number alone cannot determine a Clean Core level.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Compare the former three tiers with levels A–D. Which model describes how an extension is built and which evaluates its dependencies?

<details>
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

</details>

## CORE-08 Does wrapping an unreleased SAP API make it Level A?

**Level:** Advanced

**Short answer:** No. A released custom wrapper can isolate an unreleased dependency where the platform allows it. The underlying SAP object retains its own classification and upgrade risk. Assess the whole call chain, including the wrapper implementation.

**Reasoning and example:** A cloud-language class calls a custom C1 interface. Behind it a Standard ABAP adapter calls an internal SAP function rated C. The caller has a controlled interface, but the solution still contains a C dependency.

Track the owner, affected process and replacement condition. A suitable released alternative can let the team retire the adapter later.

**Avoid this mistake:** Releasing your own interface does not change the release state of an SAP object it calls.

**Read and verify this answer:**

- [SAP Clean Core ATC levels and setup](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/creating-tier-2-cloud-apis_a75bf2cd-815c-42bb-8d3b-2bba4931ecad) - Check the API state of the wrapper separately from that of the SAP object it calls.

<details>
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

</details>

## CORE-09 How does the choice of Public Edition, Private Edition or on-premise affect extensibility?

**Level:** Core

**Short answer:** Public Edition developer extensibility uses ABAP Cloud and released contracts. Private Edition and on-premise can also support classic ABAP, depending on release. Confirm the edition, available APIs and language version before choosing an extension technique.

**Reasoning and example:** Two teams need the same document check. A released validation point may work for both. If it is missing, a classic option available in Private Edition still needs a risk assessment and may be unavailable in Public Edition.

**Avoid this mistake:** ABAP Cloud can run outside BTP. An internal approval cannot override a product restriction.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Check the Level A guidance on portability between Private and Public Edition, especially differences in available APIs.
- [SAP ABAP Cloud FAQ](https://pages.community.sap.com/topics/abap/abap-cloud-faq) - Check which products support ABAP Cloud and where classic ABAP remains an option.

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

## CORE-10 How do you choose between key-user, on-stack developer and side-by-side extensibility?

**Level:** Core

**Short answer:** Choose key-user tools for supported adaptations to fields or processes. Choose on-stack development when logic must run inside the local transaction. Use side-by-side for an independent app or cross-system process with its own release cycle. Check available extension points first.

**Reasoning and example:** Add an extra field with key-user tools if the business context allows it. A local BAdI can reject an invalid order before save. A supplier portal spanning several systems can run separately on BTP.

Confirm the timing, data access, user roles and failure behavior. A remote portal needs a recovery plan because it cannot automatically share the document's database transaction.

**Avoid this mistake:** The deployment choice alone cannot determine a Clean Core level.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Compare the Level A requirements for key-user tools, local developer extensions and separate applications on SAP BTP.

<details>
<summary>Visual: Extension placement decision</summary>

![Extension placement decision](../visuals/extensibility-decision.svg)

Start from the business need and transaction boundary before choosing an extension location.

**Explain it:** When would local transactional consistency favor an on-stack extension?

**Limit:** Placement does not establish Clean Core level or availability in a specific edition.

</details>

## CORE-11 Why is side-by-side not automatically Clean Core?

**Level:** Advanced

**Short answer:** An external app can still depend on SAP internals. Choose supported remote APIs or events, check version compatibility and permissions, and make failures visible. Make repeated deliveries safe so they cannot trigger duplicate business actions.

**Reasoning and example:** A BTP portal reads orders through an undocumented endpoint. After an ERP upgrade that endpoint changes and the portal stops working. A released remote API provides a contract the team can check before upgrading.

For event-driven workflows, retry failed deliveries without creating duplicate tasks. Keep the system responsible for each business rule clear so two implementations cannot drift apart.

**Avoid this mistake:** Separate deployment does not guarantee a stable integration.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Find which APIs an extension on SAP BTP must use to meet Level A. Check each remote dependency against that rule.

<details>
<summary>Visual: Extension placement decision</summary>

![Extension placement decision](../visuals/extensibility-decision.svg)

Start from the business need and transaction boundary before choosing an extension location.

**Explain it:** When would local transactional consistency favor an on-stack extension?

**Limit:** Placement does not establish Clean Core level or availability in a specific edition.

</details>

<details>
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

</details>

## CORE-12 What are release contracts C0, C1 and C2?

**Level:** Advanced

**Short answer:** C0 permits extension, C1 permits local use in the system and C2 permits remote use. Check the object's release state, contract, visibility and supported operations. Business authorization is a separate check.

**Reasoning and example:** A C1 CDS entity can support a local ABAP read. An external app needs a suitable remote interface and service configuration. Conversely, a C2 API does not automatically expose its implementation class to local ABAP callers.

To extend the model, check which extensions C0 allows on the exact object. Verify the consumer's permissions for the business operation too.

**Avoid this mistake:** A public class or an I_ prefix provides no evidence of an API release contract.

**Read and verify this answer:**

- [SAP API release contracts](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis?locale=en-us) - Match C0, C1 and C2 to extension, local consumption and remote use. Check visibility separately for C0 and C1.

## CORE-13 Where do you find Classic API, Not Recommended and noAPI classifications, and how do you verify an API choice?

**Level:** Advanced

**Short answer:** Search by object type and name in the SAP Cloudification Repository Viewer. In the classification catalog, No API corresponds to noAPI in JSON and means Not Recommended. Verify the release state, language version and intended operation on the target system, then run ATC.

**Reasoning and example:** In objectClassifications_SAP.json, RFC_READ_TABLE appears as objectType FUNC with state noAPI. It is explicitly discouraged. Recheck the catalog for the assessment date and target system.

An object without a cloud release may still be a classic API (B) or an internal object (C). The catalog alone cannot identify unsupported direct writes (D). Run Usage of APIs and applicable enhancement and critical-statement checks.

For a purchase-document change, verify that the API supports writes and the required fields. A similarly named read-only CDS entity cannot perform the change.

**Avoid this mistake:** Not Released and Not Recommended are distinct classifications. Check the exact use as well as the object.

**Read and verify this answer:**

- [SAP Cloudification Repository Viewer](https://sap.github.io/abap-atc-cr-cv-s4hc/?version=objectClassifications_SAP.json) - Choose the object-classification catalog and inspect the exact object name and state.
- [SAP classification data: objectClassifications_SAP.json](https://github.com/SAP/abap-atc-cr-cv-s4hc/blob/main/src/objectClassifications_SAP.json) - RFC_READ_TABLE is listed as objectType FUNC with state noAPI in the checked catalog. Recheck classification for the target assessment.

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

## CORE-14 Can a solution using both A and B dependencies be called entirely A?

**Level:** Advanced

**Short answer:** No. A B dependency remains part of the solution, even if an A-compatible caller reaches it through a wrapper. Report the individual object levels and trace the business processes that rely on the B interface.

**Reasoning and example:** A class calls two released APIs and one classic API rated B. Its highest-risk dependency is B, so the class does not qualify as A. Moving that call behind an adapter changes where the dependency sits.

Show the distribution of levels and the impact of individual dependencies. A single risky payment write can deserve earlier attention than many low-impact reads.

**Avoid this mistake:** A percentage of A objects cannot establish the level of a particular process.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Study the Level B wrapper example. Which dependency remains classic even when a Level A application calls the wrapper?

<details>
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

</details>

## CORE-15 What if no released API covers the business requirement?

**Level:** Core

**Short answer:** Confirm the missing operation on the target release. Check configuration, extension points and alternative processes. Where classic development is allowed, assess designated classic APIs before considering an internal dependency. Request a released API and document any permitted temporary exception.

**Reasoning and example:** A read API shows a purchase document but cannot approve it. Before adding custom code, check whether a supported workflow can perform approval and whether the business accepts the timing.

For an allowed temporary dependency, record the alternatives, owner, tests and replacement trigger. Revisit the decision when SAP provides a successor.

**Avoid this mistake:** An approved exception cannot enable a forbidden classic technique in Public Edition.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Where classic development is allowed, compare SAP-designated classic APIs with internal objects that lack a stability guarantee.

<details>
<summary>Visual: Extension placement decision</summary>

![Extension placement decision](../visuals/extensibility-decision.svg)

Start from the business need and transaction boundary before choosing an extension location.

**Explain it:** When would local transactional consistency favor an on-stack extension?

**Limit:** Placement does not establish Clean Core level or availability in a specific edition.

</details>

<details>
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

</details>

## CORE-16 What would your Clean Core governance pipeline contain?

**Level:** Advanced

**Short answer:** Run ATC checks for API usage, extension technologies, security and quality. Review findings against business impact. Assign exceptions an owner and review date. Repeat the checks with current classifications before upgrades and verify critical business processes with regression tests.

**Reasoning and example:** A transport adds a call to an internal SAP object. Route the finding to the responsible team for replacement or a documented exception. Keep the check active for other changes.

Review the architecture as well as the findings. Before the next upgrade, verify whether a supported alternative has appeared and rerun the process tests.

Where available, use ABAP_CLEAN_CORE_READINESS for Clean Core analysis. ABAP_CLOUD_READINESS checks suitability for ABAP Cloud. Confirm the variants in your ATC system.

**Avoid this mistake:** Priority helps sort findings. It cannot tell you the cost of a failed business operation.

**Read and verify this answer:**

- [SAP Clean Core ATC levels and setup](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/creating-tier-2-cloud-apis_a75bf2cd-815c-42bb-8d3b-2bba4931ecad) - Compare ABAP_CLOUD_DEVELOPMENT_DEFAULT with ABAP_CLOUD_READINESS. Which checks belong in your regular ATC run?
- [SAP ATC check variant for Clean Core](https://help.sap.com/docs/abap-cloud/abap-development-tools-for-eclipse-release-notes/release-notes-of-abap-development-tools-for-eclipse-3-58) - Check which systems the Clean Core variant can analyze and which API checks it includes.

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

## CORE-17 Is Clean ABAP the same thing as Clean Core?

**Level:** Core

**Short answer:** Clean ABAP helps teams write readable, testable code. Clean Core focuses on supported extension techniques and dependencies that remain manageable during upgrades. A clear, well-tested class can still call an internal SAP object.

**Reasoning and example:** An approval class updates an SAP document table directly. Replacing the write with a supported API addresses Clean Core. Separating validation from persistence and testing each rule improves the ABAP implementation.

**Avoid this mistake:** Renaming a variable cannot change the classification of an SAP dependency.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Find what the levels measure about extension technology and upgrade stability. Would a readability review reveal the same risks?

## CORE-18 How would you modernize a large custom-code portfolio?

**Level:** Advanced

**Short answer:** Measure usage and confirm business ownership before retiring code. Classify dependencies in active programs, prioritize risky business operations and replace them in small steps. Compare outcomes and upgrade effort after each change. Choose RAP when the application benefits from it.

**Reasoning and example:** Among several hundred reports, one updates payment data directly every day. Capture the expected outcome, replace the write with a supported operation and test the complete payment flow before moving to the next risk.

Include infrequent activities such as year-end close when checking usage. Confirm with business owners before retiring apparently unused code.

**Avoid this mistake:** A working read-only report may need a safer data source without needing a new application.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Compare the change risks of internal objects with the replacement priority for Level D dependencies. Apply this to code still in use.

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

<details>
<summary>Visual: Extension placement decision</summary>

![Extension placement decision](../visuals/extensibility-decision.svg)

Start from the business need and transaction boundary before choosing an extension location.

**Explain it:** When would local transactional consistency favor an on-stack extension?

**Limit:** Placement does not establish Clean Core level or availability in a specific edition.

</details>

## Official references

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487)
- [SAP Clean Core ATC levels and setup](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/creating-tier-2-cloud-apis_a75bf2cd-815c-42bb-8d3b-2bba4931ecad)
- [SAP Cloudification Repository](https://github.com/SAP/abap-atc-cr-cv-s4hc)
- [SAP ABAP Cloud FAQ](https://pages.community.sap.com/topics/abap/abap-cloud-faq)
- [SAP TechEd Clean Core exercise](https://github.com/SAP-samples/teched2025-DT260/blob/main/exercises/ex3/README.md)
- [SAP API release contracts](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis?locale=en-us)
- [SAP ATC check variant for Clean Core](https://help.sap.com/docs/abap-cloud/abap-development-tools-for-eclipse-release-notes/release-notes-of-abap-development-tools-for-eclipse-3-58)
