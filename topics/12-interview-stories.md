# Interview answers and project discussion

Build a one-minute answer from your own experience. Explain what you were responsible for, what constrained the decision and how you checked the outcome. Keep extra detail for follow-up questions.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## STORY-01 How would you introduce yourself for an ABAP role?

**Level:** Core

**Short answer:** I briefly describe the ABAP work I own and connect two relevant strengths to the role. I give one real example, explain my contribution and name the outcome. I distinguish production experience from training or personal projects.

**Reasoning and example:** If your experience is mainly classic ABAP and you studied RAP in a lab, lead with a real report or integration you delivered. Then explain which RAP behavior you built and tested in the lab and why it matters for this role.

Keep the introduction to about a minute. Be ready to describe the system, your responsibility, one technical decision and the evidence for the result.

**Avoid this mistake:** Do not invent years, clients, performance metrics or RAP production experience.

<details>
<summary>Visual: Explain decisions with evidence</summary>

![Explain decisions with evidence](../visuals/interview-evidence-story.svg)

Practice a 60-second version first, then expand the mechanism and evidence when prompted.

**Explain it:** Can you name the decision, trade-off and evidence without inventing metrics?

**Limit:** A rehearsal structure, not a scripted personal history or a substitute for technical depth.

</details>

## STORY-02 How do you explain a project you owned?

**Level:** Core

**Short answer:** I describe the user problem, the part I owned and the constraint that shaped my decision. Then I explain the design, one alternative I considered, how I tested it and what changed after delivery. I finish with one improvement I would make now.

**Reasoning and example:** For an integration you actually delivered, trace one request from receipt to save. Say who owned the sender, which checks you implemented, how you handled a rejected request and how you confirmed the final document was correct.

A short diagram can clarify a complex flow. Keep team results separate from the work you personally delivered. If the example came from a learning project, label it accordingly.

**Avoid this mistake:** Listing transactions and technologies without explaining the result does not show ownership.

<details>
<summary>Visual: Explain decisions with evidence</summary>

![Explain decisions with evidence](../visuals/interview-evidence-story.svg)

Practice a 60-second version first, then expand the mechanism and evidence when prompted.

**Explain it:** Can you name the decision, trade-off and evidence without inventing metrics?

**Limit:** A rehearsal structure, not a scripted personal history or a substitute for technical depth.

</details>

## STORY-03 How do you answer a question when the SAP release is unknown?

**Level:** Advanced

**Short answer:** I state the general rule first. Then I ask which edition, release and ABAP language version apply. I name the exact feature or API I need to verify, where I would check it and what alternative I would evaluate if it is unavailable.

**Reasoning and example:** Suppose the interviewer asks how to reject an invalid change before save. I can explain the validation rule immediately. Before promising a specific RAP extension, I check whether the target business object exposes it and whether the release allows it for the intended use.

Check the release-specific documentation and API release information in the repository. If no suitable hook exists, explain which supported alternative you would investigate and where its behavior might differ.

**Avoid this mistake:** If the choice depends on the release, name the feature you need and explain how you would verify its availability.

<details>
<summary>Visual: Explain decisions with evidence</summary>

![Explain decisions with evidence](../visuals/interview-evidence-story.svg)

Practice a 60-second version first, then expand the mechanism and evidence when prompted.

**Explain it:** Can you name the decision, trade-off and evidence without inventing metrics?

**Limit:** A rehearsal structure, not a scripted personal history or a substitute for technical depth.

</details>

## STORY-04 How do you discuss a performance improvement?

**Level:** Core

**Short answer:** I name the slow operation, workload and tool I used. Then I explain what consumed the time, what I changed and how I compared results under similar conditions. If I have no reliable before-and-after figures, I say so.

**Reasoning and example:** If you replaced repeated SELECT calls with one bulk read, explain how you found them in the trace. Compare the number of calls, elapsed time and returned rows. Show how you checked totals and missing records after the change.

Use the actual workload and measurements. Name a limitation, such as a customer volume you have not tested. Label a lab benchmark as a lab result.

**Avoid this mistake:** Do not claim a speedup from code appearance alone or memorize an invented percentage.

<details>
<summary>Visual: Explain decisions with evidence</summary>

![Explain decisions with evidence](../visuals/interview-evidence-story.svg)

Practice a 60-second version first, then expand the mechanism and evidence when prompted.

**Explain it:** Can you name the decision, trade-off and evidence without inventing metrics?

**Limit:** A rehearsal structure, not a scripted personal history or a substitute for technical depth.

</details>

## STORY-05 How would you defend an architecture trade-off?

**Level:** Advanced

**Short answer:** I compare the options against the same constraints, especially what must save together, which APIs are available and how failures are handled. I state my choice, its main cost and the condition that would make me reconsider.

**Reasoning and example:** If an invalid order must be rejected before save, a supported local validation can do that. A separate portal can serve several systems, but a check performed only there may miss orders created through another channel.

I verify the extension point, API availability, permissions and behavior on failure. If this is a proposed design, I say which assumptions still need a test.

**Avoid this mistake:** Naming RAP or BTP alone leaves the decision unexplained. State the constraint that made the chosen approach fit.

<details>
<summary>Visual: Explain decisions with evidence</summary>

![Explain decisions with evidence](../visuals/interview-evidence-story.svg)

Practice a 60-second version first, then expand the mechanism and evidence when prompted.

**Explain it:** Can you name the decision, trade-off and evidence without inventing metrics?

**Limit:** A rehearsal structure, not a scripted personal history or a substitute for technical depth.

</details>

## STORY-06 What should you ask the interviewer?

**Level:** Core

**Short answer:** I would ask which SAP editions and releases the team supports, what I would own in my first few months and how a change reaches production. Then I would ask for a recent example that shows how the team makes technical decisions.

**Reasoning and example:** If the role mentions Clean Core, ask how the team handled its last missing API. Who checked the alternatives? Who approved the approach? How did the team test it after an upgrade?

Follow up on the daily mix of classic ABAP, RAP, UI, integration and incident support. The answers help you compare the real work with your strengths and learning goals.

**Avoid this mistake:** Do not assume the role title tells you whether the work is maintenance, migration or new development.

<details>
<summary>Visual: Explain decisions with evidence</summary>

![Explain decisions with evidence](../visuals/interview-evidence-story.svg)

Practice a 60-second version first, then expand the mechanism and evidence when prompted.

**Explain it:** Can you name the decision, trade-off and evidence without inventing metrics?

**Limit:** A rehearsal structure, not a scripted personal history or a substitute for technical depth.

</details>

## STORY-07 How do you estimate an ABAP or RAP task when some requirements are still unclear?

**Level:** Advanced

**Short answer:** I agree on acceptance criteria and split the work into parts, including tests, review and delivery. I compare known parts with completed tasks and give a range for uncertain ones. I investigate the biggest risk first and forecast a delivery date separately from effort.

**Reasoning and example:** A teaching example for a RAP Submit action totals four person-days. Allow half a day to clarify the API, one for the action, one for authorization and validation, one for tests and half a day for review and handoff. Waiting for the API owner affects the calendar date separately.

Analogy uses a comparable completed task. A bottom-up estimate adds individual parts. A three-point estimate might give 2, 4 and 8 person-days for optimistic, most likely and pessimistic cases. Explain what changes between them. The numbers are illustrative. Planning Poker compares relative size and surfaces different assumptions.

If the API's save behavior is uncertain, agree on a short investigation with a specific question, owner and time limit. Include its effort, record the assumptions and update the forecast after the check. Team availability, dependencies and the release window all affect the date.

**Avoid this mistake:** Story points have no fixed conversion to hours and are unsuitable for comparing individual productivity. An estimate is a forecast that can change with new information.

**Read and verify this answer:**

- [SAP Activate: release planning and Planning Poker](https://learning.sap.com/courses/discovering-sap-activate-agile-project-delivery/analyzing-release-planning_d23953f4-0805-4eb6-8711-f723d8d84954) - Supports acceptance criteria, backlog sizing and team discussion; the RAP work breakdown is an original teaching example.
- [PMI: Practice Standard for Scheduling, three-point estimates](https://www.pmi.org/-/media/pmi/documents/public/pdf/certifications/practice-standard-scheduling.pdf?rev=eed9ee4249bf49df8b40fc2c54bb8000&v=c7ca2721-8c26-4e07-ba47-069d0987bc0c) - Section 3.4.4 describes optimistic, most likely and pessimistic durations. A range is not automatically a calibrated confidence interval.
- [Scrum.org: story-point estimation pitfalls](https://www.scrum.org/resources/blog/story-points-estimate-or-not-estimate) - Explains why fixed hour conversion and individual productivity comparisons misuse relative estimates.

## Official references

- [SAP Activate: release planning and Planning Poker](https://learning.sap.com/courses/discovering-sap-activate-agile-project-delivery/analyzing-release-planning_d23953f4-0805-4eb6-8711-f723d8d84954)
- [PMI: Practice Standard for Scheduling, three-point estimates](https://www.pmi.org/-/media/pmi/documents/public/pdf/certifications/practice-standard-scheduling.pdf?rev=eed9ee4249bf49df8b40fc2c54bb8000&v=c7ca2721-8c26-4e07-ba47-069d0987bc0c)
- [Scrum.org: story-point estimation pitfalls](https://www.scrum.org/resources/blog/story-points-estimate-or-not-estimate)
