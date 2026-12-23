# IDoc, ALE, AIF and interface operations

Trace a message from routing to validation, posting and recovery. Confirm which tools, AIF content and usage rights are available for the product and release in use.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## INTF-01 What does an IDoc contain, and how do message type, basic type, and extension differ?

**Level:** Core

**Short answer:** An IDoc has a control record, data records containing segments, and a status history. The message type describes the business purpose. The basic type defines the standard structure. An extension adds supported custom segments.

**Reasoning and example:** For an order message, ORDERS describes the business message and ORDERS05 is one possible basic type. A customer reference may require a segment in an agreed extension.

Check that the sender populates the new segment, middleware preserves it and the receiver maps it. Use the control record to verify the partners and structure version.

**Avoid this mistake:** The technical IDoc number identifies a message in a system. Retain the business reference to locate the resulting order.

**Read and verify this answer:**

- [SAP IDoc control record, message type, basic type, and extension](https://help.sap.com/saphelp_snc700_ehp01/helpdata/en/78/2177f051ce11d189570000e829fbbd/content.htm) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-02 What do ALE distribution models, partner profiles, ports, and process codes do?

**Level:** Core

**Short answer:** The ALE distribution model describes who exchanges which messages. A partner profile defines handling for a partner and message. A port specifies the technical channel. An inbound process code selects the receiving logic.

**Reasoning and example:** An order reaches the receiver but never enters the expected application logic. Match the sender and message type to the inbound partner profile, then verify the process code and implementation.

Where available, inspect the distribution model in BD64, partner profile in WE20 and port in WE21. A port may refer to an RFC destination. Some interfaces determine receivers outside the distribution model.

**Avoid this mistake:** A successful connection test leaves routing, partner selection and application processing unverified.

**Read and verify this answer:**

- [SAP IDoc partner and port configuration](https://help.sap.com/saphelp_em92/helpdata/en/ab/de498318194eedab42bca77226ebc3/content.htm) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-03 Walk through outbound and inbound IDoc processing.

**Level:** Core

**Short answer:** The sender creates an IDoc from a business trigger, determines a receiver and dispatches the message. The receiver records the inbound IDoc, selects the processing logic and attempts to post an application document. Track each stage separately.

**Reasoning and example:** A sales order triggers an outbound message. The receiving system stores it, then a background run posts the order. The interval between receipt and posting is normal for deferred processing.

Depending on configuration, application output, change pointers or an API can trigger creation. Compare message history and business references across systems because technical numbers can differ.

**Avoid this mistake:** Confirm posting by checking the receiver’s application document. Sender dispatch alone is insufficient.

**Read and verify this answer:**

- [SAP IDoc partner and port configuration](https://help.sap.com/saphelp_em92/helpdata/en/ab/de498318194eedab42bca77226ebc3/content.htm) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-04 How do you interpret common IDoc statuses without overstating success?

**Level:** Core

**Short answer:** Outbound 03 means handoff to the port. Inbound 64 means ready for application processing, 51 indicates a posting error and 53 indicates successful application posting. Read the history, message and document link together.

**Reasoning and example:** The sender shows 03, but the customer has no order. Check transport and the receiver’s status. With 51, read the application error. With 64, check how the pending IDocs are scheduled.

With 53, verify the linked document and any required later steps such as approval or delivery. Interpret any additional status using its direction and the actual process.

**Avoid this mistake:** Status numbers are codes, not a progress scale. Outbound success does not confirm inbound posting.

**Read and verify this answer:**

- [SAP IDoc communication status and application outcome](https://help.sap.com/docs/ERP_HCM/d9cb82c153454334bee3e640fc0b311e/058ce0535e56424de10000000a174cb4.html) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-05 How would you investigate an IDoc that is missing or has failed?

**Level:** Core

**Short answer:** Search by sender, receiver, message type, business reference and time. Inspect the control record, segments and status history. Locate the failure in creation, routing, transport or posting before choosing a monitor.

**Reasoning and example:** If the sender shows dispatch but the receiver has no IDoc, check partner and time filters first. Then follow the configured channel and any middleware message ID.

In classic systems use WE02 or WE05 for the IDoc, SM58 for tRFC or SMQ1 and SMQ2 for the corresponding qRFC queues. For status 51 inspect the application error, master data, mapping and permissions.

**Avoid this mistake:** Repeated connection tests cannot correct an invalid material number rejected by application logic.

**Read and verify this answer:**

- [SAP IDoc partner and port configuration](https://help.sap.com/saphelp_em92/helpdata/en/ab/de498318194eedab42bca77226ebc3/content.htm) - Check the interface configuration and the actual business result, not just its technical message status.
- [SAP IDoc communication status and application outcome](https://help.sap.com/docs/ERP_HCM/d9cb82c153454334bee3e640fc0b311e/058ce0535e56424de10000000a174cb4.html) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-06 How do you reprocess an IDoc without creating duplicate business documents?

**Level:** Advanced

**Short answer:** Fix the cause, then look for an existing document using the external business reference. Restart only the affected message through the supported path for its status. Verify the final IDoc status and business document.

**Reasoning and example:** A timeout leaves an order’s outcome unknown. Look up the external order number first. If the order exists, reconcile it. If it is missing, use the authorized restart path, such as BD87 for eligible classic cases.

Preserve the status history and record what was corrected. A new copy receives another IDoc number and may bypass duplicate checks that use only the old number.

**Avoid this mistake:** Manually forcing a success status hides the symptom and leaves the failed business step unresolved.

**Read and verify this answer:**

- [SAP IDoc communication status and application outcome](https://help.sap.com/docs/ERP_HCM/d9cb82c153454334bee3e640fc0b311e/058ce0535e56424de10000000a174cb4.html) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-07 What is SAP Application Interface Framework, and what is it not?

**Level:** Core

**Short answer:** SAP Application Interface Framework (AIF) lets teams process, monitor and recover configured interface messages using business keys. It can provide mappings, checks and actions. Message delivery still relies on the underlying integration technology.

**Reasoning and example:** An operator finds a failed message by order number, sees a missing code mapping, corrects the cause and restarts the permitted step.

Check the product version, installed content and usage rights. Limited runtime rights for delivered interfaces may differ from the rights required for custom interfaces.

**Avoid this mistake:** Seeing an AIF monitor does not mean every interface is covered or that custom development is licensed.

**Read and verify this answer:**

- [SAP Application Interface Framework](https://help.sap.com/docs/ABAP_PLATFORM_NEW/b5670aaaa2364a29935f40b16499972d/1eb1380f367449b1a8bb08cec1dd7bc9.html?version=202310.002) - Confirm interface engines, mappings and processing features for your release.
- [SAP AIF monitoring and error handling](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/19d48293097f4a2589433856b034dfa5/0e8f002ea0894c51bd957168699669c5.html) - Check the interface configuration and the actual business result, not just its technical message status.
- [SAP AIF licensing and limited runtime usage distinction](https://help.sap.com/docs/SAP_APPLICATION_INTERFACE_FRAMEWORK/2af43ee5f65347c0bedf7901497ad5d1/0742ccdcf7ca41919972b5349ce018fa.html) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-08 How do AIF structure mappings, value mappings, checks, and actions work together?

**Level:** Advanced

**Short answer:** Structure mapping places data in target fields. Value mapping converts codes. Checks validate data. Actions run configured processing such as posting a document. The actual sequence depends on the interface engine and configuration.

**Reasoning and example:** A supplier sends company code EXT01. Map it to 1000, place the value in the target company code field and validate it before posting. Report unmapped codes with enough detail to correct them.

Inspect the configured sequence. The application still controls its business validations and transaction boundaries. Test mapping changes with both current and pending messages.

**Avoid this mistake:** An extra COMMIT inside an action can leave a partial result that a later restart repeats.

**Read and verify this answer:**

- [SAP AIF monitoring and error handling](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/19d48293097f4a2589433856b034dfa5/0e8f002ea0894c51bd957168699669c5.html) - Check the interface configuration and the actual business result, not just its technical message status.
- [SAP AIF: Interface Creation](https://help.sap.com/docs/ABAP_PLATFORM_NEW/4db1676c3f114f119b500bd80ccd944d/f0d1b60ff43c45efad71398b1214db04.html?locale=en-US&state=PRODUCTION&version=202110.latest) - Explains mappings, checks and actions for this release. Check the actual interface configuration and processing engine.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-09 How would you configure useful and secure AIF monitoring?

**Level:** Advanced

**Short answer:** Index meaningful business keys and route alerts to responsible recipients. Give separate permissions for viewing data, editing fields and restarting messages. Limit sensitive information in logs and monitor views.

**Reasoning and example:** A finance operator investigating a cost center mapping needs the incoming cost center ID, document reference and error. The operator may have no reason to see unrelated payment details or change the amount.

In classic AIF, check namespace, interface, version, activity and field restrictions. Where available, review /AIF/IFMON and /AIF/ERR. Verify each role with a restricted test user.

**Avoid this mistake:** Alert routing tells people about a failure. It does not replace authorization for the affected data or operation.

**Read and verify this answer:**

- [SAP AIF business users](https://help.sap.com/docs/ABAP_PLATFORM_NEW/621bb4e3951b4a8ca633ca7ed1c0aba2/81a480552efc662de10000000a441470.html?locale=en-US&state=PRODUCTION&version=202110.latest) - Check the configured recipients and business user responsibilities.
- [SAP AIF error-handling authorization](https://help.sap.com/docs/SAP_APPLICATION_INTERFACE_FRAMEWORK/2af43ee5f65347c0bedf7901497ad5d1/15191356b594612de10000000a441470.html) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-10 What must you establish before resubmitting or editing a message in AIF?

**Level:** Advanced

**Short answer:** Find which engine controls the message, which steps committed and what a restart will repeat. Check whether a document already exists. Allow only authorized corrections, preserve the change history and verify the outcome.

**Reasoning and example:** An AIF screen shows a timeout. If an IDoc processor owns the operation, its restart path may differ from an AIF action. Look up the order before resubmitting.

Record the original value, authorized change and reason. Verify the final message status and linked application document. Resolve any partial success before starting another operation.

**Avoid this mistake:** Resubmission does not reverse a committed document. Replaying a successful step can duplicate it.

**Read and verify this answer:**

- [SAP AIF monitoring and error handling](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/19d48293097f4a2589433856b034dfa5/0e8f002ea0894c51bd957168699669c5.html) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-11 When would you use OData, IDoc, or AIF?

**Level:** Core

**Short answer:** OData supports HTTP queries and operations. IDoc carries structured business messages between applications. AIF adds monitoring, processing and recovery to supported interfaces. Choose the business API and delivery model first, then the operational tools.

**Reasoning and example:** A Fiori app reads the current order status through OData. A partner sends orders through an existing IDoc interface. AIF can help operators find and recover failed messages for that configured interface.

Check supported operations, expected response time, ordering, retries and available monitoring. OData also works between systems. IDoc dispatch can be immediate or deferred.

**Avoid this mistake:** AIF can work alongside IDoc. Treating them as mutually exclusive transport protocols hides their different roles.

**Read and verify this answer:**

- [SAP AIF monitoring and error handling](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/19d48293097f4a2589433856b034dfa5/0e8f002ea0894c51bd957168699669c5.html) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## INTF-12 What security and end-to-end tests would you require for an IDoc or AIF interface?

**Level:** Advanced

**Short answer:** Test the complete path from incoming message to recorded document. Verify data, permissions, duplicates and recovery. Check who can view, edit or restart messages. Reconcile document counts, amounts and currencies at the receiver.

**Reasoning and example:** In a test system, simulate a lost order confirmation and repeat delivery under the original reference. Verify that only one order exists with the expected items and amounts.

Include missing mappings, invalid master data and unavailable receivers. Confirm that a read-only operator cannot edit amounts or restart restricted messages. Record sanitized evidence, business key, interface version and time.

**Avoid this mistake:** Simulated transport can reproduce a failure. Verify persistence, authorization and duplicate handling with the actual test receiver as well.

**Read and verify this answer:**

- [SAP AIF error-handling authorization](https://help.sap.com/docs/SAP_APPLICATION_INTERFACE_FRAMEWORK/2af43ee5f65347c0bedf7901497ad5d1/15191356b594612de10000000a441470.html) - Check the interface configuration and the actual business result, not just its technical message status.

<details>
<summary>Visual: IDoc processing and AIF operations</summary>

![IDoc processing and AIF operations](../visuals/idoc-aif-lifecycle.svg)

Follow the message to the business outcome. The AIF band represents supported configured capabilities, not an obligatory stage for every IDoc.

**Explain it:** Before restarting an error, how would you check whether a document already exists?

**Limit:** Do not infer end-to-end business success from a transport hand-off status or assume all interfaces use AIF.

</details>

## Official references

- [SAP IDoc control record, message type, basic type, and extension](https://help.sap.com/saphelp_snc700_ehp01/helpdata/en/78/2177f051ce11d189570000e829fbbd/content.htm)
- [SAP IDoc partner and port configuration](https://help.sap.com/saphelp_em92/helpdata/en/ab/de498318194eedab42bca77226ebc3/content.htm)
- [SAP IDoc communication status and application outcome](https://help.sap.com/docs/ERP_HCM/d9cb82c153454334bee3e640fc0b311e/058ce0535e56424de10000000a174cb4.html)
- [SAP AIF monitoring and error handling](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/19d48293097f4a2589433856b034dfa5/0e8f002ea0894c51bd957168699669c5.html)
- [SAP AIF error-handling authorization](https://help.sap.com/docs/SAP_APPLICATION_INTERFACE_FRAMEWORK/2af43ee5f65347c0bedf7901497ad5d1/15191356b594612de10000000a441470.html)
- [SAP AIF licensing and limited runtime usage distinction](https://help.sap.com/docs/SAP_APPLICATION_INTERFACE_FRAMEWORK/2af43ee5f65347c0bedf7901497ad5d1/0742ccdcf7ca41919972b5349ce018fa.html)
- [SAP Application Interface Framework](https://help.sap.com/docs/ABAP_PLATFORM_NEW/b5670aaaa2364a29935f40b16499972d/1eb1380f367449b1a8bb08cec1dd7bc9.html?version=202310.002)
- [SAP AIF business users](https://help.sap.com/docs/ABAP_PLATFORM_NEW/621bb4e3951b4a8ca633ca7ed1c0aba2/81a480552efc662de10000000a441470.html?locale=en-US&state=PRODUCTION&version=202110.latest)
