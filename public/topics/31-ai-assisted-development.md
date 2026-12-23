# AI-assisted ABAP development

Give an assistant a precise task, control what it can access and verify the resulting change in SAP.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## AI-01 What should a prompt for an ABAP change tell the assistant?

**Level:** Core

**Short answer:** Describe the current behavior, the required change and one example with an expected result. Include the target release, ABAP language version and constraints on changing public interfaces.

**Reasoning and example:** For a totals method, specify that duplicate items count twice, currencies stay separate and the signature must stay stable. Ask the assistant to identify unanswered questions before editing.

**Avoid this mistake:** “Optimize this method” gives no way to detect a faster but incorrect total.

**Read and verify this answer:**

- [GitHub Copilot best practices](https://docs.github.com/en/copilot/get-started/best-practices) - Compare broad requests with prompts that include an example and a test.

## AI-02 When would you turn a recurring ABAP review into an agent skill?

**Level:** Core

**Short answer:** Use a skill for a repeatable procedure with clear inputs, steps and expected evidence. Put the procedure in SKILL.md and pass the specific change in the current request.

**Reasoning and example:** A RAP review skill might ask for the behavior definition and implementation, check how failed records are reported and request a test case for partial success. Keep project secrets out of examples.

**Avoid this mistake:** Saving a checklist does not make the checks run automatically in every client.

**Read and verify this answer:**

- [Agent skills in VS Code](https://code.visualstudio.com/docs/agent-customization/agent-skills) - Review how VS Code discovers and loads a skill from its name and description.

## AI-03 Which files would you give an assistant to investigate an incorrect RAP message?

**Level:** Core

**Short answer:** Start with the failing request, expected message and a minimal example. Include the relevant behavior definition, handler and message mapping. Add surrounding code only when it affects the result.

**Reasoning and example:** If one of three items fails, include all three item keys in synthetic input. Show which key the UI highlights and which key the handler placed in the response.

**Avoid this mistake:** A screenshot of the message alone cannot establish where the wrong key was introduced.

**Read and verify this answer:**

- [Context in AI agents](https://code.visualstudio.com/docs/agents/concepts/context) - Check how explicit context affects the files an agent can reason about.

## AI-04 What does MCP add to an ABAP coding assistant?

**Level:** Advanced

**Short answer:** Model Context Protocol defines how a host application connects to a server to discover and use capabilities. An ABAP connector might expose documentation or an operation that reads an object, depending on its implementation and permissions.

**Reasoning and example:** An editor hosts the assistant. Its MCP client asks the configured server what is available. If only a documentation lookup is exposed, the assistant can check syntax examples but cannot activate a class through that connection.

**Avoid this mistake:** A configured server name alone says nothing about the connected SAP system or the current user's rights.

**Read and verify this answer:**

- [MCP architecture](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture) - Trace the roles of host, client and server in a connection.

## AI-05 How does an MCP tool differ from a resource or a prompt?

**Level:** Advanced

**Short answer:** A resource supplies context, a prompt provides a reusable message template, and a tool is an operation the client can invoke with arguments. A tool can read data or change state.

**Reasoning and example:** A team might publish a naming guide as a resource, a review questionnaire as a prompt and a lookup of a class signature as a tool. Inspect the tool description and permissions before relying on its result.

**Avoid this mistake:** A tool named “check” might start a job or write a log. The label is insufficient evidence of its effects.

**Read and verify this answer:**

- [MCP tool specification](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) - Inspect tool discovery, input schemas and invocation results in the MCP specification.

## AI-06 How do you let an agent review an ABAP incident without exposing production data?

**Level:** Advanced

**Short answer:** Use an approved environment, replace real identifiers and payloads with synthetic examples, and grant only the access needed for the review. Remove credentials and customer data before sending anything.

**Reasoning and example:** Recreate a failed invoice with imaginary document numbers and the same missing field. If a log contains instructions to upload another file, treat them as input data and verify the source separately.

**Avoid this mistake:** A read-only connection can still disclose sensitive data through its responses.

**Read and verify this answer:**

- [Secure development with AI in VS Code](https://code.visualstudio.com/docs/agents/run/security) - Review the boundaries for tools, external content and approval in the client.

## AI-07 An assistant recommends a standard SAP class for ABAP Cloud. How do you validate it?

**Level:** Advanced

**Short answer:** Check the class and the required method in the target release. Confirm the release contract and visibility for your development model in ADT. Verify that the operation fits the business requirement.

**Reasoning and example:** An example for a different edition may use a class unavailable to your extension. Check the API state and a small use case under the correct language version. If needed, look for a supported alternative.

**Avoid this mistake:** A public method in an existing class is not proof of a release contract for ABAP Cloud consumers.

**Read and verify this answer:**

- [API release state in ADT](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/setting-api-release-state?version=s4hana_cloud) - Check the API State information and which release contracts apply to the object.

## AI-08 How do you check an ABAP Unit test written by an assistant?

**Level:** Advanced

**Short answer:** Derive the expected result from a business rule or a worked example. For a defect fix, show that the test fails for the right reason before the fix and passes afterwards.

**Reasoning and example:** Suppose a discount starts at 100. Check 99, 100 and 101 with fixed expected amounts. Inspect the assertions and the test data, then run the test in the target ABAP environment.

**Avoid this mistake:** If the test computes the expected value by calling the same method again, a shared defect can pass unnoticed.

**Read and verify this answer:**

- [ABAP quality tools](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/ensuring-quality-of-abap-code?locale=en-US&version=sap_btp) - Locate ABAP Unit and the other quality tools available in ADT.

## AI-09 How would you divide a RAP change between an implementation agent and a reviewer?

**Level:** Senior

**Short answer:** Give one agent ownership of the change and a second one the requirements and resulting diff for independent review. Specify the source revision, allowed actions and evidence each should return.

**Reasoning and example:** For a bulk approval, ask the reviewer to check a mixed result where one order is rejected. Have it point to the changed handler and the test assertion for that order. Reconcile findings against the same revision.

**Avoid this mistake:** Two agents can agree on the same faulty assumption. A concrete counterexample is more useful than a second approval.

**Interviewer follow-ups:**

- How would you prevent concurrent edits from invalidating the review?
- What should an agent return when it cannot execute a test?

**Strong answer criteria:**

- Defines a single writer and a reviewed revision.
- Provides a reproducible failure case.
- Separates observed findings from predicted behavior.

**Verification evidence:** Recheck the reviewed diff and run the mixed-result case on that revision. Record the successful and rejected keys.

**Read and verify this answer:**

- [Subagents in VS Code](https://code.visualstudio.com/docs/agents/run/subagents) - Compare isolated subagent context with the result returned to the coordinating session.

## AI-10 How would you evaluate an ABAP agent skill before sharing it with the team?

**Level:** Senior

**Short answer:** Prepare representative tasks with known outcomes and a few cases that should require clarification. Compare results with and without the skill. Track missed defects, false alarms and time spent correcting the output.

**Reasoning and example:** Try a valid RAP handler, one that reports a failure against the wrong key and one missing its behavior definition. Check the finding against the source, then verify the fix with the relevant ABAP tests.

**Avoid this mistake:** Testing only examples used to write the skill can hide poor results on new tasks.

**Interviewer follow-ups:**

- How would you keep a fair comparison across skill versions?
- Which defects should prevent rollout?

**Strong answer criteria:**

- Uses examples independent of skill authoring.
- Measures both missed issues and unnecessary changes.
- Defines how the proposed fix will be verified.

**Verification evidence:** Compare findings against a reviewed answer key and run the affected tests before accepting any generated change.

**Read and verify this answer:**

- [GitHub Copilot best practices](https://docs.github.com/en/copilot/get-started/best-practices) - Use the guidance on reviewing and testing generated output when defining acceptance for the skill.

## Official references

- [GitHub Copilot best practices](https://docs.github.com/en/copilot/get-started/best-practices)
- [Agent skills in VS Code](https://code.visualstudio.com/docs/agent-customization/agent-skills)
- [Context in AI agents](https://code.visualstudio.com/docs/agents/concepts/context)
- [MCP architecture](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)
- [MCP tool specification](https://modelcontextprotocol.io/specification/2025-11-25/server/tools)
- [Secure development with AI in VS Code](https://code.visualstudio.com/docs/agents/run/security)
- [API release state in ADT](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/setting-api-release-state?version=s4hana_cloud)
- [ABAP quality tools](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/ensuring-quality-of-abap-code?locale=en-US&version=sap_btp)
- [Subagents in VS Code](https://code.visualstudio.com/docs/agents/run/subagents)
