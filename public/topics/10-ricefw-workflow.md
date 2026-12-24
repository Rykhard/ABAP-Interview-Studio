# RICEFW, enhancements, and workflow

Start with the business outcome, recovery after a failure and the available extension options in your edition of S/4HANA. The SAP GUI transactions illustrate classic diagnostics in systems that support them. Public cloud systems can require different tools.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## RICEFW-01 What does RICEFW mean, and how would you scope a deliverable?

**Level:** Core

**Short answer:** RICEFW stands for Reports, Interfaces, Conversions, Enhancements, Forms and Workflows. To estimate one deliverable, I define the business result, data volume, users, target system and failure handling. I also agree on acceptance criteria and who will support it.

**Reasoning and example:** A supplier migration includes cleaning data, mapping fields, checking required values and loading through a supported interface. Before estimating I ask how to identify duplicates and whether a standard migration object already covers the fields.

At cutover I reconcile source and target supplier counts, record rejected rows and agree who can restart a failed load safely.

**Avoid this mistake:** RICEFW is a delivery classification, not a requirement to build custom code when standard functionality already fits.

**Read and verify this answer:**

- [SAP migration cockpit: objects, mapping, simulation and monitoring](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/29193bf0ebdd4583930b2176cb993268/2f0dbe4111214bcf9b2d57eca26f0525.html) - Use the migration object and field mappings to scope the sample supplier load.

## RICEFW-02 How do you choose between a standard API, IDoc, migration tooling, and BDC?

**Level:** Core

**Short answer:** For a one-time migration I check delivered migration objects first. For ongoing integration I compare supported APIs and IDoc scenarios by fields, throughput and recovery. I reserve BDC for suitable classic systems because it depends on screen flow.

**Reasoning and example:** A supplier load needs every mandatory field and a report of rejected rows. If the migration tool provides both, a permanent interface adds little. For a daily supplier feed, I check whether the sender needs an immediate result or can handle asynchronous status updates.

A screen or configuration change can break a BDC recording. In ABAP Cloud I check the released APIs available in that environment. An existing BAPI may lack fields, lack release for cloud use or be unsuitable for mass loads.

**Avoid this mistake:** Check each BAPI's classification and supported use. Its name alone proves neither Clean Core Level B nor suitability for mass loading.

**Read and verify this answer:**

- [SAP migration cockpit: objects, mapping, simulation and monitoring](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/29193bf0ebdd4583930b2176cb993268/2f0dbe4111214bcf9b2d57eca26f0525.html) - Check whether your edition offers a migration object for this one-time load and which data it covers.
- [SAP IDoc control record, message type, basic type, and extension](https://help.sap.com/saphelp_snc700_ehp01/helpdata/en/78/2177f051ce11d189570000e829fbbd/content.htm) - Compare the message type, basic type and extension with the data the recurring interface must send.

## ENH-01 How do you choose an ABAP enhancement for a business requirement?

**Level:** Core

**Short answer:** Check standard settings first. Then look for a supported extension that runs at the right moment, receives the required data and permits the intended change. Prefer a documented BAdI that meets those conditions.

**Reasoning and example:** An order must be rejected if an item lacks a required reference. Where available, SD_SLS_CHECK_BEFORE_SAVE can stop the save. SD_SLS_MODIFY_ITEM can populate custom item fields. Use the one whose purpose matches the requirement.

Test both manual entry and any API used to create orders. Verify which paths reach the check.

**Avoid this mistake:** A nearby source enhancement may expose the fields you need without providing a supported way to reject the document.

**Read and verify this answer:**

- [SAP BAdIs for sales documents](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/7b24a64d9d0941bda1afa753263d9e39/66a2f4107e754be68a458408eb332d91.html) - Check which sales document BAdI can cancel a save.
- [Comparing sales document BAdIs by timing and scope](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a376cd9ea00d476b96f18dea1247e6a5/520927d31e7a4b2580f6723c5e440541.html) - Compare when checks run and which fields can be changed.

## RICEFW-03 How do a user exit, a customer exit and a BAdI differ?

**Level:** Core

**Short answer:** A classic SD user exit is an application routine. A customer exit uses a CMOD project to extend a function, screen or menu. A Business Add-In (BAdI) lets a class implement an interface that the application calls.

**Reasoning and example:** Look at how the application calls your code. In classic SD, PERFORM can invoke a USEREXIT routine. CALL CUSTOMER-FUNCTION invokes a function module exit when the corresponding project is active. GET BADI and CALL BADI identify a kernel-based BAdI.

For a BAdI, check whether filters restrict the company codes for which the implementation runs.

**Avoid this mistake:** Some teams call every extension a user exit. Ask for the actual call site before choosing a tool.

**Read and verify this answer:**

- [SAP examples of SD routines in MV45AFZZ](https://help.sap.com/docs/sap-solution-sales-configuration/installation/sap-erp-implicit-enhancements) - Find the routines supplied in the SD include MV45AFZZ.
- [SAP customer exits and CMOD projects](https://help.sap.com/docs/SUPPORT_CONTENT/abap/3353525722.html) - See how a customer enhancement connects to its CMOD project.
- [SAP BAdI filters](https://help.sap.com/docs/SUPPORT_CONTENT/ABAP/3353523884.html) - Check how the BAdI interface, implementation class and filters work together.

## ENH-02 What is a classic SD user exit and how do you find one?

**Level:** Core

**Short answer:** An SD user exit is a routine SAP calls at a particular step in sales processing. Look up the relevant process and inspect its USEREXIT routines. For sales orders, a common include is MV45AFZZ.

**Reasoning and example:** For a reference needed before saving, check whether the order calls USEREXIT_SAVE_DOCUMENT_PREPARE. In a test system, set a breakpoint in the FORM routine, save a sample order and inspect the header and items available at that point.

**Avoid this mistake:** A routine reached in the SAP GUI transaction may be skipped by an API. Trace the actual entry point.

**Read and verify this answer:**

- [SD user exit for deriving a reference value](https://help.sap.com/docs/SAP_FLEXIBLE_SOLUTION_BILLING/9f5a980d30254686ab069c1b30cfb20f/8ddb39520e793707e10000000a441470.html) - See how a before-save routine supplies a reference value in a specific SD scenario.
- [SAP examples of SD routines in MV45AFZZ](https://help.sap.com/docs/sap-solution-sales-configuration/installation/sap-erp-implicit-enhancements) - Locate USEREXIT_SAVE_DOCUMENT_PREPARE in the list of SD routines.

## ENH-03 What do SMOD and CMOD do for a classic customer exit?

**Level:** Core

**Short answer:** Use SMOD to inspect an SAP customer enhancement, its documentation and components. In CMOD, assign the enhancement to a customer project, implement the required components and activate the project.

**Reasoning and example:** To add a material master check, inspect MGA00001 in SMOD. Its function module EXIT_SAPLMGMU_001 shows the interface and the customer include. In CMOD, open the assigned project, implement the check in that include and activate both the code and the project.

**Avoid this mistake:** An active include alone is insufficient. CALL CUSTOMER-FUNCTION skips an inactive exit.

**Read and verify this answer:**

- [Material master checks with customer exits](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/af7b53c5551645ef806bdca5d990bac5/9414c453f57eb44ce10000000a174cb4.html) - Follow the material master example from the enhancement to the function module.
- [ABAP keyword documentation for CALL CUSTOMER-FUNCTION](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-customer-function) - Check what the runtime does when the function module exit is inactive.

## ENH-04 When do you use a function exit, a screen exit or a menu exit?

**Level:** Advanced

**Short answer:** A function exit runs customer logic with predefined parameters. A screen exit embeds a customer subscreen in a reserved area. A menu exit exposes a customer command. The SAP application must supply the corresponding component.

**Reasoning and example:** Suppose a classic transaction needs a new field on a tab and a menu command to check it. A screen exit can host the field. A menu exit can expose the command. A function exit can handle the command if SAP provides that link.

Trace how the subscreen exchanges data with the main program and how the application saves it.

**Avoid this mistake:** Adding a field to a subscreen does not persist its value.

**Read and verify this answer:**

- [SAP menu, screen and function module exits](https://help.sap.com/saphelp_em700_ehp01/helpdata/en/c8/1975e643b111d1896f0000e8322d00/content.htm) - Check how SAP connects a menu command and its handler.
- [SAP customer exits and CMOD projects](https://help.sap.com/docs/SUPPORT_CONTENT/abap/3353525722.html) - Compare the kinds of components a customer enhancement can expose.

## ENH-05 How do an enhancement spot, a BAdI definition and an implementation fit together?

**Level:** Core

**Short answer:** An enhancement spot groups related extension definitions. A BAdI definition specifies the interface, allowed filters and whether multiple implementations can run. An implementation connects a class to that definition and sets any filter conditions.

**Reasoning and example:** In a classic system, inspect the definition in SE18 and maintain its implementation in SE19. For example, an enhancement spot for billing can contain separate BAdIs for checks and calculations. Choose the check BAdI, provide its implementation class and activate the enhancement implementation that contains it.

**Avoid this mistake:** Implementing the interface in a class alone does not register that class as a BAdI implementation.

**Read and verify this answer:**

- [BAdIs in the Enhancement Framework](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/46a2cfc13d25463b8b9a3d2a3c3ba0d9/bd523842134bad04e10000000a1550b0.html?locale=en-US) - Distinguish the definition container from the enhancement implementation that holds the customer code.
- [Implementing a BAdI in an enhancement spot](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/46a2cfc13d25463b8b9a3d2a3c3ba0d9/44f518d884056c30e10000000a114a6b.html) - Follow the selection of a BAdI and the assignment of its implementation class.

## ENH-06 How do you recognize a classic BAdI and a new kernel-based BAdI in code?

**Level:** Advanced

**Short answer:** A classic BAdI often uses CL_EXITHANDLER=>GET_INSTANCE followed by an interface method call. For a kernel-based BAdI, GET BADI selects implementations and returns a handle. CALL BADI invokes the method through that handle.

**Reasoning and example:** For a classic tax BAdI, inspect the country filter passed to the method. A kernel-based BAdI selects the implementation earlier.

Suppose a BAdI filters by country and checks an amount. For a typed BAdI reference lo_check, selection happens at GET BADI lo_check FILTERS country = country_code. The next statement passes the amount to the method.

CALL BADI lo_check->validate EXPORTING amount = net_amount.

**Avoid this mistake:** A breakpoint in CL_EXITHANDLER can miss a kernel-based BAdI entirely.

**Read and verify this answer:**

- [Classic and kernel-based BAdIs](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/46a2cfc13d25463b8b9a3d2a3c3ba0d9/ee6f3b42ea85b26be10000000a155106.html) - Compare the moment at which the two BAdI technologies evaluate filter values.
- [Calling a classic BAdI through CL_EXITHANDLER](https://help.sap.com/docs/SAP_ERP/d91b9ba4593d4466bfc484ac34ab743d/eb3e7cf1940e11d295df0000e82de14a.html) - Locate the factory method and the subsequent interface call in the classic example.
- [ABAP keyword documentation for CALL BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-badi) - Check how CALL BADI invokes methods of the selected implementations.

## ENH-07 Can a filter-dependent, single-use kernel BAdI have two active implementations?

**Level:** Advanced

**Short answer:** Yes, if each GET BADI selects exactly one implementation. Overlapping filters can raise CX_BADI_MULTIPLY_IMPLEMENTED. A multiple-use BAdI allows zero, one or several matches.

**Reasoning and example:** A single-use BAdI determines a tax rate. One implementation covers Germany and another covers France. Each country selects its own calculation. A third implementation covering both countries would overlap the first two.

For independent checks, a multiple-use BAdI can call each selected implementation.

**Avoid this mistake:** Do not rely on an execution order unless the BAdI explicitly guarantees one.

**Read and verify this answer:**

- [Single and multiple use of a BAdI](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/46a2cfc13d25463b8b9a3d2a3c3ba0d9/e45c3642eca5033be10000000a1550b0.html) - Read which selection raises an exception for a single-use BAdI.
- [ABAP keyword documentation for CALL BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-badi) - See how several selected implementations run and when their order can be controlled.

## ENH-08 How do filters select a BAdI implementation, and what if none matches?

**Level:** Advanced

**Short answer:** GET BADI compares the supplied filter values with the conditions of active implementations. If no regular implementation matches, check for a matching default implementation or a fallback class. Without either, a single-use BAdI can raise CX_BADI_NOT_IMPLEMENTED.

**Reasoning and example:** Suppose the caller passes the shipping country to a kernel-based BAdI. A filter for Germany matches a delivery to Berlin, even when the buyer is in France. Test a matching value, a different value and a country with no dedicated implementation.

**Avoid this mistake:** Test what happens when two conditions overlap. A working filter for one country may still fail for another.

**Read and verify this answer:**

- [ABAP kernel selection with GET BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/get-badi) - Trace selection from ordinary implementations to defaults and fallback behavior.
- [Defining and applying BAdI filters](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_752/46a2cfc13d25463b8b9a3d2a3c3ba0d9/44f6cd83912541aae10000000a114a6b.html) - Compare the filter in the definition, the condition on the implementation and the value passed by the caller.
- [Default selection for a single-use BAdI](https://help.sap.com/docs/SAP_NETWEAVER_731_BW_ABAP/46a2cfc13d25463b8b9a3d2a3c3ba0d9/44f55e8acb460485e10000000a155369.html) - See the country example with a default implementation and a fallback class.

## ENH-09 An active BAdI implementation never runs. How do you find the cause?

**Level:** Advanced

**Short answer:** Reproduce the exact business action and find the call site. Check whether execution reaches it, which implementation the framework selects and whether the expected method runs. Verify activation, filters and relevant switches in the affected system.

**Reasoning and example:** A check works in the dialog transaction but never runs during an import. In a test system, trace the import under the actual processing user. For a kernel-based BAdI, inspect GET BADI, the filter values and the subsequent CALL BADI. For a classic BAdI, start with CL_EXITHANDLER=>GET_INSTANCE.

If the import never calls the BAdI, look for a supported check on that path.

**Avoid this mistake:** A breakpoint inside the implementation alone cannot distinguish a skipped call from a filter mismatch.

**Read and verify this answer:**

- [Finding a classic BAdI at runtime](https://help.sap.com/docs/SUPPORT_CONTENT/ABAP/3353525647.html) - Use the classic BAdI discovery procedure only for matching call sites.
- [ABAP kernel selection with GET BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/get-badi) - Inspect the selection rules applied by GET BADI at runtime.

## RICEFW-04 How do explicit and implicit enhancement options differ in ABAP?

**Level:** Core

**Short answer:** The program author marks an explicit option with ENHANCEMENT-POINT or ENHANCEMENT-SECTION. ABAP provides implicit options at predefined positions, such as the start and end of a method. Both allow separate enhancement code.

**Reasoning and example:** A method checks a customer, then calculates a discount. If the author provided a point between the two steps, you can insert a check there. The implicit options at the method boundaries run at different times.

In the classic ABAP Editor, display implicit enhancement options to see the available positions.

**Avoid this mistake:** ABAP offers implicit options only at defined positions. An empty line between two statements is insufficient.

**Read and verify this answer:**

- [SAP explicit and implicit enhancement options](https://help.sap.com/saphelp_SCM700_ehp02/helpdata/en/fb/e3d8403e37762ae10000000a155106/content.htm) - Compare explicitly declared options with the positions supplied by ABAP.
- [Implicit enhancement options in ABAP source code](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_752/46a2cfc13d25463b8b9a3d2a3c3ba0d9/29e59441026aae5fe10000000a1550b0.html) - Check the supported positions and the editor command that shows them.

## ENH-10 When would you use ENHANCEMENT-POINT or ENHANCEMENT-SECTION?

**Level:** Advanced

**Short answer:** ENHANCEMENT-POINT inserts extra code at the marked position. An active implementation of ENHANCEMENT-SECTION replaces the delimited block. Choose a point for an extra step and a section only when the entire block must behave differently.

**Reasoning and example:** A section calculates freight and checks a maximum charge. Replacing it to change the calculation also removes the original limit check. Preserve that check in the replacement and test both sides of the limit.

If you only need to log the final amount, a suitable point after the calculation leaves both steps intact.

**Avoid this mistake:** After an upgrade, a fix inside the original section can be absent from your replacement.

**Read and verify this answer:**

- [ABAP keyword documentation for ENHANCEMENT-POINT](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/enhancement-point) - Check where a source code plug-in adds statements.
- [ABAP keyword documentation for ENHANCEMENT-SECTION](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/enhancement-section) - Identify the original statements excluded by a replacement.

## ENH-11 Where are implicit enhancements available, and why might a method skip one?

**Level:** Advanced

**Short answer:** Classic ABAP provides implicit options at the start and end of procedures such as FORM, FUNCTION and METHOD, and at selected include boundaries. An early RETURN can skip executable enhancement code placed just before ENDMETHOD.

**Reasoning and example:** A method returns immediately when an order is already complete. An audit entry added at its end will miss that path. Test both a new order and a completed order. For a required business check, first seek an extension explicitly designed for that step.

**Avoid this mistake:** A method’s local variables and control flow can change after an upgrade. Avoid depending on them when a stable interface exists.

**Read and verify this answer:**

- [Implicit enhancement options in ABAP source code](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_752/46a2cfc13d25463b8b9a3d2a3c3ba0d9/29e59441026aae5fe10000000a1550b0.html) - Find the exact positions ABAP supplies for procedures and includes.
- [ABAP keyword documentation for RETURN](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/return) - Follow what happens to later statements when RETURN leaves a method.

## ENH-12 Can a BAdI or user exit call COMMIT WORK to save its own changes?

**Level:** Advanced

**Short answer:** Leave the commit to the application that owns the transaction. COMMIT WORK ends the current SAP LUW and can trigger updates registered by the caller. A later rollback cannot undo changes already committed.

**Reasoning and example:** An order check writes a tracking row and commits. A second check rejects the order. The tracking row can survive without an order. Use the supported save mechanism and return any validation failure through the extension’s error interface.

Test a rejected save as well as a successful one.

**Avoid this mistake:** Check helper methods as well. A commit inside a helper can split the caller’s transaction.

**Read and verify this answer:**

- [SAP logical units of work and database commits](https://help.sap.com/docs/abap-cloud/abap-concepts/luws-in-abap) - Review the difference between the application transaction and a database commit.

## ENH-13 What do you check in SPAU_ENH after an SAP upgrade?

**Level:** Advanced

**Short answer:** Use SPAU_ENH to review enhancements flagged for adjustment. Compare the changed SAP object with your implementation, resolve conflicts and activate the result. Retest the affected process, including any extension that depends on internal control flow.

**Reasoning and example:** Complete any required SPDD and SPAU adjustments before reviewing enhancements in SPAU_ENH.

An upgrade moves a currency conversion after your implicit check. The enhancement still compiles, but it compares amounts in different currencies. Locate the new calculation step and look for a supported extension that receives converted amounts.

Run the test again with different source and target currencies.

**Avoid this mistake:** An empty adjustment list cannot prove that the business result stayed the same.

**Read and verify this answer:**

- [SAP adjustment tools for enhanced objects](https://help.sap.com/docs/ABAP_PLATFORM_NEW/46a2cfc13d25463b8b9a3d2a3c3ba0d9/5d503e423a95b36be10000000a155106.html) - Find the upgrade view and the enhancements marked for adjustment.
- [Adjusting source code plug-ins after an upgrade](https://help.sap.com/docs/ABAP_PLATFORM_NEW/46a2cfc13d25463b8b9a3d2a3c3ba0d9/4640629da3155fa7e10000000a1553f7.html) - Follow how to review a source code conflict and save the adjustment.
- [SAP upgrade adjustment sequence](https://help.sap.com/docs/SLTOOLSET/2aca9192b1f0444ba0d3557ff4e16306/46ebfbd34e3c46918ab73cc6919971f2.html) - Check the order of adjustment for modifications and enhancements.

## ENH-14 How would you replace a classic user exit in SAP S/4HANA Cloud Public Edition?

**Level:** Advanced

**Short answer:** Identify what the exit does and when it runs. Find a BAdI released for that process and extensibility model. Key users implement supported BAdIs in Custom Logic. Developers use ABAP Development Tools (ADT) for developer extensibility.

**Reasoning and example:** A classic exit rejects orders with a missing reference. Check whether a released BAdI receives that reference and can stop the save in the target release. Test each order entry channel. If only a notification after save exists, the original rule still needs a design decision.

**Avoid this mistake:** Finding a BAdI by name in another edition does not establish that it is released for your scenario.

**Read and verify this answer:**

- [Cloud BAdIs for key users and developers](https://help.sap.com/docs/SAP_S4HANA_CLOUD/ee9ee0ca4c3942068ea584d2f929b5b1/16de0a05b7b54d8f9471b8ae85bde29d.html) - Check which tool SAP specifies for each extensibility model.
- [Custom Logic in SAP S/4HANA Cloud Public Edition](https://help.sap.com/docs/SAP_S4HANA_CLOUD/186460fdc35a4b64a713da9bb00deb1e/3aa57e5b9a9f46218ef8cc38d703c8f4.html) - Check which released extensions are available in the Custom Logic app.

## ENH-15 Why can sy-subrc be 4 after CALL CUSTOMER-FUNCTION even when the exit is inactive?

**Level:** Advanced

**Short answer:** An inactive function exit leaves sy-subrc unchanged. The value 4 can come from an earlier statement. Check the return code immediately before the call and confirm activation in CMOD.

**Reasoning and example:** A READ TABLE misses an item and sets sy-subrc to 4. The next statement calls an inactive exit, so the caller still sees 4. If skipping the exit counts as success, the caller can explicitly set sy-subrc to 0 before the call.

**Avoid this mistake:** A zero return code alone cannot prove that the exit ran. Use a breakpoint in the customer include.

**Read and verify this answer:**

- [ABAP keyword documentation for CALL CUSTOMER-FUNCTION](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-customer-function) - Check how activation affects sy-subrc and how a caller can handle an optional exit.

## ENH-16 A field in a screen exit resets after Enter. What do you trace?

**Level:** Advanced

**Short answer:** Trace the value from the subscreen back to the main program in PAI, then back to the subscreen in PBO. Check the parameters of both function exits.

**Reasoning and example:** Change the delivery zone from A to B. In PAI (Process After Input), confirm that the main program receives B. If the next PBO (Process Before Output) sends A, trace where the program overwrote B between those steps.

**Avoid this mistake:** The main program and the customer subscreen have separate global data. Identical field names do not transfer values.

**Read and verify this answer:**

- [How SAP screen exits exchange data at PBO and PAI](https://help.sap.com/docs/ABAP_PLATFORM_NEW/2b28ffa716c24348903f8ffbfeb81df8/c819763443b111d1896f0000e8322d00.html) - Follow the two SAP function exits that move data into and out of a customer subscreen.

## ENH-17 Why does a kernel BAdI keep applying the first item’s rule after the filter value changes?

**Level:** Advanced

**Short answer:** GET BADI selects implementations for the supplied filters. CALL BADI uses that selection. When the next item needs a different filter, get the corresponding BAdI reference before calling the method.

**Reasoning and example:** A loop processes deliveries to Germany and then France. The caller selected the German rule before the loop. Changing the country variable to FR leaves the same rule selected. Run GET BADI with FR before checking the French delivery.

**Avoid this mistake:** Testing only orders with one destination hides the bug. Reverse the order of the destinations and check both results.

**Read and verify this answer:**

- [ABAP kernel selection with GET BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/get-badi) - Locate the point where filter values determine the selected implementations.
- [ABAP keyword documentation for CALL BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-badi) - Check which implementations a call through an existing reference reaches.

## ENH-18 Does each GET BADI create a fresh instance of the implementation class?

**Level:** Advanced

**Short answer:** The BAdI definition controls instance creation. It can request a new instance each time, reuse one within the internal session, or reuse one per implementation class and context object.

**Reasoning and example:** An implementation stores a running total for an order. With context-dependent instantiation, pass the same IF_BADI_CONTEXT object to GET BADI for that order’s items. Give the next order its own context so its total starts separately.

**Avoid this mistake:** Two context objects carrying the same order number still have different identities. Creating one per item can split the total.

**Read and verify this answer:**

- [Creation and reuse of BAdI implementation instances](https://help.sap.com/docs/ABAP_PLATFORM_NEW/46a2cfc13d25463b8b9a3d2a3c3ba0d9/b2e736429ed2ac04e10000000a1550b0.html) - Compare all three instantiation modes and the role of object identity.
- [ABAP kernel selection with GET BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/get-badi) - See how GET BADI accepts the context reference.

## ENH-19 How can a multiple-use BAdI collect messages from several checks?

**Level:** Advanced

**Short answer:** Pass a message table as CHANGING and let each implementation append its findings. Multiple-use BAdI methods cannot declare EXPORTING or RETURNING parameters because several implementations can contribute to one call.

**Reasoning and example:** One check reports a missing plant and another reports an invalid date. The caller inspects the combined table after CALL BADI. If both checks fail, both messages should be present regardless of the order of execution.

**Avoid this mistake:** Clearing the table at the start of a check erases messages already collected by another implementation.

**Read and verify this answer:**

- [Single and multiple use of a BAdI](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/46a2cfc13d25463b8b9a3d2a3c3ba0d9/e45c3642eca5033be10000000a1550b0.html) - Check the restrictions on method signatures and how CHANGING values pass between implementations.

## ENH-20 Who controls the call order of multiple-use kernel BAdI implementations?

**Level:** Advanced

**Short answer:** Check whether BADI_SORTER defines an order for this BAdI. Without an explicit ordering rule, design independent implementations. If one calculation needs the result of another, make that sequence explicit in the caller.

**Reasoning and example:** Start with 100. A surcharge adds 10 and a discount removes 10%. Applying the surcharge first gives 99. Applying the discount first gives 100. If the order matters, model separate pricing steps in the application you control.

**Avoid this mistake:** A repeatable sequence in the debugger does not guarantee that the framework will honor your pricing rule.

**Read and verify this answer:**

- [ABAP keyword documentation for CALL BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-badi) - Read how BADI_SORTER can determine call order for a particular BAdI.

## ENH-21 What happens when CALL BADI reaches a new method missing from an older implementation?

**Level:** Advanced

**Short answer:** By default, the missing kernel BAdI method behaves like an empty method. EXPORTING and RETURNING parameters passed by value are initialized. Other actual parameters stay unchanged. With DEFAULT FAIL, the call raises CX_SY_DYN_CALL_ILLEGAL_METHOD.

**Reasoning and example:** A single-use BAdI gains an approval method without DEFAULT FAIL. An older implementation lacks the method. The caller receives an initial flag, which looks like a rejection. Check the implementing class before investigating the approval rule.

**Avoid this mistake:** A fallback class cannot fill in this missing method. GET BADI already selected the older implementation.

**Read and verify this answer:**

- [ABAP keyword documentation for CALL BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-badi) - Check the rule for a method added after the implementation was written.
- [ABAP kernel selection with GET BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/get-badi) - Check when the selection process considers the fallback class.
- [ABAP interface methods and DEFAULT](https://help.sap.com/docs/abap-cloud/abap-keywords/methods-default?version=latest) - Compare DEFAULT IGNORE and DEFAULT FAIL for a missing method in a BAdI interface.

## ENH-22 When do you add STATIC to ENHANCEMENT-POINT?

**Level:** Advanced

**Short answer:** Use STATIC for a point intended to extend declarations. Leave it out for executable logic.

**Reasoning and example:** A classic report provides one point for declaring an extra field and another for deriving its value. Add the field at the static point. Calculate its value at the executable point once the input is available.

**Avoid this mistake:** STATIC describes the enhancement option. It does not give a local variable the lifetime of a variable declared with STATICS.

**Read and verify this answer:**

- [ABAP keyword documentation for ENHANCEMENT-POINT](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/enhancement-point) - Compare the purpose of static and executable enhancement points.

## ENH-23 How do pre-exit, post-exit and overwrite-exit enhancements differ for a class method?

**Level:** Core

**Short answer:** A pre-exit runs before the original method body. A post-exit runs after normal completion. An overwrite-exit replaces the original body. Use the smallest change that preserves the required standard behavior.

**Reasoning and example:** A standard method calculates a shipping date and checks the factory calendar. To record the calculated date, use a post-exit if the result is available there. An overwrite would also take responsibility for the calendar check.

**Avoid this mistake:** An overwrite-exit cannot coexist with a pre-exit or post-exit for the same method.

**Read and verify this answer:**

- [Class enhancements and post-method behavior](https://help.sap.com/docs/ABAP_PLATFORM_1909/bd833c8355f34e96a6e83096b38bf192/584fb541d3d52d31e10000000a155106.html) - Compare the three class enhancement methods and the combinations SAP allows.

## ENH-24 Does a class post-exit still run after RETURN or an exception?

**Level:** Advanced

**Short answer:** On ABAP Platform 2025, an early RETURN from the original method still triggers its post-exit. An exception that leaves the method skips the post-exit. An implicit enhancement just before ENDMETHOD misses both paths.

**Reasoning and example:** An availability check returns immediately for a cached result. Its post-exit can record that lookup. If the check instead raises an exception that propagates to the caller, record the failure in the caller’s error handling.

**Avoid this mistake:** A post-exit is an unreliable place for cleanup that must run even when the original method fails.

**Read and verify this answer:**

- [Class enhancements and post-method behavior](https://help.sap.com/docs/ABAP_PLATFORM_1909/bd833c8355f34e96a6e83096b38bf192/584fb541d3d52d31e10000000a155106.html) - Check the release-specific behavior for early exits and propagated exceptions.
- [ABAP keyword documentation for RETURN](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/return) - Trace where execution resumes after RETURN leaves a method.

## RICEFW-05 How would you design a reliable interface?

**Level:** Advanced

**Short answer:** I define who may send each message, what counts as success and how to identify a repeated request. I choose synchronous delivery for an immediate answer or asynchronous processing for independent schedules. Both need a recovery path when the outcome is unknown.

**Reasoning and example:** An invoice posting times out. The receiver may already have saved it. I look up the original request by its stable ID and reuse the result if it exists. If a retry is needed, the receiver must recognize the same ID.

A temporary outage may justify a delayed retry. An invalid company code needs correction. I record a correlation ID in both systems so support can trace the request through OData, SOAP or IDoc processing.

**Avoid this mistake:** An accepted message can still fail during posting. Check the receiving system for the document and its status.

**Read and verify this answer:**

- [SAP IDoc communication status and application outcome](https://help.sap.com/docs/ERP_HCM/d9cb82c153454334bee3e640fc0b311e/058ce0535e56424de10000000a174cb4.html) - Compare status 03 at the ALE sender with 53 at the receiver. Check the business outcome before retrying.

<details>
<summary>Visual: Local and remote transaction boundaries</summary>

![Local and remote transaction boundaries](../visuals/remote-transaction-boundary.svg)

The remote commit belongs to another system, so local failure needs an explicit recovery strategy.

**Explain it:** What should happen if the remote side succeeds but the response is lost?

**Limit:** This explains distributed consistency, not a particular messaging product guarantee.

</details>

## RICEFW-06 How would you troubleshoot a failed IDoc in a classic system?

**Level:** Core

**Short answer:** I locate the IDoc in WE02 or WE05 and inspect its control record, segments and status history. I check whether it reached application processing and whether a document already exists. After correcting the cause, I reprocess where supported and verify the business result.

**Reasoning and example:** An inbound order IDoc fails because the material is unknown. I compare the incoming material number with the mapping and master data. After correction, I can use BD87 if the status and permissions allow it, then check the resulting order.

If processing never reached the application, I inspect partner profiles, ports, process codes and communication logs before changing the mapping.

**Avoid this mistake:** Before trying again, check whether a document already exists. Changing the status by hand can hide the cause or lead to duplicate posting.

**Read and verify this answer:**

- [SAP IDoc control and message structure](https://help.sap.com/saphelp_snc700_ehp01/helpdata/en/78/2177f051ce11d189570000e829fbbd/content.htm) - Read the IDoc control and message structure, then check the partner and processing settings of the actual interface.
- [SAP ALE status monitoring](https://help.sap.com/docs/SAP_ERP/83ae2fb47d3f45099dc6d121b0a7706c/669ecf535b804808e10000000a174cb4.html?version=6.17.latest) - Check the scope of BD87 for status monitoring and manual processing.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## RICEFW-07 What makes a data conversion safe and supportable?

**Level:** Advanced

**Short answer:** I validate source data before loading it through a supported interface. Each record gets a stable ID, an outcome and a restart rule. I run trial loads, reconcile business totals and agree who can pause, repair or resume the migration.

**Reasoning and example:** After migrating 10,000 documents I compare counts and amounts by company and currency. I check relationships and distinguish rejected records from accepted ones awaiting further processing. Matching the total count alone would miss a currency error.

If one package fails, I use the source IDs to find already posted documents before retrying. Trial runs confirm load order and timing. The cutover plan defines a data freeze and who owns recovery.

**Avoid this mistake:** Direct database updates can bypass application checks and leave documents in an invalid business state.

**Read and verify this answer:**

- [SAP migration cockpit: objects, mapping, simulation and monitoring](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/29193bf0ebdd4583930b2176cb993268/2f0dbe4111214bcf9b2d57eca26f0525.html) - Trace mapping, simulation and monitoring. What totals would you reconcile after loading?

## RICEFW-08 How do you choose between SAPscript, Smart Forms, and Adobe output forms?

**Level:** Core

**Short answer:** I check which output framework the application supports. Existing forms may use SAPscript or Smart Forms. For Adobe forms I verify the rendering setup. The choice also depends on required layouts, languages, print and email channels, and the cost of replacing existing forms.

**Reasoning and example:** An invoice PDF looks correct, but the customer receives nothing. I check what triggers output, how data reaches the form and whether the email or print queue processed it. Rebuilding the layout would leave a routing error untouched.

I test long item lists, page breaks, totals, fonts, languages, attachments and reprints. Where supported, BRFplus rules select output parameters such as recipient, channel or template. Adobe Forms renders the document. I check the application and edition.

**Avoid this mistake:** Output options differ across S/4HANA applications. Adobe forms can also be used for ordinary non-interactive output.

**Read and verify this answer:**

- [SAP S/4HANA output control and framework coexistence](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/21aead0c98bd4755abdacd91c99e3393/d736578415a340cba84b944798a699b5.html) - Can this application use S/4HANA output control? Which other output frameworks can coexist with it?

## RICEFW-09 How do classic Workflow, Flexible Workflow, and SAP Build Process Automation differ?

**Level:** Core

**Short answer:** Classic SAP Business Workflow models processes in ABAP. Flexible Workflow builds on it and lets users configure predefined scenarios, conditions and approval steps. SAP Build Process Automation runs on SAP BTP and can coordinate work across applications.

**Reasoning and example:** For a purchase order, I first check the delivered Flexible Workflow scenario, start conditions and approver rules. If the process spans several applications, I also check SAP Build Process Automation connectors and operating requirements.

A custom RAP Submit action can initiate a request. The workflow still needs a process instance, recipients, decisions, callbacks, authorization and recovery.

**Avoid this mistake:** Flexible Workflow builds on SAP workflow concepts. Available steps and conditions depend on the business scenario.

**Read and verify this answer:**

- [SAP workflow solution overview](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a602ff71a47c441bb3000504ec938fea/fc563415ab87456293406ad0775ad5ae.html) - Compare where each workflow is modeled or runs, from SAP GUI and the launchpad to SAP BTP.
- [SAP flexible workflow scenario and configuration concepts](https://help.sap.com/docs/SAP_S4HANA_CLOUD/0e602d466b99490187fcbb30d1dc897c/10e7e36908184328aab7d5007d9ecb13.html) - Find the predefined procurement scenario, start conditions and approver rules.

## RICEFW-10 What are a workflow container, task, work item, and agent?

**Level:** Core

**Short answer:** The container stores process data. Bindings pass values between workflow components. A task defines the work, and a work item represents a specific execution of it. Agent determination identifies who can receive a dialog work item.

**Reasoning and example:** A request for EUR 5,000 starts approval. The workflow container holds its ID and amount. A binding supplies those values to the approval task. The manager receives a work item for that particular request.

I check which values should be captured at submission and which must be reread before a decision. If no eligible approver is found, the workflow needs a fallback or a visible error.

**Avoid this mistake:** A notification email is not the work item itself, and being selected as an agent does not replace business authorization checks.

**Read and verify this answer:**

- [SAP workflow solution overview](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a602ff71a47c441bb3000504ec938fea/fc563415ab87456293406ad0775ad5ae.html) - Choose SAP Business Workflow, then look up containers, tasks and work items in its documentation.

## RICEFW-11 How should a RAP submit action start an approval process reliably?

**Level:** Advanced

**Short answer:** Submit validates the request and changes its state in the RAP transaction. I use a supported event or integration mechanism so external approval starts only for a successful save. A stable submission ID lets the receiver recognize retries.

**Reasoning and example:** A request moves from Created to Submitted. If saving fails, no external process should remain. If the same event arrives twice, the receiver finds the existing process by submission ID and avoids creating a second approval.

In managed RAP, a supported design can raise a business event in save_modified during additional save. Raising the event and delivering it externally are separate steps. I check the release and event setup. I also link the workflow to the request version and verify callback permissions. Draft activation and submission remain separate unless the application coordinates them.

**Avoid this mistake:** A premature call to the workflow service can leave an approval running even after the document save fails.

**Read and verify this answer:**

- [SAP: RAISE ENTITY EVENT](https://help.sap.com/docs/abap-cloud/abap-keywords/raise-entity-event) - Check the RAP save phase in which the provider raises an event. Delivery to a subscriber is a separate step.
- [SAP flexible workflow scenario and configuration concepts](https://help.sap.com/docs/SAP_S4HANA_CLOUD/0e602d466b99490187fcbb30d1dc897c/10e7e36908184328aab7d5007d9ecb13.html) - Check which start conditions a procurement workflow can use. Verify the link to your RAP event separately.

<details>
<summary>Visual: RAP transaction and workflow boundary</summary>

![RAP transaction and workflow boundary](../visuals/rap-transaction.svg)

Separate the local transaction from event delivery and the later workflow callback.

**Explain it:** What is lost if a handler calls a committing legacy API?

**Limit:** Exact RAP save methods and supported event infrastructure depend on scenario and release.

</details>

<details>
<summary>Visual: Draft lifecycle</summary>

![Draft lifecycle](../visuals/draft-lifecycle.svg)

Follow edit, activate and discard for an existing active object, then explain how a new-object draft differs.

**Explain it:** What remains after discarding an edit draft? What if activation fails?

**Limit:** Schematic state transitions; draft actions and supported flows depend on the BO and consumer.

</details>

<details>
<summary>Visual: Duplicate events and stale approvals</summary>

![Duplicate events and stale approvals](../visuals/event-idempotency.svg)

The event identity and current business state decide whether to apply, ignore or reject the request.

**Explain it:** Two consumers process the same event simultaneously: what prevents a double effect?

**Limit:** Exact transactional deduplication mechanisms depend on the chosen infrastructure.

</details>

## RICEFW-12 How do you handle duplicate events, stale approvals, and callback retries?

**Level:** Advanced

**Short answer:** I identify each submission and decision with stable IDs. Before applying a decision I verify authorization, workflow instance, request version and current state. I record the accepted decision together with the state change so a retry can safely return the previous result.

**Reasoning and example:** A manager approves version 1 after the requester has submitted version 2. I compare the callback with the current version and reject the stale decision. If version 1 was already approved and the same callback is retried, I avoid applying it twice.

I test concurrent callbacks and a deadline escalation racing with the original approval. A lock or conditional update can keep two callers from changing the same state at once. I retain a decision history for diagnosis.

**Avoid this mistake:** A queue or a successful HTTP response alone cannot prevent a second approval. Check the business operation ID on each retry.

**Read and verify this answer:**

- [SAP flexible workflow scenario and configuration concepts](https://help.sap.com/docs/SAP_S4HANA_CLOUD/0e602d466b99490187fcbb30d1dc897c/10e7e36908184328aab7d5007d9ecb13.html) - Review approval steps and exceptions. Define duplicate and stale callback handling separately.

<details>
<summary>Visual: RAP transaction and workflow boundary</summary>

![RAP transaction and workflow boundary](../visuals/rap-transaction.svg)

Separate the local transaction from event delivery and the later workflow callback.

**Explain it:** What is lost if a handler calls a committing legacy API?

**Limit:** Exact RAP save methods and supported event infrastructure depend on scenario and release.

</details>

<details>
<summary>Visual: Duplicate events and stale approvals</summary>

![Duplicate events and stale approvals](../visuals/event-idempotency.svg)

The event identity and current business state decide whether to apply, ignore or reject the request.

**Explain it:** Two consumers process the same event simultaneously: what prevents a double effect?

**Limit:** Exact transactional deduplication mechanisms depend on the chosen infrastructure.

</details>

## RICEFW-13 How would you diagnose a workflow that did not start or is stuck?

**Level:** Advanced

**Short answer:** I trace the request from save through event delivery, start conditions, workflow creation and agent determination to the callback. A missing inbox item can mean that the workflow exists but has no recipient. I check the log at the first missing step.

**Reasoning and example:** An order shows Submitted, but no manager sees an approval. I verify the saved state and find the workflow instance. If a work item exists, I check its recipients. If no instance exists, I check event delivery and start conditions.

In classic systems SWEL shows events recorded while tracing was enabled, and SWI1 helps inspect work items and workflow logs. In cloud environments I use the supported monitors for the scenario.

**Avoid this mistake:** An absent trace entry proves little if tracing was disabled, and a session breakpoint may not catch background processing under another user.

**Read and verify this answer:**

- [SAP workflow solution overview](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a602ff71a47c441bb3000504ec938fea/fc563415ab87456293406ad0775ad5ae.html) - Use the overview to identify the workflow engine, then check its own logs for the last completed step.
- [Dialog tasks in SAP Business Workflow](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a602ff71a47c441bb3000504ec938fea/4f30e87b847b18c5e10000000a42189e-351.html) - Distinguish possible agents of the task from the recipients of an individual work item.

<details>
<summary>Visual: Duplicate events and stale approvals</summary>

![Duplicate events and stale approvals](../visuals/event-idempotency.svg)

The event identity and current business state decide whether to apply, ignore or reject the request.

**Explain it:** Two consumers process the same event simultaneously: what prevents a double effect?

**Limit:** Exact transactional deduplication mechanisms depend on the chosen infrastructure.

</details>

## RICEFW-14 How would you test a workflow or enhancement end to end?

**Level:** Advanced

**Short answer:** I follow a request through a real save, delivery, authorized decision and final state. I test rejection, missing approvers, substitutes, deadlines and retries. For an enhancement I verify when it runs and whether its effects follow the surrounding transaction.

**Reasoning and example:** A request changes before the manager replies. I submit the old decision and check that the new version remains unapproved. I inspect the stored state and decision history, then retry a failed callback and check that the effect occurs once.

For an enhancement, I compare a successful save with a rejected save. A simulated endpoint can verify request contents and error handling. I record separate evidence for real permissions, event delivery and callbacks.

**Avoid this mistake:** An inbox screenshot confirms what a user saw. Check the actual permissions, saved state and process outcome separately.

**Read and verify this answer:**

- [SAP flexible workflow scenario and configuration concepts](https://help.sap.com/docs/SAP_S4HANA_CLOUD/0e602d466b99490187fcbb30d1dc897c/10e7e36908184328aab7d5007d9ecb13.html) - Review simulation, substitutes and deadlines in the procurement scenario. Which checks still need a real run?

<details>
<summary>Visual: RAP transaction and workflow boundary</summary>

![RAP transaction and workflow boundary](../visuals/rap-transaction.svg)

Separate the local transaction from event delivery and the later workflow callback.

**Explain it:** What is lost if a handler calls a committing legacy API?

**Limit:** Exact RAP save methods and supported event infrastructure depend on scenario and release.

</details>

## RICEFW-15 Which S/4HANA changes can affect existing ABAP developments?

**Level:** Advanced

**Short answer:** I check the simplification items and custom-code findings for the target release. Changes can affect inventory (MATDOC), finance (ACDOCA), Business Partner, output and transactions. I trace each affected read or write and verify its business meaning and supported replacement.

**Reasoning and example:** An inventory report reads old stock tables. I list its reads, writes and called transactions, then check recommended access for the target release. I compare totals, filters and runtime on representative materials and plants.

I also check Business Partner integration prerequisites and compatibility mechanisms. Some customer and supplier data structures may still exist even though the supported business process has changed.

**Avoid this mistake:** Replacing a legacy table name with MATDOC or ACDOCA mechanically is not a migration strategy.

**Read and verify this answer:**

- [SAP S/4HANA 2025 upgrade guide](https://help.sap.com/doc/760ce610a2af4174a329d2d8315378e2) - See sections 3.3 and 3.4 on simplification items and custom code analysis for S/4HANA 2025.

## Official references

- [SAP explicit and implicit enhancement options](https://help.sap.com/saphelp_SCM700_ehp02/helpdata/en/fb/e3d8403e37762ae10000000a155106/content.htm)
- [SAP S/4HANA output control and framework coexistence](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/21aead0c98bd4755abdacd91c99e3393/d736578415a340cba84b944798a699b5.html)
- [SAP workflow solution overview](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a602ff71a47c441bb3000504ec938fea/fc563415ab87456293406ad0775ad5ae.html)
- [SAP flexible workflow scenario and configuration concepts](https://help.sap.com/docs/SAP_S4HANA_CLOUD/0e602d466b99490187fcbb30d1dc897c/10e7e36908184328aab7d5007d9ecb13.html)
- [SAP S/4HANA 2025 upgrade guide](https://help.sap.com/doc/760ce610a2af4174a329d2d8315378e2)
- [SAP migration cockpit: objects, mapping, simulation and monitoring](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/29193bf0ebdd4583930b2176cb993268/2f0dbe4111214bcf9b2d57eca26f0525.html)
- [SAP IDoc control record, message type, basic type, and extension](https://help.sap.com/saphelp_snc700_ehp01/helpdata/en/78/2177f051ce11d189570000e829fbbd/content.htm)
- [SAP IDoc communication status and application outcome](https://help.sap.com/docs/ERP_HCM/d9cb82c153454334bee3e640fc0b311e/058ce0535e56424de10000000a174cb4.html)
- [SAP BAdI filters](https://help.sap.com/docs/SUPPORT_CONTENT/ABAP/3353523884.html)
- [SAP ALE status monitoring](https://help.sap.com/docs/SAP_ERP/83ae2fb47d3f45099dc6d121b0a7706c/669ecf535b804808e10000000a174cb4.html?version=6.17.latest)
- [SAP BAdIs for sales documents](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/7b24a64d9d0941bda1afa753263d9e39/66a2f4107e754be68a458408eb332d91.html)
- [Comparing sales document BAdIs by timing and scope](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a376cd9ea00d476b96f18dea1247e6a5/520927d31e7a4b2580f6723c5e440541.html)
- [SAP examples of SD routines in MV45AFZZ](https://help.sap.com/docs/sap-solution-sales-configuration/installation/sap-erp-implicit-enhancements)
- [SAP customer exits and CMOD projects](https://help.sap.com/docs/SUPPORT_CONTENT/abap/3353525722.html)
- [SD user exit for deriving a reference value](https://help.sap.com/docs/SAP_FLEXIBLE_SOLUTION_BILLING/9f5a980d30254686ab069c1b30cfb20f/8ddb39520e793707e10000000a441470.html)
- [Material master checks with customer exits](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/af7b53c5551645ef806bdca5d990bac5/9414c453f57eb44ce10000000a174cb4.html)
- [ABAP keyword documentation for CALL CUSTOMER-FUNCTION](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-customer-function)
- [SAP menu, screen and function module exits](https://help.sap.com/saphelp_em700_ehp01/helpdata/en/c8/1975e643b111d1896f0000e8322d00/content.htm)
- [BAdIs in the Enhancement Framework](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/46a2cfc13d25463b8b9a3d2a3c3ba0d9/bd523842134bad04e10000000a1550b0.html?locale=en-US)
- [Implementing a BAdI in an enhancement spot](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/46a2cfc13d25463b8b9a3d2a3c3ba0d9/44f518d884056c30e10000000a114a6b.html)
- [Classic and kernel-based BAdIs](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/46a2cfc13d25463b8b9a3d2a3c3ba0d9/ee6f3b42ea85b26be10000000a155106.html)
- [Calling a classic BAdI through CL_EXITHANDLER](https://help.sap.com/docs/SAP_ERP/d91b9ba4593d4466bfc484ac34ab743d/eb3e7cf1940e11d295df0000e82de14a.html)
- [ABAP keyword documentation for CALL BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-badi)
- [Single and multiple use of a BAdI](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/46a2cfc13d25463b8b9a3d2a3c3ba0d9/e45c3642eca5033be10000000a1550b0.html)
- [ABAP kernel selection with GET BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/get-badi)
- [Defining and applying BAdI filters](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_752/46a2cfc13d25463b8b9a3d2a3c3ba0d9/44f6cd83912541aae10000000a114a6b.html)
- [Default selection for a single-use BAdI](https://help.sap.com/docs/SAP_NETWEAVER_731_BW_ABAP/46a2cfc13d25463b8b9a3d2a3c3ba0d9/44f55e8acb460485e10000000a155369.html)
- [Finding a classic BAdI at runtime](https://help.sap.com/docs/SUPPORT_CONTENT/ABAP/3353525647.html)
- [Implicit enhancement options in ABAP source code](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_752/46a2cfc13d25463b8b9a3d2a3c3ba0d9/29e59441026aae5fe10000000a1550b0.html)
- [ABAP keyword documentation for ENHANCEMENT-POINT](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/enhancement-point)
- [ABAP keyword documentation for ENHANCEMENT-SECTION](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/enhancement-section)
- [ABAP keyword documentation for RETURN](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/return)
- [SAP logical units of work and database commits](https://help.sap.com/docs/abap-cloud/abap-concepts/luws-in-abap)
- [SAP adjustment tools for enhanced objects](https://help.sap.com/docs/ABAP_PLATFORM_NEW/46a2cfc13d25463b8b9a3d2a3c3ba0d9/5d503e423a95b36be10000000a155106.html)
- [Adjusting source code plug-ins after an upgrade](https://help.sap.com/docs/ABAP_PLATFORM_NEW/46a2cfc13d25463b8b9a3d2a3c3ba0d9/4640629da3155fa7e10000000a1553f7.html)
- [Cloud BAdIs for key users and developers](https://help.sap.com/docs/SAP_S4HANA_CLOUD/ee9ee0ca4c3942068ea584d2f929b5b1/16de0a05b7b54d8f9471b8ae85bde29d.html)
- [Custom Logic in SAP S/4HANA Cloud Public Edition](https://help.sap.com/docs/SAP_S4HANA_CLOUD/186460fdc35a4b64a713da9bb00deb1e/3aa57e5b9a9f46218ef8cc38d703c8f4.html)
- [SAP upgrade adjustment sequence](https://help.sap.com/docs/SLTOOLSET/2aca9192b1f0444ba0d3557ff4e16306/46ebfbd34e3c46918ab73cc6919971f2.html)
- [How SAP screen exits exchange data at PBO and PAI](https://help.sap.com/docs/ABAP_PLATFORM_NEW/2b28ffa716c24348903f8ffbfeb81df8/c819763443b111d1896f0000e8322d00.html)
- [Creation and reuse of BAdI implementation instances](https://help.sap.com/docs/ABAP_PLATFORM_NEW/46a2cfc13d25463b8b9a3d2a3c3ba0d9/b2e736429ed2ac04e10000000a1550b0.html)
- [Class enhancements and post-method behavior](https://help.sap.com/docs/ABAP_PLATFORM_1909/bd833c8355f34e96a6e83096b38bf192/584fb541d3d52d31e10000000a155106.html)
