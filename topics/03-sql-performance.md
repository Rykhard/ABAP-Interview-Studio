# ABAP SQL, HANA, and performance

Start with the rows and totals the query should return. Check duplicate matches, empty input, NULL values and buffering before comparing run times. HANA features and diagnostic tools vary by product and release.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## SQL-01 How do ABAP SQL, Native SQL, CDS, and AMDP differ?

**Level:** Core

**Short answer:** ABAP SQL reads and changes database data from ABAP. CDS defines reusable data models and queries. Native SQL uses the database's own dialect. AMDP manages database procedures and functions in ABAP classes, typically using SQLScript on SAP HANA.

**Reasoning and example:** For one monthly sales total I can use SUM in ABAP SQL. If several reports need the same model, I consider CDS. If the required calculation exceeds the available SQL and CDS features, I compare an AMDP implementation with the existing solution.

In Standard ABAP, ADBC provides an API for Native SQL. I bind data values, check configurable identifiers against an allowed list and explicitly restrict client-dependent table reads to the intended client.

In every case I check authorizations, client handling and release restrictions. Direct table reads do not inherit another CDS entity's access control. In ABAP Cloud I check the allowed language features and released APIs.

**Avoid this mistake:** SQLScript inside an AMDP method follows database rules. Review access control even when the caller uses ABAP.

**Read and verify this answer:**

- [SAP: ABAP Database Connectivity](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/abenadbc_intf.html) - ADBC is one way of using Native SQL in Standard ABAP.
- [SAP ABAP SQL examples and semantics](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md) - Check what the query returns and measure it in the target system before choosing a performance change.
- [SAP AMDP use and selection guidance](https://help.sap.com/docs/abap-cloud/abap-integration-connectivity/example-amdp-procedure-implementations) - Check what the query returns and measure it in the target system before choosing a performance change.
- [SAP: client handling guidelines](https://help.sap.com/doc/abapdocu_816_index_htm/8.16/en-US/ABENCLIENT_HANDLING_GUIDL.html) - Native SQL requires explicit client handling; database access and business authorization are separate concerns.

## SQL-02 What is the empty-table trap in FOR ALL ENTRIES?

**Level:** Core

**Short answer:** If the FOR ALL ENTRIES driver table is empty, the entire WHERE condition is ignored. I skip the SELECT when empty input means no results. I also check which columns I select, because identical result rows collapse into one.

**Reasoning and example:** An order report receives no customer IDs. Even a date filter in the same WHERE cannot protect it from reading all rows in scope. I return an empty result before running the query.

Two orders can have the same customer and amount. If I select only those fields, one row can disappear. I include the order ID when both orders matter. Removing repeated input IDs may save work but does not change the result's duplicate rules.

**Avoid this mistake:** If you skip SELECT, clear any reused result table so old orders cannot leak into this run.

**Read and verify this answer:**

- [SAP FOR ALL ENTRIES selection semantics](https://help.sap.com/saphelp_em900/helpdata/en/fc/eb3a1f358411d1829f0000e829fbfe/content.htm) - Check what the query returns and measure it in the target system before choosing a performance change.

## SQL-03 When would you use a join instead of FOR ALL ENTRIES?

**Level:** Core

**Short answer:** I prefer a join when the database already holds both sets of rows and I need their matching combinations. FOR ALL ENTRIES can fit when ABAP already has the keys. I check duplicate handling and empty inputs before comparing runtime.

**Reasoning and example:** One order with three matching items gives three rows in an inner join. If I only need to know which orders have a matching item, EXISTS expresses that directly and avoids repeating the header.

FOR ALL ENTRIES removes identical result rows and ignores WHERE for an empty driver. Before replacing it, I test missing items, repeated keys and large customers. Then I compare database work and data transfer.

**Avoid this mistake:** A faster join can return more rows than FOR ALL ENTRIES. Compare duplicate keys, projected columns and totals.

**Read and verify this answer:**

- [SAP ABAP SQL examples and semantics](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md) - Check what the query returns and measure it in the target system before choosing a performance change.
- [SAP FOR ALL ENTRIES selection semantics](https://help.sap.com/saphelp_em900/helpdata/en/fc/eb3a1f358411d1829f0000e829fbfe/content.htm) - Check what the query returns and measure it in the target system before choosing a performance change.

## SQL-04 How can a LEFT OUTER JOIN accidentally behave like an inner join?

**Level:** Advanced

**Short answer:** A LEFT OUTER JOIN fills unmatched right-side columns with NULL. A WHERE predicate such as right_status = 'A' then removes those rows. If the filter only defines which right-side rows qualify, I put it in ON to keep every left row.

**Reasoning and example:** The report needs every order and its English description if available. I match on order ID and language in ON. Orders with only a German description, or no description at all, stay in the report.

If I filter for English in WHERE, both orders disappear. A useful test includes one order with English text, one with only another language and one without text.

**Avoid this mistake:** The key question is whether the WHERE condition rejects NULL. A condition such as right_id IS NULL specifically keeps unmatched rows when right_id is mandatory.

**Read and verify this answer:**

- [SAP ABAP SQL examples and semantics](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md) - Check what the query returns and measure it in the target system before choosing a performance change.

<details>
<summary>Visual: SQL join multiplication</summary>

![SQL join multiplication](../visuals/classic-sql-join-grain.svg)

Joining two order headers to three items repeats order 10's total, inflating a naive sum from EUR 180 to EUR 280. For outer joins, matching conditions in ON can preserve unmatched left rows, while right-side conditions in WHERE can remove them.

**Explain it:** What is one row of this result supposed to represent? Where should a language filter go for optional text?

**Limit:** This is an inner-join example. WHERE and ON placement must follow intended semantics; neither DISTINCT nor SUM(DISTINCT amount) repairs every incorrect join or aggregation.

</details>

## SQL-05 What is the difference between SQL NULL and an ABAP initial value?

**Level:** Advanced

**Short answer:** NULL represents a missing or unknown value. An ABAP initial value is a defined value such as zero or blank. A plain read into ABAP can make both look identical. Use IS NULL to test for NULL or null indicators to preserve the distinction.

**Reasoning and example:** An order has a payment of zero. Another order has no payment row. After a LEFT OUTER JOIN both amounts may appear as zero in ABAP. I check a mandatory payment key for NULL or use supported null indicators to tell the two cases apart.

COALESCE can supply a default amount for a missing payment. If the report still needs to know whether a payment existed, I keep a separate indicator.

**Avoid this mistake:** COALESCE replaces only NULL. Stored zeros and blanks pass through unchanged.

**Read and verify this answer:**

- [SAP ABAP SQL examples and semantics](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md) - Check what the query returns and measure it in the target system before choosing a performance change.

## SQL-06 How do GROUP BY, WHERE, and HAVING work together?

**Level:** Core

**Short answer:** WHERE selects rows before grouping. GROUP BY puts rows with the same grouping values together. Aggregates such as SUM calculate one result per group. HAVING keeps only the groups that meet the final condition.

**Reasoning and example:** For monthly sales above a threshold, WHERE selects the month. I group by company and currency, sum the amounts and use HAVING to keep only totals above the threshold. This keeps EUR and USD separate.

I test a sale of 100 linked to three partners. If a join repeats the sale three times before grouping, SUM returns 300. I fix the matching logic before trusting the total.

**Avoid this mistake:** Grouping the wrong rows can double an amount or combine unrelated currencies. Check the input to SUM.

**Read and verify this answer:**

- [SAP ABAP SQL examples and semantics](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md) - Check what the query returns and measure it in the target system before choosing a performance change.

<details>
<summary>Visual: SQL join multiplication</summary>

![SQL join multiplication](../visuals/classic-sql-join-grain.svg)

Joining two order headers to three items repeats order 10's total, inflating a naive sum from EUR 180 to EUR 280. For outer joins, matching conditions in ON can preserve unmatched left rows, while right-side conditions in WHERE can remove them.

**Explain it:** What is one row of this result supposed to represent? Where should a language filter go for optional text?

**Limit:** This is an inner-join example. WHERE and ON placement must follow intended semantics; neither DISTINCT nor SUM(DISTINCT amount) repairs every incorrect join or aggregation.

</details>

## SQL-07 What do cardinality and uniqueness mean for join correctness?

**Level:** Advanced

**Short answer:** Cardinality describes how many matches each row can have. For a to-one relationship, the join must identify at most one matching row. Missing key fields can multiply rows or link the wrong records. Declaring a CDS key alone does not enforce uniqueness.

**Reasoning and example:** Document 42 exists in two fiscal years. Joining items by document number alone can match both headers. I include company code and fiscal year where they form part of the identity. For language-dependent texts I also match the required language.

I test zero, one and several matches before declaring cardinality. A false to-one claim can mislead the optimizer and make the result depend on which columns are requested.

**Avoid this mistake:** DISTINCT can hide a missing join condition. Two different items with the same amount may then be counted only once.

**Read and verify this answer:**

- [SAP ABAP SQL examples and semantics](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md) - Check what the query returns and measure it in the target system before choosing a performance change.

<details>
<summary>Visual: SQL join multiplication</summary>

![SQL join multiplication](../visuals/classic-sql-join-grain.svg)

Joining two order headers to three items repeats order 10's total, inflating a naive sum from EUR 180 to EUR 280. For outer joins, matching conditions in ON can preserve unmatched left rows, while right-side conditions in WHERE can remove them.

**Explain it:** What is one row of this result supposed to represent? Where should a language filter go for optional text?

**Limit:** This is an inner-join example. WHERE and ON placement must follow intended semantics; neither DISTINCT nor SUM(DISTINCT amount) repairs every incorrect join or aggregation.

</details>

<details>
<summary>Visual: CDS links and ownership</summary>

![CDS links and ownership](../visuals/cds-relationships.svg)

Items belong to the order BO; a partner reference crosses to an independently managed object.

**Explain it:** What breaks if a declared to-one relationship actually returns two partners?

**Limit:** Composition semantics and generated operations still require the corresponding RAP model.

</details>

## SQL-08 Does SELECT SINGLE return a predictable first row?

**Level:** Core

**Short answer:** SELECT SINGLE returns at most one row. With no match, sy-subrc is 4. Use it for a unique key or when any match will do. For the latest row, use ORDER BY with a unique tie-breaker and UP TO 1 ROWS.

**Reasoning and example:** Two status changes have the same timestamp. If the higher event sequence marks the later change, I sort first by time descending, then by sequence descending. Limiting the result to one row now gives the expected status.

I also test an order with no events. Without explicit ordering, an index or plan change could alter which matching row the query returns.

**Avoid this mistake:** The primary key definition or a convenient current execution plan is not an implicit ORDER BY guarantee.

**Read and verify this answer:**

- [SAP ABAP SQL examples and semantics](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md) - Check what the query returns and measure it in the target system before choosing a performance change.

## SQL-09 What do you optimize first in a slow data selection?

**Level:** Core

**Short answer:** I reproduce the slow case, verify the expected rows and measure where the time goes. I look for repeated calls, excess rows or columns and joins that multiply data. Then I change the largest measured cost and compare results and runtime with the same inputs.

**Reasoning and example:** A report issues one short SELECT for each of 5,000 items. I try reading the required rows together and compare call counts, rows transferred and total time. I verify missing items, duplicate keys and permissions before accepting the change.

If the trace shows most time in ABAP, a lock wait or a remote call, a database index will do little. I use database-side processing when it actually reduces work or data transfer and compare memory use as well.

**Avoid this mistake:** A query that is fast on ten development rows may be unsuitable for millions of production rows or a different key distribution.

**Read and verify this answer:**

- [SAP ABAP SQL examples and semantics](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md) - Check what the query returns and measure it in the target system before choosing a performance change.
- [SAP HANA secondary indexes](https://help.sap.com/docs/hana-cloud-database/sap-hana-cloud-sap-hana-database-performance-guide-for-developers/3441acf7dcf64e169ba94121acaf2350.html) - Check what the query returns and measure it in the target system before choosing a performance change.

<details>
<summary>Visual: Performance diagnosis</summary>

![Performance diagnosis](../visuals/classic-performance-instruments.svg)

Inspect database work, ABAP computation, transferred volume, and repeated calls as different possible causes. Choose the trace and change based on evidence.

**Explain it:** Is the largest cost one slow statement, many cheap statements, ABAP processing, or transfer volume?

**Limit:** No percentages or speedups are measured here. These cost categories can overlap; do not sum overlapping trace durations. Available tools differ between classic and cloud editions.

</details>

## SQL-10 Which tools help locate ABAP, database, and memory performance problems?

**Level:** Advanced

**Short answer:** Where available, I use ST03N or STAD to find expensive requests, SAT for ABAP runtime and ST05 for SQL. ST12 combines traces. SQLM shows cumulative SQL costs. For memory issues I start with ST22 and compare Memory Inspector snapshots.

**Reasoning and example:** A query taking 2 ms runs 5,000 times. Its total is about 10 seconds, more than a single 2-second query. I compare counts, total time and transferred rows, then inspect the database plan for expensive joins, sorts and intermediate results.

For a memory dump, I compare snapshots at the same processing stage and look for growing tables or retained objects. Where supported, SWLT combines SQL Monitor data and static findings. I limit trace scope, duration and access.

In ABAP Cloud I check available ADT profilers and monitoring apps. In SAP BTP ABAP environment an administrator can use Capture Request Statistics to start SQL tracing and Technical Monitoring Cockpit to analyze it, subject to release and role.

**Avoid this mistake:** A database plan explains execution inside the database. For memory retained by ABAP objects, inspect the ABAP session.

**Read and verify this answer:**

- [SAP analyzing SQL statements in ADT](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/analyzing-sql-statements) - Cloud-tool reference for SQL investigation; classic ST05/SAT access depends on the target landscape.
- [SAP BTP ABAP environment: tracing SQL activities](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/tracing-sql-activities-for-administrators) - Cloud tool entry points and administrator role requirements.
- [SAP SQL Monitor](https://help.sap.com/docs/SAP_NETWEAVER_740/a24970c68fcf4770a64bf9a78e3719e2/f1be2e59f44d448180703d6a497ec1e2.html) - Understand workload collection and monitoring overhead.
- [SAP Memory Inspector concepts](https://help.sap.com/docs/ABAP_PLATFORM_NEW/ba879a6e2ea04d9bb94c7ccd7cdac446/8884fb5269d34838a1f119b41dcdbc57.html) - Snapshots describe retained memory of the ABAP internal session.
- [SAP analysis tools overview](https://help.sap.com/docs/SUPPORT_CONTENT/srm/3362937177.html?locale=en-US&q=SLG1&state=PRODUCTION&version=1.0) - Classic tools apply only where available and authorized.

<details>
<summary>Visual: Performance diagnosis</summary>

![Performance diagnosis](../visuals/classic-performance-instruments.svg)

Inspect database work, ABAP computation, transferred volume, and repeated calls as different possible causes. Choose the trace and change based on evidence.

**Explain it:** Is the largest cost one slow statement, many cheap statements, ABAP processing, or transfer volume?

**Limit:** No percentages or speedups are measured here. These cost categories can overlap; do not sum overlapping trace durations. Available tools differ between classic and cloud editions.

</details>

## SQL-11 Does SAP HANA remove the need for indexes and performance tuning?

**Level:** Advanced

**Short answer:** HANA can scan compressed columns efficiently, but large joins and repeated lookups can still be expensive. A secondary index may help highly selective reads. I compare the measured gain with the extra memory and write costs.

**Reasoning and example:** A service repeatedly finds five records among millions using the same fields. I inspect the execution plan and compare read times with and without a supported index. I also measure insert and update costs for that workload.

A report reading most of a column may gain little from the same index. The access path can change as the data distribution changes, so I test representative inputs.

**Avoid this mistake:** A primary key enforces uniqueness. It does not promise a clustered storage layout or a query result order. Use ORDER BY when the order matters.

**Read and verify this answer:**

- [SAP HANA secondary indexes](https://help.sap.com/docs/hana-cloud-database/sap-hana-cloud-sap-hana-database-performance-guide-for-developers/3441acf7dcf64e169ba94121acaf2350.html) - Check what the query returns and measure it in the target system before choosing a performance change.

<details>
<summary>Visual: Performance diagnosis</summary>

![Performance diagnosis](../visuals/classic-performance-instruments.svg)

Inspect database work, ABAP computation, transferred volume, and repeated calls as different possible causes. Choose the trace and change based on evidence.

**Explain it:** Is the largest cost one slow statement, many cheap statements, ABAP processing, or transfer volume?

**Limit:** No percentages or speedups are measured here. These cost categories can overlap; do not sum overlapping trace durations. Available tools differ between classic and cloud editions.

</details>

## SQL-12 When is table buffering appropriate?

**Level:** Advanced

**Short answer:** I consider buffering for data that is read often and changes rarely, such as small configuration tables. I check the buffering mode and actual SELECT statements. Reads that require immediate consistency across application servers are poor candidates.

**Reasoning and example:** A report reads one configuration row per document. Single-record buffering can help when each read uses the complete key. A join may bypass that buffer, so I check the actual access path.

A constantly changing order status has different requirements. Another application server can still hold an older value. I test how quickly a change becomes visible and whether the business decision can tolerate that delay.

**Avoid this mistake:** The ABAP table buffer, HANA caches and an internal table in one ABAP session have different scopes and lifetimes.

**Read and verify this answer:**

- [SAP table buffering and synchronization](https://help.sap.com/saphelp_gbt10/helpdata/EN/44/ed4afdc85b67d6e10000000a155369/content.htm?no_cache=true) - Explains application-server buffers, loading and synchronization. Check target-release buffering eligibility and statement behavior.

<details>
<summary>Visual: Performance diagnosis</summary>

![Performance diagnosis](../visuals/classic-performance-instruments.svg)

Inspect database work, ABAP computation, transferred volume, and repeated calls as different possible causes. Choose the trace and change based on evidence.

**Explain it:** Is the largest cost one slow statement, many cheap statements, ABAP processing, or transfer volume?

**Limit:** No percentages or speedups are measured here. These cost categories can overlap; do not sum overlapping trace durations. Available tools differ between classic and cloud editions.

</details>

## SQL-13 What are normalization and denormalization, and how do they affect ABAP design?

**Level:** Core

**Short answer:** Normalization separates facts by their dependencies so a change can be made in one place. Denormalization stores extra copies or calculated values to simplify reads. I use it for a measured need and define how updates keep those values consistent.

**Reasoning and example:** A customer's current address belongs with the customer. Copying it into every order makes updates risky. An invoice may need the address on its issue date. That historical address is a separate fact and should not change when the customer moves.

In first normal form each field holds one value. In second normal form every non-key attribute depends on the whole of each candidate key. Third normal form also rules out indirect dependencies such as storing a department name against an employee solely because the employee has a department ID.

A stored total is a deliberate duplicate of a calculation. I define which updates recalculate it, how to detect drift and how to rebuild it.

**Avoid this mistake:** A historical snapshot and a cached current value have different update rules. Clarify which one the business needs.

**Read and verify this answer:**

- [SAP ABAP SQL examples and semantics](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md) - Check what the query returns and measure it in the target system before choosing a performance change.

## SQL-14 When is AMDP justified, and what risks must you address?

**Level:** Advanced

**Short answer:** I consider AMDP for a HANA calculation that supported ABAP SQL or CDS cannot express well, or when profiling shows a clear gain. I check client isolation, authorizations, dependencies and release restrictions. The team must be able to test and maintain SQLScript.

**Reasoning and example:** An allocation calculation moves a large data set between ABAP and HANA several times. I compare a database-side implementation against the simplest supported alternative, measuring end-to-end time and checking equal results for empty inputs, edge cases and normal volumes.

Direct reads of underlying tables do not inherit another CDS entity's DCL. I check access separately and keep transaction control with the caller. AMDP does not allow an independent COMMIT or ROLLBACK.

ABAP for Cloud Development requires read-only, client-safe AMDP methods and permitted dependencies. Standard ABAP allows broader procedure capabilities. CDS table functions remain read-only.

**Avoid this mistake:** A faster database step can still leave the complete request slower. Measure the full call, including data transfer.

**Read and verify this answer:**

- [SAP AMDP use and selection guidance](https://help.sap.com/docs/abap-cloud/abap-integration-connectivity/example-amdp-procedure-implementations) - Check what the query returns and measure it in the target system before choosing a performance change.
- [SAP: AMDP language versions and restrictions](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/12_AMDP.md) - Distinguish Standard ABAP from ABAP for Cloud Development.

## SQL-15 AMDP procedure or CDS table function: what is the difference, and when would you use each?

**Level:** Advanced

**Short answer:** I call an AMDP procedure as an ABAP method with parameters. A CDS table function exposes a read-only result that ABAP SQL or another CDS entity can query. An AMDP database function implements it. The choice depends on how callers need the result.

**Reasoning and example:** A report passes rows for cost allocation and receives calculated rows back. A procedure fits that call. If several consumers need to filter or join the calculated rows in their own queries, a CDS table function is a better fit.

A procedure takes VALUE parameters declared as IMPORTING, EXPORTING or CHANGING, with no RETURNING. DEFINE TABLE FUNCTION specifies input parameters and result columns. A public static FOR TABLE FUNCTION method implements it with BY DATABASE FUNCTION and OPTIONS READ-ONLY. Consumers use SELECT on the CDS entity.

AMDP also supports functions for use by other AMDP methods. In ABAP for Cloud Development procedures must be read-only and client-safe with permitted dependencies. Standard ABAP has broader procedure options. Independent commits are forbidden.

The code examples separate the contracts. A procedure adds 40 and 60, while a CDS table function filters rows by an amount threshold. For simple calculations like these I would normally start with ABAP SQL or CDS.

**Avoid this mistake:** READ-ONLY restricts database changes. It does not replace authorization or client isolation. Query the CDS table function through its entity instead of calling its implementation directly.

**Read and verify this answer:**

- [SAP: AMDP procedures, functions and ABAP Cloud restrictions](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/12_AMDP.md) - Compare procedure parameters, table-function variants and client-safety requirements for the target release.
- [SAP: CDS table functions](https://help.sap.com/docs/ABAP_PLATFORM_NEW/67e4075c942e43d4a9f6f891a8dafcf4/ed4c5fc6d3fd43ebb355f12aa1e73757.html) - The CDS contract defines the returned columns; the AMDP database function implements the query.

## SQL-16 What do window functions do in ABAP SQL, and when are they useful?

**Level:** Core

**Short answer:** A window function calculates a total, rank or other value across related rows while keeping each row visible. OVER defines the window. PARTITION BY separates groups, ORDER BY inside OVER sets the calculation order, and a frame can limit which rows contribute.

**Reasoning and example:** A customer buys 100, 100 and 50 units. SUM( quantity ) OVER( PARTITION BY customer_id ) shows 250 beside each row. GROUP BY customer_id would return one total row. A running ROWS frame from the first sale to the current sale, ordered by unique sale ID, gives 100, 200, 250.

Ranking quantities descending gives RANK values 1, 1, 3 and DENSE_RANK values 1, 1, 2. Add sale_id to make ROW_NUMBER deterministic for ties. Keep it out of RANK if equal quantities should share a rank. The outer ORDER BY controls display order.

WHERE filters before the calculation. To filter the calculated ranks, use a supported outer query or common table expression (CTE). Check release support separately for ABAP SQL and CDS, and measure the cost of sorting large partitions.

**Avoid this mistake:** For a running total, state both the row order and frame. For a grouped summary, check whether you need one row per group or all detail rows.

**Read and verify this answer:**

- [SAP ABAP SQL: window expressions and worked examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md#window-expressions) - ABAP SQL syntax; check the supported functions and additions in your target release.
- [SAP ABAP Keyword Documentation: window functions](https://help.sap.com/docs/abap-cloud/abap-keyword/window-function) - Use the ABAP SQL documentation, not a HANA SQLScript syntax assumption.

## SQL-17 A large report still runs out of memory with PACKAGE SIZE. What do you check?

**Level:** Advanced

**Short answer:** PACKAGE SIZE limits the rows passed to the target per iteration. Total memory can still grow through retained tables, copies, logs or references. With FOR ALL ENTRIES the system can collect the entire result internally before handing it over in packages.

**Reasoning and example:** I read 1,000 rows at a time and append every package to lt_all. After 1,000 full packages I still hold one million rows. I process each package with INTO TABLE and retain only the needed aggregate or stream the output. APPENDING TABLE keeps prior rows.

I inspect the dump in ST22 where available and compare ABAP memory snapshots before and after the same processing step. A database execution plan helps diagnose large database intermediates separately. Then I reduce columns, rows and retained copies and measure peak memory again.

A COMMIT during a SELECT loop can close its cursor. If each chunk needs a commit, I design separate restartable reads with a stable continuation key and explicit consistency rules.

**Avoid this mistake:** Measure peak memory after several packages. A small input package can feed an unbounded output table.

**Read and verify this answer:**

- [SAP ABAP SQL: SELECT INTO and PACKAGE SIZE](https://help.sap.com/docs/abap-cloud/abap-keyword/select-into-appending) - Read the PACKAGE SIZE restrictions, including FOR ALL ENTRIES and INTO versus APPENDING.
- [SAP Memory Inspector: compare memory snapshots](https://help.sap.com/docs/ABAP_PLATFORM_NEW/ba879a6e2ea04d9bb94c7ccd7cdac446/49255f4629ac16b7e10000000a42189d.html?version=latest) - Inspect retained ABAP memory in comparable program phases; tool availability depends on the environment.
- [SAP ABAP COMMIT WORK and open cursors](https://help.sap.com/doc/abapdocu_752_index_htm/7.52/en-US/abapcommit.htm?file=abapcommit.htm%2F1000) - COMMIT WORK closes database cursors; a later fetch from that cursor can fail.

## Official references

- [SAP ABAP SQL examples and semantics](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md)
- [SAP FOR ALL ENTRIES selection semantics](https://help.sap.com/saphelp_em900/helpdata/en/fc/eb3a1f358411d1829f0000e829fbfe/content.htm)
- [SAP HANA secondary indexes](https://help.sap.com/docs/hana-cloud-database/sap-hana-cloud-sap-hana-database-performance-guide-for-developers/3441acf7dcf64e169ba94121acaf2350.html)
- [SAP AMDP use and selection guidance](https://help.sap.com/docs/abap-cloud/abap-integration-connectivity/example-amdp-procedure-implementations)
- [SAP analyzing SQL statements in ADT](https://help.sap.com/docs/abap-cloud/abap-development-tools-user-guide/analyzing-sql-statements)
