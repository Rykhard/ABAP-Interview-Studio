# OO design and Clean ABAP

Explain which object owns each decision and how a test can replace its dependencies. Use the examples to compare design choices. In an interview, describe your own experience and separate team conventions from ABAP language rules.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## OO-01 Explain abstraction, encapsulation, inheritance, and polymorphism with one example.

**Level:** Core

**Short answer:** A send method abstracts delivery. Encapsulation keeps address checks inside the sender. Inheritance lets an email sender specialize a base sender. Polymorphism lets the same send call deliver an email or record a message in a test, depending on the object.

**Reasoning and example:** An approval service calls send through a notification interface. In production the user gets an email. In a unit test the sender stores the recipient and text, so the test can check both without sending a real message.

Both senders can implement the interface directly. They only need a shared base class if they also share behavior that each subclass can safely reuse.

**Avoid this mistake:** A setter for every field can let callers bypass a rule. Expose operations that keep the object valid.

**Read and verify this answer:**

- [SAP ABAP object orientation examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

<details>
<summary>Visual: OO interfaces and dependency injection</summary>

![OO interfaces and dependency injection](../visuals/classic-oo-plug-contract.svg)

The service depends on a repository contract. Production and test implementations fit the same socket; the composition boundary supplies the appropriate collaborator.

**Explain it:** Which object chooses the implementation, and what does a double-based test fail to prove?

**Limit:** The plug is a design metaphor, not a SAP connector or code signature. Injection does not itself guarantee a good abstraction or production integration.

</details>

## OO-02 What can an ABAP interface contain, and when would you use one?

**Level:** Core

**Short answer:** An ABAP interface can declare methods, types, constants, attributes and events. I use it when callers need one capability that different classes can provide. The contract should specify what happens on failure too.

**Reasoning and example:** A checkout asks a price provider for a quote. One class reads a local table, another calls a remote service, and a test double returns a known price. The checkout uses the same method for all three.

A missing price and a network outage need distinct outcomes. I keep the interface small enough to express that difference clearly. Specialized interfaces such as BAdI interfaces may have extra restrictions.

**Avoid this mistake:** Two implementations can have identical signatures yet disagree about whether a missing price is an error.

**Read and verify this answer:**

- [SAP interfaces and implementation semantics](https://help.sap.com/saphelp_snc70/helpdata/EN/c3/225b6254f411d194a60000e8353423/content.htm) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

<details>
<summary>Visual: OO interfaces and dependency injection</summary>

![OO interfaces and dependency injection](../visuals/classic-oo-plug-contract.svg)

The service depends on a repository contract. Production and test implementations fit the same socket; the composition boundary supplies the appropriate collaborator.

**Explain it:** Which object chooses the implementation, and what does a double-based test fail to prove?

**Limit:** The plug is a design metaphor, not a SAP connector or code signature. Injection does not itself guarantee a good abstraction or production integration.

</details>

## OO-03 How do ABSTRACT and FINAL affect classes and methods?

**Level:** Core

**Short answer:** An ABSTRACT class cannot be instantiated directly, even if it has no abstract methods. An ABSTRACT method needs an implementation before a subclass can be concrete. A FINAL class blocks inheritance. A FINAL method blocks further redefinition.

**Reasoning and example:** An abstract document processor can implement logging and leave process_document abstract. An invoice processor implements that step with REDEFINITION. Making the implementation FINAL prevents a further subclass from changing that step.

A FINAL class can still implement interfaces and receive dependencies through its constructor. This keeps the class replaceable through an interface even when inheritance is closed.

**Avoid this mistake:** REDEFINITION keeps the inherited signature. ABAP does not support overloading a method by changing its parameter list.

**Read and verify this answer:**

- [SAP ABAP object orientation examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

## OO-04 How do upcasting and downcasting work in ABAP Objects?

**Level:** Core

**Short answer:** An upcast exposes an object through a superclass or interface. A downcast requests a more specific type and can fail with CX_SY_MOVE_CAST_ERROR. Both references still point to the same object.

**Reasoning and example:** A payment reference can point to a card payment or a bank transfer. Before calling a card-only method, I check IS INSTANCE OF or handle the failed cast. A transfer cannot acquire card behavior just because I cast its reference.

If every caller needs the same type check, I look for a common operation that belongs in the interface.

**Avoid this mistake:** The reference's static type controls which methods are visible. The object's dynamic type determines which redefined implementation runs.

**Read and verify this answer:**

- [SAP ABAP object orientation examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

## OO-05 What is the difference between instance and static methods and constructors?

**Level:** Core

**Short answer:** An instance method has a current object, while a static method has no implicit instance. CONSTRUCTOR initializes each new object. CLASS_CONSTRUCTOR runs once per internal session when the class first needs initialization.

**Reasoning and example:** Two approval services can receive different repositories in their constructors. Each can access its own repository through me. A static method would need an explicit reference to use one of those objects. Both objects share the same CLASS-DATA in the internal session.

I keep the class constructor predictable. A large data load or remote call there can surprise the first caller and make a test depend on initialization order.

**Avoid this mistake:** CLASS-METHODS alone does not restrict object creation. Check ABSTRACT and the class's CREATE visibility.

**Read and verify this answer:**

- [SAP ABAP object orientation examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

## OO-06 When do you prefer composition over inheritance?

**Level:** Core

**Short answer:** I prefer composition when an object delegates work to a replaceable helper, such as a formatter. I use inheritance when a subclass genuinely specializes the base type and can honor every promise its callers rely on.

**Reasoning and example:** A report receives a repository, an access policy and a formatter. A test can replace just the repository. To support a new output format, I supply a different formatter and leave the calculation and access checks unchanged.

A shared base report works when the processing steps are stable and each subclass can safely follow them. I check whether a caller could use any subclass without adding special cases.

**Avoid this mistake:** Shared code alone is a weak reason to introduce inheritance. Check whether each subclass can safely replace the base type.

**Read and verify this answer:**

- [SAP Clean ABAP style guide](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.
- [SAP ABAP object orientation examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

## OO-07 How do dependency injection and dependency inversion differ?

**Level:** Core

**Short answer:** Dependency inversion is a design principle. Business rules and technical implementations rely on a shared abstraction. Dependency injection is how an object receives a dependency from outside, often through the constructor. Either can be used without the other.

**Reasoning and example:** An approval service accepts a repository interface in its constructor. Production code supplies a database repository. A test supplies one that returns a known request or simulates a read failure. The approval logic runs unchanged in both cases.

**Avoid this mistake:** Passing a concrete database class into a constructor is injection. The service can still depend directly on database details.

**Read and verify this answer:**

- [SAP Clean ABAP style guide](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

<details>
<summary>Visual: OO interfaces and dependency injection</summary>

![OO interfaces and dependency injection](../visuals/classic-oo-plug-contract.svg)

The service depends on a repository contract. Production and test implementations fit the same socket; the composition boundary supplies the appropriate collaborator.

**Explain it:** Which object chooses the implementation, and what does a double-based test fail to prove?

**Limit:** The plug is a design metaphor, not a SAP connector or code signature. Injection does not itself guarantee a good abstraction or production integration.

</details>

## OO-08 How would you apply SOLID without overengineering?

**Level:** Advanced

**Short answer:** I start with a change that is hard to make or test. I separate responsibilities, isolate likely variations, keep implementations interchangeable and give callers small interfaces. Business rules depend on those interfaces. Each extra layer should solve a specific problem.

**Reasoning and example:** Tax calculation is mixed with reading rates and printing invoices. I separate the calculation so I can test it with known values. If rates come from several sources, each provider implements the same small interface with the same rules for missing rates.

This applies single responsibility to the calculation and open/closed to new providers. Substitution requires consistent behavior. Interface segregation keeps printing out of the rate contract, and dependency inversion keeps the calculation independent of how rates are read.

**Avoid this mistake:** A class can have several methods serving one responsibility. The open/closed principle still allows existing code to change when requirements change.

**Read and verify this answer:**

- [SAP Clean ABAP style guide](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

## OO-09 What is a Factory, when do you use it, and how does it work with Strategy?

**Level:** Advanced

**Short answer:** A factory selects and creates an object. A strategy implements one version of a rule. I use a factory when several callers would repeat the same setup, then pass the chosen strategy to the service that uses it.

**Reasoning and example:** Three reports price domestic and export orders. A factory returns the appropriate calculator through a common interface. Each report calls calculate. If the country is unsupported, the factory reports an error instead of silently choosing a price rule.

A static method with CASE can be a simple factory. Factory Method lets subclasses choose the product. Abstract Factory supplies a family of related objects, such as a serializer and sender for one provider.

A factory can create a fresh object on every call. For one fixed implementation, NEW at the entry point may be enough.

**Avoid this mistake:** Returning an object alone does not make a method the Factory Method pattern. Explain who chooses which concrete object to create.

**Read and verify this answer:**

- [SAP Learning: Implementing Factory Methods](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/implementing-factory-methods_ff885b1e-5e7c-4d73-b9df-b4be5112e1fa) - Read the documented mechanism, then try the small example in your own development system.
- [SAP examples: Factory Method and Abstract Factory](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#factory-method) - Read the documented mechanism, then try the small example in your own development system.

## OO-10 What is a Facade, when is it useful, and how does it differ from Adapter?

**Level:** Advanced

**Short answer:** A Facade gives callers one simple operation for a complex subsystem. An Adapter makes an existing component usable through the interface the caller expects. They can work together, and the original transaction rules still apply.

**Reasoning and example:** A screen calls preview_delivery once. The facade reads the order, calculates package sizes and asks for a price. An adapter converts that request into the carrier API's format and maps the response back.

In a test I replace the carrier and check that a failed packaging step stops the price request. If the facade also posts documents, I document who commits and which changes can be rolled back. Adding a facade does not create a new LUW.

**Avoid this mistake:** Wrapping an unreleased SAP object does not by itself make that underlying dependency released, cloud compliant, or clean-core Level A.

**Read and verify this answer:**

- [SAP examples: Facade](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#facade) - Read the documented mechanism, then try the small example in your own development system.
- [SAP: a RAP facade over existing BAPIs](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/reference-scenario-material-classification) - This is a larger RAP integration example. A facade interface does not remove the underlying BAPI transaction requirements.

<details>
<summary>Visual: OO interfaces and dependency injection</summary>

![OO interfaces and dependency injection](../visuals/classic-oo-plug-contract.svg)

The service depends on a repository contract. Production and test implementations fit the same socket; the composition boundary supplies the appropriate collaborator.

**Explain it:** Which object chooses the implementation, and what does a double-based test fail to prove?

**Limit:** The plug is a design metaphor, not a SAP connector or code signature. Injection does not itself guarantee a good abstraction or production integration.

</details>

<details>
<summary>Visual: Clean Core wrapper dependency</summary>

![Clean Core wrapper dependency](../visuals/clean-core-wrapper.svg)

Trace dependencies across the wrapper instead of classifying the solution from its visible surface alone.

**Explain it:** What evidence would let you accept a classic SAP dependency responsibly?

**Limit:** A governance review must consider technology restrictions, classifications and lifecycle risk.

</details>

## OO-11 What is Singleton in ABAP, how do you implement it, and when would you use it?

**Level:** Advanced

**Short answer:** A typical ABAP Singleton shares one object within an internal session. CREATE PRIVATE restricts construction. A static get_instance method creates the object on first use and returns the saved reference thereafter. I use it only when that shared lifetime is useful.

**Reasoning and example:** A report repeatedly reads the same configuration. A Singleton can cache it for that internal session. Another session has its own instance, even for the same user. I specify when the cache expires and how a test can start with clean state.

A current order or approver belongs to one operation. Putting it in a long-lived object risks exposing stale values to the next operation. If sharing is unnecessary, I pass an ordinary service through an interface.

**Avoid this mistake:** A singleton does not synchronize business updates across sessions, work processes, application servers, or users.

**Read and verify this answer:**

- [SAP: implementing a Singleton buffer](https://help.sap.com/docs/CP/c0d02c4330c34b3abca88bdd57eaccfc/71c0abf0e9bc4e3c84f82183890bd792.html?locale=en-US) - Study the instance access mechanism. A transaction buffer additionally needs its documented cleanup lifecycle.
- [SAP Learning: controlling object creation](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/implementing-factory-methods_ff885b1e-5e7c-4d73-b9df-b4be5112e1fa) - Read the documented mechanism, then try the small example in your own development system.

## OO-12 How do ABAP OO events differ from durable business events?

**Level:** Advanced

**Short answer:** RAISE EVENT invokes registered ABAP OO handlers synchronously in the current session. A durable business event must survive a session ending or a delivery failure. It needs a mechanism that coordinates publication with a successful save and supports recovery.

**Reasoning and example:** When a user double-clicks an ALV row, a controller registered with SET HANDLER can open the selected order immediately. Once the session ends, that event cannot be replayed as a stored message.

An external approval workflow should start only for a saved order. I check how the system records the event, retries failed deliveries and recognizes duplicates so a retry cannot start a second approval.

**Avoid this mistake:** RAISE EVENT by itself does not persist a message or guarantee workflow creation after a commit.

**Read and verify this answer:**

- [SAP ABAP object orientation examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

<details>
<summary>Visual: Duplicate events and stale approvals</summary>

![Duplicate events and stale approvals](../visuals/event-idempotency.svg)

The event identity and current business state decide whether to apply, ignore or reject the request.

**Explain it:** Two consumers process the same event simultaneously: what prevents a double effect?

**Limit:** Exact transactional deduplication mechanisms depend on the chosen infrastructure.

</details>

## OO-13 What would you change first in a difficult legacy ABAP method?

**Level:** Core

**Short answer:** I first identify what callers expect, including errors and transaction ownership. I capture that behavior in tests, then isolate one responsibility at a time. A calculation with clear inputs and outputs is often a safe first change.

**Reasoning and example:** A posting method reads settings, calculates a discount and saves the document. I test discount thresholds and rejected inputs, extract the calculation and compare results. I leave the commit, authorization checks and locks in place while I verify their callers.

I review naming separately from behavior. Prefixes such as lt_ for tables, ls_ for structures and co_ for constants are team conventions, not ABAP syntax requirements.

**Avoid this mistake:** Mixing a large formatting change with a change to posting rules makes a regression harder to spot.

**Read and verify this answer:**

- [SAP Clean ABAP style guide](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

## OO-14 How do you make an OO design testable, and what should ABAP Unit assert?

**Level:** Core

**Short answer:** I run the real business rule with replaceable dependencies for data, time or external calls. ABAP Unit should check observable results, errors and required side effects for normal cases, boundaries and failures. I verify real integrations separately.

**Reasoning and example:** An approval rule sends amounts strictly above a limit of 100 to a manager. I test 99, 100 and 101. Only 101 should trigger escalation. If the repository fails, the request must not be approved by default.

A repository double supplies the data. A separate integration test checks the actual database, permissions and save. Coverage can show missed statements, but high coverage alone cannot tell me whether the expected results were right.

**Avoid this mistake:** A test that only checks for normal return can pass with the wrong result. Assert the expected outcome independently.

**Read and verify this answer:**

- [SAP Clean ABAP style guide](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md) - Compare the language contract with the Clean ABAP design guidance. Project conventions can differ from style recommendations.

<details>
<summary>Visual: OO interfaces and dependency injection</summary>

![OO interfaces and dependency injection](../visuals/classic-oo-plug-contract.svg)

The service depends on a repository contract. Production and test implementations fit the same socket; the composition boundary supplies the appropriate collaborator.

**Explain it:** Which object chooses the implementation, and what does a double-based test fail to prove?

**Limit:** The plug is a design metaphor, not a SAP connector or code signature. Injection does not itself guarantee a good abstraction or production integration.

</details>

<details>
<summary>Visual: Testing scope and evidence</summary>

![Testing scope and evidence](../visuals/test-evidence-pyramid.svg)

The widening base suggests many focused checks, but there is no mandatory numerical ratio.

**Explain it:** Which risk remains after an ABAP Unit test with doubles passes?

**Limit:** Conceptual coverage map, not a count of tests actually run in SAP.

</details>

## OO-15 How does MVC separate responsibilities?

**Level:** Core

**Short answer:** The model provides data and state. The view displays that data and captures input. The controller handles user actions and coordinates changes. In a client-server app, the backend must still enforce business rules and permissions.

**Reasoning and example:** In SAPUI5 a view binds an order list to a model. When the user presses Submit, the controller requests the action. The service checks permissions and the order state. Once the model contains the new status, data binding updates the screen.

I test the controller's response to a rejection and separately call the service with a user who lacks permission. The service should reject that call even if the screen would have disabled the button.

**Avoid this mistake:** Keep business rules on the server. In UI5, data binding can update the view without rebuilding it by hand.

**Read and verify this answer:**

- [SAPUI5: Use the MVC Concept](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/07afcf400eb344c2916e4eb3a400ff7b.html?version=1.148) - SAPUI5 example of the responsibility split. Select the documentation version matching the target application; MVC does not relocate backend business rules into the browser.

## OO-16 Singleton, Factory or Facade: how do you choose with a simple example?

**Level:** Core

**Short answer:** A Factory decides which object to create. A Singleton controls how many instances are shared in a given scope. A Facade simplifies a sequence of calls. I choose the pattern that solves the actual creation, lifetime or coordination problem.

**Reasoning and example:** A delivery facade reads an order, calculates packaging and requests a quote. A factory chooses the carrier calculator. A singleton could cache read-only settings within the internal session if refresh rules are clear.

The three decisions are independent. If the report has one fixed calculation and no shared state, ordinary object creation may be enough.

**Avoid this mistake:** A Factory does not require Singleton, and a Facade does not automatically add COMMIT, retries, authorization or transactional safety.

**Read and verify this answer:**

- [SAP Learning: Factory Methods](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/implementing-factory-methods_ff885b1e-5e7c-4d73-b9df-b4be5112e1fa) - Read the documented mechanism, then try the small example in your own development system.
- [SAP examples: OO design patterns](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md) - Read the documented mechanism, then try the small example in your own development system.

## OO-17 Two NEW calls create two objects. How often do constructor and class_constructor run, and in what order?

**Level:** Core

**Short answer:** For two successful NEW calls on the same class, CONSTRUCTOR runs twice. CLASS_CONSTRUCTOR runs once per internal session. If the class is first used by NEW, the static constructor runs first. If already initialized, only the two instance constructors run.

**Reasoning and example:** Create a helper for order 7, then one for order 9. On first use, CLASS_CONSTRUCTOR runs, followed by CONSTRUCTOR for 7 and CONSTRUCTOR for 9. Each object gets its own ID through IMPORTING. A COMMIT in between does not reset the class.

Accessing a static attribute or calling a static method can trigger initialization earlier. Referring to a type or constant alone does not. The runtime calls CLASS_CONSTRUCTOR without parameters.

In an inheritance hierarchy, static constructors run from superclass to subclass. An explicit subclass constructor calls super->constructor( ) with required parameters before accessing its own instance components. Without its own constructor, the subclass uses the inherited constructor interface and implicit parent initialization.

**Avoid this mistake:** Each internal session can initialize the class independently. Pass order-specific data to the instance constructor.

**Read and verify this answer:**

- [SAP: CLASS_CONSTRUCTOR](https://help.sap.com/docs/abap-cloud/abap-keyword/class-methods-class-constructor?locale=en-US&state=PRODUCTION&version=latest) - Check when class initialization runs and how superclass initialization affects it.
- [SAP: instance and static constructors](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md) - See constructors and inheritance. The example uses local classes and makes no assumptions about how an HTTP framework manages sessions.
- [SAP Learning: encapsulation and initialization](https://learning.sap.com/courses/basic-abap-programming/using-encapsulation-to-ensure-consistency_e3780ce0-2ba3-4d03-a09f-15ac109b0c03) - Practice the difference between initializing each object and initializing shared class state.

## Official references

- [SAP Clean ABAP style guide](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md)
- [SAP ABAP object orientation examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md)
- [SAP interfaces and implementation semantics](https://help.sap.com/saphelp_snc70/helpdata/EN/c3/225b6254f411d194a60000e8353423/content.htm)
