# Senior RAP testing, performance and production

Practice testing RAP behavior, tracing production issues and recovering safely after failures. These scenarios are hypothetical. They describe checks to run in your own system.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## OPS-01 How would you test a Submit action without replacing the business object you are supposed to verify?

**Level:** Senior

**Short answer:** Call the actual Submit implementation through EML. Replace only outside dependencies such as a separate credit service. Assert the resulting status, rejected instances and messages. Verify persistence in a separate save test with isolated storage.

**Reasoning and example:** A request needs an account assignment on every item. Submit one valid request and one with an assignment missing. Check the first status and verify that the second request fails with a message on the right item.

A test double can provide a fixed spending limit while the actual business rule still runs. Verify that every persistence path is isolated before testing a commit. Read the saved active instance by its final key.

**Avoid this mistake:** A canned Submit response can test the caller but cannot exercise the Submit rule itself.

**Interviewer follow-ups:**

- Which real business rule must this test execute?
- Which outside dependency can be replaced without replacing that rule?

**Strong answer criteria:**

- Names the real behavior being tested
- Replaces only outside dependencies
- Checks the result, errors and saved state

**Verification evidence:** Show the dependencies and a test that fails when the real Submit check is deliberately broken.

**Read and verify this answer:**

- [SAP RAP test frameworks and boundaries](https://help.sap.com/docs/abap-cloud/abap-rap/used-frameworks-and-tools) - Review which EML calls a RAP BO double intercepts. How can you isolate a dependency while running the real Submit action?

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

<details>
<summary>Visual: Real behavior under test and dependency doubles</summary>

![Real behavior under test and dependency doubles](../visuals/senior-real-cut-evidence.svg)

Two deliberately different inputs exercise the real Submit rule while a separate limit-provider dependency is controlled. Assertions inspect state and response identity, not only execution coverage.

**Explain it:** If the account-assignment rejection is removed, which test fails? What evidence remains missing after these tests pass?

**Limit:** The fixture is conceptual and not an executed ABAP Unit result. Framework double support and persistence setup depend on the target release and test boundary.

</details>

## OPS-02 When would SQL doubles, CDS doubles and RAP BO doubles give misleading confidence?

**Level:** Senior

**Short answer:** SQL doubles isolate database access, CDS doubles isolate sources for CDS logic, and RAP doubles can stand in for another object's EML behavior. The risk is claiming coverage of the behavior you replaced. Check real persistence, authorizations and service integration separately.

**Reasoning and example:** A SQL double supplies prices for a real discount calculation. A RAP double returns a rejected posting to test how the caller handles it. Neither test runs the real posting provider.

Use the appropriate supported framework and verify which reads and writes are redirected. A generic BO buffer double does not run custom provider logic. Test DCL explicitly when checking read access.

**Avoid this mistake:** State which rule ran, which dependencies were replaced and which integration test is still needed.

**Interviewer follow-ups:**

- Which behavior is replaced by the double?
- Which important behavior still needs a real integration test?

**Strong answer criteria:**

- Chooses doubles for the dependency being replaced
- Explains what the test does not execute
- Checks the real integration separately

**Verification evidence:** Record what each test covers, then verify one relevant path through the real provider and service.

**Read and verify this answer:**

- [SAP RAP test frameworks and boundaries](https://help.sap.com/docs/abap-cloud/abap-rap/used-frameworks-and-tools) - Compare a SQL table double with a RAP BO double. Which database access or provider logic does each replace?
- [SAP transactional buffer double support](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/transactional-buffer-double-support) - Find the CRUD operations the buffer double supports and the custom logic it leaves out, including validations and actions.

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

<details>
<summary>Visual: Real behavior under test and dependency doubles</summary>

![Real behavior under test and dependency doubles](../visuals/senior-real-cut-evidence.svg)

Two deliberately different inputs exercise the real Submit rule while a separate limit-provider dependency is controlled. Assertions inspect state and response identity, not only execution coverage.

**Explain it:** If the account-assignment rejection is removed, which test fails? What evidence remains missing after these tests pass?

**Limit:** The fixture is conceptual and not an executed ABAP Unit result. Framework double support and persistence setup depend on the target release and test boundary.

</details>

## OPS-03 A bulk EML action processes ten requests and rejects two. What should its test assert?

**Level:** Senior

**Short answer:** Check each input key. Verify the two rejected keys in FAILED, messages and field links in REPORTED, and the buffered state of the other eight. Check the partial-success policy. Test a save-time rejection separately.

**Reasoning and example:** Give requests 17 and 42 different errors, then shuffle the ten inputs. The same two keys should fail with the right messages. No other request should inherit their errors.

For independent changes, verify the accepted rows after save. For an all-or-nothing operation, verify rollback when any input fails. In either case, check buffered and committed outcomes separately.

**Avoid this mistake:** Message count alone cannot show whether every input was handled correctly.

**Interviewer follow-ups:**

- Must all requests succeed together, or is partial success allowed here?
- How will the test detect a failure that happens only during save?

**Strong answer criteria:**

- Matches every result to its input identity
- Checks interaction results and saved data separately
- Tests the intended all-or-nothing or partial-success rule

**Verification evidence:** Show which requests should succeed or fail, where their messages point and which rows remain after each failure case.

**Read and verify this answer:**

- [SAP RAP test frameworks and boundaries](https://help.sap.com/docs/abap-cloud/abap-rap/used-frameworks-and-tools) - Use the EML integration test row to choose a double that leaves the bulk action and its rejection logic intact.
- [RAP response parameters](https://help.sap.com/docs/abap-cloud/abap-keyword/rap-response-parameter) - Compare the keys in FAILED with the instance and field references in REPORTED for the two rejected inputs.

<details>
<summary>Visual: FAILED, REPORTED, and MAPPED in a worked create</summary>

![FAILED, REPORTED, and MAPPED in a worked create](../visuals/senior-response-channels.svg)

Three input identities produce separate rejection, message, and key-correlation information. A message on C3 does not itself reject that input, and assigned keys do not prove durable persistence.

**Explain it:** What must the consumer inspect after this interaction, and what happens if the later save fails?

**Limit:** Conceptual response contents, not executable EML. Available fields and correlation depend on the operation and BO; save and atomicity semantics must be tested separately.

</details>

<details>
<summary>Visual: Real behavior under test and dependency doubles</summary>

![Real behavior under test and dependency doubles](../visuals/senior-real-cut-evidence.svg)

Two deliberately different inputs exercise the real Submit rule while a separate limit-provider dependency is controlled. Assertions inspect state and response identity, not only execution coverage.

**Explain it:** If the account-assignment rejection is removed, which test fails? What evidence remains missing after these tests pass?

**Limit:** The fixture is conceptual and not an executed ABAP Unit result. Framework double support and persistence setup depend on the target release and test boundary.

</details>

## OPS-04 A draft test passes when run alone but fails after another test. What would you inspect?

**Level:** Senior

**Short answer:** Check for shared drafts, active records, locks, transactional buffers and test doubles. Isolate each test’s data. In EML consumer tests, clear pending state with ROLLBACK ENTITIES in teardown. Reset doubles separately. Compare individual and suite runs.

**Reasoning and example:** Both tests use request 4711. One leaves a draft behind and the next expects only an active request. Distinct test keys help confirm the cause. Check setup and teardown for both identities.

ABAP Unit leaves the order of test methods undefined. If necessary, reproduce both operation sequences explicitly in an isolated scenario. Check cleanup after a failed assertion. Isolate persistence before any real save.

**Avoid this mistake:** A rollback cannot undo a committed write. Adding extra commits can hide the isolation defect.

**Interviewer follow-ups:**

- Are active and draft transactional keys distinct?
- Which shared resource survives teardown?

**Strong answer criteria:**

- Distinguishes active and draft identities
- Resets the test resources correctly
- Proves tests do not depend on their order

**Verification evidence:** Run each test alone and in the full suite. Show identical results and confirm that no draft or lock remains.

**Read and verify this answer:**

- [SAP RAP test frameworks and boundaries](https://help.sap.com/docs/abap-cloud/abap-rap/used-frameworks-and-tools) - Find the draft scenario in the framework table. Which test tables could still contain another test’s draft data?
- [ABAP Unit execution sequence](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/abap-unit-test-execution-sequence?locale=en-US) - Compare setup and teardown with their class-level counterparts. Which run between tests whose execution order is undefined?

<details>
<summary>Visual: Draft lifecycle</summary>

![Draft lifecycle](../visuals/draft-lifecycle.svg)

Follow edit, activate and discard for an existing active object, then explain how a new-object draft differs.

**Explain it:** What remains after discarding an edit draft? What if activation fails?

**Limit:** Schematic state transitions; draft actions and supported flows depend on the BO and consumer.

</details>

<details>
<summary>Visual: Three storage lifetimes: an illustrated analogy</summary>

![Three storage lifetimes: an illustrated analogy](../visuals/draft-storage-illustration.png)

The desk represents the current transactional buffer; the draft cabinet represents persistent work across requests; the shared archive represents saved active data.

**Explain it:** Which of the three can survive several HTTP requests without becoming active business data?

**Limit:** An analogy, not literal SAP storage architecture or a mandatory three-stage pipeline. A new draft may have no active instance. Active business records may still be updated.

</details>

## OPS-05 How do you prove optimistic concurrency rather than merely calling the same update twice?

**Level:** Senior

**Short answer:** Have two independent clients read the same ETag. Let the first save a change. The second sends its original If-Match token and should receive a stale-version rejection. Read the final value to prove the first update survived.

**Reasoning and example:** Both clients read V1. Alice saves quantity 3, producing V2. Ben tries to save quantity 4 with V1. Expect rejection and a stored quantity of 3. If Ben refreshes first, the test loses the stale token.

Test draft locking separately. Let the exclusive lock expire, change only an active child and resume the draft to check the total ETag.

**Avoid this mistake:** Two updates in one shared transaction cannot reproduce two independent readers holding the same old version.

**Interviewer follow-ups:**

- Which token protects this entity update?
- What separate case should the draft total ETag test cover?

**Strong answer criteria:**

- Uses independent clients or sessions
- Sends an intentionally old version token
- Checks that rejected updates leave data intact

**Verification evidence:** Record each client version, request, response and final value from the controlled two-user test.

**Read and verify this answer:**

- [SAP total ETag and draft concurrency](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/f5e8548c241b43ab82bceec030b5dc9a.html) - Check when resuming a draft requires a total ETag comparison. Keep this case separate from two clients updating an active record.
- [RAP optimistic concurrency control](https://help.sap.com/docs/abap-cloud/abap-rap/optimistic-concurrency-control) - Follow the ETag comparison on an OData update. What should happen when the second client sends the original version?

<details>
<summary>Visual: Two ETag boundaries</summary>

![Two ETag boundaries](../visuals/rap-two-etag-boundaries.svg)

The left side tests a conditional entity update; the right tests the active-state basis of a resumed draft.

**Explain it:** Why does testing one entity ETag not prove the draft total-ETag implementation?

**Limit:** ETags are opaque. Verify lock expiry, relevant child changes and generated behavior on the actual system.

</details>

<details>
<summary>Visual: Two editors and one version: an illustrated story</summary>

![Two editors and one version: an illustrated story](../visuals/etag-story-illustration.png)

Alice and Ben read version 7. Alice updates successfully, producing version 8. Ben must not overwrite that newer state using the stale version 7 precondition.

**Explain it:** Why should the client refresh and resolve the conflict instead of blindly retrying its old payload?

**Limit:** Version numbers are illustrative. Real ETags are opaque validators; a failed If-Match precondition commonly returns HTTP 412. This is optimistic concurrency, not a pessimistic lock.

</details>

## OPS-06 Reprice succeeds, but Fiori shows the old total. Which responses tell you where the value was lost?

**Level:** Senior

**Short answer:** Compare the action result, the next service read and the value bound to the control for the same key and draft state. Find the first place the values diverge. This separates a pricing error from a missing refresh or an incorrect binding.

**Reasoning and example:** Reprice changes the total from 80 EUR to 72 EUR. If the action returns only a key, check whether a later read requests the total. If no read follows, inspect the side-effect target in the deployed metadata.

If a fresh read still shows 80, verify the calculation on the server. If it returns 72, inspect the binding context and model value. Retest without reloading the page so unsaved edits stay in place.

**Avoid this mistake:** Reloading the whole page may hide a missing refresh and lose pending edits.

**Interviewer follow-ups:**

- What does a fresh service read return?
- Which request should refresh the affected property?

**Strong answer criteria:**

- Checks the value actually held by the backend
- Inspects metadata and network requests
- Keeps the business calculation on the server

**Verification evidence:** Record the action and later reads, showing values before and after in the actual app.

**Read and verify this answer:**

- [SAP RAP side effects](https://help.sap.com/docs/abap-cloud/abap-rap/side-effects) - Check whether the action names the total as a side-effect target. Verify that the client actually requests it again.

<details>
<summary>Visual: Side effects and stale UI diagnosis</summary>

![Side effects and stale UI diagnosis](../visuals/rap-side-effect-diagnosis.svg)

Use the observed backend value to choose the next debugging branch.

**Explain it:** What request proves that the consumer refreshed the calculated total?

**Limit:** Consumer and metadata support are release-dependent; a valid backend side effect is not proof that every client processes it.

</details>

## OPS-07 A RAP list becomes slow after enabling count and expanding children. What do you measure first?

**Level:** Senior

**Short answer:** Compare the same page alone, with $count and with $expand. Measure database time, ABAP time, remote calls and rows transferred for representative data and permissions. Optimize the largest measured cost and repeat the same requests, checking totals and access.

**Reasoning and example:** The screen shows 20 orders, but the count may scan millions of authorized rows and $expand may load thousands of items. If the expansion dominates, fetch children when the user needs them.

Test both broad and restricted roles. Compare traces before and after the change with identical filters and volumes. Verify that count still reflects permitted rows before paging.

**Avoid this mistake:** A slow list may spend most of its time outside the SELECT that retrieves the page.

**Interviewer follow-ups:**

- Is count more expensive than the page?
- What changes for an authorization-restricted user?

**Strong answer criteria:**

- Measures the separate parts of the request
- Uses realistic data and user permissions
- Keeps correct results and access checks while improving speed

**Verification evidence:** Keep comparable before-and-after traces showing total time, rows and calls.

**Read and verify this answer:**

- [SAP SQL analysis in ADT](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/analyzing-sql-statements) - Use the ADT SQL trace to compare statements and parameters for one page, adding $count and $expand separately.

<details>
<summary>Visual: Filtering, paging and total count</summary>

![Filtering, paging and total count](../visuals/query-page-count.svg)

Count and paging answer different questions. Stable ordering matters when the client requests successive pages.

**Explain it:** For this example, what count belongs beside a page of five records?

**Limit:** Provider-side execution order may be optimized while preserving request semantics.

</details>

<details>
<summary>Visual: Secure custom-query filtering, count, and page</summary>

![Secure custom-query filtering, count, and page](../visuals/senior-query-secure-pipeline.svg)

The same authorized logical set contains IDs 2, 4, and 6. Counting it returns three; skipping one and taking two returns IDs 4 and 6 without revealing hidden B rows.

**Explain it:** What should a count-only request return, and what should happen if the filter cannot be represented safely?

**Limit:** The drawing specifies semantics, not a mandatory physical execution plan. A remote/custom provider must preserve equivalent authorization, filtering, count, and ordering behavior.

</details>

## OPS-08 A custom entity calls a remote API once for every returned row. How would you remove the N+1 pattern?

**Level:** Senior

**Short answer:** Collect distinct reference keys and fetch them through a supported bulk API in bounded batches. Match results by key and handle missing records, rate limits and partial failures. Cache only when access scope, freshness and invalidation are defined.

**Reasoning and example:** Reading 50 orders and calling once per order makes 51 calls. If only 12 suppliers are involved and the API accepts 12 IDs, one additional bulk call can replace all 50 lookups.

Use page keys only for display enrichment. If a remote field affects filtering or sorting, resolve that before paging. Test partial responses and ensure cached results cannot cross customer or permission boundaries.

**Avoid this mistake:** A shared cache keyed only by supplier ID may return another user's data.

**Interviewer follow-ups:**

- What is the maximum request size?
- How are partial remote failures represented?

**Strong answer criteria:**

- Uses bulk requests with size limits
- Defines cache freshness and who may reuse data
- Handles missing results and rate limits

**Verification evidence:** Measure remote calls and transferred rows, including tests for missing data and rate limits.

**Read and verify this answer:**

- [SAP: Implementing an Unmanaged Query](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-unmanaged-query) - Locate the provider’s SELECT method. Where can you batch remote reads? Check results, permissions and speed when caching.

<details>
<summary>Visual: Calculation placement and query semantics</summary>

![Calculation placement and query semantics](../visuals/rap-query-calculation-placement.svg)

Use the requirement to decide where a value must exist before filtering, ordering or aggregation.

**Explain it:** Why can a correct calculation still yield a wrong page of results?

**Limit:** Architecture alternatives, not a promise that all listed options are supported by each projection/custom provider.

</details>

## OPS-09 A service works in development but fails after transport. What evidence should the handoff have included?

**Level:** Senior

**Short answer:** Record the delivered revision, dependency order, service exposure, roles, communication settings and frontend deployment. Name the owner of each item. Test a real operation on the target endpoint with the intended identity after import.

**Reasoning and example:** The behavior activates, but Submit fails because a communication arrangement is missing. In another system the endpoint responds but the user lacks permission. Check the active version, target connection and role before changing the handler.

Separate transportable source objects from environment-specific setup. Include the installation order and one short end-to-end check with its actual result.

**Avoid this mistake:** Local publication in development does not establish a working endpoint in the target system.

**Interviewer follow-ups:**

- Which required items are configuration rather than source?
- Who verifies the real consuming identity?

**Strong answer criteria:**

- Lists code and required configuration separately
- Checks the version and setup in the target
- Names who owns each operating requirement

**Verification evidence:** Record actual endpoint, role, communication and service-test results in the target readiness checklist.

**Read and verify this answer:**

- [SAP RAP service binding](https://help.sap.com/docs/abap-cloud/abap-rap/service-binding) - Check which system local publication enables and where to find the service URL to test after import.

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

<details>
<summary>Visual: RAP release and consumption gates</summary>

![RAP release and consumption gates](../visuals/rap-release-gates.svg)

Review eligibility, behavior and delivery as separate evidence gates.

**Explain it:** Which gate would catch an API-compatible change that breaks deployment configuration?

**Limit:** A teaching checklist; exact release contracts, component visibility and delivery tools depend on the product.

</details>

## OPS-10 How would you evolve a released RAP service when an action needs a new mandatory input?

**Level:** Senior

**Short answer:** A required input breaks callers that omit it. Use a default only if it preserves the business rule and the release contract permits the change. Otherwise provide a successor operation or version, agree on migration timing and test unchanged clients.

**Reasoning and example:** An approval now needs a reason from the approver. An empty default would defeat the rule. Offer a version that accepts the reason and coordinate migration before the new requirement takes effect.

Test generated clients, metadata-driven screens and direct API requests. Monitor remaining use of the old operation and retire it according to the agreed policy.

**Avoid this mistake:** A successful service activation cannot prove that old requests still work.

**Interviewer follow-ups:**

- Would a default meet both business and legal requirements?
- How do you know which consumers still use the old contract?

**Strong answer criteria:**

- Explains why old callers may break
- Plans a clear migration
- Tests existing consumers

**Verification evidence:** Run old and new client tests, and track use of the old operation before retiring it.

**Read and verify this answer:**

- [SAP RAP service binding](https://help.sap.com/docs/abap-cloud/abap-rap/service-binding) - Check how adding a service definition to a binding exposes a new service version. Which version will existing clients use?

<details>
<summary>Visual: RAP release and consumption gates</summary>

![RAP release and consumption gates](../visuals/rap-release-gates.svg)

Review eligibility, behavior and delivery as separate evidence gates.

**Explain it:** Which gate would catch an API-compatible change that breaks deployment configuration?

**Limit:** A teaching checklist; exact release contracts, component visibility and delivery tools depend on the product.

</details>

## OPS-11 A remote system created an approval request, but the RAP caller timed out. How should an operator recover?

**Level:** Senior

**Short answer:** Treat the timeout as an unknown outcome. Look up the original request by its stable reference. Reuse an existing approval if found. If its status is unavailable, keep a visible recovery case with a named owner and avoid a blind retry.

**Reasoning and example:** The workflow created approval request 9001, but the response was lost. Query by the original reference or use a documented idempotent retry to recover 9001. A fresh creation request could create 9002 for the same submission.

Record the resolved link locally. Handle duplicate callbacks and replies for an older version. If lookup is impossible, use the agreed operator or compensation procedure.

**Avoid this mistake:** A local rollback cannot reverse an approval already committed in another system.

**Interviewer follow-ups:**

- Which stable reference identifies the original request?
- Who investigates when the remote outcome cannot be queried?

**Strong answer criteria:**

- Distinguishes unknown from failed
- Finds the original result before retrying
- Handles duplicate and outdated callbacks

**Verification evidence:** Simulate a lost response. Verify one intended business effect and a visible status from which recovery is possible.

**Read and verify this answer:**

- [SAP RAP business-object contract](https://help.sap.com/docs/abap-cloud/abap-rap/rap-business-object-contract) - Compare the key or failure expected from CREATE with a timeout. How will you confirm the remote outcome independently?

<details>
<summary>Visual: Local and remote transaction boundaries</summary>

![Local and remote transaction boundaries](../visuals/remote-transaction-boundary.svg)

The remote commit belongs to another system, so local failure needs an explicit recovery strategy.

**Explain it:** What should happen if the remote side succeeds but the response is lost?

**Limit:** This explains distributed consistency, not a particular messaging product guarantee.

</details>

<details>
<summary>Visual: Duplicate events and stale approvals</summary>

![Duplicate events and stale approvals](../visuals/event-idempotency.svg)

The event identity and current business state decide whether to apply, ignore or reject the request.

**Explain it:** Two consumers process the same event simultaneously: what prevents a double effect?

**Limit:** Exact transactional deduplication mechanisms depend on the chosen infrastructure.

</details>

<details>
<summary>Visual: Remote commit and uncertain local outcome</summary>

![Remote commit and uncertain local outcome](../visuals/senior-remote-uncertainty.svg)

The local application durably records intent before separately owned delivery. The remote payment commits, but its reply is lost; recovery must identify the existing effect through REQ-42.

**Explain it:** How do you distinguish an unprocessed request from a committed payment whose response never arrived?

**Limit:** The delivery and idempotency mechanisms are design requirements, not automatic guarantees from HTTP or RAP. This example does not claim distributed atomicity.

</details>

## OPS-12 A failed save leaves no business record, but support still needs diagnostics. How would you log it safely?

**Level:** Senior

**Short answer:** Keep business audit, technical diagnostics and user messages separate. Logs in the same transaction can disappear on rollback. Use supported monitoring with documented retention for diagnostics that must survive. Record a request identifier and error context without secrets or sensitive payloads.

**Reasoning and example:** A validation rejects an order. FAILED identifies the instance and REPORTED carries the message. Support can trace the request ID in service monitoring. An audit entry saying "order submitted" should be absent because no submission occurred.

Test both success and rollback. Verify which records remain, who can read them and when they expire.

**Avoid this mistake:** Never issue COMMIT WORK inside a RAP handler just to retain a log entry.

**Interviewer follow-ups:**

- Should this record remain after rollback?
- Does it describe a technical failure or a completed business event?

**Strong answer criteria:**

- Separates business audit from technical diagnostics
- Lets RAP control transaction completion
- Keeps sensitive values out of logs

**Verification evidence:** Test success and rollback, then inspect which supported messages and logs remain.

**Read and verify this answer:**

- [SAP RAP business-object contract](https://help.sap.com/docs/abap-cloud/abap-rap/rap-business-object-contract) - Check how the BO reports failure to its caller. Separately verify which diagnostics remain available after rollback.

## OPS-13 A production incident starts after a release. How do you contain it without making the data worse?

**Level:** Senior

**Short answer:** Pause the affected processing through approved controls and retain request IDs, timestamps and the release version. Identify what already committed locally and remotely. Fix the cause, reconcile affected records, then test a small replay before resuming the backlog.

**Reasoning and example:** A new Submit implementation creates duplicate approvals. Pause the scheduled job. Match local requests to remote approvals before deciding whether any requests need to be sent again.

Reverting code leaves committed approvals in place. Resolve duplicates through supported business procedures. Name an owner for uncertain cases and resume in stages while monitoring duplicates and failures.

**Avoid this mistake:** Replaying every request after a code rollback can create a second approval for each completed request.

**Interviewer follow-ups:**

- Which business changes have already been saved?
- What result proves processing can safely resume?

**Strong answer criteria:**

- Pauses the affected processing before replay
- Repairs code and business data separately
- Defines when processing can safely resume

**Verification evidence:** Keep an incident timeline, a list of checked affected records and the result of a controlled replay after the fix.

**Read and verify this answer:**

- [SAP RAP business-object contract](https://help.sap.com/docs/abap-cloud/abap-rap/rap-business-object-contract) - Find the contract for the failed operation. Compare its expected outcome with the recorded result before replaying any requests.

## OPS-14 What belongs in a RAP release gate beyond a passing ATC run?

**Level:** Senior

**Short answer:** Use the change to decide what to test. Include affected business rules, permissions and existing callers. For changes to saving or concurrency, test rejection, rollback and conflicts. Record each result against its revision and environment, with owners for pending checks.

**Reasoning and example:** An approval action gains a parameter and emits an event. Call it from an unchanged client and from a user without permission. Verify event delivery after a successful save, absence after rollback and safe handling of duplicate deliveries.

ATC checks source against a configured set of rules. Add runtime tests for performance, integration or target configuration when the change affects them.

**Avoid this mistake:** An ATC pass cannot show how an older client reacts to a changed action.

**Interviewer follow-ups:**

- Which new failure mode did this change introduce?
- Which checks have yet to run?

**Strong answer criteria:**

- Chooses checks for the risks of this change
- Separates source checks from runtime tests
- Records tested versions and pending checks

**Verification evidence:** Link each changed behavior to actual test results, responsible people and remaining risks.

**Read and verify this answer:**

- [SAP RAP test frameworks and boundaries](https://help.sap.com/docs/abap-cloud/abap-rap/used-frameworks-and-tools) - Compare the EML and OData integration test rows. Which dependencies are isolated at each level, and which need a separate check?
- [SAP RAP feature and release overview](https://help.sap.com/docs/abap-cloud/abap-rap/what-s-new) - Find the feature you rely on in the release history. Does your target support the proposed test, such as checking an event payload?

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

<details>
<summary>Visual: RAP release and consumption gates</summary>

![RAP release and consumption gates](../visuals/rap-release-gates.svg)

Review eligibility, behavior and delivery as separate evidence gates.

**Explain it:** Which gate would catch an API-compatible change that breaks deployment configuration?

**Limit:** A teaching checklist; exact release contracts, component visibility and delivery tools depend on the product.

</details>

## OPS-15 A team advertises 95% coverage while never asserting FAILED or persisted state. How would you improve it?

**Level:** Senior

**Short answer:** Statement coverage shows which statements ran. Add assertions for the exact FAILED keys, message targets, saved values and unwanted changes. In an isolated test, deliberately break the rule and check that the test fails. Use coverage to find remaining gaps.

**Reasoning and example:** A validation rejects an item with no account assignment. A useful test fails if the rejection disappears or the message moves to a different item. Check that the invalid data never reaches isolated persistence.

Restore the original code and rerun. Also verify the accepted case, including unchanged neighboring records.

**Avoid this mistake:** A call with no checks can increase coverage even when the result is wrong.

**Interviewer follow-ups:**

- Would the test fail if the business check were removed?
- Which business rule matters more than increasing the coverage percentage?

**Strong answer criteria:**

- Checks meaningful outcomes
- Uses tests that fail when the rule is broken
- Does not treat coverage as proof of correctness

**Verification evidence:** In an isolated copy, deliberately break a rule or save, verify test failure and restore the original code.

**Read and verify this answer:**

- [SAP RAP test frameworks and boundaries](https://help.sap.com/docs/abap-cloud/abap-rap/used-frameworks-and-tools) - Compare predefined EML responses with the buffer double. Which assertions actually exercise the business rule under test?
- [SAP transactional buffer double support](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/transactional-buffer-double-support) - Check how READ verifies the double’s state after a change. What evidence would you still need for database persistence?

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

<details>
<summary>Visual: Real behavior under test and dependency doubles</summary>

![Real behavior under test and dependency doubles](../visuals/senior-real-cut-evidence.svg)

Two deliberately different inputs exercise the real Submit rule while a separate limit-provider dependency is controlled. Assertions inspect state and response identity, not only execution coverage.

**Explain it:** If the account-assignment rejection is removed, which test fails? What evidence remains missing after these tests pass?

**Limit:** The fixture is conceptual and not an executed ABAP Unit result. Framework double support and persistence setup depend on the target release and test boundary.

</details>

## OPS-16 How would you prepare an extension for a platform upgrade?

**Level:** Senior

**Short answer:** Inventory the APIs and extension points in use, including dependencies behind wrappers. Check their status and replacements in the target release. Assign owners to exceptions. Rerun relevant ATC checks and regression tests on a representative upgraded system with existing clients and roles.

**Reasoning and example:** An extension calls a classic function through a wrapper and exposes a service to a partner. Test the wrapped function on the new release and replay a real partner request with representative test data.

Check affected metadata, draft handling, permissions, performance and configuration. If an API is deprecated, agree how to move consumers before retiring the old path.

**Avoid this mistake:** A wrapper still depends on the underlying API working in the target release.

**Interviewer follow-ups:**

- Which dependencies create the biggest upgrade risk?
- Does the application assume behavior the API documentation does not promise?

**Strong answer criteria:**

- Lists actual API and extension dependencies
- Tests risks for the target release
- Assigns owners for exceptions and deprecated APIs

**Verification evidence:** Record target versions, dependency classifications and regression results for the most important flows.

**Read and verify this answer:**

- [SAP RAP feature and release overview](https://help.sap.com/docs/abap-cloud/abap-rap/what-s-new) - Compare RAP changes between the installed and target versions. Which existing operations and clients need regression tests?

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

## OPS-17 A cloud job processes 500,000 records and times out. How would you redesign it?

**Level:** Senior

**Short answer:** Use a supported application job with bounded, restartable packages. Define stable IDs, a commit boundary and a progress record for each package. On restart, check actual business effects for uncertain results. Tune package size and parallelism against memory, locks and remote limits.

**Reasoning and example:** A pricing job stops after saving package 21, before recording its progress. Use the original request IDs to detect completed updates. Recheck record versions so a retry cannot overwrite a user's later change.

Where possible, commit business changes and progress together. For independent systems, use idempotent operations or reconcile uncertain outcomes. Simulate a failure between the update and the checkpoint.

Restrict both the selection and the data kept in memory. SQL-17 explains when earlier packages can still occupy memory.

**Avoid this mistake:** A background job can still exhaust memory if it accumulates every processed row.

**Interviewer follow-ups:**

- What is one package that can recover independently?
- How does recovery avoid overwriting newer user changes?

**Strong answer criteria:**

- Limits package size and competing work
- Defines how to find completed work after a crash
- Uses supported cloud job features

**Verification evidence:** Simulate a failure inside a package, then verify restart, resource limits and final business totals.

**Read and verify this answer:**

- [SAP application job catalog and template](https://help.sap.com/docs/btp/sap-business-technology-platform/creating-job-catalog-entry-and-job-template-in-adt) - Trace the link from job template to catalog entry to ABAP class. Where will the class record progress between packages?

<details>
<summary>Visual: Parallel processing inside a job</summary>

![Parallel processing inside a job](../visuals/parallel-job-workers.svg)

A coordinator schedules bounded independent work and collects explicit outcomes; a scheduler does not create parallelism automatically.

**Explain it:** If worker B fails after A commits, what is safe to retry?

**Limit:** Conceptual fan-out/fan-in. Worker session and transaction boundaries require explicit design.

</details>

## OPS-18 How would you report release readiness after a local review without access to SAP?

**Level:** Senior

**Short answer:** Report the source revision, what you reviewed, what actually ran and which checks remain. Give each pending check a target environment, prerequisites, steps and expected result. Keep SAP activation, ATC and runtime behavior unverified until there is evidence from that system.

**Reasoning and example:** For Submit, report a completed source review and prepared tests for a valid request, a denied user and a rejected save. Specify roles and expected statuses for each case. Add a two-session update conflict and an actual service call.

Ask the person with target access to retain activation results, ATC findings, test logs and system version for the same source revision. Record any differences from the local source.

**Avoid this mistake:** A working screen backed by test doubles leaves the RAP integration unverified.

**Interviewer follow-ups:**

- Which claim can you prove now?
- What exact target result would close the remaining risk?

**Strong answer criteria:**

- Clearly separates prepared and executed work
- Provides runnable steps and expected results
- Links results to the source revision and environment

**Verification evidence:** List prepared, executed and pending checks, with expected outcomes and the person responsible for each.

**Read and verify this answer:**

- [SAP RAP test frameworks and boundaries](https://help.sap.com/docs/abap-cloud/abap-rap/used-frameworks-and-tools) - Check how to run and evaluate ABAP Unit tests in ADT. Which results are still missing from the local review?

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

- [SAP RAP test frameworks and boundaries](https://help.sap.com/docs/abap-cloud/abap-rap/used-frameworks-and-tools)
- [SAP transactional buffer double support](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/transactional-buffer-double-support)
- [SAP CDS access-control testing](https://help.sap.com/docs/abap-cloud/abap-development-tools-for-visual-studio-code/writing-test-for-cds-entity-with-access-control)
- [SAP SQL analysis in ADT](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/analyzing-sql-statements)
- [SAP RAP service binding](https://help.sap.com/docs/abap-cloud/abap-rap/service-binding)
- [SAP RAP feature and release overview](https://help.sap.com/docs/abap-cloud/abap-rap/what-s-new)
- [SAP RAP business-object contract](https://help.sap.com/docs/abap-cloud/abap-rap/rap-business-object-contract)
- [SAP total ETag and draft concurrency](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/f5e8548c241b43ab82bceec030b5dc9a.html)
- [SAP RAP side effects](https://help.sap.com/docs/abap-cloud/abap-rap/side-effects)
- [SAP application job catalog and template](https://help.sap.com/docs/btp/sap-business-technology-platform/creating-job-catalog-entry-and-job-template-in-adt)
- [RAP optimistic concurrency control](https://help.sap.com/docs/abap-cloud/abap-rap/optimistic-concurrency-control)
- [RAP response parameters](https://help.sap.com/docs/abap-cloud/abap-keyword/rap-response-parameter)
- [ABAP Unit execution sequence](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/abap-unit-test-execution-sequence?locale=en-US)
