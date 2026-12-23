# Practical OO: contracts, state, and substitutability

Examine what a caller can rely on when a dependency changes, a method fails or several objects share state. The compiler checks the signature. The examples show how to specify and test the behavior that callers need.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## OODEEP-01 A method named reserve returns a reservation ID. Which promises must be explicit beyond its parameter types?

**Level:** Senior

**Short answer:** I document valid inputs, what a returned ID means and who commits the change. I also specify what may remain after a failure and how a retry is handled. I test those guarantees against each implementation.

**Reasoning and example:** Two items must be reserved together. If reserve commits the first item immediately, a failure on the second can leave a partial reservation. If the caller owns the transaction, it can decide whether to save both changes or discard them.

I use ABAP Doc to explain whether the change is buffered or permanent. Tests cover invalid input, failure on the second item and a retry with the same business request ID.

**Avoid this mistake:** An identifier can be assigned before the transaction commits. Check the persistence contract before treating it as confirmation.

**Interviewer follow-ups:**

- What state is allowed after reserve raises an exception?
- What is the result when the same business request is retried?

**Strong answer criteria:**

- Defines the state after success and failure
- States who commits
- Defines what repeated calls do

**Verification evidence:** Contract tests plus documentation covering buffered success, persistence boundary, and repeated requests.

**Read and verify this answer:**

- [SAP Learning: Documenting ABAP code](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/documenting-abap-code_ad565c7e-6ac5-4a49-95e2-e4c33268dac6) - Review ABAP Doc for parameters and exceptions. How would you document a reservation on failure?

<details>
<summary>Visual: A concrete counterexample to substitutability</summary>

![A concrete counterexample to substitutability](../visuals/deep-substitution-dispatch.svg)

A valid quantity-one call exposes a behavioral violation invisible in matching parameter types. The lower table separates redefinition from a genuinely new capability.

**Explain it:** Would downcasting every caller to Provider B repair the contract? What else besides accepted inputs must agree?

**Limit:** Hypothetical contract; a narrower published domain would lead to a different assessment. No executable interface is implied.

</details>

## OODEEP-02 A new price-provider implementation rejects quantities below ten although the interface accepts any positive quantity. Is it a valid substitute?

**Level:** Senior

**Short answer:** No. Requiring at least ten units strengthens the precondition and violates the substitution principle. A caller entitled to request one unit would fail. I keep the original contract or expose bulk pricing through a separate capability.

**Reasoning and example:** Checkout requests a price for one item. The old provider returns a quote, while the bulk provider rejects the order. The ABAP types match, but the replacement breaks an existing checkout.

I run the same contract tests against every provider, including the smallest allowed quantity, currency, errors and side effects. If the shared API must change, I plan how existing callers will migrate.

**Avoid this mistake:** Implementing an interface or passing a cast check proves type compatibility, not behavioral substitutability.

**Interviewer follow-ups:**

- Can a substitute silently return a different currency?
- Which common tests would run against every provider?

**Strong answer criteria:**

- Identifies the new restriction on valid inputs
- Checks results, errors and other changes
- Runs the same behavior tests for each provider

**Verification evidence:** A contract suite exercises minimum positive quantity, currency, failures, and repeat calls for both providers.

**Read and verify this answer:**

- [SAP Learning: Using interfaces](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/using-interfaces_e45af9bb-46e5-457b-88ef-d5ad6b0d38d7) - Trace the same interface call to two implementations. What happens when each receives a quantity of one?

<details>
<summary>Visual: A concrete counterexample to substitutability</summary>

![A concrete counterexample to substitutability](../visuals/deep-substitution-dispatch.svg)

A valid quantity-one call exposes a behavioral violation invisible in matching parameter types. The lower table separates redefinition from a genuinely new capability.

**Explain it:** Would downcasting every caller to Provider B repair the contract? What else besides accepted inputs must agree?

**Limit:** Hypothetical contract; a narrower published domain would lead to a different assessment. No executable interface is implied.

</details>

## OODEEP-03 Two unrelated services share a capability and some validation code. Should their callers depend on an abstract superclass?

**Level:** Senior

**Short answer:** I expose the shared operation through an interface and put common validation in a separate object. An abstract superclass fits when both services follow the same stable process and specialize particular steps. An ABAP class can have only one direct superclass.

**Reasoning and example:** A document exporter and a notification sender both support cancellation. A coordinator calls cancel through one interface. Each service can delegate the shared cancellation checks to a policy object while keeping its own implementation.

A family of parsers might share an entire processing sequence with a few variable steps. In that case an abstract base can own the sequence if every subtype respects the same behavior.

**Avoid this mistake:** An abstract superclass is not automatically a better contract because it can carry reusable implementation.

**Interviewer follow-ups:**

- Which invariant would the superclass enforce?
- How would the design accommodate a class already inheriting from a framework base?

**Strong answer criteria:**

- Separates what callers need from shared implementation code
- Checks whether a subclass really is a valid kind of its base
- Allows unrelated behaviors to change separately

**Verification evidence:** A responsibility sketch shows the caller's minimal interface and the owner of shared validation.

**Read and verify this answer:**

- [SAP Learning: Defining interfaces](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/defining-interfaces_ab3c7c07-bb66-424b-ba06-6cfa7cc39439) - Check which operations a caller can use through an interface shared by unrelated classes.

<details>
<summary>Visual: A concrete counterexample to substitutability</summary>

![A concrete counterexample to substitutability](../visuals/deep-substitution-dispatch.svg)

A valid quantity-one call exposes a behavioral violation invisible in matching parameter types. The lower table separates redefinition from a genuinely new capability.

**Explain it:** Would downcasting every caller to Provider B repair the contract? What else besides accepted inputs must agree?

**Limit:** Hypothetical contract; a narrower published domain would lead to a different assessment. No executable interface is implied.

</details>

## OODEEP-04 A subclass needs a different implementation and an extra mandatory input for an inherited method. Can REDEFINITION add it?

**Level:** Advanced

**Short answer:** No. REDEFINITION changes the implementation of an eligible inherited instance method while preserving its signature. I can supply the extra data during object creation if the original contract still holds. Otherwise I design a separate operation or plan an API change.

**Reasoning and example:** A specialized document formatter needs a profile. Its constructor can accept the profile while format keeps the original signature. A caller with only a base-class reference still calls format normally, and ABAP selects the subclass implementation.

I test the call through the base reference. If callers need a downcast or an undocumented setup call, the subclass no longer satisfies the original contract.

**Avoid this mistake:** Redefinition is not method overloading, and optional parameters do not automatically make every behavioral change compatible.

**Read and verify this answer:**

- [SAP: Extending a subclass](https://help.sap.com/saphelp_em900/helpdata/en/2f/8bbf7bbb4111d2958600a0c94260a5/content.htm?no_cache=true) - Redefinition preserves the inherited method signature and applies to eligible instance methods.
- [SAP: ABAP Doc class example and method uniqueness](https://help.sap.com/docs/SAP_NETWEAVER_740/468a97775123488ab3345a0c48cadd8f/f6fba4c6e1cb49c7b355319ac9c8d1cd.html) - ABAP does not support overloading a method by changing its parameter list.

<details>
<summary>Visual: A concrete counterexample to substitutability</summary>

![A concrete counterexample to substitutability](../visuals/deep-substitution-dispatch.svg)

A valid quantity-one call exposes a behavioral violation invisible in matching parameter types. The lower table separates redefinition from a genuinely new capability.

**Explain it:** Would downcasting every caller to Provider B repair the contract? What else besides accepted inputs must agree?

**Limit:** Hypothetical contract; a narrower published domain would lead to a different assessment. No executable interface is implied.

</details>

## OODEEP-05 A local test class needs access to private state. What does granting friendship expose, and what does it not imply?

**Level:** Advanced

**Short answer:** A friend can access the granting class's private and protected components. Access is one-way. Subclasses of the friend also gain that access, but the friend gets no automatic access to the private components introduced by subclasses of the granting class.

**Reasoning and example:** Class A names test class B as a friend. B can inspect A's private total. If a subclass of A adds its own private discount field, friendship with A alone will not let B read that field.

I prefer testing public behavior. If a legacy test needs internal access, a small FINAL test class limits the scope. Granting friendship to an interface also grants it to the implementing classes.

**Avoid this mistake:** Friendship also grants access to READ-ONLY attributes for writing and can bypass creation visibility. Keep the grant narrow.

**Read and verify this answer:**

- [SAP: Friendship between classes](https://help.sap.com/doc/abapdocu_751_index_htm/7.51/en-US/abenfriends.htm?from=20423&from_column=20423) - Friendship is unilateral; distinguishes friends' subclasses from subclasses of the granting class.

<details>
<summary>Visual: Construction invariants and meaningful test boundaries</summary>

![Construction invariants and meaningful test boundaries](../visuals/deep-construction-test.svg)

Invalid dependencies are rejected before use. In the successful test, the input price is controlled but the discount rule itself executes.

**Explain it:** What defect should make the assertion fail, and which private access is actually necessary?

**Limit:** The 10-percent discount is an illustrative fixture, not an application rule. Friendship details and real integration require separate checks.

</details>

## OODEEP-06 Two references point to one resource-owning object. Does clearing one reference close the resource or destroy the object?

**Level:** Senior

**Short answer:** No. CLEAR resets one reference variable. The second reference still reaches the same object. I specify who owns the resource and when that owner must close it, including on failure. Garbage collection cannot guarantee timely release of a connection or lock.

**Reasoning and example:** A coordinator and a cache refer to one session object. Clearing the coordinator's reference leaves the cached reference usable. If the coordinator owns the connection, it must explicitly close it and define what later calls through the cache should do.

If the coordinator merely borrowed the connection, closing it can break the owner's next call. I test repeated close attempts, access after closure and cleanup after errors.

**Avoid this mistake:** Clearing a reference does not call close. Release locks explicitly when the resource contract requires it.

**Interviewer follow-ups:**

- Who may close a shared or borrowed object?
- What should a second close or a call after close do?

**Strong answer criteria:**

- Separates object reachability from timely resource release
- Identifies who owns or borrows the resource
- Defines behavior after close

**Verification evidence:** Tests cover multiple aliases, explicit close, repeated close, and use after closure.

**Read and verify this answer:**

- [SAP: Initializations](https://help.sap.com/docs/abap-cloud/abap-keyword/initializations) - Initializing a reference is distinct from the garbage collector deleting an unreachable object.

<details>
<summary>Visual: Value components versus a shared referent</summary>

![Value components versus a shared referent](../visuals/deep-alias-snapshot.svg)

Two structure values own independent string values but lead to the same pricing object. The arrow targets explain why a getter can expose mutable state.

**Explain it:** Which change affects only ls_copy, and which change affects an object visible through both?

**Limit:** Conceptual object identity, not physical memory addresses or a particular sharing optimization.

</details>

## OODEEP-07 An object can be created with a missing repository and fails much later on its first business call. What would you change?

**Level:** Senior

**Short answer:** I require the repository in the constructor and check IS BOUND before accepting it. Even a mandatory reference parameter can be initial. If creation involves several dependencies or alternatives, a factory can validate and assemble them before returning the service.

**Reasoning and example:** A caller creates an approval service but forgets set_repository. The mistake surfaces much later in approve. With constructor injection, the missing or invalid dependency fails at creation and the caller knows which setup step to fix.

A connection may need a separate open operation. I document and test that lifecycle instead of hiding a slow remote call in object creation.

**Avoid this mistake:** Constructor injection does not validate an initial reference automatically, and heavy I/O is not required for good initialization.

**Interviewer follow-ups:**

- When would a factory improve error handling over constructor work?
- How do you prevent this object escaping before setup succeeds?

**Strong answer criteria:**

- Defines what a usable new object requires
- Rejects missing dependencies at creation
- Separates setup from later business operations

**Verification evidence:** Creation tests prove invalid dependencies fail immediately and valid instances need no undocumented setup call.

**Read and verify this answer:**

- [SAP Learning: Encapsulation and consistency](https://learning.sap.com/courses/basic-abap-programming/using-encapsulation-to-ensure-consistency_e3780ce0-2ba3-4d03-a09f-15ac109b0c03) - Constructors establish initial state and can report construction failure.

<details>
<summary>Visual: Construction invariants and meaningful test boundaries</summary>

![Construction invariants and meaningful test boundaries](../visuals/deep-construction-test.svg)

Invalid dependencies are rejected before use. In the successful test, the input price is controlled but the discount rule itself executes.

**Explain it:** What defect should make the assertion fail, and which private access is actually necessary?

**Limit:** The 10-percent discount is an illustrative fixture, not an application rule. Friendship details and real integration require separate checks.

</details>

## OODEEP-08 A test passes alone but fails after another test changes CLASS-DATA. Why does NEW not reliably isolate it?

**Level:** Senior

**Short answer:** NEW creates a fresh instance, but CLASS-DATA remains shared within an internal session. A previous test can leave cached values behind. I inject a fresh dependency per test or explicitly reset shared state, then exercise both call sequences.

**Reasoning and example:** The first test caches an approval limit of 100. The second supplies a limit of 200 and creates a new service. If that service still reads the cached 100, a request for 150 follows the wrong path.

I can inject a new limit provider for each test. If the application needs a cache, I check its lifetime, refresh rules and keys, including relevant user and organizational context. Resetting the test cache alone cannot fix incorrect production behavior.

**Avoid this mistake:** CLASS-DATA is shared by instances within an internal session. It provides no automatic synchronization across application servers.

**Interviewer follow-ups:**

- Does a class constructor rerun for every NEW?
- Which context must appear in a security-sensitive cache key?

**Strong answer criteria:**

- Explains how long class-level data remains
- Does not assume NEW resets shared test state
- Defines cache keys, lifetime and refresh rules

**Verification evidence:** Exercise calls A then B and B then A in separate scenarios. Both must give each call its expected result regardless of the order in which ABAP Unit runs the test methods.

**Read and verify this answer:**

- [SAP: CLASS-METHODS](https://help.sap.com/docs/abap-cloud/abap-keyword/class-methods) - Check which class data a static method can access without an instance. What could persist across two tests?

<details>
<summary>Visual: Three distinct state and memory lifetimes</summary>

![Three distinct state and memory lifetimes](../visuals/deep-memory-lifetime.svg)

Empty row slots and the initial allocation are deliberately drawn separately. A new object does not imply a new internal session or empty class cache.

**Explain it:** Why can recreating a service leave a test-order failure unchanged?

**Limit:** Allocation diagram is qualitative; measure actual ABAP memory and cache lifetime in the target context.

</details>

## OODEEP-09 A repository raises a low-level exception. Should a business service catch CX_ROOT and return an empty result?

**Level:** Senior

**Short answer:** Usually no. An empty result can hide a failed read as missing data. I catch the specific exception where I can recover or translate it into a meaningful service error. When wrapping it, I preserve the original cause in PREVIOUS.

**Reasoning and example:** A pricing service cannot reach its repository. If it returns an empty price, checkout may assume the item costs zero. I distinguish an unavailable source, a confirmed missing price and a business rejection, then test all three outcomes.

A top-level handler may catch CX_ROOT to log a failure and return safe feedback. I keep technical diagnostics available for support without exposing sensitive details to the user.

**Avoid this mistake:** A fallback value is safe only when the business contract explicitly allows it for that failure.

**Interviewer follow-ups:**

- When is catching CX_ROOT justified at an application boundary?
- What information belongs in user feedback versus technical diagnostics?

**Strong answer criteria:**

- Keeps missing data different from a failed read
- Converts errors into useful service-level meaning
- Retains the original exception cause

**Verification evidence:** Tests assert distinct not-found and technical-failure paths, including the previous exception chain.

**Read and verify this answer:**

- [SAP Learning: Working with exception classes](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/working-with-exception-classes_acd9568c-be4e-445a-a454-14c6f2cfcd2e) - Trace how PREVIOUS keeps the original exception available after the service raises a new one.

<details>
<summary>Visual: Exceptional exits and preserved causes</summary>

![Exceptional exits and preserved causes](../visuals/deep-cleanup-cause.svg)

The table names three exit paths that require separate reasoning. The exception chain carries the lower-level diagnosis through a meaningful service-level failure.

**Explain it:** Which path would a test of only propagated exceptions miss?

**Limit:** Simplified non-resumable scenarios; exact nesting and handlers determine CLEANUP execution. Resource ownership remains application-specific.

</details>

## OODEEP-10 A getter returns a reference to a mutable internal collection. Has private visibility protected the object's invariants?

**Level:** Senior

**Short answer:** No. A writable reference lets callers bypass the object's validation. I return a value copy or expose narrow read operations, and keep changes behind checked methods. If a copied table contains object references, the referenced objects may still be shared.

**Reasoning and example:** A cart's add_item method rejects a negative quantity. If get_items returns a writable reference to the real table, a caller can insert a negative quantity directly. The cart now contains an item it would have rejected through its public method.

I test whether the caller can change both the returned rows and any objects reachable through them. A promised snapshot must remain stable when the original cart changes.

**Avoid this mistake:** Copying or upcasting a reference leaves both references pointing to the same object. Another caller may still be able to change it.

**Interviewer follow-ups:**

- Does returning a table value solve reference components inside its rows?
- Which mutation should remain an operation of the owning object?

**Strong answer criteria:**

- Finds how a reference can bypass validation
- Defines who may change the data
- Checks object references inside copied rows

**Verification evidence:** Attempted external mutation cannot bypass the owner's quantity rule or alter a promised snapshot.

**Read and verify this answer:**

- [SAP: Assignment rules for reference variables](https://help.sap.com/docs/abap-cloud/abap-keyword/assignment-rules-for-reference-variables) - Reference assignment preserves the same object; static views do not clone mutable state.

<details>
<summary>Visual: Value components versus a shared referent</summary>

![Value components versus a shared referent](../visuals/deep-alias-snapshot.svg)

Two structure values own independent string values but lead to the same pricing object. The arrow targets explain why a getter can expose mutable state.

**Explain it:** Which change affects only ls_copy, and which change affects an object visible through both?

**Limit:** Conceptual object identity, not physical memory addresses or a particular sharing optimization.

</details>

## OODEEP-11 A widely used provider interface needs an optional new capability. How do you avoid forcing unrelated implementations into fake behavior?

**Level:** Senior

**Short answer:** I give the new capability its own small interface. Only providers that support it implement it. If the original interface must evolve, I check every implementation and define what happens when support is missing. Silent success can hide an unsupported operation.

**Reasoning and example:** A caller needs a price simulation. One external provider can only return real quotes. A separate simulation interface lets setup code select a capable provider or report that simulation is unavailable. Existing quote requests continue to work.

On releases supporting optional interface methods, DEFAULT FAIL raises CX_SY_DYN_CALL_ILLEGAL_METHOD if no implementation exists. DEFAULT IGNORE behaves like an empty implementation. I use it only if doing nothing genuinely satisfies the contract.

**Avoid this mistake:** An interface change affects both the callers and the classes that implement it. Test both sides before rollout.

**Interviewer follow-ups:**

- How will existing implementers activate after the interface change?
- When would a separate version be clearer than optional capability discovery?

**Strong answer criteria:**

- Checks effects on callers and implementing classes
- Does not return fake success for unsupported work
- Plans rollout and explicit unsupported-capability handling

**Verification evidence:** An implementation inventory and compatibility tests cover old clients and providers without simulation.

**Read and verify this answer:**

- [SAP: Optional interface methods](https://help.sap.com/docs/abap-cloud/abap-keywords/methods-default?version=latest) - Compare DEFAULT IGNORE and DEFAULT FAIL when a class omits the implementation.
- [SAP: Interfaces in ABAP Objects](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md#interfaces) - Check how a class implements a second interface without changing its original one.

<details>
<summary>Visual: A concrete counterexample to substitutability</summary>

![A concrete counterexample to substitutability](../visuals/deep-substitution-dispatch.svg)

A valid quantity-one call exposes a behavioral violation invisible in matching parameter types. The lower table separates redefinition from a genuinely new capability.

**Explain it:** Would downcasting every caller to Provider B repair the contract? What else besides accepted inputs must agree?

**Limit:** Hypothetical contract; a narrower published domain would lead to a different assessment. No executable interface is implied.

</details>

## OODEEP-12 An OO unit test mocks calculate_total and then asserts the mocked total. What behavior has it proved?

**Level:** Senior

**Short answer:** It mainly verifies the mock setup. To test the total, I run calculate_total with controlled prices and compare the result with an independently calculated expectation. A calculator double makes sense in a separate test of how checkout reacts to that result.

**Reasoning and example:** A 10% discount applies from 100. With a price of 100, the real calculation must produce 90. A mock configured to return 90 would keep passing even if the discount rule broke. I also test values just below and above the threshold.

In a checkout test, I can make the calculator fail and verify that posting stops. This checks how checkout handles the failure. The calculation itself has its own tests.

**Avoid this mistake:** A calculator can be the subject of one test and a double in another. Specify which behavior each test must verify.

**Interviewer follow-ups:**

- Which defect should make this test fail?
- What real integration evidence remains necessary after a double-based unit test?

**Strong answer criteria:**

- Names the real behavior being tested
- Replaces dependencies rather than the tested rule
- Derives expected results independently from the implementation

**Verification evidence:** Deliberately change the discount rule. Its calculation test should fail even if the checkout tests still pass.

**Read and verify this answer:**

- [SAP: Adding test doubles](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/add-test-doubles) - Identify the dependency the double replaces. Which calculation must still run?

<details>
<summary>Visual: Construction invariants and meaningful test boundaries</summary>

![Construction invariants and meaningful test boundaries](../visuals/deep-construction-test.svg)

Invalid dependencies are rejected before use. In the successful test, the input price is controlled but the discount rule itself executes.

**Explain it:** What defect should make the assertion fail, and which private access is actually necessary?

**Limit:** The 10-percent discount is an illustrative fixture, not an application rule. Friendship details and real integration require separate checks.

</details>

## Official references

- [SAP Learning: Documenting ABAP code](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/documenting-abap-code_ad565c7e-6ac5-4a49-95e2-e4c33268dac6)
- [SAP Learning: Using interfaces](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/using-interfaces_e45af9bb-46e5-457b-88ef-d5ad6b0d38d7)
- [SAP Learning: Defining interfaces](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/defining-interfaces_ab3c7c07-bb66-424b-ba06-6cfa7cc39439)
- [SAP: Extending a subclass](https://help.sap.com/saphelp_em900/helpdata/en/2f/8bbf7bbb4111d2958600a0c94260a5/content.htm?no_cache=true)
- [SAP: ABAP Doc class example and method uniqueness](https://help.sap.com/docs/SAP_NETWEAVER_740/468a97775123488ab3345a0c48cadd8f/f6fba4c6e1cb49c7b355319ac9c8d1cd.html)
- [SAP: Friendship between classes](https://help.sap.com/doc/abapdocu_751_index_htm/7.51/en-US/abenfriends.htm?from=20423&from_column=20423)
- [SAP: Initializations](https://help.sap.com/docs/abap-cloud/abap-keyword/initializations)
- [SAP Learning: Encapsulation and consistency](https://learning.sap.com/courses/basic-abap-programming/using-encapsulation-to-ensure-consistency_e3780ce0-2ba3-4d03-a09f-15ac109b0c03)
- [SAP: CLASS-METHODS](https://help.sap.com/docs/abap-cloud/abap-keyword/class-methods)
- [SAP Learning: Working with exception classes](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/working-with-exception-classes_acd9568c-be4e-445a-a454-14c6f2cfcd2e)
- [SAP: Assignment rules for reference variables](https://help.sap.com/docs/abap-cloud/abap-keyword/assignment-rules-for-reference-variables)
- [SAP: Interfaces in ABAP Objects](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md#interfaces)
- [SAP: Adding test doubles](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/add-test-doubles)
