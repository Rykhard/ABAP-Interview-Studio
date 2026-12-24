# Guided process lessons

Open Guided lessons to search for a title, question ID or topic. Select Step by step on a supported question to follow the same example. Use the numbered buttons to revisit a step. An arrow marks a change from the previous value.

Interactive examples let you change the input and observe a different result. Switch to Worked example to follow the printed sequence below. These examples use local data. They do not execute in SAP.

## Three approvals in one $batch

Orders A and C have valid delivery dates. Order B has a date in the past.

**Goal** Predict which approvals survive a failed action by checking the changesets inside $batch.

Questions: [RAP-16](https://abap-interview-studio.pages.dev/#q-RAP-16)

### 1. Select all three orders

Choose Approve for A, B and C in SAP Fiori elements. Each order needs its own action call.

- **Order A:** Pending
- **Order B:** Pending
- **Order C:** Pending
- **Approved:** 0 of 3

One click can start several calls.

### 2. Send separate changesets

Set invocationGrouping to #ISOLATED. The client sends three changesets inside one $batch request.

- **Order A:** Group 1
- **Order B:** Group 2
- **Order C:** Group 3
- **Approved:** 0 of 3

Each changeset can succeed independently.

### 3. Read the individual results

B fails the date check. The service continues with the remaining changeset, so both A and C are approved.

- **Order A:** Approved
- **Order B:** Pending
- **Order C:** Approved
- **Approved:** 2 of 3

Only B needs a corrected date.

### 4. Repeat with one changeset

Start a separate run with the original pending orders. With #CHANGE_SET, all three calls share one changeset.

- **Order A:** Group 1
- **Order B:** Group 1
- **Order C:** Group 1
- **Approved:** 0 of 3

One error can now undo all three approvals.

### 5. Check what was saved

B fails the same rule. The service rolls back the changeset. Read the orders again to verify their status.

- **Order A:** Pending
- **Order B:** Pending
- **Order C:** Pending
- **Approved:** 0 of 3

All three orders are still pending.

**Remember:** $batch groups requests for transport. The changeset defines which local changes must succeed together.

**Scope:** This Fiori elements client supports both modes. The isolated run assumes processing continues after an error. A remote commit has its own transaction.

**Sources:**

- [SAP Fiori action grouping](https://help.sap.com/docs/abap-cloud/abap-keyword/ui-lineitem-invocationgrouping?locale=en-US)
- [SAPUI5 actions for multiple selections](https://help.sap.com/docs/SAPUI5/fbdf2b2c05364a829185721c6ce5daa0/cbf16c599f2d4b8796e3702f7d4aae6c.html)

## Why a French delivery gets the German rule

A batch checks deliveries A (DE) and B (FR). Both use the German rule. Each country has its own active BAdI implementation.

**Goal** Find the first point where the current destination and the selected rule diverge.

Questions: [ENH-17](https://abap-interview-studio.pages.dev/#q-ENH-17), [ENH-06](https://abap-interview-studio.pages.dev/#q-ENH-06), [ENH-08](https://abap-interview-studio.pages.dev/#q-ENH-08), [ENH-09](https://abap-interview-studio.pages.dev/#q-ENH-09)

### 1. Set the expected result

Check the filter definitions. A delivery to DE must select the German rule, and FR must select the French rule. Break before the first GET BADI.

- **Delivery:** A · DE
- **GET filter:** None
- **Rule called:** None

Delivery A needs the DE rule. Neither rule has run yet.

### 2. Trace delivery A

The caller passes DE to GET BADI before the loop. The first CALL BADI reaches the German implementation.

- **Delivery:** A · DE
- **GET filter:** DE
- **Rule called:** DE

The rule matches delivery A. Note that selection took place before the loop.

### 3. Stop on delivery B

The destination variable now contains FR. Step to CALL BADI. The caller still holds the reference obtained for DE.

- **Delivery:** B · FR
- **GET filter:** DE
- **Rule called:** DE

GET BADI never received FR, so it could not select the French rule.

### 4. Repeat with the current filter

In the caller you own, select by the current delivery country before calling the method. Run the same batch and stop on B again.

- **Delivery:** B · FR
- **GET filter:** FR
- **Rule called:** FR

The French rule runs for B without changing either implementation.

### 5. Reverse the order

Process B first and A second. Record both method calls. The original bug would apply the French rule twice.

- **Delivery:** B → A
- **GET filter:** FR → DE
- **Rule called:** FR → DE

Each delivery now gets its own country’s rule in either order.

**Remember:** Compare the destination at CALL BADI with the filter used to obtain that reference.

**Scope:** Illustrative trace of a single-use kernel BAdI with one matching implementation per country. The country codes identify rules in this example.

**Sources:**

- [ABAP kernel selection with GET BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/get-badi)
- [ABAP keyword documentation for CALL BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-badi)
- [Defining and applying BAdI filters](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_752/46a2cfc13d25463b8b9a3d2a3c3ba0d9/44f6cd83912541aae10000000a114a6b.html)

## Which enhancement runs after RETURN?

A shipping method calculates a date or returns a cached one. A trace placed just before ENDMETHOD misses some successful calls.

**Goal** Compare an implicit source enhancement and a class post-exit on three paths through the same method.

Questions: [ENH-24](https://abap-interview-studio.pages.dev/#q-ENH-24), [ENH-11](https://abap-interview-studio.pages.dev/#q-ENH-11), [ENH-23](https://abap-interview-studio.pages.dev/#q-ENH-23)

### 1. Set two breakpoints

Use a global example class with both enhancements active. Set breakpoints in the implicit enhancement before ENDMETHOD and in the post-exit of the same method.

- **Method exit:** Ready
- **End hook:** Set
- **Post-exit:** Set

You can now distinguish reaching the last source lines from finishing the method normally.

### 2. Calculate a new date

Start with an empty cache and a valid shipping calendar. The method calculates the date, executes its final lines and completes normally.

- **Method exit:** ENDMETHOD
- **End hook:** Hit
- **Post-exit:** Hit

Both breakpoints fire. This path alone would hide the missing log entry.

### 3. Request the date again

Use the same inputs. The method finds the date in its cache and executes RETURN before the implicit enhancement.

- **Method exit:** RETURN
- **End hook:** Skipped
- **Post-exit:** Hit

The post-exit still runs, so it can record this successful lookup.

### 4. Let an exception escape

Use an uncached request with a missing calendar. The method raises an exception before calculating a date. Catch it in the caller and inspect the trace.

- **Method exit:** Exception
- **End hook:** Skipped
- **Post-exit:** Skipped

Neither breakpoint fires. Record this failure where the caller catches the exception.

**Remember:** Use the post-exit to observe normal completions, including early returns. Handle failures where the exception is caught.

**Scope:** Illustrative classic class enhancement on ABAP Platform 2025. Very old NetWeaver releases handle early exits differently. The exception in this example leaves the original method.

**Sources:**

- [Class enhancements and post-method behavior](https://help.sap.com/docs/ABAP_PLATFORM_1909/bd833c8355f34e96a6e83096b38bf192/584fb541d3d52d31e10000000a155106.html)
- [ABAP keyword documentation for RETURN](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/return)
- [Implicit enhancement options in ABAP source code](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_752/46a2cfc13d25463b8b9a3d2a3c3ba0d9/29e59441026aae5fe10000000a1550b0.html)

## Filter storage locations by plant in Fiori elements

Plant 1000 has storage locations A001 and B002. Plant 2000 has only C003. A buyer changes the plant after choosing a location.

**Goal** Trace the filter sent to the value help and catch a stale selection on save.

Questions: [FIORI-06](https://abap-interview-studio.pages.dev/#q-FIORI-06)

### 1. Set the plant

Enter 1000 in Plant. On StorageLocation, @Consumption.valueHelpDefinition points to the provider’s StorageLocation field. The provider also exposes Plant.

- **Plant:** 1000
- **Location:** Empty
- **Result:** Plant set

The form has a plant value to pass when the buyer opens the help.

### 2. Inspect the value help request

Open the storage location help. In additionalBinding, localElement is Plant on the form and element is Plant in the provider. Look for Plant equal to 1000 in the request filter.

- **Plant:** 1000
- **Location:** Empty
- **Result:** A001, B002

The buyer sees two locations. C003 belongs to a different plant and is absent.

### 3. Select A001

The main mapping fills StorageLocation. With usage set to #FILTER, the extra Plant mapping only restricts the choices.

- **Plant:** 1000
- **Location:** A001
- **Result:** Selected

StorageLocation changes to A001 and Plant stays at 1000.

### 4. Change the plant and try to save

Switch to 2000. In this example the form keeps A001. The service validates the submitted pair against the allowed locations for plant 2000.

- **Plant:** 2000
- **Location:** A001
- **Result:** Rejected

The save fails with a message on StorageLocation. The buyer can correct the order.

### 5. Reopen the help and correct the order

Check the new filter for plant 2000. Select C003 and save again. The same service check now finds a valid pair.

- **Plant:** 2000
- **Location:** C003
- **Result:** Saved

The saved order contains plant 2000 and storage location C003.

**Remember:** The filter guides selection. Server validation protects the saved pair even after a later edit or manual entry.

**Scope:** This example assumes an editable field and an explicit save validation. A form can also clear the old location when the plant changes.

**Sources:**

- [CDS consumption annotations](https://help.sap.com/docs/ABAP_PLATFORM_NEW/cc0c305d2fab47bd808adcad3ca7ee9d/d60c0bf6798a481fb7412bc89934cb8a.html?locale=en-US&state=PRODUCTION&version=202510.002)
- [Value help in a RAP projection](https://help.sap.com/docs/abap-cloud/abap-rap/creating-consumption-view-and-business-services)

## Retry a rejected OData V4 create in SAPUI5

A new item has quantity 0. Only the server checks that it must be positive. The list binding uses update group orderEdit with SubmitMode.API.

**Goal** Tell whether the batch arrived, whether the POST succeeded and whether the row exists on the server.

Questions: [FIORI-10](https://abap-interview-studio.pages.dev/#q-FIORI-10), [FIORI-35](https://abap-interview-studio.pages.dev/#q-FIORI-35), [FIORI-36](https://abap-interview-studio.pages.dev/#q-FIORI-36)

### 1. Create one local row

Call binding.create({ Quantity: 0 }) and keep the returned context. Track context.created() separately. Waiting for it before calling submitBatch would block this save.

- **Quantity:** 0
- **POST:** Queued
- **created():** Pending

The item appears in the list. context.isTransient() returns true.

### 2. Submit the update group

On Save, call model.submitBatch("orderEdit"). The batch carries the POST for this item. Block further edits until the service responds to this attempt.

- **Quantity:** 0
- **POST:** Sent
- **created():** Pending

One POST with quantity 0 is on its way. The row still has no confirmed server record.

### 3. Inspect the failed attempt

The server rejects quantity 0. For this context, createCompleted reports success as false. Show the service error beside Quantity and let the user edit the row again.

- **Quantity:** 0
- **POST:** Rejected
- **created():** Pending

The submitBatch promise resolves, but the row remains transient and created() stays pending.

### 4. Correct the existing row

Enter 2 in the same row. Keep its original context. The next submission for orderEdit will retry creation with the corrected quantity.

- **Quantity:** 2
- **POST:** Queued
- **created():** Pending

There is still just one new item in the list. No second create call is needed.

### 5. Save and verify the same context

Call model.submitBatch("orderEdit") again. This time createCompleted reports success as true. Once creation finishes, the original created() promise resolves.

- **Quantity:** 2
- **POST:** Accepted
- **created():** Fulfilled

context.isTransient() now returns false. The server has one item with quantity 2.

**Remember:** Use createCompleted for each POST attempt and created() for the final outcome of the new context.

**Scope:** This example uses one non-draft item and an explicit validation error. If a network failure leaves the result unknown, check the server state before initiating another create.

**Sources:**

- [Creating an entity with the OData V4 model](https://help.sap.com/docs/SAPUI5/fbdf2b2c05364a829185721c6ce5daa0/c9723f8265f644af91c0ed941e114d46.html)
- [SAPUI5 OData V4 batch control](https://help.sap.com/docs/SAPUI5/3f47ec0c79a547aeaa23090b74c9520c/74142a38e3d4467c8d6a70b28764048f.html?locale=en-US&state=PRODUCTION&version=1.120)
- [SAPUI5 OData V4 create and edit flow](https://help.sap.com/docs/SAPUI5/538009aec85e4e99b31f4d2de2443abe/b4f12660538147f8839b05cb03f1d478.html)

## Save an order and both items

Order 4701 has two items. All three records must be saved together. The confirmation email can wait.

**Goal** Find the point where the caller knows the order was saved.

Questions: [ABAP-07](https://abap-interview-studio.pages.dev/#q-ABAP-07), [ABAP-08](https://abap-interview-studio.pages.dev/#q-ABAP-08)

### 1. Check the complete order

Validate the header and both items before registering any update. An invalid item should stop the whole save.

- **Order 4701:** Checked
- **Items:** 2 valid
- **V1 request:** None
- **Email:** Pending

Validation has passed. The database still holds the old values.

### 2. Register the changes

Register the header and item updates with CALL FUNCTION … IN UPDATE TASK. Both belong to the same V1 request.

- **Order 4701:** Queued
- **Items:** 2 queued
- **V1 request:** Registered
- **Email:** Pending

Registration queues work. It does not confirm a save.

### 3. Commit once

The program that owns the transaction issues COMMIT WORK AND WAIT. The update work process runs the V1 modules in order.

- **Order 4701:** Saving
- **Items:** 2 queued
- **V1 request:** Running
- **Email:** Pending

The caller waits for the high-priority updates to finish.

### 4. Check the result

Here sy-subrc is 0. Both V1 modules completed in one database transaction. A result of 4 would indicate an update failure.

- **Order 4701:** Saved
- **Items:** 2 saved
- **V1 request:** sy-subrc = 0
- **Email:** Pending

The caller can now report that the order was saved.

### 5. Track the email separately

The application queues a confirmation. If the mail service is unavailable, retry the notification using the saved order number.

- **Order 4701:** Saved
- **Items:** 2 saved
- **V1 request:** sy-subrc = 0
- **Email:** Queued

A mail issue does not justify posting the order again.

**Remember:** One owner commits the order. The update result and email delivery are separate outcomes.

**Scope:** This example uses classic Standard ABAP with all required writes in one V1 update. In a RAP behavior handler the framework controls the save sequence.

**Sources:**

- [SAP: COMMIT WORK and synchronous update result](https://help.sap.com/doc/abapdocu_752_index_htm/7.52/en-US/abapcommit.htm?file=abapcommit.htm%2F1000)
- [SAP: SAP LUW and update bundling](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/17_SAP_LUW.md)

## Two editors, one order

Alice changes the quantity on order 4701. Ben opens the same order before Alice decides whether to save.

**Goal** Follow the lock through a rejected edit, a cancellation and a fresh read.

Questions: [ABAP-09](https://abap-interview-studio.pages.dev/#q-ABAP-09)

### 1. Lock the order

Alice requests an exclusive SAP lock for the order key. She starts editing only after the request succeeds.

- **Lock owner:** Alice
- **Saved quantity:** 10 units
- **Alice's draft:** Empty
- **Ben's editor:** Closed

Other editors using the same lock must wait or handle a conflict.

### 2. Edit a working copy

Alice reads the saved quantity and changes it from 10 to 12 in memory.

- **Lock owner:** Alice
- **Saved quantity:** 10 units
- **Alice's draft:** 12 units
- **Ben's editor:** Closed

The saved quantity is still 10.

### 3. Handle the conflict

Ben requests the same exclusive lock. The editor reports that the order is already being edited.

- **Lock owner:** Alice
- **Saved quantity:** 10 units
- **Alice's draft:** 12 units
- **Ben's editor:** Blocked

Ben cannot overwrite Alice's work through this editor.

### 4. Cancel the edit

Alice discards the working copy and releases the dialog-owned lock. No update was registered.

- **Lock owner:** None
- **Saved quantity:** 10 units
- **Alice's draft:** Discarded
- **Ben's editor:** Can retry

The saved value survives cancellation.

### 5. Lock and read again

Ben acquires the lock and reads the order again. He starts with the latest saved quantity.

- **Lock owner:** Ben
- **Saved quantity:** 10 units
- **Alice's draft:** Discarded
- **Ben's editor:** Editing 10

Ben sees 10, never Alice's unsaved 12.

**Remember:** Acquire the lock, read the current data and release the lock on cancellation.

**Scope:** This classic example uses dialog ownership with _SCOPE = 1. Update ownership has different release rules. Direct SQL writers can bypass the application lock.

**Sources:**

- [SAP: Lock ownership and _SCOPE values](https://help.sap.com/saphelp_snc700_ehp01/helpdata/en/47/daadf638793c85e10000000a42189c/content.htm)
- [SAP: SAP lock concept in the SAP LUW](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/17_SAP_LUW.md#concepts-related-to-the-sap-luw)

## A remote order exists but the local link is missing

The caller creates order 90081 in another SAP system. It fails before it can store the local link to EXT-81.

**Goal** Identify the two transaction owners and recover without creating another order.

Questions: [RFC-04](https://abap-interview-studio.pages.dev/#q-RFC-04), [RFC-05](https://abap-interview-studio.pages.dev/#q-RFC-05)

### 1. Send a stable reference

Send EXT-81 with the create request. This API supports looking up orders by external reference.

- **Reference:** EXT-81
- **Remote order:** Requested
- **Local link:** None
- **Recovery:** Idle

If the outcome becomes uncertain, both systems can identify the same request.

### 2. Inspect the BAPI result

The BAPI returns order number 90081. Check its return messages for errors before asking the remote system to commit.

- **Reference:** EXT-81
- **Remote order:** 90081 pending
- **Local link:** None
- **Recovery:** Idle

The assigned number alone does not confirm persistence.

### 3. Confirm the remote save

Call BAPI_TRANSACTION_COMMIT with WAIT in the same remote transaction context. Check the result and verify the saved order.

- **Reference:** EXT-81
- **Remote order:** 90081 saved
- **Local link:** None
- **Recovery:** Idle

The remote system now owns a committed order.

### 4. Handle the local failure

The local insert fails. The caller rolls back its own pending changes and marks the operation for reconciliation in a separate recovery log.

- **Reference:** EXT-81
- **Remote order:** 90081 saved
- **Local link:** Insert failed
- **Recovery:** Required

A local rollback cannot undo the remote commit.

### 5. Repair the link

Look up EXT-81 remotely. Verify that a single order matches the expected business data. Save the link to 90081 locally.

- **Reference:** EXT-81
- **Remote order:** 90081 saved
- **Local link:** Linked to 90081
- **Recovery:** Complete

Recovery writes the missing link once and leaves the order intact.

**Remember:** A remote save and a local save can fail independently. Decide in advance how to reconcile them.

**Scope:** This BAPI allows caller-controlled commits. Check the API contract, connection context and reference lookup. Some older BAPIs commit internally.

**Sources:**

- [SAP: BAPI transaction model and documented exceptions](https://help.sap.com/SAPHELP_SCM700_EHP02/helpdata/EN/4d/5b102ba1483d8fe10000000a42189e/content.htm)
- [SAP: SAP LUW and implicit database commits](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/17_SAP_LUW.md#terms)

## Restart a parallel job without duplicate invoices

Six invoices are split into three packages. One worker saves its pair, but its reply never arrives.

**Goal** Distinguish a missing callback from a failed posting.

Questions: [RFC-06](https://abap-interview-studio.pages.dev/#q-RFC-06), [RFC-09](https://abap-interview-studio.pages.dev/#q-RFC-09), [RFC-10](https://abap-interview-studio.pages.dev/#q-RFC-10)

### 1. Identify each package

Store a stable package ID and the invoice keys before dispatch. New attempts must be traceable to those keys.

- **Package P1:** A and B
- **Package P2:** C and D
- **Package P3:** E and F
- **Confirmed invoices:** 0 of 6

Every invoice belongs to one known package.

### 2. Start two workers

Two work slots are available. Start P1 and P2 with asynchronous RFC. Record the task assigned to each package.

- **Package P1:** Running
- **Package P2:** Running
- **Package P3:** Waiting
- **Confirmed invoices:** 0 of 6

P3 is still waiting for a slot.

### 3. Keep P2 unresolved

P1 confirms A and B. No callback arrives for P2 before the deadline. The coordinator stops dispatching work in this run.

- **Package P1:** Saved
- **Package P2:** Unknown
- **Package P3:** Waiting
- **Confirmed invoices:** 2 of 6

Only two invoices are confirmed. Resending P2 now could duplicate C and D.

### 4. Reconcile by invoice key

The restart checks the target system for C and D. Both exist with the expected amounts. Mark P2 complete and select only P3.

- **Package P1:** Saved
- **Package P2:** Verified
- **Package P3:** Ready
- **Confirmed invoices:** 4 of 6

The lost response hid a successful save.

### 5. Run the remaining work

A worker posts E and F. Verify the six distinct invoice keys and update the package log.

- **Package P1:** Saved
- **Package P2:** Verified
- **Package P3:** Saved
- **Confirmed invoices:** 6 of 6

Only the two unprocessed invoices were submitted on restart.

**Remember:** Unknown means verify first. A retry is safe only when the application can rule out a duplicate.

**Scope:** This is application logic for classic asynchronous RFC. The application owns the restart log, duplicate protection and handling of late replies.

**Sources:**

- [SAP: Implementing parallel processing and collecting replies](https://help.sap.com/saphelp_snc700_ehp04/helpdata/en/4d/909309eba36e73e10000000a15822b/content.htm)
- [SAP: Classic background scheduling and monitoring](https://help.sap.com/saphelp_em700_ehp01/helpdata/en/48/baab96ca960611e10000000a42189b/content.htm)

## An IDoc left the sender but no order appeared

The sender reports status 03 for BUY-208. The receiving system has no sales order for that reference.

**Goal** Trace one message through both systems and repair the original failure.

Questions: [INTF-04](https://abap-interview-studio.pages.dev/#q-INTF-04), [INTF-05](https://abap-interview-studio.pages.dev/#q-INTF-05), [INTF-06](https://abap-interview-studio.pages.dev/#q-INTF-06)

### 1. Follow the reference

Status 03 means the sender passed its IDoc to the port. Use the partner, time and external reference to locate the inbound message.

- **Outbound IDoc:** 03
- **Inbound 800208:** Located
- **Sales area:** Unchecked
- **Order BUY-208:** Unconfirmed

The receiving system assigns its own IDoc number.

### 2. Read the status record

Inbound IDoc 800208 has status 51. Its application message says the customer is missing the required sales area.

- **Outbound IDoc:** 03
- **Inbound 800208:** 51
- **Sales area:** Missing
- **Order BUY-208:** Unconfirmed

The message arrived. Posting stopped on a specific master data check.

### 3. Fix the cause first

Extend the customer to the correct sales area. Search the application for BUY-208 and confirm that no order already exists.

- **Outbound IDoc:** 03
- **Inbound 800208:** 51
- **Sales area:** Available
- **Order BUY-208:** Absent

The cause is fixed, but the original IDoc still needs processing.

### 4. Reprocess the original

Use the supported restart for this inbound process, for example BD87 where allowed. Select IDoc 800208 once.

- **Outbound IDoc:** 03
- **Inbound 800208:** Retrying
- **Sales area:** Available
- **Order BUY-208:** Pending

The retry keeps the original message and its history.

### 5. Verify the result

Check the new inbound status 53 and the document link. Find exactly one order for BUY-208 and compare its items with the message.

- **Outbound IDoc:** 03
- **Inbound 800208:** 53
- **Sales area:** Available
- **Order BUY-208:** 47208

Order 47208 is the expected business result.

**Remember:** Check transport, inbound processing and the business document separately.

**Scope:** This is a classic inbound order flow. Restart options depend on the process code, authorizations and application. Status 53 alone cannot confirm later delivery or billing.

**Sources:**

- [SAP: Check communication at sender and receiver](https://help.sap.com/docs/ERP_HCM/d9cb82c153454334bee3e640fc0b311e/058ce0535e56424de10000000a174cb4.html)
- [SAP: ALE inbound processing and IDoc status records](https://help.sap.com/docs/SUPPORT_CONTENT/abapconn/3354079745.html?locale=en-US)

## A missing code blocks an AIF invoice

Invoice INV-42 arrives for 120 EUR. The source sends company EXT01, but the posting interface needs SAP company code 1000.

**Goal** Locate a mapping failure and check that recovery creates exactly one document.

Questions: [INTF-08](https://abap-interview-studio.pages.dev/#q-INTF-08), [INTF-10](https://abap-interview-studio.pages.dev/#q-INTF-10)

### 1. Identify the message

Open the failed message in AIF. Check the namespace, interface version and original value for company EXT01.

- **Company code:** EXT01
- **Check:** Pending
- **Posting:** Pending
- **Document:** None

The original payload is the starting point for the mapping check.

### 2. Inspect the mapping

The message contains a company identifier. The value mapping has no target entry for EXT01.

- **Company code:** Unresolved
- **Check:** Pending
- **Posting:** Pending
- **Document:** None

A populated source field can still produce an empty target field.

### 3. Find the failed check

In this interface a validation requires a mapped SAP company code. It rejects the empty value before the posting action is called.

- **Company code:** Unresolved
- **Check:** Failed
- **Posting:** Blocked
- **Document:** None

The log confirms that this attempt did not call the action.

### 4. Correct and restart

Maintain the approved mapping from EXT01 to 1000. Check for an existing invoice and restart from a stage that runs the mapping again.

- **Company code:** 1000
- **Check:** Passed
- **Posting:** Running
- **Document:** Pending

The check now passes, so the posting action can run.

### 5. Match the document

Look up INV-42 in the application. Check company code 1000, amount 120 EUR and a single document number.

- **Company code:** 1000
- **Check:** Passed
- **Posting:** Complete
- **Document:** 190042

The application confirms one posting, document 190042.

**Remember:** Follow the data through mapping, check and action. Verify the effect in the application.

**Scope:** The sequence belongs to this AIF configuration. Other interfaces can check data earlier or delegate restart to another engine. A restart cannot undo an earlier commit.

**Sources:**

- [SAP AIF: Interface creation, mappings, checks, and actions](https://help.sap.com/docs/ABAP_PLATFORM_BW4HANA/4db1676c3f114f119b500bd80ccd944d/f0d1b60ff43c45efad71398b1214db04.html)
- [SAP AIF: Monitoring and error handling](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/19d48293097f4a2589433856b034dfa5/0e8f002ea0894c51bd957168699669c5.html)

## The POST timed out. Was the order saved?

A client sends a new order. The API accepts a request key and keeps the result for a matching retry.

**Goal** Decide whether it is safe to repeat the operation.

Questions: [HTTP-04](https://abap-interview-studio.pages.dev/#q-HTTP-04), [HTTP-10](https://abap-interview-studio.pages.dev/#q-HTTP-10), [HTTP-12](https://abap-interview-studio.pages.dev/#q-HTTP-12)

### 1. Send the order once

Send the order with REQ-17. This service ties the key to the caller and the request body.

- **Request key:** REQ-17
- **Client sees:** Waiting
- **Orders:** 0
- **Stored result:** None

A matching retry can refer to this request.

### 2. Store one result

The service creates order 6017 and records the result for REQ-17 in the same transaction.

- **Request key:** REQ-17
- **Client sees:** Waiting
- **Orders:** 1
- **Stored result:** 6017

The save succeeds before the client receives an answer.

### 3. Lose the response

The response never reaches the client. A timeout does not say whether the server processed the request.

- **Request key:** REQ-17
- **Client sees:** Timeout
- **Orders:** 1
- **Stored result:** 6017

A second POST with a new key could create another order.

### 4. Retry the same request

The client retries within the retention period using the same key and payload. The service finds the completed request and returns its result.

- **Request key:** REQ-17
- **Client sees:** 6017 returned
- **Orders:** 1
- **Stored result:** 6017

The service skips order creation on this retry.

### 5. Confirm the order

Verify that the returned order matches the original request. Save its number on the client.

- **Request key:** REQ-17
- **Client sees:** 6017 confirmed
- **Orders:** 1
- **Stored result:** 6017

Both attempts refer to the same order.

**Remember:** Check the operation's retry contract before repeating a write after a timeout.

**Scope:** POST has no automatic duplicate protection. This example assumes atomic storage, payload checks and a defined key lifetime. Concurrent attempts must also be coordinated.

**Sources:**

- [IETF RFC 9110: Idempotent methods and automatic retry](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)

## Missing, null and zero in a JSON Merge Patch

A customer lives in Warsaw, has a phone number and a 5% discount. The client sends {"phone":null,"discount":0}.

**Goal** Map the patch to an ABAP change set without losing which fields were present.

Questions: [HTTP-03](https://abap-interview-studio.pages.dev/#q-HTTP-03), [HTTP-07](https://abap-interview-studio.pages.dev/#q-HTTP-07)

### 1. Read the current record

Before applying the patch, read the fields the client is allowed to change.

- **Phone:** +48 555 0100
- **Discount:** 5%
- **City:** Warsaw
- **Changes:** None

These initial values make the effect of each instruction visible.

### 2. Inspect the JSON members

The request contains phone with null and discount with 0. It omits city. Keep these distinctions before converting to ABAP fields.

- **Phone:** null
- **Discount:** 0
- **City:** Omitted
- **Changes:** Decoded

There are three different instructions.

### 3. Set explicit change flags

For this Merge Patch API, remove phone, write zero to discount and leave city alone. An initial ABAP value cannot encode all three intentions.

- **Phone:** Remove
- **Discount:** Set to 0
- **City:** Keep
- **Changes:** 2 marked

Only the phone and discount fields are marked for change.

### 4. Validate and save

The phone is optional and a zero discount is valid. Apply both changes in one business operation.

- **Phone:** Cleared
- **Discount:** 0%
- **City:** Warsaw
- **Changes:** 2 applied

The request leaves Warsaw untouched.

### 5. Read back the response

Verify that the phone member is absent, discount is present with value 0 and city still equals Warsaw.

- **Phone:** Absent
- **Discount:** 0%
- **City:** Warsaw
- **Changes:** Verified

A missing discount would fail this check, even though its ABAP value might look like zero.

**Remember:** Preserve field presence and null separately from the value when decoding the request.

**Scope:** These rules apply to JSON Merge Patch. The example maps a removed member to an optional business field. Check the actual contract for OData or another PATCH format.

**Sources:**

- [IETF RFC 7396: JSON Merge Patch processing rules](https://www.rfc-editor.org/rfc/rfc7396.html#section-2)
- [IETF RFC 8259: JSON values, strings, numbers, and null](https://www.rfc-editor.org/rfc/rfc8259.html)

## Change the approval rule for one country

The same 8,000 EUR order needs a manager in one country and can proceed directly in another. The approval service stays the same.

**Goal** Separate a variable decision from the workflow that acts on it.

Questions: [PAT-01](https://abap-interview-studio.pages.dev/#q-PAT-01), [OO-09](https://abap-interview-studio.pages.dev/#q-OO-09), [OO-07](https://abap-interview-studio.pages.dev/#q-OO-07)

### 1. Supply the German rule

Choose the DE implementation of the approval interface. Pass it to the service when the application creates it.

- **Amount:** 8,000 EUR
- **Rule:** DE
- **Manager needed:** Unknown
- **Workflow:** Ready

The caller chooses the strategy once.

### 2. Request a decision

The service validates the amount and calls the rule through the interface. It does not branch on country.

- **Amount:** 8,000 EUR
- **Rule:** DE
- **Manager needed:** Pending
- **Workflow:** Waiting

The same operation works with either implementation.

### 3. Evaluate the threshold

In this example the DE rule requires approval above 5,000 EUR. It returns a decision without changing the order.

- **Amount:** 8,000 EUR
- **Rule:** DE
- **Manager needed:** Yes
- **Workflow:** Waiting

The amount exceeds the threshold.

### 4. Route the order

The service uses the decision to request a manager's approval. The caller still owns the save.

- **Amount:** 8,000 EUR
- **Rule:** DE
- **Manager needed:** Yes
- **Workflow:** With manager

Only the coordinator advances the workflow.

### 5. Try the French rule

Start a separate run with the FR implementation. Its threshold is 10,000 EUR. The amount is unchanged.

- **Amount:** 8,000 EUR
- **Rule:** FR
- **Manager needed:** No
- **Workflow:** Next step

The same service now takes the direct path.

**Remember:** Strategy encapsulates the decision. Dependency injection supplies the chosen implementation.

**Scope:** The thresholds are fictional. This example uses a service created by the application. For objects created by a framework, use an extension point or a separate service.

**Sources:**

- [SAP: Strategy design pattern examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#strategy)
- [SAP Clean ABAP: Dependency inversion for test doubles](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md#use-dependency-inversion-to-inject-test-doubles)

## A text join doubles a sales total

An October report for company 1000 should show 150 EUR. After joining product descriptions, it shows 300 EUR.

**Goal** Find where business items turn into extra rows before SUM runs.

Questions: [SQL-06](https://abap-interview-studio.pages.dev/#q-SQL-06), [SQL-07](https://abap-interview-studio.pages.dev/#q-SQL-07)

### 1. Establish the baseline

Filter the sales items by company, month and currency. Item A is worth 100 EUR and B is worth 50 EUR.

- **Sales items:** 2
- **Rows for SUM:** 2
- **Languages:** No texts
- **Total:** 150 EUR

The two amounts add up to 150 EUR.

### 2. Join product texts

Each product has one EN and one DE description. Join on product alone and inspect the result before aggregation.

- **Sales items:** 2
- **Rows for SUM:** 4
- **Languages:** EN and DE
- **Total:** Pending

Each item now contributes its amount twice.

### 3. Inspect the aggregate

GROUP BY collects the four joined rows for company 1000 and EUR. SUM adds 100, 100, 50 and 50.

- **Sales items:** 2
- **Rows for SUM:** 4
- **Languages:** EN and DE
- **Total:** 300 EUR

The grouping is correct. The join supplied too many rows.

### 4. Constrain the join

Keep the items with a LEFT OUTER JOIN. Add the requested language to ON and verify that the full text key permits at most one match.

- **Sales items:** 2
- **Rows for SUM:** 2
- **Languages:** EN
- **Total:** Pending

The input is back to one row per item, even if a translation is missing.

### 5. Test the missing translation

Remove B's English text and run the report again. Both items still count. Check that the total stays 150 EUR.

- **Sales items:** 2
- **Rows for SUM:** 2
- **Languages:** EN, one missing
- **Total:** 150 EUR

A language restriction in WHERE would drop the unmatched item in this case.

**Remember:** Inspect the number of matches per business key before changing the aggregate.

**Scope:** This example has one currency and at most one text per product and language. Include all relevant key fields in the real model. Equal amounts can belong to distinct items.

**Sources:**

- [SAP: ABAP SQL joins, aggregate expressions, and grouping](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md)

## Test when a lookup should retry

A customer lookup may retry once after a timeout. It must return a business rejection immediately, without a second request.

**Goal** Exercise the real decision while keeping network calls and delays under test control.

Questions: [TEST-02](https://abap-interview-studio.pages.dev/#q-TEST-02), [TEST-01](https://abap-interview-studio.pages.dev/#q-TEST-01), [OO-14](https://abap-interview-studio.pages.dev/#q-OO-14)

### 1. Prepare the doubles

Inject a client that first times out and then returns customer C20. A fake clock records delay requests without sleeping.

- **Case:** Timeout then OK
- **Requests:** 0
- **Delays:** 0
- **Expected result:** Pending

Only the client and the clock are replaced. The retry policy runs as written.

### 2. Run the lookup

Call the public lookup method once. The first request times out. The policy asks for a delay and makes its one allowed retry.

- **Case:** Timeout then OK
- **Requests:** 2
- **Delays:** 1
- **Expected result:** C20

The second client response supplies customer C20.

### 3. Check the interactions

Assert C20, two requests and one delay. Make the client double fail the test if it receives an extra call.

- **Case:** Timeout then OK
- **Requests:** 2 checked
- **Delays:** 1 checked
- **Expected result:** C20 checked

The test detects unnecessary retries even when the final value is correct.

### 4. Test a rejection

Start a fresh case. Have the client return a business rejection. Check the original error and the absence of a retry.

- **Case:** Rejection
- **Requests:** 1
- **Delays:** 0
- **Expected result:** Original error

An unchanged request cannot fix a business rejection.

### 5. Exhaust the retry

In a third case both requests time out. Assert that the last error reaches the caller and that no third request occurs.

- **Case:** Two timeouts
- **Requests:** 2
- **Delays:** 1
- **Expected result:** Last timeout

The retry limit applies even when the second attempt fails.

### 6. Read the evidence

Compare the three cases. Together they check recovery, rejection and the retry limit. Run them in ABAP Unit to obtain actual test evidence.

- **Case:** 3 cases
- **Requests:** 2 / 1 / 2
- **Delays:** 1 / 0 / 1
- **Expected result:** Ready to run

A test double returning C20 alone would exercise no retry decision.

**Remember:** Test the policy through its public behavior. Count calls when the number of attempts is part of the contract.

**Scope:** These are expected observations for an idempotent lookup. No ABAP Unit run is implied. Writes require a separate duplicate-protection strategy.

**Sources:**

- [SAP Clean ABAP: Testing and dependency isolation](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md#testing)
- [SAP: ABAP Unit](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/abap-unit)

## Which internal table fits the operation?

Orders arrive with IDs 9, 3 and 5. Customer B owns order 9. Customer A owns 3 and 5. Later, A places order 7.

**Goal** Match each operation to an appropriate table category and key.

Questions: [ABAP-01](https://abap-interview-studio.pages.dev/#q-ABAP-01), [ABAP-02](https://abap-interview-studio.pages.dev/#q-ABAP-02)

### 1. Load three orders

Keep a standard table for arrival order, a sorted table for customer groups and a hashed table for unique ID lookup.

- **STANDARD:** 9, 3, 5
- **SORTED:** A/3, A/5, B/9
- **HASHED:** 3 IDs

All three tables contain the same orders.

### 2. Choose the primary keys

Use EMPTY KEY for the standard table, customer then ID for the sorted table and unique ID for the hashed table.

- **STANDARD:** EMPTY KEY
- **SORTED:** Customer, ID
- **HASHED:** Unique ID

Customer is the leading part of the sorted key. The hashed lookup requires the full key.

### 3. Run a typical operation

Read the first standard row by index. Traverse the sorted range for A. Look up ID 9 with the complete hashed key.

- **STANDARD:** First ID 9
- **SORTED:** A/3, A/5
- **HASHED:** ID 9 found

Each access uses a different property of its table.

### 4. Insert order 7

Append to the standard table and use key-based insertion for the other two. The sorted table places A/7 before B/9.

- **STANDARD:** 9, 3, 5, 7
- **SORTED:** A/3, A/5, A/7, B/9
- **HASHED:** 4 IDs

The hashed table has four unique IDs and no index order.

**Remember:** Start with the operation. Check whether it needs a position, a leading key range or a unique full key.

**Scope:** The example uses primary keys only. A real design may also use secondary keys. The illustration shows behavior without claiming measured response times.

**Sources:**

- [SAP: Internal tables](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md)

## How RAP saves an order

A new order has temporary ID P1. Its items cost 40 EUR and 60 EUR. The delivery date is valid.

**Goal** Find the last point where RAP can reject an ordinary business error.

Questions: [RAP-05](https://abap-interview-studio.pages.dev/#q-RAP-05), [SRAP-03](https://abap-interview-studio.pages.dev/#q-SRAP-03)

### 1. Add the item amounts

During FINALIZE the order calculates 40 + 60 = 100 EUR. The items and the total are still in the transaction buffer.

- **Total:** 100 EUR
- **Checks:** Pending
- **Order ID:** P1
- **Database:** No order

The final check can now use the complete total.

### 2. Check the delivery date

CHECK_BEFORE_SAVE accepts the order because the delivery date is in the future. Other objects in the same transaction must also pass.

- **Total:** 100 EUR
- **Checks:** Order passed
- **Order ID:** P1
- **Database:** No order

One successful check leaves the transaction open.

### 3. Reach the point of no return

Every participating business object has passed its early checks. RAP can enter late save.

- **Total:** 100 EUR
- **Checks:** All passed
- **Order ID:** P1
- **Database:** No order

Reject predictable business errors before this point.

### 4. Assign the final key

This order uses late numbering. ADJUST_NUMBERS maps P1 to 4711, keeping the items linked to their order.

- **Total:** 100 EUR
- **Checks:** All passed
- **Order ID:** 4711
- **Database:** No order

A final number can exist before a database commit.

### 5. Save the order and its items

SAVE writes the order and its items. RAP completes the database commit for the transaction.

- **Total:** 100 EUR
- **Checks:** All passed
- **Order ID:** 4711
- **Database:** Committed

A behavior handler must never issue its own commit.

### 6. Clear the buffer

CLEANUP releases the transaction state. A fresh request for 4711 reads the two saved items and their total.

- **Total:** 100 EUR
- **Checks:** Complete
- **Order ID:** 4711
- **Database:** 100 EUR saved

The next transaction starts with an empty buffer.

**Remember:** Finish calculations and checks across all objects first. Late numbering, persistence and cleanup follow.

**Scope:** This is the standard save sequence with late numbering. Some BAPI integrations support a special saver contract for late failures.

**Sources:**

- [RAP save sequence](https://help.sap.com/docs/abap-cloud/abap-rap/save-sequence-runtime)
- [Cleanup after an early failure](https://help.sap.com/docs/abap-cloud/abap-rap/f030096abe1d41f9ac7549f0290b9c09.html)
- [BAPI integration and late numbering](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-late-numbering-and-save-sequence)

## Why an order gets no final number

Order P1 still has items worth 40 EUR and 60 EUR. This time its delivery date was yesterday.

**Goal** Trace an early rejection and decide what to do with the pending order.

Questions: [RAP-05](https://abap-interview-studio.pages.dev/#q-RAP-05), [SRAP-03](https://abap-interview-studio.pages.dev/#q-SRAP-03)

### 1. Calculate the total

FINALIZE adds the pending amounts. The order totals 100 EUR and still has its temporary ID P1.

- **Total:** 100 EUR
- **Delivery:** Yesterday
- **Final number:** None
- **Database:** No order

The date check is still pending.

### 2. Reject the date

CHECK_BEFORE_SAVE finds the date in the past. The caller receives the failed key in FAILED and the reason in REPORTED.

- **Total:** 100 EUR
- **Delivery:** Rejected
- **Final number:** None
- **Database:** No order

RAP stops before ADJUST_NUMBERS and SAVE.

### 3. Undo temporary work

In this example CLEANUP_FINALIZE removes the temporary calculation from FINALIZE. The caller keeps the original items available for correction.

- **Total:** To recalculate
- **Delivery:** Rejected
- **Final number:** None
- **Database:** No order

An early failure has its own cleanup path.

### 4. Correct the order and retry

Choose tomorrow and request another save. RAP must calculate the total and check the corrected date again.

- **Total:** To recalculate
- **Delivery:** Tomorrow
- **Final number:** None
- **Database:** No order

The new attempt can reach late numbering only after all checks pass.

**Remember:** After an early failure, fix the rejected input and retry if the transaction is still open. Otherwise start a new request.

**Scope:** Here an external EML caller retains the pending changes. It may also use ROLLBACK ENTITIES to abandon them. Special BAPI saver contracts are outside this case.

**Sources:**

- [RAP save sequence](https://help.sap.com/docs/abap-cloud/abap-rap/save-sequence-runtime)
- [CLEANUP_FINALIZE after a failed check](https://help.sap.com/docs/abap-cloud/abap-rap/f030096abe1d41f9ac7549f0290b9c09.html)
- [BAPI integration and late numbering](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-late-numbering-and-save-sequence)

## Which EML updates can be saved?

An external ABAP program updates three orders. Order 999 is missing. The business rule allows partial success.

**Goal** Read the response for each key, then check what the database actually contains.

Questions: [RAP-03](https://abap-interview-studio.pages.dev/#q-RAP-03), [RAP-07](https://abap-interview-studio.pages.dev/#q-RAP-07), [SRAP-05](https://abap-interview-studio.pages.dev/#q-SRAP-05)

### 1. Send one bulk update

Use MODIFY ENTITIES to change quantity 1 to 2 on order 101 and 2 to 3 on 102. Request quantity 1 for 999 as well.

- **Order 101:** 1 → 2
- **Order 102:** 2 → 3
- **Order 999:** Request 1
- **Saved quantities:** 1 and 2

Match each result to its order key, even if the response order differs.

### 2. Read the pending quantities

The update accepts 101 and 102. READ ENTITIES sees 2 and 3 in this transaction. A SELECT on the table still finds 1 and 2.

- **Order 101:** 2 in buffer
- **Order 102:** 3 in buffer
- **Order 999:** Missing
- **Saved quantities:** 1 and 2

The missing order has no pending change.

### 3. Separate errors from information

FAILED lists order 999 with cause not_found. That cause requires no error message. REPORTED contains an information message for 101. MAPPED is empty because this update creates no keys.

- **Order 101:** Info only
- **Order 102:** Accepted
- **Order 999:** Failed
- **Saved quantities:** 1 and 2

The message for 101 does not cancel its update.

### 4. Save the accepted changes

The program issues COMMIT ENTITIES and checks the save status, FAILED and REPORTED. Both updates pass. A fresh read confirms the new quantities.

- **Order 101:** 2 saved
- **Order 102:** 3 saved
- **Order 999:** Missing
- **Saved quantities:** 2 and 3

The save result covers the two accepted updates. Check 999 in the earlier response.

**Remember:** Use FAILED to find rejected keys, REPORTED to understand messages and MAPPED to link new identities. Check the save separately.

**Scope:** This example uses non-draft EML. For an all-or-nothing transaction the caller must abandon the entire change if one required update fails.

**Sources:**

- [Entity Manipulation Language](https://help.sap.com/docs/abap-cloud/abap-rap/entity-manipulation-language-eml)
- [Responses to COMMIT ENTITIES](https://help.sap.com/docs/abap-cloud/abap-keyword/commit-entities-response-of-long-form)

## Link an item before the order has a number

An EML request creates a new order and item 10. The order uses late numbering.

**Goal** Trace the order from a request ID to its permanent key.

Questions: [RAP-10](https://abap-interview-studio.pages.dev/#q-RAP-10), [RAP-11](https://abap-interview-studio.pages.dev/#q-RAP-11), [SRAP-07](https://abap-interview-studio.pages.dev/#q-SRAP-07)

### 1. Link the two creates

Give the order %cid H1 and the item %cid I1. In CREATE BY ASSOCIATION, %cid_ref points to H1 as the source for the new item.

- **Order:** H1
- **Item 10:** I1 → H1
- **Temporary ID:** None
- **Final key:** Unknown

RAP can identify the parent before assigning its order number.

### 2. Keep the transactional key

MAPPED links H1 to the preliminary identifier P1 in %pid. Keep the full %tky for later operations in this transaction.

- **Order:** H1 → P1
- **Item 10:** Under P1
- **Temporary ID:** P1
- **Final key:** Unknown

A response can identify the order while its final key is still unknown.

### 3. Follow late numbering

After the early checks pass, ADJUST_NUMBERS maps P1 to 4702. The mapping keeps item 10 attached to the same parent.

- **Order:** 4702
- **Item 10:** 4702 / 10
- **Temporary ID:** P1 → 4702
- **Final key:** 4702 assigned

A complete mapping preserves the relationship as keys change.

### 4. Resolve the final key

Inside COMMIT ENTITIES BEGIN … END, the external caller uses CONVERT KEY OF to resolve P1. After a successful save it reads order 4702 and item 10.

- **Order:** 4702
- **Item 10:** 4702 / 10
- **Temporary ID:** Resolved
- **Final key:** 4702 saved

The saved order is now addressed by 4702. H1 belonged to the create request.

**Remember:** Use %cid and %cid_ref within the create request, %tky for transactional work and the final key after saving.

**Scope:** P1 is a symbolic %pid. Preliminary keys can also contain temporary field values. Use the generated types for the actual BO.

**Sources:**

- [ADJUST_NUMBERS](https://help.sap.com/docs/abap-cloud/abap-rap/adjust-numbers)
- [EML examples and transactional keys](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/08_EML_ABAP_for_RAP.md)
- [COMMIT ENTITIES BEGIN and END](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/ABAPEMLCOMMIT_ENTITIES_LATE.html)

## An invalid draft can still be saved

Maya edits order 4703. Its current amount is 80 EUR. The business rule limits active orders to 100 EUR.

**Goal** Track the draft and the active amount across a failed activation and a retry.

Questions: [RAP-12](https://abap-interview-studio.pages.dev/#q-RAP-12), [SRAP-09](https://abap-interview-studio.pages.dev/#q-SRAP-09)

### 1. Start an edit draft

Edit copies the active order into Maya’s draft. Both copies start at 80 EUR.

- **Active order:** 80 EUR
- **Maya’s draft:** 80 EUR
- **Amount check:** Pending
- **Activation:** Idle

An ordinary read of the active order still returns 80 EUR.

### 2. Save the unfinished draft

Maya enters 120 EUR and waits for the draft update to succeed. She closes the app and returns later.

- **Active order:** 80 EUR
- **Maya’s draft:** 120 EUR
- **Amount check:** Pending
- **Activation:** Idle

The saved draft keeps her edit across requests.

### 3. Try to activate

ACTIVATE runs PREPARE. The configured validation rejects 120 EUR. Reading the draft returns a state message on the amount field.

- **Active order:** 80 EUR
- **Maya’s draft:** 120 EUR
- **Amount check:** Over limit
- **Activation:** Blocked

The draft remains editable and the active amount stays at 80 EUR.

### 4. Correct the same draft

Maya enters 90 EUR. When the rule runs again, it clears the old state message and checks the corrected amount.

- **Active order:** 80 EUR
- **Maya’s draft:** 90 EUR
- **Amount check:** Passed
- **Activation:** Ready

The limit now passes. The active order has not changed yet.

### 5. Activate and save

ACTIVATE transfers the changes to the active buffer. In this run the subsequent save succeeds and RAP removes the draft.

- **Active order:** 90 EUR
- **Maya’s draft:** Removed
- **Amount check:** Passed
- **Activation:** Complete

A fresh read of the active order now returns 90 EUR.

**Remember:** A saved draft preserves edits. Activation moves them to the active buffer. A successful save updates the active record.

**Scope:** This managed, exclusive draft has a validation assigned to PREPARE. An explicit PREPARE can return an empty FAILED despite a validation error. Read the draft for state messages.

**Sources:**

- [RAP draft lifecycle](https://help.sap.com/docs/abap-cloud/abap-rap/draft-runtime)
- [Preparing drafts for activation](https://help.sap.com/docs/abap-cloud/abap-rap/preparing-draft-instances-for-activation)
- [Implementing validations](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-validations)
- [State messages](https://help.sap.com/docs/abap-cloud/abap-rap/state-messages)

## Two editors and one ETag

Ana and Ben open order 4704 at quantity 2. Ana wants 3 units. Ben wants 4.

**Goal** See why the second request fails and what a safe retry needs.

Questions: [ADV-01](https://abap-interview-studio.pages.dev/#q-ADV-01), [OPS-05](https://abap-interview-studio.pages.dev/#q-OPS-05)

### 1. Read the order twice

Each browser receives quantity 2 and ETag V1. Each keeps its own copy of the value and version.

- **Server:** 2 / V1
- **Ana:** 2 / V1
- **Ben:** 2 / V1
- **Result:** Same version

Both clients can propose a change based on V1.

### 2. Save Ana’s change

Ana sends quantity 3 with V1 in If-Match. The server accepts the update and returns the new ETag V2.

- **Server:** 3 / V2
- **Ana:** 3 / V2
- **Ben:** 2 / V1
- **Result:** Ana saved

Ben’s browser still has the old version.

### 3. Try Ben’s old version

Ben sends quantity 4 with V1 in If-Match. The server compares V1 with V2 and rejects his change.

- **Server:** 3 / V2
- **Ana:** 3 / V2
- **Ben:** 4 with V1
- **Result:** Rejected

A fresh read must still show Ana’s 3 units.

### 4. Read again and decide

Ben reads 3 and V2. He reviews Ana’s change and still wants 4. He sends a new request with V2, which succeeds.

- **Server:** 4 / V3
- **Ana:** 3 / V2
- **Ben:** 4 / V3
- **Result:** Ben saved

Ben now sees 4 and V3. Ana’s local copy is out of date.

**Remember:** Keep the ETag returned with each read. On a conflict, review the current data before retrying.

**Scope:** This OData service checks If-Match and maintains the entity ETag. V1, V2 and V3 stand for opaque server tokens.

**Sources:**

- [Optimistic concurrency control in RAP](https://help.sap.com/docs/abap-cloud/abap-rap/optimistic-concurrency-control)

## A changed item blocks draft resume

Maya edits the header of order 4705. While she is away, a background job updates an active item.

**Goal** Check whether the draft still refers to the current version of the entire order.

Questions: [SRAP-10](https://abap-interview-studio.pages.dev/#q-SRAP-10)

### 1. Edit the header

Item 10 has quantity 2. Maya opens an edit draft and changes a comment. RAP records the active order’s total ETag T1 in the draft.

- **Item 10:** 2 units
- **Total ETag:** T1
- **Draft basis:** T1
- **Edit lock:** Exclusive

The draft is based on the complete order at T1.

### 2. Let the lock expire

Maya pauses longer than the configured lock period. Her draft remains available. Another authorized process can now change the active order.

- **Item 10:** 2 units
- **Total ETag:** T1
- **Draft basis:** T1
- **Edit lock:** Expired

The draft outlives its exclusive lock.

### 3. Save an active item change

The job changes item 10 from 2 to 3 units and saves. The root total ETag advances to T2.

- **Item 10:** 3 units
- **Total ETag:** T2
- **Draft basis:** T1
- **Edit lock:** Expired

An item change counts even though Maya edited only the header.

### 4. Resume Maya’s draft

On Resume, RAP compares the draft’s T1 with active T2. They differ. Maya must review the new order before reapplying her comment.

- **Item 10:** 3 units
- **Total ETag:** T2
- **Draft basis:** T1 ≠ T2
- **Edit lock:** No new lock

Resume is blocked. The updated item keeps its 3 units.

**Remember:** An entity ETag guards a request. The root total ETag detects changes across the business object when a draft resumes after lock expiry.

**Scope:** The example uses exclusive drafting. Check the managed prerequisites for automatic updates. An unmanaged implementation must maintain the total ETag.

**Sources:**

- [Total ETag in RAP](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/f5e8548c241b43ab82bceec030b5dc9a.html)
- [RAP draft lifecycle](https://help.sap.com/docs/abap-cloud/abap-rap/draft-runtime)

## Why does Fiori still show the old total?

The order has one item. Two units at 15 EUR cost 30 EUR. The user increases the quantity to 3.

**Goal** Find where the total changes and how the page learns the new amount.

Questions: [ADV-07](https://abap-interview-studio.pages.dev/#q-ADV-07), [SRAP-21](https://abap-interview-studio.pages.dev/#q-SRAP-21), [OPS-06](https://abap-interview-studio.pages.dev/#q-OPS-06)

### 1. Send the new quantity

Fiori elements sends Quantity = 3 for the draft item. The header still shows the previous total while the request runs.

- **Quantity in UI:** 3
- **Draft total:** 30 EUR
- **Total in UI:** 30 EUR
- **Follow-up read:** Pending

The expected total is now 3 × 15 EUR = 45 EUR.

### 2. Read the same draft

A determination updates the header. A diagnostic read of that draft returns 45 EUR. The page still shows 30 EUR.

- **Quantity in UI:** 3
- **Draft total:** 45 EUR
- **Total in UI:** 30 EUR
- **Follow-up read:** Pending

With a correct server value, trace the client’s refresh next.

### 3. Check the refresh rule

The base behavior links item Quantity to header Total. The projection exposes the rule with use side effects. Check the service metadata and subsequent request.

- **Quantity in UI:** 3
- **Draft total:** 45 EUR
- **Total in UI:** 30 EUR
- **Follow-up read:** Total requested

The client requests Total from the draft header.

### 4. Follow the response

The follow-up read returns 45 EUR. The bound field shows the same amount. If it still shows 30 EUR, inspect the binding path and context.

- **Quantity in UI:** 3
- **Draft total:** 45 EUR
- **Total in UI:** 45 EUR
- **Follow-up read:** Complete

Refreshing the amount leaves the draft unactivated.

**Remember:** A determination calculates the total. The side effect tells a supporting client what to read again.

**Scope:** This example assumes a managed draft and a compatible Fiori elements client. Verify the projection and generated metadata for the deployed service version.

**Sources:**

- [RAP side effect definition](https://help.sap.com/docs/abap-cloud/abap-keyword/rap-side-effect)
- [Side effects in a RAP application](https://help.sap.com/docs/abap-cloud/abap-rap/side-effects)
- [Defining an OData service](https://help.sap.com/docs/abap-cloud/abap-rap/defining-odata-service?version=s4hana_cloud)

## Two orders on the page, four in the count

There are 12 orders. Lea can read the six in organization A. Four of those are open.

**Goal** Build a custom query that counts only the rows Lea may see and returns a stable page.

Questions: [ADV-10](https://abap-interview-studio.pages.dev/#q-ADV-10), [MODEL-03](https://abap-interview-studio.pages.dev/#q-MODEL-03), [MODEL-05](https://abap-interview-studio.pages.dev/#q-MODEL-05)

### 1. Read the query options

Lea asks for open orders sorted by CreatedAt. The client sends $skip=1 and $top=2 to skip one row and take two. It also requests the total count.

- **Data set:** 12 orders
- **Matching IDs:** Unknown
- **Page:** $skip=1, $top=2
- **Count response:** Requested

The query provider must handle both the rows and the count.

### 2. Apply access rules and filters

Restrict the source to organization A, then select open orders. Four records match. Their order is still unspecified.

- **Data set:** 6 allowed
- **Matching IDs:** 110, 108, 101, 104
- **Page:** Pending
- **Count response:** 4 matches

Count only these four matches, before applying the page limit.

### 3. Break the tie

Orders 104 and 108 have the same CreatedAt. Sort by CreatedAt and then by the unique OrderID, both ascending.

- **Data set:** 6 allowed
- **Matching IDs:** 101, 104, 108, 110
- **Page:** Sorted
- **Count response:** 4 matches

For this data the order is 101, 104, 108, 110.

### 4. Return the page

Skip 101 and take the next two orders. The response includes 104 and 108. Order 110 belongs on a later page.

- **Data set:** 6 allowed
- **Matching IDs:** 101, 104, 108, 110
- **Page:** 104, 108
- **Count response:** 4 matches

The two rows are only part of Lea’s result.

### 5. Return the count

Send the count of 4 from the full authorized and filtered set. For a count-only request, skip the page retrieval and keep the same restrictions.

- **Data set:** 6 allowed
- **Matching IDs:** 101, 104, 108, 110
- **Page:** 104, 108
- **Count response:** 4 returned

Lea gets two rows and a total of four.

**Remember:** Apply the same access rules and filters to rows and counts. Use the full matching set for the count and sort before taking a page.

**Scope:** The source stays unchanged in this example. Inserts between requests can move rows across offset pages even with a unique sort key.

**Sources:**

- [Implementing an unmanaged query](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-unmanaged-query)
- [Requesting data and counts](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/edb412d5647f457289f745c8be1b660d.html)
- [CDS access control](https://help.sap.com/docs/abap-cloud/abap-data-models/cds-authorization-concept)

## Why does a 100 EUR order total 200 EUR?

Order 4710 has one status with English and German descriptions. The report needs the English text.

**Goal** Locate the extra row before changing the sum or the CDS cardinality.

Questions: [CDS-03](https://abap-interview-studio.pages.dev/#q-CDS-03), [MODEL-06](https://abap-interview-studio.pages.dev/#q-MODEL-06), [MODEL-10](https://abap-interview-studio.pages.dev/#q-MODEL-10)

### 1. Check the amount before the join

The source contains one row for 4710 worth 100 EUR. The report should show one row per order in the requested language.

- **Order:** 4710
- **Text match:** No join yet
- **Report rows:** 1
- **Sum:** 100 EUR

Use 100 EUR as the expected total for this order.

### 2. Join on status alone

The status matches two text rows, one for EN and one for DE. Each joined row carries the full order amount.

- **Order:** 4710
- **Text match:** EN and DE
- **Report rows:** 2
- **Sum:** 200 EUR

SUM adds 100 EUR twice.

### 3. Inspect both rows

Compare the text keys. They differ by language. DISTINCT keeps both rows if the language is selected. Declaring a to-one relationship cannot remove the extra match.

- **Order:** 4710
- **Text match:** Same status
- **Report rows:** 2
- **Sum:** 200 EUR

The join condition is missing a language restriction.

### 4. Include the requested language

Add the English language condition to the join. Verify that status and language identify a single text row in this source.

- **Order:** 4710
- **Text match:** EN only
- **Report rows:** 1
- **Sum:** 100 EUR

Order 4710 contributes its 100 EUR exactly once.

**Remember:** Check how many target rows each source row matches. Declare cardinality only after verifying the full join condition.

**Scope:** Some texts also depend on a validity period or other keys. A false cardinality can mislead the optimizer. Test missing texts with the intended join type.

**Sources:**

- [CDS cardinality and the optimizer](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABENCDS_CARDINALITY_V2.html)
- [Associations and joins in ABAP CDS](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e)

## Why can Lea see another organization’s orders?

Lea may read sales organization A. The order service and its customer value help also return data from B.

**Goal** Find the access rule that applies at each read entry point.

Questions: [CDS-07](https://abap-interview-studio.pages.dev/#q-CDS-07), [MODEL-01](https://abap-interview-studio.pages.dev/#q-MODEL-01), [MODEL-11](https://abap-interview-studio.pages.dev/#q-MODEL-11)

### 1. Read the base view

The data contains orders A1 and B1. Reading the base entity as Lea returns only A1 because its DCL restricts the sales organization.

- **User scope:** A
- **Base view:** A1
- **Order service:** Untested
- **Value help:** Untested

The base read passes. Test the service separately.

### 2. Read the exposed entity

The service reads a higher CDS view and returns both orders. That view has no effective DCL restriction.

- **User scope:** A
- **Base view:** A1
- **Order service:** A1 and B1
- **Value help:** Untested

Selecting from a protected view does not automatically inherit its access rules.

### 3. Apply the rule to the exposed view

Define access control on the exposed entity or explicitly inherit the appropriate conditions and map the fields. Repeat Lea’s request.

- **User scope:** A
- **Base view:** A1
- **Order service:** A1
- **Value help:** Untested

The order service now returns only A1.

### 4. Check the customer list

The value help still offers B-Customer. Protect its own read path, then repeat the search as Lea.

- **User scope:** A
- **Base view:** A1
- **Order service:** A1
- **Value help:** A-Customer

Lea now sees only A-Customer in the picker.

### 5. Test both users

Check direct reads, searches and counts as Lea. Repeat with a B-only account and verify that only data from B appears.

- **User scope:** B
- **Base view:** B1
- **Order service:** B1
- **Value help:** B-Customer

Each user sees exactly one order and one customer in their own organization.

**Remember:** Check each entity consumers actually read. The order list, customer value help and related navigation can have different access rules.

**Scope:** This example covers ordinary CDS reads. DCL inheritance depends on the model and release. Enforce RAP write authorization and validate submitted customer keys separately.

**Sources:**

- [CDS access control](https://help.sap.com/docs/abap-cloud/abap-data-models/cds-authorization-concept)
- [Field replacement in inherited DCL conditions](https://help.sap.com/docs/abap-cloud/abap-keyword/cds-dcl-define-role-replacing)
- [Authorization checks in RAP](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks_dbd02628-5e35-42c0-85bb-17fabfd24b5d)

## Does a released wrapper qualify for Clean Core Level A?

An SAP S/4HANA Cloud Private Edition extension posts a document through a custom API released by its team.

**Goal** Check the underlying SAP call and decide whether the team can support its Level A claim.

Questions: [CORE-08](https://abap-interview-studio.pages.dev/#q-CORE-08), [CORE-13](https://abap-interview-studio.pages.dev/#q-CORE-13), [GOV-03](https://abap-interview-studio.pages.dev/#q-GOV-03)

### 1. Identify the public interface

The app calls a custom posting wrapper. The team released that interface for reuse and assumes the extension qualifies for Level A.

- **Interface:** Wrapper
- **SAP call:** Unknown
- **Review:** Level A claimed
- **Next step:** Trace calls

The status of the underlying SAP call is still unknown.

### 2. Inspect the implementation

The wrapper calls an internal SAP function. The team finds no release contract for this use on its target system.

- **Interface:** Wrapper
- **SAP call:** Internal function
- **Review:** Unverified
- **Next step:** Find an API

The custom wrapper leaves the function’s upgrade risk in place.

### 3. Check an alternative

In this example ADT shows an API with release contract C1 and suitable visibility. Check posting support, authorization and transaction control.

- **Interface:** Wrapper
- **SAP call:** C1 candidate
- **Review:** Fit confirmed
- **Next step:** Retest

C1 covers local use. Remote API use has a separate C2 contract.

### 4. Replace the internal call

Switch the wrapper to the released API. Assume a valid posting succeeds, an invalid one fails and rollback undoes a pending posting.

- **Interface:** Wrapper
- **SAP call:** Released API
- **Review:** 3 tests passed
- **Next step:** Record evidence

The replacement preserves the agreed behavior in all three tests.

### 5. Record the decision

Document the target release, visibility, contract, dependency scan and tested revision. Run the relevant ATC checks across the extension.

- **Interface:** Wrapper
- **SAP call:** Released API
- **Review:** Evidence saved
- **Next step:** Full assessment

The internal dependency is gone. The complete extension still needs assessment.

**Remember:** A wrapper can isolate an internal dependency. It cannot grant that dependency an SAP release contract. Check every call in the chain.

**Scope:** The replacement API and test results are illustrative. If no suitable API exists, review the options for that edition and assign an owner to any exception.

**Sources:**

- [Clean Core extensibility levels](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/explaining-extensibility-model-best-practices_e290f382-800e-40ef-a203-85a13115f487)
- [Released APIs and contracts](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/released-apis)
- [Finding released APIs in ADT](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/finding-released-apis-and-deprecated-objects)

## One approval, two notifications, one workflow

Order 4720 must start an external workflow after approval. Its first credit check fails. The later approval faces a delivery delay.

**Goal** Decide when to raise the event and how to handle a duplicate.

Questions: [ADV-11](https://abap-interview-studio.pages.dev/#q-ADV-11), [SRAP-18](https://abap-interview-studio.pages.dev/#q-SRAP-18), [SRAP-04](https://abap-interview-studio.pages.dev/#q-SRAP-04)

### 1. Reject the first attempt

The credit check rejects the approval before late save. A direct workflow call from a determination could already have started work for an unsaved decision.

- **Order:** Pending
- **Event:** None
- **Receipts:** 0
- **Workflows:** 0

No approval event is due.

### 2. Raise the event on retry

After correction the checks pass. In late save, save_modified uses RAISE ENTITY EVENT for Approved with the business reference APPROVAL-4720-1.

- **Order:** In buffer
- **Event:** Raised
- **Receipts:** 0
- **Workflows:** 0

Raising the event is part of the local save. Delivery is still pending.

### 3. Commit the approval

The local transaction succeeds. The configured channel can now deliver the committed notification asynchronously.

- **Order:** Approved
- **Event:** Queued
- **Receipts:** 0
- **Workflows:** 0

The saved approval does not prove that the external workflow has started.

### 4. Recover delivery

The channel becomes available again. Its retry delivers the event with the same business reference. The consumer receives the request.

- **Order:** Approved
- **Event:** Delivered
- **Receipts:** 1
- **Workflows:** 0

Retry delivery without approving order 4720 a second time.

### 5. Handle a duplicate

The consumer starts the workflow and records APPROVAL-4720-1 atomically. A second delivery finds the stored result and acknowledges it.

- **Order:** Approved
- **Event:** Duplicate handled
- **Receipts:** 2
- **Workflows:** 1

Two deliveries have started exactly one workflow in this example.

**Remember:** Raise the event in late save, tie delivery to a successful commit and reuse a stable business reference on retries.

**Scope:** This example uses managed additional save, a configured retry channel and atomic deduplication at the consumer. Verify those guarantees for the actual integration.

**Sources:**

- [RAP business events](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/0b925bc556d4491aad395b21ec2566ff.html)
- [RAISE ENTITY EVENT](https://help.sap.com/docs/abap-cloud/abap-keywords/raise-entity-event)
- [Raising and handling events](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/raising-and-handling-business-events_cf985b96-51d8-4cb5-a89a-c5eb253772b6)
- [Exposing a RAP event](https://developers.sap.com/tutorials/abap-environment-expose-rap-business-events)

## A suggested discount still needs validation

Order 4720 totals 1200 EUR. The app suggests a 10% discount. The business rule allows 0% to 20%.

**Goal** Trace the dialog input, the buffered amount and the saved value separately.

Questions: [ADV-15](https://abap-interview-studio.pages.dev/#q-ADV-15)

### 1. Open ApplyDiscount

The Fiori elements client requests GetDefaultsForApplyDiscount before the user submits the action.

- **Dialog:** Loading
- **Current amount:** 1200 EUR
- **Saved amount:** 1200 EUR

The user has only opened a dialog.

### 2. Suggest 10%

The default values function reads the amount and returns 10 for DiscountPercent. The client fills the dialog field.

- **Dialog:** 10% suggested
- **Current amount:** 1200 EUR
- **Saved amount:** 1200 EUR

A default changes only the proposed input.

### 3. Enter 80%

The user replaces the default with 80%. A direct API client could also submit 80 without requesting a default.

- **Dialog:** 80% entered
- **Current amount:** 1200 EUR
- **Saved amount:** 1200 EUR

The server must check the actual input.

### 4. Reject the submitted value

ApplyDiscount checks the permitted range. It rejects 80% and returns an error explaining the 20% limit.

- **Dialog:** 80% rejected
- **Current amount:** 1200 EUR
- **Saved amount:** 1200 EUR

The invalid request leaves the order unchanged.

### 5. Apply the permitted discount

The user submits 10%. After permission and input checks, the action subtracts 120 EUR in the transactional buffer.

- **Dialog:** 10% accepted
- **Current amount:** 1080 EUR
- **Saved amount:** 1200 EUR

The pending amount is 1080 EUR. Saving is still required.

### 6. Check the saved order

The save sequence succeeds. Read order 4720 in a new request to verify the discounted amount.

- **Dialog:** Closed
- **Current amount:** 1080 EUR
- **Saved amount:** 1080 EUR

The saved amount now includes the 120 EUR discount.

**Remember:** The default function suggests a value. The action validates it and changes the buffer. A successful save persists the amount.

**Scope:** This client supports action parameter defaults. Verify client support, permission checks, rounding and the actual business limits in your service.

**Sources:**

- [Default values for operation parameters](https://help.sap.com/docs/abap-cloud/abap-rap/defaulting-input-parameters-for-operations)
- [RAP function implementation contract](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/ae03d12ff94a45bca1303f1d1d165cb9.html)

## From CREATE to a saved order

An external ABAP program creates a managed order without draft support. The Comment field starts as Draft and changes to Ready.

**Goal** Distinguish a generated key, a successful transactional read and a committed record.

Questions: [RAP-18](https://abap-interview-studio.pages.dev/#q-RAP-18)

### 1. Create one order

The program issues MODIFY ENTITIES with CREATE. FAILED is empty. MAPPED links the request %cid to the generated UUID, shown here as U1.

- **Order key:** U1
- **In the buffer:** Draft
- **In the database:** No order

The UUID identifies an order that is still pending.

### 2. Update and read the comment

Update Comment to Ready. Use READ ENTITIES for U1 in the same transaction. Check FAILED and REPORTED for each operation.

- **Order key:** U1
- **In the buffer:** Ready
- **In the database:** No order

The read returns Ready before any database commit.

### 3. Request a save

The program calls COMMIT ENTITIES. Capture sy-subrc immediately and inspect the save-time FAILED and REPORTED responses.

- **Order key:** U1
- **In the buffer:** Ready
- **In the database:** Awaiting result

An accepted update can still fail an on-save validation.

### 4. Verify a successful save

The save succeeds. Start a fresh request and read U1 again. The saved comment is Ready.

- **Order key:** U1
- **In the buffer:** Cleared
- **In the database:** Ready

This read confirms the value survived the commit.

### 5. Compare an independent failure

Start a separate run with no saved order. An early validation rejects the create. The program records the message and issues ROLLBACK ENTITIES.

- **Order key:** New UUID
- **In the buffer:** Rolled back
- **In the database:** No order

No row is created in this run. The successful run is a separate transaction.

**Remember:** Check the result of MODIFY ENTITIES, then the save result. Verify the final value in a fresh request.

**Scope:** Draft is just a comment in this example. The external program owns the transaction. For service requests RAP handles commits and rollbacks. Behavior handlers must never issue them.

**Sources:**

- [EML and transaction control](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-to-access-business-objects_c1029021-7d35-429d-96f9-ee6735fe47d5)
- [Responses to COMMIT ENTITIES](https://help.sap.com/docs/abap-cloud/abap-keyword/commit-entities-response-of-long-form)
