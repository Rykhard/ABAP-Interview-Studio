# Testing security and delivery

Explain what each test proves. A unit test can isolate one rule. Other checks cover SQL or CDS logic, interactions with a business object, and the actual service or UI. Name the environment and observed result for each run.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## TEST-01 What makes a useful ABAP Unit test?

**Level:** Core

**Short answer:** A useful ABAP Unit test checks one observable rule with known inputs and an explicit expected result. I isolate external dependencies and give each test fresh data. I include boundaries and failures so the test can catch a realistic regression.

**Reasoning and example:** A booking may start and end on the same day. I test a normal range, two equal dates and an end date before the start. Only the last case should fail, and the assertion should check the reason for rejection.

If the rule depends on today's date, I supply a fixed date. I create mutable test data in setup so a test can run alone or in any order. The test name describes the expected behavior.

**Avoid this mistake:** A test can execute every statement and still miss an incorrect total. Check the expected result and boundary cases.

**Read and verify this answer:**

- [SAP ABAP Unit documentation](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/abap-unit) - Verify what the test or check proves, and which runtime behavior still needs separate evidence.

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

## TEST-02 How does dependency injection help?

**Level:** Core

**Short answer:** Dependency injection lets the caller supply a repository, clock or service client. A test can control timeouts, data and timing through the same interface used in production. The real business rule still runs, so I can check how it responds.

**Reasoning and example:** A lookup may retry once after a timeout. The test client times out on the first call and returns customer C20 on the second. I check the returned customer, two calls and one delay. An injected timer records the delay without making the test wait.

A business rejection should stop immediately. Two timeouts should produce a final failure after two calls. A narrow client interface lets the test describe these outcomes without implementing unrelated operations.

**Avoid this mistake:** Mocking everything, including the object being tested, removes the behavior the test should verify.

**Read and verify this answer:**

- [SAP Clean ABAP testing guidance](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md) - Verify what the test or check proves, and which runtime behavior still needs separate evidence.

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

## TEST-03 How would you test a RAP business object?

**Level:** Advanced

**Short answer:** I use EML to exercise the real RAP business object with isolated dependencies. I check FAILED, REPORTED and the buffered state, then test save separately and read back the persisted values. I cover rejected changes, permissions and concurrent updates at the appropriate level.

**Reasoning and example:** Submit changes a request to Submitted in the buffer, but a save validation can still reject it. I test both outcomes with controlled persistence. On success I read the final key and state in a fresh transaction. On rejection I verify that no unintended change remains.

I clear the RAP buffer between tests and reset test data separately. ROLLBACK ENTITIES cannot undo a completed commit. I verify service behavior and actual user permissions separately because IN LOCAL MODE bypasses authorization checks.

**Avoid this mistake:** A simulated Fiori response or a BO double can hide a failing RAP save. Run an integration test against the real implementation.

**Read and verify this answer:**

- [SAP: RAP response parameters](https://help.sap.com/docs/abap-cloud/abap-rap/common-response-parameters) - Compare the roles of FAILED, REPORTED and MAPPED for each operation.
- [SAP RAP documentation](https://help.sap.com/docs/abap-cloud/abap-rap) - Documentation navigation starting point, not direct evidence for every statement. Find the named feature and target release; the scenario decision and verification plan are original analysis.

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

## TEST-04 How do SQL and CDS test doubles help?

**Level:** Advanced

**Short answer:** I use the ABAP SQL Test Double Framework for ABAP code that executes SQL. To test a CDS entity's joins or calculations, I use the CDS Test Double Framework. Both supply controlled rows while the logic under test still runs.

**Reasoning and example:** For a CDS total, I supply records in two currencies, an order without a text and an item with several matching rows. I check totals and row counts. This catches accidental row multiplication and missing records.

I create the environment in class_setup, clear doubles and load rows in setup, then destroy it in class_teardown. RISK LEVEL HARMLESS alone does not isolate database access.

If ABAP SQL reads a table already doubled for CDS, I check that both reads use the same double. With a single CDS environment created via create, I call enable_double_redirection where supported. With create_for_multiple_cds this happens automatically. A separate SQL double can cover a different table.

The CDS test framework disables access control on the entity under test by default. To test DCL, I enable it and provide authorization data. Replacing a CDS dependency with an SQL double bypasses its DCL. I check deployed permissions and performance separately.

**Avoid this mistake:** A test with doubles checks logic on controlled data. Measure the HANA execution plan and runtime on representative data separately.

**Read and verify this answer:**

- [SAP: RAP test classes and SQL redirection](https://help.sap.com/docs/ABAP_PLATFORM_2021/fc4c71aa50014fd1b43721701471913d/4338feeef5c444e3be05f5e672e1a954.html?locale=en-US&state=PRODUCTION&version=202110.002) - See how direct SQL and CDS can read the same test table. Check the creation method and target release.
- [SAP: ABAP SQL Test Double Framework](https://help.sap.com/docs/ABAP_Cloud/bbcee501b99848bdadecd4e290db3ae4/abap-sql-test-double-framework?locale=en-US&state=PRODUCTION&version=sap_cross_product_abap) - Access control on a CDS dependency replaced by an SQL double is disabled.
- [SAP: Testing access control on a CDS entity](https://help.sap.com/docs/abap-cloud/abap-development-tools-for-visual-studio-code/writing-test-for-cds-entity-with-access-control?locale=en-US&state=PRODUCTION&version=sap_cross_product_abap) - The CDS testing environment can enable access control and supply authorization data for a test.
- [SAP ABAP Unit documentation](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/abap-unit) - Verify what the test or check proves, and which runtime behavior still needs separate evidence.

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

## TEST-05 What does ATC cover and what remains outside it?

**Level:** Core

**Short answer:** The ATC check variant determines which checks run. It can include static analysis, API restrictions and even ABAP Unit tests. I verify the scope, target release and exemptions. Passing ATC still leaves business scenarios, deployed permissions and integration to check.

**Reasoning and example:** A RAP service can return an incorrect total even when ATC reports no findings. A test with known amounts can catch that. Conversely, the calculation can be correct while an API check flags a dependency that is forbidden on the target system.

I record the variant, objects checked, tests actually executed and the reason and owner of each exemption. A release change can alter both the available checks and API classifications.

**Avoid this mistake:** Do not say that an ATC pass proves an application is error-free or fully Clean Core compliant.

**Read and verify this answer:**

- [SAP: ABAP Test Cockpit and ABAP Unit](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/ensuring-quality-of-abap-code?locale=en-US&version=sap_btp) - Check whether the chosen ATC variant includes ABAP Unit and which tests it runs.
- [SAP RAP documentation](https://help.sap.com/docs/abap-cloud/abap-rap) - Documentation navigation starting point, not direct evidence for every statement. Find the named feature and target release; the scenario decision and verification plan are original analysis.

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

## TEST-06 What security tests would you include?

**Level:** Core

**Short answer:** I test allowed and denied reads and actions with representative roles, including direct API calls and mixed bulk requests. I check authentication, CDS access control and RAP operation authorization separately. I also verify that errors cannot expose restricted fields.

**Reasoning and example:** A user may access company A only. In an authorized test environment I check that A records are visible, B records cannot be read by key and an action on a B record is denied. A mixed request must follow the documented rules and leave B unchanged.

I compare results for restricted and administrative roles. I inspect the response body and verify stored values after a rejected operation.

**Avoid this mistake:** Feature control, @UI.hidden and disabled buttons can guide the user. Protect the operation with a server-side authorization check.

**Read and verify this answer:**

- [SAP Learning on RAP authorization](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks) - Verify what the test or check proves, and which runtime behavior still needs separate evidence.

<details>
<summary>Visual: CDS security boundaries</summary>

![CDS security boundaries](../visuals/cds-security-boundaries.svg)

Review security where consumers enter the model, rather than assuming that lower layers protect every upper view.

**Explain it:** Which two tests prove that an exposed service rejects unauthorized access?

**Limit:** Authorization behavior depends on the access path and supported DCL inheritance mechanisms.

</details>

<details>
<summary>Visual: Identity, authorization and feature control</summary>

![Identity, authorization and feature control](../visuals/security-three-gates.svg)

Treat identity, business permission and contextual availability as separate checks.

**Explain it:** If Submit is disabled in Fiori, what happens when someone calls the service directly?

**Limit:** Static operation characteristics differ from dynamic instance/global feature checks.

</details>

## TEST-07 How do you test concurrency and rollback?

**Level:** Advanced

**Short answer:** I use two independent clients to test stale versions and lock conflicts. I inspect both the error and the saved record. To test rollback, I fail one step of an atomic change and verify that no partial result remains.

**Reasoning and example:** Two clients read one version of an order. A saves a change. B sends the old ETag in If-Match. With ETag enforcement, the service should reject B's change and preserve A's values. I test lock conflicts separately with overlapping edits.

For rollback I trigger an item failure and check both header and items. If an external system may already have posted a document before a timeout, I reconcile its state before retrying. Local rollback cannot undo a remote commit.

**Avoid this mistake:** Sequential happy-path tests cannot establish concurrency safety.

**Read and verify this answer:**

- [SAP RAP documentation](https://help.sap.com/docs/abap-cloud/abap-rap) - Documentation navigation starting point, not direct evidence for every statement. Find the named feature and target release; the scenario decision and verification plan are original analysis.

<details>
<summary>Visual: OData batch envelope and atomic groups</summary>

![OData batch envelope and atomic groups](../visuals/odata-batch-envelope.svg)

The outer envelope reduces HTTP packaging overhead; it does not establish one universal database transaction.

**Explain it:** If a later independent group fails, must an earlier successful group be rolled back?

**Limit:** Conceptual grouping, not an exact multipart or JSON batch payload.

</details>

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

<details>
<summary>Visual: Two editors and one version: an illustrated story</summary>

![Two editors and one version: an illustrated story](../visuals/etag-story-illustration.png)

Alice and Ben read version 7. Alice updates successfully, producing version 8. Ben must not overwrite that newer state using the stale version 7 precondition.

**Explain it:** Why should the client refresh and resolve the conflict instead of blindly retrying its old payload?

**Limit:** Version numbers are illustrative. Real ETags are opaque validators; a failed If-Match precondition commonly returns HTTP 412. This is optimistic concurrency, not a pessimistic lock.

</details>

## TEST-08 What would you include in a transport and deployment handoff?

**Level:** Core

**Short answer:** I list the source revision, target release, transport order, dependencies and required configuration. I assign owners for roles, services and connections. I distinguish completed checks from pending ones and include a recovery plan with clear conditions for using it.

**Reasoning and example:** For a RAP application I include the data model, behavior, DCL, metadata, service definition and binding. I list UI delivery, target publication and roles separately. A missing role can leave an imported application unusable.

After import, a representative user should open the actual endpoint and complete an agreed business flow. I record which state to verify and what to do if a step fails.

**Avoid this mistake:** A published binding in development tells you little about the target system. Verify that the imported service is active and accessible there.

**Read and verify this answer:**

- [SAP RAP documentation](https://help.sap.com/docs/abap-cloud/abap-rap) - Documentation navigation starting point, not direct evidence for every statement. Find the named feature and target release; the scenario decision and verification plan are original analysis.

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

## TEST-09 How would you investigate a production defect?

**Level:** Advanced

**Short answer:** I capture the symptom, time, affected users, inputs and deployed version. Authorized logs, dumps and traces help separate code defects from data or configuration problems. I reproduce the issue safely, then test the fix against the failure and the ordinary success path.

**Reasoning and example:** A user sees occasional duplicate documents. I compare request IDs, timeout logs and commit times. If the first request committed before its response timed out, retrying it may have created a second document. I collect only the evidence needed to follow that sequence.

I reproduce the retry in a test and verify that it returns the first result without posting again. I record confirmed causes separately from remaining hypotheses.

**Avoid this mistake:** A plausible explanation without evidence should not be presented as a confirmed root cause.

**Read and verify this answer:**

- [SAP RAP documentation](https://help.sap.com/docs/abap-cloud/abap-rap) - Documentation navigation starting point, not direct evidence for every statement. Find the named feature and target release; the scenario decision and verification plan are original analysis.

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

## TEST-10 How should you describe tests you have not run?

**Level:** Core

**Short answer:** I mark each case as prepared, executed or pending. For a run I name the revision, environment and observed outcome. For a pending check I explain what remains, where to run it and what result would count as success.

**Reasoning and example:** A sample handoff could say, "I prepared EML tests for valid submission, missing data and denied access. The code review is complete. Activation, ABAP Unit and ATC are still pending in the target system." Add the actual revision and environment when you use it.

Record local file or browser checks separately. A screen with simulated responses can validate the user interaction while leaving the real RAP save untested.

**Avoid this mistake:** Never claim a passing SAP syntax check, measured coverage or successful activation without an actual run.

**Read and verify this answer:**

- [SAP ABAP Unit documentation](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/abap-unit) - Verify what the test or check proves, and which runtime behavior still needs separate evidence.

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

<details>
<summary>Visual: Explain decisions with evidence</summary>

![Explain decisions with evidence](../visuals/interview-evidence-story.svg)

Practice a 60-second version first, then expand the mechanism and evidence when prompted.

**Explain it:** Can you name the decision, trade-off and evidence without inventing metrics?

**Limit:** A rehearsal structure, not a scripted personal history or a substitute for technical depth.

</details>

## Official references

- [SAP Clean ABAP testing guidance](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md)
- [SAP Learning on RAP authorization](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks)
- [SAP RAP documentation](https://help.sap.com/docs/abap-cloud/abap-rap)
- [SAP ABAP Unit documentation](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/abap-unit)
