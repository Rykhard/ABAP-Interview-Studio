# RAP foundations and transactions

Trace a change from the EML request through the transactional buffer to save. Identify who owns the commit and where rules can still reject the change.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## RAP-01 What are the building blocks of a RAP application?

**Level:** Core

**Short answer:** CDS models the business object. The behavior definition (BDEF) declares operations and rules. ABAP handlers in the behavior pool implement custom logic. Projections tailor the data and behavior to an app, the service definition selects entities, and the binding specifies the protocol.

**Reasoning and example:** For a purchase request, CDS links the header to its items. The BDEF declares Submit, the handler changes the status in the buffer, and the behavior projection exposes Submit. The service binding can make the request available over OData.

Managed RAP supplies standard create, read, update and delete handling. Check access control, operation authorizations and UI annotations separately. strict(2) checks modeling rules. You still need to verify API release contracts, user permissions and deployment.

**Avoid this mistake:** A binding alone does not publish an endpoint in every target system.

**Read and verify this answer:**

- [SAP Learning on behavior implementation options](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/exploring-behavior-implementation-options_a38086e6-cca8-4871-9dca-59b044aa9f0f) - Separate the operations declared in the BDEF from the work RAP performs and the code you supply in handlers.

<details>
<summary>Visual: RAP contract stack</summary>

![RAP contract stack](../visuals/rap-contract-stack.svg)

Read from the client down to storage, then explain what each artifact contributes.

**Explain it:** Where would you restrict the exposed operation set?

**Limit:** Conceptual layers; the exact artifact set depends on the scenario and release.

</details>

## RAP-02 How do you choose managed versus unmanaged RAP?

**Level:** Core

**Short answer:** Choose managed RAP for standard buffering and persistence. Use managed RAP with unmanaged save if only persistence needs custom code. Choose unmanaged RAP when you must also implement the interaction phase, including buffering. All three follow the RAP transaction rules.

**Reasoning and example:** For a new travel request, managed RAP handles table updates. If an existing API must write several related tables, keep managed interaction and use unmanaged save, provided the API can participate in the RAP transaction.

Check the API for internal commits, update tasks and locking. Calling it in a separate transaction means a local rollback cannot undo its independent commit.

**Avoid this mistake:** Even an unmanaged handler cannot issue COMMIT WORK or write active data during the interaction phase.

**Read and verify this answer:**

- [SAP Learning on behavior implementation options](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/exploring-behavior-implementation-options_a38086e6-cca8-4871-9dca-59b044aa9f0f) - For each implementation option, identify who maintains the buffer and who writes the database rows.

<details>
<summary>Visual: RAP implementation ownership matrix</summary>

![RAP implementation ownership matrix](../visuals/rap-save-ownership-matrix.svg)

Trace the same request through three implementation choices and name the owner of each responsibility.

**Explain it:** Which part stays managed when only the save implementation is replaced?

**Limit:** Conceptual comparison; specific saver variants and failure support depend on release and scenario.

</details>

## RAP-03 What is the transactional buffer?

**Level:** Core

**Short answer:** The transactional buffer holds the current state of a business object, including unsaved changes. READ ENTITIES sees that state. A database SELECT can still return the old value. Managed RAP maintains the buffer for you. In unmanaged RAP you maintain it.

**Reasoning and example:** The saved quantity is 2. A user changes it to 5. To recalculate the total before saving, read the item through EML in the same transaction. Using the database value would understate the total.

**Avoid this mistake:** A draft has separate persistent storage so editing can continue across requests. The transaction buffer alone cannot do that.

**Read and verify this answer:**

- [SAP Learning on EML and transaction ownership](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-to-access-business-objects_c1029021-7d35-429d-96f9-ee6735fe47d5) - Follow one change from MODIFY ENTITIES to COMMIT ENTITIES. Where does it live between those calls?

<details>
<summary>Visual: RAP buffer with a concrete value change</summary>

![RAP buffer with a concrete value change](../visuals/rap-buffer-example.svg)

During modification, the transactional view can show 120 EUR while saved data still shows 100 EUR.

**Explain it:** Why can a direct SQL read be the wrong way to read the BO during modification?

**Limit:** Simplified single-record example, not a promise about a particular SQL isolation level.

</details>

<details>
<summary>Visual: Three storage lifetimes: an illustrated analogy</summary>

![Three storage lifetimes: an illustrated analogy](../visuals/draft-storage-illustration.png)

The desk represents the current transactional buffer; the draft cabinet represents persistent work across requests; the shared archive represents saved active data.

**Explain it:** Which of the three can survive several HTTP requests without becoming active business data?

**Limit:** An analogy, not literal SAP storage architecture or a mandatory three-stage pipeline. A new draft may have no active instance. Active business records may still be updated.

</details>

## RAP-04 Where may COMMIT ENTITIES be called?

**Level:** Core

**Short answer:** An external ABAP consumer that owns the transaction can call COMMIT ENTITIES. In an OData request, RAP controls the save. A handler or saver must never call COMMIT ENTITIES or COMMIT WORK, even indirectly through another method.

**Reasoning and example:** A standalone report creates a request and its items. It checks FAILED and REPORTED from MODIFY ENTITIES. If the change is complete, it calls COMMIT ENTITIES, captures sy-subrc immediately and checks the save responses too.

Inside a RAP action, make only the permitted changes and return the operation response. The framework must still process other rules and save all participating objects together.

**Avoid this mistake:** A successful MODIFY ENTITIES only confirms the interaction step. Save can still fail.

**Read and verify this answer:**

- [SAP Learning on EML and transaction ownership](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-to-access-business-objects_c1029021-7d35-429d-96f9-ee6735fe47d5) - Find where the external EML caller checks the response before requesting a save.
- [SAP RAP BO contract](https://help.sap.com/docs/abap-cloud/abap-rap/rap-business-object-contract) - Use the contract to distinguish the transaction owner’s responsibilities from those of a behavior implementation.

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

## RAP-05 What are the steps of the RAP save sequence, and where is the point of no return?

**Level:** Advanced

**Short answer:** FINALIZE completes calculations. Once every participating object passes CHECK_BEFORE_SAVE, RAP crosses the point of no return for ordinary business errors. ADJUST_NUMBERS assigns late keys if needed, SAVE writes the changes, and CLEANUP clears transaction state.

**Reasoning and example:** 1. FINALIZE - Finish calculations, such as the order total. Managed objects use on-save determinations. Unmanaged objects implement the saver method. This is the last phase for permitted changes to the transactional buffer. Ordinary EML modifications after it cause a runtime error.

2. CHECK_BEFORE_SAVE - Check the final state. A managed object uses validations. An unmanaged object implements the saver check. A failure in any participating object stops the save before late numbering and persistence.

3. ADJUST_NUMBERS - Assign final keys for late numbering. Early numbering has already supplied the key. A final key alone does not prove a successful database commit.

4. SAVE - Write the data. In managed RAP, additional save uses save_modified to supplement framework persistence. Unmanaged save uses save_modified to replace it for the affected entity. A fully unmanaged object implements save in its saver class.

5. CLEANUP - Clear transaction-local state when the unit of work ends, including after rollback. CLEANUP_FINALIZE is a separate hook for failure in FINALIZE or CHECK_BEFORE_SAVE. It can undo finalization work while keeping the user's changes available for correction.

Two items cost 40 and 60. FINALIZE calculates 100. An invalid delivery date stops CHECK_BEFORE_SAVE, so the order gets no late number and no data is saved. After correction it can receive number 4711 and be saved.

A technical failure is still possible after the point of no return. SAP supports CL_ABAP_BEHAVIOR_SAVER_FAILED in specific scenarios such as certain BAPI integrations. Verify the exact release and contract. The transaction owner handles the commit.

**Avoid this mistake:** Keep routine validation before the point of no return. CLEANUP_FINALIZE is for early failure, whereas CLEANUP runs when the transaction ends.

**Read and verify this answer:**

- [SAP: Save Sequence Runtime](https://help.sap.com/docs/abap-cloud/abap-rap/save-sequence-runtime) - Trace the save sequence. When can RAP still change the buffer, and which failures can it handle before the point of no return?
- [SAP: Save options](https://help.sap.com/docs/abap-cloud/abap-rap/save) - Managed persistence, additional save and replacement persistence are different choices.
- [SAP: Implementing Additional Save](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-additional-save) - The save_modified hook supplements managed persistence and receives change information.
- [SAP: TYPE REQUEST FOR](https://help.sap.com/docs/abap-cloud/abap-keyword/type-request-for) - Both managed BO save extensions use save_modified with create, update and delete inputs.
- [SAP: CLEANUP_FINALIZE](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/f030096abe1d41f9ac7549f0290b9c09.html?locale=en-US) - Compare CLEANUP_FINALIZE after early failure with buffer cleanup at the end of the transaction.
- [SAP: BAPI integration and late numbering](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-late-numbering-and-save-sequence?locale=en-US&state=PRODUCTION&version=sap_cross_product_abap) - Special BAPI integration can need a failure-capable saver. Verify product and release support.

<details>
<summary>Visual: RAP save sequence and early failure path</summary>

![RAP save sequence and early failure path](../visuals/rap-save-sequence.svg)

Follow one order from total calculation to buffer cleanup. The orange branch stops a rejected save before late numbering and persistence.

**Explain it:** Where is the last buffer-change phase, and when is the point of no return reached?

**Limit:** Simplified phase flow, not a trace of every runtime call. Managed and unmanaged implementation hooks differ; special late-failure support is scenario- and release-dependent.

</details>

<details>
<summary>Visual: Save options: who writes the data and which method runs?</summary>

![Save options: who writes the data and which method runs?](../visuals/rap-save-methods.svg)

Compare four persistence choices. Both save extensions of managed BOs use save_modified; a fully unmanaged BO uses save.

**Explain it:** Why is with unmanaged save not the same implementation as a fully unmanaged BO?

**Limit:** Conceptual ownership comparison. The complete BDEF, change-image options and saver signatures depend on the scenario and release.

</details>

## RAP-06 When do you use a determination, validation, action or precheck?

**Level:** Core

**Short answer:** A determination derives values automatically. A validation rejects inconsistent state before save. An action performs a business operation the caller explicitly requests. A precheck can reject a proposed change before it enters the transactional buffer.

**Reasoning and example:** A determination sets the default currency. A validation rejects an end date before the start date. Submit is an action. A precheck can reject a change to a sales organization the user cannot access.

In unmanaged RAP, declared determinations and validations apply to draft instances. Handle active changes in the relevant operation handlers and check consistency in the saver.

**Avoid this mistake:** A validation reports an inconsistency. It must leave the business data unchanged.

**Read and verify this answer:**

- [SAP Learning on numbering and determinations](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/setting-values-using-numbering-and-determinations_c1ce1bc2-de83-44e6-9579-4644ab239444) - In determineStatus, identify the trigger and the initial status it supplies for a new trip.
- [SAP RAP determinations and unmanaged scope](https://help.sap.com/docs/abap-cloud/abap-rap/determinations) - Check when a determination can run and which instances it can handle in unmanaged RAP.

<details>
<summary>Visual: RAP hook responsibilities</summary>

![RAP hook responsibilities](../visuals/rap-hook-choices.svg)

Read each card as a separate design question; this is not an execution sequence.

**Explain it:** Where would you derive a total, reject an invalid input and implement Submit?

**Limit:** Check scenario and release support; do not rely on an undocumented ordering of independent hooks.

</details>

## RAP-07 How do FAILED, REPORTED and MAPPED differ?

**Level:** Core

**Short answer:** FAILED identifies a rejected instance or operation. REPORTED carries messages and can point to the affected field. MAPPED links a create request to the assigned identity, which can still be preliminary with late numbering.

**Reasoning and example:** Two requests are being saved. One has an invalid delivery date. The validation puts its key in FAILED and a message linked to the date field in REPORTED. A single rejected request can block the whole save.

For a successful create, use MAPPED to find the new identity by %cid. Only use the parameters that the operation exposes. A determination has no FAILED parameter.

**Avoid this mistake:** An error message in REPORTED alone does not reject the operation.

**Read and verify this answer:**

- [SAP Learning on EML and transaction ownership](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-to-access-business-objects_c1029021-7d35-429d-96f9-ee6735fe47d5) - Compare the three EML response structures. Which one links a new instance’s %cid to its assigned key?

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

## RAP-08 What is EML and when do you use it instead of SQL?

**Level:** Core

**Short answer:** Entity Manipulation Language (EML) lets ABAP use RAP business operations. READ ENTITIES sees transaction state and MODIFY ENTITIES requests changes or actions. Use SQL for database queries. Direct SQL updates bypass the object's behavior.

**Reasoning and example:** To submit an expense request, a background program calls Submit through EML. Updating the status column directly could skip the action's checks, authorization and locking. The program checks both the action response and the eventual save result.

Use a suitable list query for filtering, ordering and paging. An EML read normally starts from known keys or follows an association. It serves a different purpose from an OData list query with $filter and $orderby.

**Avoid this mistake:** A SELECT can miss a change still in the RAP transactional buffer. Use READ ENTITIES if the next step depends on that change.

**Read and verify this answer:**

- [SAP Learning on EML and transaction ownership](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-to-access-business-objects_c1029021-7d35-429d-96f9-ee6735fe47d5) - Compare READ ENTITIES with the variants of MODIFY ENTITIES. Identify which business operation each call requests.

<details>
<summary>Visual: RAP buffer with a concrete value change</summary>

![RAP buffer with a concrete value change](../visuals/rap-buffer-example.svg)

During modification, the transactional view can show 120 EUR while saved data still shows 100 EUR.

**Explain it:** Why can a direct SQL read be the wrong way to read the BO during modification?

**Limit:** Simplified single-record example, not a promise about a particular SQL isolation level.

</details>

## RAP-09 What does IN LOCAL MODE mean?

**Level:** Advanced

**Short answer:** A business object can use IN LOCAL MODE in its own behavior pool. Depending on the EML operation, this bypasses read access control, authorization, feature control or prechecks. The changes still belong to the same RAP transaction.

**Reasoning and example:** Users cannot edit the read-only request total. When an item changes, a determination inside the same business object recalculates the total and updates it with IN LOCAL MODE.

Keep authorization checks on the public operation. For extensions, check which operations on the original object are permitted. Transaction rules still apply, including the ban on a handler committing the changes.

**Avoid this mistake:** An external caller cannot use this addition to disable another object's checks.

**Read and verify this answer:**

- [SAP Learning on EML and transaction ownership](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-to-access-business-objects_c1029021-7d35-429d-96f9-ee6735fe47d5) - Distinguish an external EML call from a call inside a behavior pool. Check which context permits IN LOCAL MODE.

## RAP-10 What do %cid, %cid_ref, %tky and %pid mean?

**Level:** Core

**Short answer:** %cid labels a create request. %cid_ref points to that creation in the same request. %tky identifies the transactional instance, including draft context when relevant. %pid is a preliminary identifier used in late numbering.

**Reasoning and example:** Create a header with %cid = 'H1'. To create its items by association in the same request, set %cid_ref = 'H1'. The caller does not need to guess a future document number.

Keep the supplied %tky in handler responses. Rebuilding it from the document number alone can lose draft context. In ADJUST_NUMBERS, the saver maps the preliminary identity in %pre to the final %key.

**Avoid this mistake:** The t in %tky means transactional. Use %cid to correlate operations within one request.

**Read and verify this answer:**

- [SAP Learning on EML and transaction ownership](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-to-access-business-objects_c1029021-7d35-429d-96f9-ee6735fe47d5) - Trace %cid through creation, then look at the extra draft information carried in %tky.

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

- [SAP Learning on numbering and determinations](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/setting-values-using-numbering-and-determinations_c1ce1bc2-de83-44e6-9579-4644ab239444) - Compare when the final key becomes available in early and late numbering and who assigns it.
- [SAP RAP late-numbering mapping](https://help.sap.com/docs/abap-cloud/abap-rap/adjust-numbers) - Follow the mapping from the preliminary identity to the final key in ADJUST_NUMBERS.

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

- [SAP Learning on draft](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/understanding-the-draft-concept_c4fbd935-63a0-4250-bf14-d1f257ed4679) - Follow the draft through editing, activation and discard. Which changes survive a new request?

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

## RAP-13 Can you rely on determination and validation order?

**Level:** Advanced

**Short answer:** RAP defines processing phases, but independent determinations within a phase have no guaranteed order. Derive related values together or make their dependency explicit. Repeating a calculation on unchanged input should yield the same result.

**Reasoning and example:** If one determination converts prices and another adds them up, totals can be wrong when the second runs first. Compute both from current item values in one calculation.

Change the quantity twice, change the currency and repeat the same update. Verify the total and check that the rules do not keep triggering one another.

**Avoid this mistake:** Test the final state. A particular execution order observed in the debugger is no guarantee.

**Read and verify this answer:**

- [SAP RAP determinations and unmanaged scope](https://help.sap.com/docs/abap-cloud/abap-rap/determinations) - Check the trigger conditions and the ordering guarantees for independent determinations.

<details>
<summary>Visual: RAP hook responsibilities</summary>

![RAP hook responsibilities](../visuals/rap-hook-choices.svg)

Read each card as a separate design question; this is not an execution sequence.

**Explain it:** Where would you derive a total, reject an invalid input and implement Submit?

**Limit:** Check scenario and release support; do not rely on an undocumented ordering of independent hooks.

</details>

## RAP-14 How does persistent field mapping work?

**Level:** Core

**Short answer:** Mapping in the behavior definition connects a CDS element to its persistence field when their names differ. Managed RAP uses that mapping to store the value in the right column. It does not perform business calculations.

**Reasoning and example:** The entity exposes RequestUUID. The table stores request_uuid. The mapping entry RequestUUID = request_uuid connects them. A similar mapping for Amount stores the value without converting the currency.

Check the field names in each projection and use the BDEF-derived EML type for that operation.

**Avoid this mistake:** A field mapping cannot replace a join or a currency conversion.

**Read and verify this answer:**

- [SAP Learning on behavior implementation options](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/exploring-behavior-implementation-options_a38086e6-cca8-4871-9dca-59b044aa9f0f) - Identify the table that managed RAP writes to, then compare its column names with the CDS elements in your BDEF mapping.

<details>
<summary>Visual: RAP contract stack</summary>

![RAP contract stack](../visuals/rap-contract-stack.svg)

Read from the client down to storage, then explain what each artifact contributes.

**Explain it:** Where would you restrict the exposed operation set?

**Limit:** Conceptual layers; the exact artifact set depends on the scenario and release.

</details>

## RAP-15 Can you call a BAPI from RAP, and what happens if it executes COMMIT?

**Level:** Advanced

**Short answer:** You can reuse a BAPI if its writes, checks and locks fit the RAP phase and the target release allows it. A local COMMIT WORK or BAPI_TRANSACTION_COMMIT inside a handler or saver violates the RAP contract and can cause a runtime error.

**Reasoning and example:** An action buffers an update for a compatible BAPI. Check predictable errors before the point of no return. Call the BAPI at the documented save step and handle its responses. RAP performs the commit.

Check the language version, update tasks and internal commits. If a create BAPI supplies the final key, SAP documents late numbering with the call in ADJUST_NUMBERS. Check the release-specific failure contract. Enforce authorization in the RAP handler before using any supported context that disables a repeated check in save.

In managed RAP, save_modified replaces persistence for unmanaged save or supplements it for additional save. A fully unmanaged object uses save. If the BAPI must commit internally, choose a compatible API or separate the work and make its pending and failed states visible.

**Avoid this mistake:** Moving a commit into save_modified or hiding it in a wrapper does not make it legal. A separately committed remote call cannot be rolled back locally.

**Read and verify this answer:**

- [SAP BAPI consumption in RAP: late numbering and save sequence](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-late-numbering-and-save-sequence?locale=en-US) - Check where the BAPI obtains the final key and which save phase permits its database changes.
- [SAP BAPI consumption in RAP: Authorizations](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-authorizations) - If an authorization context suppresses a repeated check, verify where RAP must first check the user’s permissions.
- [SAP: RAP action with integrated BAPI business logic](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/implementing-rap-action-with-integrated-bapi-business-logic) - Compare what the action records with the work the BAPI performs during late save.
- [SAP exercise RAP640: implement unmanaged save](https://github.com/SAP-samples/abap-platform-rap640/blob/main/exercises/ex4/README.md) - Hands-on example of a managed BO with unmanaged save; inspect the prerequisites before adapting it.
- [SAP: Transaction Model for Developing BAPIs](https://help.sap.com/docs/PRODUCT_ID/fe1c8e016c551014ba0ec92da35a91ee/4d5b102ba1483d8fe10000000a42189e.html) - BAPIs generally leave transaction control to the caller; documented historical exceptions exist. Inspect the actual API.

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

<details>
<summary>Visual: Local and remote transaction boundaries</summary>

![Local and remote transaction boundaries](../visuals/remote-transaction-boundary.svg)

The remote commit belongs to another system, so local failure needs an explicit recovery strategy.

**Explain it:** What should happen if the remote side succeeds but the response is lost?

**Limit:** This explains distributed consistency, not a particular messaging product guarantee.

</details>

## RAP-16 How do you group a multi-select Fiori action into one changeset with InvocationGrouping?

**Level:** Advanced

**Short answer:** In supported Fiori elements versions, set invocationGrouping: #CHANGE_SET on the @UI.lineItem action. Selected rows then share an atomic changeset. With the default #ISOLATED, each can have its own changeset. Both forms can travel in a single HTTP $batch.

**Reasoning and example:** Approve orders A, B and C together. If B fails, a shared changeset should leave all three unchanged. With separate changesets A and C may succeed. Check the stored values after the request.

In the metadata extension, verify type: #FOR_ACTION and dataAction. In $metadata, find the InvocationGrouping property of UI.DataFieldForAction. Check that it specifies UI.OperationGroupingType/ChangeSet. Inspect the changeset boundaries inside $batch in the browser's Network tab.

Check the client and OData version. A freestyle SAPUI5 app controls request grouping through its OData model. The ABAP handler must support multiple keys regardless of how many times it runs.

**Avoid this mistake:** One $batch can contain several changesets. A local rollback cannot undo work already committed in another system.

**Read and verify this answer:**

- [SAP: UI.lineItem.invocationGrouping](https://help.sap.com/docs/abap-cloud/abap-keyword/ui-lineitem-invocationgrouping?locale=en-US) - Compare the InvocationGrouping values. How are multiple calls grouped if you omit the annotation?
- [SAPUI5: action invocation grouping](https://help.sap.com/docs/SAPUI5/fbdf2b2c05364a829185721c6ce5daa0/cbf16c599f2d4b8796e3702f7d4aae6c.html) - Distinguish a batch request from the changesets carried inside it.

## RAP-17 Do BRFplus, bgPF or bgRFC make an internally committing BAPI safe in RAP?

**Level:** Advanced

**Short answer:** BRFplus evaluates rules. A normal bgRFC unit forbids an internal COMMIT. Where supported, an uncontrolled bgPF operation can perform its own commit later, in a separate transaction. None makes an internally committing BAPI atomic with the original RAP save.

**Reasoning and example:** An order triggers slow follow-up work. Register it at the supported save step. After commit the job runs and the status changes from Pending to Completed or Failed. A failed job leaves the original order saved.

For uncontrolled operation, check IF_BGMC_OP_SINGLE_TX_UNCONTR and set_operation_tx_uncontrolled on your release. Intermediate commits can leave partial results. Provide monitoring, recovery and protection against duplicate processing on retry.

**Avoid this mistake:** A background commit never grants permission to commit in the original RAP handler or saver.

**Read and verify this answer:**

- [SAP: BRFplus business rules](https://help.sap.com/docs/SAP_S4HANA_CLOUD/8b78ae42ec1c4b75937806fcd4fd7d1c/9a6b67ce7c26446483af079719edf679.html) - BRFplus defines and evaluates business rules.
- [SAP: Background Processing Framework](https://help.sap.com/docs/SAP_S4HANA_CLOUD/6aa39f1ac05441e5a23f484f31e477e7/0ad13bd0fafb46f08d3f5174d5fd01f9.html) - bgPF supports reliable asynchronous processing on top of bgRFC.
- [SAP: CALL FUNCTION IN BACKGROUND UNIT](https://help.sap.com/doc/abapdocu_752_index_htm/7.52/en-US/abapcall_function_background_unit.htm) - Read transaction restrictions inside a bgRFC unit.
- [SAP: Controlled SAP LUW](https://help.sap.com/docs/abap-cloud/abap-concepts/controlled-sap-luw) - RAP uses the controlled transaction model. Check the chosen bgPF operation variant separately.
- [SAP: bgPF controlled and uncontrolled operation variants](https://help.sap.com/docs/ABAP_PLATFORM_NEW/8132142fd1a144a59303663a03a7c2d4/54886371defd410498df76d2c980c9ab.html) - The trace documentation lists both operation interfaces; use the target release documentation for their full contracts.
- [SAP sample: bgPF controlled and uncontrolled execution](https://github.com/SAP-samples/abap-platform-bgpf-appl-log-events-side-effects/blob/main/src/zbgpfcl_calc_inventory_006.clas.abap) - The sample distinguishes the operation interfaces and illustrates registration with set_operation_tx_uncontrolled. Verify the target release and error/retry contract.

## RAP-18 How do you enable and use create, update, and delete in managed RAP?

**Level:** Core

**Short answer:** Declare create, update and delete in the base behavior definition. Managed RAP supplies the standard implementation. Expose the permitted operations in the behavior projection for a service. EML or service calls first change the buffer, and save persists the changes.

**Reasoning and example:** For an order with managed UUID numbering, an external ABAP program checks FAILED and REPORTED after create. It gets OrderUUID from MAPPED, updates the comment and can read the pending value before committing.

The caller checks the separate result of COMMIT ENTITIES and handles failures. A pending delete is also subject to save. With OData, RAP manages the transaction. Handlers cannot commit independently.

**Avoid this mistake:** Managed CRUD still requires appropriate authorization, validation and save error handling.

**Read and verify this answer:**

- [SAP Learning: enable modifying operations](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-static-field-control-and-value-helps_dbbb2fb4-9b54-4ef4-b005-0fd77df63d30) - Compare update in the base behavior with use update in the projection. Which declaration makes the operation available to the service?

## RAP-19 How do an order and its items form one managed RAP business object?

**Level:** Core

**Short answer:** An order is the root and its items are composition children of the same business object. Define behavior for both, create items through the parent association, and model their lock and authorization dependencies. RAP can then save the order and its items together.

**Reasoning and example:** Create two items through Order._Items. To create their parent in the same request, link it with %cid and %cid_ref. Deleting the order in a standard managed composition also deletes its items.

Check that the composition, association to parent, behavior aliases and dependencies agree. In the service projection expose the child and redirect the relevant associations.

**Avoid this mistake:** An associated customer has an independent lifecycle and must survive deletion of the order.

**Read and verify this answer:**

- [SAP Learning: composite business objects](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-composite-business-objects_c0c2774a-cf71-454d-a9fb-d6aa7f971595) - Trace the composition tree from a single root to its child instances and locate each child’s link to its parent.

## RAP-20 A business object supports create or an action, but the service omits it. What do you check?

**Level:** Advanced

**Short answer:** Check the base definition and the behavior projection for use create or use action. Then inspect the exposed entity and the actual endpoint's $metadata. If the operation exists there, check feature control, permissions and UI annotations.

**Reasoning and example:** The base order supports create and Submit. An app projection reuses only update, so neither operation is available to that app. Expose the intended operations in the correct projection and check the active binding.

If Submit appears in metadata but is disabled for approved orders, check instance feature control. For HTTP 403, inspect the response for an authorization or CSRF error. Confirm the service version before refreshing cached metadata.

**Avoid this mistake:** Adding a button cannot expose a missing service operation.

**Read and verify this answer:**

- [SAP Learning: expose behavior in a service](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-compositions-in-odata-ui-services_a9693e2f-6d64-4a05-b0c2-003a30e836cf) - Check how the projection exposes the object hierarchy and which operations the service reuses.

## RAP-21 How do you read an order's items with EML, and what do RESULT and LINK contain?

**Level:** Advanced

**Short answer:** Pass the order keys to READ ENTITIES and specify the items association with BY. RESULT contains the requested item fields. LINK pairs each order key with its item keys. Check FAILED and REPORTED to distinguish an empty order from a failed read.

**Reasoning and example:** Order A has items A1 and A2. Order B has B1. RESULT contains three item rows. LINK relates A to A1 and A2, and B to B1. Use those pairs to group the rows by order.

Read by association follows the declared relationship and can include pending items in the same transaction. Retain the full %tky, including draft state. A direct SELECT can miss a newly buffered item.

**Avoid this mistake:** Use LINK to associate the rows. Response order is unreliable for matching parents and children.

**Read and verify this answer:**

- [SAP Learning: read by association and links](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-the-behavior-of-composite-business-objects_afecfad9-0dea-48ab-995b-7cdf5fd8d51c) - Compare item data in RESULT with the parent and child key pairs in LINK. When can you omit RESULT?

## RAP-22 Why does EML need derived types and %control instead of a database-table row?

**Level:** Core

**Short answer:** EML types are derived from the entity and its behavior for a particular operation. They include transactional identities and field flags. On update, %control distinguishes an omitted field from one explicitly cleared to its initial value.

**Reasoning and example:** The stored Comment is 'Rush'. Send an empty Comment with %control-Comment = if_abap_behv=>mk-on to clear it. If only another writable field is marked, the update omits Comment. An update with no marked non-key field is invalid. FIELDS sets the flags for the listed fields.

Use TYPE TABLE FOR UPDATE for input and TYPE TABLE FOR READ RESULT for read results. Carry %tky to preserve draft identity. Correlate creates with %cid. A database row alone lacks those operation-specific fields.

**Avoid this mistake:** Use the RAP marker if_abap_behv=>mk-on for %control. abap_true has a different type.

**Read and verify this answer:**

- [SAP Learning: EML derived types and flags](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-to-access-business-objects_c1029021-7d35-429d-96f9-ee6735fe47d5) - Inspect the derived update type. How do the flags in %control tell RAP which fields the caller supplied?
- [SAP: RAP implementation rules](https://help.sap.com/docs/abap-cloud/abap-keyword/rap-implementation-rules) - For each update, mark at least one non-key field in %control.

## RAP-23 What must change when a managed RAP BO becomes draft-enabled?

**Level:** Advanced

**Short answer:** Enable draft in the base behavior and reuse it in the projection. Provide draft tables, administrative fields, draft actions and draft-aware associations. Configure lock dependencies, entity ETags and the root total ETag. Include the relevant validations in Prepare.

**Reasoning and example:** Edit an order and add an item. Reopen the app and check that both edits survive in the draft while the active order stays unchanged. Test Discard and Activate separately.

Generate draft tables from the actual entity definitions. Check REPORTED from PREPARE for transition messages. To retrieve state messages, read the same draft with READ ENTITIES and inspect REPORTED. Test a concurrent active change after lock expiry and verify draft and active keys in EML.

**Avoid this mistake:** Saving a draft and activating the business object are separate operations.

**Read and verify this answer:**

- [SAP Learning: draft behavior implementation](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-the-behavior-of-draft-enabled-business-objects_cc0f5748-3254-47bb-95d3-33834ed804e5) - Trace the Save and Discard Draft paths in Fiori elements. When do PREPARE and ACTIVATE run?

## RAP-24 What is a determine action, and how does it differ from a determination or ordinary action?

**Level:** Advanced

**Short answer:** A determination derives values when triggered. An ordinary action implements an explicit business operation. A determine action lets the consumer request a group of existing on-save determinations and validations before saving. Managed RAP reuses those rules without a separate action handler.

**Reasoning and example:** After a date change, a supported client can request a determine action to check the delivery date and show feedback immediately. Prepare is the draft-specific determine action used before activation.

Check trigger conditions, execution optimizations and any applicable always setting. Determinations run before validations. Within either group, declaration order does not guarantee execution order. Check projection support and the consumer configuration.

**Avoid this mistake:** Early feedback does not commit the data or remove the need for final consistency checks.

**Read and verify this answer:**

- [SAP Learning: determine actions](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-determine-actions-and-side-effect_bf4c0c52-03b0-45bc-9fa6-a0bfa112fb7f) - Check which rules a determine action can group and why on modify determinations are excluded.

## Official references

- [SAP Learning on behavior implementation options](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/exploring-behavior-implementation-options_a38086e6-cca8-4871-9dca-59b044aa9f0f)
- [SAP Learning on EML and transaction ownership](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-to-access-business-objects_c1029021-7d35-429d-96f9-ee6735fe47d5)
- [SAP Learning on numbering and determinations](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/setting-values-using-numbering-and-determinations_c1ce1bc2-de83-44e6-9579-4644ab239444)
- [SAP Learning on draft](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/understanding-the-draft-concept_c4fbd935-63a0-4250-bf14-d1f257ed4679)
- [SAP RAP BO contract](https://help.sap.com/docs/abap-cloud/abap-rap/rap-business-object-contract)
- [SAP RAP determinations and unmanaged scope](https://help.sap.com/docs/abap-cloud/abap-rap/determinations)
- [SAP RAP late-numbering mapping](https://help.sap.com/docs/abap-cloud/abap-rap/adjust-numbers)
- [SAP BAPI consumption in RAP: late numbering and save sequence](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-late-numbering-and-save-sequence?locale=en-US)
- [SAP: RAP implementation rules](https://help.sap.com/docs/abap-cloud/abap-keyword/rap-implementation-rules)
