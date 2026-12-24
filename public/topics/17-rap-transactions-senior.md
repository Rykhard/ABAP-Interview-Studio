# ABAP Cloud: senior RAP transactions and behavior design

For each scenario, identify which changes share a transaction and when they can fail. Check the release, behavior type and consumer before choosing a RAP feature. Explain how you would verify the outcome.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## SRAP-01 A new approval app has custom persistence, while its posting step must reuse an existing transactional API. Which RAP implementation type would you choose?

**Level:** Senior

**Short answer:** Use managed RAP for the approval tables. If a compatible API must replace persistence for an entity, consider managed interaction with unmanaged save. Use fully unmanaged RAP only when the application must also handle interaction and buffering. Treat remote posting as a separate transaction.

**Reasoning and example:** An approval saves locally, but posting in another system is unavailable. Save the pending posting request in the same transaction as the approval. Send it after commit. Reuse its identifier on retry so the receiver can detect duplicates.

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

- [SAP Learning on save options for managed RAP objects](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-data-access-in-managed-business-objects_e4707eaa-55bd-4e46-9b84-5c1f3946a9fd) - Compare the managed save options. Which lets an API write the data while RAP still manages the buffer?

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

## SRAP-02 An audit record must be saved with every managed order change. Should you use a determination, additional save, or unmanaged save?

**Level:** Senior

**Short answer:** Use additional save when the order and audit must commit together. RAP persists the order and save_modified writes the audit in the same transaction. A determination can run before a rejected save. Unmanaged save would replace the order's standard persistence.

**Reasoning and example:** A user clears the delivery note. Record the order key, user and operation. Check %control so an explicit clear appears in the audit. If save fails, neither the order change nor its business audit should persist.

Check the payload for create, update and delete separately. WITH FULL DATA can provide more than changed fields where supported, but it does not by itself supply both old and new values. Establish a reliable source for the previous value.

Technical diagnostics may need to survive a rejected transaction and require a different design. Never issue an independent commit in save_modified.

**Avoid this mistake:** Additional save must not rewrite managed order tables. A separately committed audit can disagree with the order.

**Interviewer follow-ups:**

- How do you obtain a trustworthy before-image?
- Should an audit failure reject the transaction, and in which phase can you detect predictable errors?

**Strong answer criteria:**

- Distinguishes business audit from diagnostics
- Preserves managed persistence and commit ownership
- Checks available change-image semantics

**Verification evidence:** Test creation, update, deletion and a rejected save. Compare saved order and audit values, including fields cleared on purpose.

**Read and verify this answer:**

- [SAP Learning on save options for managed RAP objects](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-data-access-in-managed-business-objects_e4707eaa-55bd-4e46-9b84-5c1f3946a9fd) - Compare additional and unmanaged save. Which option preserves standard order persistence and lets you add an audit entry?
- [SAP: integrated BAPI action and late save](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/implementing-rap-action-with-integrated-bapi-business-logic) - Trace the handoff from the action to save_modified and see who commits the transaction in SAP’s example.

<details>
<summary>Visual: Save options: who writes the data and which method runs?</summary>

![Save options: who writes the data and which method runs?](../visuals/rap-save-methods.svg)

Compare four persistence choices. Both save extensions of managed BOs use save_modified; a fully unmanaged BO uses save.

**Explain it:** Why is with unmanaged save not the same implementation as a fully unmanaged BO?

**Limit:** Conceptual ownership comparison. The complete BDEF, change-image options and saver signatures depend on the scenario and release.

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

<details>
<summary>Visual: RAP implementation ownership matrix</summary>

![RAP implementation ownership matrix](../visuals/rap-save-ownership-matrix.svg)

Trace the same request through three implementation choices and name the owner of each responsibility.

**Explain it:** Which part stays managed when only the save implementation is replaced?

**Limit:** Conceptual comparison; specific saver variants and failure support depend on release and scenario.

</details>

<details>
<summary>Visual: Augmentation versus additional save</summary>

![Augmentation versus additional save](../visuals/rap-augmentation-additional-save.svg)

Locate the input transformation and persistence supplement on the same conceptual timeline.

**Explain it:** Why would writing an audit row not make augmentation the right save hook?

**Limit:** The arrow is conceptual; availability, supported fields and trigger details depend on the target RAP release.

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

- [SAP: General RAP BO implementation contract](https://help.sap.com/docs/abap-cloud/abap-rap/general-rap-bo-implementation-contract) - Review the restrictions on late save. Which errors must the BO resolve before it reaches SAVE?
- [SAP: BAPI consumption, late numbering and save sequence](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-late-numbering-and-save-sequence?locale=en-US&state=PRODUCTION&version=sap_cross_product_abap) - Compare the BAPI test run with the actual posting. When can ADJUST_NUMBERS return FAILED in this example?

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

- [SAP: General RAP BO implementation contract](https://help.sap.com/docs/abap-cloud/abap-rap/general-rap-bo-implementation-contract) - Identify who controls commit and rollback for the local BOs. Consider separately what happens to an HTTP payment.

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

## SRAP-05 A bulk EML update contains 200 instances, including missing keys and unauthorized changes. How do you report and process the result?

**Level:** Senior

**Short answer:** Process all 200 inputs in bulk. Match FAILED and REPORTED to the correct keys, including failures from nested calls. A message may be informational. MAPPED relates identities for supported operations. The caller must still decide whether to save and check the save result.

**Reasoning and example:** Suppose three keys are missing and two updates are forbidden. Match the five failures by transactional key. Account for the other 195 inputs and confirm they were actually processed before treating them as accepted.

Read current state in bulk. If partial success is allowed, only accepted changes can proceed to save. If all 200 are required, the external transaction owner should roll back after a partial rejection. A save-time failure can still block the whole commit.

**Avoid this mistake:** MAPPED is not a success list. A successful MODIFY ENTITIES does not guarantee persistence.

**Interviewer follow-ups:**

- How would you associate a child error with its root request?
- What do you check again after the external consumer issues COMMIT ENTITIES?

**Strong answer criteria:**

- Handles all inputs and aggregates responses
- Separates response roles and transaction phases
- Avoids row-by-row dependency access

**Verification evidence:** Mix valid and invalid EML inputs. Verify messages by key, processed counts and final database state.

**Read and verify this answer:**

- [SAP: Entity Manipulation Language](https://help.sap.com/docs/abap-cloud/abap-rap/entity-manipulation-language-eml) - Follow MODIFY ENTITIES to its response parameters. Match each FAILED key to any related messages in REPORTED.

<details>
<summary>Visual: FAILED, REPORTED, and MAPPED in a worked create</summary>

![FAILED, REPORTED, and MAPPED in a worked create](../visuals/senior-response-channels.svg)

Three input identities produce separate rejection, message, and key-correlation information. A message on C3 does not itself reject that input, and assigned keys do not prove durable persistence.

**Explain it:** What must the consumer inspect after this interaction, and what happens if the later save fails?

**Limit:** Conceptual response contents, not executable EML. Available fields and correlation depend on the operation and BO; save and atomicity semantics must be tested separately.

</details>

## SRAP-06 An API consumer sends an empty comment to clear it, but the previous text remains. What do you investigate?

**Level:** Senior

**Short answer:** Check field presence separately from its value. FIELDS or %control must include Comment to clear it. Trace the incoming payload through EML and any adapter flags. Then check whether a defaulting rule restores the old text.

**Reasoning and example:** An update sends Comment = '' and omits Amount and Currency. Mark only Comment for update. If a legacy API expects a change indicator, set it for that field too. The other fields must retain their values.

Test an omitted comment, an explicit empty comment and new text. Apply the same distinction to zero and false where the business rules allow these values.

**Avoid this mistake:** IS INITIAL cannot reveal whether the caller supplied a field. Marking every field can clear unrelated data.

**Interviewer follow-ups:**

- How would you represent 'leave unchanged' versus 'set to zero'?
- Where can a defaulting determination accidentally undo the requested clear?

**Strong answer criteria:**

- Separates presence from value
- Preserves partial-update semantics
- Traces control mapping through adapters

**Verification evidence:** Test omitted Comment, explicit empty Comment and nonempty Comment while asserting that all untouched fields remain unchanged.

**Read and verify this answer:**

- [SAP: Entity Manipulation Language](https://help.sap.com/docs/abap-cloud/abap-rap/entity-manipulation-language-eml) - Check how UPDATE identifies supplied fields. How would you use FIELDS or %control to send an empty Comment?

<details>
<summary>Visual: EML update intent: absent versus clear</summary>

![EML update intent: absent versus clear](../visuals/senior-control-presence.svg)

The first two requests pass the same blank value. With Comment off, another writable non-key field must be marked or the caller must skip the update. With Comment on, blank requests a clear.

**Explain it:** How would you preserve Amount while clearing Comment, and how could an adapter lose that distinction?

**Limit:** This is a worked mapping example. Actual generated EML types, UPDATE FIELDS syntax, protocol nullability, and business validation remain authoritative.

</details>

## SRAP-07 You must create three new orders with items in one EML request before final order numbers exist. How do you correlate the tree?

**Level:** Senior

**Short answer:** Assign distinct %cid values to each new order and item. In create by association, %cid_ref points to the new parent. Match MAPPED by identifier, preserve draft and preliminary keys, and correlate child errors without relying on row order.

**Reasoning and example:** Create H1, H2 and H3. A child of H2 is invalid. Its %cid, the parent reference and the message path should still identify the right order and item after you reorder the input.

Use BDEF-derived types. Verify the parent-child links after final numbering. The transaction owner decides whether to proceed with any accepted changes if part of the create fails.

**Avoid this mistake:** %cid correlates work within a request. It is neither the late-numbering %pid nor a durable key for retries.

**Interviewer follow-ups:**

- What changes if the BO uses draft and late numbering?
- How do you correlate an error when the final parent key is still unavailable?

**Strong answer criteria:**

- Connects new parents and children using content IDs
- Keeps the full transactional identity
- Tests errors in requests with several parents and children

**Verification evidence:** Execute a reordered multi-parent deep-create case with one failed child and verify associations, mappings and error paths before and after save.

**Read and verify this answer:**

- [SAP: Entity Manipulation Language](https://help.sap.com/docs/abap-cloud/abap-rap/entity-manipulation-language-eml) - In CREATE BY ASSOCIATION, %cid_ref on the source row points to the new order’s %cid. Each item in %target has its own %cid.

<details>
<summary>Visual: EML identity tags</summary>

![EML identity tags](../visuals/eml-identity-tags.svg)

Content IDs connect entries within a request. Transactional and preliminary identities address other lifecycle needs.

**Explain it:** How can a new item refer to a newly created order before the final order number exists?

**Limit:** Generated EML types and available components are authoritative for the specific BO.

</details>

<details>
<summary>Visual: FAILED, REPORTED, and MAPPED in a worked create</summary>

![FAILED, REPORTED, and MAPPED in a worked create](../visuals/senior-response-channels.svg)

Three input identities produce separate rejection, message, and key-correlation information. A message on C3 does not itself reject that input, and assigned keys do not prove durable persistence.

**Explain it:** What must the consumer inspect after this interaction, and what happens if the later save fails?

**Limit:** Conceptual response contents, not executable EML. Available fields and correlation depend on the operation and BO; save and atomicity semantics must be tested separately.

</details>

<details>
<summary>Visual: RAP identity and numbering timeline</summary>

![RAP identity and numbering timeline](../visuals/rap-numbering-timeline.svg)

Compare when the identity becomes final and when persistence is confirmed.

**Explain it:** What must an external EML consumer inspect after MODIFY and after COMMIT?

**Limit:** Illustrative numbering paths; exact %pid/%pre mapping and conversion syntax are release/scenario-specific.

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

- [SAP: BAPI consumption, late numbering and save sequence](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-late-numbering-and-save-sequence?locale=en-US&state=PRODUCTION&version=sap_cross_product_abap) - Follow the create BAPI call in ADJUST_NUMBERS. At what point does the final document number become available?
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

## SRAP-09 A user saves a draft, closes the browser, returns, and presses Activate. What state transitions and failures would you explain?

**Level:** Senior

**Short answer:** A persisted draft survives the browser session. ACTIVATE invokes PREPARE and, if checks pass, transfers the changes to the active buffer. Only a successful save updates active data. DISCARD removes the draft and keeps any existing active record.

**Reasoning and example:** A reopened draft lacks a required date. An explicit PREPARE can return an empty FAILED even when a validation rejects the date. Read the draft to see the state message. ACTIVATE cannot complete until the user fixes the date.

An explicit PREPARE returns a failed key if no such draft exists. It can succeed for an invalid draft. Its REPORTED carries transition messages. State messages stay with the draft and are returned on READ.

ACTIVATE, DISCARD and PREPARE skip the usual RAP authorization methods. If revoked rights must block activation, check them in a validation that runs for activation. Protect direct active writes as well. Activation creates an active instance for a new draft and updates the existing one for an edit draft.

**Avoid this mistake:** An empty FAILED for PREPARE cannot prove a draft is ready to activate. A separate business action such as Submit may still be required after save.

**Interviewer follow-ups:**

- How would you block activation after permission is revoked?
- What remains after discarding a new draft versus an edit draft?

**Strong answer criteria:**

- Separates explicit PREPARE from ACTIVATE
- Distinguishes state messages from transition messages
- Protects activation and direct writes

**Verification evidence:** Reopen both draft types. Compare explicit PREPARE, draft READ and rejected ACTIVATE. Correct and save. Test discard, a missing draft key and loss of permission before activation.

**Read and verify this answer:**

- [SAP: Draft runtime](https://help.sap.com/docs/abap-cloud/abap-rap/draft-runtime) - Trace the draft through ACTIVATE and DISCARD. Which changes reach the active instance after a successful save?
- [SAP on preparing draft instances for activation](https://help.sap.com/docs/abap-cloud/abap-rap/preparing-draft-instances-for-activation) - Compare the explicit PREPARE response with state messages returned on draft READ and the later ACTIVATE result.
- [SAP on RAP authorization for draft actions](https://help.sap.com/docs/abap-cloud/abap-keyword/rap-authorization?locale=en-US&state=PRODUCTION&version=latest) - Verify which draft actions skip authorization methods and where to prevent unauthorized activation.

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

## SRAP-10 A draft lock expires, another process changes an active child, and the first user resumes editing. How do you prevent silent loss of the child change?

**Level:** Senior

**Short answer:** Use a root total ETag that reflects relevant changes across the active object, including its children. After the exclusive draft lock expires, Resume compares versions to detect a stale draft. An entity ETag protects individual requests through If-Match.

**Reasoning and example:** The draft shows quantity 2. After its lock expires, another session changes the active item to 5. Resume must detect the stale draft and preserve 5 until the user resolves the conflict.

Repeat through each active update path, including APIs outside the UI. In unmanaged RAP check custom lock and version maintenance. Direct table writes can bypass both.

**Avoid this mistake:** Reacquiring a lock alone cannot show whether active items changed during the gap.

**Interviewer follow-ups:**

- Which timestamp should change after a child-only modification?
- How do you distinguish stale If-Match handling from draft resume protection?

**Strong answer criteria:**

- Separates ordinary and total ETags
- Includes child and alternative update paths
- Defines a stale-draft recovery experience

**Verification evidence:** Use two sessions, expire the draft lock, change only an active child, then resume and verify the conflict and unchanged active data.

**Read and verify this answer:**

- [SAP RAP total ETag](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/f5e8548c241b43ab82bceec030b5dc9a.html) - Check how the total ETag protects draft resume after a lock expires. Distinguish it from the ETag used for a normal entity update.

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

## SRAP-11 Two determinations calculate discount and total. Production results depend on which one executes first. How would you redesign them?

**Level:** Senior

**Short answer:** Derive discount and total together from current base values. Make the calculation repeatable without accumulating discounts. Include all relevant inputs in the triggers and update only changed outputs to avoid loops. For unmanaged active instances, implement the logic in the appropriate handlers.

**Reasoning and example:** A 10% discount on 100 must still yield 90 after a second run. Subtracting another 10% from the previous result gives 81. Start each calculation with the base price and quantity.

Compare combined and separate edits, repeat the update and activate a draft. Keep notifications and remote effects out of the calculation. In unmanaged RAP, BDEF determinations apply to drafts.

**Avoid this mistake:** A session flag that runs the rule only once can suppress a necessary recalculation after the next edit.

**Interviewer follow-ups:**

- What happens when activation reuses already executed consistency work?
- How would you detect and prevent a determination-trigger cycle?

**Strong answer criteria:**

- Repeating a calculation gives the same result
- Does not rely on an unsupported handler order
- Checks triggers and what the implementation type supports

**Verification evidence:** Compare results for single and combined field changes, repeated runs, draft activation and creation followed by deletion in one transaction.

**Read and verify this answer:**

- [SAP: Determinations](https://help.sap.com/docs/ABAP_Cloud/c22b59d4c9314104b4a448f3d30ee2e3/6edb0438d3e14d18b3c403c406fbe209.html?version=sap_btp) - Check whether RAP guarantees an execution order and how a determination should behave when triggered twice.

<details>
<summary>Visual: RAP hook responsibilities</summary>

![RAP hook responsibilities](../visuals/rap-hook-choices.svg)

Read each card as a separate design question; this is not an execution sequence.

**Explain it:** Where would you derive a total, reject an invalid input and implement Submit?

**Limit:** Check scenario and release support; do not rely on an undocumented ordering of independent hooks.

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

- [SAP RAP operation prechecks](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/f6e3880b641649b1b8247486579a1c9b.html) - Check when an update precheck sees the proposed CompanyCode and how it can reject the change before buffering.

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

## SRAP-13 A CopyOrder action creates an order, but the UI stays on the source and the consumer cannot identify the copy. How do you review the action contract?

**Level:** Senior

**Short answer:** For a new instance created from an existing order, consider an instance factory action. Its MAPPED response links the caller's %cid to the new identity. An ordinary action fills its declared result instead. Verify navigation and supported cardinality on the target client.

**Reasoning and example:** Copy order A to B. Give B a fresh identity, reset approval, omit the original audit fields and copy only eligible items. Check that the action maps to B before debugging the UI.

An instance factory action with cardinality [1] creates one order per successful call. For several copies, use distinct calls or check which multi-result designs your release and OData version support. Returning $self alone does not create an object.

**Avoid this mistake:** A hard-coded redirect can hide a missing or incorrect mapping.

**Interviewer follow-ups:**

- What changes if one source must create several target objects?
- Which source fields and children must never be copied automatically?

**Strong answer criteria:**

- Chooses factory versus ordinary action deliberately
- Preserves request-to-created-instance mapping
- Defines copy semantics and release-dependent consumer behavior

**Verification evidence:** Call the action with several inputs through EML and the UI. Verify mappings, new keys, cleared fields and navigation to the right instance.

**Read and verify this answer:**

- [SAP: Action definition](https://help.sap.com/docs/abap-cloud/abap-rap/action-definition) - Compare an instance factory action with an ordinary action. Where does the caller find the key of the copy?

<details>
<summary>Visual: EML identity tags</summary>

![EML identity tags](../visuals/eml-identity-tags.svg)

Content IDs connect entries within a request. Transactional and preliminary identities address other lifecycle needs.

**Explain it:** How can a new item refer to a newly created order before the final order number exists?

**Limit:** Generated EML types and available components are authoritative for the specific BO.

</details>

## SRAP-14 A projection accepts a convenience field that must enrich an underlying create. Why might augmentation fit, and what are its boundaries?

**Level:** Senior

**Short answer:** Use projection augmentation to add supported input or related operations before the base create runs. Set %control only for additional fields and correlate generated work with its source. Shared validations belong in the base behavior so they protect other projections too.

**Reasoning and example:** A request includes a translated description. The projection can add a related text creation for the chosen language. If the caller already supplies the same field on that instance, the augmenting request must not overwrite it.

Use unique content IDs and the supported RELATING mechanism to link errors to the source create. Test missing values, multiple requests and failures in generated operations. Check which operations the target release supports.

**Avoid this mistake:** MODIFY AUGMENTING ENTITIES has a restricted response contract. It cannot replace a save hook or bypass base checks.

**Interviewer follow-ups:**

- What if the caller already supplied the field your augmentation wants to set?
- How is a generated child operation related back to the original request?

**Strong answer criteria:**

- Uses augmentation to adapt projection input
- Preserves supplied-field flags and request correlation
- Keeps shared business checks in the base object

**Verification evidence:** Test the convenience field present and absent. Include conflicting input, multiple instances and errors in operations added by augmentation.

**Read and verify this answer:**

- [SAP: Operation augmentation](https://help.sap.com/docs/abap-cloud/abap-rap/operation-augmentation) - Trace a create request from projection to base BO. Which extra values or operations can augmentation add along the way?
- [SAP RAP implementation rules](https://help.sap.com/docs/abap-cloud/abap-keyword/rap-implementation-rules) - Check the %control restrictions on supplied fields.

<details>
<summary>Visual: Augmentation versus additional save</summary>

![Augmentation versus additional save](../visuals/rap-augmentation-additional-save.svg)

Locate the input transformation and persistence supplement on the same conceptual timeline.

**Explain it:** Why would writing an audit row not make augmentation the right save hook?

**Limit:** The arrow is conceptual; availability, supported fields and trigger details depend on the target RAP release.

</details>

## SRAP-15 A legacy function module issues COMMIT WORK internally. Can you make it safe by wrapping it in a RAP action?

**Level:** Senior

**Short answer:** No. A wrapped COMMIT WORK still violates RAP transaction ownership and may cause a runtime error, even in a saver. Trace nested calls and replace the function with a compatible API or design an explicitly separate asynchronous transaction.

**Reasoning and example:** Moving the call to another RFC or HTTP session can create a document there while local saving fails. If the work may finish later, use a pending state, safe retry and reconciliation.

Inspect the full call chain for explicit and implicit commits. Verify the API release state, language version, required authorization and the first point at which data becomes durable.

**Avoid this mistake:** A local rollback cannot undo a separately committed remote operation.

**Interviewer follow-ups:**

- How would you discover an implicit commit several calls below the adapter?
- What business states would an asynchronous replacement expose?

**Strong answer criteria:**

- Preserves RAP transaction ownership
- Audits nested and implicit transaction effects
- Offers a viable alternative integration boundary

**Verification evidence:** Trace accepted and rejected requests through the actual API calls. Identify the first committed change and the transaction owner.

**Read and verify this answer:**

- [SAP: General RAP BO implementation contract](https://help.sap.com/docs/abap-cloud/abap-rap/general-rap-bo-implementation-contract) - Find COMMIT WORK in the prohibited statements. Apply the same restriction to code called by the handler or saver.
- [SAP: BAPI consumption, late numbering and save sequence](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-late-numbering-and-save-sequence?locale=en-US&state=PRODUCTION&version=sap_cross_product_abap) - In the BAPI example, identify where posting fits into RAP’s save sequence and who still controls the commit.

<details>
<summary>Visual: RAP transaction and workflow boundary</summary>

![RAP transaction and workflow boundary](../visuals/rap-transaction.svg)

Separate the local transaction from event delivery and the later workflow callback.

**Explain it:** What is lost if a handler calls a committing legacy API?

**Limit:** Exact RAP save methods and supported event infrastructure depend on scenario and release.

</details>

<details>
<summary>Visual: Local and remote transaction boundaries</summary>

![Local and remote transaction boundaries](../visuals/remote-transaction-boundary.svg)

The remote commit belongs to another system, so local failure needs an explicit recovery strategy.

**Explain it:** What should happen if the remote side succeeds but the response is lost?

**Limit:** This explains distributed consistency, not a particular messaging product guarantee.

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

- [SAP: Strict mode implementation requirements](https://help.sap.com/docs/abap-cloud/abap-rap/strict-mode-implementation-requirements) - Compare the strict(2) requirements for base and projection behavior definitions, including the prerequisites for C0 and C1.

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

## SRAP-17 An unmanaged BO passes isolated tests but a second request reads leftovers after an earlier save rejection. Where do you look?

**Level:** Senior

**Short answer:** Check whether the second read belongs to the same transaction. After early failure, CLEANUP_FINALIZE can undo work from FINALIZE while keeping correctable input. At the end of the transaction, CLEANUP must remove all transaction-local state, including on rollback.

**Reasoning and example:** An unmanaged object stores pending rows in a static table. After rollback, a new transaction in the same session sees an old row. Check cleanup of buffered changes, deletion flags, counters and preliminary keys.

In one session, test correction after early rejection as well as rollback followed by a fresh read. Distinguish changes made during interaction from values added in FINALIZE. Preserve the former when the transaction continues.

**Avoid this mistake:** Clearing only after success leaks stale state. Clearing every change after early failure can break a valid retry.

**Interviewer follow-ups:**

- Which data was created during FINALIZE rather than during user interaction?
- How would an in-transaction READ differ from a direct SELECT after an unsaved update?

**Strong answer criteria:**

- Keeps pending state inside its intended transaction
- Distinguishes the cleanup phases
- Reads current pending changes and preserves correct retry behavior

**Verification evidence:** In one session try an error followed by success, a read after rollback and repeated saves. Check for stale values and leftover temporary keys.

**Read and verify this answer:**

- [SAP: Cleanup after early save failure](https://help.sap.com/docs/abap-cloud/abap-rap/f030096abe1d41f9ac7549f0290b9c09.html) - Check which failures trigger CLEANUP_FINALIZE and what must be undone if a different BO in the transaction fails.

<details>
<summary>Visual: RAP buffer with a concrete value change</summary>

![RAP buffer with a concrete value change](../visuals/rap-buffer-example.svg)

During modification, the transactional view can show 120 EUR while saved data still shows 100 EUR.

**Explain it:** Why can a direct SQL read be the wrong way to read the BO during modification?

**Limit:** Simplified single-record example, not a promise about a particular SQL isolation level.

</details>

## SRAP-18 An Approved event should trigger an external workflow. Why is calling its HTTP endpoint from an on-save determination unreliable?

**Level:** Senior

**Short answer:** An on-save determination can run more than once, before commit. Local rollback cannot undo a remote HTTP request. Use supported transactional publication tied to a successful save, and let the consumer recognize duplicate or stale events.

**Reasoning and example:** A remote workflow starts, then local validation rejects the order. The workflow now refers to an approval that never took effect. Transactional publication avoids sending that false approval.

Give each approval transition a stable identity and version. If the event arrives after cancellation, check current status before processing it. Monitor local save, publication, delivery and workflow creation separately.

**Avoid this mistake:** HTTP success cannot guarantee that exactly one workflow completed.

**Interviewer follow-ups:**

- How would you recover an event that is delivered after the order is cancelled?
- What identifier prevents duplicate workflow creation?

**Strong answer criteria:**

- Separates local commit from remote effects
- Handles duplicate and stale events safely
- Monitors publication separately from consumer processing

**Verification evidence:** Test rejected saves, publisher outages, duplicates and stale events. Expect no workflow for rejected data and one workflow per valid transition.

**Read and verify this answer:**

- [SAP: Business events](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/0b925bc556d4491aad395b21ec2566ff.html) - Find the save phase in which RAP raises a business event and trace the path to a remote consumer.

<details>
<summary>Visual: RAP transaction and workflow boundary</summary>

![RAP transaction and workflow boundary](../visuals/rap-transaction.svg)

Separate the local transaction from event delivery and the later workflow callback.

**Explain it:** What is lost if a handler calls a committing legacy API?

**Limit:** Exact RAP save methods and supported event infrastructure depend on scenario and release.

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

## SRAP-19 A credit-limit check runs successfully on a draft, but active data is later saved through another consumer with an invalid amount. What is missing?

**Level:** Senior

**Short answer:** Enforce the credit rule on every supported write path. Check triggers, Prepare and direct active updates. Use managed validations or unmanaged active consistency checks as appropriate. A successful draft check does not reserve credit against competing orders.

**Reasoning and example:** Two orders each request 70 against a remaining limit of 100. Both can pass a separate read. Together they exceed the limit by 40. Coordinate consumption through a reservation or lock enforced by the credit owner.

Test activation and direct active writes. If the credit service cannot reserve synchronously, agree on a process with a pending state and possible later rejection.

**Avoid this mistake:** Repeating the same read cannot close the gap between checking and consuming credit.

**Interviewer follow-ups:**

- What prevents two parallel orders from consuming the same available credit?
- Which direct active-instance consumer tests would you add?

**Strong answer criteria:**

- Protects the credit rule for all supported callers
- Handles unmanaged active writes correctly
- Recognizes that data can change between checking and using it

**Verification evidence:** Exercise draft activation and direct active writes, then run two competing transactions whose combined amount exceeds the limit.

**Read and verify this answer:**

- [SAP: Validations](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/171e26c36cca42699976887b4c8a83bf.html) - Compare validation triggers for active data and draft PREPARE in managed and unmanaged RAP. A check alone cannot reserve credit.

<details>
<summary>Visual: RAP buffer with a concrete value change</summary>

![RAP buffer with a concrete value change](../visuals/rap-buffer-example.svg)

During modification, the transactional view can show 120 EUR while saved data still shows 100 EUR.

**Explain it:** Why can a direct SQL read be the wrong way to read the BO during modification?

**Limit:** Simplified single-record example, not a promise about a particular SQL isolation level.

</details>

<details>
<summary>Visual: RAP hook responsibilities</summary>

![RAP hook responsibilities](../visuals/rap-hook-choices.svg)

Read each card as a separate design question; this is not an execution sequence.

**Explain it:** Where would you derive a total, reject an invalid input and implement Submit?

**Limit:** Check scenario and release support; do not rely on an undocumented ordering of independent hooks.

</details>

## SRAP-20 In a mass approval request, one instance fails. Must all other approvals be rolled back?

**Level:** Senior

**Short answer:** One FAILED entry during interaction identifies a rejected instance. The caller decides whether accepted changes may proceed. If save fails, the whole RAP transaction fails to commit. An OData $batch can contain several independent atomic groups.

**Reasoning and example:** A package of ten approvals must succeed together. If one fails during interaction, the external EML owner rolls back the pending changes. For independent approvals, use separate transaction boundaries and display each outcome.

Test the actual EML consumer and OData request layout. Within one changeset, a failure prevents all changes in that group from committing. Verify persistence in a fresh read.

**Avoid this mistake:** A successful interaction response is provisional. Neither the number of input rows nor the $batch envelope defines a single atomic unit.

**Interviewer follow-ups:**

- How does your answer change for separate atomicity groups?
- What must an external EML consumer do after a partial interaction failure?

**Strong answer criteria:**

- Identifies which changes must succeed together
- Distinguishes accepted changes from a successful save
- Matches transaction handling to the business requirement

**Verification evidence:** Send valid and invalid items together via EML and OData. Verify stored data after both commit and rollback.

**Read and verify this answer:**

- [SAP: Entity Manipulation Language](https://help.sap.com/docs/abap-cloud/abap-rap/entity-manipulation-language-eml) - Compare a single rejection in MODIFY ENTITIES with the scope of COMMIT ENTITIES. Which objects share the save?

<details>
<summary>Visual: OData batch envelope and atomic groups</summary>

![OData batch envelope and atomic groups](../visuals/odata-batch-envelope.svg)

The outer envelope reduces HTTP packaging overhead; it does not establish one universal database transaction.

**Explain it:** If a later independent group fails, must an earlier successful group be rolled back?

**Limit:** Conceptual grouping, not an exact multipart or JSON batch payload.

</details>

<details>
<summary>Visual: FAILED, REPORTED, and MAPPED in a worked create</summary>

![FAILED, REPORTED, and MAPPED in a worked create](../visuals/senior-response-channels.svg)

Three input identities produce separate rejection, message, and key-correlation information. A message on C3 does not itself reject that input, and assigned keys do not prove durable persistence.

**Explain it:** What must the consumer inspect after this interaction, and what happens if the later save fails?

**Limit:** Conceptual response contents, not executable EML. Available fields and correlation depend on the operation and BO; save and atomicity semantics must be tested separately.

</details>

## SRAP-21 Changing an item quantity updates the order total only on draft activation. Where should you look in RAP?

**Level:** Senior

**Short answer:** Read the header of the same draft immediately after changing the item. If the total is still old, check when the calculation runs and which data it reads. If the draft total is correct, check the side effect from item to header.

**Reasoning and example:** An order has two items, one unit each at 15 EUR. Change the first quantity to two. The draft should now total 45 EUR. A calculation that reads only active items could still return 30 EUR.

If the total is needed while editing, check the on modify determination and its quantity trigger. Read the current items through the business object. Test deleting an item as well as changing its quantity.

**Avoid this mistake:** An on save calculation alone can leave a draft total stale during editing. Adding COMMIT WORK inside the handler is not a valid fix.

**Interviewer follow-ups:**

- How do you prove which instance the calculation read?
- What should be reread when a draft item is deleted?

**Strong answer criteria:**

- Diagnoses backend state and client state separately
- Preserves transaction ownership
- Validates metadata against real consumer behavior

**Verification evidence:** Compare draft and active totals after editing the quantity, deleting an item and activating the draft. Check the header read in the browser.

**Read and verify this answer:**

- [SAP RAP side effects](https://help.sap.com/docs/abap-cloud/abap-rap/side-effects) - Identify the side-effect source and target for Quantity and Total. Check whether the UI requests the total again.

<details>
<summary>Visual: Side effects and stale UI diagnosis</summary>

![Side effects and stale UI diagnosis](../visuals/rap-side-effect-diagnosis.svg)

Use the observed backend value to choose the next debugging branch.

**Explain it:** What request proves that the consumer refreshed the calculated total?

**Limit:** Consumer and metadata support are release-dependent; a valid backend side effect is not proof that every client processes it.

</details>

## SRAP-22 Your team finds a useful SAP RAP base BO in ADT, but only a narrower BO interface is released. Which layer should your application consume?

**Level:** Senior

**Short answer:** Use the released business object interface within its permitted visibility. Check the exact fields, actions, associations and draft operations it exposes. For a missing operation, find another released API, request an extension or revise the process.

**Reasoning and example:** The base object has an Approve action, but the released interface allows only reading. A caller that updates the base table directly would bypass the operation's contract. Record the missing approval capability and find a supported alternative.

Review cross-component access, authorization and failure responses on the target release. A RAP BO interface exposes part of the underlying behavior. It is distinct from an ABAP Objects interface.

**Avoid this mistake:** ADT source visibility is no release contract. C1 for use does not grant C0 extension rights.

**Interviewer follow-ups:**

- What does the interface protect when the provider changes its persistence model?
- How would you handle a required operation absent from the released interface?

**Strong answer criteria:**

- Calls the released interface
- Separates permission to use from permission to extend
- Checks missing capabilities before implementing

**Verification evidence:** Record API State and visibility in the target system. Compile and test a client using only exposed fields, associations and operations.

**Read and verify this answer:**

- [SAP: Business object interface](https://help.sap.com/docs/ABAP_Cloud/abap-rap/business-object-interface) - Compare the fields and actions a BO interface exposes with those of the base BO. Which operations are released for your caller?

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

## SRAP-23 Two requests execute Submit for the same order, and one client retries after a timeout. How do you prevent duplicate business effects?

**Level:** Senior

**Short answer:** Protect the Submit transition with locks and version checks. Persist a scoped request identity together with the outcome and follow-up work. A retry should return the original result or a defined rejection without submitting twice.

**Reasoning and example:** Both calls read Open. Let only one commit the change to Submitted and the follow-up request. If its response is lost, the retry can find the recorded result and avoid creating a second task.

Scope an idempotency key to the operation, tenant and business context. Detect reuse with different input and set a retention period that covers expected retries.

**Avoid this mistake:** A disabled button, an in-memory flag or a request-local %cid cannot deduplicate later requests.

**Interviewer follow-ups:**

- What response should the retry receive if the first call committed but its response was lost?
- How do you handle the same idempotency key with different parameters?

**Strong answer criteria:**

- Coordinates state transition and concurrency
- Defines retry outcomes explicitly
- Prevents duplicate downstream effects durably

**Verification evidence:** Submit concurrently and retry after a lost response. Verify one status change and one downstream operation.

**Read and verify this answer:**

- [SAP: General RAP BO implementation contract](https://help.sap.com/docs/abap-cloud/abap-rap/general-rap-bo-implementation-contract) - Check the scope of %cid and %cid_ref. What would let the application recognize a retry in a new request?
- [SAP: Business events](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/0b925bc556d4491aad395b21ec2566ff.html) - Follow the event from producer to consumer. Where would you detect a second notification for the same submission?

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

## SRAP-24 A validation reports the right error once, but the message remains after correction or appears on the wrong child. How would you debug it?

**Level:** Senior

**Short answer:** Check %tky, %element, %path and %state_area. Verify that correction triggers validation for the right child and draft. Invalidate the previous state message before reporting current errors. Return FAILED as well as REPORTED when the change must be rejected.

**Reasoning and example:** Only item 2 has an invalid date. When its date changes, report the same key and state area without %msg to invalidate the old message. Add a new field message only if the date remains invalid.

Verify the parent path. Test invalid, valid and invalid values in sequence, then delete the child and try activation. Keep other state areas intact. Transition messages apply only to their operation.

**Avoid this mistake:** Clearing every message can hide unrelated errors. REPORTED alone cannot force a failed save.

**Interviewer follow-ups:**

- Which message should survive a round trip and which should not?
- How would you preserve an unrelated validation's error while clearing this one?

**Strong answer criteria:**

- Correlates messages to transactional identity and fields
- Manages state areas without erasing unrelated state
- Separates messaging from operation rejection

**Verification evidence:** Correct and reintroduce errors on two items. Test deletion and activation. Check message targets, removal of stale errors and rejection of invalid saves.

**Read and verify this answer:**

- [SAP RAP state messages](https://help.sap.com/docs/abap-cloud/abap-rap/state-messages) - Check how %state_area and the instance key identify the state messages to clear after correcting a child record.

<details>
<summary>Visual: RAP message lifecycle and correction</summary>

![RAP message lifecycle and correction](../visuals/rap-message-lifecycle.svg)

Follow the same child through an error and correction instead of treating a message as timeless text.

**Explain it:** Which identity and state area would you inspect when the old error remains?

**Limit:** Message lifetime and permitted state-message scenarios depend on active/draft and the supported operation contract.

</details>

## Official references

- [SAP: General RAP BO implementation contract](https://help.sap.com/docs/abap-cloud/abap-rap/general-rap-bo-implementation-contract)
- [SAP Learning on save options for managed RAP objects](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-data-access-in-managed-business-objects_e4707eaa-55bd-4e46-9b84-5c1f3946a9fd)
- [SAP: BAPI consumption, late numbering and save sequence](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-late-numbering-and-save-sequence?locale=en-US&state=PRODUCTION&version=sap_cross_product_abap)
- [SAP: Entity Manipulation Language](https://help.sap.com/docs/abap-cloud/abap-rap/entity-manipulation-language-eml)
- [SAP: Draft runtime](https://help.sap.com/docs/abap-cloud/abap-rap/draft-runtime)
- [SAP: Determinations](https://help.sap.com/docs/ABAP_Cloud/c22b59d4c9314104b4a448f3d30ee2e3/6edb0438d3e14d18b3c403c406fbe209.html?version=sap_btp)
- [SAP: Action definition](https://help.sap.com/docs/abap-cloud/abap-rap/action-definition)
- [SAP: Operation augmentation](https://help.sap.com/docs/abap-cloud/abap-rap/operation-augmentation)
- [SAP: Strict mode implementation requirements](https://help.sap.com/docs/abap-cloud/abap-rap/strict-mode-implementation-requirements)
- [SAP: Business object interface](https://help.sap.com/docs/ABAP_Cloud/abap-rap/business-object-interface)
- [SAP: Business events](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/0b925bc556d4491aad395b21ec2566ff.html)
- [SAP: Cleanup after early save failure](https://help.sap.com/docs/abap-cloud/abap-rap/f030096abe1d41f9ac7549f0290b9c09.html)
- [SAP RAP total ETag](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/f5e8548c241b43ab82bceec030b5dc9a.html)
- [SAP RAP operation prechecks](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/f6e3880b641649b1b8247486579a1c9b.html)
- [SAP RAP side effects](https://help.sap.com/docs/abap-cloud/abap-rap/side-effects)
- [SAP RAP state messages](https://help.sap.com/docs/abap-cloud/abap-rap/state-messages)
