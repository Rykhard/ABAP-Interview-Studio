# HTTP, REST, JSON and XML

Read a request and its response, check the data format and trace common failures in outbound ABAP integrations.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## HTTP-01 What is the difference between HTTP, REST, OData and a payload format?

**Level:** Core

**Short answer:** HTTP is the request and response protocol. REST is an architectural style. OData defines a data service protocol with metadata and query conventions. JSON and XML encode the content exchanged.

**Reasoning and example:** A client sends GET /Orders(4711)?$select=Amount. GET is the HTTP method. The key syntax and $select come from OData. The returned amount can be encoded in JSON.

REST calls for a uniform interface, stateless requests and defined caching rules. Each request carries the context it needs. SOAP instead specifies an XML message envelope. Both can use HTTP.

**Avoid this mistake:** Seeing JSON over HTTP tells you the format and protocol. It does not establish that the API follows REST constraints.

**Read and verify this answer:**

- [HTTP semantics: IETF RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) - Identify the HTTP request method, response status and representation metadata.
- [REST constraints: Fielding dissertation](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm) - Compare stateless requests, cache constraints and the uniform interface.
- [W3C SOAP 1.2 messaging framework](https://www.w3.org/TR/soap12-part1/) - Compare the SOAP envelope, optional header and body with the transport binding.

<details>
<summary>Visual: HTTP request and response anatomy</summary>

![HTTP request and response anatomy](../visuals/http-message-anatomy.svg)

Read the method, target, status and headers before interpreting the body. The sample domain is deliberately non-production.

**Explain it:** Which header describes the returned body, and which requests a response format?

**Limit:** A teaching example, not a runnable endpoint. HTTP/2 and HTTP/3 use different wire framing.

</details>

## HTTP-02 What is inside an HTTP request and response?

**Level:** Core

**Short answer:** A request carries a method, a target, headers and optional content. A response carries a status code, headers and optional content. Inspect both sides together to understand the result.

**Reasoning and example:** For an order change, check the target ID, PATCH method, Content-Type, If-Match and changed fields. A 204 response confirms success without a response body. A 412 indicates a failed precondition.

HTTP/1.1 examples use text lines. HTTP/2 and HTTP/3 use different framing while preserving the same core method, status and field semantics.

**Avoid this mistake:** HTTPS protects the connection. Always check the application response and any business messages too.

**Read and verify this answer:**

- [HTTP semantics: IETF RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) - Trace the request target and headers, then the response status, headers and content.

<details>
<summary>Visual: HTTP request and response anatomy</summary>

![HTTP request and response anatomy](../visuals/http-message-anatomy.svg)

Read the method, target, status and headers before interpreting the body. The sample domain is deliberately non-production.

**Explain it:** Which header describes the returned body, and which requests a response format?

**Limit:** A teaching example, not a runnable endpoint. HTTP/2 and HTTP/3 use different wire framing.

</details>

## HTTP-03 How do GET, POST, PUT, PATCH and DELETE differ?

**Level:** Core

**Short answer:** GET retrieves a representation. POST asks the target to process data. PUT creates or replaces state at a known URL. PATCH applies a set of changes. DELETE asks to remove the resource mapping at that URL.

**Reasoning and example:** To change a delivery note, check the supported PATCH format. To replace the full order at a known URL, use PUT only if the service allows replacement.

POST can start approval or submit an order. DELETE may lead to archival or a logical deletion. The API defines what is retained.

**Avoid this mistake:** Omitting a field, sending null and sending an empty string can produce different updates. Check the patch format.

**Read and verify this answer:**

- [HTTP semantics: IETF RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) - Compare the semantics of GET, POST, PUT and DELETE for the target resource.
- [PATCH method: IETF RFC 5789](https://www.rfc-editor.org/rfc/rfc5789.html) - Explains PATCH, how it differs from PUT and when repeating a particular patch can have the same intended effect.

<details>
<summary>Visual: JSON and XML: values and mapping</summary>

![JSON and XML: values and mapping](../visuals/json-xml-values.svg)

These are two explicitly designed representations of the same sample values, not a universal automatic JSON/XML conversion.

**Explain it:** What could go wrong if an ABAP mapper converts the identifier to an integer?

**Limit:** XML namespace/schema rules and JSON API types must be defined by the actual interface contract.

</details>

## HTTP-04 What do safe and idempotent mean, and how do they affect retries?

**Level:** Advanced

**Short answer:** A safe method requests no state change. An idempotent request has the same intended effect when repeated. GET is both. PUT and DELETE are idempotent. Retry POST or PATCH only if you know the repeat is safe.

**Reasoning and example:** CreateOrder times out after the server saves an order. Check the result using its business reference or reuse an idempotency key under the API’s documented rules.

DELETE can return success first and 404 later while leaving the target absent in both cases. Limit retries to transient errors, increase the delay with jitter, and respect Retry-After when present.

**Avoid this mistake:** A timeout stops the client waiting. The receiver may still finish its work.

**Read and verify this answer:**

- [HTTP semantics: IETF RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) - Distinguish a safe method from an idempotent one before retrying a request.
- [PATCH method: IETF RFC 5789](https://www.rfc-editor.org/rfc/rfc5789.html) - Check how a conditional PATCH can prevent applying a change to an outdated version.
- [AWS Builders Library: timeouts, retries and jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) - Review retry limits, deadlines and jitter. An operation still needs a safe retry contract.

## HTTP-05 Which HTTP statuses should an ABAP API developer explain?

**Level:** Core

**Short answer:** 200 means success, 201 creation, 202 acceptance for processing and 204 success without content. For a 4xx response check the request, permissions or resource state. For 5xx investigate the service and its dependencies.

**Reasoning and example:** A payment API returns 202. Show it as pending and use the documented status endpoint or callback to confirm the final outcome.

400 indicates a bad request, 401 missing or invalid credentials, 403 refusal and 404 a missing or undisclosed resource. A state conflict may give 409. A failed If-Match check usually gives 412.

413 means content too large, 415 unsupported media type and 429 too many requests. A 503 may be temporary. Check Retry-After and whether replay is safe.

**Avoid this mistake:** A successful outer $batch status can contain failed operations. Inspect the inner results.

**Read and verify this answer:**

- [HTTP status reference: MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status) - Compare status codes that look similar, especially 401 and 403 or 409 and 412.
- [IETF RFC 9110: 413 Content Too Large](https://www.rfc-editor.org/rfc/rfc9110.html#name-413-content-too-large) - Interpret 413 using the service payload contract and any Retry-After information.

<details>
<summary>Visual: HTTP request and response anatomy</summary>

![HTTP request and response anatomy](../visuals/http-message-anatomy.svg)

Read the method, target, status and headers before interpreting the body. The sample domain is deliberately non-production.

**Explain it:** Which header describes the returned body, and which requests a response format?

**Limit:** A teaching example, not a runnable endpoint. HTTP/2 and HTTP/3 use different wire framing.

</details>

## HTTP-06 How do Accept and Content-Type differ?

**Level:** Core

**Short answer:** Content-Type describes the actual content of a request or response. Accept tells the server which response media types the client prefers. Check the returned Content-Type before parsing.

**Reasoning and example:** A client sends XML and requests JSON back. It sets Content-Type to application/xml and Accept to application/json.

A server may respond with 415 for an unsupported request format or 406 if it cannot provide an acceptable response. An intermediary might return an HTML error page, so check the status before parsing JSON.

**Avoid this mistake:** Changing a header does not convert an XML body into JSON. The serialized bytes must match the declared format.

**Read and verify this answer:**

- [HTTP semantics: IETF RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) - Look up the roles of Accept in negotiation and Content-Type in describing a representation.

<details>
<summary>Visual: HTTP request and response anatomy</summary>

![HTTP request and response anatomy](../visuals/http-message-anatomy.svg)

Read the method, target, status and headers before interpreting the body. The sample domain is deliberately non-production.

**Explain it:** Which header describes the returned body, and which requests a response format?

**Limit:** A teaching example, not a runnable endpoint. HTTP/2 and HTTP/3 use different wire framing.

</details>

## HTTP-07 What must you preserve when mapping JSON to ABAP?

**Level:** Core

**Short answer:** Preserve exact field names, types, decimal precision and array order. Track whether an update property was present. A missing property, null and an empty string can mean different things even when all map to an initial ABAP value.

**Reasoning and example:** Keep customer ID "0004711" as text so the zeros survive. For a price, preserve the agreed decimal scale and currency. For a patch, record supplied properties before applying values.

Define date and time formats explicitly. JSON has no date primitive. Avoid relying on object member order, duplicate names or nonstandard numeric values such as NaN.

**Avoid this mistake:** Blindly copying an initial structure into a saved record can clear fields the caller never supplied.

**Read and verify this answer:**

- [JSON format: IETF RFC 8259](https://www.rfc-editor.org/rfc/rfc8259) - Check how JSON distinguishes numbers, strings, null and object members.
- [SAP JSON transformations](https://help.sap.com/docs/abap-cloud/abap-keyword/json-transformations-abencall_trafo_json_abexa) - Check the transformation mapping for ABAP field names, initial values and numbers.

<details>
<summary>Visual: JSON and XML: values and mapping</summary>

![JSON and XML: values and mapping](../visuals/json-xml-values.svg)

These are two explicitly designed representations of the same sample values, not a universal automatic JSON/XML conversion.

**Explain it:** What could go wrong if an ABAP mapper converts the identifier to an integer?

**Limit:** XML namespace/schema rules and JSON API types must be defined by the actual interface contract.

</details>

<details>
<summary>Visual: EML update intent: absent versus clear</summary>

![EML update intent: absent versus clear](../visuals/senior-control-presence.svg)

The first two requests pass the same blank value. With Comment off, another writable non-key field must be marked or the caller must skip the update. With Comment on, blank requests a clear.

**Explain it:** How would you preserve Amount while clearing Comment, and how could an adapter lose that distinction?

**Limit:** This is a worked mapping example. Actual generated EML types, UPDATE FIELDS syntax, protocol nullability, and business validation remain authoritative.

</details>

## HTTP-08 What XML concepts matter in an integration interview?

**Level:** Core

**Short answer:** XML uses nested elements and attributes. A well-formed document follows XML syntax. A schema constrains structure and types. Resolve each qualified name using its namespace URI and local name.

**Reasoning and example:** One supplier sends a:Order and another sends b:Order. If both prefixes resolve to the same namespace URI, the expanded element name is the same.

Distinguish a missing element, an empty element and an allowed xsi:nil value. Use a configured XML parser with appropriate limits and encoding. Validate business rules separately.

**Avoid this mistake:** Splitting text by a literal prefix breaks when the prefix changes. Valid syntax alone says nothing about whether a customer exists.

**Read and verify this answer:**

- [XML specification: W3C](https://www.w3.org/TR/xml/) - Review the rules for well-formed documents, attributes and escaping reserved characters.
- [SAP sXML parsing](https://help.sap.com/docs/abap-cloud/abap-keyword/sxml-parsing) - Follow how the reader traverses opening tags, text values and closing tags.
- [W3C Namespaces in XML](https://www.w3.org/TR/xml-names/) - Sections 2.1 and 6.2 explain namespace URIs, full element names and how default namespaces apply differently to elements and attributes.

<details>
<summary>Visual: JSON and XML: values and mapping</summary>

![JSON and XML: values and mapping](../visuals/json-xml-values.svg)

These are two explicitly designed representations of the same sample values, not a universal automatic JSON/XML conversion.

**Explain it:** What could go wrong if an ABAP mapper converts the identifier to an integer?

**Limit:** XML namespace/schema rules and JSON API types must be defined by the actual interface contract.

</details>

## HTTP-09 How do you choose ABAP JSON and XML processing tools?

**Level:** Advanced

**Short answer:** Start with the partner’s format and the target ABAP release. Use a supported serializer for direct mappings, CALL TRANSFORMATION for suitable transformations, or an sXML reader for sequential processing. Verify the API’s release status.

**Reasoning and example:** A partner expects customerId in JSON. Compare a real sample with the serializer output. If it produces a different name or a wrapper, configure the mapping or use an explicit transformation.

The identity transformation uses canonical ABAP formats such as asXML or asJSON. Test missing values, numeric limits, unusual characters, malformed input and large documents.

**Avoid this mistake:** Use a serializer to escape values. A familiar classic helper may be unavailable in ABAP Cloud.

**Read and verify this answer:**

- [SAP JSON transformations](https://help.sap.com/docs/abap-cloud/abap-keyword/json-transformations-abencall_trafo_json_abexa) - Compare the JSON transformation with the ABAP structure. Verify release status in ADT.
- [SAP sXML parsing](https://help.sap.com/docs/abap-cloud/abap-keyword/sxml-parsing) - Check when incremental parsing is useful and whether the reader API is released in ADT.

<details>
<summary>Visual: JSON and XML: values and mapping</summary>

![JSON and XML: values and mapping](../visuals/json-xml-values.svg)

These are two explicitly designed representations of the same sample values, not a universal automatic JSON/XML conversion.

**Explain it:** What could go wrong if an ABAP mapper converts the identifier to an integer?

**Limit:** XML namespace/schema rules and JSON API types must be defined by the actual interface contract.

</details>

<details>
<summary>Visual: EML update intent: absent versus clear</summary>

![EML update intent: absent versus clear](../visuals/senior-control-presence.svg)

The first two requests pass the same blank value. With Comment off, another writable non-key field must be marked or the caller must skip the update. With Comment on, blank requests a clear.

**Explain it:** How would you preserve Amount while clearing Comment, and how could an adapter lose that distinction?

**Limit:** This is a worked mapping example. Actual generated EML types, UPDATE FIELDS syntax, protocol nullability, and business validation remain authoritative.

</details>

## HTTP-10 How would you implement and troubleshoot an outbound HTTP call in ABAP?

**Level:** Advanced

**Short answer:** Use a configured destination and a supported HTTP client. Set a timeout, send the documented request and distinguish a connection failure from an HTTP error. Check the status, validate the response and close the client.

**Reasoning and example:** With no response, check destination configuration, name resolution and TLS trust. With a 400 response, compare the path, headers and body with the supplier’s contract.

Use approved targets, restrict redirects and keep credentials in configuration. Record the status, duration and a correlation ID. Handle cleanup on exception paths and retry only under a defined policy.

**Avoid this mistake:** Do not log credentials or sensitive payloads. A local rollback cannot reliably undo an accepted remote change.

**Read and verify this answer:**

- [SAP ABAP integration and connectivity](https://help.sap.com/doc/92f2c1b209a243639a63769070b0dd58/s4hana_cloud/en-US/6e28a25c7dcd4aa395328b1784736547.pdf) - Identify the supported destination and client API for the outbound connection.
- [OWASP: server-side request forgery prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html) - Apply destination allowlisting and redirect controls to configurable outbound connections.

<details>
<summary>Visual: HTTP request and response anatomy</summary>

![HTTP request and response anatomy](../visuals/http-message-anatomy.svg)

Read the method, target, status and headers before interpreting the body. The sample domain is deliberately non-production.

**Explain it:** Which header describes the returned body, and which requests a response format?

**Limit:** A teaching example, not a runnable endpoint. HTTP/2 and HTTP/3 use different wire framing.

</details>

## HTTP-11 How do authentication, authorization, CORS and CSRF differ?

**Level:** Core

**Short answer:** Authentication verifies identity. Authorization checks permissions. CORS controls cross-origin access by browser scripts. CSRF protection helps block unwanted changes made using a browser’s existing credentials.

**Reasoning and example:** An API call works from ABAP but fails in a browser hosted on another origin. Inspect the browser’s CORS message and any OPTIONS preflight. If only writes fail, also check CSRF handling and permissions.

An origin is defined by the scheme, host and port. A backend HTTP client does not enforce browser CORS rules. The server must check access independently for every operation.

**Avoid this mistake:** Some cross-origin requests can reach the server even when the browser blocks script access to the response. Keep server-side checks.

**Read and verify this answer:**

- [SAP Gateway CSRF protection](https://help.sap.com/docs/r/68bf513362174d54b58cddec28794093/7.5.23/en-US/b35c22518bc72214e10000000a44176d.html) - Compare CSRF token handling in Gateway with browser CORS rules.
- [CORS: MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS) - Review when the browser sends a preflight request and which response headers allow access.

## HTTP-12 How would you test an HTTP integration contract?

**Level:** Advanced

**Short answer:** Verify the method, URL, headers, payload and final business effect. Cover invalid data, expired credentials, timeouts, duplicates and conflicting updates. Use test doubles for controlled failures and a partner test environment for real interoperability.

**Reasoning and example:** Simulate losing the response after creating an order. Recovery should find the existing order or safely repeat the same operation. Verify that only one order exists.

Include missing fields, null values, decimal precision and unexpected response types. Confirm destination, identity and permissions in the integration environment. Retain sanitized evidence and a correlation ID.

**Avoid this mistake:** Reading your own serialized message back only tests the local mapping. Check the receiver’s interpretation too.

**Read and verify this answer:**

- [HTTP semantics: IETF RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html) - Use method, status, headers and content as separate assertions in a contract test.

<details>
<summary>Visual: JSON and XML: values and mapping</summary>

![JSON and XML: values and mapping](../visuals/json-xml-values.svg)

These are two explicitly designed representations of the same sample values, not a universal automatic JSON/XML conversion.

**Explain it:** What could go wrong if an ABAP mapper converts the identifier to an integer?

**Limit:** XML namespace/schema rules and JSON API types must be defined by the actual interface contract.

</details>

## HTTP-13 How do you send a GET request with released ABAP HTTP APIs?

**Level:** Advanced

**Short answer:** Resolve a configured IF_HTTP_DESTINATION. Use CL_WEB_HTTP_CLIENT_MANAGER to create the client, set the path and headers, then execute GET. Check the status and response type before parsing. Close the client on every path.

**Reasoning and example:** Read order 4711 through a configured outbound service. Create the client with CREATE_BY_HTTP_DESTINATION, set the request path and Accept, and pass IF_WEB_HTTP_CLIENT=>GET to EXECUTE.

In a communication scenario, the communication arrangement supplies the configured target and authentication. Handle destination and client exceptions separately from HTTP responses such as 404. Preserve the original error if cleanup also fails.

For a new outbound integration, check whether your release supports communication targets and application destinations.

**Avoid this mistake:** A configured destination can still reach a service that refuses access. Verify the identity used by the remote system.

**Read and verify this answer:**

- [SAP: Outbound HTTP and released client APIs](https://help.sap.com/doc/92f2c1b209a243639a63769070b0dd58/s4hana_cloud/en-US/6e28a25c7dcd4aa395328b1784736547.pdf#page=161) - Follow the communication arrangement, destination, client creation and cleanup for a GET request.
- [IETF: HTTP conditional requests and If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1) - Check how a received ETag can become a precondition for a later request.
- [SAP communication targets](https://help.sap.com/docs/abap-cloud/abap-integration-connectivity/communication-target) - Check how an application destination connects the target to a communication arrangement.

## HTTP-14 How do you change remote data safely with PATCH or POST from ABAP?

**Level:** Advanced

**Short answer:** Follow the endpoint’s PATCH or POST contract. Supply authentication and any required CSRF token. Send the original ETag in If-Match for a versioned update. Check the outcome, close the client and reconcile timeouts before retrying.

**Reasoning and example:** To change the note on order 4711, reuse its ETag from GET. In the example the service accepts JSON Merge Patch and supplies a CSRF token via HEAD. Keep the matching session cookies.

If the service returns 412, reload and resolve the conflict. For a creation through POST, use a documented idempotency key or reconcile by business reference. Check the actual media type and treatment of null for the endpoint.

**Avoid this mistake:** CSRF tokens protect the session, ETags protect the version and idempotency keys help recognize retries. OData PATCH and JSON Merge Patch can differ.

**Read and verify this answer:**

- [SAP: Outbound HTTP and released client APIs](https://help.sap.com/doc/92f2c1b209a243639a63769070b0dd58/s4hana_cloud/en-US/6e28a25c7dcd4aa395328b1784736547.pdf#page=161) - Confirm the released client supports the write method and body required by the service.
- [IETF: HTTP conditional requests and If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1) - Check the If-Match precondition and how to handle a version conflict before retrying.
- [IETF: JSON Merge Patch](https://www.rfc-editor.org/rfc/rfc7396.html#section-2) - The modifying code example deliberately uses this specific patch format; do not assume the same null rules for all APIs.

## Official references

- [HTTP semantics: IETF RFC 9110](https://www.rfc-editor.org/rfc/rfc9110.html)
- [PATCH method: IETF RFC 5789](https://www.rfc-editor.org/rfc/rfc5789.html)
- [HTTP status reference: MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status)
- [JSON format: IETF RFC 8259](https://www.rfc-editor.org/rfc/rfc8259)
- [XML specification: W3C](https://www.w3.org/TR/xml/)
- [REST constraints: Fielding dissertation](https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm)
- [CORS: MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)
- [SAP JSON transformations](https://help.sap.com/docs/abap-cloud/abap-keyword/json-transformations-abencall_trafo_json_abexa)
- [SAP sXML parsing](https://help.sap.com/docs/abap-cloud/abap-keyword/sxml-parsing)
- [SAP ABAP integration and connectivity](https://help.sap.com/doc/92f2c1b209a243639a63769070b0dd58/s4hana_cloud/en-US/6e28a25c7dcd4aa395328b1784736547.pdf)
- [SAP Gateway CSRF protection](https://help.sap.com/docs/r/68bf513362174d54b58cddec28794093/7.5.23/en-US/b35c22518bc72214e10000000a44176d.html)
- [W3C SOAP 1.2 messaging framework](https://www.w3.org/TR/soap12-part1/)
- [SAP communication targets](https://help.sap.com/docs/abap-cloud/abap-integration-connectivity/communication-target)
