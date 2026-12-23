# Senior Clean Core governance and tradeoffs

Evaluate extensions against the target release. Practice explaining Clean Core levels A to D, release contracts and ATC findings, then decide when to replace a dependency or accept a documented risk.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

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

## GOV-03 A team wraps an internal SAP function module and releases the wrapper. Has the technical debt disappeared?

**Level:** Senior

**Short answer:** No. Releasing a wrapper defines what its callers can rely on. The underlying SAP function keeps its classification and upgrade risk. Where this dependency is allowed, hide unstable details, test the wrapper contract and assign an owner and a replacement plan.

**Reasoning and example:** A wrapper passes an internal SAP structure straight to five callers. A changed field can break all five. Expose a smaller request and result and convert the internal structure inside the wrapper.

A wrapper over a designated classic API may qualify for Level B where that model applies. Wrapping an internal function cannot give it classic API status. Check the target classification and agree when to switch to a released alternative.

**Avoid this mistake:** A release flag on customer code cannot change the SAP object's release status.

**Interviewer follow-ups:**

- Which unstable details must stay behind the wrapper?
- Who replaces the dependency when a released alternative becomes available?

**Strong answer criteria:**

- Records the underlying dependency risk
- Provides a small stable interface
- Names who replaces the dependency

**Verification evidence:** A wrapper dependency record, contract tests, an owner, and a documented replacement trigger with the current target-release assessment.

**Read and verify this answer:**

- [SAP Clean Core levels, classic APIs, wrappers, and edition boundaries](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

<details>
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

</details>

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

## GOV-05 A Level B solution works in Private Edition. Can the same approval justify deploying it in Public Edition?

**Level:** Senior

**Short answer:** No. Reassess the operation against Public Edition APIs, language restrictions and extension points. Check configuration, key user and developer extensibility, then supported remote options. Identify gaps and compare redesign costs with keeping the current deployment.

**Reasoning and example:** A Private Edition app depends on a classic enhancement. Before moving the screen to SAP BTP, verify that Public Edition offers a supported way to execute the required business operation.

List reusable parts and features that need a different implementation. Even an application using only released APIs can depend on an API missing in another edition.

**Avoid this mistake:** Moving a screen to SAP BTP cannot make an unavailable backend operation callable.

**Interviewer follow-ups:**

- Which part of the solution is genuinely portable?
- What evidence would justify keeping a private-edition dependency?

**Strong answer criteria:**

- Checks target-edition constraints
- Separates classification from portability
- Offers supported redesign options

**Verification evidence:** An edition capability comparison with verified target APIs, extension points, and a documented functional gap for each nonportable component.

**Read and verify this answer:**

- [SAP extensibility options by environment and language version](https://help.sap.com/docs/abap-cloud/abap-cloud/extensibility) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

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

## GOV-06 You have thousands of custom objects and a limited upgrade budget. How would you prioritize remediation?

**Level:** Senior

**Short answer:** Rank changes by business impact, actual use, dependency risk, target release changes and effort. Start with critical processes likely to break. Confirm apparent nonuse with process owners before retiring code. Give each remaining item an owner and an acceptance test.

**Reasoning and example:** A year-end report never appears in a trace from April to June. Check the closing calendar and confirm with finance before retiring it. An emergency posting tool may be equally important despite running only once a year.

Compare this with a daily posting API changing in the target release. Estimate replacement effort and test the most exposed business operations first. Document the observation window behind usage claims.

**Avoid this mistake:** Execution count alone can hide a rarely used function that is essential at closing.

**Interviewer follow-ups:**

- How would you avoid retiring seasonal functionality?
- What makes one Level C dependency more urgent than another?

**Strong answer criteria:**

- Combines usage with business importance
- Uses evidence about changes in the target release
- Prioritizes work with clear owners

**Verification evidence:** A ranked remediation portfolio with usage-window limitations, business-owner decisions, dependency impact, estimated effort, and target-release tests.

**Read and verify this answer:**

- [SAP Clean Core levels, classic APIs, wrappers, and edition boundaries](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

## GOV-07 No released API supports a required business operation. What would your escalation contain?

**Level:** Senior

**Short answer:** Describe the missing business operation for the exact product, edition and release. List the APIs and extension points checked and the gap in each. Include permissions, transaction boundaries, volume, failure behavior and a small example. Agree on a supported interim process.

**Reasoning and example:** An API can read an invoice but cannot close it. Show one valid invoice and one that must stay open because approval is pending. Specify who may close it and which errors the caller expects.

The provider can then assess a supported capability. While waiting, keep the current process or reduce the scope. Any temporary alternative must be permitted for the edition and have an owner and retirement condition.

**Avoid this mistake:** An API request grants no direct table access and promises no delivery date.

**Interviewer follow-ups:**

- What evidence shows that existing APIs really do not fit?
- How do you keep delivery moving without hiding the gap?

**Strong answer criteria:**

- Requests a supported business operation
- Explains why existing APIs fall short
- Defines what the project will do while waiting

**Verification evidence:** A clear API-gap record with searches for the target release, required operation and failure behavior, a reproducible example, and the chosen interim scope.

**Read and verify this answer:**

- [SAP extensibility options by environment and language version](https://help.sap.com/docs/abap-cloud/abap-cloud/extensibility) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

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

<details>
<summary>Visual: Exception governance and review lifecycle</summary>

![Exception governance and review lifecycle](../visuals/senior-exception-lifecycle.svg)

A concrete exception record limits one dependency, states its evidence and owner, and defines review and exit triggers. A changed implementation must be assessed against that scope.

**Explain it:** Which change invalidates this decision, and what proves that an exception is resolved rather than merely hidden?

**Limit:** EX-017 and the class name are fictional teaching identifiers. Actual approvals, gate behavior, and allowed development techniques follow the target environment and organization policy.

</details>

## GOV-08 The business asks to reproduce a heavily customized legacy process exactly. How do you challenge that without dismissing the requirement?

**Level:** Senior

**Short answer:** Ask the process owner which results, controls and legal or contractual obligations must survive. Demonstrate those cases in standard software, including exceptions. For each gap, compare the cost, benefit and upgrade risk of adjusting the process, extending the standard or retaining the customization.

**Reasoning and example:** The old approval screen combines several steps. The business requires that requesters cannot approve their own requests and that every decision is recorded. Demonstrate both controls in the standard flow, even if it uses two screens.

Include delegation, withdrawal and rejection in the fit-to-standard workshop. Record any unmet requirements, lifecycle costs and the process owner's decision.

**Avoid this mistake:** A successful approval demo can hide missing controls for delegation and rejection.

**Interviewer follow-ups:**

- Which requirement is mandatory and who can prove it?
- What exception case could invalidate the proposed standard process?

**Strong answer criteria:**

- Separates outcomes from historical design
- Uses concrete process demonstrations
- Makes cost and ownership visible

**Verification evidence:** A fit-gap matrix with business-owner acceptance, exception-path demonstrations, and lifecycle cost estimates for retained deviations.

**Read and verify this answer:**

- [SAP Clean Core dimensions beyond extensions](https://learning.sap.com/courses/exploring-sap-cloud-erp/utilizing-the-clean-core-strategy-and-extensibility-tools_e566204e-1bd6-4fa2-9c54-ed61ceaf98ae) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

<details>
<summary>Visual: Extension placement decision</summary>

![Extension placement decision](../visuals/extensibility-decision.svg)

Start from the business need and transaction boundary before choosing an extension location.

**Explain it:** When would local transactional consistency favor an on-stack extension?

**Limit:** Placement does not establish Clean Core level or availability in a specific edition.

</details>

## GOV-09 Your team wants to release a custom API used by three other teams. What must be ready before setting its release state?

**Level:** Senior

**Short answer:** Define supported inputs, outcomes, errors, permissions and transaction behavior. Choose the release contract, visibility and an owner. Keep public types stable and storage details private. Plan compatibility tests against a delivered snapshot, consumer tests, deprecation and migration.

**Reasoning and example:** Three teams use a pricing API. A technical check against the delivered snapshot may detect removal of a parameter. A change to rounding needs consumer tests with exact expected amounts.

Preserve the previous snapshot when evaluating a change. If a change breaks callers, provide a migration path and support period. Where permitted, coordinated component access can suit experimental code before a stability commitment.

**Avoid this mistake:** Replacing the baseline with today's interface can hide a real incompatibility.

**Interviewer follow-ups:**

- Which changes can be detected statically and which need consumer tests?
- How would you deprecate the API without breaking current users?

**Strong answer criteria:**

- Defines what the API owner must maintain
- Keeps a trustworthy record of the delivered interface
- Checks both technical compatibility and business behavior

**Verification evidence:** An API specification, owner and consumer list, prior-delivery snapshot, compatibility results, and consumer-contract test evidence.

**Read and verify this answer:**

- [SAP release contracts, visibility, and API lifecycle states](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.
- [SAP software component dependencies and compatibility snapshots](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/software-component-dependencies) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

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

## GOV-11 How would you enforce Clean Core in delivery without blocking every legacy transport immediately?

**Level:** Senior

**Short answer:** Record current findings as a baseline. Run the same checks early and review new or higher risks before transport. Document the check variant, scope, priorities, blocking policy and exemptions. Assign owners and review dates to the existing backlog.

**Reasoning and example:** A report layout change leaves an existing read dependency unchanged. A new write to an internal object increases risk and needs review even in the same report. Compare current findings with the agreed baseline.

Protect shared check settings. Include appropriate checks for APIs, language, security, extension techniques, compatibility and correctness. Record tool versions and track agreed fixes for older findings.

**Avoid this mistake:** Whether an ATC finding blocks a transport depends on the configured policy.

**Interviewer follow-ups:**

- What happens when a touched legacy dependency becomes riskier?
- How do you stop teams from weakening the shared check variant?

**Strong answer criteria:**

- Distinguishes baseline from new risk
- Runs repeatable checks early in delivery
- Governs exception and policy changes

**Verification evidence:** A versioned gate policy, representative pass/fail cases, a protected check-configuration record, and a baseline-to-current findings comparison.

**Read and verify this answer:**

- [SAP ATC configuration and transport-release governance](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/set-up-add-on-development) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

<details>
<summary>Visual: Exception governance and review lifecycle</summary>

![Exception governance and review lifecycle](../visuals/senior-exception-lifecycle.svg)

A concrete exception record limits one dependency, states its evidence and owner, and defines review and exit triggers. A changed implementation must be assessed against that scope.

**Explain it:** Which change invalidates this decision, and what proves that an exception is resolved rather than merely hidden?

**Limit:** EX-017 and the class name are fictional teaching identifiers. Actual approvals, gate behavior, and allowed development techniques follow the target environment and organization policy.

</details>

## GOV-12 A vendor upgrade changes an object used by an approved Level C extension. How do you organize the response?

**Level:** Senior

**Short answer:** Identify affected callers and reproduce the change with the same data on both versions. Look for a released replacement. If the exception remains justified, adapt the isolated dependency and retest the business process. Coordinate deployment and recovery with the vendor.

**Reasoning and example:** A function still accepts the same parameters but now defaults a different posting date. Compare dates, document status and messages for an accepted and a rejected posting. Include a user with limited permissions.

Record both vendor and customer revisions. Review whether the approved exception still covers the new risk. If incorrect documents were saved, plan how to correct them through supported business procedures.

**Avoid this mistake:** Successful activation cannot prove that defaults and validations kept their old meaning.

**Interviewer follow-ups:**

- How do you distinguish an API change from a data-dependent defect?
- Would you keep the exception if a suitable released successor is now available?

**Strong answer criteria:**

- Reassesses release-specific exposure
- Tests semantic behavior
- Coordinates recovery and replacement

**Verification evidence:** A target-upgrade impact record, reproduced failure, reviewed boundary change, and process regression results tied to both vendor and custom revisions.

**Read and verify this answer:**

- [SAP Clean Core levels, classic APIs, wrappers, and edition boundaries](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

<details>
<summary>Visual: Exception governance and review lifecycle</summary>

![Exception governance and review lifecycle](../visuals/senior-exception-lifecycle.svg)

A concrete exception record limits one dependency, states its evidence and owner, and defines review and exit triggers. A changed implementation must be assessed against that scope.

**Explain it:** Which change invalidates this decision, and what proves that an exception is resolved rather than merely hidden?

**Limit:** EX-017 and the class name are fictional teaching identifiers. Actual approvals, gate behavior, and allowed development techniques follow the target environment and organization policy.

</details>

## GOV-13 What would a credible two-year custom-code modernization roadmap look like?

**Level:** Senior

**Short answer:** Year one can confirm usage, retire unused functions and remove the most dangerous dependencies. Year two can replace critical integrations and rehearse the upgrade. Keep useful classic code under review. Fund testing, support and API changes, with an owner and measurable result for each phase.

**Reasoning and example:** A first milestone retires a confirmed unused interface. A second replaces an internal read with a released query and verifies the totals. A third moves posting to a supported API and tests rollback and permissions.

Choose ABAP Cloud where it fits new work. Track unsupported writes removed, upgrade test results and time spent adapting shared interfaces. Plan how to retire temporary adapters and verify each handover with operations.

**Avoid this mistake:** Counting converted RAP objects says little about the remaining cost of an upgrade.

**Interviewer follow-ups:**

- What quarterly outcome would demonstrate reduced upgrade risk?
- How do you fund remediation that has no visible new UI feature?

**Strong answer criteria:**

- Sets priorities by business outcome
- Keeps justified classic and modern code working together
- Measures the reduction in maintenance and upgrade risk

**Verification evidence:** A capability-based roadmap with owners, usage decisions, target dependency reductions, migration acceptance criteria, and budgeted upgrade work.

**Read and verify this answer:**

- [SAP Clean Core dimensions beyond extensions](https://learning.sap.com/courses/exploring-sap-cloud-erp/utilizing-the-clean-core-strategy-and-extensibility-tools_e566204e-1bd6-4fa2-9c54-ed61ceaf98ae) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

## GOV-14 A classified classic API meets the need, while a released API covers only half the operation. Would you accept Level B?

**Level:** Senior

**Short answer:** Yes, where the edition and access rules permit it. Verify SAP's classification for the exact API and technique. Compare the complete operation, permissions, transaction handling, failure cases and maintenance costs. Record the Level B dependency and when to review it.

**Reasoning and example:** A released API covers half a posting. A designated classic API covers the full transaction. In a suitable environment, test the latter with valid input, missing fields, denied permissions and a rejected posting. Avoid patching missing steps with direct table updates.

Check the allowed access path for ABAP for Cloud Development separately. Revisit the decision when a released alternative covers the whole operation or the target edition changes.

**Avoid this mistake:** A BAPI name proves neither Level B classification nor permission to call it from ABAP Cloud.

**Interviewer follow-ups:**

- What makes the exact API qualify as classic rather than internal?
- What would cause you to revisit this decision after an upgrade?

**Strong answer criteria:**

- Supports the Level B choice with exact evidence
- Preserves the complete business transaction
- Respects product and language restrictions

**Verification evidence:** Specific object-classification evidence, a complete operation test, a comparison with released alternatives, and a scheduled reassessment trigger.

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
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

</details>

## GOV-15 A required report uses an internal read object with no current replacement. Would you accept Level C, and under what conditions?

**Level:** Senior

**Short answer:** Only if the target permits the dependency, supported alternatives fall short and the risk is accepted. Isolate that read, limit exposed fields and appoint an owner. Test confidentiality and correctness across upgrades. Define the review date and replacement conditions.

**Reasoning and example:** An internal view changes a join. The report still activates but shows duplicate rows and doubles the total. Another change might expose a company code to the wrong user. Test both row identities and access.

Keep baseline filters, expected totals and denied-access cases. Compare them on the new release and review SAP change information. The exception covers only this object and purpose.

**Avoid this mistake:** Read-only access can still expose restricted data or produce incorrect results.

**Interviewer follow-ups:**

- What result change could escape an activation check?
- Which precise event forces this exception back into review?

**Strong answer criteria:**

- Checks access and meaning of the returned data
- Isolates the internal read and assigns an owner
- Defines targeted compatibility tests

**Verification evidence:** A bounded exception with dependency classification, authorization and result baselines, target-upgrade checks, and replacement-review triggers.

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
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

</details>

<details>
<summary>Visual: Exception governance and review lifecycle</summary>

![Exception governance and review lifecycle](../visuals/senior-exception-lifecycle.svg)

A concrete exception record limits one dependency, states its evidence and owner, and defines review and exit triggers. A changed implementation must be assessed against that scope.

**Explain it:** Which change invalidates this decision, and what proves that an exception is resolved rather than merely hidden?

**Limit:** EX-017 and the class name are fictional teaching identifiers. Actual approvals, gate behavior, and allowed development techniques follow the target environment and organization policy.

</details>

## GOV-16 How would you assess a solution that uses a released CDS query, a classified classic BAPI, an internal class, and a modification?

**Level:** Senior

**Short answer:** Classify each dependency in the target release. The released query may qualify for A, the designated classic BAPI for B, the internal class for C and the SAP modification for D. Prioritize fixes using actual use, business impact, alternatives and cost.

**Reasoning and example:** The modification may be dormant while the internal class runs in daily financial postings and changes in the upgrade. The posting risk may need attention first. Confirm seasonal use with the process owner before retiring the modification.

For each dependency record the object, operation, classification evidence, target release, process owner and proposed change. Retest the complete operation and its errors after replacement.

**Avoid this mistake:** Averaging A to D hides which process is at risk and which fix is urgent.

**Interviewer follow-ups:**

- Which capability would you remediate first and why?
- What evidence is required before removing the modification?

**Strong answer criteria:**

- Classifies each dependency separately
- Separates classification from fix priority
- Uses business importance and actual usage

**Verification evidence:** A scoped assessment table linking each dependency to classification evidence, process impact, usage, ownership, and a justified remediation decision.

**Read and verify this answer:**

- [SAP Clean Core levels, classic APIs, wrappers, and edition boundaries](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

<details>
<summary>Visual: Clean Core levels A-D</summary>

![Clean Core levels A-D](../visuals/clean-core-levels.svg)

Read each level as a classification of the actual SAP dependency or extension technology.

**Explain it:** Which configured Clean Core finding priority corresponds to levels B, C and D?

**Limit:** This mapping is specific to Clean Core usage checks; it does not classify every ATC finding.

</details>

## GOV-17 The sponsor says Clean Core is a developer concern and rejects funding for integration monitoring and data cleanup. How would you negotiate?

**Level:** Senior

**Short answer:** Show how bad data or an unattended integration stops business work. Compare the cost of delayed orders with the cost of monitoring and cleanup. Propose a small first step with owners and measurable targets. Agree who accepts any remaining risk.

**Reasoning and example:** A released order API works, but customer IDs are mapped incorrectly. Orders accumulate in a queue nobody monitors. Start with a queue owner, an alert for old failures and a procedure to fix mappings and reconcile orders.

Agree on a response time and measure unresolved orders. Plan further cleanup by impact. Clean Core also covers data, processes, integration and operations beyond the code of the extension.

**Avoid this mistake:** A supported API can still leave orders unprocessed when data quality or monitoring fails.

**Interviewer follow-ups:**

- Which control delivers the highest near-term business value?
- Who is accountable when an interface remains technically successful but business processing is incomplete?

**Strong answer criteria:**

- Connects monitoring and data controls to business results
- Proposes a practical phased plan
- Names business and operational owners

**Verification evidence:** A responsibility matrix, costed minimum control plan, measurable operational targets, and documented acceptance of deferred risks.

**Read and verify this answer:**

- [SAP Clean Core dimensions beyond extensions](https://learning.sap.com/courses/exploring-sap-cloud-erp/utilizing-the-clean-core-strategy-and-extensibility-tools_e566204e-1bd6-4fa2-9c54-ed61ceaf98ae) - Check three things separately: the dependency classification, its supported released use, and who approves and maintains any exception.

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

## Official references

- [SAP Clean Core levels, classic APIs, wrappers, and edition boundaries](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487)
- [SAP release contracts, visibility, and API lifecycle states](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis)
- [SAP software component dependencies and compatibility snapshots](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/software-component-dependencies)
- [SAP software component relations and consistency checks](https://help.sap.com/docs/ABAP_PLATFORM_NEW/c238d694b825421f940829321ffa326a/e9bd731abe1b424d8e6f25f47a2868a8.html)
- [SAP ATC configuration and transport-release governance](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/set-up-add-on-development)
- [SAP ADT release notes: ABAP_CLEAN_CORE_READINESS check variant](https://help.sap.com/docs/abap-cloud/abap-development-tools-for-eclipse-release-notes/release-notes-of-abap-development-tools-for-eclipse-3-58)
- [SAP extensibility options by environment and language version](https://help.sap.com/docs/abap-cloud/abap-cloud/extensibility)
- [SAP Clean Core dimensions beyond extensions](https://learning.sap.com/courses/exploring-sap-cloud-erp/utilizing-the-clean-core-strategy-and-extensibility-tools_e566204e-1bd6-4fa2-9c54-ed61ceaf98ae)
