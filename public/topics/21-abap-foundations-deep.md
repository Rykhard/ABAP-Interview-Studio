# Practical ABAP: values, expressions, and failure paths

Predict what the caller sees after each operation. Follow parameter values, shared references and partial updates through success and failure. These examples illustrate expected behavior. Verify support for newer syntax on the target release and language version.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## BASE-01 What changes when a method receives a CHANGING parameter by value instead of by reference?

**Level:** Senior

**Short answer:** A CHANGING parameter passed by reference updates the caller's data immediately. With CHANGING VALUE, the method works on a local copy. ABAP copies it back on normal return. If an exception leaves the method, the caller keeps the original value.

**Reasoning and example:** A method changes an integer from 10 to 20, then raises an exception caught by the caller. By reference, the caller sees 20. By value, the caller still sees 10. On normal return both forms deliver 20.

I test both exit paths before changing a signature. A copied reference still points to the same object, so a change to that object's state can remain visible even after an exception.

**Avoid this mistake:** Pass-by-value is not a transaction rollback and does not clone objects behind reference parameters.

**Interviewer follow-ups:**

- How would this change with an object reference parameter?
- Can an IMPORTING reference variable still expose a mutable object?

**Strong answer criteria:**

- Separates input/output direction from value/reference passing
- Explains when a local value is copied back
- Identifies effects on the database and shared objects

**Verification evidence:** A small method-call test showing caller values after normal return and exception.

**Read and verify this answer:**

- [SAP: Pass by value](https://help.sap.com/docs/abap-cloud/abap-keyword/pass-by-value) - When does ABAP copy a CHANGING VALUE parameter back? Check what happens if an exception leaves the method.

<details>
<summary>Visual: Parameter values after exceptional exit</summary>

![Parameter values after exceptional exit](../visuals/deep-parameter-paths.svg)

Compare the same assignment under two transfer modes. The final caller value is visible evidence of the difference.

**Explain it:** Which result changes if the method returns normally? What changes if the parameter holds an object reference?

**Limit:** This assumes a plain integer, value-result passing, and no additional side effects.

</details>

## BASE-02 A copied structure contains a string, a nested table, and an object reference. Is it an independent snapshot?

**Level:** Senior

**Short answer:** The string and nested table have value semantics, so editing their copied values leaves the original values intact. The copied object reference still points to the same object. A change to that object's state is visible through both structures.

**Reasoning and example:** A copied request contains a note, line items and a pricing object. Changing the copied note or an item's quantity leaves the original request unchanged. Changing the price through the copied reference affects the pricing object used by both requests.

For an audit snapshot I store the calculated price as a value, use an immutable object or explicitly copy the needed state. A full clone also needs rules for references shared by several objects and for cycles.

**Avoid this mistake:** ABAP can share memory internally until a value changes. That optimization is separate from sharing a mutable object through references.

**Interviewer follow-ups:**

- Which components need copying for an audit snapshot?
- How would you test sharing without inspecting memory addresses?

**Strong answer criteria:**

- Separates copied values from copied references
- Explains why both references still point to one object
- Defines what a snapshot must preserve

**Verification evidence:** Mutation tests for a copied string, nested row, and referenced object's attribute.

**Read and verify this answer:**

- [SAP: Sharing between dynamic data objects](https://help.sap.com/docs/abap-cloud/abap-keyword/sharing-between-dynamic-data-objects?locale=en-US&state=PRODUCTION&version=latest) - Compare copying an object reference with the internal memory sharing used for strings and tables.

<details>
<summary>Visual: Value components versus a shared referent</summary>

![Value components versus a shared referent](../visuals/deep-alias-snapshot.svg)

Two structure values own independent string values but lead to the same pricing object. The arrow targets explain why a getter can expose mutable state.

**Explain it:** Which change affects only ls_copy, and which change affects an object visible through both?

**Limit:** Conceptual object identity, not physical memory addresses or a particular sharing optimization.

</details>

## BASE-03 A large temporary internal table is no longer needed. When would you choose CLEAR or FREE?

**Level:** Advanced

**Short answer:** For a table without a header line, both CLEAR and FREE remove all rows. CLEAR retains the initial allocation and suits a table I will refill soon. FREE releases that allocation too, which helps after a large one-off operation.

**Reasoning and example:** I use CLEAR between packages when I refill the same work table. After a large reconciliation, I can use FREE if the table is no longer needed. I compare ABAP memory snapshots to measure the difference.

In obsolete code with a header line, CLEAR on the table name clears the header. Adding [] targets the table body. FREE affects the body. Neither operation guarantees an immediate drop in operating-system process memory.

**Avoid this mistake:** CLEAR can release excess table memory. FREE still leaves referenced objects alive if other references reach them.

**Read and verify this answer:**

- [SAP: FREE](https://help.sap.com/docs/abap-cloud/abap-keyword/free) - Compare the memory retained after CLEAR with the memory released by FREE.
- [SAP: CLEAR](https://help.sap.com/docs/abap-cloud/abap-keyword/clear?locale=en-US&state=PRODUCTION&version=latest) - Check which memory CLEAR retains for a table without a header line.

<details>
<summary>Visual: Three distinct state and memory lifetimes</summary>

![Three distinct state and memory lifetimes](../visuals/deep-memory-lifetime.svg)

Empty row slots and the initial allocation are deliberately drawn separately. A new object does not imply a new internal session or empty class cache.

**Explain it:** Why can recreating a service leave a test-order failure unchanged?

**Limit:** Allocation diagram is qualitative; measure actual ABAP memory and cache lifetime in the target context.

</details>

## BASE-04 A dynamic ASSIGN fails, but IS ASSIGNED is still true. How can the program update the wrong field?

**Level:** Advanced

**Short answer:** A failed dynamic ASSIGN can leave the field symbol pointing to its previous target. IS ASSIGNED reports that old binding too. I check sy-subrc immediately and use ELSE UNASSIGN where supported, or unassign the symbol before the lookup.

**Reasoning and example:** A mapper assigns PRICE, then looks for PRCIE by mistake. If the second lookup fails and the code checks only IS ASSIGNED, the next write may change PRICE again.

My regression test performs a successful lookup followed by a failed one. I check that the original field retains its value and that the unknown name is rejected or skipped according to the agreed rule.

**Avoid this mistake:** A test that starts with an unassigned symbol can miss the stale binding.

**Read and verify this answer:**

- [SAP: ASSIGN, ELSE UNASSIGN](https://help.sap.com/docs/abap-cloud/abap-keyword/assign-else-unassign) - Check what a field symbol still points to after a failed dynamic ASSIGN with and without ELSE UNASSIGN.

<details>
<summary>Visual: Stale aliases and overwritten return codes</summary>

![Stale aliases and overwritten return codes](../visuals/deep-stale-results.svg)

The first sequence can write to the previous target. The second takes a success branch for a different operation than the programmer intended.

**Explain it:** Which test requires a successful operation before the failure to expose the defect?

**Limit:** Only statements documented to set sy-subrc replace it. Assignment failure behavior depends on the exact form and additions.

</details>

## BASE-05 A READ TABLE fails, yet a later IF sy-subrc = 0 takes the success branch. What do you inspect?

**Level:** Advanced

**Short answer:** I find the last statement that set sy-subrc. A later operation may have replaced the READ TABLE result before the IF. I test the return code immediately after the read or save it before doing any other work.

**Reasoning and example:** READ TABLE fails to find an order. A subsequent FIND succeeds while preparing a log message. IF sy-subrc = 0 now checks the successful FIND, so the code treats the missing order as found.

I reproduce both operations in the test. A value read using a table expression needs its own missing-row handling. For an existence test, I can use the result of line_exists directly.

**Avoid this mistake:** A value read with a table expression does not set sy-subrc like READ TABLE. Handle a missing row explicitly.

**Read and verify this answer:**

- [SAP: SY-SUBRC](https://help.sap.com/docs/SUPPORT_CONTENT/abap/3353523632.html) - Return values belong to particular statements and can be replaced by later statements.

<details>
<summary>Visual: Stale aliases and overwritten return codes</summary>

![Stale aliases and overwritten return codes](../visuals/deep-stale-results.svg)

The first sequence can write to the previous target. The second takes a success branch for a different operation than the programmer intended.

**Explain it:** Which test requires a successful operation before the failure to expose the defect?

**Limit:** Only statements documented to set sy-subrc replace it. Assignment failure behavior depends on the exact form and additions.

</details>

## BASE-06 An import must reject precision loss rather than silently round or truncate. Where does EXACT help?

**Level:** Advanced

**Short answer:** I use EXACT when the input must fit the target type without information loss. It raises an exception if the required assignment or calculation cannot be exact. CONV applies normal conversion rules, which may allow rounding or truncation.

**Reasoning and example:** A five-character ID must fit a four-character field. A normal conversion could drop the last significant character. EXACT lets the import reject the row. Likewise, one third cannot fit exactly in a packed decimal field with two decimal places.

I report the affected field and row when conversion fails. If rounding is part of the business rule, I apply it explicitly. I still check restrictions such as a positive amount and a valid currency.

**Avoid this mistake:** A negative quantity can fit the target type exactly. Its business meaning still needs validation.

**Read and verify this answer:**

- [SAP: EXACT examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/05_Constructor_Expressions.md#exact) - Compare the EXACT examples for assignment and calculation. Which conversions would lose precision?

<details>
<summary>Visual: Conversion, rounding, and reduction counterexamples</summary>

![Conversion, rounding, and reduction counterexamples](../visuals/deep-numeric-boundaries.svg)

A lost character, a one-cent difference, and a false maximum reveal three unrelated errors that concise syntax can hide.

**Explain it:** Which expected results change with a different rounding mode, and which are independent of rounding?

**Limit:** Half-up and two decimals are explicit exercise assumptions, not a universal currency rule. MAX notation is explanatory.

</details>

## BASE-07 Two invoice totals differ by one cent although both use decimal types. How do you diagnose rounding?

**Level:** Senior

**Short answer:** I compare the rounding mode, the precision of each intermediate value and the step where rounding occurs. Rounding each line before adding can differ from rounding the final sum. The currency and document rules decide which result is correct.

**Reasoning and example:** With half-up rounding to two decimal places, two positive lines of 0.005 each become 0.01 each, totaling 0.02. Add first and the sum is 0.010, which rounds to 0.01. The order of operations explains the cent.

I inspect intermediate assignments for hidden rounding. I test several small lines, negative amounts where permitted, and currencies with different decimal places.

**Avoid this mistake:** Choosing decfloat34 or formatting two decimals does not settle the business rounding policy.

**Interviewer follow-ups:**

- How do negative half-way values affect the selected mode?
- Where is currency conversion applied relative to tax rounding?

**Strong answer criteria:**

- Checks precision at each calculation step
- States when and how rounding occurs
- Keeps the correct currency and conversion rules

**Verification evidence:** Worked positive/negative boundary examples with independently calculated expected totals.

**Read and verify this answer:**

- [SAP: Rounding function ROUND](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABENDEC_FLOATING_POINT_ROUND.html) - Decimal places, precision, and explicit rounding modes are distinct choices.

<details>
<summary>Visual: Conversion, rounding, and reduction counterexamples</summary>

![Conversion, rounding, and reduction counterexamples](../visuals/deep-numeric-boundaries.svg)

A lost character, a one-cent difference, and a false maximum reveal three unrelated errors that concise syntax can hide.

**Explain it:** Which expected results change with a different rounding mode, and which are independent of rounding?

**Limit:** Half-up and two decimals are explicit exercise assumptions, not a universal currency rule. MAX notation is explanatory.

</details>

## BASE-08 Why can replacing MOVE-CORRESPONDING with CORRESPONDING erase an existing structure field?

**Level:** Advanced

**Short answer:** MOVE-CORRESPONDING updates matching structure fields in place. Plain CORRESPONDING builds a new value with initial values for unmatched fields. BASE starts from the existing structure, but a matching source field can still overwrite the target with an initial value.

**Reasoning and example:** A request has status Approved. The incoming structure contains only a note. MOVE-CORRESPONDING keeps the status. Assigning a fresh CORRESPONDING result clears it. Using the existing request as BASE keeps Approved.

If the source also contains an empty status field, that field matches and can clear Approved even with BASE. For partial updates I track whether the caller supplied each field, so omission and deliberate clearing remain distinct.

**Avoid this mistake:** BASE alone cannot implement PATCH semantics. A matching field may be explicitly empty.

**Read and verify this answer:**

- [SAP: CORRESPONDING and BASE](https://help.sap.com/docs/abap-cloud/abap-keywords/corresponding-basic-form?locale=en-US&state=PRODUCTION&version=latest) - Check which components are preserved, replaced or initialized.
- [SAP: Working with structures](https://help.sap.com/docs/abap-cloud/abap-concepts/working-with-structures?locale=en-US) - Compares MOVE-CORRESPONDING with CORRESPONDING and BASE.

<details>
<summary>Visual: Three mapping cases and two presence cases</summary>

![Three mapping cases and two presence cases](../visuals/deep-presence-merge.svg)

The matching initial status overwrites BASE just as a populated status does. A separate parameter table shows why zero cannot encode omission.

**Explain it:** Which source needs a presence flag when the source type always contains status?

**Limit:** Structure mapping example; internal-table BASE preserves rows under different construction semantics.

</details>

## BASE-09 Unsorted orders must be processed once per customer with their member rows. How does GROUP BY change the loop?

**Level:** Advanced

**Short answer:** LOOP AT with GROUP BY groups equal keys even when their rows are far apart. The outer loop runs once per group. LOOP AT GROUP visits the members. No preliminary sort is required for grouping, but I specify any required output order.

**Reasoning and example:** Orders arrive for A, B and A. The outer loop runs twice. The member loop for A sees both orders and can add their amounts. The first A row by itself is only a representative, so its amount is not the group total.

WITHOUT MEMBERS works when I only need distinct keys, but then I cannot loop over the members. If the database can return the totals directly and I do not need individual orders, I consider SQL aggregation.

**Avoid this mistake:** Grouping an internal table is not database aggregation, and its default group order is not automatically business sort order.

**Read and verify this answer:**

- [SAP: LOOP AT itab, GROUP BY](https://help.sap.com/docs/abap-cloud/abap-keyword/loop-at-itab-group-by?locale=en-US&state=PRODUCTION&version=latest) - Compare grouping with iteration over groups. Why can you use unsorted input?

<details>
<summary>Visual: Unsorted group membership and explicit filter keys</summary>

![Unsorted group membership and explicit filter keys](../visuals/deep-group-filter.svg)

Arrows bring nonadjacent A rows into one group. The grouping total is computed from members, not read from the representative row.

**Explain it:** What changes with WITHOUT MEMBERS, and why is an arbitrary OR predicate not automatically a basic FILTER condition?

**Limit:** Source rows and totals are illustrative; no measured performance advantage is asserted.

</details>

## BASE-10 A FILTER expression is proposed for a standard table with an empty primary key. Is that enough?

**Level:** Advanced

**Short answer:** No. Basic FILTER requires a sorted or hashed key. For a standard table, specify a suitable secondary key with USING KEY. Cover a leading part of a sorted key, or compare every component of a hash key for equality.

**Reasoning and example:** Orders stay in arrival order in a standard table. A sorted secondary key starts with customer, followed by order ID. FILTER uses that key to read one customer’s orders. A standard result table receives them in order ID sequence. The source keeps its original order.

The basic FILTER condition combines key comparisons with AND. For an OR across unrelated fields I use a loop or FOR expression. For a single pass I weigh any speedup against creating and maintaining the key.

**Avoid this mistake:** A condition that works in LOOP or FOR can be invalid in FILTER. Check the chosen key and the operators it supports.

**Read and verify this answer:**

- [SAP: FILTER, basic form](https://help.sap.com/doc/abapdocu_751_index_htm/7.51/en-US/abenconstructor_expr_filter_basic.htm) - Compare the key fields required in WHERE for a sorted key and a hashed key in the basic form of FILTER.

<details>
<summary>Visual: Unsorted group membership and explicit filter keys</summary>

![Unsorted group membership and explicit filter keys](../visuals/deep-group-filter.svg)

Arrows bring nonadjacent A rows into one group. The grouping total is computed from members, not read from the representative row.

**Explain it:** What changes with WITHOUT MEMBERS, and why is an arbitrary OR predicate not automatically a basic FILTER condition?

**Limit:** Source rows and totals are illustrative; no measured performance advantage is asserted.

</details>

## BASE-11 A REDUCE expression calculates a maximum, but all-negative input returns zero. What went wrong?

**Level:** Advanced

**Short answer:** Initializing the maximum to zero adds a candidate that is greater than every negative input. I start from the first actual value after checking for empty input, or track whether a value has been seen. The accumulator type must also fit the data.

**Reasoning and example:** For -8 and -3 the maximum is -3. Starting at zero, neither comparison updates the accumulator. Starting at -8, the second comparison replaces it with -3.

For an empty table I return an explicit absence or raise an exception, depending on the contract. I also test one row, mixed signs and values near the type limits. If REDUCE makes the initial state hard to see, a loop may be clearer.

**Avoid this mistake:** For empty input REDUCE returns its initial accumulator. Decide what an empty maximum should mean before choosing that value.

**Read and verify this answer:**

- [SAP: Table reductions, structured result](https://help.sap.com/docs/abap-cloud/abap-keyword/itab-table-reductions-structured-result) - Follow INIT and NEXT in the REDUCE example. What value does the accumulator have before the first row?

<details>
<summary>Visual: Conversion, rounding, and reduction counterexamples</summary>

![Conversion, rounding, and reduction counterexamples](../visuals/deep-numeric-boundaries.svg)

A lost character, a one-cent difference, and a false maximum reveal three unrelated errors that concise syntax can hide.

**Explain it:** Which expected results change with a different rounding mode, and which are independent of rounding?

**Limit:** Half-up and two decimals are explicit exercise assumptions, not a universal currency rule. MAX notation is explanatory.

</details>

## BASE-12 A report accepts a filter value and a sort-column name. Is escaping quotes sufficient for safe SQL?

**Level:** Senior

**Short answer:** No. I pass filter values as host variables in static ABAP SQL. For a dynamic sort column or direction, I map approved choices to known SQL elements and reject unknown options. Mandatory access checks apply independently of user filters.

**Reasoning and example:** A customer's name may contain an apostrophe. I pass it as data. For sorting, the choice “newest” maps to a known timestamp field in descending order. The client never supplies the ORDER BY clause itself.

I test unknown fields, invalid directions, ordinary names and restricted records. Adding or removing a search filter must leave the required authorization conditions in place.

**Avoid this mistake:** Quoting a text value does not validate a column name or grant access to data. Check those separately.

**Interviewer follow-ups:**

- How would you test an input that is valid syntax but unauthorized?
- Which parts of the SQL shape can remain completely static?

**Strong answer criteria:**

- Separates data values from SQL names and syntax
- Maps choices to explicitly allowed SQL elements
- Keeps mandatory authorization conditions in place

**Verification evidence:** Negative tests for quoted values, forbidden columns, injected operators, and unauthorized records.

**Read and verify this answer:**

- [SAP: Prevent SQL injection](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/86dbe289f813483abd78de6a52458bff/36e78557e0f6a96be10000000a4450e5.html) - Compare passing a filter value in static SQL with validating a dynamic column name for ORDER BY.

<details>
<summary>Visual: Two input kinds and two safe handling paths</summary>

![Two input kinds and two safe handling paths](../visuals/deep-sql-inputs.svg)

The apostrophe is intentionally harmless data on the left. The sort request on the right selects a predefined identifier rather than supplying executable SQL.

**Explain it:** Why would quoting the sort option as a literal fail to solve identifier validation?

**Limit:** Conceptual SQL boundary; available dynamic-programming helpers and API release status depend on the target environment.

</details>

## BASE-13 A resource release is placed only in CLEANUP. Why can it remain unreleased after success?

**Level:** Senior

**Short answer:** CLEANUP runs when an exception from this TRY propagates to an outer handler. It does not run on normal completion or after a CATCH in the same TRY. I release resources I own on each applicable exit path.

**Reasoning and example:** A method opens a temporary file handle and finishes normally. If the only close operation is in CLEANUP, the handle remains open. I include a release on the normal path and check the locally handled error path too.

I test normal return, a local CATCH and an outer CATCH. If release itself fails, I preserve the original error and handle the new failure inside CLEANUP. I leave framework-owned locks under the framework's control.

**Avoid this mistake:** Do not assume CLEANUP automatically runs after a CATCH in the same TRY, or release framework-owned locks prematurely.

**Interviewer follow-ups:**

- What changes when the exception is caught inside the same TRY?
- Who owns release when a caller supplied the resource?

**Strong answer criteria:**

- Explains why CLEANUP is not a general finally block
- Tests successful and failed execution
- Releases only resources owned by this code

**Verification evidence:** Instrumented resource tests show one correct release on every intended exit.

**Read and verify this answer:**

- [SAP: CLEANUP](https://help.sap.com/docs/abap-cloud/abap-keywords/cleanup?locale=en-US&state=PRODUCTION&version=latest) - Check which exceptions cause the runtime to leave the current TRY block through CLEANUP.
- [SAP: Exception system response](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABENEXCEPTIONS_SYSTEM_RESPONSE.html) - Explains stack unwinding and when CLEANUP blocks run or do not run.

<details>
<summary>Visual: Exceptional exits and preserved causes</summary>

![Exceptional exits and preserved causes](../visuals/deep-cleanup-cause.svg)

The table names three exit paths that require separate reasoning. The exception chain carries the lower-level diagnosis through a meaningful service-level failure.

**Explain it:** Which path would a test of only propagated exceptions miss?

**Limit:** Simplified non-resumable scenarios; exact nesting and handlers determine CLEANUP execution. Resource ownership remains application-specific.

</details>

## BASE-14 An optional limit parameter is omitted in one call and explicitly set to zero in another. How can a method distinguish them?

**Level:** Advanced

**Short answer:** IS SUPPLIED tells me whether this caller passed an argument. IS INITIAL tests its value. An omitted numeric parameter and an explicit zero can both be initial. A wrapper that always forwards its variable makes the argument supplied to the next method.

**Reasoning and example:** A helper uses the configured limit when the caller omits it. Explicit zero means return no rows. I check IS SUPPLIED before interpreting the number and handle zero before issuing the query.

I test omission, zero and a positive limit both directly and through a wrapper. I can forward the argument conditionally or pass a separate presence flag if the API needs one.

**Avoid this mistake:** If zero means no rows, return before SELECT. With UP TO @limit ROWS, a zero variable allows up to 2,147,483,647 rows. Strict syntax checking from ABAP 7.63 rejects literal or constant zero.

**Read and verify this answer:**

- [SAP: UP TO and OFFSET](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/select-up-to-offset?locale=en-US&state=PRODUCTION&version=classic_2025) - Compare a variable set to zero with a literal zero in UP TO n ROWS under strict syntax checking.
- [SAP: IS SUPPLIED](https://help.sap.com/docs/abap-cloud/abap-keyword/rel-exp-is-supplied) - Presence of an actual argument is independent of its initial value.

<details>
<summary>Visual: Three mapping cases and two presence cases</summary>

![Three mapping cases and two presence cases](../visuals/deep-presence-merge.svg)

The matching initial status overwrites BASE just as a populated status does. A separate parameter table shows why zero cannot encode omission.

**Explain it:** Which source needs a presence flag when the source type always contains status?

**Limit:** Structure mapping example; internal-table BASE preserves rows under different construction semantics.

</details>

## BASE-15 A single-line INSERT INTO TABLE hits an existing unique primary key. Does it update the existing row?

**Level:** Advanced

**Short answer:** No. For a single-row INSERT INTO TABLE with a duplicate unique primary key, sy-subrc is 4 and the existing row stays unchanged. I check the code immediately and apply the agreed rule for rejecting, merging or replacing duplicate input.

**Reasoning and example:** An import contains order 7 twice, with amounts 100 and 200. After both inserts into a hashed table keyed by order ID, the amount is still 100. Ignoring the second return code hides the conflict.

I distinguish a repeated identical row from different data under the same key. If the policy rejects conflicting duplicates, the error should identify the order and source row. I test both cases.

**Avoid this mistake:** A conflict on a unique secondary key can raise CX_SY_ITAB_DUPLICATE_KEY. Check the rules for the specific insertion form.

**Read and verify this answer:**

- [SAP: INSERT into an internal table](https://help.sap.com/docs/abap-cloud/abap-keyword/insert-itab?locale=en-US&state=PRODUCTION&version=latest) - A duplicate primary key and a duplicate unique secondary key have different failure modes.
- [SAP: Populating internal tables](https://help.sap.com/docs/abap-cloud/abap-concepts/populating-internal-tables) - Single-line insertion with duplicate unique primary key returns sy-subrc 4.

<details>
<summary>Visual: Duplicate insertion and empty authorization boundaries</summary>

![Duplicate insertion and empty authorization boundaries](../visuals/deep-duplicates-ranges.svg)

A duplicate unique key preserves the original row for the specified insertion form. An initial selection range has a very different meaning from an empty list of permissions.

**Explain it:** How would you distinguish identical duplicates from conflicting ones, and prove a user with no plants sees nothing?

**Limit:** Single-line INSERT INTO TABLE with a unique primary key; other insertion and key-conflict forms need their own documented handling.

</details>

## BASE-16 An authorization helper returns an empty range table. Why is WHERE field IN range unsafe as the only access restriction?

**Level:** Senior

**Short answer:** An empty ABAP selection range places no restriction on IN. If the authorization lookup finds no permitted values, I deny access or return no data before the query. I keep this decision separate from optional search filters.

**Reasoning and example:** A user has access to no plants. Passing an empty range to WHERE plant IN @lt_plants would let every plant through that condition. I stop before querying and check that neither rows nor aggregate totals are returned.

A range containing only exclusions allows all values except those excluded. I test that separately from a range with one permitted plant. An empty optional search filter can still mean all permitted data.

**Avoid this mistake:** Do not use the same empty range to represent both unrestricted access and no permission without a separate authorization result.

**Interviewer follow-ups:**

- How do you distinguish an optional filter from mandatory authorization?
- What result do you expect from a range containing only exclusions?

**Strong answer criteria:**

- Explains why an empty range does not restrict IN
- Returns no data when there are no permissions
- Separates optional search filters from required access checks

**Verification evidence:** A denied-user test proves zero data and zero aggregate leakage with an empty authorization result.

**Read and verify this answer:**

- [SAP: Comparison with selection tables](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABENLOGEXP_SELECT_OPTION.html) - Compare IN with an empty selection table and one containing only exclusion rows.

<details>
<summary>Visual: Duplicate insertion and empty authorization boundaries</summary>

![Duplicate insertion and empty authorization boundaries](../visuals/deep-duplicates-ranges.svg)

A duplicate unique key preserves the original row for the specified insertion form. An initial selection range has a very different meaning from an empty list of permissions.

**Explain it:** How would you distinguish identical duplicates from conflicting ones, and prove a user with no plants sees nothing?

**Limit:** Single-line INSERT INTO TABLE with a unique primary key; other insertion and key-conflict forms need their own documented handling.

</details>

## Official references

- [SAP: Pass by value](https://help.sap.com/docs/abap-cloud/abap-keyword/pass-by-value)
- [SAP: Sharing between dynamic data objects](https://help.sap.com/docs/abap-cloud/abap-keyword/sharing-between-dynamic-data-objects?locale=en-US&state=PRODUCTION&version=latest)
- [SAP: CLEAR](https://help.sap.com/docs/abap-cloud/abap-keyword/clear?locale=en-US&state=PRODUCTION&version=latest)
- [SAP: ASSIGN, ELSE UNASSIGN](https://help.sap.com/docs/abap-cloud/abap-keyword/assign-else-unassign)
- [SAP: SY-SUBRC](https://help.sap.com/docs/SUPPORT_CONTENT/abap/3353523632.html)
- [SAP: EXACT examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/05_Constructor_Expressions.md#exact)
- [SAP: Rounding function ROUND](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABENDEC_FLOATING_POINT_ROUND.html)
- [SAP: Working with structures](https://help.sap.com/docs/abap-cloud/abap-concepts/working-with-structures?locale=en-US)
- [SAP: LOOP AT itab, GROUP BY](https://help.sap.com/docs/abap-cloud/abap-keyword/loop-at-itab-group-by?locale=en-US&state=PRODUCTION&version=latest)
- [SAP: FILTER, basic form](https://help.sap.com/doc/abapdocu_751_index_htm/7.51/en-US/abenconstructor_expr_filter_basic.htm)
- [SAP: Table reductions, structured result](https://help.sap.com/docs/abap-cloud/abap-keyword/itab-table-reductions-structured-result)
- [SAP: Prevent SQL injection](https://help.sap.com/docs/SAP_S4HANA_ON-PREMISE/86dbe289f813483abd78de6a52458bff/36e78557e0f6a96be10000000a4450e5.html)
- [SAP: Exception system response](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABENEXCEPTIONS_SYSTEM_RESPONSE.html)
- [SAP: IS SUPPLIED](https://help.sap.com/docs/abap-cloud/abap-keyword/rel-exp-is-supplied)
- [SAP: Populating internal tables](https://help.sap.com/docs/abap-cloud/abap-concepts/populating-internal-tables)
- [SAP: Comparison with selection tables](https://help.sap.com/doc/abapdocu_latest_index_htm/latest/en-US/ABENLOGEXP_SELECT_OPTION.html)
