# RAP service design and advanced behavior

Work through stale edits, permissions, actions, query providers and service delivery. Check release-dependent behavior in the target ABAP and SAPUI5 versions.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## ADV-01 How do pessimistic locks and ETags complement each other?

**Level:** Core

**Short answer:** A pessimistic lock prevents conflicting changes while it is held. An entity ETag detects a stale update when the client sends If-Match. The root total ETag helps detect changes to active data when a draft resumes after its exclusive lock expires.

**Reasoning and example:** Ana and Ben both read order 4704 at version V1. Ana saves a new quantity and the version becomes V2. Ben submits his change with If-Match V1. The service rejects the stale write, so he must reread the order.

Test a stale entity update separately from draft Resume. After the draft lock expires, change an active child and check that the root total ETag reflects that change.

**Avoid this mistake:** An ETag detects a version conflict. It never reserves the record or records a change history.

**Read and verify this answer:**

- [SAP draft concept](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/understanding-the-draft-concept_c4fbd935-63a0-4250-bf14-d1f257ed4679) - Compare the entity ETag with the total ETag. Which one helps detect a change after the draft lock expires?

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

For authorization master ( global, instance ), get_global_authorizations receives requested_authorizations. get_instance_authorizations also receives keys and returns decisions by %tky. In AUTHORITY-CHECK, ID 'BUKRS' DUMMY skips that field. Use the actual company code when the check depends on it.

Test creation and updates with forbidden values through the service. Separately test an authorized user editing a closed project. Feature control can disable that operation for business reasons.

**Avoid this mistake:** A disabled button cannot protect a direct service call from an unauthorized user.

**Read and verify this answer:**

- [SAP: Authorization definition and prechecks](https://help.sap.com/docs/abap-cloud/abap-rap/2a26db5640364b46b843dca786c495d1.html?version=s4_hana) - Global checks are independent of an instance; instance checks use existing instance data; prechecks inspect incoming values.
- [SAP Learning: implementing authority checks](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks_dbd02628-5e35-42c0-85bb-17fabfd24b5d) - Use CDS access control for reads and RAP authorization for operations. Instance checks do not replace a check of new input values.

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

## ADV-03 What does authorization none on an action mean?

**Level:** Advanced

**Short answer:** Where supported, authorization: none exempts this action from RAP operation authorization. The service can still require authentication, and a called API may enforce its own permissions. Verify that every intended service user may perform this action.

**Reasoning and example:** A service lets every signed-in user preview a calculation on their own input. That might justify an exemption. Approving a purchase order would require a separate permission decision.

Test as someone who can access the service but cannot approve an order. For static actions, check the global authorization requirement and the exact behavior syntax on the target release.

**Avoid this mistake:** Do not remove the authorization check just to make a failing request succeed.

**Read and verify this answer:**

- [SAP Learning on authorization](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks_dbd02628-5e35-42c0-85bb-17fabfd24b5d) - Review the usual authorization checks for operations before deciding whether an action can safely skip them.
- [SAP RAP action authorization](https://help.sap.com/docs/abap-cloud/abap-keyword/ABENBDL_ACTION_NONFACTORY.html) - Check the supported authorization options for instance and static actions.

<details>
<summary>Visual: Identity, authorization and feature control</summary>

![Identity, authorization and feature control](../visuals/security-three-gates.svg)

Treat identity, business permission and contextual availability as separate checks.

**Explain it:** If Submit is disabled in Fiori, what happens when someone calls the service directly?

**Limit:** Static operation characteristics differ from dynamic instance/global feature checks.

</details>

## ADV-04 How do instance, static and factory actions differ in RAP?

**Level:** Core

**Short answer:** Instance and static describe how an action is called. An instance action needs an existing record. A static action does not. A factory action creates instances and returns their identities in MAPPED. It can be instance-bound or static.

**Reasoning and example:** Approve acts on an existing request. CopyRequest is an instance factory action if it creates a copy from that request. CreateFromTemplate can be a static factory action if its parameters are enough to create the new request.

**Avoid this mistake:** Returning $self from an ordinary action does not make it a factory action. Follow the generated handler signature.

**Read and verify this answer:**

- [SAP action definitions](https://help.sap.com/docs/abap-cloud/abap-rap/action-definition) - Compare the instance and static factory examples. Find where MAPPED links the new instance to the request.

<details>
<summary>Visual: RAP hook responsibilities</summary>

![RAP hook responsibilities](../visuals/rap-hook-choices.svg)

Read each card as a separate design question; this is not an execution sequence.

**Explain it:** Where would you derive a total, reject an invalid input and implement Submit?

**Limit:** Check scenario and release support; do not rely on an undocumented ordering of independent hooks.

</details>

## ADV-05 How do action parameters and results work?

**Level:** Advanced

**Short answer:** The behavior definition declares the action's parameters, result type and cardinality. A CDS abstract entity can describe structured input. The handler processes each requested key and fills the declared result for successful calls, reporting failures and messages separately.

**Reasoning and example:** Submit accepts an approval comment and returns result [1] $self. For each successful source instance, identify that instance in the result and put the returned entity data in %param. Updating the status alone will not populate the result.

Test missing or invalid parameters and a mixed set of keys. A parameter dialog depends on the client and metadata. A returned result does not prove that the later save succeeded.

**Avoid this mistake:** The abstract entity defines the input shape. The action belongs in the BDEF.

**Read and verify this answer:**

- [SAP action definitions](https://help.sap.com/docs/abap-cloud/abap-rap/action-definition) - Find the input parameter and optional result declaration for an ordinary action. What limits the number of results?

<details>
<summary>Visual: RAP hook responsibilities</summary>

![RAP hook responsibilities](../visuals/rap-hook-choices.svg)

Read each card as a separate design question; this is not an execution sequence.

**Explain it:** Where would you derive a total, reject an invalid input and implement Submit?

**Limit:** Check scenario and release support; do not rely on an undocumented ordering of independent hooks.

</details>

## ADV-06 What is augmentation and how does it differ from additional save?

**Level:** Advanced

**Short answer:** Augmentation adds fields or related operations to a projection request before the base object processes it. It must leave the caller's supplied fields intact. Additional save runs during managed persistence and can write extra data in the same transaction.

**Reasoning and example:** A create request from a sales app omits the channel. Augmentation can supply a default channel for that projection. Recording the saved change in an audit table is a separate task for additional save.

With MODIFY AUGMENTING ENTITIES, set %control only for added fields. Never flag the same field of the same instance in both the original and the augmenting request. Keep shared business rules in the underlying object.

**Avoid this mistake:** Augmentation does not automatically persist a virtual UI field.

**Read and verify this answer:**

- [SAP operation augmentation](https://help.sap.com/docs/abap-cloud/abap-rap/operation-augmentation) - Trace how a projection adds data to a request before the base object processes it.
- [SAP RAP implementation rules](https://help.sap.com/docs/abap-cloud/abap-keyword/rap-implementation-rules) - Check the %control restrictions on augmenting an input field.

<details>
<summary>Visual: Augmentation versus additional save</summary>

![Augmentation versus additional save](../visuals/rap-augmentation-additional-save.svg)

Locate the input transformation and persistence supplement on the same conceptual timeline.

**Explain it:** Why would writing an audit row not make augmentation the right save hook?

**Limit:** The arrow is conceptual; availability, supported fields and trigger details depend on the target RAP release.

</details>

## ADV-07 What does a RAP side effect declare, and where do you expose it?

**Level:** Advanced

**Short answer:** A side effect connects a trigger, such as a changed field, to a target that a supporting client should refresh. Define the dependency in the base behavior and expose it with use side effects in the projection behavior.

**Reasoning and example:** In a draft order, changing the item quantity affects the total on the header. The item is the source. The target is the total reached through the association to the header. The backend calculation still needs its own trigger.

Depending on the release and client, targets can also include messages or permissions. Check the service metadata and the request made after the change.

**Avoid this mistake:** A side effect alone never calculates a total. A client calling the API directly may also omit the follow-up read.

**Read and verify this answer:**

- [SAP RAP side effects](https://help.sap.com/docs/abap-cloud/abap-rap/side-effects) - Check which field change or action triggers a refresh and what should be reread. Verify that the actual UI supports it.

<details>
<summary>Visual: Side effects and stale UI diagnosis</summary>

![Side effects and stale UI diagnosis](../visuals/rap-side-effect-diagnosis.svg)

Use the observed backend value to choose the next debugging branch.

**Explain it:** What request proves that the consumer refreshed the calculated total?

**Limit:** Consumer and metadata support are release-dependent; a valid backend side effect is not proof that every client processes it.

</details>

## ADV-08 How do state messages differ from transition messages?

**Level:** Advanced

**Short answer:** A state message belongs to an instance's current data. In draft it can persist across requests. A transition message belongs to a particular operation. When you revalidate, invalidate the old state area and report only errors that still apply.

**Reasoning and example:** A draft lacks a delivery date. Report the problem on that field with %state_area. After correction, return the same instance and area without %msg to invalidate the old message. A one-time submission confirmation is a transition message.

Bind messages to the right %tky, field and path. Test correction, repeat validation and a fresh draft read to make sure old errors disappear.

**Avoid this mistake:** For a rejecting validation, return the instance in FAILED as well as a message in REPORTED.

**Read and verify this answer:**

- [SAP RAP state messages](https://help.sap.com/docs/abap-cloud/abap-rap/state-messages) - Compare messages about the current object state with messages about one operation. Check which instance each message belongs to and how old state messages are cleared.

<details>
<summary>Visual: Draft lifecycle</summary>

![Draft lifecycle](../visuals/draft-lifecycle.svg)

Follow edit, activate and discard for an existing active object, then explain how a new-object draft differs.

**Explain it:** What remains after discarding an edit draft? What if activation fails?

**Limit:** Schematic state transitions; draft actions and supported flows depend on the BO and consumer.

</details>

<details>
<summary>Visual: RAP message lifecycle and correction</summary>

![RAP message lifecycle and correction](../visuals/rap-message-lifecycle.svg)

Follow the same child through an error and correction instead of treating a message as timeless text.

**Explain it:** Which identity and state area would you inspect when the old error remains?

**Limit:** Message lifetime and permitted state-message scenarios depend on active/draft and the supported operation contract.

</details>

## ADV-09 How do a service definition and a binding differ? When do you choose UI or Web API?

**Level:** Core

**Short answer:** The service definition selects the entities and their exposed names. The binding selects the protocol and service type. Use a UI binding for a Fiori elements app and a Web API binding for programmatic integration. Publication and access setup are separate steps.

**Reasoning and example:** An order list needs UI metadata for Fiori elements. A partner system needs a stable order API. Check the relevant OData binding, $metadata and operations separately for each consumer.

An ADT preview only tests the development endpoint. Verify deployment, communication setup, authentication and permissions with the actual consumer in the target system.

**Avoid this mistake:** @VDM.viewType: #COMPOSITE classifies the model. It neither creates nor activates a binding.

**Read and verify this answer:**

- [SAP service binding documentation](https://help.sap.com/docs/abap-cloud/abap-rap/service-binding) - Compare UI and Web API bindings for the same service definition. Which settings select the protocol and service type?

<details>
<summary>Visual: RAP contract stack</summary>

![RAP contract stack](../visuals/rap-contract-stack.svg)

Read from the client down to storage, then explain what each artifact contributes.

**Explain it:** Where would you restrict the exposed operation set?

**Limit:** Conceptual layers; the exact artifact set depends on the scenario and release.

</details>

## ADV-10 What must a custom query provider implement?

**Level:** Advanced

**Short answer:** A custom query provider enforces access rules and handles filters, selected fields, sorting, paging and counts. Count authorized, filtered rows before paging. Handle count-only requests independently. Use a unique tie-breaker for stable ordering and distinguish a zero page size from PAGE_SIZE_UNLIMITED.

**Reasoning and example:** Of 12 orders, four pass permissions and filters. In CreatedAt and OrderID order they are 101, 104, 108 and 110. Skipping one and taking two returns 104 and 108. The total is still 4.

In IF_RAP_QUERY_PROVIDER, check data and count requests independently. A page size of 0 requests no rows. Compare explicitly with IF_RAP_QUERY_PAGING=>PAGE_SIZE_UNLIMITED. With a remote source, also handle its paging limits and errors.

**Avoid this mistake:** If a filter is unsupported, report it explicitly. Silently ignoring it gives a plausible but incorrect list.

**Read and verify this answer:**

- [SAP: Implementing an Unmanaged Query](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-unmanaged-query) - Check which filters, sorting and field selections the provider supports. Test bulk reads and caching for correctness, access and speed.
- [SAP: Requesting and Setting Data or Count](https://help.sap.com/docs/abap-cloud/abap-rap/requesting-and-setting-data-or-count-in-unmanaged-query) - Handle requests for rows and requests for a count independently. Apply the same permissions and filters to both, and test a request that asks only for the count.
- [SAP: Interface IF_RAP_QUERY_PAGING](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/c9e191cc92e54ca2bfec677037780c03.html?locale=en-us) - Check offset, zero rows requested, and PAGE_SIZE_UNLIMITED separately. This interface does not by itself freeze the dataset across several requests.

<details>
<summary>Visual: Filtering, paging and total count</summary>

![Filtering, paging and total count](../visuals/query-page-count.svg)

Count and paging answer different questions. Stable ordering matters when the client requests successive pages.

**Explain it:** For this example, what count belongs beside a page of five records?

**Limit:** Provider-side execution order may be optimized while preserving request semantics.

</details>

## ADV-11 When can a RAP business object raise an event, and how does that differ from RAISE EVENT?

**Level:** Advanced

**Short answer:** Declare the event in the behavior definition. Raise it with RAISE ENTITY EVENT in the late save phase. A managed BO can use save_modified with additional save. An ABAP Objects event calls registered handlers synchronously in the current session.

**Reasoning and example:** An approval request should trigger a task only after a successful submission. Pass the affected key and any declared event parameters from the saver. Do not notify the remote workflow from the action handler while the transaction can still fail.

For remote consumption, check the event binding and delivery channel. A consumer needs a way to distinguish a repeated delivery from a new submission for the same request.

**Avoid this mistake:** Reaching the saver does not prove a remote consumer processed the event. Check delivery and business processing separately.

**Read and verify this answer:**

- [SAP: Develop Business Events](https://help.sap.com/docs/btp/fc4c71aa50014fd1b43721701471913d/e23776500eb8463f957134e682b76fba.html?version=202310.002) - Check how the target release defines, publishes, and consumes RAP events. Verify the messaging infrastructure and its delivery and retry guarantees separately.
- [SAP ABAP keyword documentation for RAISE ENTITY EVENT](https://help.sap.com/docs/abap-cloud/abap-keywords/raise-entity-event) - Check the permitted save phase, the instance key and the managed example in save_modified.

<details>
<summary>Visual: Duplicate events and stale approvals</summary>

![Duplicate events and stale approvals](../visuals/event-idempotency.svg)

The event identity and current business state decide whether to apply, ignore or reject the request.

**Explain it:** Two consumers process the same event simultaneously: what prevents a double effect?

**Limit:** Exact transactional deduplication mechanisms depend on the chosen infrastructure.

</details>

## ADV-12 How do you extend an existing RAP BO safely?

**Level:** Advanced

**Short answer:** Verify the extension points released for this object in the target version. For a stored field, trace it through persistence, CDS, behavior, projection, service and UI metadata. Test permissions and compatibility with existing consumers.

**Reasoning and example:** A request needs an Approval Reference field. Check that the object supports a stored extension field, service exposure and any required validation. Enter a value, save, reopen and read it back through the service.

Test invalid input, a restricted user and an older consumer that omits the new field.

**Avoid this mistake:** Permission to extend a CDS entity does not guarantee that its behavior or service supports the same extension.

**Read and verify this answer:**

- [SAP: RAP Extensibility Enablement](https://help.sap.com/docs/ABAP_Cloud/abap-rap/rap-extensibility-enablement) - Check that each layer you need to change is explicitly enabled and released for that kind of extension on the target release.

## ADV-13 How do static and dynamic feature controls differ?

**Level:** Advanced

**Short answer:** Static field rules such as readonly are fixed in the behavior definition. Dynamic feature control evaluates availability at runtime. Choose global or instance control per operation and check user permissions separately.

**Reasoning and example:** A generated UUID is always read-only. An order description is editable while the order is open. Use instance feature control to make it read-only after approval.

With readonly:update alone, an external EML CREATE can supply CustomerID, but an external UPDATE cannot change it. SAP Fiori also treats this field as noneditable during creation. For required input during creation only, combine mandatory:create with readonly:update.

Test an empty value, a valid create and a later change through both channels. In a draft, check whether the field is locked after the first value. Validate business rules on the server.

**Avoid this mistake:** An accepted EML CREATE says nothing about whether the Fiori screen lets a user enter the same value.

**Read and verify this answer:**

- [SAP feature control](https://help.sap.com/docs/abap-cloud/abap-rap/feature-control) - Compare fixed BDEF restrictions with availability calculated for an operation globally or per instance.
- [SAP on static and instance feature control](https://help.sap.com/docs/abap-cloud/abap-rap/instance-feature-control) - Compare external EML requests with Fiori input for readonly:update alone and with mandatory:create.

<details>
<summary>Visual: Identity, authorization and feature control</summary>

![Identity, authorization and feature control](../visuals/security-three-gates.svg)

Treat identity, business permission and contextual availability as separate checks.

**Explain it:** If Submit is disabled in Fiori, what happens when someone calls the service directly?

**Limit:** Static operation characteristics differ from dynamic instance/global feature checks.

</details>

## ADV-14 What is a normal RAP function, and when should you use it instead of an action?

**Level:** Advanced

**Short answer:** A RAP function reads or calculates a result in a FOR READ handler. It must leave the buffer unchanged and cannot trigger business side effects. Choose an action when the caller wants a state change, such as approving an order.

**Reasoning and example:** PreviewTotal reads a quantity of 3 and a unit price of 10 through EML and returns 30. After a pending quantity change to 4, the next call returns 40 without saving the order.

For an instance function, associate the returned %param with the input %tky. For rejected inputs, map the identifier, cause and function marker in FAILED. Include a related error in REPORTED unless the cause is not_found. A static function needs no existing instance and uses request correlation such as %cid.

Declare the function in the BDEF and expose it with use function where needed. Check result cardinality, permissions, feature control, binding and client support. A function cannot post a document, send an approval email or create state messages.

**Avoid this mistake:** A preview must be read-only. Changing the object and trying to undo the change violates that contract.

**Read and verify this answer:**

- [SAP: RAP function definition](https://help.sap.com/docs/abap-cloud/abap-rap/function-definition) - Compare instance and static functions. Check what each can return and how RAP controls read access.
- [SAP: FOR READ handler method](https://help.sap.com/docs/abap-cloud/abap-keyword/for-read-rap-handler-method) - Match the FOR FUNCTION inputs to the result and the FAILED and REPORTED responses.
- [SAP RAP function implementation contract](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/ae03d12ff94a45bca1303f1d1d165cb9.html) - For a failed function input, check its ID, cause and function marker in FAILED. A related REPORTED error is required except for not_found.

## ADV-15 How does a default function suggest values for RAP action parameters?

**Level:** Advanced

**Short answer:** A default values function proposes initial action parameters to a supported client. It runs before the action and leaves the object unchanged. The caller can edit or skip the defaults, so the action must validate the submitted values and permissions.

**Reasoning and example:** For an order of 1,200 EUR, GetDefaultsForApplyDiscount suggests 10%. For 200 EUR it suggests 5%. If the user submits 80%, ApplyDiscount must check the actual limit and reject an excessive discount.

Attach the function to the action in the BDEF. Generate the derived signature in ADT. For each instance, preserve %tky and return the suggested fields in %param. Expose the default function with its action in the projection.

For action parameter defaults with authority-like-read, use a regular EML READ so order visibility is checked. An inaccessible order must yield no suggestion. Test denied and missing orders, multiple selections, cancellation and clients that skip the defaults. Check release, binding and Fiori elements support.

**Avoid this mistake:** Opening or cancelling the dialog must never execute the action.

**Read and verify this answer:**

- [SAP: defaulting input parameters for operations](https://help.sap.com/docs/abap-cloud/abap-rap/defaulting-input-parameters-for-operations) - Find where the action declares its default values function. Check whether the target release supports these parameters.
- [SAP sample: default values functions for Fiori elements](https://github.com/SAP-samples/abap-platform-fiori-feature-showcase/blob/main/01_general_features.md#default-values-function) - Trace the default values function from the BDEF to the projection and see how the handler fills %param.
- [SAP RAP function implementation contract](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/ae03d12ff94a45bca1303f1d1d165cb9.html) - For authority-like-read defaults, check why READ must enforce visibility and how to report denied inputs.

## Official references

- [SAP Learning on authorization](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks_dbd02628-5e35-42c0-85bb-17fabfd24b5d)
- [SAP service binding documentation](https://help.sap.com/docs/abap-cloud/abap-rap/service-binding)
- [SAP draft concept](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/understanding-the-draft-concept_c4fbd935-63a0-4250-bf14-d1f257ed4679)
- [SAP RAP documentation](https://help.sap.com/docs/abap-cloud/abap-rap)
- [SAP operation augmentation](https://help.sap.com/docs/abap-cloud/abap-rap/operation-augmentation)
- [SAP action definitions](https://help.sap.com/docs/abap-cloud/abap-rap/action-definition)
- [SAP feature control](https://help.sap.com/docs/abap-cloud/abap-rap/feature-control)
- [SAP RAP side effects](https://help.sap.com/docs/abap-cloud/abap-rap/side-effects)
- [SAP RAP state messages](https://help.sap.com/docs/abap-cloud/abap-rap/state-messages)
