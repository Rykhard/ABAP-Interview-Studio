# Senior ABAP Cloud architecture decisions

For each design decision, identify the business rule, system owner, supported API and failure behavior. Explain which test would confirm your choice on the target release.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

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

- [SAP extension architecture guidance](https://help.sap.com/docs/sap-btp-guidance-framework/extension-architecture-guide/getting-started-with-extensibility) - Compare on-stack and side-by-side options separately for the save check and the supplier portal.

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

- [SAP ABAP Cloud development model](https://help.sap.com/docs/abap-cloud/abap-cloud-background-concepts-and-overview/abap-cloud-development-model) - Identify the language and API rules that define ABAP Cloud. Then distinguish those rules from the choice of runtime.

<details>
<summary>Visual: BTP account and runtime map</summary>

![BTP account and runtime map](../visuals/btp-account-runtime.svg)

Read the nesting as an organizational example, then distinguish the application, service instance and credentials.

**Explain it:** How is a service instance different from a binding or service key?

**Limit:** Schematic Cloud Foundry route; other BTP environments have different runtime structures.

</details>

## CLOUD-03 A developer proposes dynamic calls to an unreleased SAP class because static ABAP Cloud checks reject it. What do you do?

**Level:** Senior

**Short answer:** Reject the dynamic workaround. Verify the object's API state and check standard functionality, a released extension point or a suitable remote API for the target release. If a classic exception is permitted, document and isolate the dependency with an owner and replacement plan.

**Reasoning and example:** A class name built at runtime may pass a superficial scan and still fail at runtime or after an upgrade. Identify the exact operation the app needs and test supported alternatives.

An option permitted in Private Edition may be unavailable in Public Edition. Record the missing capability and product constraints when requesting a released alternative.

**Avoid this mistake:** An ATC exemption or dynamic name does not create an API release contract.

**Interviewer follow-ups:**

- What options remain in Public Edition when no released extension exists?
- How would you track an API gap without blocking unrelated delivery?

**Strong answer criteria:**

- Rejects hidden dependency bypass
- Verifies target-specific alternatives
- Separates private-edition exceptions from public-cloud rules

**Verification evidence:** ADT API-state evidence, a documented capability gap, and a decision record showing supported alternatives and any approved bounded exception.

**Read and verify this answer:**

- [SAP released APIs, contracts, visibility, and states](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis) - Inspect the class’s API State in ADT. Does its contract permit this use in cloud development?

<details>
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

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

- [SAP software component dependencies and API snapshots](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/software-component-dependencies) - Find which snapshot represents the last delivered API and use it to assess compatibility of pricing changes.
- [SAP software component organization and lifecycle boundaries](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/software-components) - Review how packages form a software component and when components can have independent release cycles.

## CLOUD-05 The same business capability is exposed through a local released API and a remote service. Which should an on-stack application consume?

**Level:** Senior

**Short answer:** I prefer the local released API if it supports the operation, permission model and RAP phase. It avoids a network call and may share the transaction. A remote API has separate authentication, failure modes and commit behavior.

**Reasoning and example:** An HTTP call back to the same SAP system can open another session. It may contend for the same lock or commit independently. Check whether a local operation can participate in the current transaction.

Compare the actual operation first. A local purchase-order read cannot replace a remote approval command. Check concurrency, permissions and the effect of moving the caller to BTP.

**Avoid this mistake:** C1 covers local use and C2 covers remote use. Verify each contract independently.

**Interviewer follow-ups:**

- Can the chosen local command participate in this RAP save phase?
- What changes if the consumer moves to BTP next year?

**Strong answer criteria:**

- Compares full contracts
- Recognizes self-call transaction risks
- Plans a replaceable consumption boundary

**Verification evidence:** Documented local and remote API contracts plus a transaction and authorization test for the chosen consumption path.

**Read and verify this answer:**

- [SAP released APIs, contracts, visibility, and states](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis) - Compare the permitted uses under C1 and C2. Check transaction behavior separately for the chosen operation.

<details>
<summary>Visual: Local and remote transaction boundaries</summary>

![Local and remote transaction boundaries](../visuals/remote-transaction-boundary.svg)

The remote commit belongs to another system, so local failure needs an explicit recovery strategy.

**Explain it:** What should happen if the remote side succeeds but the response is lost?

**Limit:** This explains distributed consistency, not a particular messaging product guarantee.

</details>

<details>
<summary>Visual: Release contracts versus Clean Core levels</summary>

![Release contracts versus Clean Core levels](../visuals/senior-contracts-versus-levels.svg)

The two tables are separate classification axes. C1 identifies a local-use contract, while Level C identifies internal-object exposure in the Clean Core assessment context.

**Explain it:** What else must you verify after finding a C1 release flag, and why does a wrapper not erase the underlying exposure?

**Limit:** These are the three contracts requested for this comparison, not the complete release-contract catalogue. Exact object classification, extension technology, target edition, and ATC scope remain decisive.

</details>

## CLOUD-06 A CDS object compiles in the development system but fails after delivery to an older supported release. How would you prevent recurrence?

**Level:** Senior

**Short answer:** Define the supported releases before choosing CDS features. Test the full model, behavior, binding and APIs on the oldest supported target. If a feature is missing, choose a compatible design, maintain a separate version or explicitly revise the minimum release.

**Reasoning and example:** A projection activates in development, but its provider contract is unavailable on the oldest target. Import fails before the UI opens. An ABAP class check alone would miss this dependency.

Activate a representative set of CDS, behavior and service objects on that release. Run an actual request and record the feature, language and API versions it uses.

**Avoid this mistake:** A successful activation in development proves compatibility only with that environment.

**Interviewer follow-ups:**

- Where would you document the minimum feature level?
- Which differences justify a versioned implementation rather than a shared code path?

**Strong answer criteria:**

- Sets a concrete support matrix
- Tests the lowest supported release
- Includes dependent repository artifacts

**Verification evidence:** A versioned compatibility matrix, target activation evidence, and service tests tied to the exact supported release and delivery revision.

**Read and verify this answer:**

- [SAP ABAP Cloud development model](https://help.sap.com/docs/abap-cloud/abap-cloud-background-concepts-and-overview/abap-cloud-development-model) - Identify the ABAP Cloud features your model relies on, then verify them on the oldest supported system.
- [SAP released APIs, contracts, visibility, and states](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis) - Compare the release state, contract and visibility of each required API on both systems.

<details>
<summary>Visual: RAP release and consumption gates</summary>

![RAP release and consumption gates](../visuals/rap-release-gates.svg)

Review eligibility, behavior and delivery as separate evidence gates.

**Explain it:** Which gate would catch an API-compatible change that breaks deployment configuration?

**Limit:** A teaching checklist; exact release contracts, component visibility and delivery tools depend on the product.

</details>

## CLOUD-07 Should a request, its approval history, and an external purchase order be one RAP business object?

**Level:** Senior

**Short answer:** Group data that shares a lifecycle and must stay consistent in one transaction. Request items often belong to the request. Approval history may need independent retention. Reference an external purchase order through its owning system's API and handle remote failures separately.

**Reasoning and example:** Deleting a request may remove its items. If audit rules require keeping the approval history, a cascading delete of that history is wrong. Cancelling an external order also needs its own operation.

List which changes must be checked and locked together, such as the items and their total. Define cancellation and reconciliation when the other system is unavailable.

**Avoid this mistake:** A composition expresses lifecycle ownership. It cannot provide one atomic save across systems.

**Interviewer follow-ups:**

- Which business rule requires the changes to commit together?
- How do retention and cancellation rules affect which entities belong in the composition?

**Strong answer criteria:**

- Starts with the business rules that must always hold
- Identifies data ownership and retention needs
- Explains how separate systems stay consistent

**Verification evidence:** A list of business rules, allowed states and transitions, and reasons for the composition design, with deletion, cancellation, and remote-posting failure tests.

**Read and verify this answer:**

- [SAP extension architecture guidance](https://help.sap.com/docs/sap-btp-guidance-framework/extension-architecture-guide/getting-started-with-extensibility) - Compare local and remote APIs. Which data belongs to the request, and which stays in the purchasing system?

<details>
<summary>Visual: CDS links and ownership</summary>

![CDS links and ownership](../visuals/cds-relationships.svg)

Items belong to the order BO; a partner reference crosses to an independently managed object.

**Explain it:** What breaks if a declared to-one relationship actually returns two partners?

**Limit:** Composition semantics and generated operations still require the corresponding RAP model.

</details>

## CLOUD-08 A partner wants one ABAP solution to serve several customers. What isolation questions must be answered before calling it multitenant?

**Level:** Senior

**Short answer:** Start with the runtime's supported tenant model. Isolate storage, access, configuration, caches, jobs, logs and outbound connections using tenant context. Test cross-tenant access denial and verify onboarding, upgrades and offboarding. Automatic client filtering covers only part of the design.

**Reasoning and example:** Two customers each have document 100. If a cache shared between tenants uses only that number as its key, it may serve the wrong document despite correct database filtering.

Use the supported tenant context, separate provider administration from customer permissions and test long-running jobs. Revoke one customer's access and verify that the other keeps working and that data retention follows policy.

**Avoid this mistake:** A tenant column and automatic client filtering cannot secure every shared resource.

**Interviewer follow-ups:**

- Which caches or jobs outlive one request?
- How do you prove offboarding removes access without damaging another tenant?

**Strong answer criteria:**

- Covers non-database isolation paths
- Uses supported tenant context
- Includes tenant lifecycle operations

**Verification evidence:** A tenant-boundary threat model, two-tenant negative integration tests, and an onboarding/offboarding runbook validated in the target runtime.

**Read and verify this answer:**

- [SAP ABAP development and multitenancy guidance](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/abap-development) - Check the multitenancy prerequisites for the selected service plan. Test isolation between two consumers.
- [SAP ABAP Solution Service parameters](https://help.sap.com/docs/btp/sap-business-technology-platform/define-your-abap-solution) - Check for deprecated settings before reusing a configuration from an older project.

<details>
<summary>Visual: BTP account and runtime map</summary>

![BTP account and runtime map](../visuals/btp-account-runtime.svg)

Read the nesting as an organizational example, then distinguish the application, service instance and credentials.

**Explain it:** How is a service instance different from a binding or service key?

**Limit:** Schematic Cloud Foundry route; other BTP environments have different runtime structures.

</details>

## CLOUD-09 A business team requests a new field, a rule, and a custom app. How do you decide between configuration, key-user, and developer extensibility?

**Level:** Senior

**Short answer:** Assess the field, rule and app separately. Check configuration and supported key-user tools first. Use developer extensibility where those tools lack the data, timing or behavior required. Verify propagation, permissions, transport and who will maintain each part.

**Reasoning and example:** A field must appear in a standard form, an API and analytics. A supported key-user context may already expose it in all three. Test each destination before designing a new table.

Check the rule's execution point and available data. If a custom app is still needed, reuse the same field definition and agree who may change the rule.

**Avoid this mistake:** A custom table alone does not connect a field to standard forms or published APIs.

**Interviewer follow-ups:**

- Who owns a rule that business users can change?
- How will the field reach the required integration and output artifacts?

**Strong answer criteria:**

- Checks standard options for each part of the requirement
- Checks where the field appears and what the extension hook allows
- Names who maintains and delivers each extension

**Verification evidence:** A requirement-to-extension matrix and a target-system demonstration of field propagation, rule authorization, and transport behavior.

**Read and verify this answer:**

- [SAP extensibility approaches and target environments](https://help.sap.com/docs/abap-cloud/abap-cloud/extensibility) - Compare the key-user and developer use cases. Where would you implement each field, rule and application?

<details>
<summary>Visual: Extension placement decision</summary>

![Extension placement decision](../visuals/extensibility-decision.svg)

Start from the business need and transaction boundary before choosing an extension location.

**Explain it:** When would local transactional consistency favor an on-stack extension?

**Limit:** Placement does not establish Clean Core level or availability in a specific edition.

</details>

## CLOUD-10 Can you expose the same RAP projection to a Fiori UI and long-lived external consumers?

**Level:** Senior

**Short answer:** Yes, if both clients can rely on the same contract over time. Otherwise keep common business rules in the base object and use separate projections or services. A Fiori UI needs editing features while an external API needs stable operations, paging and retry behavior.

**Reasoning and example:** The UI team removes a property it no longer displays. A nightly integration still reads it. Separate projections let the UI change without breaking that job.

Check draft behavior, binding support, communication setup and shared validations. Save a metadata baseline and test existing clients. For breaking changes, offer a new version or a migration path and a retirement date.

**Avoid this mistake:** An OData UI endpoint alone carries no promise of long-term external compatibility.

**Interviewer follow-ups:**

- Which behavior should be shared and which should be projected differently?
- How would you introduce a breaking external-contract change?

**Strong answer criteria:**

- Separates consumer contracts
- Preserves shared business rules
- Addresses external API lifecycle

**Verification evidence:** Service metadata baselines, UI and integration contract tests, and documented compatibility and deprecation rules.

**Read and verify this answer:**

- [SAP released APIs, contracts, visibility, and states](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis) - Review what a remote API contract guarantees. Decide which UI changes could affect existing integration clients.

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

## CLOUD-11 A released CDS view contains all required fields. Why might it still be unsuitable for implementing a business command?

**Level:** Senior

**Short answer:** A released CDS read API exposes fields for queries. To change the object, find a supported operation that enforces permissions, locking, validation and save rules. If the required command is missing, document the gap or reconsider the process.

**Reasoning and example:** A CDS view exposes a purchase order's approval status. Directly changing the status in the table could skip approval history, outputs and follow-up checks. Use the supported approval operation.

Test a request that succeeds, one that fails validation and one based on a stale read. Check which concurrency guarantee the command provides.

**Avoid this mistake:** A read contract never grants write access to the underlying SAP tables.

**Interviewer follow-ups:**

- How would you handle a query result that becomes stale before the command?
- What evidence distinguishes a supported command from a database shortcut?

**Strong answer criteria:**

- Separates query and command semantics
- Preserves provider ownership
- Handles stale reads and concurrency

**Verification evidence:** The command API's release and behavior documentation, plus concurrent-change and validation-failure tests.

**Read and verify this answer:**

- [SAP released APIs, contracts, visibility, and states](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis) - Check the purpose covered by the CDS object’s release contract. Locate a supported write operation separately.

## CLOUD-12 A large classic application cannot be replaced in one release. How would you introduce ABAP Cloud without creating two inconsistent applications?

**Level:** Senior

**Short answer:** Migrate one capability at a time. Keep a single owner for each write, even while old and new callers coexist. Define routing, shared identifiers and reconciliation. Plan how to switch back and when to remove the temporary adapter.

**Reasoning and example:** An old report and a new RAP app post the same document. Start by changing the UI or read path while both still call a single supported posting operation. Separate posting logic could allow inconsistent states.

When the new implementation is ready, switch write ownership explicitly. Compare business results and reconcile outstanding documents before removing the old path. Use a classic adapter only if the product allows it.

**Avoid this mistake:** A RAP screen alone cannot establish that the posting logic follows ABAP Cloud rules.

**Interviewer follow-ups:**

- Which system owns writes during each transition phase?
- What objective condition lets you remove the bridge?

**Strong answer criteria:**

- Defines one authoritative writer
- Plans coexistence and cutover
- Sets retirement criteria

**Verification evidence:** A phased ownership map, routing and rollback plan, reconciliation results, and an explicit bridge-removal milestone.

**Read and verify this answer:**

- [SAP extension architecture guidance](https://help.sap.com/docs/sap-btp-guidance-framework/extension-architecture-guide/getting-started-with-extensibility) - Compare an on-stack extension with an application on SAP BTP. Which application writes the data at each migration step?

## CLOUD-13 A shared custom API is widely used but has no named owner. What would you change before accepting another dependency on it?

**Level:** Senior

**Short answer:** Assign a team to maintain the contract, support and security. Inventory existing consumers and capture the behavior they rely on. Agree on access, change notification and compatibility tests before adding another caller.

**Reasoning and example:** A pricing API changes its rounding rule without changing its signature. All callers still compile, but invoice totals differ. The owner needs to assess the change with each affected consumer.

Capture amounts, units, errors and transaction assumptions in executable tests. Include remote callers that a local where-used list can miss. Choose an appropriate API release contract or component relation.

**Avoid this mistake:** Public visibility or a C1 release cannot replace ownership and behavior tests.

**Interviewer follow-ups:**

- Who approves a behavioral change without a signature change?
- How do you discover consumers outside the local where-used list?

**Strong answer criteria:**

- Names who maintains the API promise
- Tests behavior as well as signatures
- Finds the real consumers

**Verification evidence:** An API owner record, consumer inventory, support policy, and executable consumer-contract examples tied to a released baseline.

**Read and verify this answer:**

- [SAP released APIs, contracts, visibility, and states](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis) - Review how release and deprecation affect consumers. Agree who will maintain the API and communicate changes.

<details>
<summary>Visual: RAP release and consumption gates</summary>

![RAP release and consumption gates](../visuals/rap-release-gates.svg)

Review eligibility, behavior and delivery as separate evidence gates.

**Explain it:** Which gate would catch an API-compatible change that breaks deployment configuration?

**Limit:** A teaching checklist; exact release contracts, component visibility and delivery tools depend on the product.

</details>

## CLOUD-14 A released BAdI exists, but it runs after the point where the requirement must reject a transaction. Is it still the right extension?

**Level:** Senior

**Short answer:** No. A rule that must block a save needs a supported extension point that can reject the change in time. Check its phase, available data and allowed responses. If none fits, discuss a different process with the business.

**Reasoning and example:** An invalid approval reference must prevent document creation. A notification BAdI runs after commit. Its error message cannot undo the creation, and a later reversal creates its own history and downstream effects.

Test invalid input, rollback and update failures on the target system. Distinguish the moment data is written from the moment the whole transaction commits.

**Avoid this mistake:** A BAdI release contract tells you whether you may use it. Timing determines whether it can enforce the rule.

**Interviewer follow-ups:**

- What data and modifications does the BAdI contract actually permit?
- Would compensating after save meet the same business requirement?

**Strong answer criteria:**

- Checks hook timing and permissions
- Distinguishes prevention from compensation
- Validates behavior with failures

**Verification evidence:** A transaction-phase map, the extension-point contract, and a target-system test proving when rejection or follow-up occurs.

**Read and verify this answer:**

- [SAP extensibility approaches and target environments](https://help.sap.com/docs/abap-cloud/abap-cloud/extensibility) - Identify the supported extension type, then check the BAdI’s own contract for timing and rejection options.

<details>
<summary>Visual: Extension placement decision</summary>

![Extension placement decision](../visuals/extensibility-decision.svg)

Start from the business need and transaction boundary before choosing an extension location.

**Explain it:** When would local transactional consistency favor an on-stack extension?

**Limit:** Placement does not establish Clean Core level or availability in a specific edition.

</details>

## CLOUD-15 Your domain classes depend on Gateway messages, SQL row types, and HTTP clients. How would you improve the architecture without a wholesale rewrite?

**Level:** Senior

**Short answer:** Extract one business rule with clear inputs and a result. Put SQL, HTTP and framework-specific mapping in adapters. Keep existing callers and transaction ownership intact. Start with tests for the current behavior, then verify the integration after each step.

**Reasoning and example:** An eligibility check reads an HTTP request and creates Gateway messages. Change the rule to accept business values and return a decision and reason. Let adapters convert these to RAP messages or an HTTP response.

Capture rounding, missing data and failure cases before extraction. Keep the commit in the same place and rerun acceptance tests through the existing caller.

**Avoid this mistake:** If the rule's signature still needs Gateway and SQL types, its callers remain tied to those frameworks.

**Interviewer follow-ups:**

- Which extraction has the lowest transaction risk?
- What should remain in the RAP behavior implementation?

**Strong answer criteria:**

- Separates one clear business responsibility
- Preserves callers and transaction ownership
- Tests observable behavior before and after the change

**Verification evidence:** A bounded before/after dependency map and passing business-policy tests plus unchanged integration acceptance results.

**Read and verify this answer:**

- [SAP extension architecture guidance](https://help.sap.com/docs/sap-btp-guidance-framework/extension-architecture-guide/getting-started-with-extensibility) - Identify local and remote API dependencies. Which of them could you isolate from the business rule first?

<details>
<summary>Visual: OO interfaces and dependency injection</summary>

![OO interfaces and dependency injection](../visuals/classic-oo-plug-contract.svg)

The service depends on a repository contract. Production and test implementations fit the same socket; the composition boundary supplies the appropriate collaborator.

**Explain it:** Which object chooses the implementation, and what does a double-based test fail to prove?

**Limit:** The plug is a design metaphor, not a SAP connector or code signature. Injection does not itself guarantee a good abstraction or production integration.

</details>

## CLOUD-16 A side-by-side service needs to act for users and also run scheduled reconciliation. Would you use one technical identity for both?

**Level:** Senior

**Short answer:** Use delegated user access where supported for interactive operations, and a narrowly scoped machine identity for the scheduled job. Select the communication scenario and permissions for each. Record the initiating user, preserve tenant context and plan credential rotation.

**Reasoning and example:** A reconciliation job may need all company codes. A portal user may see only 1000. If the portal uses the job's identity without enforcing user permissions, it can expose other company codes.

Test denied access, audit attribution, credential rotation and tenant offboarding. A scheduled job should not depend on a person's short-lived session.

**Avoid this mistake:** Authentication identifies the caller. Check separately what that identity may do for the selected tenant.

**Interviewer follow-ups:**

- Where is the initiating user recorded when a technical identity performs the command?
- What happens during credential rotation or tenant offboarding?

**Strong answer criteria:**

- Separates user and machine access
- Preserves business authorization
- Plans identity lifecycle and audit

**Verification evidence:** A communication and authorization matrix with negative access tests, audit examples, and a credential-rotation test.

**Read and verify this answer:**

- [SAP communication arrangements and scenarios](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/communication-arrangements) - Check which services, authentication methods and permissions the communication scenario supports for each caller.

## CLOUD-17 A released dependency is deprecated but still works. How do you decide when and how to replace it?

**Level:** Senior

**Short answer:** Deprecation is a signal to plan migration. Check the support timeline, affected consumers and successor availability on every supported release. Compare behavior and permissions, then switch in stages with monitoring and a recovery plan.

**Reasoning and example:** The successor uses different keys and paging. A mechanical replacement could skip or duplicate records. Compare complete result sets and check whether an operation now returns a pending response instead of a final one.

If the successor is missing on an older target, define a compatibility path or revise the support policy. Avoid new dependencies on the old API and retire it after migration tests pass.

**Avoid this mistake:** A deprecated API may still work. Check its published lifecycle before setting a deadline.

**Interviewer follow-ups:**

- What if the successor is unavailable on your lowest supported release?
- Which semantic differences would block a direct replacement?

**Strong answer criteria:**

- Distinguishes deprecated from removed
- Checks the replacement behavior and target availability
- Plans migration with measurable results

**Verification evidence:** A dependency lifecycle register, old/new contract comparison, and regression results across the supported release matrix.

**Read and verify this answer:**

- [SAP released APIs, contracts, visibility, and states](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis) - Compare Deprecated with Decommissioned. At object level, SAP currently specifies Decommissioned for remote APIs (C2).

<details>
<summary>Visual: RAP release and consumption gates</summary>

![RAP release and consumption gates](../visuals/rap-release-gates.svg)

Review eligibility, behavior and delivery as separate evidence gates.

**Explain it:** Which gate would catch an API-compatible change that breaks deployment configuration?

**Limit:** A teaching checklist; exact release contracts, component visibility and delivery tools depend on the product.

</details>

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

- [SAP extension architecture guidance](https://help.sap.com/docs/sap-btp-guidance-framework/extension-architecture-guide/getting-started-with-extensibility) - Use the extension guide to review placement and integration choices. Confirm readiness with tests on the actual target.

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

## Official references

- [SAP ABAP Cloud development model](https://help.sap.com/docs/abap-cloud/abap-cloud-background-concepts-and-overview/abap-cloud-development-model)
- [SAP extensibility approaches and target environments](https://help.sap.com/docs/abap-cloud/abap-cloud/extensibility)
- [SAP extension architecture guidance](https://help.sap.com/docs/sap-btp-guidance-framework/extension-architecture-guide/getting-started-with-extensibility)
- [SAP released APIs, contracts, visibility, and states](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis)
- [SAP software component dependencies and API snapshots](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/software-component-dependencies)
- [SAP software component organization and lifecycle boundaries](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/software-components)
- [SAP communication arrangements and scenarios](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/communication-arrangements)
- [SAP ABAP development and multitenancy guidance](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/abap-development)
- [SAP ABAP Solution Service parameters](https://help.sap.com/docs/btp/sap-business-technology-platform/define-your-abap-solution)
