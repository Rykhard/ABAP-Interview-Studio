# Core development mechanisms

Use these examples to review access checks, shared state, SQL ordering, test setup and diagnostics. The Shared Objects examples apply to classic Standard ABAP. Verify the release and API contract before using an excerpt.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## DEVCORE-01 How do roles, authorization objects and AUTHORITY-CHECK work together?

**Level:** Core

**Short answer:** Roles grant authorizations. An authorization object groups fields such as activity and company code. AUTHORITY-CHECK tests the requested values against the user's authorizations. I check sy-subrc immediately and stop the protected operation on every nonzero result.

**Reasoning and example:** A user may display orders in company code 1000 but cannot change them. For an update I check ACTVT 02 with BUKRS 1000 on the appropriate object. A display check using ACTVT 03 would succeed while answering the wrong question.

I take the company code from trusted data and test both allowed and denied users. In classic Standard ABAP, sy-subrc can also be zero if the check indicator disables a check or if the statement runs in update processing. I enforce the check before handing work to the update task.

Classic PFCG roles use generated authorization profiles. SAP BTP ABAP environment uses IAM apps, business catalogs, business roles and restrictions. I verify the actual authorization values behind each role.

In RAP I check service access, CDS DCL for reads and global or instance authorization for operations separately. Access to a Fiori tile or permission to read an order does not grant Submit. See ADV-02 and TEST-06.

**Avoid this mistake:** The statement reports a result. The application must enforce it before reading protected data or making changes.

**Read and verify this answer:**

- [SAP: AUTHORITY-CHECK OBJECT](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/authority-check-object?locale=en-US&state=PRODUCTION&version=classic_2025) - Check exceptions to normal authorization processing, including update tasks and check indicators.
- [SAP Learning: AUTHORITY-CHECK](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/using-the-authority-check-statement_a60b8989-12c1-4764-89b2-e168feae035d) - Explains the object fields, immediate sy-subrc evaluation and the application responsibility to deny access. The custom object in the example is an explicit prerequisite.
- [SAP Learning: roles and authorization profiles](https://learning.sap.com/courses/technical-implementation-and-operation-i-of-sap-s-4hana-and-sap-business-suite/maintaining-user-authorizations-with-roles-and-profiles) - Classic AS ABAP role administration; not a universal cloud procedure.
- [SAP BTP ABAP environment: authorization basics](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/authorization-basics) - Business-user IAM apps, catalogs, roles and restrictions; read and operation checks remain distinct.

## DEVCORE-02 When are ABAP Shared Objects useful, and how do you access them safely?

**Level:** Advanced

**Short answer:** In classic Standard ABAP, Shared Objects can cache frequently read data across sessions on one application server. I define an area in SHMA, attach in the required mode and release the handle correctly. I plan how to invalidate and rebuild the cache.

**Reasoning and example:** Many sessions on server A read the same tax settings. I use ATTACH_FOR_READ for an available version and DETACH when finished. Server B has separate memory, so a change of rates needs a refresh policy on each relevant server.

ATTACH_FOR_WRITE creates a new version. ATTACH_FOR_UPDATE copies the active version when versioning is enabled and modifies it in place otherwise. I handle missing versions and lock conflicts.

DETACH_COMMIT ends the change and DETACH_ROLLBACK discards it. After rollback of a change, the previous version remains available with versioning. Without versioning, there may be no active version left. Transactional areas have additional database commit rules.

**Avoid this mistake:** A restart can clear the cache. Persist pending work elsewhere. DETACH_COMMIT does not replace a database commit.

**Read and verify this answer:**

- [SAP: CL_SHM_AREA](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/shared-objects-cl-shm-area?locale=en-US&state=PRODUCTION&version=classic_2025) - Compare lock acquisition, DETACH_COMMIT and DETACH_ROLLBACK with and without area versioning.
- [SAP: Access to shared object area instances](https://help.sap.com/saphelp_ewm900/helpdata/en/4a/024f8fa216088ee10000000a421937/content.htm) - Describes read, write and update attachment and detachment. Versioning and transactional-area settings affect the lifecycle.
- [SAP: Shared Objects example](https://help.sap.com/docs/SAP_NETWEAVER_731_BW_ABAP/82df8bac7dc8428bbc4c733e0de4ba60/4a0128aea23736eae10000000a421937.html) - Shows SHMA, the area root and a minimal create/read lifecycle in classic ABAP. Verify the target release and server scope.
- [SAP: Shared Objects introduction](https://help.sap.com/saphelp_gbt10/helpdata/en/4a/0150f7a23736eae10000000a421937/content.htm?no_cache=true) - Defines shared memory on one application server and shared-memory-enabled classes.

## DEVCORE-03 How do you page through changed records without skipping equal timestamps?

**Level:** Advanced

**Short answer:** I order by changed_at and a unique ID, then resume after the last complete pair. The continuation condition and ORDER BY must use the same order. I fix an upper boundary for the run and separately handle late commits and deletions.

**Reasoning and example:** Orders 7 and 9 changed at 09:00. Order 10 changed at 09:01. After (09:00, 7), the next page must include (09:00, 9) and then (09:01, 10). I select later timestamps or the same timestamp with a larger ID.

I advance the checkpoint only after saving the page and its continuation together in durable storage, or after the receiver confirms delivery if there is no staging area. I track delivery of staged records separately.

A row can become visible after its timestamp has already been passed. A fixed upper time cannot freeze the database or capture deletions. I prefer a supported change log or delta mechanism. Otherwise I define overlap, deduplication, deletion handling and reconciliation. The code example uses fixed in-memory data.

**Avoid this mistake:** The pair resolves ties. It cannot guarantee a consistent snapshot or exactly-once delivery on its own.

**Read and verify this answer:**

- [SAP: ABAP SQL selection and ordering](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md) - Documents ordered selection and row limits. The continuation example and late-commit analysis are a design exercise, not a documented universal SAP delta API.

## DEVCORE-04 When do setup, class_setup and teardown run in ABAP Unit?

**Level:** Core

**Short answer:** ABAP Unit runs class_setup once before the class's tests and class_teardown once after them. Each test method gets its own setup before execution and teardown afterwards. I reset mutable data in setup so tests can run in any order.

**Reasoning and example:** Two tests use a table containing 40 and 60. One expects a total of 100. The other clears the table and expects 0. Because setup rebuilds the table for each test, running the empty case first cannot break the total test.

I create an expensive shared test environment in class_setup when appropriate and destroy it in class_teardown. Per-test resources belong in teardown. Real database writes and remote calls need explicit isolation even for a test marked RISK LEVEL HARMLESS.

**Avoid this mistake:** Set up each test independently. RISK LEVEL HARMLESS cannot prevent state leaking between tests or isolate a live dependency.

**Read and verify this answer:**

- [SAP: ABAP Unit execution sequence](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/abap-unit-test-execution-sequence?locale=en-US) - Compare the lifetime of a class fixture with setup and teardown for each test.
- [SAP: ABAP Unit fixtures and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/14_ABAP_Unit_Tests.md) - Describes the lifecycle methods and test isolation. The small total calculator is an original teaching fixture.
- [SAP: Test attributes](https://help.sap.com/saphelp_gbt10/helpdata/EN/49/25667929ac16b7e10000000a42189d/content.htm?no_cache=true) - Risk declarations control which tests may run; they are not an automatic isolation mechanism.

## DEVCORE-05 How do logs, metrics and traces help explain a failing request?

**Level:** Core

**Short answer:** Metrics show how often requests fail or slow down. A trace follows one request across components and shows where time was spent. Logs describe individual events and errors. A shared request ID helps connect a trace with the relevant log entries.

**Reasoning and example:** Request Q7 reads the database quickly, then an HTTP call times out and retries once. The retry counter increases by one. The trace shows most time in the HTTP spans, and the log gives the timeout details for Q7.

I keep metric labels bounded, for example by operation and outcome. Individual IDs belong in controlled logs or traces with sensitive data removed. I distinguish the time an error occurred from the time monitoring received it so a delayed record does not look like a new incident.

**Avoid this mistake:** A request ID used as a metric label can create one time series per request. Recording full payloads can expose sensitive data.

**Read and verify this answer:**

- [OpenTelemetry: Signals](https://opentelemetry.io/docs/concepts/signals/) - Defines the roles of logs, metrics and traces. The ABAP request scenario is an original example, independent of a particular monitoring product.
- [OpenTelemetry: Metrics](https://opentelemetry.io/docs/concepts/signals/metrics/) - Explains aggregated measurements and attributes; choose bounded dimensions for application metrics.
- [OpenTelemetry: Traces](https://opentelemetry.io/docs/concepts/signals/traces/) - Explains spans and the request path; actual tracing support depends on the system instrumentation.
- [OpenTelemetry: Log timestamps](https://opentelemetry.io/docs/specs/otel/logs/data-model/) - Distinguishes the event Timestamp from ObservedTimestamp.

## Official references

- [SAP Learning: AUTHORITY-CHECK](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/using-the-authority-check-statement_a60b8989-12c1-4764-89b2-e168feae035d)
- [SAP: Access to shared object area instances](https://help.sap.com/saphelp_ewm900/helpdata/en/4a/024f8fa216088ee10000000a421937/content.htm)
- [SAP: Shared Objects example](https://help.sap.com/docs/SAP_NETWEAVER_731_BW_ABAP/82df8bac7dc8428bbc4c733e0de4ba60/4a0128aea23736eae10000000a421937.html)
- [SAP: ABAP SQL selection and ordering](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md)
- [SAP: ABAP Unit fixtures and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/14_ABAP_Unit_Tests.md)
- [SAP: Test attributes](https://help.sap.com/saphelp_gbt10/helpdata/EN/49/25667929ac16b7e10000000a42189d/content.htm?no_cache=true)
- [OpenTelemetry: Signals](https://opentelemetry.io/docs/concepts/signals/)
- [OpenTelemetry: Metrics](https://opentelemetry.io/docs/concepts/signals/metrics/)
- [OpenTelemetry: Traces](https://opentelemetry.io/docs/concepts/signals/traces/)
- [SAP: Shared Objects introduction](https://help.sap.com/saphelp_gbt10/helpdata/en/4a/0150f7a23736eae10000000a421937/content.htm?no_cache=true)
- [OpenTelemetry: Log timestamps](https://opentelemetry.io/docs/specs/otel/logs/data-model/)
- [SAP Learning: roles and authorization profiles](https://learning.sap.com/courses/technical-implementation-and-operation-i-of-sap-s-4hana-and-sap-business-suite/maintaining-user-authorizations-with-roles-and-profiles)
- [SAP BTP ABAP environment: authorization basics](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/authorization-basics)
