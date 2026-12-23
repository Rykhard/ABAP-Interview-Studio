# Practical ABAP design patterns and trade-offs

Use each pattern to solve a specific problem and explain the tradeoff. These scenarios build on OO-09 through OO-12. Verify RAP transaction rules, access checks, API release status and syntax in the target system before using an example.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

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

## PAT-02 A posting integration needs matching serializer and sender implementations for each provider. Is one static factory sufficient?

**Level:** Senior

**Short answer:** A static factory can return a validated pair for a small, fixed provider list. Abstract Factory helps when each provider supplies a family of compatible objects that evolve together. Factory Method delegates the choice of product to subclasses.

**Reasoning and example:** Provider A expects its own message format. If the caller independently selects a serializer and sender, it may send A's format through B's client. A single factory operation can return the two compatible objects together.

As the provider family grows, I can introduce one factory interface with a creation method for each product. I test every supported configuration and require an explicit error for unknown providers.

**Avoid this mistake:** A silent fallback may send a document to the wrong provider. A static creation method alone does not implement the Factory Method pattern.

**Interviewer follow-ups:**

- What concrete invalid combination must construction prevent?
- When would adding a creator subclass be better than changing a configuration map?

**Strong answer criteria:**

- Distinguishes simple factory, Factory Method and Abstract Factory
- Names which related objects must be compatible
- Checks unknown configuration and future changes

**Verification evidence:** Test every provider and an unknown provider. Check that the factory never pairs a serializer from one provider with a sender from another.

**Read and verify this answer:**

- [SAP ABAP pattern examples: Abstract Factory](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#abstract-factory) - Primary SAP demonstration of the mechanism; the interview scenario and trade-off analysis here are original. Examples require target-release review and are not production templates.
- [SAP Factory Method pattern](https://help.sap.com/docs/SUPPORT_CONTENT/abapobjects/3353524416.html) - Supports subclass-controlled creation; the simple-factory comparison is explanatory analysis.

<details>
<summary>Visual: Three factory choices and a concrete family constraint</summary>

![Three factory choices and a concrete family constraint](../visuals/patterns-factory-families.svg)

The family boundary prevents an A serializer from being combined accidentally with a B sender. The table distinguishes a simple choice from subclass creation and related-product creation.

**Explain it:** What invalid combination does this factory prevent, and when would a simple factory be enough?

**Limit:** Provider compatibility is a fictional fixture. Pattern names do not grant API release eligibility, security or transaction guarantees.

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

## PAT-04 You want timing, diagnostic logging and retries around an outbound service. Would stacked Decorators be safe?

**Level:** Senior

**Short answer:** Decorators can share one service interface, but their order determines whether logging and timing cover each attempt or the whole operation. I retry only when repeat execution is safe. A timeout may leave the remote outcome unknown.

**Reasoning and example:** A service makes three attempts. A logging decorator outside the retry loop records one request. Inside the loop it records three attempts. A common request ID links them so support can distinguish attempts from separate operations.

I test errors and results through the whole chain. Logs should omit sensitive data. I distinguish optional diagnostics from mandatory audit records and define what a logging failure means for each.

**Avoid this mistake:** An automatic retry after a timed-out POST can create a second document if the receiver already processed the first call.

**Interviewer follow-ups:**

- Which wrapper should count attempts and which should measure total latency?
- How does a timeout after remote success affect the retry policy?

**Strong answer criteria:**

- Preserves the service results and errors
- Explains how wrapper order changes observation
- Does not assume retry automatically prevents duplicate effects

**Verification evidence:** Change the wrapper order. Simulate a temporary read failure, a lost response after a write and a logging failure. Check the returned result and count the writes.

**Read and verify this answer:**

- [SAP ABAP pattern examples: Decorator](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#decorator) - Primary SAP demonstration of the mechanism; the interview scenario and trade-off analysis here are original. Examples require target-release review and are not production templates.
- [SAP Clean ABAP: explicit failure flow](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md#focus-on-the-happy-path-or-error-handling-but-not-both) - Supports the stated design or testability principle; concrete scenario decisions are contextual recommendations.

<details>
<summary>Visual: Adapter, Facade and Decorator with observable outcomes</summary>

![Adapter, Facade and Decorator with observable outcomes](../visuals/patterns-adapter-facade-decorator.svg)

Mapping, orchestration and added behavior are different responsibilities. The lower example shows why wrapper order changes whether a log records one logical call or two attempts.

**Explain it:** Where would you translate an explicit clear, stop after a failed check, and record retry attempts?

**Limit:** The retry example is deliberately an eligible read. Write retries need the actual idempotency and uncertainty contract; no pattern automatically supplies it.

</details>

## PAT-05 Three handlers can route a request to an approver. The first matching rule should win. How would you implement and test Chain of Responsibility?

**Level:** Senior

**Short answer:** I order handlers by priority and stop at the first successful match. A handler can select a route, decline to handle the request or report a failure. Only a decline advances to the next handler. I also define what happens if none match.

**Reasoning and example:** A high-value order qualifies for both a senior approver and a regional approver. I put the high-value rule first. If that lookup fails, the request must stop before reaching the regional fallback. The coordinator records the selected rule and applies its decision.

I test overlapping matches, no match, a handler error and a change of priority. I check the chosen route and which handlers actually ran.

**Avoid this mistake:** If every validation must run, use an explicit validation sequence. A first-match chain skips later handlers by design.

**Interviewer follow-ups:**

- What happens when two handlers match?
- How is a configuration error different from a valid request with no applicable route?

**Strong answer criteria:**

- Defines rule order and each routing outcome
- Separates first-match routing from running all validations
- Explains the selected route and controls data changes

**Verification evidence:** Test overlapping rules, no match, a handler error and a change of priority. Check which handlers ran and which route was selected.

**Read and verify this answer:**

- [SAP ABAP pattern examples: Chain of Responsibility](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#chain-of-responsibility) - Primary SAP demonstration of the mechanism; the interview scenario and trade-off analysis here are original. Examples require target-release review and are not production templates.

<details>
<summary>Visual: First-match routing and idempotent command execution</summary>

![First-match routing and idempotent command execution](../visuals/patterns-chain-command.svg)

The 700 EUR request exceeds the team lead’s 500 EUR limit and goes to the manager. The selected operation then needs its own durable identity to handle duplicate delivery safely.

**Explain it:** What changes if all rules must run, and what must a repeated SUBMIT-42 return?

**Limit:** Routing thresholds and command identity are fictional. The actual business transition, persistence and compensation contracts must be designed separately.

</details>

## PAT-06 A local ABAP event updates an ALV, and the team proposes another handler to start an external workflow. What boundary has changed?

**Level:** Senior

**Short answer:** The ALV refresh is a local notification. Starting an external workflow requires reliable delivery tied to a successful business save. I use a supported publication mechanism with retries and duplicate detection, because SET HANDLER alone does not persist events.

**Reasoning and example:** An ALV listener refreshes the screen immediately. If a local handler also starts a remote approval and the order later fails to save, the approver receives a task for an uncommitted order. I test that failure and delayed delivery after an outage.

I also manage local handler lifetimes. Repeating the same SET HANDLER registration for the same event can return sy-subrc = 4 because it already exists. Separate listener instances can each receive the event. Neither arrangement makes delivery durable.

**Avoid this mistake:** The receiver should recognize an already processed submission so a repeated event cannot start a second workflow.

**Interviewer follow-ups:**

- Which part of the design survives an application-server restart?
- What if one local listener fails after another already changed its state?

**Strong answer criteria:**

- Separates local notification from messages that survive failures
- Connects external work to saved business changes
- Defines handling for listener and delivery failures

**Verification evidence:** Test local listener registration separately from rejected save, duplicate event and delayed workflow delivery cases.

**Read and verify this answer:**

- [SAP: SET HANDLER](https://help.sap.com/docs/abap-cloud/abap-keyword/set-handler?locale=en-US&state=PRODUCTION&version=latest) - Check sy-subrc when the same handler is already registered for an event.
- [SAP Observer pattern](https://help.sap.com/docs/SUPPORT_CONTENT/abapobjects/3353524082.html) - Describes ABAP event-based observation; it does not claim durable messaging.
- [SAP RAP business events](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/0b925bc556d4491aad395b21ec2566ff.html) - Supports the separate RAP business-event mechanism and its lifecycle.

<details>
<summary>Visual: Observer delivery and hidden singleton state</summary>

![Observer delivery and hidden singleton state](../visuals/patterns-observer-lifetime.svg)

A registered local handler can update an ALV, while an external process needs transactional publication and durable processing evidence. Session-shared mutable state is a separate source of repeated-test failures.

**Explain it:** Which facts survive a process restart, and which request-specific values must not be cached implicitly?

**Limit:** The lower path describes required responsibilities, not an automatic feature of ABAP Objects events. Verify the chosen event infrastructure and service lifetime.

</details>

## PAT-07 A command object represents Submit and can be queued or retried. Does using Command make execution idempotent or undoable?

**Level:** Senior

**Short answer:** No. Command encapsulates the operation and its inputs. Safe retries require a stable operation ID, recorded outcome and duplicate handling. Undo needs a valid business reversal. A posted document may require a separate compensating document.

**Reasoning and example:** A Submit command posts a document, but the reply is lost. A retry with the same ID and input should find the existing result. The same ID with conflicting data should trigger the documented conflict rule.

For a durable queue I store a versioned data record and reconstruct an allowed command at execution time. I recheck state and permissions. If a document is already committed, I use the supported reversal process and record the reason.

**Avoid this mistake:** An object reference in ABAP memory cannot serve as a persistent queue record across sessions.

**Interviewer follow-ups:**

- What result should a retry return after the first response was lost?
- How would you evolve a persisted command payload across application releases?

**Strong answer criteria:**

- Separates packaging an action from safe execution
- Defines a saved operation ID and repeat-call behavior
- Uses a business reversal where simple undo is impossible

**Verification evidence:** Retry after a lost response, reuse an ID with different data and run an older command after an upgrade. Check that one request causes only one business change.

**Read and verify this answer:**

- [SAP ABAP pattern examples: Command](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#command) - Primary SAP demonstration of the mechanism; the interview scenario and trade-off analysis here are original. Examples require target-release review and are not production templates.
- [SAP LUWs in ABAP](https://help.sap.com/docs/abap-cloud/abap-concepts/luws-in-abap) - Provides the transaction boundary; command replay and compensation are design decisions in this scenario.

<details>
<summary>Visual: First-match routing and idempotent command execution</summary>

![First-match routing and idempotent command execution](../visuals/patterns-chain-command.svg)

The 700 EUR request exceeds the team lead’s 500 EUR limit and goes to the manager. The selected operation then needs its own durable identity to handle duplicate delivery safely.

**Explain it:** What changes if all rules must run, and what must a repeated SUBMIT-42 return?

**Limit:** Routing thresholds and command identity are fictional. The actual business transition, persistence and compensation contracts must be designed separately.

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

## PAT-10 A service obtains every dependency from a global factory inside its methods. How would you introduce dependency injection without building a framework?

**Level:** Senior

**Short answer:** I move object creation to the application entry point and pass required dependencies through the service constructor as interfaces. A small factory can assemble them. If a framework owns the constructor, I delegate business logic to a service I can construct myself.

**Reasoning and example:** An approval method looks up a repository and posting client in a global factory on every call. I supply both objects when building the approval service. A unit test gives it known requests and a client that cannot post externally.

I verify production assembly separately. In a RAP handler I respect framework construction rules and use delegation or a supported test seam. Moving the same global lookup into a service locator would leave the dependencies hidden.

**Avoid this mistake:** A Service Locator can still hide required dependencies if business methods perform their own global lookups.

**Interviewer follow-ups:**

- Which object owns construction in a framework-created RAP handler?
- How would a newly added dependency become visible to existing tests?

**Strong answer criteria:**

- Separates constructing dependencies from business decisions
- Supplies dependencies explicitly within framework rules
- Checks production setup and safe replacements in tests

**Verification evidence:** Instantiate the application service with doubles, assert no live dependency access, and test the production factory's intended object graph independently.

**Read and verify this answer:**

- [SAP Clean ABAP: dependency injection](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md#use-dependency-inversion-to-inject-test-doubles) - Supports the stated design or testability principle; concrete scenario decisions are contextual recommendations.
- [SAP ABAP test isolation examples](https://github.com/SAP-samples/abap-test-isolation-examples) - Provides primary examples of isolation techniques; select tools supported on the target release.

<details>
<summary>Visual: Strategy versus Template Method in approval rules</summary>

![Strategy versus Template Method in approval rules](../visuals/patterns-strategy-template.svg)

The same 700 EUR request receives different policy decisions through the same Strategy contract. Template Method instead fixes a call skeleton and exposes deliberate subclass steps.

**Explain it:** Which part varies, who selects it, and which object keeps transaction ownership?

**Limit:** Conceptual pattern comparison, not executable ABAP or a universal approval rule. Framework-owned construction may require a supported delegation seam.

</details>

<details>
<summary>Visual: Repository read semantics and proportional abstraction</summary>

![Repository read semantics and proportional abstraction](../visuals/patterns-repository-contract.svg)

A direct persistence read returns 100 while the transaction already sees 120. The repository seam is valuable only if its real implementation honors the state contract required by the caller.

**Explain it:** Which integration test catches a mockable repository that reads the wrong state, and when is no new abstraction needed?

**Limit:** Conceptual read semantics rather than an SQL isolation guarantee. The specific BO, EML operation, authorization and target release remain authoritative.

</details>

## PAT-11 A small report has one stable calculation. A reviewer requests Strategy, Abstract Factory and Repository 'for clean architecture'. How do you respond?

**Level:** Senior

**Short answer:** I ask which change or test each abstraction would simplify. A stable calculation may need only a clearly named method with boundary tests. I add a separate interface for an external dependency or a Strategy when real rules start to vary.

**Reasoning and example:** A report computes a tax base using one rule and values already in memory. I can test it with plain inputs and expected totals. A repository adds little when there is no data access to separate.

If tax rates later come from a remote provider, an interface lets tests supply rates and failures. A second calculation rule could justify Strategy. Abstract Factory becomes relevant when I need several compatible components per provider.

**Avoid this mistake:** Measure the benefit by which changes and tests become simpler, regardless of the number of classes.

**Interviewer follow-ups:**

- Which expected change would justify the next abstraction?
- What testing benefit can you demonstrate before adding another interface?

**Strong answer criteria:**

- Connects each extra layer to a real problem
- Keeps the design simple while making outside calls testable
- Names a concrete future change that would justify another layer

**Verification evidence:** Compare the edits and tests needed for the same change with and without the extra interface. Keep it if the benefit is clear.

**Read and verify this answer:**

- [SAP Clean ABAP: abstraction level](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md#descend-one-level-of-abstraction) - Supports the stated design or testability principle; concrete scenario decisions are contextual recommendations.
- [SAP Clean ABAP: focused responsibilities](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md#keep-methods-small) - Supports the stated design or testability principle; concrete scenario decisions are contextual recommendations.

<details>
<summary>Visual: Three factory choices and a concrete family constraint</summary>

![Three factory choices and a concrete family constraint](../visuals/patterns-factory-families.svg)

The family boundary prevents an A serializer from being combined accidentally with a B sender. The table distinguishes a simple choice from subclass creation and related-product creation.

**Explain it:** What invalid combination does this factory prevent, and when would a simple factory be enough?

**Limit:** Provider compatibility is a fictional fixture. Pattern names do not grant API release eligibility, security or transaction guarantees.

</details>

<details>
<summary>Visual: Repository read semantics and proportional abstraction</summary>

![Repository read semantics and proportional abstraction](../visuals/patterns-repository-contract.svg)

A direct persistence read returns 100 while the transaction already sees 120. The repository seam is valuable only if its real implementation honors the state contract required by the caller.

**Explain it:** Which integration test catches a mockable repository that reads the wrong state, and when is no new abstraction needed?

**Limit:** Conceptual read semantics rather than an SQL isolation guarantee. The specific BO, EML operation, authorization and target release remain authoritative.

</details>

## PAT-12 A factory selects country approval Strategies from configuration. How do you keep that combination safe, explainable and testable?

**Level:** Senior

**Short answer:** I map approved country and policy values to known strategies. Missing or unknown configuration stops approval with a clear error. I test factory selection separately from rule behavior, then run shared contract tests for every strategy. I record which policy produced the decision.

**Reasoning and example:** A request starts under policy version 1. Before the manager replies, version 2 takes effect. I define whether pending requests keep version 1 or must be reevaluated. The decision history should explain which version applied.

I test each configuration, an unsupported country and an ordinary rejection by a valid rule. Dynamic class creation still requires allowed dependencies and release checks in ABAP Cloud.

**Avoid this mistake:** Map country codes to approved implementations. Never approve a request by default when strategy selection fails.

**Interviewer follow-ups:**

- What should happen to a pending request after the configured policy changes?
- Which tests distinguish factory-selection failure from a correct rule rejecting the request?

**Strong answer criteria:**

- Separates choosing the strategy from running it
- Rejects unsupported configuration safely
- Defines policy versions and shared behavior rules

**Verification evidence:** Test supported and unknown countries, policy changes during pending approvals and identical contract assertions against every Strategy.

**Read and verify this answer:**

- [SAP ABAP pattern examples: Strategy](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#strategy) - Primary SAP demonstration of the mechanism; the interview scenario and trade-off analysis here are original. Examples require target-release review and are not production templates.
- [SAP ABAP pattern examples: object creation alternatives](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#factory-method) - Primary SAP demonstration of the mechanism; the interview scenario and trade-off analysis here are original. Examples require target-release review and are not production templates.

<details>
<summary>Visual: Strategy versus Template Method in approval rules</summary>

![Strategy versus Template Method in approval rules](../visuals/patterns-strategy-template.svg)

The same 700 EUR request receives different policy decisions through the same Strategy contract. Template Method instead fixes a call skeleton and exposes deliberate subclass steps.

**Explain it:** Which part varies, who selects it, and which object keeps transaction ownership?

**Limit:** Conceptual pattern comparison, not executable ABAP or a universal approval rule. Framework-owned construction may require a supported delegation seam.

</details>

<details>
<summary>Visual: Three factory choices and a concrete family constraint</summary>

![Three factory choices and a concrete family constraint](../visuals/patterns-factory-families.svg)

The family boundary prevents an A serializer from being combined accidentally with a B sender. The table distinguishes a simple choice from subclass creation and related-product creation.

**Explain it:** What invalid combination does this factory prevent, and when would a simple factory be enough?

**Limit:** Provider compatibility is a fictional fixture. Pattern names do not grant API release eligibility, security or transaction guarantees.

</details>

## Official references

- [SAP ABAP pattern examples: Strategy](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#strategy)
- [SAP ABAP pattern examples: Template Method](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#template-method)
- [SAP ABAP pattern examples: Abstract Factory](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#abstract-factory)
- [SAP Factory Method pattern](https://help.sap.com/docs/SUPPORT_CONTENT/abapobjects/3353524416.html)
- [SAP ABAP pattern examples: Adapter](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#adapter)
- [SAP ABAP pattern examples: Facade](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#facade)
- [SAP ABAP pattern examples: Decorator](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#decorator)
- [SAP Clean ABAP: explicit failure flow](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md#focus-on-the-happy-path-or-error-handling-but-not-both)
- [SAP ABAP pattern examples: Chain of Responsibility](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#chain-of-responsibility)
- [SAP Observer pattern](https://help.sap.com/docs/SUPPORT_CONTENT/abapobjects/3353524082.html)
- [SAP RAP business events](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/0b925bc556d4491aad395b21ec2566ff.html)
- [SAP ABAP pattern examples: Command](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#command)
- [SAP LUWs in ABAP](https://help.sap.com/docs/abap-cloud/abap-concepts/luws-in-abap)
- [SAP ABAP pattern examples: data-access isolation examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#data-access-object-dao)
- [SAP RAP implementation contract](https://help.sap.com/docs/abap-cloud/abap-rap/general-rap-bo-implementation-contract)
- [SAP ABAP pattern examples: Singleton](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#singleton)
- [SAP Clean ABAP: state lifetime](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md#dont-mix-stateful-and-stateless-in-the-same-class)
- [SAP Clean ABAP: dependency injection](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md#use-dependency-inversion-to-inject-test-doubles)
- [SAP ABAP test isolation examples](https://github.com/SAP-samples/abap-test-isolation-examples)
- [SAP Clean ABAP: abstraction level](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md#descend-one-level-of-abstraction)
- [SAP Clean ABAP: focused responsibilities](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md#keep-methods-small)
- [SAP ABAP pattern examples: object creation alternatives](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#factory-method)
