# Function modules, RFC, BAPI, parallel processing and jobs

Identify who owns the transaction, where work runs and how to restart it safely. Check the target ABAP release before using classic statements or job APIs.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## RFC-01 How does a function module differ from an ABAP method?

**Level:** Core

**Short answer:** A function module belongs to a function group and can share its global data. A method belongs to a class or is declared by an interface. Methods support encapsulation, polymorphism and explicit dependencies.

**Reasoning and example:** An integration calls a function module to calculate a fee. Keep its interface stable, delegate the calculation to a class and unit-test the class with known input values.

A function module may need special attributes for RFC or the update task. A method can be static or tied to an object. Choose the entry point required by the caller.

**Avoid this mistake:** Moving logic to a method does not automatically make it stateless, remotely callable or released for ABAP Cloud.

**Read and verify this answer:**

- [SAP RFC variants and their quality-of-service scope](https://help.sap.com/saphelp_em900/helpdata/en/48/99b53cee2b73e7e10000000a42189b/content.htm) - Distinguish a local call from an RFC call to a remote-enabled function module.

<details>
<summary>Visual: RFC modes and guarantee boundaries</summary>

![RFC modes and guarantee boundaries](../visuals/rfc-mode-comparison.svg)

Compare the caller behavior and delivery unit, then name the monitoring and retry owner.

**Explain it:** Why does an asynchronous call not automatically become a durable queued transaction?

**Limit:** Classic terminology; API release, runtime availability and transaction rules must be checked for the target.

</details>

## RFC-02 How do synchronous, asynchronous, transactional, queued, and background RFC differ?

**Level:** Core

**Short answer:** sRFC waits for a reply. aRFC starts work and can return results later. tRFC registers a durable unit for execution after commit. qRFC adds queue ordering. bgRFC supports transactional and queued units in the newer framework.

**Reasoning and example:** Use sRFC for an immediate lookup, aRFC for independent calculations and a queued unit when changes to one order must arrive in sequence.

In classic tRFC, COMMIT WORK releases registrations for processing. ROLLBACK WORK discards pending registrations in that SAP LUW. A transport guarantee for one unit still allows a caller to submit the same business request twice under different IDs.

**Avoid this mistake:** STARTING NEW TASK provides no durable retry queue. Ordering in one queue does not impose a global order across other queues.

**Read and verify this answer:**

- [SAP RFC variants and their quality-of-service scope](https://help.sap.com/saphelp_em900/helpdata/en/48/99b53cee2b73e7e10000000a42189b/content.htm) - Compare when the caller resumes, how delivery is tracked and which variants preserve order.
- [SAP: CALL FUNCTION IN BACKGROUND TASK](https://help.sap.com/saphelp_snc700_ehp01/helpdata/en/8f/53b67ad30be445b0ccc968d69bc6ff/content.htm) - Explains classic tRFC registration and what COMMIT WORK and ROLLBACK WORK do. Registering a call does not prove it ran remotely.
- [SAP: CALL FUNCTION IN BACKGROUND UNIT](https://help.sap.com/doc/abapdocu_752_index_htm/7.52/en-US/abapcall_function_background_unit.htm) - Explains classic bgRFC units and its role as the successor technology. Check target availability; these rules do not permit commits inside RAP handlers.

<details>
<summary>Visual: RFC modes and guarantee boundaries</summary>

![RFC modes and guarantee boundaries](../visuals/rfc-mode-comparison.svg)

Compare the caller behavior and delivery unit, then name the monitoring and retry owner.

**Explain it:** Why does an asynchronous call not automatically become a durable queued transaction?

**Limit:** Classic terminology; API release, runtime availability and transaction rules must be checked for the target.

</details>

## RFC-03 What is the difference between a BAPI and an RFC-enabled function module?

**Level:** Core

**Short answer:** RFC is the remote call mechanism. A BAPI defines a business operation, traditionally implemented by a remote-enabled function module for a business object or interface. The remote-enabled attribute alone does not make a module a BAPI.

**Reasoning and example:** An order BAPI defines input structures, business rules and return messages. RFC lets a client invoke that module. A custom RFC module that only reads a table has no such business contract by default.

Before using either, check transaction ownership, documented errors and whether the API is permitted in the target system.

**Avoid this mistake:** A BAPI name gives no guarantee of ABAP Cloud release status or Clean Core Level A.

**Read and verify this answer:**

- [SAP BAPI transaction model and documented exceptions](https://help.sap.com/SAPHELP_SCM700_EHP02/helpdata/EN/4d/5b102ba1483d8fe10000000a42189e/content.htm) - Find the transaction contract of the specific BAPI. RFC enablement alone says nothing about commit ownership.

<details>
<summary>Visual: RFC modes and guarantee boundaries</summary>

![RFC modes and guarantee boundaries](../visuals/rfc-mode-comparison.svg)

Compare the caller behavior and delivery unit, then name the monitoring and retry owner.

**Explain it:** Why does an asynchronous call not automatically become a durable queued transaction?

**Limit:** Classic terminology; API release, runtime availability and transaction rules must be checked for the target.

</details>

## RFC-04 When should BAPI_TRANSACTION_COMMIT or BAPI_TRANSACTION_ROLLBACK be called, and what does WAIT mean?

**Level:** Advanced

**Short answer:** The caller owning the BAPI transaction checks business results, then calls BAPI_TRANSACTION_COMMIT on success or BAPI_TRANSACTION_ROLLBACK on failure in the same context. WAIT requests synchronous completion of high-priority updates. Check documented BAPI exceptions.

**Reasoning and example:** Two compatible BAPIs form one unit of work. Check exceptions and RETURN messages for both before committing. For remote calls, keep the same transaction context until commit or rollback.

With WAIT set, the caller waits for V1 updates. Check RETURN from BAPI_TRANSACTION_COMMIT itself for an update failure. Later V2 updates, workflow or downstream processing can still be pending. A BAPI that commits internally requires a different design.

**Avoid this mistake:** A local COMMIT WORK cannot commit an unrelated remote session. In a RAP behavior handler, leave transaction control to RAP.

**Read and verify this answer:**

- [SAP BAPI transaction model and documented exceptions](https://help.sap.com/SAPHELP_SCM700_EHP02/helpdata/EN/4d/5b102ba1483d8fe10000000a42189e/content.htm) - Check the documented commit and rollback calls and any BAPI that handles its own commit.

<details>
<summary>Visual: RFC modes and guarantee boundaries</summary>

![RFC modes and guarantee boundaries](../visuals/rfc-mode-comparison.svg)

Compare the caller behavior and delivery unit, then name the monitoring and retry owner.

**Explain it:** Why does an asynchronous call not automatically become a durable queued transaction?

**Limit:** Classic terminology; API release, runtime availability and transaction rules must be checked for the target.

</details>

## RFC-05 Does a remote call participate in the caller's local SAP LUW?

**Level:** Advanced

**Short answer:** Remote execution has its own transaction context. A local rollback cannot undo a remote commit. For calls that must share one remote transaction, preserve the required session and identify the code responsible for completing it.

**Reasoning and example:** A remote order is saved, but writing its number locally fails. Locate the order by its business reference and repair the link or arrange a supported cancellation.

Distinguish a tRFC registration in the caller’s SAP LUW from later execution at the receiver. Also check the implicit database commit rules for the specific RFC statement and execution context.

**Avoid this mistake:** Using the same destination name alone does not prove that independent calls share an active transaction.

**Read and verify this answer:**

- [SAP RFC variants and their quality-of-service scope](https://help.sap.com/saphelp_em900/helpdata/en/48/99b53cee2b73e7e10000000a42189b/content.htm) - Identify the unit of work and delivery guarantees of the selected RFC variant.
- [SAP BAPI transaction model and documented exceptions](https://help.sap.com/SAPHELP_SCM700_EHP02/helpdata/EN/4d/5b102ba1483d8fe10000000a42189e/content.htm) - For a remote BAPI, establish which session owns the updates and how the transaction ends.

<details>
<summary>Visual: RFC modes and guarantee boundaries</summary>

![RFC modes and guarantee boundaries](../visuals/rfc-mode-comparison.svg)

Compare the caller behavior and delivery unit, then name the monitoring and retry owner.

**Explain it:** Why does an asynchronous call not automatically become a durable queued transaction?

**Limit:** Classic terminology; API release, runtime availability and transaction rules must be checked for the target.

</details>

## RFC-06 How would you collect results from CALL FUNCTION STARTING NEW TASK?

**Level:** Advanced

**Short answer:** Give each aRFC task an ID and register a callback with CALLING … ON END OF TASK. In that callback use RECEIVE RESULTS FROM FUNCTION. Track dispatch errors, replies, business failures and timeouts separately.

**Reasoning and example:** Split six invoices into three packages. Map each task ID to its package. When a callback arrives, receive the result, handle communication or system failures, and mark the package outcome.

Wait only for tasks that started. Use a bounded wait where appropriate. Reconcile late or missing replies before scheduling another run.

**Avoid this mistake:** Successful dispatch does not confirm the posting. The result arrives through the callback, separate from the initial call.

**Read and verify this answer:**

- [SAP asynchronous RFC callbacks](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/ABAPCALL_FUNCTION_STARTING.html) - For classic ABAP, check the task ID, destination group and callback restrictions.
- [SAP parallel processing, callbacks, and resource groups](https://help.sap.com/docs/ABAP_PLATFORM_NEW/7bfe8cdcfbb040dcb6702dada8c3e2f0/4d909309eba36e73e10000000a15822b.html) - Follow task startup, callback execution and result retrieval in the parallel processing example.

<details>
<summary>Visual: Parallel processing inside a job</summary>

![Parallel processing inside a job](../visuals/parallel-job-workers.svg)

A coordinator schedules bounded independent work and collects explicit outcomes; a scheduler does not create parallelism automatically.

**Explain it:** If worker B fails after A commits, what is safe to retry?

**Limit:** Conceptual fan-out/fan-in. Worker session and transaction boundaries require explicit design.

</details>

## RFC-07 How do you prevent parallel RFC processing from exhausting resources?

**Level:** Advanced

**Short answer:** Limit concurrent aRFC tasks, batch independent records and use an approved server group with DESTINATION IN GROUP. Handle RESOURCE_FAILURE by delaying dispatch or reducing concurrency. Measure throughput, database load and lock waits.

**Reasoning and example:** For 100,000 rows, compare several package sizes with a fixed limit on active tasks. Increase parallelism only while useful throughput improves and the system has spare capacity.

A background job can launch aRFC workers in dialog work processes. A resource check is a snapshot, so handle dispatch failures even after a successful check.

**Avoid this mistake:** One task per row can spend more time on scheduling and communication than on useful work.

**Read and verify this answer:**

- [SAP parallel processing, callbacks, and resource groups](https://help.sap.com/docs/ABAP_PLATFORM_NEW/7bfe8cdcfbb040dcb6702dada8c3e2f0/4d909309eba36e73e10000000a15822b.html) - Review the resource group, worker availability and handling of RESOURCE_FAILURE.

<details>
<summary>Visual: Parallel processing inside a job</summary>

![Parallel processing inside a job](../visuals/parallel-job-workers.svg)

A coordinator schedules bounded independent work and collects explicit outcomes; a scheduler does not create parallelism automatically.

**Explain it:** If worker B fails after A commits, what is safe to retry?

**Limit:** Conceptual fan-out/fan-in. Worker session and transaction boundaries require explicit design.

</details>

## RFC-08 Why are WAIT and implicit database commits important in parallel processing?

**Level:** Advanced

**Short answer:** Outside update processing, starting an aRFC commits the caller’s database transaction. A WAIT that suspends the program also commits it. Finish atomic writes and close cursors before dispatch or waiting.

**Reasoning and example:** A coordinator inserts rows and calls a function with STARTING NEW TASK. Outside update processing, the rows are already committed when the coordinator reaches WAIT. A later rollback cannot undo the insert.

Give workers self-contained input. WAIT FOR ASYNCHRONOUS TASKS coordinates replies. COMMIT WORK AND WAIT ends the SAP LUW and waits for high-priority updates. Check which statements the calling framework permits.

**Avoid this mistake:** A database commit is only one boundary. It gives no confirmation that remote processing or later updates finished.

**Read and verify this answer:**

- [SAP LUWs in ABAP](https://help.sap.com/docs/abap-cloud/abap-concepts/luws-in-abap) - Distinguish implicit database commits from the SAP LUW and RAP transaction rules.
- [ABAP WAIT FOR ASYNCHRONOUS TASKS](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/wait-for-asynchronous-tasks) - Check when waiting for a callback suspends the program and commits a database transaction.
- [ABAP CALL FUNCTION STARTING NEW TASK](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-function-starting-new-task) - Find the implicit database commit on dispatch and the exception during update processing.

<details>
<summary>Visual: RFC modes and guarantee boundaries</summary>

![RFC modes and guarantee boundaries](../visuals/rfc-mode-comparison.svg)

Compare the caller behavior and delivery unit, then name the monitoring and retry owner.

**Explain it:** Why does an asynchronous call not automatically become a durable queued transaction?

**Limit:** Classic terminology; API release, runtime availability and transaction rules must be checked for the target.

</details>

<details>
<summary>Visual: Parallel processing inside a job</summary>

![Parallel processing inside a job](../visuals/parallel-job-workers.svg)

A coordinator schedules bounded independent work and collects explicit outcomes; a scheduler does not create parallelism automatically.

**Explain it:** If worker B fails after A commits, what is safe to retry?

**Limit:** Conceptual fan-out/fan-in. Worker session and transaction boundaries require explicit design.

</details>

## RFC-09 How would you design parallel workers that can be restarted safely?

**Level:** Advanced

**Short answer:** Partition work by business key, define the transaction for each package and record outcomes durably. On restart, identify completed, pending and uncertain work. Reconcile uncertain results before retrying.

**Reasoning and example:** Five packages finish and the sixth times out. Check whether its worker is still running and whether any documents already exist. Reprocess only missing work under the original keys.

Where possible, commit the local result and its checkpoint together. Protect claims against two workers taking the same package and define how to recover abandoned claims.

**Avoid this mistake:** Independently committed workers cannot be rolled back as one unit. Timeout alone is insufficient reason to issue a duplicate posting.

**Read and verify this answer:**

- [SAP parallel processing, callbacks, and resource groups](https://help.sap.com/docs/ABAP_PLATFORM_NEW/7bfe8cdcfbb040dcb6702dada8c3e2f0/4d909309eba36e73e10000000a15822b.html) - Check how a failed worker reports its status to the coordinating program.
- [SAP classic background scheduling and monitoring](https://help.sap.com/saphelp_em700_ehp01/helpdata/en/48/baab96ca960611e10000000a42189b/content.htm) - Use the job log to identify which run stopped before resuming unfinished packages.
- [SAP: lock ownership](https://help.sap.com/docs/ABAP_PLATFORM/d0739d980ecf42ae9f3b4c19e21a4b6e/47d8bbf7d68c3c86e10000000a42189c.html) - Check which owner holds the lock. The custom queue example also needs its own duplicate protection.

<details>
<summary>Visual: Parallel processing inside a job</summary>

![Parallel processing inside a job](../visuals/parallel-job-workers.svg)

A coordinator schedules bounded independent work and collects explicit outcomes; a scheduler does not create parallelism automatically.

**Explain it:** If worker B fails after A commits, what is safe to retry?

**Limit:** Conceptual fan-out/fan-in. Worker session and transaction boundaries require explicit design.

</details>

## RFC-10 How do you schedule and troubleshoot a classic background job?

**Level:** Core

**Short answer:** In classic ABAP, define steps, variants, execution user and start conditions in SM36. Check status, job log, steps and spool in SM37. Before restarting, reconcile the records the job already saved.

**Reasoning and example:** A nightly posting job stops halfway through. Compare the job log with the posted documents. Locate the failed step, check its application log and any short dump, then restart only missing work.

If the job never started, inspect its release, start condition, scheduling user and available background capacity. For a finished job, reconcile rejected records separately.

**Avoid this mistake:** Finished in SM37 does not guarantee every record posted. Cancellation leaves previous commits intact.

**Read and verify this answer:**

- [SAP classic background scheduling and monitoring](https://help.sap.com/saphelp_em700_ehp01/helpdata/en/48/baab96ca960611e10000000a42189b/content.htm) - Trace the job definition, start condition, actual run and diagnostic log.

<details>
<summary>Visual: Parallel processing inside a job</summary>

![Parallel processing inside a job](../visuals/parallel-job-workers.svg)

A coordinator schedules bounded independent work and collects explicit outcomes; a scheduler does not create parallelism automatically.

**Explain it:** If worker B fails after A commits, what is safe to retry?

**Limit:** Conceptual fan-out/fan-in. Worker session and transaction boundaries require explicit design.

</details>

## RFC-11 How do application jobs differ from classic report scheduling in ABAP Cloud?

**Level:** Core

**Short answer:** Application Jobs use a supported executable implementation, a catalog entry describing it and a template with parameter defaults. Users schedule and monitor runs through the product’s apps or APIs. Classic report scheduling uses jobs, steps and variants.

**Reasoning and example:** For nightly cleanup, implement the supported job class and create a catalog entry. Put the usual retention period in a template. Schedule a recurring run and check its application log.

Verify the execution interface, parameter definitions, access roles and scheduling APIs on the target release. Application Jobs are also available in supported on-premise products.

**Avoid this mistake:** Check release status before reusing a classic JOB_OPEN or SUBMIT pattern in ABAP Cloud.

**Read and verify this answer:**

- [SAP Application Job templates](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/editing-application-job-templates) - Check the job template and catalog entry supported in ADT.
- [SAP application job implementation, catalog entries, and templates](https://help.sap.com/docs/btp/sap-business-technology-platform/creating-job-catalog-entry-and-job-template-in-adt) - Compare the executable class, the job catalog entry and the template used for scheduling.

<details>
<summary>Visual: Parallel processing inside a job</summary>

![Parallel processing inside a job](../visuals/parallel-job-workers.svg)

A coordinator schedules bounded independent work and collects explicit outcomes; a scheduler does not create parallelism automatically.

**Explain it:** If worker B fails after A commits, what is safe to retry?

**Limit:** Conceptual fan-out/fan-in. Worker session and transaction boundaries require explicit design.

</details>

## RFC-12 Which operational and security checks make RFC or job processing production-ready?

**Level:** Advanced

**Short answer:** Verify the runtime identity, permissions and connection security. Provide useful logs, alerts and a supported restart procedure. Test outages, duplicate requests, locks and timeouts, then confirm the final business outcome.

**Reasoning and example:** A posting queue stops while the receiver is offline. An operator must identify affected orders, check what already posted and resume processing through the supported monitor.

Log a correlation key and sanitized error, restrict the recovery role and define escalation for old queue entries. Test the technical user’s access to both the RFC entry point and the requested business operation.

**Avoid this mistake:** Authorization to call a module alone should never authorize every business document it can reach.

**Read and verify this answer:**

- [SAP RFC variants and their quality-of-service scope](https://help.sap.com/saphelp_em900/helpdata/en/48/99b53cee2b73e7e10000000a42189b/content.htm) - Match the RFC variant to the required ordering, delivery and recovery behavior.
- [SAP classic background scheduling and monitoring](https://help.sap.com/saphelp_em700_ehp01/helpdata/en/48/baab96ca960611e10000000a42189b/content.htm) - Check the scheduled user, start condition and how support will investigate a failed run.

<details>
<summary>Visual: RFC modes and guarantee boundaries</summary>

![RFC modes and guarantee boundaries](../visuals/rfc-mode-comparison.svg)

Compare the caller behavior and delivery unit, then name the monitoring and retry owner.

**Explain it:** Why does an asynchronous call not automatically become a durable queued transaction?

**Limit:** Classic terminology; API release, runtime availability and transaction rules must be checked for the target.

</details>

<details>
<summary>Visual: Parallel processing inside a job</summary>

![Parallel processing inside a job](../visuals/parallel-job-workers.svg)

A coordinator schedules bounded independent work and collects explicit outcomes; a scheduler does not create parallelism automatically.

**Explain it:** If worker B fails after A commits, what is safe to retry?

**Limit:** Conceptual fan-out/fan-in. Worker session and transaction boundaries require explicit design.

</details>

## Official references

- [SAP RFC variants and their quality-of-service scope](https://help.sap.com/saphelp_em900/helpdata/en/48/99b53cee2b73e7e10000000a42189b/content.htm)
- [SAP BAPI transaction model and documented exceptions](https://help.sap.com/SAPHELP_SCM700_EHP02/helpdata/EN/4d/5b102ba1483d8fe10000000a42189e/content.htm)
- [SAP parallel processing, callbacks, and resource groups](https://help.sap.com/docs/ABAP_PLATFORM_NEW/7bfe8cdcfbb040dcb6702dada8c3e2f0/4d909309eba36e73e10000000a15822b.html)
- [SAP WAIT UNTIL and database commit implications](https://help.sap.com/saphelp_em900/helpdata/en/48/9b958a1786062de10000000a42189d/content.htm)
- [SAP classic background scheduling and monitoring](https://help.sap.com/saphelp_em700_ehp01/helpdata/en/48/baab96ca960611e10000000a42189b/content.htm)
- [SAP application job implementation, catalog entries, and templates](https://help.sap.com/docs/btp/sap-business-technology-platform/creating-job-catalog-entry-and-job-template-in-adt)
- [SAP asynchronous RFC callbacks](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/ABAPCALL_FUNCTION_STARTING.html)
- [SAP LUWs in ABAP](https://help.sap.com/docs/abap-cloud/abap-concepts/luws-in-abap)
- [SAP Application Job templates](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/editing-application-job-templates)
- [ABAP WAIT FOR ASYNCHRONOUS TASKS](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/wait-for-asynchronous-tasks)
- [ABAP CALL FUNCTION STARTING NEW TASK](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-function-starting-new-task)
