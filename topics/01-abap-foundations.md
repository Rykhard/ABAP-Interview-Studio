# ABAP foundations

Explain what changes in program memory, what reaches the database and what an application lock protects. The classic update-task examples apply to Standard ABAP where supported. Check the additional API and transaction rules for RAP and ABAP Cloud.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## ABAP-01 How do you choose between standard, sorted, and hashed internal tables?

**Level:** Core

**Short answer:** I choose by how I read the rows. STANDARD works well for sequential or positional access. SORTED keeps rows in key order for ranges or groups. HASHED gives fast access to one row by its complete unique key.

**Reasoning and example:** I import orders into a standard table so I can report errors in file order. For frequent lookups by order ID, I can add a hashed key. For all orders of one customer, I use a sorted key that starts with customer ID.

I measure reads and updates together. Extra keys need memory and take time to maintain as rows change.

**Avoid this mistake:** A hash lookup needs every key field. If the key is customer and order ID, customer alone can still require a scan.

**Read and verify this answer:**

- [SAP internal table reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

<details>
<summary>Visual: Internal table lookup</summary>

![Internal table lookup](../visuals/classic-internal-table-lookup.svg)

A free-key linear search, an ordered lookup, and a complete hashed-key lookup find the same record through different access paths.

**Explain it:** What changes if I need all rows in a key range, or preserve input order?

**Limit:** A standard table can use secondary keys; a hash lookup requires a suitable complete key. Hash storage and probe order are schematic, not SAP implementation guarantees.

</details>

## ABAP-02 What are primary, secondary, default, and empty internal table keys?

**Level:** Core

**Short answer:** Every internal table has a primary key. Secondary keys add other ways to access the rows. DEFAULT KEY derives its fields from the row type. EMPTY KEY gives a standard table a primary key with no fields.

**Reasoning and example:** An import must keep file order and support frequent searches by customer. I use a standard table with EMPTY KEY and explicitly select a sorted secondary key for customer lookups. Maintaining that extra key costs memory and time.

With a flat structure, DEFAULT KEY includes character-like and byte-like fields. A numeric customer number of type i would be left out. I spell out the fields when the business rule depends on them.

DELETE ADJACENT DUPLICATES removes neighboring matches. To keep the latest row per customer, sort a copy by customer, then by changed_at descending and a tie-breaker. Use COMPARING customer to state what makes two rows duplicates.

**Avoid this mistake:** EMPTY KEY keeps the standard table's row index. Internal table keys apply in ABAP memory and have no effect on database indexes.

**Read and verify this answer:**

- [SAP internal table reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

<details>
<summary>Visual: Internal table lookup</summary>

![Internal table lookup](../visuals/classic-internal-table-lookup.svg)

A free-key linear search, an ordered lookup, and a complete hashed-key lookup find the same record through different access paths.

**Explain it:** What changes if I need all rows in a key range, or preserve input order?

**Limit:** A standard table can use secondary keys; a hash lookup requires a suitable complete key. Hash storage and probe order are schematic, not SAP implementation guarantees.

</details>

## ABAP-03 When is BINARY SEARCH correct, and how do table expressions handle missing rows?

**Level:** Core

**Short answer:** For BINARY SEARCH on a standard table, sort ascending by the search fields in the same order. A table expression used to read a value raises CX_SY_ITAB_LINE_NOT_FOUND if the row is missing. For a simple existence check, use line_exists.

**Reasoning and example:** Orders are sorted by customer, then order ID. I can search by customer or by both fields in that order. Searching by order ID alone can miss an existing row. A sorted key can maintain the order for me.

VALUE with OPTIONAL gives an initial value for a missing optional description. If the order itself is required, I read it once and handle a missing row explicitly. line_exists returns a truth value and leaves sy-subrc and sy-tabix unchanged.

**Avoid this mistake:** A table expression can still scan every row if the lookup misses the useful key.

**Read and verify this answer:**

- [SAP internal table reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

<details>
<summary>Visual: Internal table lookup</summary>

![Internal table lookup](../visuals/classic-internal-table-lookup.svg)

A free-key linear search, an ordered lookup, and a complete hashed-key lookup find the same record through different access paths.

**Explain it:** What changes if I need all rows in a key range, or preserve input order?

**Limit:** A standard table can use secondary keys; a hash lookup requires a suitable complete key. Hash storage and probe order are schematic, not SAP implementation guarantees.

</details>

## ABAP-04 How do a work area, field symbol, and data reference differ?

**Level:** Core

**Short answer:** INTO copies a row into a work area. ASSIGNING lets a field symbol access that row directly. A data reference is a value I can store or pass on, then dereference to reach the original data.

**Reasoning and example:** In LOOP AT lt_orders ASSIGNING <ls_order>, changing a non-key status field updates the row immediately. With INTO ls_order, the same assignment changes the copy. I need a separate operation to write that value back.

If access can fail, I check the result of the assignment or read immediately. IS ASSIGNED tells me whether a field symbol has a target. IS BOUND tells me whether a reference points to a valid object.

**Avoid this mistake:** A field symbol or reference may point directly into the table. Check which key fields are protected for the table type and the current operation.

**Read and verify this answer:**

- [SAP internal table reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.
- [SAP ABAP Keyword Documentation](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/index.htm) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

## ABAP-05 What is the difference between a domain, data element, structure, and table type?

**Level:** Core

**Short answer:** A domain defines technical properties such as type and length. A data element gives a field its meaning and labels. A structure groups fields into a row. A table type specifies the row type, table category and keys of an internal table.

**Reasoning and example:** Buyer ID and supplier ID may use the same domain but different data elements to give each field the right label. A request structure groups the buyer ID, amount and currency. A table type describes a list of these requests.

A variable of that table type holds rows in memory. Saving them requires a separate database operation or a suitable business API.

**Avoid this mistake:** Check how data enters the application. Some input paths bypass the fixed values defined in the domain.

**Read and verify this answer:**

- [SAP ABAP Keyword Documentation](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/index.htm) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

<details>
<summary>Visual: DDIC technical and semantic layers</summary>

![DDIC technical and semantic layers](../visuals/classic-ddic-layers.svg)

A ten-character domain acts like a technical mold; data elements give two fields different business meanings, and table columns hold values.

**Explain it:** Which layer supplies field labels, and which object actually persists records?

**Limit:** The picture simplifies DDIC typing and does not imply that domain values or a value table enforce every database write.

</details>

## ABAP-06 How do a foreign key, check table, and value table differ in classic DDIC?

**Level:** Core

**Short answer:** A DDIC foreign key links fields to a check table that contains valid values. Classic screens can use that link to check input. A domain's value table is a suggested check table when you define the foreign key.

**Reasoning and example:** An order screen checks country codes against the country table. A program that imports orders can bypass that screen, so I test what happens if its input contains an unknown country. The import needs its own check if the write API does not enforce the rule.

**Avoid this mistake:** A DDIC foreign key alone cannot guarantee valid data for every database write. A secondary index serves a different purpose and speeds up certain searches.

**Read and verify this answer:**

- [DDIC check tables](https://help.sap.com/docs/ABAP_Cloud/abap-cloud-docs_abap-keyword-documentation_abap-for-cloud-development/ddic-check-table?locale=en-US&state=PRODUCTION&version=latest) - How a domain value table proposes a check table for a foreign key.

<details>
<summary>Visual: DDIC technical and semantic layers</summary>

![DDIC technical and semantic layers](../visuals/classic-ddic-layers.svg)

A ten-character domain acts like a technical mold; data elements give two fields different business meanings, and table columns hold values.

**Explain it:** Which layer supplies field labels, and which object actually persists records?

**Limit:** The picture simplifies DDIC typing and does not imply that domain values or a value table enforce every database write.

</details>

## ABAP-07 How do you explain an SAP LUW versus a database LUW?

**Level:** Advanced

**Short answer:** A database LUW is one database transaction ending in commit or rollback. An SAP LUW groups the changes that must succeed or fail together. In classic dialog processing it can span several database LUWs.

**Reasoning and example:** A user edits an order across several screens before choosing Save. Database transactions can end between screens. An SAP enqueue lock can protect the order throughout the edit while the application defers the business changes until save.

The transaction owner decides when to commit. A helper might finish successfully while a later step still fails. In RAP the framework controls the save sequence, so behavior methods must leave the commit to it.

**Avoid this mistake:** A later rollback cannot undo changes already committed in an earlier database LUW.

**Read and verify this answer:**

- [SAP LUW reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/17_SAP_LUW.md) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

<details>
<summary>Visual: SAP LUW and database LUW</summary>

![SAP LUW and database LUW](../visuals/classic-sap-database-luw.svg)

Several database transactions can serve a single classic SAP business transaction. The illustrated early database transactions only read; coordinated persistence happens at the end.

**Explain it:** Who owns the commit, and why does a database lock not protect a long user interaction?

**Limit:** The final save may use update processing in another context. Lock scope and transfer rules vary; the line is conceptual ownership, not a universal enqueue lifetime. Do not apply classic COMMIT WORK patterns inside RAP handlers.

</details>

## ABAP-08 Who should issue COMMIT WORK, and what does AND WAIT guarantee?

**Level:** Advanced

**Short answer:** The owner of the business transaction decides when to commit. In classic update processing, COMMIT WORK AND WAIT waits for high-priority (V1) updates. Check sy-subrc immediately. A value of 0 means success and 4 means failure.

**Reasoning and example:** A helper creates a document, then another step adds required accounting data. If the helper commits and the second step fails, the document may remain incomplete. Both steps should follow the same transaction rules.

Without AND WAIT, sy-subrc is 0 even if a later asynchronous update fails. With AND WAIT, I still check V2 updates, jobs and remote work separately. In RAP behavior code I avoid COMMIT WORK, BAPI_TRANSACTION_COMMIT and APIs that commit internally.

**Avoid this mistake:** COMMIT WORK AND WAIT is not a distributed transaction guarantee and does not authorize commits inside RAP handlers.

**Read and verify this answer:**

- [SAP LUW reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/17_SAP_LUW.md) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.
- [SAP: COMMIT WORK and update result](https://help.sap.com/doc/abapdocu_752_index_htm/7.52/en-US/abapcommit.htm?file=abapcommit.htm%2F1000) - Classic ABAP reference for AND WAIT and sy-subrc. It does not authorize COMMIT WORK inside RAP behavior implementations.

<details>
<summary>Visual: SAP LUW and database LUW</summary>

![SAP LUW and database LUW](../visuals/classic-sap-database-luw.svg)

Several database transactions can serve a single classic SAP business transaction. The illustrated early database transactions only read; coordinated persistence happens at the end.

**Explain it:** Who owns the commit, and why does a database lock not protect a long user interaction?

**Limit:** The final save may use update processing in another context. Lock scope and transfer rules vary; the line is conceptual ownership, not a universal enqueue lifetime. Do not apply classic COMMIT WORK patterns inside RAP handlers.

</details>

## ABAP-09 Why do SAP enqueue locks exist in addition to database locks?

**Level:** Advanced

**Short answer:** A database lock lasts at most for its database transaction. An SAP enqueue lock can protect an order across several dialog steps, even as database transactions end. All programs changing that order must follow the same locking rules.

**Reasoning and example:** Two users try to edit one order. The first gets an exclusive SAP lock. The second sees a conflict and can retry later. I also test cancellation and errors to make sure the lock is released or transferred correctly.

In classic systems I can inspect locks in SM12. In generated ENQUEUE and DEQUEUE modules, _SCOPE controls ownership by the dialog or update process. A commit does not release every lock.

If both a key field and its X_<field> flag are initial, the lock can cover several records. When multiple locks are needed, all callers should acquire them in the same order and release them on failure.

**Avoid this mistake:** A direct SQL update can still change the order if it bypasses the SAP locking protocol.

**Read and verify this answer:**

- [SAP LUW reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/17_SAP_LUW.md) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.
- [SAP: Function modules for lock requests](https://help.sap.com/saphelp_snc70/helpdata/EN/cf/21eebf446011d189700000e8322d00/content.htm?no_cache=true) - Documents _SCOPE, generic key fields and X_<field> flags. Consistent acquisition order is an application design recommendation.

<details>
<summary>Visual: SAP LUW and database LUW</summary>

![SAP LUW and database LUW](../visuals/classic-sap-database-luw.svg)

Several database transactions can serve a single classic SAP business transaction. The illustrated early database transactions only read; coordinated persistence happens at the end.

**Explain it:** Who owns the commit, and why does a database lock not protect a long user interaction?

**Limit:** The final save may use update processing in another context. Lock scope and transfer rules vary; the line is conceptual ownership, not a universal enqueue lifetime. Do not apply classic COMMIT WORK patterns inside RAP handlers.

</details>

## ABAP-10 How do you choose and propagate class-based exceptions?

**Level:** Core

**Short answer:** I use CX_STATIC_CHECK when callers should explicitly handle or declare an error. For CX_DYNAMIC_CHECK the runtime checks propagation. CX_NO_CHECK propagates without RAISING. I catch errors where I can recover or add useful context, keeping the cause in PREVIOUS.

**Reasoning and example:** A document reader loses its connection. The service raises a document-read exception and preserves the connection error in PREVIOUS. The caller can distinguish an unavailable service from a missing document, and support can trace the original error.

If an unhandled CX_DYNAMIC_CHECK exception leaves a method without a matching RAISING declaration, the runtime raises CX_SY_NO_HANDLER. The caller may then see a different exception from the one it expected.

**Avoid this mistake:** All three categories can be caught. An empty CATCH can turn a failed read into apparent success.

**Read and verify this answer:**

- [SAP exception category and propagation rules](https://help.sap.com/saphelp_snc70/helpdata/EN/97/16934258a5c76ae10000000a155106/content.htm) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

## ABAP-11 Which modern ABAP expressions are useful, and when should you avoid them?

**Level:** Core

**Short answer:** VALUE constructs data, CORRESPONDING maps fields by name, COND selects a value and CONV converts a type. I use these expressions when they make the result easy to see. If nesting hides a decision, I give that step a name.

**Reasoning and example:** When importing an order, I use VALUE to show which fields the new row receives. With CORRESPONDING I check what happens to fields with different names. CONV can convert a numeric string to a price, but I still need to check whether the price is allowed.

Inline declarations and string templates can simplify small steps. For a complex calculation I check which syntax the target release supports and split nested COND or REDUCE expressions into parts I can debug separately.

**Avoid this mistake:** A shorter expression can still scan a table many times. Check the access path and measure the result.

**Read and verify this answer:**

- [SAP internal table reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.
- [SAP ABAP Keyword Documentation](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/index.htm) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

## ABAP-12 How do you handle amounts, quantities, dates, and timestamps correctly?

**Level:** Core

**Short answer:** I keep each amount with its currency and each quantity with its unit. I convert and round using the agreed business rules. A date marks a calendar day. A UTC timestamp marks an instant that I display in the user's time zone.

**Reasoning and example:** For 100 EUR and 100 USD, I show separate totals or convert both to one currency at the required rate and date. I choose a numeric type that preserves the necessary precision and test currencies with different decimal places.

The same deadline can fall on Monday for one user and Sunday for another. I check the intended time zone, daylight-saving changes and rounding boundaries.

**Avoid this mistake:** An amount needs a currency and a quantity needs a unit. Local clock time alone can be ambiguous when daylight saving time ends.

**Read and verify this answer:**

- [SAP ABAP Keyword Documentation](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/index.htm) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

<details>
<summary>Visual: JSON and XML: values and mapping</summary>

![JSON and XML: values and mapping](../visuals/json-xml-values.svg)

These are two explicitly designed representations of the same sample values, not a universal automatic JSON/XML conversion.

**Explain it:** What could go wrong if an ABAP mapper converts the identifier to an integer?

**Limit:** XML namespace/schema rules and JSON API types must be defined by the actual interface contract.

</details>

## ABAP-13 When would you use RTTI, RTTC, or dynamic ABAP?

**Level:** Advanced

**Short answer:** RTTI inspects existing types at runtime. RTTC builds type descriptions when the fields are known only at runtime. I use dynamic ABAP for tasks such as configurable exports. For fixed fields, static types catch more mistakes before execution.

**Reasoning and example:** A user selects columns for an export. RTTI tells me which fields the source structure contains. I validate the selection against the fields that user may export. RTTC lets me build a type for the chosen columns, then CREATE DATA can allocate the result.

**Avoid this mistake:** For dynamic SQL, check table names, field names and allowed operations separately. Escaping a value cannot validate an entire SQL condition.

**Read and verify this answer:**

- [SAP ABAP Keyword Documentation](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/index.htm) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

## ABAP-14 How would you investigate an ABAP failure without changing production behavior?

**Level:** Core

**Short answer:** I start with the operation, time, user and system version. I use logs, the dump and the call stack to locate the failure. Then I reproduce it safely with controlled test data and verify the fix against both the failing and successful cases.

**Reasoning and example:** A job fails although the same action works in a dialog. I compare the execution users, permissions and input data. In a classic system ST22 may show where execution stopped. I limit tracing and debugging to the authorized scope.

I add a regression test for the cause I can reproduce. I also check that the change preserves authorizations, locks and the transaction boundary. If the cause is still uncertain, I state what evidence would confirm it.

**Avoid this mistake:** Suppressing an exception or granting broad authorization may hide the symptom while leaving the defect and data-integrity risk intact.

**Read and verify this answer:**

- [SAP ABAP Keyword Documentation](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/index.htm) - Check how the language feature behaves. A classic example does not prove that its APIs are allowed in ABAP Cloud.

## Official references

- [SAP internal table reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md)
- [SAP LUW reference and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/17_SAP_LUW.md)
- [SAP exception category and propagation rules](https://help.sap.com/saphelp_snc70/helpdata/EN/97/16934258a5c76ae10000000a155106/content.htm)
- [SAP ABAP Keyword Documentation](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/index.htm)
- [DDIC check tables](https://help.sap.com/docs/ABAP_Cloud/abap-cloud-docs_abap-keyword-documentation_abap-for-cloud-development/ddic-check-table?locale=en-US&state=PRODUCTION&version=latest)
