# SAP Integration Suite and Cloud Integration

Follow an ABAP request through an iFlow. Choose adapters, map orders and their items, plan retries and trace a missing delivery back to the original request.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## CPI-01 What does an iFlow do in SAP Integration Suite, and what stays in ABAP?

**Level:** Core

**Short answer:** Cloud Integration (CPI) runs integration flows (iFlows) in SAP Integration Suite. An iFlow receives, transforms and routes messages. The ABAP application that owns the document checks its business rules and saves it.

**Reasoning and example:** A supplier sends delivery notices for two plants. The iFlow translates supplier codes and chooses the receiving system. The receiving ABAP service checks whether the purchase order still has an open quantity before posting.

**Avoid this mistake:** If only the iFlow checks the open quantity, a second caller can post through a different channel without that check.

**Read and verify this answer:**

- [Cloud Integration concepts](https://help.sap.com/docs/integration-suite/sap-integration-suite/understanding-basic-concepts-a81309fbdc4446b98e138a328bf1776c) - Locate Cloud Integration within the suite and identify the systems involved in the exchange.
- [Elements of an integration flow](https://help.sap.com/docs/cloud-integration/sap-cloud-integration/elements-of-integration-flow) - Trace a message from the sender channel through processing steps to the receiver.

## CPI-02 ABAP calls an iFlow that calls a partner API. Which adapters face which system?

**Level:** Core

**Short answer:** The sender adapter accepts the call into the iFlow. The receiver adapter connects to the target. For an incoming HTTPS call and an outgoing REST request, use an HTTPS sender and an HTTP receiver with an HTTPS address.

**Reasoning and example:** ABAP calls the deployed URL for the order flow. The HTTP receiver uses the partner URL, method and authentication. In a synchronous exchange the reply travels back through the same two channels.

**Avoid this mistake:** The name HTTP receiver does not require an unencrypted connection. Check the actual target URL.

**Read and verify this answer:**

- [HTTPS sender adapter](https://help.sap.com/docs/cloud-integration/sap-cloud-integration/https-sender-adapter) - Check how the inbound address becomes the endpoint called by the ABAP client.
- [HTTP receiver adapter](https://help.sap.com/docs/integration-suite/sap-integration-suite/http-receiver-adapter) - Review the partner address, transport protocol and authentication settings on the outbound channel.

## CPI-03 How do you adapt a REST request from ABAP to a SOAP service in an iFlow?

**Level:** Core

**Short answer:** Match the REST resource and method to the SOAP operation. Map the input to the expected XML structure and configure the SOAP receiver for the service binding. Translate the reply or SOAP fault into the response agreed with the ABAP client.

**Reasoning and example:** For a JSON request to create a shipment, check the operation, XML namespaces and mandatory fields against the WSDL. Test both a reply with a shipment number and a fault for an unknown carrier.

**Avoid this mistake:** A JSON-to-XML converter alone cannot choose the right service operation or define what a fault means to ABAP.

**Read and verify this answer:**

- [SOAP 1.x receiver adapter](https://help.sap.com/docs/CLOUD_INTEGRATION/368c481cd6954bdfa5d0435479fd4eaf/configure-soap-soap-1-x-receiver-adapter?locale=en-US&state=PRODUCTION&version=Cloud) - Check which binding styles the adapter accepts and which service and port a chosen WSDL requires.
- [HTTP receiver adapter](https://help.sap.com/docs/integration-suite/sap-integration-suite/http-receiver-adapter) - Compare the resource URL and HTTP method with the operation described by the SOAP contract.

## CPI-04 Why do items move between orders after Message Mapping?

**Level:** Advanced

**Short answer:** Check the mapping context. It groups repeated values under a parent, such as items within an order. If the mapping removes those boundaries, the target may get the right number of items under the wrong orders.

**Reasoning and example:** Simulate two orders. Give A two items, A1 and A2, and B one item, B1. Inspect the value queues and context changes for the item nodes. Then compare the item IDs under each order in the result.

**Avoid this mistake:** A one-order example cannot expose a lost boundary between orders.

**Read and verify this answer:**

- [Mapping context](https://help.sap.com/docs/CLOUD_INTEGRATION/368c481cd6954bdfa5d0435479fd4eaf/7a238c0b773e4aa19f2fbffb0b545a70.html) - Compare the values in each queue before and after changing the parent context.
- [Simulating message mapping](https://help.sap.com/docs/CLOUD_INTEGRATION/368c481cd6954bdfa5d0435479fd4eaf/271810669c5a4c5e87e535055cc34434.html) - Use a small XML fixture with different item counts to check the generated target document.

## CPI-05 When does an iFlow need a Groovy script instead of standard mapping steps?

**Level:** Advanced

**Short answer:** Use Message Mapping for field transformations and Content Modifier for simple assignments. Choose Groovy when a specific rule is hard to express with standard steps. Keep the script small and use the supported Message API.

**Reasoning and example:** Suppose a partner uses an unusual check digit for parcel IDs. A small script can calculate it and set a property for routing. Test valid, missing and malformed IDs. If ABAP also needs the rule for posting, agree which application owns it.

**Avoid this mistake:** Converting a large payload to a String just to inspect one header can create a costly extra copy.

**Read and verify this answer:**

- [Scripting guidelines](https://help.sap.com/docs/cloud-integration/sap-cloud-integration/general-scripting-guidelines) - Review the guidance on standard flow steps, supported APIs and upgrade risks.
- [Message API in scripts](https://help.sap.com/docs/integration-suite/sap-integration-suite/read-and-modify-message-header-message-body-and-exchange-properties) - Find the Message methods for reading a header and setting an exchange property.
- [Memory usage in message processing](https://help.sap.com/docs/cloud-integration/sap-cloud-integration/optimize-memory-footprint) - Check which parts of the message stay in memory while the script runs.

## CPI-06 In an iFlow, when do you use an exchange property rather than a message header?

**Level:** Advanced

**Short answer:** An exchange property holds working data for the current exchange. A header can travel to the receiver, depending on the adapter and its configuration. Use a property for internal routing and send only the headers the receiver needs.

**Reasoning and example:** Save the original plant in a property before mapping changes the body. A later router can read it. If the partner requires a correlation header, set that header explicitly and verify that the HTTP adapter forwards it.

**Avoid this mistake:** An exchange property is not durable storage. A separate message received tomorrow cannot look up the plant there.

**Read and verify this answer:**

- [Headers and exchange properties](https://help.sap.com/docs/SAP_INTEGRATION_SUITE/51ab953548be4459bfe8539ecaeee98d/about-headers-and-exchange-properties?locale=en-US) - Check what an HTTP receiver can forward and how exchange properties are scoped.
- [HTTP receiver adapter](https://help.sap.com/docs/integration-suite/sap-integration-suite/http-receiver-adapter) - Review the request header selection against the partner contract.

## CPI-07 How can two iFlows on the same tenant share a synchronous processing step?

**Level:** Advanced

**Short answer:** Use ProcessDirect for a synchronous call within one tenant. Set the caller’s ProcessDirect receiver address to the ProcessDirect sender address of the shared flow. The caller waits for the result.

**Reasoning and example:** Two order flows need the same unit conversion. Each calls the conversion flow at /convertUnits and uses its result in the next mapping. Define what the shared flow returns if it encounters an unknown unit.

**Avoid this mistake:** ProcessDirect does not buffer a backlog. A slow conversion can delay every caller waiting for the result.

**Read and verify this answer:**

- [Communication between integration flows](https://help.sap.com/docs/integration-suite/sap-integration-suite/communication-between-integration-flows) - Compare the synchronous ProcessDirect exchange with an asynchronous JMS handoff.
- [ProcessDirect receiver configuration](https://help.sap.com/docs/integration-suite/sap-integration-suite/configure-processdirect-receiver-adapter?version=CLOUD) - Check which address the producer uses to reach the consumer flow.

## CPI-08 When should an ABAP caller wait for a reply, and when would you use a JMS queue?

**Level:** Advanced

**Short answer:** Wait when ABAP needs the business result to proceed. Otherwise, the first iFlow can save the request in a JMS queue and confirm acceptance. A second flow consumes the message and can retry temporary delivery failures.

**Reasoning and example:** A price check needs an immediate amount. A shipping request can return HTTP 202 after queuing. Keep the request ID in ABAP and agree how the final tracking number or rejection will reach the caller.

**Avoid this mistake:** A queued request can still fail later. Confirm that the tenant supports JMS and assign someone to handle undelivered messages.

**Read and verify this answer:**

- [JMS queue and retry pattern](https://help.sap.com/docs/CLOUD_INTEGRATION/368c481cd6954bdfa5d0435479fd4eaf/apply-retry-pattern-with-jms-queue?locale=en-US&state=PRODUCTION&version=Cloud) - Follow the acknowledgement point and the retry behavior in the queued example.
- [Communication between integration flows](https://help.sap.com/docs/integration-suite/sap-integration-suite/communication-between-integration-flows) - Decide whether the next processing step needs the response before it can continue.

## CPI-09 The receiving ABAP service posted an invoice, but the iFlow timed out. Can Idempotent Process Call prevent a second posting?

**Level:** Senior

**Short answer:** The step recognizes a duplicate once it has recorded a successful subprocess for the same key. A lost reply can leave no success record. Have the receiver handle retries by request ID and check the existing posting before replay.

**Reasoning and example:** For a custom ABAP receiver, enforce a unique request key and save it with the invoice in one transaction. If an identical request returns, send back the original document number. A reused key with a different amount needs investigation.

**Avoid this mistake:** A new technical ID on each attempt defeats duplicate detection. An order number alone may also merge two valid partial invoices.

**Interviewer follow-ups:**

- How would you distinguish two partial invoices for the same order?
- How would you test simultaneous retries after a lost reply?

**Strong answer criteria:**

- Explains when the subprocess is marked successful.
- Defines the request key and its transaction boundary.
- Checks the business document before deciding to replay.

**Verification evidence:** Drop the reply after a test posting, retry the same request and verify a single invoice with the same returned number. Submit a second valid invoice for the order with a new key.

**Read and verify this answer:**

- [Idempotent Process Call](https://help.sap.com/docs/integration-suite/sap-integration-suite/define-idempotent-process-call) - Check when a subprocess counts as successful and what a timeout leaves uncertain.
- [Duplicate handling at the receiver](https://help.sap.com/docs/cloud-integration/sap-cloud-integration/receiver-isn-t-idempotent) - Review why storing the duplicate key and posting the document must succeed or fail together.

## CPI-10 The first iFlow shows Completed, but the delivery is missing in SAP. How do you trace it?

**Level:** Senior

**Short answer:** Identify the receiver of the first flow. If it only wrote to a queue, Completed says nothing about the later posting. Find the message processing log (MPL), trace the consuming flow and match its result to a delivery number or rejection in SAP.

**Reasoning and example:** Start with the configured Application ID or the time window and flow name. Use the Correlation ID where the flows share it. Check the queue and downstream logs, then search the receiving application by the original request key.

**Avoid this mistake:** A green status on the first flow can coexist with a backlog or a business rejection. Replaying before checking the receiver risks a duplicate.

**Interviewer follow-ups:**

- How would you locate the downstream message if its Correlation ID changed?
- Which evidence would justify a replay rather than a correction in SAP?

**Strong answer criteria:**

- Identifies what the first flow actually delivered.
- Links the logs and queue state to a business key.
- Verifies the receiving application before replay.

**Verification evidence:** Trace one synthetic delivery from the ABAP request to the queue and the downstream MPL. Record the resulting document number or a specific application error. Repeat with a paused consumer.

**Read and verify this answer:**

- [Message log identifiers](https://help.sap.com/docs/integration-suite/sap-integration-suite/using-ids-to-filter-messages) - Distinguish a single processing log from correlated messages and a searchable business identifier.
- [Message processing statuses](https://help.sap.com/docs/cloud-integration/sap-cloud-integration/message-status) - Read the status in terms of the receiver and delivery step covered by this log.

## Official references

- [Cloud Integration concepts](https://help.sap.com/docs/integration-suite/sap-integration-suite/understanding-basic-concepts-a81309fbdc4446b98e138a328bf1776c)
- [Elements of an integration flow](https://help.sap.com/docs/cloud-integration/sap-cloud-integration/elements-of-integration-flow)
- [HTTPS sender adapter](https://help.sap.com/docs/cloud-integration/sap-cloud-integration/https-sender-adapter)
- [HTTP receiver adapter](https://help.sap.com/docs/integration-suite/sap-integration-suite/http-receiver-adapter)
- [SOAP 1.x receiver adapter](https://help.sap.com/docs/CLOUD_INTEGRATION/368c481cd6954bdfa5d0435479fd4eaf/configure-soap-soap-1-x-receiver-adapter?locale=en-US&state=PRODUCTION&version=Cloud)
- [Mapping context](https://help.sap.com/docs/CLOUD_INTEGRATION/368c481cd6954bdfa5d0435479fd4eaf/7a238c0b773e4aa19f2fbffb0b545a70.html)
- [Simulating message mapping](https://help.sap.com/docs/CLOUD_INTEGRATION/368c481cd6954bdfa5d0435479fd4eaf/271810669c5a4c5e87e535055cc34434.html)
- [Headers and exchange properties](https://help.sap.com/docs/SAP_INTEGRATION_SUITE/51ab953548be4459bfe8539ecaeee98d/about-headers-and-exchange-properties?locale=en-US)
- [Scripting guidelines](https://help.sap.com/docs/cloud-integration/sap-cloud-integration/general-scripting-guidelines)
- [Message API in scripts](https://help.sap.com/docs/integration-suite/sap-integration-suite/read-and-modify-message-header-message-body-and-exchange-properties)
- [Memory usage in message processing](https://help.sap.com/docs/cloud-integration/sap-cloud-integration/optimize-memory-footprint)
- [Communication between integration flows](https://help.sap.com/docs/integration-suite/sap-integration-suite/communication-between-integration-flows)
- [ProcessDirect receiver configuration](https://help.sap.com/docs/integration-suite/sap-integration-suite/configure-processdirect-receiver-adapter?version=CLOUD)
- [JMS queue and retry pattern](https://help.sap.com/docs/CLOUD_INTEGRATION/368c481cd6954bdfa5d0435479fd4eaf/apply-retry-pattern-with-jms-queue?locale=en-US&state=PRODUCTION&version=Cloud)
- [Idempotent Process Call](https://help.sap.com/docs/integration-suite/sap-integration-suite/define-idempotent-process-call)
- [Duplicate handling at the receiver](https://help.sap.com/docs/cloud-integration/sap-cloud-integration/receiver-isn-t-idempotent)
- [Message log identifiers](https://help.sap.com/docs/integration-suite/sap-integration-suite/using-ids-to-filter-messages)
- [Message processing statuses](https://help.sap.com/docs/cloud-integration/sap-cloud-integration/message-status)
