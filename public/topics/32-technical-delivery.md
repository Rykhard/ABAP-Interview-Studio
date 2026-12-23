# Technical leadership and delivery

Turn an SAP requirement into a testable design. Estimate work, review implementation and coordinate a release across teams.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## LEAD-01 What belongs in a solution design document (SDD) for an ABAP extension?

**Level:** Core

**Short answer:** Describe the business rule, the gap in standard behavior and the chosen extension point. Show the data flow, permissions, failure handling and an acceptance example that a tester can repeat.

**Reasoning and example:** For order approval, specify who can submit, which status changes, what happens on a repeated request and how the buyer sees a rejection. Link the design to its requirement and test.

**Avoid this mistake:** A list of classes and tables leaves the team guessing which result the business expects.

**Read and verify this answer:**

- [SAP Activate Explore phase](https://learning.sap.com/courses/discovering-sap-activate-agile-project-delivery/explore-phase-overview_f9f503a3-54e9-4868-855c-5b88f879c6ad) - Check how the Explore phase relates standard processes, gaps and design work.

## LEAD-02 How do you turn “support mass approval” into acceptance criteria?

**Level:** Core

**Short answer:** Agree on the allowed role, input set, success rule and behavior for rejected items. Specify the saved status and message the user should see for each affected order.

**Reasoning and example:** If partial success is allowed, send two eligible orders and one already closed order. Verify two approvals, one unchanged status and a rejection tied to the closed order.

**Avoid this mistake:** A green notification cannot tell you whether all, some or none of the records changed.

**Read and verify this answer:**

- [SAP Cloud ALM requirements](https://help.sap.com/docs/cloud-alm/applicationhelp/defining-requirements) - See where requirements and their acceptance criteria are recorded in SAP Cloud ALM.

## LEAD-03 What would you include in an estimate for a new SAP interface?

**Level:** Core

**Short answer:** Break the work into contract and mapping, implementation, error recovery, access setup, tests and rollout. State assumptions about partner availability, sample messages and expected volume.

**Reasoning and example:** Estimate the ABAP mapping with a sample payload. If the partner test tenant is unavailable until next month, show that wait separately from implementation effort.

**Avoid this mistake:** A five-day estimate for development cannot promise a date for end-to-end acceptance.

**Read and verify this answer:**

- [SAP Activate product backlog](https://learning.sap.com/courses/discovering-sap-activate-agile-project-delivery/creating-product-backlog_ead1a723-825d-488a-a985-162989266a2f) - Review how a team describes and sizes items in the product backlog.

## LEAD-04 How do you split an ABAP refactoring so a reviewer can verify each step?

**Level:** Advanced

**Short answer:** First capture the current behavior with tests. Separate a mechanical move from the change in business rules. Keep each reviewed step small enough to activate and test with its dependencies.

**Reasoning and example:** Extract the tax calculation behind a method and keep the original rounding in that change. Introduce a new rounding rule in the next change with examples at a half-cent boundary.

**Avoid this mistake:** Splitting by file can separate a public signature from the callers that must change with it.

**Read and verify this answer:**

- [Small, focused code changes](https://google.github.io/eng-practices/review/developer/small-cls.html) - Compare small, self-contained changes with changes split only by file size.

## LEAD-05 During code review, what would make you block a bulk order update?

**Level:** Advanced

**Short answer:** Block a change if it can update an unauthorized order, lose input or hide a failure. Ask for a reproducer and a test for the affected keys. Separate required fixes from optional readability suggestions.

**Reasoning and example:** An early return after the first failed order may skip valid records. Give the author a three-order example, state whether partial success is required and compare the saved keys.

**Avoid this mistake:** Styling comments can distract from an incorrect write if the reviewer gives them the same priority.

**Read and verify this answer:**

- [Google engineering review criteria](https://google.github.io/eng-practices/review/reviewer/looking-for) - Use correctness, test design and maintainability as separate review questions.

## LEAD-06 How can a review comment teach a developer to fix a performance issue?

**Level:** Advanced

**Short answer:** Point to the operation, describe its cost under a realistic load and ask for a measurement. Let the author choose a fix and demonstrate that it preserves the result.

**Reasoning and example:** For a lookup repeated for every item, ask how many calls a 500-item order makes. Compare the original with a bulk read and check missing and repeated keys in both versions.

**Avoid this mistake:** Supplying replacement code without a reason makes it harder for the author to recognize the same issue later.

**Read and verify this answer:**

- [Writing actionable review comments](https://google.github.io/eng-practices/review/reviewer/comments.html) - Look for ways to explain the reason for a comment while keeping the author responsible for the change.

## LEAD-07 When would you write an architecture decision record (ADR) alongside the SDD?

**Level:** Advanced

**Short answer:** Use an ADR when a choice affects other teams or is expensive to reverse. Record the context, options, decision, consequences and status. Link it to the relevant part of the design.

**Reasoning and example:** A partner can be offline for hours. If you choose asynchronous exchange, record why waiting in the order transaction is unacceptable and who will monitor delayed messages.

**Avoid this mistake:** Recording only the chosen technology makes it hard to revisit the decision when the requirements change.

**Read and verify this answer:**

- [AWS architecture decision records](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html) - Compare the context, decision and consequences in an ADR lifecycle.

## LEAD-08 A new mandatory validation appears mid-sprint. How do you handle the scope change?

**Level:** Advanced

**Short answer:** Clarify the rule and deadline with the process owner. Identify affected consumers, tests and dependencies. Agree with the product owner and team on what moves or how the goal can still be met.

**Reasoning and example:** A new mandatory reason for rejection affects the Fiori dialog, service, background jobs and existing clients. Size the compatible change before promising a delivery date.

**Avoid this mistake:** Treating a new business constraint as a small UI edit can leave automated consumers unable to submit.

**Read and verify this answer:**

- [SAP Activate sprint cycle](https://learning.sap.com/courses/discovering-sap-activate-agile-project-delivery/designing-sprint-cycle_b3c9527e-8fe4-415d-944d-5c456ae0ff28) - Review the sprint goal and the team’s responsibilities when selecting work.

## LEAD-09 How would you coordinate a contract change across ABAP, UI and integration teams?

**Level:** Senior

**Short answer:** Agree on a versioned request and response, owners for each client and a compatible rollout order. Share examples for success and failure. Test the old and new clients before removing the old contract.

**Reasoning and example:** When adding a rejection reason, let the service support the old input during migration if the business rule permits it. Otherwise version the operation and plan a coordinated switch. Record which consumers have moved.

**Avoid this mistake:** A working new UI says nothing about a monthly job that still submits the old payload.

**Interviewer follow-ups:**

- What would you do if legal rules prevent temporary compatibility?
- How would you verify that a background process has migrated?

**Strong answer criteria:**

- Identifies consumers and owners across teams.
- Explains deployment order and compatibility constraints.
- Tests both success and failure with representative clients.

**Verification evidence:** Show a consumer list, contract examples and test outcomes for each client version in the release.

**Read and verify this answer:**

- [Release planning across teams](https://learning.sap.com/courses/discovering-sap-activate-agile-project-delivery/illustrating-the-release-planning-in-a-scaled-environment_a5aca3ad-f8f6-4716-8863-5b45188dbe1a) - Review how release planning makes dependencies between teams visible.

## LEAD-10 The release test is green, but finance reports a tax mismatch. Who decides whether to proceed?

**Level:** Senior

**Short answer:** Reopen the failed acceptance criterion and quantify the discrepancy. Engineering explains the cause and options. The designated release owner follows the agreed approval process with finance. A mandatory control must pass before release.

**Reasoning and example:** A test compared the invoice total but skipped tax by rate. Reconcile amounts by rate and currency against a trusted example. Add a regression test and repeat the affected end-to-end checks on the release version.

**Avoid this mistake:** A developer cannot waive a mandatory financial check by marking a defect as low priority.

**Interviewer follow-ups:**

- How would you isolate which invoices are affected?
- What evidence does the release owner need before a decision?

**Strong answer criteria:**

- Identifies the failed business control and its owner.
- Quantifies the impact by rate and currency.
- Defines a retest and an approval decision.

**Verification evidence:** Show reconciled tax amounts, the updated acceptance test and the recorded release decision for the tested version.

**Read and verify this answer:**

- [SAP Cloud ALM test execution](https://help.sap.com/docs/cloud-alm/applicationhelp/test-execution) - Review the evidence recorded for a failed test and its subsequent execution.

## Official references

- [SAP Activate Explore phase](https://learning.sap.com/courses/discovering-sap-activate-agile-project-delivery/explore-phase-overview_f9f503a3-54e9-4868-855c-5b88f879c6ad)
- [SAP Cloud ALM requirements](https://help.sap.com/docs/cloud-alm/applicationhelp/defining-requirements)
- [SAP Activate product backlog](https://learning.sap.com/courses/discovering-sap-activate-agile-project-delivery/creating-product-backlog_ead1a723-825d-488a-a985-162989266a2f)
- [Small, focused code changes](https://google.github.io/eng-practices/review/developer/small-cls.html)
- [Google engineering review criteria](https://google.github.io/eng-practices/review/reviewer/looking-for)
- [Writing actionable review comments](https://google.github.io/eng-practices/review/reviewer/comments.html)
- [AWS architecture decision records](https://docs.aws.amazon.com/prescriptive-guidance/latest/architectural-decision-records/adr-process.html)
- [SAP Activate sprint cycle](https://learning.sap.com/courses/discovering-sap-activate-agile-project-delivery/designing-sprint-cycle_b3c9527e-8fe4-415d-944d-5c456ae0ff28)
- [Release planning across teams](https://learning.sap.com/courses/discovering-sap-activate-agile-project-delivery/illustrating-the-release-planning-in-a-scaled-environment_a5aca3ad-f8f6-4716-8863-5b45188dbe1a)
- [SAP Cloud ALM test execution](https://help.sap.com/docs/cloud-alm/applicationhelp/test-execution)
