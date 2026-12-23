# ABAP quick revision

Use these questions for the final review. For deeper context, follow the question ID in the complete topic guide.

## CLOUD-01 A new approval extension needs immediate document validation and an external supplier portal. Would you put everything on-stack or on BTP?

**Level:** Senior

**Short answer:** Keep any check that must block a save at a supported local extension point. The supplier portal can run separately on BTP if it needs its own users or release cycle. Use released remote interfaces and define how to handle delays and failures.

**Reasoning and example:** If every posting waits for the portal, a network outage can block all postings. Where business rules allow, save the valid request locally and send it to the portal after commit.

Display pending, accepted and failed states. Use a stable request ID for retries and define how withdrawals work if the portal has already accepted the request.

**Avoid this mistake:** A synchronous request to a second system still has a separate transaction boundary.

**Interviewer follow-ups:**

- Which business rule must be checked before the core document is committed?
- How does the user recover when the portal accepts a request but the core system is unavailable?

**Strong answer criteria:**

- Explains which business steps run in which system
- Compares response time and independent release needs
- Explains recovery when only part of the process succeeds

**Verification evidence:** An architecture decision record, target API availability checks, and a failure-sequence test showing pending, retry, and withdrawal outcomes.

**Read and verify this answer:**

- [SAP extension architecture guidance](https://help.sap.com/docs/sap-btp-guidance-framework/extension-architecture-guide/getting-started-with-extensibility) - Use the documented rules to check the design choice. Confirm that the required option exists on the target product.

<details>
<summary>Visual: Extension placement decision</summary>

![Extension placement decision](../visuals/extensibility-decision.svg)

Start from the business need and transaction boundary before choosing an extension location.

**Explain it:** When would local transactional consistency favor an on-stack extension?

**Limit:** Placement does not establish Clean Core level or availability in a specific edition.

</details>

<details>
<summary>Visual: Local and remote transaction boundaries</summary>

![Local and remote transaction boundaries](../visuals/remote-transaction-boundary.svg)

The remote commit belongs to another system, so local failure needs an explicit recovery strategy.

**Explain it:** What should happen if the remote side succeeds but the response is lost?

**Limit:** This explains distributed consistency, not a particular messaging product guarantee.

</details>

<details>
<summary>Visual: Remote commit and uncertain local outcome</summary>

![Remote commit and uncertain local outcome](../visuals/senior-remote-uncertainty.svg)

The local application durably records intent before separately owned delivery. The remote payment commits, but its reply is lost; recovery must identify the existing effect through REQ-42.

**Explain it:** How do you distinguish an unprocessed request from a committed payment whose response never arrived?

**Limit:** The delivery and idempotency mechanisms are design requirements, not automatic guarantees from HTTP or RAP. This example does not claim distributed atomicity.

</details>

## CLOUD-02 A stakeholder says ABAP Cloud means moving the existing application to SAP BTP ABAP environment. How would you correct the proposal?

**Level:** Senior

**Short answer:** ABAP Cloud is a development model that uses restricted ABAP language versions and released APIs. It is available on supported S/4HANA systems and SAP BTP ABAP environment. Moving the app to BTP is a separate decision about runtime, data and operations.

**Reasoning and example:** A class reads sales data through a local S/4HANA interface. In BTP that interface and its data may be absent. The app might need a remote API or supported replication.

Map each dependency to a target capability. Test the most important integration with realistic input and verify connectivity, data ownership and support responsibilities before estimating the move.

**Avoid this mistake:** Passing an ABAP Cloud syntax check does not guarantee that the same business APIs exist on BTP.

**Interviewer follow-ups:**

- Which dependencies become remote after the move?
- What target-system evidence would you require before estimating migration?

**Strong answer criteria:**

- Distinguishes model from runtime
- Identifies lost data locality
- Checks product-specific capabilities

**Verification evidence:** A list of target-system capabilities mapping each dependency to a supported local or remote replacement, plus a tested integration example.

**Read and verify this answer:**

- [SAP ABAP Cloud development model](https://help.sap.com/docs/abap-cloud/abap-cloud-background-concepts-and-overview/abap-cloud-development-model) - Use the documented rules to check the design choice. Confirm that the required option exists on the target product.

<details>
<summary>Visual: BTP account and runtime map</summary>

![BTP account and runtime map](../visuals/btp-account-runtime.svg)

Read the nesting as an organizational example, then distinguish the application, service instance and credentials.

**Explain it:** How is a service instance different from a binding or service key?

**Limit:** Schematic Cloud Foundry route; other BTP environments have different runtime structures.

</details>

## CLOUD-04 Two teams want independent releases but share pricing helpers and persistence types. How would you structure packages and software components?

**Level:** Senior

**Short answer:** Give pricing one owner and a stable interface. Use packages to organize code and restrict access. Align software components with actual release cycles. Keep database types private, avoid circular dependencies and test provider changes against earlier consumers.

**Reasoning and example:** If two teams exchange database row types, renaming a column may force both to activate together. A pricing request with explicit inputs and a result containing price and currency lets the provider change storage independently.

Document call direction, allowed component relations and import order. A relation permits access without guaranteeing compatibility. Coordinate releases until the shared interface is stable enough for independent delivery.

**Avoid this mistake:** Separate components still need coordinated delivery if changing one breaks the other.

**Interviewer follow-ups:**

- When would you choose a component relation instead of a C1 API?
- How would an incompatible dependency removal be detected?

**Strong answer criteria:**

- Shows which component depends on which
- Distinguishes permission to call an interface from a promise of compatibility
- Matches component boundaries to how releases actually work

**Verification evidence:** Check for dependency cycles, document component relations and import order, compare released APIs with the last delivered snapshot and run regression tests using an existing consumer.

**Read and verify this answer:**

- [SAP software component dependencies and API snapshots](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/software-component-dependencies) - Use the documented rules to check the design choice. Confirm that the required option exists on the target product.
- [SAP software component organization and lifecycle boundaries](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/software-components) - Use the documented rules to check the design choice. Confirm that the required option exists on the target product.

## CLOUD-18 What would you require before approving a senior team's ABAP Cloud architecture for production?

**Level:** Senior

**Short answer:** I want evidence for the actual release candidate on the target runtime. Verify business rules, permissions, transaction boundaries, API contracts and recovery. Check realistic load, monitoring, retention and deployment order. Assign each remaining risk an owner and a mitigation.

**Reasoning and example:** A Fiori demo with simulated responses cannot prove RAP locking. Have two users update the same order and verify the outcome. Then test a dependency outage, a failed deployment and recovery.

Identify who watches for failures, who can retry safely and how to reconcile data. Record results against the release candidate and list the remaining risks before sign-off.

**Avoid this mistake:** A green ATC run complements runtime tests. It cannot demonstrate how the system recovers from failure.

**Interviewer follow-ups:**

- Which risk would you prove first with a technical spike?
- What evidence would make you delay the release despite a successful demo?

**Strong answer criteria:**

- Tests the risks with the greatest consequences first
- Links evidence to the real runtime and source version
- Defines who operates the app and how it recovers

**Verification evidence:** A release review for the exact source version, including focused workload, permission, transaction, deployment, and recovery test results.

**Read and verify this answer:**

- [SAP extension architecture guidance](https://help.sap.com/docs/sap-btp-guidance-framework/extension-architecture-guide/getting-started-with-extensibility) - Use the documented rules to check the design choice. Confirm that the required option exists on the target product.

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

## SRAP-01 A new approval app has custom persistence, while its posting step must reuse an existing transactional API. Which RAP implementation type would you choose?

**Level:** Senior

**Short answer:** Use managed RAP for the approval tables. If a compatible API must replace persistence for an entity, consider managed interaction with unmanaged save. Use fully unmanaged RAP only when the application must also handle interaction and buffering. Treat remote posting as a separate transaction.

**Reasoning and example:** An approval saves locally, but posting in another system is unavailable. Keep a pending status, queue the posting after a successful save and use a stable reference to avoid creating a second document on retry.

For a local API, check locks, permissions, numbering, buffering, update tasks and internal commits. Trace both a successful and a rejected approval. Additional save supplements managed persistence. Unmanaged save replaces it for the affected entity.

**Avoid this mistake:** Even unmanaged save must respect RAP transaction rules. An internal API commit can disqualify an otherwise suitable adapter.

**Interviewer follow-ups:**

- What concrete API property would rule out a synchronous RAP adapter?
- Which implementation responsibilities would your choice leave with the framework?

**Strong answer criteria:**

- Identifies who handles pending changes and database writes
- Checks what the API actually does
- Separates remote processing from one local transaction

**Verification evidence:** Prepare a decision table and trace a create, failed update and rollback against the selected API on the target release.

**Read and verify this answer:**

- [SAP: Save options](https://help.sap.com/docs/btp/fc4c71aa50014fd1b43721701471913d/11e2c9d9a2c8420f88d1cf2d6c015c2b.html?version=202310.002) - Read what this operation is allowed to do in this RAP phase, and check support on the target release.

<details>
<summary>Visual: RAP buffer with a concrete value change</summary>

![RAP buffer with a concrete value change](../visuals/rap-buffer-example.svg)

During modification, the transactional view can show 120 EUR while saved data still shows 100 EUR.

**Explain it:** Why can a direct SQL read be the wrong way to read the BO during modification?

**Limit:** Simplified single-record example, not a promise about a particular SQL isolation level.

</details>

<details>
<summary>Visual: RAP implementation ownership matrix</summary>

![RAP implementation ownership matrix](../visuals/rap-save-ownership-matrix.svg)

Trace the same request through three implementation choices and name the owner of each responsibility.

**Explain it:** Which part stays managed when only the save implementation is replaced?

**Limit:** Conceptual comparison; specific saver variants and failure support depend on release and scenario.

</details>

## SRAP-03 A developer puts ordinary business validation in SAVE because the final data is available there. What would you change?

**Level:** Senior

**Short answer:** Complete final derivations in FINALIZE and reject predictable business errors in early save checks. Use managed validations or unmanaged CHECK_BEFORE_SAVE. SAVE normally persists consistent data. A failure-capable saver is a documented exception for specific integrations, including some BAPI scenarios.

**Reasoning and example:** An approval amount exceeds the limit. Return the instance in FAILED and explain the error in REPORTED during the consistency check. The user can correct the amount before any late numbering or writes.

For a technical failure, follow the runtime recovery contract. If a BAPI requires CL_ABAP_BEHAVIOR_SAVER_FAILED, verify its generated signature and support on the target release. It cannot undo independently committed effects.

**Avoid this mistake:** An error message in an ordinary SAVE implementation is no general rollback mechanism.

**Interviewer follow-ups:**

- Where do final derivations belong relative to final consistency checks?
- What evidence would justify using a failure-capable saver here?

**Strong answer criteria:**

- Rejects predictable business errors before late save
- Distinguishes invalid business data from technical failures
- Explains the documented BAPI exception and its limits

**Verification evidence:** Trace the save phases for invalid input and inspect the generated saver signature and SAP guidance for the installed release.

**Read and verify this answer:**

- [SAP: General RAP BO implementation contract](https://help.sap.com/docs/abap-cloud/abap-rap/general-rap-bo-implementation-contract) - Read what this operation is allowed to do in this RAP phase, and check support on the target release.
- [SAP: BAPI consumption, late numbering and save sequence](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-late-numbering-and-save-sequence?locale=en-US&state=PRODUCTION&version=sap_cross_product_abap) - Read what this operation is allowed to do in this RAP phase, and check support on the target release.

<details>
<summary>Visual: RAP save sequence and early failure path</summary>

![RAP save sequence and early failure path](../visuals/rap-save-sequence.svg)

Follow one order from total calculation to buffer cleanup. The orange branch stops a rejected save before late numbering and persistence.

**Explain it:** Where is the last buffer-change phase, and when is the point of no return reached?

**Limit:** Simplified phase flow, not a trace of every runtime call. Managed and unmanaged implementation hooks differ; special late-failure support is scenario- and release-dependent.

</details>

<details>
<summary>Visual: RAP transaction and workflow boundary</summary>

![RAP transaction and workflow boundary](../visuals/rap-transaction.svg)

Separate the local transaction from event delivery and the later workflow callback.

**Explain it:** What is lost if a handler calls a committing legacy API?

**Limit:** Exact RAP save methods and supported event infrastructure depend on scenario and release.

</details>

<details>
<summary>Visual: RAP hook responsibilities</summary>

![RAP hook responsibilities](../visuals/rap-hook-choices.svg)

Read each card as a separate design question; this is not an execution sequence.

**Explain it:** Where would you derive a total, reject an invalid input and implement Submit?

**Limit:** Check scenario and release support; do not rely on an undocumented ordering of independent hooks.

</details>

## SRAP-04 One action updates two local RAP BOs and then calls a remote payment service. Can the whole action be atomic?

**Level:** Senior

**Short answer:** Compatible local objects can share one RAP transaction. A remote HTTP payment has an independent outcome. Save a pending payment request with a stable reference and reconcile uncertain results. If payment has already succeeded, a local rollback cannot reverse it.

**Reasoning and example:** The payment request times out. The bank may still have charged the customer. Check status by the original reference or reconcile before retrying. Reuse an idempotency key if the payment API supports one.

Use permitted operations for both local objects and let RAP commit them together. Define reliable delivery, recovery states and any compensating transaction. Test failures on both sides of the local commit and the remote response.

**Avoid this mistake:** A timeout means the result is unknown. A blind retry can charge the customer twice.

**Interviewer follow-ups:**

- What happens after a payment timeout followed by a retry?
- How would you recover after local commit succeeds but event delivery is delayed?

**Strong answer criteria:**

- Draws the local transaction boundary
- Models uncertain remote outcomes
- Designs idempotency and reconciliation

**Verification evidence:** Simulate failures around local save and remote replies. Show how to recover from each saved state.

**Read and verify this answer:**

- [SAP: General RAP BO implementation contract](https://help.sap.com/docs/abap-cloud/abap-rap/general-rap-bo-implementation-contract) - Read what this operation is allowed to do in this RAP phase, and check support on the target release.

<details>
<summary>Visual: Local and remote transaction boundaries</summary>

![Local and remote transaction boundaries](../visuals/remote-transaction-boundary.svg)

The remote commit belongs to another system, so local failure needs an explicit recovery strategy.

**Explain it:** What should happen if the remote side succeeds but the response is lost?

**Limit:** This explains distributed consistency, not a particular messaging product guarantee.

</details>

<details>
<summary>Visual: Remote commit and uncertain local outcome</summary>

![Remote commit and uncertain local outcome](../visuals/senior-remote-uncertainty.svg)

The local application durably records intent before separately owned delivery. The remote payment commits, but its reply is lost; recovery must identify the existing effect through REQ-42.

**Explain it:** How do you distinguish an unprocessed request from a committed payment whose response never arrived?

**Limit:** The delivery and idempotency mechanisms are design requirements, not automatic guarantees from HTTP or RAP. This example does not claim distributed atomicity.

</details>

## SRAP-08 A posting API returns the final document number only when called. How would you integrate numbering without publishing incorrect keys?

**Level:** Senior

**Short answer:** If the API assigns the real entity key, use late numbering. In the supported BAPI pattern the create call runs in ADJUST_NUMBERS and maps %pre to %key. Verify the API, failure-capable saver and target release. Publish the final number only after successful save.

**Reasoning and example:** Two requests receive preliminary identifiers. The posting API assigns numbers 4711 and 4712. Verify each item's parent by mapping, even if responses arrive in a different order. An external EML consumer can retrieve final keys with CONVERT KEY OF inside COMMIT ENTITIES BEGIN and END.

A reported late failure can return sy-subrc 8. The external transaction owner must issue ROLLBACK ENTITIES before continuing. A handler or saver never commits or rolls back on its own. Check availability of CL_ABAP_BEHAVIOR_SAVER_FAILED for the specific integration.

Number-range buffering and posting failures can affect gaps. A SELECT MAX plus one approach is unsafe with parallel requests.

**Avoid this mistake:** Ordinary ADJUST_NUMBERS does not offer a general recovery mechanism. Late numbering alone cannot guarantee gap-free numbers.

**Interviewer follow-ups:**

- How does the external EML consumer obtain the final key?
- What must be demonstrated if the business insists on gap-free numbering?

**Strong answer criteria:**

- Separates preliminary and final identities
- Qualifies the BAPI saver exception
- Does not promise gap-free numbers from RAP alone

**Verification evidence:** Create several documents concurrently, include a failing API call, and verify final key conversion, associations and number-allocation behavior.

**Read and verify this answer:**

- [SAP: BAPI consumption, late numbering and save sequence](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-late-numbering-and-save-sequence?locale=en-US&state=PRODUCTION&version=sap_cross_product_abap) - Read what this operation is allowed to do in this RAP phase, and check support on the target release.
- [SAP ABAP keyword documentation on key conversion](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/ABAPEMLCOMMIT_ENTITIES_LATE.html) - Check the COMMIT ENTITIES scope required for CONVERT KEY OF.

<details>
<summary>Visual: EML identity tags</summary>

![EML identity tags](../visuals/eml-identity-tags.svg)

Content IDs connect entries within a request. Transactional and preliminary identities address other lifecycle needs.

**Explain it:** How can a new item refer to a newly created order before the final order number exists?

**Limit:** Generated EML types and available components are authoritative for the specific BO.

</details>

<details>
<summary>Visual: RAP identity and numbering timeline</summary>

![RAP identity and numbering timeline](../visuals/rap-numbering-timeline.svg)

Compare when the identity becomes final and when persistence is confirmed.

**Explain it:** What must an external EML consumer inspect after MODIFY and after COMMIT?

**Limit:** Illustrative numbering paths; exact %pid/%pre mapping and conversion syntax are release/scenario-specific.

</details>

## SRAP-12 A request changes CompanyCode to an unauthorized value and also makes its dates inconsistent. Would you use prechecks or validations?

**Level:** Senior

**Short answer:** Keep RAP authorization for the operation and existing instance. Check a proposed CompanyCode in a precheck before the update enters the buffer. A validation checks the final date range. For partial updates, combine supplied fields with current transaction state.

**Reasoning and example:** Editing a request in 1000 is allowed, but moving it to 2000 is forbidden. Reject the move in the precheck. In a separate allowed update that supplies only the end date, compare it with the current start date.

Test both EML and the service. In unmanaged RAP, protect active instances with the appropriate operation and saver checks. BDEF validations on drafts alone cannot protect an active write.

**Avoid this mistake:** A precheck only handles the proposed change. Validate the final state independently.

**Interviewer follow-ups:**

- Which state does the precheck see before the update is applied?
- How would the rule behave for a partial update that omits both dates?

**Strong answer criteria:**

- Separates incoming intent from final state
- Keeps authorization explicit
- Accounts for partial updates and unmanaged restrictions

**Verification evidence:** Check that the precheck rejects a forbidden destination before buffering. Test that invalid dates cannot be saved. Correct them and retry through EML and the service.

**Read and verify this answer:**

- [SAP RAP operation prechecks](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/f6e3880b641649b1b8247486579a1c9b.html) - Check that prechecks inspect proposed changes before they enter the buffer. Validations reject invalid final data at their supported point in processing.

<details>
<summary>Visual: RAP hook responsibilities</summary>

![RAP hook responsibilities](../visuals/rap-hook-choices.svg)

Read each card as a separate design question; this is not an execution sequence.

**Explain it:** Where would you derive a total, reject an invalid input and implement Submit?

**Limit:** Check scenario and release support; do not rely on an undocumented ordering of independent hooks.

</details>

<details>
<summary>Visual: EML update intent: absent versus clear</summary>

![EML update intent: absent versus clear](../visuals/senior-control-presence.svg)

The first two requests pass the same blank value. With Comment off, another writable non-key field must be marked or the caller must skip the update. With Comment on, blank requests a clear.

**Explain it:** How would you preserve Amount while clearing Comment, and how could an adapter lose that distinction?

**Limit:** This is a worked mapping example. Actual generated EML types, UPDATE FIELDS syntax, protocol nullability, and business validation remain authoritative.

</details>

<details>
<summary>Visual: Existing and proposed state authorization</summary>

![Existing and proposed state authorization](../visuals/senior-proposed-state-authorization.svg)

Editing the current A instance and moving it into B are different authorization decisions. Partial input must be interpreted with existing state without treating omitted fields as explicit clears.

**Explain it:** Which state does each check inspect, and what happens if a determination changes the target scope?

**Limit:** A policy example, not a universal company-code rule. Implement through the target RAP scenario's supported hooks; prechecks do not replace the complete authorization model.

</details>

## SRAP-16 An older RAP BO works without strict mode. The team wants to release it for cloud consumption by adding strict(2). Is that sufficient?

**Level:** Senior

**Short answer:** No. The strict(2) mode adds modeling and implementation checks. API release requires a suitable contract, permitted dependencies and a compatibility policy. Review base and projection behavior together, including composition, locks, permissions, ETags and changes in generated EML types.

**Reasoning and example:** Record existing $metadata and representative EML and OData calls. Enabling strict mode may require explicit declarations for previously implicit behavior. Activate the full model on the target release and run those same calls again.

Decide which fields and operations form the stable public interface. Check use and extension contracts separately and define how breaking changes will be handled. Run the relevant ATC checks.

**Avoid this mistake:** strict(2) alone establishes neither an API release nor a Clean Core level.

**Interviewer follow-ups:**

- Which implicit behavior could disappear when strict mode is enabled?
- What would you freeze in a released BO interface rather than in the base implementation?

**Strong answer criteria:**

- Separates strict checks from API release
- Reviews all affected layers
- Plans compatibility and consumer regression evidence

**Verification evidence:** Compare the metadata, activate all dependencies, run ATC and test requests from existing consumers on the target release.

**Read and verify this answer:**

- [SAP: Strict mode implementation requirements](https://help.sap.com/docs/abap-cloud/abap-rap/strict-mode-implementation-requirements) - Read what this operation is allowed to do in this RAP phase, and check support on the target release.

<details>
<summary>Visual: RAP contract stack</summary>

![RAP contract stack](../visuals/rap-contract-stack.svg)

Read from the client down to storage, then explain what each artifact contributes.

**Explain it:** Where would you restrict the exposed operation set?

**Limit:** Conceptual layers; the exact artifact set depends on the scenario and release.

</details>

<details>
<summary>Visual: RAP release and consumption gates</summary>

![RAP release and consumption gates](../visuals/rap-release-gates.svg)

Review eligibility, behavior and delivery as separate evidence gates.

**Explain it:** Which gate would catch an API-compatible change that breaks deployment configuration?

**Limit:** A teaching checklist; exact release contracts, component visibility and delivery tools depend on the product.

</details>

## MODEL-01 A new consumption entity exposes orders outside the user's sales organization. The base CDS has DCL. What do you investigate?

**Level:** Senior

**Short answer:** Find the entity the service actually reads. A base CDS access rule does not automatically protect the views above it. Define DCL for the exposed entity or explicitly inherit suitable conditions and map the fields. Test navigation and direct access with restricted users.

**Reasoning and example:** A user may see orders only in sales organization A. Create comparable orders in A and B. Compare the base read, the exposed projection and association navigation to find where B becomes visible.

Test counts, value helps and alternative services. A hidden key or count can still disclose information. Retest permitted access and check RAP update and action authorization separately.

**Avoid this mistake:** A UI filter or @AccessControl.authorizationCheck: #CHECK alone cannot create a missing DCL rule.

**Interviewer follow-ups:**

- Which entry point actually evaluated DCL?
- How would a field rename affect inherited restrictions?

**Strong answer criteria:**

- Traces the exposed read path
- Defines restrictions at the correct boundary
- Tests negative and positive identities

**Verification evidence:** Capture the real service responses for two organizational scopes, including navigation and counts.

**Read and verify this answer:**

- [SAP Learning: authority checks and DCL](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.

<details>
<summary>Visual: CDS security boundaries</summary>

![CDS security boundaries](../visuals/cds-security-boundaries.svg)

Review security where consumers enter the model, rather than assuming that lower layers protect every upper view.

**Explain it:** Which two tests prove that an exposed service rejects unauthorized access?

**Limit:** Authorization behavior depends on the access path and supported DCL inheritance mechanisms.

</details>

## MODEL-02 An approver may update orders in organization A. Is checking the current instance sufficient to authorize a move to B?

**Level:** Senior

**Short answer:** Checking A alone can let an unauthorized move slip through. Instance authorization sees the current order in A. Check the proposed organization B in an update precheck before buffering the change. Check creation and internal changes separately.

**Reasoning and example:** An approver may correct the delivery date in A. The same user submits Organization = B. The first edit is allowed, but the second must be rejected if the user lacks permission for B.

Test missing and initial values, mixed requests and a determination that derives the organization. Preserve authorization on the public operation even if it uses IN LOCAL MODE internally. Creation needs its own checks because there is no existing order.

**Avoid this mistake:** An existing-instance check cannot decide whether every proposed change is permitted.

**Interviewer follow-ups:**

- What is checked for creation?
- What happens if a determination changes the organization?

**Strong answer criteria:**

- Separates current and proposed state
- Checks the public mutation boundary
- Considers derived and bulk changes

**Verification evidence:** Demonstrate a rejected cross-scope update through the actual service with no unauthorized persisted change.

**Read and verify this answer:**

- [SAP RAP authorization control](https://help.sap.com/docs/abap-cloud/abap-rap/authorization-control) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.
- [RAP instance authorization](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-instance-authorization) - Which state the authorization handler can access during a modification.

<details>
<summary>Visual: Identity, authorization and feature control</summary>

![Identity, authorization and feature control](../visuals/security-three-gates.svg)

Treat identity, business permission and contextual availability as separate checks.

**Explain it:** If Submit is disabled in Fiori, what happens when someone calls the service directly?

**Limit:** Static operation characteristics differ from dynamic instance/global feature checks.

</details>

<details>
<summary>Visual: Existing and proposed state authorization</summary>

![Existing and proposed state authorization](../visuals/senior-proposed-state-authorization.svg)

Editing the current A instance and moving it into B are different authorization decisions. Partial input must be interpreted with existing state without treating omitted fields as explicit clears.

**Explain it:** Which state does each check inspect, and what happens if a determination changes the target scope?

**Limit:** A policy example, not a universal company-code rule. Implement through the target RAP scenario's supported hooks; prechecks do not replace the complete authorization model.

</details>

## MODEL-03 A custom query returns only authorized rows but an unrestricted total count. Is it secure?

**Level:** Senior

**Short answer:** No. Use the same access rules and filters for rows, counts and supported aggregates. Count the permitted matches before paging, including for count-only requests. A custom provider must enforce these restrictions for remote and manually assembled data too.

**Reasoning and example:** Only five of 900 orders are visible to the user. Returning five rows with a total of 900 reveals the existence of hidden orders. The filtered total must be five, even when the page contains just two.

Test a user with no access and repeat with navigation, aggregation and count-only requests. If the provider cannot enforce the required restriction, reject the unsupported request explicitly.

**Avoid this mistake:** Filtering the displayed page alone can leave totals and existence checks exposed.

**Interviewer follow-ups:**

- How do you handle count-only requests?
- What if the remote API cannot apply your authorization predicate?

**Strong answer criteria:**

- Uses one authorized result definition
- Protects count and aggregates
- Rejects unsupported semantics explicitly

**Verification evidence:** Use restricted identities and compare authorized data, count and aggregate responses over the same fixture.

**Read and verify this answer:**

- [SAP: Requesting and Setting Data or Count](https://help.sap.com/docs/abap-cloud/abap-rap/requesting-and-setting-data-or-count-in-unmanaged-query) - Handle requests for rows and requests for a count independently. Apply the same permissions and filters to both, and test a request that asks only for the count.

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

## MODEL-04 A query-provider filter cannot be converted to simple ranges. A developer catches the exception and returns everything. What is the correction?

**Level:** Senior

**Short answer:** Preserve the complete filter, including AND and OR grouping, using a supported representation. If a faithful translation is impossible, reject the request explicitly. Enforce mandatory access rules independently of user filters, including when parsing fails.

**Reasoning and example:** The user wants (region A and amount above 100) or (region B and urgent). Separate lists of regions and amounts lose the relationship. An urgent B order for 50 must still match, while a nonurgent B order for 200 must not.

If get_as_ranges cannot represent the expression, check the supported filter tree or a safe target-specific translation. Validate field names and values. Test unsupported functions and confirm no error path broadens the result.

**Avoid this mistake:** Never replace a failed filter conversion with an unrestricted read.

**Interviewer follow-ups:**

- Can the backend express the same predicate?
- How do mandatory authorization filters survive translation failure?

**Strong answer criteria:**

- Preserves AND/OR grouping
- Keeps mandatory access rules in force
- Clearly rejects unsupported requests

**Verification evidence:** Compare expected row sets for nested filters and prove failure never broadens authorized access.

**Read and verify this answer:**

- [SAP: Implementing Filtering in an Unmanaged Query](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-filtering-in-unmanaged-query) - Check which filter expressions can be translated correctly. An unsupported filter must not cause the provider to drop the requested filter or required access restrictions.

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

## MODEL-14 A CDS unit test passes, but the same entity leaks data for a restricted user. What may the test be missing?

**Level:** Senior

**Short answer:** Check whether the test environment activates DCL and supplies meaningful authorization data. A test double can isolate a join from access control. Add positive and negative permission cases, then test the deployed service with restricted identities.

**Reasoning and example:** A join test expects three orders. One belongs to A and two to B. Repeat with access only to A, only to B and to neither. Expect one, two and zero rows respectively.

Inspect which entity the service reads and which identity the binding passes on. Confirm that legitimate access still works. Record the isolated query test and the deployed service result separately.

**Avoid this mistake:** Correct joins do not establish that deployed authorization works.

**Interviewer follow-ups:**

- Is DCL enabled in the test environment?
- Which real identity is used by the service?

**Strong answer criteria:**

- Inspects double behavior
- Adds denied and scoped authorization cases
- Separates unit and deployed evidence

**Verification evidence:** Show the test configuration and the service results for a restricted user. Confirm each independently.

**Read and verify this answer:**

- [SAP CDS access-control tests](https://help.sap.com/docs/abap-cloud/abap-development-tools-for-visual-studio-code/writing-test-for-cds-entity-with-access-control) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.

<details>
<summary>Visual: CDS security boundaries</summary>

![CDS security boundaries](../visuals/cds-security-boundaries.svg)

Review security where consumers enter the model, rather than assuming that lower layers protect every upper view.

**Explain it:** Which two tests prove that an exposed service rejects unauthorized access?

**Limit:** Authorization behavior depends on the access path and supported DCL inheritance mechanisms.

</details>

<details>
<summary>Visual: Real behavior under test and dependency doubles</summary>

![Real behavior under test and dependency doubles](../visuals/senior-real-cut-evidence.svg)

Two deliberately different inputs exercise the real Submit rule while a separate limit-provider dependency is controlled. Assertions inspect state and response identity, not only execution coverage.

**Explain it:** If the account-assignment rejection is removed, which test fails? What evidence remains missing after these tests pass?

**Limit:** The fixture is conceptual and not an executed ABAP Unit result. Framework double support and persistence setup depend on the target release and test boundary.

</details>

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

- [SAP RAP test frameworks and boundaries](https://help.sap.com/docs/abap-cloud/abap-rap/used-frameworks-and-tools) - Use the documented framework rules to design these checks. These examples are proposed tests, not claimed SAP runtime results.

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

- [SAP total ETag and draft concurrency](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/f5e8548c241b43ab82bceec030b5dc9a.html) - Use the documented framework rules to design these checks. These examples are proposed tests, not claimed SAP runtime results.
- [RAP optimistic concurrency control](https://help.sap.com/docs/abap-cloud/abap-rap/optimistic-concurrency-control) - Compare the original ETag with the current state when updating an active entity.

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

- [SAP RAP business-object contract](https://help.sap.com/docs/abap-cloud/abap-rap/rap-business-object-contract) - Use the documented framework rules to design these checks. These examples are proposed tests, not claimed SAP runtime results.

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

- [SAP RAP test frameworks and boundaries](https://help.sap.com/docs/abap-cloud/abap-rap/used-frameworks-and-tools) - Use the documented framework rules to design these checks. These examples are proposed tests, not claimed SAP runtime results.
- [SAP RAP feature and release overview](https://help.sap.com/docs/abap-cloud/abap-rap/what-s-new) - Use the documented framework rules to design these checks. These examples are proposed tests, not claimed SAP runtime results.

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

## GOV-01 A project claims Level A because its frontend uses RAP. How would you assess the extension?

**Level:** Senior

**Short answer:** Trace the extension from the RAP service through wrappers to SAP dependencies. Check the target edition, release and language version. Level A relies on released APIs, B permits designated classic options, C uses internal objects and D involves explicitly discouraged dependencies or techniques.

**Reasoning and example:** A RAP handler calls a released customer wrapper. The wrapper calls an internal SAP class. Its public contract can protect callers, but the solution still contains an internal dependency.

Assess the caller and the wrapper separately. Record the scope of each claim, API states, classifications, business impact, owners and ATC results for the same revision.

**Avoid this mistake:** Choosing RAP for the backend or Fiori for the frontend cannot establish the level of every dependency.

**Interviewer follow-ups:**

- What exactly is included in the claimed Level A scope?
- How would you find dependencies hidden behind customer adapters?

**Strong answer criteria:**

- Defines scope before classification
- Traces indirect dependencies
- Separates framework choice from API evidence

**Verification evidence:** An object-level dependency inventory with target-system release/classification evidence and the applicable ATC result for the same revision.

**Read and verify this answer:**

- [SAP Clean Core levels, classic APIs, wrappers, and edition boundaries](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

<details>
<summary>Visual: Release contracts versus Clean Core levels</summary>

![Release contracts versus Clean Core levels](../visuals/senior-contracts-versus-levels.svg)

The two tables are separate classification axes. C1 identifies a local-use contract, while Level C identifies internal-object exposure in the Clean Core assessment context.

**Explain it:** What else must you verify after finding a C1 release flag, and why does a wrapper not erase the underlying exposure?

**Limit:** These are the three contracts requested for this comparison, not the complete release-contract catalogue. Exact object classification, extension technology, target edition, and ATC scope remain decisive.

</details>

## GOV-02 An API is released with C1. A team assumes that means Clean Core Level C and permission to expose it remotely. How do you respond?

**Level:** Senior

**Short answer:** C1 covers use within the system. C0 covers extension and C2 covers remote API use. These are release contracts. Check visibility for the intended caller. C1 alone grants neither a remote contract nor a Clean Core Level C classification.

**Reasoning and example:** A local application uses a C1 class. If you expose a supported custom service that calls the class, you own the new remote interface. The original class keeps its local contract.

In ADT, check API State for Extend (C0), Use System-Internally (C1) or Use as Remote API (C2) as applicable. Define authentication, authorizations, errors, transaction behavior and compatibility for your service.

**Avoid this mistake:** The C in a release contract carries no Clean Core level information.

**Interviewer follow-ups:**

- Which visibility must the API expose for this caller?
- What responsibilities arise if you build a custom remote service over a local API?

**Strong answer criteria:**

- Names contracts accurately
- Checks purpose and visibility
- Recognizes new provider responsibilities

**Verification evidence:** ADT API-state properties, provider documentation, and a consumer design showing local use or an explicitly owned remote contract.

**Read and verify this answer:**

- [SAP release contracts, visibility, and API lifecycle states](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

<details>
<summary>Visual: Release contracts versus Clean Core levels</summary>

![Release contracts versus Clean Core levels](../visuals/senior-contracts-versus-levels.svg)

The two tables are separate classification axes. C1 identifies a local-use contract, while Level C identifies internal-object exposure in the Clean Core assessment context.

**Explain it:** What else must you verify after finding a C1 release flag, and why does a wrapper not erase the underlying exposure?

**Limit:** These are the three contracts requested for this comparison, not the complete release-contract catalogue. Exact object classification, extension technology, target edition, and ATC scope remain decisive.

</details>

## GOV-04 An urgent release needs an ATC exemption for an internal dependency. What makes the exception governable?

**Level:** Senior

**Short answer:** Tie the exemption to the exact ATC finding, affected code and target release. Document the business need, alternatives, tests, risk owner and approval. Set a review date or trigger and a concrete fix plan. The API classification and language restrictions still apply.

**Reasoning and example:** Approval covered one read-only adapter. A later change adds a write through a second internal call. That change needs a separate risk assessment even if it is in the same class.

Rerun the relevant checks when the code, provider or release changes. Keep security and transaction defects visible. An exception for an internal dependency cannot settle those risks.

**Avoid this mistake:** An ATC exemption cannot enable an API forbidden by the ABAP language version.

**Interviewer follow-ups:**

- What event invalidates this exception?
- How do you prevent the approved scope from growing unnoticed?

**Strong answer criteria:**

- Limits what the exception covers and how long it lasts
- Names who accepts and owns the risk
- Distinguishes exempting a finding from permission to use an API

**Verification evidence:** An exception record linked to the exact ATC finding, source revision, release target, regression evidence, owner, and expiry or review trigger.

**Read and verify this answer:**

- [SAP ATC configuration and transport-release governance](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/set-up-add-on-development) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

<details>
<summary>Visual: Exception governance and review lifecycle</summary>

![Exception governance and review lifecycle](../visuals/senior-exception-lifecycle.svg)

A concrete exception record limits one dependency, states its evidence and owner, and defines review and exit triggers. A changed implementation must be assessed against that scope.

**Explain it:** Which change invalidates this decision, and what proves that an exception is resolved rather than merely hidden?

**Limit:** EX-017 and the class name are fictional teaching identifiers. Actual approvals, gate behavior, and allowed development techniques follow the target environment and organization policy.

</details>

## GOV-10 The direct dependency scan is clean, but an upgrade still breaks the extension. What could the governance model be missing?

**Level:** Senior

**Short answer:** Check scan scope, tool version and classification data. Map indirect calls, dynamic targets, implementations selected by configuration and remote services. Rehearse key processes in the upgraded system with realistic data. Verify assumptions about results as well as API availability.

**Reasoning and example:** A facade reads an implementation class from configuration. Scanning the facade's direct references misses the selected class. Check the actual configuration and trace a representative call.

Even with unchanged APIs, a join expecting one text row may now match two and double a total. Test affected reports, independently deployed services and all relevant configurations. Record which paths the tests covered.

**Avoid this mistake:** A direct-reference scan can miss both a dynamic call and a change in data cardinality.

**Interviewer follow-ups:**

- How would you discover configuration-driven dependencies?
- Which runtime paths must the upgrade rehearsal cover?

**Strong answer criteria:**

- Looks for indirect, dynamic, and configured dependencies
- Checks whether the scan covered the needed objects
- Tests complete business processes

**Verification evidence:** Show the dependency map, scan scope and tool versions alongside regression results for the upgraded system.

**Read and verify this answer:**

- [SAP software component relations and consistency checks](https://help.sap.com/docs/ABAP_PLATFORM_NEW/c238d694b825421f940829321ffa326a/e9bd731abe1b424d8e6f25f47a2868a8.html) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

## GOV-18 An interview panel shows an A-D chart with ATC priorities. What would you clarify before treating it as a release gate?

**Level:** Senior

**Short answer:** Check the ATC variant, individual checks, classification data, object scope and target release. Only specific Clean Core checks map priorities to levels. Review exemptions, transport rules and runtime tests separately. Keep the settings and source revision so the assessment can be repeated.

**Reasoning and example:** In the standard Clean Core Usage of APIs check, A produces no usage finding, B maps to priority 3, C to 2 and D to 1. A priority 1 security finding from another check has a different meaning.

A project may show fewer findings because its variant omitted a check. Compare equal scopes and versions. Separate resolved dependencies from exemptions and test critical business operations in the target environment.

**Avoid this mistake:** An empty result cannot establish Level A if the relevant check never ran.

**Interviewer follow-ups:**

- What would you store so this assessment can be reproduced?
- How would you distinguish an exempted finding from a resolved dependency?

**Strong answer criteria:**

- Names the check with the priority mapping
- Records enough information to repeat the assessment
- Distinguishes static checks from runtime tests

**Verification evidence:** The exact ATC variant and check configuration, classification/version information, source and scope identifiers, exemptions, and complementary runtime validation results.

**Read and verify this answer:**

- [SAP ADT release notes: ABAP_CLEAN_CORE_READINESS check variant](https://help.sap.com/docs/abap-cloud/abap-development-tools-for-eclipse-release-notes/release-notes-of-abap-development-tools-for-eclipse-3-58) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.
- [SAP Learning on the Clean Core level concept](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Check the priority mapping in the context of the Clean Core checks and their configured variant.

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

<details>
<summary>Visual: Release contracts versus Clean Core levels</summary>

![Release contracts versus Clean Core levels](../visuals/senior-contracts-versus-levels.svg)

The two tables are separate classification axes. C1 identifies a local-use contract, while Level C identifies internal-object exposure in the Clean Core assessment context.

**Explain it:** What else must you verify after finding a C1 release flag, and why does a wrapper not erase the underlying exposure?

**Limit:** These are the three contracts requested for this comparison, not the complete release-contract catalogue. Exact object classification, extension technology, target edition, and ATC scope remain decisive.

</details>

<details>
<summary>Visual: Exception governance and review lifecycle</summary>

![Exception governance and review lifecycle](../visuals/senior-exception-lifecycle.svg)

A concrete exception record limits one dependency, states its evidence and owner, and defines review and exit triggers. A changed implementation must be assessed against that scope.

**Explain it:** Which change invalidates this decision, and what proves that an exception is resolved rather than merely hidden?

**Limit:** EX-017 and the class name are fictional teaching identifiers. Actual approvals, gate behavior, and allowed development techniques follow the target environment and organization policy.

</details>

## ABAP-01 How do you choose between standard, sorted, and hashed internal tables?

**Level:** Core

**Short answer:** I choose by how I read the rows. STANDARD works well for sequential or positional access. SORTED keeps rows in key order for ranges or groups. HASHED gives fast access to one row by its complete unique key.

**Reasoning and example:** I import orders into a standard table so I can report errors in file order. For frequent lookups by order ID, I can add a hashed key. For all orders of one customer, I use a sorted key that starts with customer ID.

I measure reads and updates together. Extra keys need memory and take time to maintain as rows change.

**Avoid this mistake:** A hash lookup needs every key field. If the key is customer and order ID, customer alone can still require a scan.

**Read and verify this answer:**

- [SAP internal table reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

<details>
<summary>Visual: Internal table lookup</summary>

![Internal table lookup](../visuals/classic-internal-table-lookup.svg)

A free-key linear search, an ordered lookup, and a complete hashed-key lookup find the same record through different access paths.

**Explain it:** What changes if I need all rows in a key range, or preserve input order?

**Limit:** A standard table can use secondary keys; a hash lookup requires a suitable complete key. Hash storage and probe order are schematic, not SAP implementation guarantees.

</details>

## ABAP-07 How do you explain an SAP LUW versus a database LUW?

**Level:** Advanced

**Short answer:** A database LUW is one database transaction ending in commit or rollback. An SAP LUW groups the changes that must succeed or fail together. In classic dialog processing it can span several database LUWs.

**Reasoning and example:** A user edits an order across several screens before choosing Save. Database transactions can end between screens. An SAP enqueue lock can protect the order throughout the edit while the application defers the business changes until save.

The transaction owner decides when to commit. A helper might finish successfully while a later step still fails. In RAP the framework controls the save sequence, so behavior methods must leave the commit to it.

**Avoid this mistake:** A later rollback cannot undo changes already committed in an earlier database LUW.

**Read and verify this answer:**

- [SAP LUW reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/17_SAP_LUW.md) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

<details>
<summary>Visual: SAP LUW and database LUW</summary>

![SAP LUW and database LUW](../visuals/classic-sap-database-luw.svg)

Several database transactions can serve a single classic SAP business transaction. The illustrated early database transactions only read; coordinated persistence happens at the end.

**Explain it:** Who owns the commit, and why does a database lock not protect a long user interaction?

**Limit:** The final save may use update processing in another context. Lock scope and transfer rules vary; the line is conceptual ownership, not a universal enqueue lifetime. Do not apply classic COMMIT WORK patterns inside RAP handlers.

</details>

## ABAP-08 Who should issue COMMIT WORK, and what does AND WAIT guarantee?

**Level:** Advanced

**Short answer:** The owner of the business transaction decides when to commit. In classic update processing, COMMIT WORK AND WAIT waits for high-priority (V1) updates. Check sy-subrc immediately. A value of 0 means success and 4 means failure.

**Reasoning and example:** A helper creates a document, then another step adds required accounting data. If the helper commits and the second step fails, the document may remain incomplete. Both steps should follow the same transaction rules.

Without AND WAIT, sy-subrc is 0 even if a later asynchronous update fails. With AND WAIT, I still check V2 updates, jobs and remote work separately. In RAP behavior code I avoid COMMIT WORK, BAPI_TRANSACTION_COMMIT and APIs that commit internally.

**Avoid this mistake:** COMMIT WORK AND WAIT is not a distributed transaction guarantee and does not authorize commits inside RAP handlers.

**Read and verify this answer:**

- [SAP LUW reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/17_SAP_LUW.md) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.
- [SAP: COMMIT WORK and update result](https://help.sap.com/doc/abapdocu_752_index_htm/7.52/en-US/abapcommit.htm?file=abapcommit.htm%2F1000) - Classic ABAP reference for AND WAIT and sy-subrc. It does not authorize COMMIT WORK inside RAP behavior implementations.

<details>
<summary>Visual: SAP LUW and database LUW</summary>

![SAP LUW and database LUW](../visuals/classic-sap-database-luw.svg)

Several database transactions can serve a single classic SAP business transaction. The illustrated early database transactions only read; coordinated persistence happens at the end.

**Explain it:** Who owns the commit, and why does a database lock not protect a long user interaction?

**Limit:** The final save may use update processing in another context. Lock scope and transfer rules vary; the line is conceptual ownership, not a universal enqueue lifetime. Do not apply classic COMMIT WORK patterns inside RAP handlers.

</details>

## OO-02 What can an ABAP interface contain, and when would you use one?

**Level:** Core

**Short answer:** An ABAP interface can declare methods, types, constants, attributes and events. I use it when callers need one capability that different classes can provide. The contract should specify what happens on failure too.

**Reasoning and example:** A checkout asks a price provider for a quote. One class reads a local table, another calls a remote service, and a test double returns a known price. The checkout uses the same method for all three.

A missing price and a network outage need distinct outcomes. I keep the interface small enough to express that difference clearly. Specialized interfaces such as BAdI interfaces may have extra restrictions.

**Avoid this mistake:** Two implementations can have identical signatures yet disagree about whether a missing price is an error.

**Read and verify this answer:**

- [SAP interfaces and implementation semantics](https://help.sap.com/saphelp_snc70/helpdata/EN/c3/225b6254f411d194a60000e8353423/content.htm) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

<details>
<summary>Visual: OO interfaces and dependency injection</summary>

![OO interfaces and dependency injection](../visuals/classic-oo-plug-contract.svg)

The service depends on a repository contract. Production and test implementations fit the same socket; the composition boundary supplies the appropriate collaborator.

**Explain it:** Which object chooses the implementation, and what does a double-based test fail to prove?

**Limit:** The plug is a design metaphor, not a SAP connector or code signature. Injection does not itself guarantee a good abstraction or production integration.

</details>

## OO-03 How do ABSTRACT and FINAL affect classes and methods?

**Level:** Core

**Short answer:** An ABSTRACT class cannot be instantiated directly, even if it has no abstract methods. An ABSTRACT method needs an implementation before a subclass can be concrete. A FINAL class blocks inheritance. A FINAL method blocks further redefinition.

**Reasoning and example:** An abstract document processor can implement logging and leave process_document abstract. An invoice processor implements that step with REDEFINITION. Making the implementation FINAL prevents a further subclass from changing that step.

A FINAL class can still implement interfaces and receive dependencies through its constructor. This keeps the class replaceable through an interface even when inheritance is closed.

**Avoid this mistake:** REDEFINITION keeps the inherited signature. ABAP does not support overloading a method by changing its parameter list.

**Read and verify this answer:**

- [SAP ABAP object orientation examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

## OO-07 How do dependency injection and dependency inversion differ?

**Level:** Core

**Short answer:** Dependency inversion is a design principle. Business rules and technical implementations rely on a shared abstraction. Dependency injection is how an object receives a dependency from outside, often through the constructor. Either can be used without the other.

**Reasoning and example:** An approval service accepts a repository interface in its constructor. Production code supplies a database repository. A test supplies one that returns a known request or simulates a read failure. The approval logic runs unchanged in both cases.

**Avoid this mistake:** Passing a concrete database class into a constructor is injection. The service can still depend directly on database details.

**Read and verify this answer:**

- [SAP Clean ABAP style guide](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

<details>
<summary>Visual: OO interfaces and dependency injection</summary>

![OO interfaces and dependency injection](../visuals/classic-oo-plug-contract.svg)

The service depends on a repository contract. Production and test implementations fit the same socket; the composition boundary supplies the appropriate collaborator.

**Explain it:** Which object chooses the implementation, and what does a double-based test fail to prove?

**Limit:** The plug is a design metaphor, not a SAP connector or code signature. Injection does not itself guarantee a good abstraction or production integration.

</details>

## SQL-02 What is the empty-table trap in FOR ALL ENTRIES?

**Level:** Core

**Short answer:** If the FOR ALL ENTRIES driver table is empty, the entire WHERE condition is ignored. I skip the SELECT when empty input means no results. I also check which columns I select, because identical result rows collapse into one.

**Reasoning and example:** An order report receives no customer IDs. Even a date filter in the same WHERE cannot protect it from reading all rows in scope. I return an empty result before running the query.

Two orders can have the same customer and amount. If I select only those fields, one row can disappear. I include the order ID when both orders matter. Removing repeated input IDs may save work but does not change the result's duplicate rules.

**Avoid this mistake:** If you skip SELECT, clear any reused result table so old orders cannot leak into this run.

**Read and verify this answer:**

- [SAP FOR ALL ENTRIES selection semantics](https://help.sap.com/saphelp_em900/helpdata/en/fc/eb3a1f358411d1829f0000e829fbfe/content.htm) - Check what the query returns and measure it in the target system before choosing a performance change.

## SQL-04 How can a LEFT OUTER JOIN accidentally behave like an inner join?

**Level:** Advanced

**Short answer:** A LEFT OUTER JOIN fills unmatched right-side columns with NULL. A WHERE predicate such as right_status = 'A' then removes those rows. If the filter only defines which right-side rows qualify, I put it in ON to keep every left row.

**Reasoning and example:** The report needs every order and its English description if available. I match on order ID and language in ON. Orders with only a German description, or no description at all, stay in the report.

If I filter for English in WHERE, both orders disappear. A useful test includes one order with English text, one with only another language and one without text.

**Avoid this mistake:** The key question is whether the WHERE condition rejects NULL. A condition such as right_id IS NULL specifically keeps unmatched rows when right_id is mandatory.

**Read and verify this answer:**

- [SAP ABAP SQL examples and semantics](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md) - Check what the query returns and measure it in the target system before choosing a performance change.

<details>
<summary>Visual: SQL join multiplication</summary>

![SQL join multiplication](../visuals/classic-sql-join-grain.svg)

Joining two order headers to three items repeats order 10's total, inflating a naive sum from EUR 180 to EUR 280. For outer joins, matching conditions in ON can preserve unmatched left rows, while right-side conditions in WHERE can remove them.

**Explain it:** What is one row of this result supposed to represent? Where should a language filter go for optional text?

**Limit:** This is an inner-join example. WHERE and ON placement must follow intended semantics; neither DISTINCT nor SUM(DISTINCT amount) repairs every incorrect join or aggregation.

</details>

## SQL-10 Which tools help locate ABAP, database, and memory performance problems?

**Level:** Advanced

**Short answer:** Where available, I use ST03N or STAD to find expensive requests, SAT for ABAP runtime and ST05 for SQL. ST12 combines traces. SQLM shows cumulative SQL costs. For memory issues I start with ST22 and compare Memory Inspector snapshots.

**Reasoning and example:** A query taking 2 ms runs 5,000 times. Its total is about 10 seconds, more than a single 2-second query. I compare counts, total time and transferred rows, then inspect the database plan for expensive joins, sorts and intermediate results.

For a memory dump, I compare snapshots at the same processing stage and look for growing tables or retained objects. Where supported, SWLT combines SQL Monitor data and static findings. I limit trace scope, duration and access.

In ABAP Cloud I check available ADT profilers and monitoring apps. In SAP BTP ABAP environment an administrator can use Capture Request Statistics to start SQL tracing and Technical Monitoring Cockpit to analyze it, subject to release and role.

**Avoid this mistake:** A database plan explains execution inside the database. For memory retained by ABAP objects, inspect the ABAP session.

**Read and verify this answer:**

- [SAP analyzing SQL statements in ADT](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/analyzing-sql-statements) - Cloud-tool reference for SQL investigation; classic ST05/SAT access depends on the target landscape.
- [SAP BTP ABAP environment: tracing SQL activities](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/tracing-sql-activities-for-administrators) - Cloud tool entry points and administrator role requirements.
- [SAP SQL Monitor](https://help.sap.com/docs/SAP_NETWEAVER_740/a24970c68fcf4770a64bf9a78e3719e2/f1be2e59f44d448180703d6a497ec1e2.html) - Understand workload collection and monitoring overhead.
- [SAP Memory Inspector concepts](https://help.sap.com/docs/ABAP_PLATFORM_NEW/ba879a6e2ea04d9bb94c7ccd7cdac446/8884fb5269d34838a1f119b41dcdbc57.html) - Snapshots describe retained memory of the ABAP internal session.
- [SAP analysis tools overview](https://help.sap.com/docs/SUPPORT_CONTENT/srm/3362937177.html?locale=en-US&q=SLG1&state=PRODUCTION&version=1.0) - Classic tools apply only where available and authorized.

<details>
<summary>Visual: Performance diagnosis</summary>

![Performance diagnosis](../visuals/classic-performance-instruments.svg)

Inspect database work, ABAP computation, transferred volume, and repeated calls as different possible causes. Choose the trace and change based on evidence.

**Explain it:** Is the largest cost one slow statement, many cheap statements, ABAP processing, or transfer volume?

**Limit:** No percentages or speedups are measured here. These cost categories can overlap; do not sum overlapping trace durations. Available tools differ between classic and cloud editions.

</details>

## CDS-03 When would you use an association or a join, and how do you choose cardinality?

**Level:** Core

**Short answer:** A join combines rows in this query. An association defines a reusable relationship. Selecting a target field through it usually generates a join. Choose the cardinality from the matches the full ON condition allows, including missing and multiple matches.

**Reasoning and example:** Order 4710 is worth 100 EUR. Its status has an English text and a German text. Joining by status alone returns the order twice and can turn the total into 200 EUR.

Include the language in the match. If each status and language has at most one text, and a translation can be missing, the target cardinality is zero or one. Check for both duplicates and missing texts.

**Avoid this mistake:** Declaring a to-one relationship cannot make duplicate data unique. A wrong cardinality can give incorrect results.

**Read and verify this answer:**

- [SAP Learning on CDS concepts](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e) - Check which CDS entity type is used, what its provider contract allows, and what the target release supports.

<details>
<summary>Visual: CDS links and ownership</summary>

![CDS links and ownership](../visuals/cds-relationships.svg)

Items belong to the order BO; a partner reference crosses to an independently managed object.

**Explain it:** What breaks if a declared to-one relationship actually returns two partners?

**Limit:** Composition semantics and generated operations still require the corresponding RAP model.

</details>

## CDS-07 Does DCL on a base view automatically protect every higher view?

**Level:** Core

**Short answer:** No. CDS access control (DCL) applies to the entity the caller reads. Define rules on the exposed entity or explicitly inherit suitable conditions and map their fields. The #CHECK annotation alone does not define a rule.

**Reasoning and example:** Lea may read orders for sales organization A. Test the service she uses with orders A1 and B1. Only A1 should appear. Check that the customer value help also hides customers outside her permitted scope.

Inspect the rules and inherited field mappings on the exposed entity. Repeat the test as a user with different permissions.

**Avoid this mistake:** Test permission to update or approve an order separately in RAP.

**Read and verify this answer:**

- [SAP Learning on DCL inheritance](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks) - Check which CDS entity type is used, what its provider contract allows, and what the target release supports.

<details>
<summary>Visual: CDS security boundaries</summary>

![CDS security boundaries](../visuals/cds-security-boundaries.svg)

Review security where consumers enter the model, rather than assuming that lower layers protect every upper view.

**Explain it:** Which two tests prove that an exposed service rejects unauthorized access?

**Limit:** Authorization behavior depends on the access path and supported DCL inheritance mechanisms.

</details>

## CDS-11 How do CDS keys and database keys relate?

**Level:** Core

**Short answer:** A database primary key enforces uniqueness in a table. A CDS key tells consumers which fields identify a result row. Joins can multiply rows, so check that the declared key is truly unique and stable in the final RAP or OData result.

**Reasoning and example:** A flight runs every day. If only the airline and route are keys, flights on Monday and Tuesday have the same identity. Include the flight date to distinguish them.

Now join each flight to its bookings. A flight can have several bookings, so decide whether the result represents flights or bookings before choosing the final key.

**Avoid this mistake:** Marking an element key does not remove duplicate rows.

**Read and verify this answer:**

- [SAP Learning on CDS concepts](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e) - Check which CDS entity type is used, what its provider contract allows, and what the target release supports.

<details>
<summary>Visual: CDS links and ownership</summary>

![CDS links and ownership](../visuals/cds-relationships.svg)

Items belong to the order BO; a partner reference crosses to an independently managed object.

**Explain it:** What breaks if a declared to-one relationship actually returns two partners?

**Limit:** Composition semantics and generated operations still require the corresponding RAP model.

</details>

## RAP-02 How do you choose managed versus unmanaged RAP?

**Level:** Core

**Short answer:** Choose managed RAP for standard buffering and persistence. Use managed RAP with unmanaged save if only persistence needs custom code. Choose unmanaged RAP when you must also implement the interaction phase, including buffering. All three follow the RAP transaction rules.

**Reasoning and example:** For a new travel request, managed RAP handles table updates. If an existing API must write several related tables, keep managed interaction and use unmanaged save, provided the API can participate in the RAP transaction.

Check the API for internal commits, update tasks and locking. Calling it in a separate transaction means a local rollback cannot undo its independent commit.

**Avoid this mistake:** Even an unmanaged handler cannot issue COMMIT WORK or write active data during the interaction phase.

**Read and verify this answer:**

- [SAP Learning on behavior implementation options](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/exploring-the-behavior-implementation-options) - Check the RAP implementation type and what is allowed at this point in the transaction.

<details>
<summary>Visual: RAP implementation ownership matrix</summary>

![RAP implementation ownership matrix](../visuals/rap-save-ownership-matrix.svg)

Trace the same request through three implementation choices and name the owner of each responsibility.

**Explain it:** Which part stays managed when only the save implementation is replaced?

**Limit:** Conceptual comparison; specific saver variants and failure support depend on release and scenario.

</details>

## RAP-04 Where may COMMIT ENTITIES be called?

**Level:** Core

**Short answer:** An external ABAP consumer that owns the transaction can call COMMIT ENTITIES. In an OData request, RAP controls the save. A handler or saver must never call COMMIT ENTITIES or COMMIT WORK, even indirectly through another method.

**Reasoning and example:** A standalone report creates a request and its items. It checks FAILED and REPORTED from MODIFY ENTITIES. If the change is complete, it calls COMMIT ENTITIES, captures sy-subrc immediately and checks the save responses too.

Inside a RAP action, make only the permitted changes and return the operation response. The framework must still process other rules and save all participating objects together.

**Avoid this mistake:** A successful MODIFY ENTITIES only confirms the interaction step. Save can still fail.

**Read and verify this answer:**

- [SAP Learning on EML and transaction ownership](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-eml-to-access-business-objects) - Check the RAP implementation type and what is allowed at this point in the transaction.
- [SAP RAP BO contract](https://help.sap.com/docs/abap-cloud/abap-rap/rap-business-object-contract) - Check the RAP implementation type and what is allowed at this point in the transaction.

<details>
<summary>Visual: RAP transaction and workflow boundary</summary>

![RAP transaction and workflow boundary](../visuals/rap-transaction.svg)

Separate the local transaction from event delivery and the later workflow callback.

**Explain it:** What is lost if a handler calls a committing legacy API?

**Limit:** Exact RAP save methods and supported event infrastructure depend on scenario and release.

</details>

<details>
<summary>Visual: RAP buffer with a concrete value change</summary>

![RAP buffer with a concrete value change](../visuals/rap-buffer-example.svg)

During modification, the transactional view can show 120 EUR while saved data still shows 100 EUR.

**Explain it:** Why can a direct SQL read be the wrong way to read the BO during modification?

**Limit:** Simplified single-record example, not a promise about a particular SQL isolation level.

</details>

## RAP-07 How do FAILED, REPORTED and MAPPED differ?

**Level:** Core

**Short answer:** FAILED identifies a rejected instance or operation. REPORTED carries messages and can point to the affected field. MAPPED links a create request to the assigned identity, which can still be preliminary with late numbering.

**Reasoning and example:** Two requests are being saved. One has an invalid delivery date. The validation puts its key in FAILED and a message linked to the date field in REPORTED. A single rejected request can block the whole save.

For a successful create, use MAPPED to find the new identity by %cid. Only use the parameters that the operation exposes. A determination has no FAILED parameter.

**Avoid this mistake:** An error message in REPORTED alone does not reject the operation.

**Read and verify this answer:**

- [SAP Learning on EML and transaction ownership](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-eml-to-access-business-objects) - Check the RAP implementation type and what is allowed at this point in the transaction.

<details>
<summary>Visual: EML identity tags</summary>

![EML identity tags](../visuals/eml-identity-tags.svg)

Content IDs connect entries within a request. Transactional and preliminary identities address other lifecycle needs.

**Explain it:** How can a new item refer to a newly created order before the final order number exists?

**Limit:** Generated EML types and available components are authoritative for the specific BO.

</details>

<details>
<summary>Visual: RAP message lifecycle and correction</summary>

![RAP message lifecycle and correction](../visuals/rap-message-lifecycle.svg)

Follow the same child through an error and correction instead of treating a message as timeless text.

**Explain it:** Which identity and state area would you inspect when the old error remains?

**Limit:** Message lifetime and permitted state-message scenarios depend on active/draft and the supported operation contract.

</details>

## RAP-10 What do %cid, %cid_ref, %tky and %pid mean?

**Level:** Core

**Short answer:** %cid labels a create request. %cid_ref points to that creation in the same request. %tky identifies the transactional instance, including draft context when relevant. %pid is a preliminary identifier used in late numbering.

**Reasoning and example:** Create a header with %cid = 'H1'. To create its items by association in the same request, set %cid_ref = 'H1'. The caller does not need to guess a future document number.

Keep the supplied %tky in handler responses. Rebuilding it from the document number alone can lose draft context. In ADJUST_NUMBERS, the saver maps the preliminary identity in %pre to the final %key.

**Avoid this mistake:** The t in %tky means transactional. Use %cid to correlate operations within one request.

**Read and verify this answer:**

- [SAP Learning on EML and transaction ownership](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-eml-to-access-business-objects) - Check the RAP implementation type and what is allowed at this point in the transaction.

<details>
<summary>Visual: EML identity tags</summary>

![EML identity tags](../visuals/eml-identity-tags.svg)

Content IDs connect entries within a request. Transactional and preliminary identities address other lifecycle needs.

**Explain it:** How can a new item refer to a newly created order before the final order number exists?

**Limit:** Generated EML types and available components are authoritative for the specific BO.

</details>

<details>
<summary>Visual: RAP identity and numbering timeline</summary>

![RAP identity and numbering timeline](../visuals/rap-numbering-timeline.svg)

Compare when the identity becomes final and when persistence is confirmed.

**Explain it:** What must an external EML consumer inspect after MODIFY and after COMMIT?

**Limit:** Illustrative numbering paths; exact %pid/%pre mapping and conversion syntax are release/scenario-specific.

</details>

## RAP-11 How do early and late numbering differ in RAP?

**Level:** Advanced

**Short answer:** Early numbering assigns the final entity key during interaction. Late numbering keeps a preliminary identity until ADJUST_NUMBERS during save. A display number assigned later can be a separate field, so it need not dictate when the entity receives its key.

**Reasoning and example:** An order receives an OrderUUID on creation so items can refer to it. A separate OrderNumber becomes visible on approval. If OrderUUID is the entity key, the later display number alone does not require RAP late numbering.

Use a concurrency-safe number range. If numbers must have no gaps, check how the chosen mechanism handles failed saves, cancellations and buffering.

**Avoid this mistake:** Two sessions can both calculate the same MAX + 1. Late numbering alone does not guarantee a gap-free sequence.

**Read and verify this answer:**

- [SAP Learning on numbering and determinations](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/setting-values-using-numbering-and-determinations) - Check the RAP implementation type and what is allowed at this point in the transaction.
- [SAP RAP late-numbering mapping](https://help.sap.com/docs/abap-cloud/abap-rap/adjust-numbers) - Check the RAP implementation type and what is allowed at this point in the transaction.

<details>
<summary>Visual: EML identity tags</summary>

![EML identity tags](../visuals/eml-identity-tags.svg)

Content IDs connect entries within a request. Transactional and preliminary identities address other lifecycle needs.

**Explain it:** How can a new item refer to a newly created order before the final order number exists?

**Limit:** Generated EML types and available components are authoritative for the specific BO.

</details>

<details>
<summary>Visual: RAP identity and numbering timeline</summary>

![RAP identity and numbering timeline](../visuals/rap-numbering-timeline.svg)

Compare when the identity becomes final and when persistence is confirmed.

**Explain it:** What must an external EML consumer inspect after MODIFY and after COMMIT?

**Limit:** Illustrative numbering paths; exact %pid/%pre mapping and conversion syntax are release/scenario-specific.

</details>

## RAP-12 What problem does draft solve?

**Level:** Core

**Short answer:** A draft stores unfinished edits separately from active data across requests. Prepare can run selected rules. Activate transfers the changes to the active transactional buffer. The active database record changes only after a successful save.

**Reasoning and example:** Maya saves a draft for 120 EUR and closes the app. The active order stays at 80 EUR. A 100 EUR limit blocks activation. Maya changes the draft to 90 EUR, activates it and saves. The active order now shows 90 EUR.

A draft-enabled object also supports operations such as Edit, Resume and Discard. Keep draft and active keys distinct in reads, messages and actions.

**Avoid this mistake:** A custom Submit action may start approval. It does not automatically activate a draft.

**Read and verify this answer:**

- [SAP Learning on draft](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/understanding-the-draft-concept) - Check the RAP implementation type and what is allowed at this point in the transaction.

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

## ADV-01 How do pessimistic locks and ETags complement each other?

**Level:** Core

**Short answer:** A pessimistic lock prevents conflicting changes while it is held. An entity ETag detects a stale update when the client sends If-Match. The root total ETag helps detect changes to active data when a draft resumes after its exclusive lock expires.

**Reasoning and example:** Ana and Ben both read order 4704 at version V1. Ana saves a new quantity and the version becomes V2. Ben submits his change with If-Match V1. The service rejects the stale write, so he must reread the order.

Test a stale entity update separately from draft Resume. After the draft lock expires, change an active child and check that the root total ETag reflects that change.

**Avoid this mistake:** An ETag detects a version conflict. It never reserves the record or records a change history.

**Read and verify this answer:**

- [SAP draft concept](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/understanding-the-draft-concept) - Check which RAP behavior is supported by the target release and the client that calls it.

<details>
<summary>Visual: Draft lifecycle</summary>

![Draft lifecycle](../visuals/draft-lifecycle.svg)

Follow edit, activate and discard for an existing active object, then explain how a new-object draft differs.

**Explain it:** What remains after discarding an edit draft? What if activation fails?

**Limit:** Schematic state transitions; draft actions and supported flows depend on the BO and consumer.

</details>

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

## ADV-02 What is the difference between global and instance authorization in RAP, and where do DCL and prechecks fit?

**Level:** Advanced

**Short answer:** Global authorization checks the operation for the user. Instance authorization checks it against the existing record. A precheck can reject incoming values before they enter the buffer. CDS access control (DCL) filters reads.

**Reasoning and example:** A user may edit projects in company code 1000 only. Instance authorization allows an edit to a project in 1000. A precheck must also consider a proposed move to 2000 if that move is forbidden.

For authorization master ( global, instance ), get_global_authorizations receives requested_authorizations. get_instance_authorizations also receives keys and returns decisions by %tky. In AUTHORITY-CHECK, BUKRS DUMMY skips that field. Use the actual company code when the check depends on it.

Test creation and updates with forbidden values through the service. Separately test an authorized user editing a closed project. Feature control can disable that operation for business reasons.

**Avoid this mistake:** A disabled button cannot protect a direct service call from an unauthorized user.

**Read and verify this answer:**

- [SAP: Authorization definition and prechecks](https://help.sap.com/docs/abap-cloud/abap-rap/2a26db5640364b46b843dca786c495d1.html?version=s4_hana) - Global checks are independent of an instance; instance checks use existing instance data; prechecks inspect incoming values.
- [SAP Learning: implementing authority checks](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks) - Use CDS access control for reads and RAP authorization for operations. Instance checks do not replace a check of new input values.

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

## ADV-06 What is augmentation and how does it differ from additional save?

**Level:** Advanced

**Short answer:** Augmentation adds fields or related operations to a projection request before the base object processes it. It must leave the caller's supplied fields intact. Additional save runs during managed persistence and can write extra data in the same transaction.

**Reasoning and example:** A create request from a sales app omits the channel. Augmentation can supply a default channel for that projection. Recording the saved change in an audit table is a separate task for additional save.

With MODIFY AUGMENTING ENTITIES, set %control only for added fields. Never flag the same field of the same instance in both the original and the augmenting request. Keep shared business rules in the underlying object.

**Avoid this mistake:** Augmentation does not automatically persist a virtual UI field.

**Read and verify this answer:**

- [SAP operation augmentation](https://help.sap.com/docs/abap-cloud/abap-rap/operation-augmentation) - Check which RAP behavior is supported by the target release and the client that calls it.
- [SAP RAP implementation rules](https://help.sap.com/docs/abap-cloud/abap-keyword/rap-implementation-rules) - Check the %control restrictions on augmenting an input field.

<details>
<summary>Visual: Augmentation versus additional save</summary>

![Augmentation versus additional save](../visuals/rap-augmentation-additional-save.svg)

Locate the input transformation and persistence supplement on the same conceptual timeline.

**Explain it:** Why would writing an audit row not make augmentation the right save hook?

**Limit:** The arrow is conceptual; availability, supported fields and trigger details depend on the target RAP release.

</details>

## ADV-13 How do static and dynamic feature controls differ?

**Level:** Advanced

**Short answer:** Static field rules such as readonly are fixed in the behavior definition. Dynamic feature control evaluates availability at runtime. Choose global or instance control per operation and check user permissions separately.

**Reasoning and example:** A generated UUID is always read-only. An order description is editable while the order is open. Use instance feature control to make it read-only after approval.

With readonly:update alone, an external EML CREATE can supply CustomerID, but an external UPDATE cannot change it. SAP Fiori also treats this field as noneditable during creation. For required input during creation only, combine mandatory:create with readonly:update.

Test an empty value, a valid create and a later change through both channels. In a draft, check whether the field is locked after the first value. Validate business rules on the server.

**Avoid this mistake:** An accepted EML CREATE says nothing about whether the Fiori screen lets a user enter the same value.

**Read and verify this answer:**

- [SAP feature control](https://help.sap.com/docs/abap-cloud/abap-rap/feature-control) - Check which RAP behavior is supported by the target release and the client that calls it.
- [SAP on static and instance feature control](https://help.sap.com/docs/abap-cloud/abap-rap/instance-feature-control) - Compare external EML requests with Fiori input for readonly:update alone and with mandatory:create.

<details>
<summary>Visual: Identity, authorization and feature control</summary>

![Identity, authorization and feature control](../visuals/security-three-gates.svg)

Treat identity, business permission and contextual availability as separate checks.

**Explain it:** If Submit is disabled in Fiori, what happens when someone calls the service directly?

**Limit:** Static operation characteristics differ from dynamic instance/global feature checks.

</details>

## ODATA-01 OData V2 vs V4: what really changes, and what are the benefits of each?

**Level:** Core

**Short answer:** Choose V2 for compatibility with existing clients. V4 adds Edm.Date, separate actions and functions, and richer queries inside $expand. For a new RAP app, check that the binding and SAPUI5 model support the required features.

**Reasoning and example:** An order list shows 20 of 500 orders. With V2, $inlinecount=allpages puts the total in d.__count and rows in d.results. With V4, $count=true gives @odata.count and value.

V2 commonly represents a delivery day as Edm.DateTime with a date annotation. V4 can use Edm.Date directly. In V4, $expand=Items($select=Quantity) requests the Quantity field for related items if supported. The service can include additional key or control information.

During migration, compare metadata, date handling, operation calls, errors, paging and concurrency. Keep the V2 endpoint available while existing consumers move.

**Avoid this mistake:** Both versions support JSON and $batch. Changing the URL alone leaves the client using the old model API and response format.

**Read and verify this answer:**

- [OData V2: JSON format](https://www.odata.org/documentation/odata-version-2-0/json-format/) - Check the format and capabilities against the service version. For SAP, also verify the release, binding and UI5 support.
- [OASIS: OData V4 JSON format](https://docs.oasis-open.org/odata/odata-json-format/v4.0/errata03/os/odata-json-format-v4.0-errata03-os-complete.html) - Check the format and capabilities against the service version. For SAP, also verify the release, binding and UI5 support.
- [OASIS: OData V4 protocol](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html) - Check the format and capabilities against the service version. For SAP, also verify the release, binding and UI5 support.
- [SAP: RAP service binding](https://help.sap.com/docs/abap-cloud/abap-rap/service-binding) - Check the format and capabilities against the service version. For SAP, also verify the release, binding and UI5 support.
- [SAPUI5: changes compared to the V2 model](https://ui5.sap.com/#/topic/abd4d7c7548d4c29ab8364d3904a6d74) - Check the format and capabilities against the service version. For SAP, also verify the release, binding and UI5 support.

## ODATA-04 How do paging and total count work in V2 and V4?

**Level:** Advanced

**Short answer:** The total counts all matching rows before paging. V2 uses $inlinecount=allpages and V4 uses $count=true to include it with the page. Follow the server’s next link when supplied.

**Reasoning and example:** Of 500 matching orders, only 20 fit on screen. Return 20 rows and a total of 500. A client that needs just the number can request /$count where supported.

For offset paging, add a unique key to $orderby to resolve ties. Concurrent inserts and deletes can still shift rows between pages.

**Avoid this mistake:** Counting the current page can hide all later pages. Use the actual provider’s count API.

**Read and verify this answer:**

- [OData V2 query conventions](https://www.odata.org/documentation/odata-version-2-0/uri-conventions/) - Check how $inlinecount and $skip interact with filtering in V2.
- [OASIS OData V4 protocol](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html) - Check the protocol version and what the SAP service actually supports. A feature in the standard is not automatically available in every service.

<details>
<summary>Visual: Filtering, paging and total count</summary>

![Filtering, paging and total count](../visuals/query-page-count.svg)

Count and paging answer different questions. Stable ordering matters when the client requests successive pages.

**Explain it:** For this example, what count belongs beside a page of five records?

**Limit:** Provider-side execution order may be optimized while preserving request semantics.

</details>

## ODATA-07 Is a batch request one database transaction?

**Level:** Advanced

**Short answer:** No. $batch combines requests for transport. A changeset groups writes that must succeed or fail together. OData 4.01 JSON batches can use atomicity groups. Check each result inside the response.

**Reasoning and example:** An order and its items must be created together, so put their writes in one supported changeset. A separate address update can fail independently.

Read the nested status codes and error messages. If a group fails, check whether later requests ran before considering a retry.

**Avoid this mistake:** A successful outer HTTP response only confirms processing of the envelope. Providers differ in the batch formats they accept.

**Read and verify this answer:**

- [OASIS OData V4 protocol](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html) - Check the protocol version and what the SAP service actually supports. A feature in the standard is not automatically available in every service.
- [OASIS OData 4.01 JSON Format: Batch Requests](https://docs.oasis-open.org/odata/odata-json-format/v4.01/odata-json-format-v4.01.html) - Explains atomicityGroup in JSON batch. Check that the SAP service supports this protocol version and format.

<details>
<summary>Visual: OData batch envelope and atomic groups</summary>

![OData batch envelope and atomic groups](../visuals/odata-batch-envelope.svg)

The outer envelope reduces HTTP packaging overhead; it does not establish one universal database transaction.

**Explain it:** If a later independent group fails, must an earlier successful group be rolled back?

**Limit:** Conceptual grouping, not an exact multipart or JSON batch payload.

</details>

## CORE-02 What do Clean Core levels A, B, C and D mean?

**Level:** Core

**Short answer:** A uses released interfaces and extension points under their contracts. B uses SAP-designated classic APIs and supported classic techniques. C depends on internal SAP objects without a stability commitment. D uses objects or techniques SAP explicitly advises against.

**Reasoning and example:** An order read through a released CDS entity can qualify for A. A designated classic API may be B. A read of an unclassified internal SAP table can be C. An unsupported direct update to that table can be D.

SAP treats A and B as Clean Core, C as conditional and D as outside Clean Core. Check the target product, development model and operation. Prefer A, assess B, control C exceptions and prioritize replacing D.

**Avoid this mistake:** An API without an ABAP Cloud release may still qualify for B or C. Verify the classification and the intended use.

**Read and verify this answer:**

- [SAP Clean Core ATC levels and setup](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/creating-tier-2-cloud-apis_a75bf2cd-815c-42bb-8d3b-2bba4931ecad) - Look up the actual dependency classification and check what the target edition permits.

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

- [SAP Clean Core ATC levels and setup](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/creating-tier-2-cloud-apis_a75bf2cd-815c-42bb-8d3b-2bba4931ecad) - Look up the actual dependency classification and check what the target edition permits.
- [SAP: Clean Core classification catalog and ATC checks](https://github.com/SAP/abap-atc-cr-cv-s4hc/blob/main/README.md) - The README links objectClassifications_SAP.json to the checks introduced by SAP Note 3565942.
- [SAP TechEd exercise on Clean Core findings](https://github.com/SAP-samples/teched2025-DT260/blob/main/exercises/ex3/README.md) - Compare ATC findings for released, classic, internal and discouraged dependencies.

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

## CORE-08 Does wrapping an unreleased SAP API make it Level A?

**Level:** Advanced

**Short answer:** No. A released custom wrapper can isolate an unreleased dependency where the platform allows it. The underlying SAP object retains its own classification and upgrade risk. Assess the whole call chain, including the wrapper implementation.

**Reasoning and example:** A cloud-language class calls a custom C1 interface. Behind it a Standard ABAP adapter calls an internal SAP function rated C. The caller has a controlled interface, but the solution still contains a C dependency.

Track the owner, affected process and replacement condition. A suitable released alternative can let the team retire the adapter later.

**Avoid this mistake:** Releasing your own interface does not change the release state of an SAP object it calls.

**Read and verify this answer:**

- [SAP Clean Core ATC levels and setup](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/creating-tier-2-cloud-apis_a75bf2cd-815c-42bb-8d3b-2bba4931ecad) - Look up the actual dependency classification and check what the target edition permits.

<details>
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

</details>

## CORE-10 How do you choose between key-user, on-stack developer and side-by-side extensibility?

**Level:** Core

**Short answer:** Choose key-user tools for supported adaptations to fields or processes. Choose on-stack development when logic must run inside the local transaction. Use side-by-side for an independent app or cross-system process with its own release cycle. Check available extension points first.

**Reasoning and example:** Add an extra field with key-user tools if the business context allows it. A local BAdI can reject an invalid order before save. A supplier portal spanning several systems can run separately on BTP.

Confirm the timing, data access, user roles and failure behavior. A remote portal needs a recovery plan because it cannot automatically share the document's database transaction.

**Avoid this mistake:** The deployment choice alone cannot determine a Clean Core level.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Look up the actual dependency classification and check what the target edition permits.

<details>
<summary>Visual: Extension placement decision</summary>

![Extension placement decision](../visuals/extensibility-decision.svg)

Start from the business need and transaction boundary before choosing an extension location.

**Explain it:** When would local transactional consistency favor an on-stack extension?

**Limit:** Placement does not establish Clean Core level or availability in a specific edition.

</details>

## CORE-15 What if no released API covers the business requirement?

**Level:** Core

**Short answer:** Confirm the missing operation on the target release. Check configuration, extension points and alternative processes. Where classic development is allowed, assess designated classic APIs before considering an internal dependency. Request a released API and document any permitted temporary exception.

**Reasoning and example:** A read API shows a purchase document but cannot approve it. Before adding custom code, check whether a supported workflow can perform approval and whether the business accepts the timing.

For an allowed temporary dependency, record the alternatives, owner, tests and replacement trigger. Revisit the decision when SAP provides a successor.

**Avoid this mistake:** An approved exception cannot enable a forbidden classic technique in Public Edition.

**Read and verify this answer:**

- [SAP Clean Core best practices](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Look up the actual dependency classification and check what the target edition permits.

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

## BTP-04 How do a service instance, a binding and a service key differ?

**Level:** Core

**Short answer:** A service instance is a provisioned resource. A binding supplies a connected app with access details. A service key provides credentials for a supported client that needs separate configuration.

**Reasoning and example:** Bind a Cloud Foundry application to its database instance. Use the supplied connection settings in the app. A separate administration tool may need a narrowly scoped service key if the service supports one.

Store credentials in an approved secret store. Plan rotation and revocation. Check whether a restart or restage is required for the running app to pick up a change.

**Avoid this mistake:** A binding need not create a separate service key. Keep local credential files such as default-env.json out of Git.

**Read and verify this answer:**

- [SAP BTP service keys](https://help.sap.com/docs/r/09cc82baadc542a688176dce601398de/Cloud/en-US/6fcac08409db4b0f9ad55a6acd4d31c5.html) - Check whether the service plan supports keys or requires another access mechanism.
- [Cloud Foundry service bindings](https://docs.cloudfoundry.org/devguide/services/application-binding.html) - Check where the app runs, which user it calls as and how it connects.

<details>
<summary>Visual: BTP account and runtime map</summary>

![BTP account and runtime map](../visuals/btp-account-runtime.svg)

Read the nesting as an organizational example, then distinguish the application, service instance and credentials.

**Explain it:** How is a service instance different from a binding or service key?

**Limit:** Schematic Cloud Foundry route; other BTP environments have different runtime structures.

</details>

## BTP-07 How do remote transactions differ from local RAP transactions?

**Level:** Advanced

**Short answer:** A remote service normally commits independently. Rolling back a local RAP transaction can leave the remote change in place. Treat timeouts as unknown outcomes and design a way to reconcile, retry or compensate.

**Reasoning and example:** A payment service accepts a transfer, but the reply is lost. Look up the transfer using its original business reference. If the API supports idempotency, reuse the same request key for a retry.

For work that can wait, record the intent with the local change and dispatch it after a successful commit using a supported mechanism. Define how to reconcile remote success with a local failure.

**Avoid this mistake:** An HTTP call inside a RAP action does not give the two systems a shared rollback.

**Read and verify this answer:**

- [SAP BTP documentation](https://help.sap.com/docs/btp) - This is a documentation starting point, not proof of every statement. Find the named feature for your target release. The example decision and test plan are original study guidance.
- [SAP LUWs in ABAP](https://help.sap.com/docs/abap-cloud/abap-concepts/luws-in-abap) - Identify transaction boundaries and implicit commit restrictions before integrating a remote call.

<details>
<summary>Visual: OData batch envelope and atomic groups</summary>

![OData batch envelope and atomic groups](../visuals/odata-batch-envelope.svg)

The outer envelope reduces HTTP packaging overhead; it does not establish one universal database transaction.

**Explain it:** If a later independent group fails, must an earlier successful group be rolled back?

**Limit:** Conceptual grouping, not an exact multipart or JSON batch payload.

</details>

<details>
<summary>Visual: Local and remote transaction boundaries</summary>

![Local and remote transaction boundaries](../visuals/remote-transaction-boundary.svg)

The remote commit belongs to another system, so local failure needs an explicit recovery strategy.

**Explain it:** What should happen if the remote side succeeds but the response is lost?

**Limit:** This explains distributed consistency, not a particular messaging product guarantee.

</details>

## RICEFW-11 How should a RAP submit action start an approval process reliably?

**Level:** Advanced

**Short answer:** Submit validates the request and changes its state in the RAP transaction. I use a supported event or integration mechanism so external approval starts only for a successful save. A stable submission ID lets the receiver recognize retries.

**Reasoning and example:** A request moves from Created to Submitted. If saving fails, no external process should remain. If the same event arrives twice, the receiver finds the existing process by submission ID and avoids creating a second approval.

In managed RAP, a supported design can raise a business event in save_modified during additional save. Raising the event and delivering it externally are separate steps. I check the release and event setup. I also link the workflow to the request version and verify callback permissions. Draft activation and submission remain separate unless the application coordinates them.

**Avoid this mistake:** A premature call to the workflow service can leave an approval running even after the document save fails.

**Read and verify this answer:**

- [SAP: RAISE ENTITY EVENT](https://help.sap.com/docs/abap-cloud/abap-keywords/raise-entity-event) - Check the RAP save phase in which the provider raises an event. Delivery to a subscriber is a separate step.
- [SAP flexible workflow scenario and configuration concepts](https://help.sap.com/docs/SAP_S4HANA_CLOUD/0e602d466b99490187fcbb30d1dc897c/10e7e36908184328aab7d5007d9ecb13.html) - Describes classic systems. Check which alternatives your target product supports.

<details>
<summary>Visual: RAP transaction and workflow boundary</summary>

![RAP transaction and workflow boundary](../visuals/rap-transaction.svg)

Separate the local transaction from event delivery and the later workflow callback.

**Explain it:** What is lost if a handler calls a committing legacy API?

**Limit:** Exact RAP save methods and supported event infrastructure depend on scenario and release.

</details>

<details>
<summary>Visual: Draft lifecycle</summary>

![Draft lifecycle](../visuals/draft-lifecycle.svg)

Follow edit, activate and discard for an existing active object, then explain how a new-object draft differs.

**Explain it:** What remains after discarding an edit draft? What if activation fails?

**Limit:** Schematic state transitions; draft actions and supported flows depend on the BO and consumer.

</details>

<details>
<summary>Visual: Duplicate events and stale approvals</summary>

![Duplicate events and stale approvals](../visuals/event-idempotency.svg)

The event identity and current business state decide whether to apply, ignore or reject the request.

**Explain it:** Two consumers process the same event simultaneously: what prevents a double effect?

**Limit:** Exact transactional deduplication mechanisms depend on the chosen infrastructure.

</details>

## RICEFW-15 Which S/4HANA changes can affect existing ABAP developments?

**Level:** Advanced

**Short answer:** I check the simplification items and custom-code findings for the target release. Changes can affect inventory (MATDOC), finance (ACDOCA), Business Partner, output and transactions. I trace each affected read or write and verify its business meaning and supported replacement.

**Reasoning and example:** An inventory report reads old stock tables. I list its reads, writes and called transactions, then check recommended access for the target release. I compare totals, filters and runtime on representative materials and plants.

I also check Business Partner integration prerequisites and compatibility mechanisms. Some customer and supplier data structures may still exist even though the supported business process has changed.

**Avoid this mistake:** Replacing a legacy table name with MATDOC or ACDOCA mechanically is not a migration strategy.

**Read and verify this answer:**

- [SAP S/4HANA 2025 upgrade guide](https://help.sap.com/doc/760ce610a2af4174a329d2d8315378e2) - Describes classic systems. Check which alternatives your target product supports.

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

## HTTP-01 What is the difference between HTTP, REST, OData and a payload format?

**Level:** Core

**Short answer:** HTTP is the request and response protocol. REST is an architectural style. OData defines a data service protocol with metadata and query conventions. JSON and XML encode the content exchanged.

**Reasoning and example:** A client sends GET /Orders(4711)?$select=Amount. GET is the HTTP method. The key syntax and $select come from OData. The returned amount can be encoded in JSON.

REST includes a uniform interface, stateless requests and cache constraints. Stateless requests carry the context needed to process them. The service can still store orders in a database.

**Avoid this mistake:** Seeing JSON over HTTP tells you the format and protocol. It does not establish that the API follows REST constraints.

**Read and verify this answer:**

- [HTTP semantics: IETF RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) - Check the protocol or format rules here, separately from how the ABAP code implements them.
- [REST constraints: Fielding dissertation](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm) - Check the protocol or format rules here, separately from how the ABAP code implements them.

<details>
<summary>Visual: HTTP request and response anatomy</summary>

![HTTP request and response anatomy](../visuals/http-message-anatomy.svg)

Read the method, target, status and headers before interpreting the body. The sample domain is deliberately non-production.

**Explain it:** Which header describes the returned body, and which requests a response format?

**Limit:** A teaching example, not a runnable endpoint. HTTP/2 and HTTP/3 use different wire framing.

</details>

## HTTP-04 What do safe and idempotent mean, and how do they affect retries?

**Level:** Advanced

**Short answer:** A safe method requests no state change. An idempotent request has the same intended effect when repeated. GET is both. PUT and DELETE are idempotent. Retry POST or PATCH only if you know the repeat is safe.

**Reasoning and example:** CreateOrder times out after the server saves an order. Check the result using its business reference or reuse an idempotency key under the API’s documented rules.

DELETE can return success first and 404 later while leaving the target absent in both cases. Limit retries to transient errors, increase the delay with jitter, and respect Retry-After when present.

**Avoid this mistake:** A timeout stops the client waiting. The receiver may still finish its work.

**Read and verify this answer:**

- [HTTP semantics: IETF RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) - Check the protocol or format rules here, separately from how the ABAP code implements them.
- [PATCH method: IETF RFC 5789](https://www.rfc-editor.org/rfc/rfc5789.html) - Check the protocol or format rules here, separately from how the ABAP code implements them.
- [AWS Builders Library: timeouts, retries and jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) - Use bounded retries and explicit timeouts; jitter does not make an unsafe operation idempotent.

## HTTP-07 What must you preserve when mapping JSON to ABAP?

**Level:** Core

**Short answer:** Preserve exact field names, types, decimal precision and array order. Track whether an update property was present. A missing property, null and an empty string can mean different things even when all map to an initial ABAP value.

**Reasoning and example:** Keep customer ID "0004711" as text so the zeros survive. For a price, preserve the agreed decimal scale and currency. For a patch, record supplied properties before applying values.

Define date and time formats explicitly. JSON has no date primitive. Avoid relying on object member order, duplicate names or nonstandard numeric values such as NaN.

**Avoid this mistake:** Blindly copying an initial structure into a saved record can clear fields the caller never supplied.

**Read and verify this answer:**

- [JSON format: IETF RFC 8259](https://www.rfc-editor.org/rfc/rfc8259) - Check the protocol or format rules here, separately from how the ABAP code implements them.
- [SAP JSON transformations](https://help.sap.com/docs/abap-cloud/abap-keyword/json-transformations-abencall_trafo_json_abexa) - Check the protocol or format rules here, separately from how the ABAP code implements them.

<details>
<summary>Visual: JSON and XML: values and mapping</summary>

![JSON and XML: values and mapping](../visuals/json-xml-values.svg)

These are two explicitly designed representations of the same sample values, not a universal automatic JSON/XML conversion.

**Explain it:** What could go wrong if an ABAP mapper converts the identifier to an integer?

**Limit:** XML namespace/schema rules and JSON API types must be defined by the actual interface contract.

</details>

<details>
<summary>Visual: EML update intent: absent versus clear</summary>

![EML update intent: absent versus clear](../visuals/senior-control-presence.svg)

The first two requests pass the same blank value. With Comment off, another writable non-key field must be marked or the caller must skip the update. With Comment on, blank requests a clear.

**Explain it:** How would you preserve Amount while clearing Comment, and how could an adapter lose that distinction?

**Limit:** This is a worked mapping example. Actual generated EML types, UPDATE FIELDS syntax, protocol nullability, and business validation remain authoritative.

</details>

## HTTP-08 What XML concepts matter in an integration interview?

**Level:** Core

**Short answer:** XML uses nested elements and attributes. A well-formed document follows XML syntax. A schema constrains structure and types. Resolve each qualified name using its namespace URI and local name.

**Reasoning and example:** One supplier sends a:Order and another sends b:Order. If both prefixes resolve to the same namespace URI, the expanded element name is the same.

Distinguish a missing element, an empty element and an allowed xsi:nil value. Use a configured XML parser with appropriate limits and encoding. Validate business rules separately.

**Avoid this mistake:** Splitting text by a literal prefix breaks when the prefix changes. Valid syntax alone says nothing about whether a customer exists.

**Read and verify this answer:**

- [XML specification: W3C](https://www.w3.org/TR/xml/) - Check the protocol or format rules here, separately from how the ABAP code implements them.
- [SAP sXML parsing](https://help.sap.com/docs/abap-cloud/abap-keyword/sxml-parsing) - Check the protocol or format rules here, separately from how the ABAP code implements them.
- [W3C Namespaces in XML](https://www.w3.org/TR/xml-names/) - Sections 2.1 and 6.2 explain namespace URIs, full element names and how default namespaces apply differently to elements and attributes.

<details>
<summary>Visual: JSON and XML: values and mapping</summary>

![JSON and XML: values and mapping](../visuals/json-xml-values.svg)

These are two explicitly designed representations of the same sample values, not a universal automatic JSON/XML conversion.

**Explain it:** What could go wrong if an ABAP mapper converts the identifier to an integer?

**Limit:** XML namespace/schema rules and JSON API types must be defined by the actual interface contract.

</details>

## RFC-02 How do synchronous, asynchronous, transactional, queued, and background RFC differ?

**Level:** Core

**Short answer:** sRFC waits for a reply. aRFC starts work and can return results later. tRFC registers a durable unit for execution after commit. qRFC adds queue ordering. bgRFC supports transactional and queued units in the newer framework.

**Reasoning and example:** Use sRFC for an immediate lookup, aRFC for independent calculations and a queued unit when changes to one order must arrive in sequence.

In classic tRFC, COMMIT WORK releases registrations for processing. ROLLBACK WORK discards pending registrations in that SAP LUW. A transport guarantee for one unit still allows a caller to submit the same business request twice under different IDs.

**Avoid this mistake:** STARTING NEW TASK provides no durable retry queue. Ordering in one queue does not impose a global order across other queues.

**Read and verify this answer:**

- [SAP RFC variants and their quality-of-service scope](https://help.sap.com/saphelp_em900/helpdata/en/48/99b53cee2b73e7e10000000a42189b/content.htm) - These are classic ABAP runtime rules unless the source specifically describes a cloud application job.
- [SAP: CALL FUNCTION IN BACKGROUND TASK](https://help.sap.com/saphelp_snc700_ehp01/helpdata/en/8f/53b67ad30be445b0ccc968d69bc6ff/content.htm) - Explains classic tRFC registration and what COMMIT WORK and ROLLBACK WORK do. Registering a call does not prove it ran remotely.
- [SAP: CALL FUNCTION IN BACKGROUND UNIT](https://help.sap.com/doc/abapdocu_752_index_htm/7.52/en-US/abapcall_function_background_unit.htm) - Explains classic bgRFC units and its role as the successor technology. Check target availability; these rules do not permit commits inside RAP handlers.

<details>
<summary>Visual: RFC modes and guarantee boundaries</summary>

![RFC modes and guarantee boundaries](../visuals/rfc-mode-comparison.svg)

Compare the caller behavior and delivery unit, then name the monitoring and retry owner.

**Explain it:** Why does an asynchronous call not automatically become a durable queued transaction?

**Limit:** Classic terminology; API release, runtime availability and transaction rules must be checked for the target.

</details>

## RFC-04 When should BAPI_TRANSACTION_COMMIT or BAPI_TRANSACTION_ROLLBACK be called, and what does WAIT mean?

**Level:** Advanced

**Short answer:** The caller owning the BAPI transaction checks business results, then calls BAPI_TRANSACTION_COMMIT on success or BAPI_TRANSACTION_ROLLBACK on failure in the same context. WAIT requests synchronous completion of high-priority updates. Check documented BAPI exceptions.

**Reasoning and example:** Two compatible BAPIs form one unit of work. Check exceptions and RETURN messages for both before committing. For remote calls, keep the same transaction context until commit or rollback.

With WAIT set, the caller waits for V1 updates. Later V2 updates, workflow or downstream processing can still be pending. A BAPI that commits internally requires a different design.

**Avoid this mistake:** A local COMMIT WORK cannot commit an unrelated remote session. In a RAP behavior handler, leave transaction control to RAP.

**Read and verify this answer:**

- [SAP BAPI transaction model and documented exceptions](https://help.sap.com/SAPHELP_SCM700_EHP02/helpdata/EN/4d/5b102ba1483d8fe10000000a42189e/content.htm) - These are classic ABAP runtime rules unless the source specifically describes a cloud application job.

<details>
<summary>Visual: RFC modes and guarantee boundaries</summary>

![RFC modes and guarantee boundaries](../visuals/rfc-mode-comparison.svg)

Compare the caller behavior and delivery unit, then name the monitoring and retry owner.

**Explain it:** Why does an asynchronous call not automatically become a durable queued transaction?

**Limit:** Classic terminology; API release, runtime availability and transaction rules must be checked for the target.

</details>

## RFC-07 How do you prevent parallel RFC processing from exhausting resources?

**Level:** Advanced

**Short answer:** Limit concurrent aRFC tasks, batch independent records and use an approved server group with DESTINATION IN GROUP. Handle RESOURCE_FAILURE by delaying dispatch or reducing concurrency. Measure throughput, database load and lock waits.

**Reasoning and example:** For 100,000 rows, compare several package sizes with a fixed limit on active tasks. Increase parallelism only while useful throughput improves and the system has spare capacity.

A background job can launch aRFC workers in dialog work processes. A resource check is a snapshot, so handle dispatch failures even after a successful check.

**Avoid this mistake:** One task per row can spend more time on scheduling and communication than on useful work.

**Read and verify this answer:**

- [SAP parallel processing, callbacks, and resource groups](https://help.sap.com/docs/ABAP_PLATFORM_NEW/7bfe8cdcfbb040dcb6702dada8c3e2f0/4d909309eba36e73e10000000a15822b.html) - These are classic ABAP runtime rules unless the source specifically describes a cloud application job.

<details>
<summary>Visual: Parallel processing inside a job</summary>

![Parallel processing inside a job](../visuals/parallel-job-workers.svg)

A coordinator schedules bounded independent work and collects explicit outcomes; a scheduler does not create parallelism automatically.

**Explain it:** If worker B fails after A commits, what is safe to retry?

**Limit:** Conceptual fan-out/fan-in. Worker session and transaction boundaries require explicit design.

</details>

## RFC-10 How do you schedule and troubleshoot a classic background job?

**Level:** Core

**Short answer:** In classic ABAP, define steps, variants, execution user and start conditions in SM36. Check status, job log, steps and spool in SM37. Before restarting, reconcile the records the job already saved.

**Reasoning and example:** A nightly posting job stops halfway through. Compare the job log with the posted documents. Locate the failed step, check its application log and any short dump, then restart only missing work.

If the job never started, inspect its release, start condition, scheduling user and available background capacity. For a finished job, reconcile rejected records separately.

**Avoid this mistake:** Finished in SM37 does not guarantee every record posted. Cancellation leaves previous commits intact.

**Read and verify this answer:**

- [SAP classic background scheduling and monitoring](https://help.sap.com/saphelp_em700_ehp01/helpdata/en/48/baab96ca960611e10000000a42189b/content.htm) - These are classic ABAP runtime rules unless the source specifically describes a cloud application job.

<details>
<summary>Visual: Parallel processing inside a job</summary>

![Parallel processing inside a job](../visuals/parallel-job-workers.svg)

A coordinator schedules bounded independent work and collects explicit outcomes; a scheduler does not create parallelism automatically.

**Explain it:** If worker B fails after A commits, what is safe to retry?

**Limit:** Conceptual fan-out/fan-in. Worker session and transaction boundaries require explicit design.

</details>

## INTF-01 What does an IDoc contain, and how do message type, basic type, and extension differ?

**Level:** Core

**Short answer:** An IDoc has a control record, data records containing segments, and a status history. The message type describes the business purpose. The basic type defines the standard structure. An extension adds supported custom segments.

**Reasoning and example:** For an order message, ORDERS describes the business message and ORDERS05 is one possible basic type. A customer reference may require a segment in an agreed extension.

Check that the sender populates the new segment, middleware preserves it and the receiver maps it. Use the control record to verify the partners and structure version.

**Avoid this mistake:** The technical IDoc number identifies a message in a system. Retain the business reference to locate the resulting order.

**Read and verify this answer:**

- [SAP IDoc control record, message type, basic type, and extension](https://help.sap.com/saphelp_snc700_ehp01/helpdata/en/78/2177f051ce11d189570000e829fbbd/content.htm) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-07 What is SAP Application Interface Framework, and what is it not?

**Level:** Core

**Short answer:** SAP Application Interface Framework (AIF) lets teams process, monitor and recover configured interface messages using business keys. It can provide mappings, checks and actions. Message delivery still relies on the underlying integration technology.

**Reasoning and example:** An operator finds a failed message by order number, sees a missing code mapping, corrects the cause and restarts the permitted step.

Check the product version, installed content and usage rights. Limited runtime rights for delivered interfaces may differ from the rights required for custom interfaces.

**Avoid this mistake:** Seeing an AIF monitor does not mean every interface is covered or that custom development is licensed.

**Read and verify this answer:**

- [SAP Application Interface Framework](https://help.sap.com/docs/ABAP_PLATFORM_NEW/b5670aaaa2364a29935f40b16499972d/1eb1380f367449b1a8bb08cec1dd7bc9.html?version=202310.002) - Confirm interface engines, mappings and processing features for your release.
- [SAP AIF monitoring and error handling](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/19d48293097f4a2589433856b034dfa5/0e8f002ea0894c51bd957168699669c5.html) - Check the interface configuration and the actual business result, not just its technical message status.
- [SAP AIF licensing and limited runtime usage distinction](https://help.sap.com/docs/SAP_APPLICATION_INTERFACE_FRAMEWORK/2af43ee5f65347c0bedf7901497ad5d1/0742ccdcf7ca41919972b5349ce018fa.html) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-11 When would you use OData, IDoc, or AIF?

**Level:** Core

**Short answer:** OData supports HTTP queries and operations. IDoc carries structured business messages between applications. AIF adds monitoring, processing and recovery to supported interfaces. Choose the business API and delivery model first, then the operational tools.

**Reasoning and example:** A Fiori app reads the current order status through OData. A partner sends orders through an existing IDoc interface. AIF can help operators find and recover failed messages for that configured interface.

Check supported operations, expected response time, ordering, retries and available monitoring. OData also works between systems. IDoc dispatch can be immediate or deferred.

**Avoid this mistake:** AIF can work alongside IDoc. Treating them as mutually exclusive transport protocols hides their different roles.

**Read and verify this answer:**

- [SAP AIF monitoring and error handling](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/19d48293097f4a2589433856b034dfa5/0e8f002ea0894c51bd957168699669c5.html) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## BASE-01 What changes when a method receives a CHANGING parameter by value instead of by reference?

**Level:** Senior

**Short answer:** A CHANGING parameter passed by reference updates the caller's data immediately. With CHANGING VALUE, the method works on a local copy. ABAP copies it back on normal return. If an exception leaves the method, the caller keeps the original value.

**Reasoning and example:** A method changes an integer from 10 to 20, then raises an exception caught by the caller. By reference, the caller sees 20. By value, the caller still sees 10. On normal return both forms deliver 20.

I test both exit paths before changing a signature. A copied reference still points to the same object, so a change to that object's state can remain visible even after an exception.

**Avoid this mistake:** Pass-by-value is not a transaction rollback and does not clone objects behind reference parameters.

**Interviewer follow-ups:**

- How would this change with an object reference parameter?
- Can an IMPORTING reference variable still expose a mutable object?

**Strong answer criteria:**

- Separates input/output direction from value/reference passing
- Explains when a local value is copied back
- Identifies effects on the database and shared objects

**Verification evidence:** A small method-call test showing caller values after normal return and exception.

**Read and verify this answer:**

- [SAP: Pass by value](https://help.sap.com/docs/abap-cloud/abap-keyword/pass-by-value) - Formal parameters are local copies; parameter direction controls transfer.

<details>
<summary>Visual: Parameter values after exceptional exit</summary>

![Parameter values after exceptional exit](../visuals/deep-parameter-paths.svg)

Compare the same assignment under two transfer modes. The final caller value is visible evidence of the difference.

**Explain it:** Which result changes if the method returns normally? What changes if the parameter holds an object reference?

**Limit:** This assumes a plain integer, value-result passing, and no additional side effects.

</details>

## BASE-04 A dynamic ASSIGN fails, but IS ASSIGNED is still true. How can the program update the wrong field?

**Level:** Advanced

**Short answer:** A failed dynamic ASSIGN can leave the field symbol pointing to its previous target. IS ASSIGNED reports that old binding too. I check sy-subrc immediately and use ELSE UNASSIGN where supported, or unassign the symbol before the lookup.

**Reasoning and example:** A mapper assigns PRICE, then looks for PRCIE by mistake. If the second lookup fails and the code checks only IS ASSIGNED, the next write may change PRICE again.

My regression test performs a successful lookup followed by a failed one. I check that the original field retains its value and that the unknown name is rejected or skipped according to the agreed rule.

**Avoid this mistake:** A test that starts with an unassigned symbol can miss the stale binding.

**Read and verify this answer:**

- [SAP: ASSIGN, ELSE UNASSIGN](https://help.sap.com/docs/abap-cloud/abap-keyword/assign-else-unassign) - Failed assignments may preserve an earlier alias unless explicitly unassigned.

<details>
<summary>Visual: Stale aliases and overwritten return codes</summary>

![Stale aliases and overwritten return codes](../visuals/deep-stale-results.svg)

The first sequence can write to the previous target. The second takes a success branch for a different operation than the programmer intended.

**Explain it:** Which test requires a successful operation before the failure to expose the defect?

**Limit:** Only statements documented to set sy-subrc replace it. Assignment failure behavior depends on the exact form and additions.

</details>

## BASE-06 An import must reject precision loss rather than silently round or truncate. Where does EXACT help?

**Level:** Advanced

**Short answer:** I use EXACT when the input must fit the target type without information loss. It raises an exception if the required assignment or calculation cannot be exact. CONV applies normal conversion rules, which may allow rounding or truncation.

**Reasoning and example:** A five-character ID must fit a four-character field. A normal conversion could drop the last significant character. EXACT lets the import reject the row. Likewise, one third cannot fit exactly in a packed decimal field with two decimal places.

I report the affected field and row when conversion fails. If rounding is part of the business rule, I apply it explicitly. I still check restrictions such as a positive amount and a valid currency.

**Avoid this mistake:** A negative quantity can fit the target type exactly. Its business meaning still needs validation.

**Read and verify this answer:**

- [SAP: EXACT examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/05_Constructor_Expressions.md#exact) - Official executable illustrations of lossless assignments and calculations.

<details>
<summary>Visual: Conversion, rounding, and reduction counterexamples</summary>

![Conversion, rounding, and reduction counterexamples](../visuals/deep-numeric-boundaries.svg)

A lost character, a one-cent difference, and a false maximum reveal three unrelated errors that concise syntax can hide.

**Explain it:** Which expected results change with a different rounding mode, and which are independent of rounding?

**Limit:** Half-up and two decimals are explicit exercise assumptions, not a universal currency rule. MAX notation is explanatory.

</details>

## BASE-12 A report accepts a filter value and a sort-column name. Is escaping quotes sufficient for safe SQL?

**Level:** Senior

**Short answer:** No. I pass filter values as host variables in static ABAP SQL. For a dynamic sort column or direction, I map approved choices to known SQL elements and reject unknown options. Mandatory access checks apply independently of user filters.

**Reasoning and example:** A customer's name may contain an apostrophe. I pass it as data. For sorting, the choice “newest” maps to a known timestamp field in descending order. The client never supplies the ORDER BY clause itself.

I test unknown fields, invalid directions, ordinary names and restricted records. Adding or removing a search filter must leave the required authorization conditions in place.

**Avoid this mistake:** Quoting a text value does not validate a column name or grant access to data. Check those separately.

**Interviewer follow-ups:**

- How would you test an input that is valid syntax but unauthorized?
- Which parts of the SQL shape can remain completely static?

**Strong answer criteria:**

- Separates data values from SQL names and syntax
- Maps choices to explicitly allowed SQL elements
- Keeps mandatory authorization conditions in place

**Verification evidence:** Negative tests for quoted values, forbidden columns, injected operators, and unauthorized records.

**Read and verify this answer:**

- [SAP: Prevent SQL injection](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/86dbe289f813483abd78de6a52458bff/36e78557e0f6a96be10000000a4450e5.html) - Prefer static SQL; validate and escape dynamic content using supported facilities.

<details>
<summary>Visual: Two input kinds and two safe handling paths</summary>

![Two input kinds and two safe handling paths](../visuals/deep-sql-inputs.svg)

The apostrophe is intentionally harmless data on the left. The sort request on the right selects a predefined identifier rather than supplying executable SQL.

**Explain it:** Why would quoting the sort option as a literal fail to solve identifier validation?

**Limit:** Conceptual SQL boundary; available dynamic-programming helpers and API release status depend on the target environment.

</details>

## BASE-16 An authorization helper returns an empty range table. Why is WHERE field IN range unsafe as the only access restriction?

**Level:** Senior

**Short answer:** An empty ABAP selection range places no restriction on IN. If the authorization lookup finds no permitted values, I deny access or return no data before the query. I keep this decision separate from optional search filters.

**Reasoning and example:** A user has access to no plants. Passing an empty range to WHERE plant IN @lt_plants would let every plant through that condition. I stop before querying and check that neither rows nor aggregate totals are returned.

A range containing only exclusions allows all values except those excluded. I test that separately from a range with one permitted plant. An empty optional search filter can still mean all permitted data.

**Avoid this mistake:** Do not use the same empty range to represent both unrestricted access and no permission without a separate authorization result.

**Interviewer follow-ups:**

- How do you distinguish an optional filter from mandatory authorization?
- What result do you expect from a range containing only exclusions?

**Strong answer criteria:**

- Explains why an empty range does not restrict IN
- Returns no data when there are no permissions
- Separates optional search filters from required access checks

**Verification evidence:** A denied-user test proves zero data and zero aggregate leakage with an empty authorization result.

**Read and verify this answer:**

- [SAP: Comparison with selection tables](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABENLOGEXP_SELECT_OPTION.html) - Defines inclusion/exclusion semantics and the initial selection-table case.

<details>
<summary>Visual: Duplicate insertion and empty authorization boundaries</summary>

![Duplicate insertion and empty authorization boundaries](../visuals/deep-duplicates-ranges.svg)

A duplicate unique key preserves the original row for the specified insertion form. An initial selection range has a very different meaning from an empty list of permissions.

**Explain it:** How would you distinguish identical duplicates from conflicting ones, and prove a user with no plants sees nothing?

**Limit:** Single-line INSERT INTO TABLE with a unique primary key; other insertion and key-conflict forms need their own documented handling.

</details>

## OODEEP-01 A method named reserve returns a reservation ID. Which promises must be explicit beyond its parameter types?

**Level:** Senior

**Short answer:** I document valid inputs, what a returned ID means and who commits the change. I also specify what may remain after a failure and how a retry is handled. I test those guarantees against each implementation.

**Reasoning and example:** Two items must be reserved together. If reserve commits the first item immediately, a failure on the second can leave a partial reservation. If the caller owns the transaction, it can decide whether to save both changes or discard them.

I use ABAP Doc to explain whether the change is buffered or permanent. Tests cover invalid input, failure on the second item and a retry with the same business request ID.

**Avoid this mistake:** An identifier can be assigned before the transaction commits. Check the persistence contract before treating it as confirmation.

**Interviewer follow-ups:**

- What state is allowed after reserve raises an exception?
- What is the result when the same business request is retried?

**Strong answer criteria:**

- Defines the state after success and failure
- States who commits
- Defines what repeated calls do

**Verification evidence:** Contract tests plus documentation covering buffered success, persistence boundary, and repeated requests.

**Read and verify this answer:**

- [SAP Learning: Documenting ABAP code](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/documenting-abap-code_ad565c7e-6ac5-4a49-95e2-e4c33268dac6) - ABAP Doc documents methods, parameters, and exceptions; the scenario applies this to behavioral contracts.

<details>
<summary>Visual: A concrete counterexample to substitutability</summary>

![A concrete counterexample to substitutability](../visuals/deep-substitution-dispatch.svg)

A valid quantity-one call exposes a behavioral violation invisible in matching parameter types. The lower table separates redefinition from a genuinely new capability.

**Explain it:** Would downcasting every caller to Provider B repair the contract? What else besides accepted inputs must agree?

**Limit:** Hypothetical contract; a narrower published domain would lead to a different assessment. No executable interface is implied.

</details>

## OODEEP-09 A repository raises a low-level exception. Should a business service catch CX_ROOT and return an empty result?

**Level:** Senior

**Short answer:** Usually no. An empty result can hide a failed read as missing data. I catch the specific exception where I can recover or translate it into a meaningful service error. When wrapping it, I preserve the original cause in PREVIOUS.

**Reasoning and example:** A pricing service cannot reach its repository. If it returns an empty price, checkout may assume the item costs zero. I distinguish an unavailable source, a confirmed missing price and a business rejection, then test all three outcomes.

A top-level handler may catch CX_ROOT to log a failure and return safe feedback. I keep technical diagnostics available for support without exposing sensitive details to the user.

**Avoid this mistake:** A fallback value is safe only when the business contract explicitly allows it for that failure.

**Interviewer follow-ups:**

- When is catching CX_ROOT justified at an application boundary?
- What information belongs in user feedback versus technical diagnostics?

**Strong answer criteria:**

- Keeps missing data different from a failed read
- Converts errors into useful service-level meaning
- Retains the original exception cause

**Verification evidence:** Tests assert distinct not-found and technical-failure paths, including the previous exception chain.

**Read and verify this answer:**

- [SAP Learning: Working with exception classes](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/working-with-exception-classes_acd9568c-be4e-445a-a454-14c6f2cfcd2e) - Exception propagation and previous preserve a technical cause during translation.

<details>
<summary>Visual: Exceptional exits and preserved causes</summary>

![Exceptional exits and preserved causes](../visuals/deep-cleanup-cause.svg)

The table names three exit paths that require separate reasoning. The exception chain carries the lower-level diagnosis through a meaningful service-level failure.

**Explain it:** Which path would a test of only propagated exceptions miss?

**Limit:** Simplified non-resumable scenarios; exact nesting and handlers determine CLEANUP execution. Resource ownership remains application-specific.

</details>

## PAT-01 Approval rules vary by country, while the application workflow should remain stable. Strategy or Template Method?

**Level:** Senior

**Short answer:** I choose Strategy when each country supplies a different approval rule and the workflow stays the same. The coordinator asks the selected strategy for a decision. Template Method fits a shared algorithm whose base class delegates specific steps to subclasses.

**Reasoning and example:** Suppose the DE rule needs a manager above EUR 5,000 and the FR rule above EUR 10,000. For EUR 8,000 the DE strategy requests a manager and the FR strategy does not. These thresholds are illustrative.

I test each rule at its threshold and run both through the same coordinator. The coordinator applies the decision and controls the transaction. If the countries need different sequences of steps, I revisit the workflow itself.

**Avoid this mistake:** A rule that commits, sends mail or modifies global state can affect the workflow before the coordinator accepts its decision.

**Interviewer follow-ups:**

- Which variation changes at runtime rather than through subclassing?
- How would you prevent a new rule from changing the workflow's transaction boundary?

**Strong answer criteria:**

- Separates country rules from workflow coordination
- Explains why composition or inheritance fits this case
- Keeps rules replaceable and separately testable

**Verification evidence:** Run the same workflow with two country rules and a test double. Check the decision and verify that no rule commits the transaction.

**Read and verify this answer:**

- [SAP ABAP pattern examples: Strategy](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#strategy) - Primary SAP demonstration of the mechanism; the interview scenario and trade-off analysis here are original. Examples require target-release review and are not production templates.
- [SAP ABAP pattern examples: Template Method](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#template-method) - Primary SAP demonstration of the mechanism; the interview scenario and trade-off analysis here are original. Examples require target-release review and are not production templates.

<details>
<summary>Visual: Strategy versus Template Method in approval rules</summary>

![Strategy versus Template Method in approval rules](../visuals/patterns-strategy-template.svg)

The same 700 EUR request receives different policy decisions through the same Strategy contract. Template Method instead fixes a call skeleton and exposes deliberate subclass steps.

**Explain it:** Which part varies, who selects it, and which object keeps transaction ownership?

**Limit:** Conceptual pattern comparison, not executable ABAP or a universal approval rule. Framework-owned construction may require a supported delegation seam.

</details>

## PAT-03 A legacy posting API has awkward parameters and a three-step prepare/check/post sequence. Would you build an Adapter, a Facade, or both?

**Level:** Senior

**Short answer:** I can use both. The Adapter maps the request to legacy parameters and translates results and errors back. The Facade coordinates prepare, check and post as one operation. I verify the underlying API's release, permissions and commit behavior before exposing it.

**Reasoning and example:** The adapter maps an explicit zero amount to the right function-module field. The facade calls prepare and check. If check rejects the document, the facade returns the rejection and never calls post. I test the mapping and sequence separately.

A warning may require action. A timeout after post leaves the outcome uncertain, so the caller needs a way to reconcile the document before retrying.

**Avoid this mistake:** A wrapper cannot remove a hidden commit or change the release status of the underlying API.

**Interviewer follow-ups:**

- Which errors belong to the domain contract and which retain technical detail?
- What evidence would make the legacy API unsuitable despite a neat interface?

**Strong answer criteria:**

- Separates field/error translation from coordinating several calls
- Preserves commit rules and API release restrictions
- Tests important values and error mapping

**Verification evidence:** Check that the API is released for your use. Simulate a failure at each step and verify that no step commits early or hides a business rejection.

**Read and verify this answer:**

- [SAP ABAP pattern examples: Adapter](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#adapter) - Primary SAP demonstration of the mechanism; the interview scenario and trade-off analysis here are original. Examples require target-release review and are not production templates.
- [SAP ABAP pattern examples: Facade](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#facade) - Primary SAP demonstration of the mechanism; the interview scenario and trade-off analysis here are original. Examples require target-release review and are not production templates.

<details>
<summary>Visual: Adapter, Facade and Decorator with observable outcomes</summary>

![Adapter, Facade and Decorator with observable outcomes](../visuals/patterns-adapter-facade-decorator.svg)

Mapping, orchestration and added behavior are different responsibilities. The lower example shows why wrapper order changes whether a log records one logical call or two attempts.

**Explain it:** Where would you translate an explicit clear, stop after a failed check, and record retry attempts?

**Limit:** The retry example is deliberately an eligible read. Write retries need the actual idempotency and uncertainty contract; no pattern automatically supplies it.

</details>

## PAT-08 A repository interface improves testability, but its RAP implementation reads managed persistence directly. What can go wrong?

**Level:** Senior

**Short answer:** A direct SELECT can miss unsaved changes in RAP's transactional buffer. I specify whether callers need the last persisted data or current transaction state. For current BO state I use EML where permitted and leave managed persistence to RAP.

**Reasoning and example:** An item quantity changes from 2 to 5. Before save, a validation reading the database directly can still see 2. A read of the current BO state through EML should see 5. I test this through the actual behavior implementation.

I also check unsaved creates and deletes, rollback and successful save. A report that explicitly needs persisted state can use a separate read path. I name the two operations clearly so callers know which state each returns.

**Avoid this mistake:** A fake repository that always returns 5 would hide the stale read. A second cache can introduce another inconsistent copy.

**Interviewer follow-ups:**

- Which caller actually needs persisted rather than buffered state?
- What integration test would fail if the repository used SELECT instead of EML?

**Strong answer criteria:**

- States whether a read returns saved or current buffered data
- Respects RAP save ownership and pending changes
- Tests the interface and the real BO integration

**Verification evidence:** Compare unsaved create/update/delete reads through the adapter with the BO contract, then run rollback and save paths on the target system.

**Read and verify this answer:**

- [SAP: Consuming RAP business objects with EML](https://help.sap.com/docs/abap-cloud/abap-keywords/abap-eml-consuming-rap-bos) - Compare the current transaction state with rows read directly from the database.
- [SAP ABAP pattern examples: data-access isolation examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#data-access-object-dao) - Primary SAP demonstration of the mechanism; the interview scenario and trade-off analysis here are original. Examples require target-release review and are not production templates.
- [SAP RAP implementation contract](https://help.sap.com/docs/abap-cloud/abap-rap/general-rap-bo-implementation-contract) - Defines transaction rules; Repository is a scenario abstraction, not a claim that SAP requires this pattern.

<details>
<summary>Visual: Repository read semantics and proportional abstraction</summary>

![Repository read semantics and proportional abstraction](../visuals/patterns-repository-contract.svg)

A direct persistence read returns 100 while the transaction already sees 120. The repository seam is valuable only if its real implementation honors the state contract required by the caller.

**Explain it:** Which integration test catches a mockable repository that reads the wrong state, and when is no new abstraction needed?

**Limit:** Conceptual read semantics rather than an SQL isolation guarantee. The specific BO, EML operation, authorization and target release remain authoritative.

</details>

## PAT-09 A singleton caches the current approver and makes tests pass alone but fail as a suite. How do you redesign its lifetime?

**Level:** Senior

**Short answer:** An ABAP Singleton can outlive several requests or tests in one internal session. I pass the approval context explicitly and scope the decision to one operation. If caching is justified, I define the complete key, expiry and invalidation rules.

**Reasoning and example:** The first test caches the approver for company A. The second asks for company B but receives A's approver. The same error can affect a background job processing several companies in one session.

I give each test a controlled provider and check that switching company or policy version produces the right decision. I also run both requests in one session to catch an incorrect production cache key.

**Avoid this mistake:** A forced test order or a reset between tests can hide a cache lifetime bug that still affects production.

**Interviewer follow-ups:**

- What exact lifetime is required by the cached value?
- How would two simulated users in one test expose the defect?

**Strong answer criteria:**

- States the actual singleton lifetime
- Passes request-specific context explicitly
- Separates isolated tests from a correct production cache

**Verification evidence:** Process companies A then B in one session. In a separate scenario, process B then A. Each decision must use the right company regardless of which test method runs first.

**Read and verify this answer:**

- [SAP ABAP pattern examples: Singleton](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#singleton) - Primary SAP demonstration of the mechanism; the interview scenario and trade-off analysis here are original. Examples require target-release review and are not production templates.
- [SAP Clean ABAP: state lifetime](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md#dont-mix-stateful-and-stateless-in-the-same-class) - Supports the stated design or testability principle; concrete scenario decisions are contextual recommendations.

<details>
<summary>Visual: Observer delivery and hidden singleton state</summary>

![Observer delivery and hidden singleton state](../visuals/patterns-observer-lifetime.svg)

A registered local handler can update an ALV, while an external process needs transactional publication and durable processing evidence. Session-shared mutable state is a separate source of repeated-test failures.

**Explain it:** Which facts survive a process restart, and which request-specific values must not be cached implicitly?

**Limit:** The lower path describes required responsibilities, not an automatic feature of ABAP Objects events. Verify the chosen event infrastructure and service lifetime.

</details>

## SQLX-01 A CDS table function joins client-dependent purchasing data in SQLScript, writes a helper table, and assumes the outer CDS DCL protects every internal read. Would you approve it?

**Level:** Senior

**Short answer:** No. A CDS table function must be read-only. I remove the write and verify client isolation in each data source and join. I check user permissions separately because an outer CDS access rule cannot protect every internal SQLScript read.

**Reasoning and example:** Two clients each have purchase order 4711. If both clients' rows are visible to a join on order number alone, the total can include items from both orders. Filtering the final result cannot repair a total already calculated from the wrong rows.

I test overlapping keys and allowed and denied purchasing roles through the actual read path. I inspect the client-handling options, USING dependencies and return types. If supported ABAP SQL or CDS can express the calculation, I compare that simpler option too.

**Avoid this mistake:** ABAP for Cloud Development also requires read-only, client-safe AMDP procedures. Standard ABAP allows broader procedure capabilities. Read-only access still needs authorization.

**Interviewer follow-ups:**

- How can joining data from two clients produce a wrong total even if final rows are filtered?
- Which tests prove both client separation and the user's purchasing permissions?

**Strong answer criteria:**

- Distinguishes CDS table-function rules from general AMDP capabilities
- Checks client separation and user permissions independently
- Verifies target support, sources and returned results

**Verification evidence:** Activate on the target release and inspect the real read path. Test overlapping keys across clients and users with allowed and denied purchasing access.

**Read and verify this answer:**

- [SAP: Client handling in AMDP](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/ABENAMDP_CLIENT_HDL_DEF.html) - Check the client-safety requirements for the actual method and its dependencies.
- [SAP CDS table functions: SQLScript, read-only and client safety](https://help.sap.com/docs/ABAP_PLATFORM_NEW/67e4075c942e43d4a9f6f891a8dafcf4/ed4c5fc6d3fd43ebb355f12aa1e73757.html) - This source was reviewed for 2025 FPS01. Verify the same feature and rules in your actual target release.
- [SAP ABAP data models and access-control concepts](https://help.sap.com/docs/abap-cloud/abap-data-models/learn) - Explains CDS models and authorization separately. The example tests across clients and user permissions are original study guidance.

<details>
<summary>Visual: HANA pushdown: result grain and table-function review</summary>

![HANA pushdown: result grain and table-function review](../visuals/hana-grain-review.svg)

A two-language text join duplicates both item amounts. Repair the relationship before accepting a performance rewrite, then verify security, client isolation and the chosen implementation contract.

**Explain it:** Why would DISTINCT or dividing by two be an unreliable repair, and what metrics would justify pushdown?

**Limit:** Illustrative data, not a benchmark. Read-only here refers to the cited CDS table-function scenario, not every AMDP method; check target rules and consumption-path security.

</details>

## DELIV-01 A pull request passes local linting and its ABAP sources are pushed with abapGit. The team calls the cloud feature deployed. What evidence and delivery steps are missing?

**Level:** Senior

**Short answer:** Git records source history and abapGit transfers supported objects. I still need the target product's delivery process, a successful import and activation, test results and configuration checks. I verify the real service with users who should be allowed and denied access.

**Reasoning and example:** The source passes lint, but a missing dependency prevents activation in the target system. I link the tested revision to component versions, delivery IDs and import logs. SAP BTP ABAP environment supports delivery scenarios such as gCTS or an add-on, depending on the landscape.

I verify syntax, activation, ATC, ABAP Unit and integration results for that revision. I check publication, roles, communication settings and recovery ownership. Credentials stay out of version control.

**Avoid this mistake:** An abapGit push does not release a transport. gCTS is a separate delivery mechanism. Check which route the target product supports.

**Interviewer follow-ups:**

- How do you prove the target received the same source revision that was tested?
- Which missing configuration can break an active service after a successful import?

**Strong answer criteria:**

- Separates Git history, source transfer and deployment
- Chooses the delivery route for the actual product
- Requires target-system results and working configuration

**Verification evidence:** Record the commit, component and dependency versions, and delivery IDs. Keep target activation, ATC, test and import logs plus real allowed-user and denied-user service checks.

**Read and verify this answer:**

- [SAP: working with abapGit](https://help.sap.com/docs/btp/sap-business-technology-platform/working-with-abapgit?ai=true) - Explains source transfer, supported object types and activation after import. Transferring source alone does not prove deployment.
- [SAP BTP ABAP environment: delivery via add-on or gCTS](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/delivery-via-add-on-or-gcts?locale=en-US) - Explains these BTP ABAP environment delivery options and checks. Other ABAP Cloud products may use different routes.

<details>
<summary>Visual: Source transfer, delivery and verified runtime evidence</summary>

![Source transfer, delivery and verified runtime evidence](../visuals/delivery-source-runtime-evidence.svg)

Four evidence layers answer different questions. A release links the reviewed and tested revision to an actual imported state, then verifies the target consumer and configuration.

**Explain it:** Which artifact proves what was imported, and what can fail after a successful import?

**Limit:** REV-42, D-17 and TST are fictional identifiers. The table is an evidence checklist, not a mandatory sequence requiring abapGit in every transport landscape.

</details>
