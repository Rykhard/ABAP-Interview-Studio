# SAP and ABAP architect interviews

Explore decisions an architect owns. Each case sets out a constraint, a short answer, an example and a way to verify the result. The figures are illustrative. Substitute evidence from your project.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## ARCH-01 A business sponsor asks for a “fast and reliable” order app. What do you agree on before designing it?

**Level:** Senior

**Short answer:** Define the critical operation, expected load and measurable targets for response time, availability and recovery. Agree on the cost of a failed or delayed order and how each target will be tested.

**Reasoning and example:** For example, 95% of order searches must finish within two seconds at 40 searches per second. Measure from the browser using realistic authorizations, order sizes and peak traffic. Track failed searches separately.

**Avoid this mistake:** A low average can hide a slow tail. A fast error response can also make a latency chart look healthy.

**Interviewer follow-ups:**

- Which operation has to keep working during a partner outage?
- How would you test the month-end peak?

**Strong answer criteria:**

- Names a user journey and its owner.
- States the workload, percentile and error target.
- Describes a repeatable measurement.

**Verification evidence:** Compare the same workload before and after the change. Include request counts, failures and the 95th percentile of response time.

**Read and verify this answer:**

- [Requirements, risks and decisions](https://learning.sap.com/courses/intelligent-enterprise-architecture-fundamentals/handling-requirements-risk-and-decision-management) - The figures are sample requirements. Agree on real targets with the process owner.
- [SAP Cloud ALM scenario statistics](https://help.sap.com/docs/cloud-alm/applicationhelp/statistics) - The figures are sample requirements. Agree on real targets with the process owner.

## ARCH-02 Where should a rule live if it must reject an invalid S/4HANA order from every channel?

**Level:** Senior

**Short answer:** Start with standard configuration. Otherwise find a supported backend extension that runs before the order is committed and covers every relevant entry point. Use a UI check for early feedback. Verify each channel independently.

**Reasoning and example:** An order without a required export reference should fail in Fiori, an import job and an API call. Trace whether each path reaches the same validation. If one bypasses it, close that gap or restrict the channel.

**Avoid this mistake:** An event sent after save can start corrective work. It arrives too late to reject the original write.

**Interviewer follow-ups:**

- What if a mandatory check depends on a slow partner service?
- How would you handle an edition without the needed extension point?

**Strong answer criteria:**

- Locates the last point where rejection is possible.
- Checks support and transaction constraints.
- Tests legitimate and invalid data through each channel.

**Verification evidence:** For the same invalid input, show the error and absence of an active order through every supported write path.

**Read and verify this answer:**

- [SAP ABAP Cloud extensibility](https://help.sap.com/docs/abap-cloud/abap-cloud/extensibility?locale=en-US) - Confirm the extension point, product edition and actual call paths. This scenario assumes the rule is mandatory before posting.
- [SAP side-by-side extensibility](https://help.sap.com/docs/ABAP_PLATFORM_NEW/b5670aaaa2364a29935f40b16499972d/12354e1b9ec04cfd97b99e1402a741f6.html) - Confirm the extension point, product edition and actual call paths. This scenario assumes the rule is mandatory before posting.

## ARCH-03 Two teams prefer different platforms for a new extension. How do you make a reviewable architecture decision?

**Level:** Senior

**Short answer:** Compare the options against the same constraints. Record the decision, rejected alternatives, consequences, owner and review trigger in an architecture decision record (ADR). Test the riskiest assumption before committing to a platform.

**Reasoning and example:** A local ABAP extension has direct access to a released operation. A BTP service can deploy independently but depends on a remote API. Prototype that call under peak load and compare operating costs over the same period.

**Avoid this mistake:** A team’s preferred language cannot compensate for a missing API, unsupported transaction or unacceptable downtime.

**Interviewer follow-ups:**

- Which assumption could reverse your choice?
- Who pays for support, upgrades and outage recovery?

**Strong answer criteria:**

- Separates hard constraints from preferences.
- Accounts for lifecycle and operational costs.
- Makes the decision reversible or explains the cost of reversal.

**Verification evidence:** Present a short ADR with a measured result, a rejected option and a dated review condition.

**Read and verify this answer:**

- [AWS architecture decision records](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html) - An ADR records the decision context. Its options and costs must come from the project.
- [Requirements, risks and decisions](https://learning.sap.com/courses/intelligent-enterprise-architecture-fundamentals/handling-requirements-risk-and-decision-management) - An ADR records the decision context. Its options and costs must come from the project.

## ARCH-04 CRM and S/4HANA both update a customer’s address. How do you prevent conflicting master data?

**Level:** Senior

**Short answer:** Assign an authoritative source for each business attribute. Agree on shared keys, permitted writers and a rule for conflicting changes. Replicate approved updates with versions and reconcile rejected or missing changes.

**Reasoning and example:** CRM may own a contact address while finance approves the billing address. An update from CRM must not overwrite finance’s approved value just because it arrived later.

**Avoid this mistake:** A shared customer number identifies the customer. It does not settle who may edit each field.

**Interviewer follow-ups:**

- How do you stop two systems echoing each other’s updates?
- What happens when updates arrive out of order?

**Strong answer criteria:**

- Defines ownership down to the attribute.
- Handles key mapping and repeated changes.
- Gives unresolved conflicts a business owner.

**Verification evidence:** Apply two conflicting versions in both orders. Verify the approved address in both systems and the recorded reason for any rejection.

**Read and verify this answer:**

- [SAP Master Data Governance](https://learning.sap.com/courses/sap-master-data-governance-on-sap-s-4hana/introducing-sap-master-data-governance) - Use the ownership and replication rules of your actual master data landscape.
- [SAP Integration Solution Advisory Methodology](https://learning.sap.com/courses/introducing-the-architectural-methodologies/exploring-sap-integration-solution-advisory-methodology_cebaef26-ccb1-4686-9454-d43915ded270) - Use the ownership and replication rules of your actual master data landscape.

## ARCH-05 Should the same OData service feed a Fiori screen and a nightly export of five million rows?

**Level:** Senior

**Short answer:** Treat interactive reads and bulk extraction as separate workloads. For the screen, request a small filtered page. For the export, compare supported extraction or replication options with paging the API. Check change capture, deletions, restart and load.

**Reasoning and example:** A warehouse needs yesterday’s changes. If an approved CDS extractor supports the target and required delta semantics, test an initial load, one update, one deletion and a restart after a partial transfer.

**Avoid this mistake:** A timestamp filter alone can miss deletions or equal timestamps at the page boundary.

**Interviewer follow-ups:**

- How fresh must the warehouse data be?
- What establishes that the target is complete?

**Strong answer criteria:**

- Distinguishes process integration from data integration.
- Verifies extractor and consumer support.
- Plans restart and reconciliation.

**Verification evidence:** Compare counts and totals by business key and currency after the first load, a delta and an interrupted rerun. Measure impact on interactive users.

**Read and verify this answer:**

- [SAP Integration Solution Advisory Methodology](https://learning.sap.com/courses/introducing-the-architectural-methodologies/exploring-sap-integration-solution-advisory-methodology_cebaef26-ccb1-4686-9454-d43915ded270) - CDS extraction support varies by product, release, entity and permitted consumer. Confirm all four before choosing it.
- [SAP CDS extraction and delta transfer](https://help.sap.com/docs/SAP_NETWEAVER_750/ccc9cdbdc6cd4eceaf1e5485b1bf8f4b/af11a5cb6d2e4d4f90d344f58fa0fb1d.html) - CDS extraction support varies by product, release, entity and permitted consumer. Confirm all four before choosing it.

## ARCH-06 The order commits, then the service crashes before publishing its event. How do you close this gap?

**Level:** Senior

**Short answer:** Use a supported mechanism that records the event or publication intent in the same transaction as the business change. Deliver it after commit, track failures and make repeated delivery safe at the receiver.

**Reasoning and example:** With a transactional outbox, the order and an outgoing record are stored together. A dispatcher can resume after a crash. If the broker accepted the event before the crash, the consumer may see it twice.

**Avoid this mistake:** Publishing before a commit can announce an order that later rolls back. A separate call after commit can lose the event.

**Interviewer follow-ups:**

- Which ID should the consumer remember for a repeated delivery?
- How will operators see stalled publications?

**Strong answer criteria:**

- Identifies the failure window on both sides of commit.
- Uses a supported transaction mechanism.
- Tests duplicate delivery and recovery.

**Verification evidence:** Force a failure after the business commit and again after delivery but before acknowledgement. Expect a recoverable event and one business effect.

**Read and verify this answer:**

- [SAP event-driven architecture](https://architecture.learning.sap.com/docs/ref-arch/ee6233) - SAP CAP event queues illustrate this pattern. In RAP, verify the supported business event mechanism and transaction rules for the target release.
- [SAP CAP transactional event queues](https://cap.cloud.sap/docs/guides/events/event-queues) - SAP CAP event queues illustrate this pattern. In RAP, verify the supported business event mechanism and transaction rules for the target release.

## ARCH-07 S/4HANA logs every approval under the same technical account. How can you prove who approved each order?

**Level:** Senior

**Short answer:** Trace authentication and identity mapping across every hop. Where supported, propagate the authenticated user and enforce business authorization at the target. Otherwise define a trusted delegation model and record both the acting user and the executing service.

**Reasoning and example:** A manager approves an order through BTP. Verify which identity reaches S/4HANA. Repeat with a manager from another company code and confirm the denial and audit record.

**Avoid this mistake:** A user name supplied as a free-text request field is a claim. It cannot establish identity or permission.

**Interviewer follow-ups:**

- Who checks access when the backend only accepts a service identity?
- How do you audit a later background step?

**Strong answer criteria:**

- Maps the trust boundary at each hop.
- Keeps the service account narrowly scoped.
- Correlates the user, operation and result.

**Verification evidence:** Show allowed and denied approvals with the business key, verified actor, execution identity and time. Exclude credentials from the log.

**Read and verify this answer:**

- [SAP principal propagation](https://help.sap.com/docs/CP_CONNECTIVITY/cca91383641e40ffbe03bdc78f00f681/e2cbb48def4342048362039cc157b12e.html) - Identity propagation depends on the connection type, trust setup and supported target. Confirm the effective identity at the receiver.
- [End-to-end integration monitoring](https://help.sap.com/docs/sap-btp-guidance-framework/integration-architecture-guide/end-to-end-integration-monitoring) - Identity propagation depends on the connection type, trust setup and supported target. Confirm the effective identity at the receiver.

## ARCH-08 A tax service sometimes takes 30 seconds. How do you keep a two-second order preview responsive?

**Level:** Senior

**Short answer:** Divide the response budget across dependencies. Bound timeouts and concurrency, pause calls to a failing service and agree on a safe fallback. Keep a provisional preview separate from any legally required final calculation.

**Reasoning and example:** If tax is optional in the preview, display the subtotal with tax pending. If the final order requires confirmed tax, block posting until a valid result is available.

**Avoid this mistake:** Three one-second attempts already exceed a two-second budget. Independent retries at multiple layers can amplify an outage.

**Interviewer follow-ups:**

- When should a circuit breaker allow a trial request?
- Which calls are safe to retry?

**Strong answer criteria:**

- Defines a total timeout and limits retries.
- Protects shared workers from exhaustion.
- Agrees the fallback with the process owner.

**Verification evidence:** Simulate latency, complete outage and recovery. Check preview latency, requests sent to the dependency and correct blocking of final posting.

**Read and verify this answer:**

- [Timeouts on SAP BTP](https://help.sap.com/docs/btp/developing-resilient-apps-on-sap-btp/timeout?locale=en-US) - The timing and tax rule belong to this scenario. Choose deadlines and fallback behavior from actual requirements.
- [SAP BTP circuit breaker pattern](https://help.sap.com/docs/btp/developing-resilient-apps-on-sap-btp/circuit-breaker?locale=en-US&state=PRODUCTION&version=Cloud) - The timing and tax rule belong to this scenario. Choose deadlines and fallback behavior from actual requirements.

## ARCH-09 All technical monitors are green, but some orders never reach the warehouse. What should you monitor?

**Level:** Senior

**Short answer:** Track the business flow from accepted order to warehouse confirmation. Correlate identifiers across systems. Alert on missing confirmations, aged messages and mismatched totals, with an owner and recovery procedure for each alert.

**Reasoning and example:** Of 1,000 accepted orders, 990 are confirmed, six are still within the agreed delivery window and four are overdue. Investigate those four by key before replaying anything.

**Avoid this mistake:** Matching total counts can hide one missing order and one duplicate. Reconcile business keys and states as well as counts.

**Interviewer follow-ups:**

- What distinguishes a delayed confirmation from a lost order?
- How do operators correlate records without exposing customer data?

**Strong answer criteria:**

- Defines a measurable end state.
- Uses business keys and stage timestamps.
- Assigns recovery actions and escalation.

**Verification evidence:** Trace one success, one delayed message and one duplicate across systems. Show the alert, operator action and final reconciled state.

**Read and verify this answer:**

- [End-to-end integration monitoring](https://help.sap.com/docs/sap-btp-guidance-framework/integration-architecture-guide/end-to-end-integration-monitoring) - Available identifiers and monitoring integrations depend on each connected product.
- [SAP Cloud ALM scenario statistics](https://help.sap.com/docs/cloud-alm/applicationhelp/statistics) - Available identifiers and monitoring integrations depend on each connected product.

## ARCH-10 How would you choose between system conversion, a new S/4HANA implementation and selective data transition?

**Level:** Senior

**Short answer:** Compare process redesign, required history, target edition, landscape consolidation and downtime. Evaluate conversion for continuity, a new implementation for a redesigned template, and selective transition for a defined subset of history or organizational units. Prove feasibility for the target.

**Reasoning and example:** Two companies want one new chart of accounts but only part of their history online. Prototype the required mappings and historical access before assuming a single conversion can satisfy both.

**Avoid this mistake:** Moving all historical data can increase cost and downtime. Excluding it requires a plan for retention, reporting and audit access.

**Interviewer follow-ups:**

- Which legacy processes must change for the new model?
- What data must remain available on day one?

**Strong answer criteria:**

- Checks target edition and supported transition routes.
- Separates online data needs from retention obligations.
- Includes representative migration and reconciliation trials.

**Verification evidence:** Show one representative business process, mapped data and reconciliation results for each viable route. Document exclusions and assumptions.

**Read and verify this answer:**

- [SAP migration approaches](https://learning.sap.com/courses/unlocking-change-with-sap-business-transformation-center/explaining-data-migration) - Verify available migration tools, edition constraints and supported source releases before planning a transition.
- [SAP S/4HANA conversion](https://learning.sap.com/courses/sap-s-4hana-conversion-and-sap-system-upgrade/introducing-an-overview-of-an-sap-s-4hana-conversion_af68bb97-472f-4b8d-aea6-26e8e3c9bd5b) - Verify available migration tools, edition constraints and supported source releases before planning a transition.

## ARCH-11 A dress rehearsal takes three hours, but go-live allows two. What must change before cutover?

**Level:** Senior

**Short answer:** Measure the critical path. Move eligible work before the freeze, reduce the final data volume and parallelize only independent steps. Repeat the rehearsal with checks and a timed decision to continue or fall back.

**Reasoning and example:** A two-hour window includes 25 minutes for reconciliation and 20 minutes to restore the previous service if needed. That leaves at most 75 minutes before those steps, assuming they run sequentially.

**Avoid this mistake:** After new postings start, switching the URL back may lose or duplicate documents. Define the last safe rollback point and a recovery plan for later changes.

**Interviewer follow-ups:**

- Which writes must stop and who verifies the freeze?
- Which discrepancies require stopping the release?

**Strong answer criteria:**

- Identifies the critical path and time reserve.
- Names reconciliation criteria and a decision owner.
- Accounts for in-flight messages and new postings.

**Verification evidence:** Rehearse with representative volume. Time every dependency, reconcile counts and amounts, and demonstrate recovery inside the agreed window.

**Read and verify this answer:**

- [SAP migration planning and rehearsals](https://learning.sap.com/courses/unlocking-change-with-sap-business-transformation-center/examining-the-necessary-prerequisites-and-preparation) - Use only preparation and parallelization steps supported by the selected migration tool and target release.
- [SAP S/4HANA migration process](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/29193bf0ebdd4583930b2176cb993268/c67e14ff693e423aae2b96d9f3b0fc91.html) - Use only preparation and parallelization steps supported by the selected migration tool and target release.

## ARCH-12 A portal has a 60-minute RTO and a 5-minute RPO. What would prove that the SAP process can recover?

**Level:** Senior

**Short answer:** RTO limits the time to restore service. RPO limits acceptable data loss measured in time. Rehearse a realistic failure across the portal, identity provider, S/4HANA and integration services. Verify access, a complete business operation and recovered data.

**Reasoning and example:** An outage starts at 10:00. Restoring order processing at 10:50 meets the time target. A recovery point of 09:48 leaves a 12-minute gap, so the data target fails unless the gap can be recovered.

**Avoid this mistake:** A successful database restore leaves identity, connectivity, message replay and business reconciliation untested.

**Interviewer follow-ups:**

- Which dependency has the slowest recovery commitment?
- How will you reconcile messages sent during the outage?

**Strong answer criteria:**

- Distinguishes restoration time from data loss.
- Checks the whole dependency chain.
- Uses observed recovery times and reconciled records.

**Verification evidence:** Record incident start, first successful end-to-end operation, recoverable point and missing or duplicate document counts. Compare both objectives.

**Read and verify this answer:**

- [SAP workload availability goals on AWS](https://docs.aws.amazon.com/wellarchitected/latest/sap-lens/best-practice-10-1.html) - The sources illustrate recovery design for SAP workloads on AWS. Verify the actual service commitments on your platform.
- [SAP recovery design on AWS](https://docs.aws.amazon.com/wellarchitected/latest/sap-lens/best-practice-10-4.html) - The sources illustrate recovery design for SAP workloads on AWS. Verify the actual service commitments on your platform.

## Official references

- [Requirements, risks and decisions](https://learning.sap.com/courses/intelligent-enterprise-architecture-fundamentals/handling-requirements-risk-and-decision-management)
- [SAP Cloud ALM scenario statistics](https://help.sap.com/docs/cloud-alm/applicationhelp/statistics)
- [SAP ABAP Cloud extensibility](https://help.sap.com/docs/abap-cloud/abap-cloud/extensibility?locale=en-US)
- [SAP side-by-side extensibility](https://help.sap.com/docs/ABAP_PLATFORM_NEW/b5670aaaa2364a29935f40b16499972d/12354e1b9ec04cfd97b99e1402a741f6.html)
- [AWS architecture decision records](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html)
- [SAP Master Data Governance](https://learning.sap.com/courses/sap-master-data-governance-on-sap-s-4hana/introducing-sap-master-data-governance)
- [SAP Integration Solution Advisory Methodology](https://learning.sap.com/courses/introducing-the-architectural-methodologies/exploring-sap-integration-solution-advisory-methodology_cebaef26-ccb1-4686-9454-d43915ded270)
- [SAP CDS extraction and delta transfer](https://help.sap.com/docs/SAP_NETWEAVER_750/ccc9cdbdc6cd4eceaf1e5485b1bf8f4b/af11a5cb6d2e4d4f90d344f58fa0fb1d.html)
- [SAP event-driven architecture](https://architecture.learning.sap.com/docs/ref-arch/ee6233)
- [SAP CAP transactional event queues](https://cap.cloud.sap/docs/guides/events/event-queues)
- [SAP principal propagation](https://help.sap.com/docs/CP_CONNECTIVITY/cca91383641e40ffbe03bdc78f00f681/e2cbb48def4342048362039cc157b12e.html)
- [End-to-end integration monitoring](https://help.sap.com/docs/sap-btp-guidance-framework/integration-architecture-guide/end-to-end-integration-monitoring)
- [Timeouts on SAP BTP](https://help.sap.com/docs/btp/developing-resilient-apps-on-sap-btp/timeout?locale=en-US)
- [SAP BTP circuit breaker pattern](https://help.sap.com/docs/btp/developing-resilient-apps-on-sap-btp/circuit-breaker?locale=en-US&state=PRODUCTION&version=Cloud)
- [SAP migration approaches](https://learning.sap.com/courses/unlocking-change-with-sap-business-transformation-center/explaining-data-migration)
- [SAP S/4HANA conversion](https://learning.sap.com/courses/sap-s-4hana-conversion-and-sap-system-upgrade/introducing-an-overview-of-an-sap-s-4hana-conversion_af68bb97-472f-4b8d-aea6-26e8e3c9bd5b)
- [SAP migration planning and rehearsals](https://learning.sap.com/courses/unlocking-change-with-sap-business-transformation-center/examining-the-necessary-prerequisites-and-preparation)
- [SAP S/4HANA migration process](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/29193bf0ebdd4583930b2176cb993268/c67e14ff693e423aae2b96d9f3b0fc91.html)
- [SAP workload availability goals on AWS](https://docs.aws.amazon.com/wellarchitected/latest/sap-lens/best-practice-10-1.html)
- [SAP recovery design on AWS](https://docs.aws.amazon.com/wellarchitected/latest/sap-lens/best-practice-10-4.html)
