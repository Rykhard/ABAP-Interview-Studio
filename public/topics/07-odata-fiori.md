# OData, SAP Gateway and Fiori integration

Follow a request from the client to the service. Compare the V2 and V4 contracts, identify transaction boundaries and diagnose a missing field, slow response or failed save.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## ODATA-01 OData V2 vs V4: what really changes, and what are the benefits of each?

**Level:** Core

**Short answer:** Choose V2 for compatibility with existing clients. V4 adds Edm.Date, separate actions and functions, and richer queries inside $expand. For a new RAP app, check that the binding and SAPUI5 model support the required features.

**Reasoning and example:** An order list shows 20 of 500 orders. With V2, $inlinecount=allpages puts the total in d.__count and rows in d.results. With V4, $count=true gives @odata.count and value.

V2 commonly represents a delivery day as Edm.DateTime with a date annotation. V4 can use Edm.Date directly. In V4, $expand=Items($select=Quantity) requests the Quantity field for related items if supported. The service can include additional key or control information.

During migration, compare metadata, date handling, operation calls, errors, paging and concurrency. Keep the V2 endpoint available while existing consumers move.

**Avoid this mistake:** Both versions support JSON and $batch. Changing the URL alone leaves the client using the old model API and response format.

**Read and verify this answer:**

- [OData V2: JSON format](https://www.odata.org/documentation/odata-version-2-0/json-format/) - Compare the V2 collection wrapper and date representation with a V4 response.
- [OASIS: OData V4 JSON format](https://docs.oasis-open.org/odata/odata-json-format/v4.0/errata03/os/odata-json-format-v4.0-errata03-os-complete.html) - Look at the value array, count annotation and next link in V4 JSON.
- [OASIS: OData V4 protocol](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html) - Check how V4 defines operations, query options and batch requests.
- [SAP: RAP service binding](https://help.sap.com/docs/abap-cloud/abap-rap/service-binding) - Check which service binding types the SAP system offers for the intended consumer.
- [SAPUI5: changes compared to the V2 model](https://ui5.sap.com/#/topic/abd4d7c7548d4c29ab8364d3904a6d74) - Compare the APIs of the SAPUI5 V2 and V4 models before porting application code.

## ODATA-02 What does $metadata describe?

**Level:** Core

**Short answer:** $metadata describes the service contract. It lists entity types, keys, properties, relationships and operations. Check it first when a field or action is missing.

**Reasoning and example:** Approve is missing in Fiori. Open $metadata for the service the app actually calls. If the action is absent there, check the RAP projection and service exposure.

If the action is present, inspect the UI annotations, page template and loaded model. Check availability for the selected instance separately.

**Avoid this mistake:** A column in a database table only reaches the client if the public model exposes it.

**Read and verify this answer:**

- [OASIS OData V4 protocol](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html) - Locate the metadata document and compare its entity types, keys and navigation properties with a response.

<details>
<summary>Visual: RAP contract stack</summary>

![RAP contract stack](../visuals/rap-contract-stack.svg)

Read from the client down to storage, then explain what each artifact contributes.

**Explain it:** Where would you restrict the exposed operation set?

**Limit:** Conceptual layers; the exact artifact set depends on the scenario and release.

</details>

<details>
<summary>Visual: HTTP request and response anatomy</summary>

![HTTP request and response anatomy](../visuals/http-message-anatomy.svg)

Read the method, target, status and headers before interpreting the body. The sample domain is deliberately non-production.

**Explain it:** Which header describes the returned body, and which requests a response format?

**Limit:** A teaching example, not a runnable endpoint. HTTP/2 and HTTP/3 use different wire framing.

</details>

## ODATA-03 How do $filter, $select, $expand and paging work in OData?

**Level:** Core

**Short answer:** $filter selects rows, $select chooses fields and $orderby sorts the result. $top=20 requests up to 20 rows and $skip=10 skips the first ten. $expand includes related entities.

**Reasoning and example:** To show the first 20 open orders, filter by status, select ID and Amount, order by ID and request $top=20. Load items when someone opens an order.

For a screen that needs items immediately, compare one supported $expand with a separate request. Use $search only when the service implements free-text search.

**Avoid this mistake:** Check service capabilities before relying on an optional query feature.

**Read and verify this answer:**

- [OASIS OData V4 protocol](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html) - Check which resources accept $select, $expand, $filter and $orderby.

<details>
<summary>Visual: Filtering, paging and total count</summary>

![Filtering, paging and total count](../visuals/query-page-count.svg)

Count and paging answer different questions. Stable ordering matters when the client requests successive pages.

**Explain it:** For this example, what count belongs beside a page of five records?

**Limit:** Provider-side execution order may be optimized while preserving request semantics.

</details>

## ODATA-04 How do paging and total count work in V2 and V4?

**Level:** Advanced

**Short answer:** The total counts all matching rows before paging. V2 uses $inlinecount=allpages and V4 uses $count=true to include it with the page. Follow the server’s next link when supplied.

**Reasoning and example:** Of 500 matching orders, only 20 fit on screen. Return 20 rows and a total of 500. A client that needs just the number can request /$count where supported.

For offset paging, add a unique key to $orderby to resolve ties. Concurrent inserts and deletes can still shift rows between pages.

**Avoid this mistake:** Counting the current page can hide all later pages. Use the actual provider’s count API.

**Read and verify this answer:**

- [OData V2 query conventions](https://www.odata.org/documentation/odata-version-2-0/uri-conventions/) - Check how $inlinecount and $skip interact with filtering in V2.
- [OASIS OData V4 protocol](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html) - Compare $count=true with following a server-provided next link.
- [Server-driven paging in SAP Gateway](https://help.sap.com/docs/ABAP_PLATFORM_NEW/68bf513362174d54b58cddec28794093/0de0316a3eed4407800eae966b1ceb53.html) - Inspect the next link returned by the service and locate the continuation token.

<details>
<summary>Visual: Filtering, paging and total count</summary>

![Filtering, paging and total count](../visuals/query-page-count.svg)

Count and paging answer different questions. Stable ordering matters when the client requests successive pages.

**Explain it:** For this example, what count belongs beside a page of five records?

**Limit:** Provider-side execution order may be optimized while preserving request semantics.

</details>

## ODATA-05 What is the difference between actions and functions?

**Level:** Core

**Short answer:** In OData V4, a function uses GET to return a result without side effects. An action uses POST and may change business data. Either can be bound to an entity or collection, or exposed unbound.

**Reasoning and example:** EstimateDelivery calculates a date. Submit moves request 4711 into approval and checks whether the transition is allowed.

In V2, check the function import and the HTTP method declared by the service. Its name alone does not tell you whether it changes data.

**Avoid this mistake:** Clients and intermediaries can repeat GET requests. Keep business changes out of reads.

**Read and verify this answer:**

- [OASIS OData V4 protocol](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html) - Compare what actions and functions may change and how a client invokes them.

## ODATA-06 How do ETags prevent lost updates?

**Level:** Core

**Short answer:** The client sends the ETag it read in the If-Match header when saving. If the resource has changed, the service normally rejects the stale write with HTTP 412. Reload and resolve the conflict before retrying.

**Reasoning and example:** Two users read order 4711. The first saves a new amount. The second still has the old ETag, so the service refuses to overwrite the new amount.

Test with two independent sessions and check the stored value. In RAP, verify that each relevant change updates the field used for the ETag.

**Avoid this mistake:** If-Match with * only checks for an existing representation. It gives up the comparison with the version the user saw.

**Read and verify this answer:**

- [OASIS OData V4 protocol](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html) - Follow the version from the ETag in a read response to If-Match in an update.

<details>
<summary>Visual: Two editors and one version: an illustrated story</summary>

![Two editors and one version: an illustrated story](../visuals/etag-story-illustration.png)

Alice and Ben read version 7. Alice updates successfully, producing version 8. Ben must not overwrite that newer state using the stale version 7 precondition.

**Explain it:** Why should the client refresh and resolve the conflict instead of blindly retrying its old payload?

**Limit:** Version numbers are illustrative. Real ETags are opaque validators; a failed If-Match precondition commonly returns HTTP 412. This is optimistic concurrency, not a pessimistic lock.

</details>

## ODATA-07 Is a batch request one database transaction?

**Level:** Advanced

**Short answer:** No. $batch combines requests for transport. A changeset groups writes that must succeed or fail together. OData 4.01 JSON batches can use atomicity groups. Check each result inside the response.

**Reasoning and example:** An order and its items must be created together, so put their writes in one supported changeset. A separate address update can fail independently.

Read the nested status codes and error messages. If a group fails, check whether later requests ran before considering a retry.

**Avoid this mistake:** A successful outer HTTP response only confirms processing of the envelope. Providers differ in the batch formats they accept.

**Read and verify this answer:**

- [OASIS OData V4 protocol](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html) - Check which changes in a multipart batch belong to one changeset.
- [OASIS OData 4.01 JSON Format: Batch Requests](https://docs.oasis-open.org/odata/odata-json-format/v4.01/odata-json-format-v4.01.html) - Explains atomicityGroup in JSON batch. Check that the SAP service supports this protocol version and format.

<details>
<summary>Visual: OData batch envelope and atomic groups</summary>

![OData batch envelope and atomic groups](../visuals/odata-batch-envelope.svg)

The outer envelope reduces HTTP packaging overhead; it does not establish one universal database transaction.

**Explain it:** If a later independent group fails, must an earlier successful group be rolled back?

**Limit:** Conceptual grouping, not an exact multipart or JSON batch payload.

</details>

## ODATA-08 What are MPC_EXT and DPC_EXT in classic Gateway?

**Level:** Core

**Short answer:** In classic SAP Gateway, MPC_EXT extends the service model. DPC_EXT implements data operations and maps errors. Put custom code in these extension classes so regeneration can safely replace the generated base classes.

**Reasoning and example:** For an order list in SEGW, check the properties in the model. In DPC_EXT, redefine the entity set’s GET_ENTITYSET method to read the orders and return the selected data.

Keep reusable order rules in a separate class. Test the rules independently, then check how the provider maps data and business errors to OData.

**Avoid this mistake:** RAP uses CDS projections, behavior definitions and service bindings. Look for an MPC_EXT or DPC_EXT only in the corresponding classic model.

**Read and verify this answer:**

- [SAP Gateway reading operations](https://help.sap.com/docs/ABAP_PLATFORM_NEW/68bf513362174d54b58cddec28794093/05fb2651c294256ee10000000a445394.html?locale=en-US) - Follow the implementation of a collection read in classic SAP Gateway.
- [SAP Learning on OData](https://learning.sap.com/courses/learning-the-basics-of-sap-fiori/explaining-data-services_d3477b9d-aa60-43fd-90b3-9ef71ccf75f8) - Follow the route from the OData service definition to the implementation used by its provider.

## ODATA-09 Why can SAP Gateway read an order but return HTTP 403 on save?

**Level:** Core

**Short answer:** Read the error details. A CSRF validation failure points to the token and its session cookies. A business authorization error points to the requested action and data. A user with display access may lack permission to change that order.

**Reasoning and example:** Authentication establishes who is calling. For a service using Gateway token protection, request a token on an authenticated GET with X-CSRF-Token set to Fetch. Send the returned token with the matching session cookies on the write. A client library may handle this exchange.

If the service denies the change itself, check the operation and the affected organizational data. For example, a user may display all plants but change orders only for plant A.

**Avoid this mistake:** A valid CSRF token confers no business permissions. Keep tokens and session cookies out of diagnostic logs.

**Read and verify this answer:**

- [SAP Gateway CSRF protection](https://help.sap.com/docs/r/68bf513362174d54b58cddec28794093/7.5.23/en-US/b35c22518bc72214e10000000a44176d.html) - Verify token handling for your SAP Gateway version and session setup.
- [SAP Learning on OData](https://learning.sap.com/courses/learning-the-basics-of-sap-fiori/explaining-data-services_d3477b9d-aa60-43fd-90b3-9ef71ccf75f8) - Identify the service and operation before checking the user's grants and session.

<details>
<summary>Visual: Identity, authorization and feature control</summary>

![Identity, authorization and feature control](../visuals/security-three-gates.svg)

Treat identity, business permission and contextual availability as separate checks.

**Explain it:** If Submit is disabled in Fiori, what happens when someone calls the service directly?

**Limit:** Static operation characteristics differ from dynamic instance/global feature checks.

</details>

## ODATA-10 How do you model dates, files and errors in OData?

**Level:** Advanced

**Short answer:** Keep calendar dates separate from instants in time. Specify the media stream and content type for files. Return a clear error code and actionable message without exposing credentials or implementation details.

**Reasoning and example:** An invoice dated 12 October should still show 12 October abroad. Use Edm.Date in V4 for the invoice day and a timestamp with defined time-zone semantics for the upload.

Serve the PDF through the supported media resource with Content-Type application/pdf. For validation errors, identify the affected field. RAP reports failed instances and messages through FAILED and REPORTED. Classic Gateway uses its own exception and message APIs.

**Avoid this mistake:** Edm.Date is a V4 type. Check how a V2 client interprets a date-only value before converting it.

**Read and verify this answer:**

- [OASIS OData V4 protocol](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html) - Check the service contract for media streams, values and error responses.

## ODATA-11 How do you troubleshoot a slow or failing Fiori request?

**Level:** Advanced

**Short answer:** Find the exact request in the browser, including any operation inside $batch. For errors, follow its status and timestamp into the service logs. For slowness, measure transfer size, server time and SQL time separately.

**Reasoning and example:** An order list takes eight seconds. The browser shows an $expand that downloads every item. Compare the same list with only the displayed fields and measure the difference.

For classic Gateway errors, check /IWFND/ERROR_LOG and the applicable backend log. Match the deployed route, service version and user permissions in an authorized test environment.

**Avoid this mistake:** An ADT preview may use a different service, route or user. Confirm each before tuning SQL.

**Read and verify this answer:**

- [SAP Gateway error logs](https://help.sap.com/docs/SUPPORT_CONTENT/abapconn/3354079375.html) - Use the relevant log for your Gateway deployment and backend.
- [SAP Learning on OData](https://learning.sap.com/courses/learning-the-basics-of-sap-fiori/explaining-data-services_d3477b9d-aa60-43fd-90b3-9ef71ccf75f8) - Reproduce the slow request outside the app with the same OData query options.

<details>
<summary>Visual: Filtering, paging and total count</summary>

![Filtering, paging and total count](../visuals/query-page-count.svg)

Count and paging answer different questions. Stable ordering matters when the client requests successive pages.

**Explain it:** For this example, what count belongs beside a page of five records?

**Limit:** Provider-side execution order may be optimized while preserving request semantics.

</details>

## ODATA-12 How do you evolve an existing API safely?

**Level:** Advanced

**Short answer:** Check how current clients use keys, types, field names and behavior. Prefer compatible additions. If a change breaks those assumptions, publish a version alongside the old one and verify each consumer’s migration before retirement.

**Reasoning and example:** Renaming CustomerNumber to BusinessPartner breaks clients that still send CustomerNumber. If their meanings match, expose both during migration and define how conflicting inputs are handled.

Run contract tests with old payloads, stored URLs, filters, actions and errors. Include clients that reject unknown properties. Agree on a retirement date and verify actual usage.

**Avoid this mistake:** Even adding an optional property can break a strict parser. Replaying a known client request catches more than a metadata comparison alone.

**Read and verify this answer:**

- [SAP Learning on UI service bindings](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-odata-ui-services_fece0c09-c1c1-481c-997b-c23150de47b1) - Verify the binding type and the service version used by existing clients.

## ODATA-13 How do OData and RFC differ, and when would you choose each?

**Level:** Core

**Short answer:** OData exposes entities and operations over HTTP. With RFC, a client calls a remote-enabled function module by name and passes parameters. Use OData for a Fiori list with filtering and paging. Use RFC to call an existing, supported BAPI directly.

**Reasoning and example:** A buyer filters open orders in Fiori. OData lets the app request just the required fields with $select and filter rows with $filter. A backend job that needs an existing order BAPI can pass its parameters through RFC and check the returned messages.

OData describes the service through $metadata and returns HTTP statuses and service errors. An RFC client works with parameters, exceptions and any business messages defined by the function. For writes, check who commits the change and how the client handles a lost response.

**Avoid this mistake:** Both can read and change data. RFC can be synchronous or asynchronous. Check release status, permissions and transaction handling for the chosen API.

**Read and verify this answer:**

- [SAP Gateway and OData](https://learning.sap.com/courses/learning-the-basics-of-sap-fiori/explaining-data-services_d3477b9d-aa60-43fd-90b3-9ef71ccf75f8) - Review resource addressing, metadata and query options.
- [SAP ABAP RFC services](https://help.sap.com/docs/abap-cloud/abap-integration-connectivity/rfc-communication-via-communication-arrangements) - Check the supported RFC client and connection setup in the target system.
- [SAP BAPI transaction model](https://help.sap.com/SAPHELP_SCM700_EHP02/helpdata/EN/4d/5b102ba1483d8fe10000000a42189e/content.htm) - Check the specific BAPI’s transaction documentation, including any exceptions.
- [Local RFC destinations](https://help.sap.com/docs/ABAP_PLATFORM_NEW/753088fc00704d0a80e7fbd6803c8adb/4899b349ee2b73e7e10000000a42189b.html) - An RFC destination can refer to the current system.

## Official references

- [SAP Learning on OData](https://learning.sap.com/courses/learning-the-basics-of-sap-fiori/explaining-data-services_d3477b9d-aa60-43fd-90b3-9ef71ccf75f8)
- [SAP Learning on UI service bindings](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-odata-ui-services_fece0c09-c1c1-481c-997b-c23150de47b1)
- [OASIS OData V4 protocol](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html)
- [OData V2 query conventions](https://www.odata.org/documentation/odata-version-2-0/uri-conventions/)
- [SAP Gateway reading operations](https://help.sap.com/docs/ABAP_PLATFORM_NEW/68bf513362174d54b58cddec28794093/05fb2651c294256ee10000000a445394.html?locale=en-US)
- [SAP Gateway CSRF protection](https://help.sap.com/docs/r/68bf513362174d54b58cddec28794093/7.5.23/en-US/b35c22518bc72214e10000000a44176d.html)
- [SAP Gateway error logs](https://help.sap.com/docs/SUPPORT_CONTENT/abapconn/3354079375.html)
- [SAP ABAP RFC services](https://help.sap.com/docs/abap-cloud/abap-integration-connectivity/rfc-communication-via-communication-arrangements)
- [SAP BAPI transaction model](https://help.sap.com/SAPHELP_SCM700_EHP02/helpdata/EN/4d/5b102ba1483d8fe10000000a42189e/content.htm)
- [Local RFC destinations](https://help.sap.com/docs/ABAP_PLATFORM_NEW/753088fc00704d0a80e7fbd6803c8adb/4899b349ee2b73e7e10000000a42189b.html)
