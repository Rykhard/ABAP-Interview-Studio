# Senior CDS, query contracts and security

Trace what a service user can read or change. Verify row identity, filter handling, totals, paging and authorization through the actual consumer.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## MODEL-01 A new consumption entity exposes orders outside the user's sales organization. The base CDS has DCL. What do you investigate?

**Level:** Senior

**Short answer:** Find the entity the service actually reads. A base CDS access rule does not automatically protect the views above it. Define DCL for the exposed entity or explicitly inherit suitable conditions and map the fields. Test navigation and direct access with restricted users.

**Reasoning and example:** A user may see orders only in sales organization A. Create comparable orders in A and B. Compare the base read, the exposed projection and association navigation to find where B becomes visible.

Test counts, value helps and alternative services. A hidden key or count can still disclose information. Retest permitted access and check RAP update and action authorization separately.

**Avoid this mistake:** A UI filter or @AccessControl.authorizationCheck: #CHECK alone cannot create a missing DCL rule.

**Interviewer follow-ups:**

- Which entry point actually evaluated DCL?
- How would a field rename affect inherited restrictions?

**Strong answer criteria:**

- Traces the exposed read path
- Defines restrictions at the correct boundary
- Tests negative and positive identities

**Verification evidence:** Capture the real service responses for two organizational scopes, including navigation and counts.

**Read and verify this answer:**

- [SAP Learning: authority checks and DCL](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.

<details>
<summary>Visual: CDS security boundaries</summary>

![CDS security boundaries](../visuals/cds-security-boundaries.svg)

Review security where consumers enter the model, rather than assuming that lower layers protect every upper view.

**Explain it:** Which two tests prove that an exposed service rejects unauthorized access?

**Limit:** Authorization behavior depends on the access path and supported DCL inheritance mechanisms.

</details>

## MODEL-02 An approver may update orders in organization A. Is checking the current instance sufficient to authorize a move to B?

**Level:** Senior

**Short answer:** Checking A alone can let an unauthorized move slip through. Instance authorization sees the current order in A. Check the proposed organization B in an update precheck before buffering the change. Check creation and internal changes separately.

**Reasoning and example:** An approver may correct the delivery date in A. The same user submits Organization = B. The first edit is allowed, but the second must be rejected if the user lacks permission for B.

Test missing and initial values, mixed requests and a determination that derives the organization. Preserve authorization on the public operation even if it uses IN LOCAL MODE internally. Creation needs its own checks because there is no existing order.

**Avoid this mistake:** An existing-instance check cannot decide whether every proposed change is permitted.

**Interviewer follow-ups:**

- What is checked for creation?
- What happens if a determination changes the organization?

**Strong answer criteria:**

- Separates current and proposed state
- Checks the public mutation boundary
- Considers derived and bulk changes

**Verification evidence:** Demonstrate a rejected cross-scope update through the actual service with no unauthorized persisted change.

**Read and verify this answer:**

- [SAP RAP authorization control](https://help.sap.com/docs/abap-cloud/abap-rap/authorization-control) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.
- [RAP instance authorization](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-instance-authorization) - Which state the authorization handler can access during a modification.

<details>
<summary>Visual: Identity, authorization and feature control</summary>

![Identity, authorization and feature control](../visuals/security-three-gates.svg)

Treat identity, business permission and contextual availability as separate checks.

**Explain it:** If Submit is disabled in Fiori, what happens when someone calls the service directly?

**Limit:** Static operation characteristics differ from dynamic instance/global feature checks.

</details>

<details>
<summary>Visual: Existing and proposed state authorization</summary>

![Existing and proposed state authorization](../visuals/senior-proposed-state-authorization.svg)

Editing the current A instance and moving it into B are different authorization decisions. Partial input must be interpreted with existing state without treating omitted fields as explicit clears.

**Explain it:** Which state does each check inspect, and what happens if a determination changes the target scope?

**Limit:** A policy example, not a universal company-code rule. Implement through the target RAP scenario's supported hooks; prechecks do not replace the complete authorization model.

</details>

## MODEL-03 A custom query returns only authorized rows but an unrestricted total count. Is it secure?

**Level:** Senior

**Short answer:** No. Use the same access rules and filters for rows, counts and supported aggregates. Count the permitted matches before paging, including for count-only requests. A custom provider must enforce these restrictions for remote and manually assembled data too.

**Reasoning and example:** Only five of 900 orders are visible to the user. Returning five rows with a total of 900 reveals the existence of hidden orders. The filtered total must be five, even when the page contains just two.

Test a user with no access and repeat with navigation, aggregation and count-only requests. If the provider cannot enforce the required restriction, reject the unsupported request explicitly.

**Avoid this mistake:** Filtering the displayed page alone can leave totals and existence checks exposed.

**Interviewer follow-ups:**

- How do you handle count-only requests?
- What if the remote API cannot apply your authorization predicate?

**Strong answer criteria:**

- Uses one authorized result definition
- Protects count and aggregates
- Rejects unsupported semantics explicitly

**Verification evidence:** Use restricted identities and compare authorized data, count and aggregate responses over the same fixture.

**Read and verify this answer:**

- [SAP: Requesting and Setting Data or Count](https://help.sap.com/docs/abap-cloud/abap-rap/requesting-and-setting-data-or-count-in-unmanaged-query) - Handle requests for rows and requests for a count independently. Apply the same permissions and filters to both, and test a request that asks only for the count.

<details>
<summary>Visual: Filtering, paging and total count</summary>

![Filtering, paging and total count](../visuals/query-page-count.svg)

Count and paging answer different questions. Stable ordering matters when the client requests successive pages.

**Explain it:** For this example, what count belongs beside a page of five records?

**Limit:** Provider-side execution order may be optimized while preserving request semantics.

</details>

<details>
<summary>Visual: Secure custom-query filtering, count, and page</summary>

![Secure custom-query filtering, count, and page](../visuals/senior-query-secure-pipeline.svg)

The same authorized logical set contains IDs 2, 4, and 6. Counting it returns three; skipping one and taking two returns IDs 4 and 6 without revealing hidden B rows.

**Explain it:** What should a count-only request return, and what should happen if the filter cannot be represented safely?

**Limit:** The drawing specifies semantics, not a mandatory physical execution plan. A remote/custom provider must preserve equivalent authorization, filtering, count, and ordering behavior.

</details>

## MODEL-04 A query-provider filter cannot be converted to simple ranges. A developer catches the exception and returns everything. What is the correction?

**Level:** Senior

**Short answer:** Preserve the complete filter, including AND and OR grouping, using a supported representation. If a faithful translation is impossible, reject the request explicitly. Enforce mandatory access rules independently of user filters, including when parsing fails.

**Reasoning and example:** The user wants (region A and amount above 100) or (region B and urgent). Separate lists of regions and amounts lose the relationship. An urgent B order for 50 must still match, while a nonurgent B order for 200 must not.

If get_as_ranges cannot represent the expression, check the supported filter tree or a safe target-specific translation. Validate field names and values. Test unsupported functions and confirm no error path broadens the result.

**Avoid this mistake:** Never replace a failed filter conversion with an unrestricted read.

**Interviewer follow-ups:**

- Can the backend express the same predicate?
- How do mandatory authorization filters survive translation failure?

**Strong answer criteria:**

- Preserves AND/OR grouping
- Keeps mandatory access rules in force
- Clearly rejects unsupported requests

**Verification evidence:** Compare expected row sets for nested filters and prove failure never broadens authorized access.

**Read and verify this answer:**

- [SAP: Implementing Filtering in an Unmanaged Query](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-filtering-in-unmanaged-query) - Check which filter expressions can be translated correctly. An unsupported filter must not cause the provider to drop the requested filter or required access restrictions.

<details>
<summary>Visual: Filtering, paging and total count</summary>

![Filtering, paging and total count](../visuals/query-page-count.svg)

Count and paging answer different questions. Stable ordering matters when the client requests successive pages.

**Explain it:** For this example, what count belongs beside a page of five records?

**Limit:** Provider-side execution order may be optimized while preserving request semantics.

</details>

<details>
<summary>Visual: Secure custom-query filtering, count, and page</summary>

![Secure custom-query filtering, count, and page](../visuals/senior-query-secure-pipeline.svg)

The same authorized logical set contains IDs 2, 4, and 6. Counting it returns three; skipping one and taking two returns IDs 4 and 6 without revealing hidden B rows.

**Explain it:** What should a count-only request return, and what should happen if the filter cannot be represented safely?

**Limit:** The drawing specifies semantics, not a mandatory physical execution plan. A remote/custom provider must preserve equivalent authorization, filtering, count, and ordering behavior.

</details>

## MODEL-05 A paged custom entity repeats some rows after an insertion. How would you make the contract predictable?

**Level:** Senior

**Short answer:** Use a deterministic order with a unique tie-breaker. Offset pages can still shift when rows change. Agree whether a live list is sufficient or a reproducible snapshot is required. Choose a supported continuation or snapshot mechanism with the needed guarantees.

**Reasoning and example:** Page one shows orders 10 and 20. Insert order 15 before fetching the next page. Skipping two now returns 20 again. A unique sort resolved ties, but the offset changed.

Test descending order, equal dates, inserts, deletes, empty pages and count changes. A continuation token can help with navigation. Verify separately whether it preserves a consistent snapshot for a full export.

**Avoid this mistake:** ORDER BY does not freeze a changing data set across requests.

**Interviewer follow-ups:**

- What is the tie-breaker?
- Does the use case require a snapshot or just stable ordering?

**Strong answer criteria:**

- Separates ordering from consistency
- Chooses a contract for concurrent changes
- Tests page boundaries with duplicate sort values

**Verification evidence:** Run successive requests while inserting and deleting records and verify the documented paging behavior.

**Read and verify this answer:**

- [SAP: Interface IF_RAP_QUERY_PAGING](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/c9e191cc92e54ca2bfec677037780c03.html?locale=en-us) - Check offset, zero rows requested, and PAGE_SIZE_UNLIMITED separately. This interface does not by itself freeze the dataset across several requests.

<details>
<summary>Visual: Filtering, paging and total count</summary>

![Filtering, paging and total count](../visuals/query-page-count.svg)

Count and paging answer different questions. Stable ordering matters when the client requests successive pages.

**Explain it:** For this example, what count belongs beside a page of five records?

**Limit:** Provider-side execution order may be optimized while preserving request semantics.

</details>

<details>
<summary>Visual: Secure custom-query filtering, count, and page</summary>

![Secure custom-query filtering, count, and page](../visuals/senior-query-secure-pipeline.svg)

The same authorized logical set contains IDs 2, 4, and 6. Counting it returns three; skipping one and taking two returns IDs 4 and 6 without revealing hidden B rows.

**Explain it:** What should a count-only request return, and what should happen if the filter cannot be represented safely?

**Limit:** The drawing specifies semantics, not a mandatory physical execution plan. A remote/custom provider must preserve equivalent authorization, filtering, count, and ordering behavior.

</details>

## MODEL-06 Adding a language-dependent text association doubles order totals. Would DISTINCT be a good fix?

**Level:** Senior

**Short answer:** First determine what one row represents. Fix the text association so only the intended language and validity interval match, or separate text lookup from aggregation. DISTINCT may discard legitimate rows or leave an inflated total.

**Reasoning and example:** An order for 100 EUR matches two language texts, so SUM returns 200 EUR. Restrict the match to one valid translation and verify the consumer now shows 100 EUR.

Test missing translations and overlapping validity intervals. If several rows are legitimate, choose a separate aggregation level. Verify both the detailed rows and the total.

**Avoid this mistake:** A false to-one cardinality can mislead the optimizer. It cannot remove duplicates.

**Interviewer follow-ups:**

- What should one result row represent?
- Which condition ensures that only one related row matches?

**Strong answer criteria:**

- Defines what one result row means
- Checks how many related rows actually match
- Verifies totals in the consuming query

**Verification evidence:** Show expected rows and totals for multiple texts, missing texts and overlapping validity intervals.

**Read and verify this answer:**

- [SAP CDS modeling course](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.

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

## MODEL-07 A CDS report sums 100 EUR and 100 USD into 200. What should the model and service do?

**Level:** Senior

**Short answer:** Return separate totals by currency or convert to an agreed reporting currency before adding. Define the rate type, date and rounding rule. Preserve the CDS links from amounts to currencies and quantities to units. These annotations do not perform conversion.

**Reasoning and example:** At an illustrative rate of 0.90 EUR per USD, 100 USD becomes 90 EUR. Combined with 100 EUR the result is 190 EUR. If the report requires original currencies, show the two original totals separately.

Test missing rates and check whether rounding occurs per line or after aggregation. Keep source amounts for reconciliation. Apply the same unit discipline to quantities.

**Avoid this mistake:** A missing rate must not silently turn an amount into zero or a value in the wrong currency.

**Interviewer follow-ups:**

- Which date determines the rate?
- At which stage is rounding applied?

**Strong answer criteria:**

- Keeps amounts and quantities linked to their currency or unit
- Explains the agreed conversion rules
- Reconciles rounded results with original values

**Verification evidence:** Compare expected totals for same-currency, mixed-currency and missing-rate fixtures.

**Read and verify this answer:**

- [SAP: CDS unit and currency conversion functions](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/cds-ddl-cds-view-entity-unit-and-currency-conversion-functions) - Check exchange rate date, rounding, error handling and the difference between currency and unit conversions.

<details>
<summary>Visual: Calculation placement and query semantics</summary>

![Calculation placement and query semantics](../visuals/rap-query-calculation-placement.svg)

Use the requirement to decide where a value must exist before filtering, ordering or aggregation.

**Explain it:** Why can a correct calculation still yield a wrong page of results?

**Limit:** Architecture alternatives, not a promise that all listed options are supported by each projection/custom provider.

</details>

## MODEL-08 A transactional projection needs a calculated field that its provider contract does not permit. How do you redesign it?

**Level:** Senior

**Short answer:** Check the projection's provider contract and target release. Put the expression in an eligible underlying view or a separate read model. Use a virtual element only if it supports the required query behavior. Preserve the transactional key, permissions and update mapping.

**Reasoning and example:** The UI must filter all orders by risk band. Computing it in ABAP after selecting one page cannot filter the entire list. Consider a database expression or a stored value with defined recalculation rules.

Test read, filter, sort and update through the intended binding. Verify recalculation when source data changes and ensure the result still identifies the correct business object.

**Avoid this mistake:** A field visible in preview may still lack server-side filtering or sorting.

**Interviewer follow-ups:**

- Does the field participate in filtering or ordering?
- Who owns recalculation when source data changes?

**Strong answer criteria:**

- Checks what the projection allows
- Preserves correct object identity
- Supports the filtering and sorting the consumer needs

**Verification evidence:** Exercise read, filter, order and update against the intended binding on the target release.

**Read and verify this answer:**

- [SAP CDS modeling course](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.

<details>
<summary>Visual: RAP contract stack</summary>

![RAP contract stack](../visuals/rap-contract-stack.svg)

Read from the client down to storage, then explain what each artifact contributes.

**Explain it:** Where would you restrict the exposed operation set?

**Limit:** Conceptual layers; the exact artifact set depends on the scenario and release.

</details>

<details>
<summary>Visual: Calculation placement and query semantics</summary>

![Calculation placement and query semantics](../visuals/rap-query-calculation-placement.svg)

Use the requirement to decide where a value must exist before filtering, ordering or aggregation.

**Explain it:** Why can a correct calculation still yield a wrong page of results?

**Limit:** Architecture alternatives, not a promise that all listed options are supported by each projection/custom provider.

</details>

## MODEL-09 The business wants to sort a million-row list by a virtual element computed through a remote call. What would you propose?

**Level:** Senior

**Short answer:** Global sorting must happen before paging. Consider a stored, regularly refreshed score or a supported database calculation. If neither is feasible, agree on a bounded list or display-only enrichment. Measure calls and latency at realistic volume.

**Reasoning and example:** A remote source supplies one risk score per customer. Batch-refresh those scores into a local read model if allowed, then join and sort orders by score before selecting the page. Display the refresh time.

Agree how old a score may be and what to show during an outage. Compare request counts, transfer volume and latency for page and count queries. Enriching ten displayed rows cannot establish the leading ten scores across a million rows.

**Avoid this mistake:** A virtual element does not automatically move ABAP or remote computation to HANA.

**Interviewer follow-ups:**

- What freshness is acceptable?
- How many remote calls occur for one page and its count?

**Strong answer criteria:**

- Identifies unsupported query operations
- Controls remote-call volume
- Makes freshness and failure explicit

**Verification evidence:** Measure request count, rows transferred and latency with a realistic dataset and a failing remote dependency.

**Read and verify this answer:**

- [SAP RAP: implementing sorting of virtual elements](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-sorting-of-virtual-elements) - Explains supported ways to translate sorting by a virtual element before reading the data. Check support for the projection, protocol, released interface, and actual client on the target release.

<details>
<summary>Visual: Calculation placement and query semantics</summary>

![Calculation placement and query semantics](../visuals/rap-query-calculation-placement.svg)

Use the requirement to decide where a value must exist before filtering, ordering or aggregation.

**Explain it:** Why can a correct calculation still yield a wrong page of results?

**Limit:** Architecture alternatives, not a promise that all listed options are supported by each projection/custom provider.

</details>

## MODEL-10 Two rows in a service share the declared CDS key after a join. Why is this more than a display issue?

**Level:** Senior

**Short answer:** A service key must identify one stable result row. CDS key declarations cannot enforce uniqueness after a join. Duplicate identities can misdirect navigation, caching and writes. Fix the query or the key and plan a migration if existing clients depend on it.

**Reasoning and example:** An item entity uses only OrderID as its key. Two items of the same order share a URL. An edit could target the wrong item. If the rows represent individual items, include the item ID too.

Test reads by key, navigation, caching and updates with multiple children and different read orders. Do not silently change the meaning of an existing public URL.

**Avoid this mistake:** Client-side deduplication can hide valid data and leave the underlying identity defect intact.

**Interviewer follow-ups:**

- Can the public key change compatibly?
- Is the entity a business object instance or an aggregate?

**Strong answer criteria:**

- Proves one exposed key identifies one result row
- Explains the effect on callers
- Plans how callers move to a corrected identity

**Verification evidence:** Validate uniqueness, stable canonical URLs and correct read/update targeting for multiple child records.

**Read and verify this answer:**

- [SAP CDS modeling course](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.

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

## MODEL-11 A value help reveals customer names that the order list hides. Where should the fix live?

**Level:** Senior

**Short answer:** Protect the value-help entity, text associations and navigation paths independently. Test direct search and count requests under restricted permissions. Also validate the submitted customer key when saving an order, because a client can skip the picker entirely.

**Reasoning and example:** A user cannot see another organization's orders but can search for its customers by name. Check the value-help service directly. After fixing read access, submit a forbidden customer ID in an update and verify rejection.

**Avoid this mistake:** Hiding the picker can leave its service and update path exposed.

**Interviewer follow-ups:**

- Can the entity be consumed directly?
- What checks a value submitted outside Fiori?

**Strong answer criteria:**

- Protects auxiliary data exposure
- Checks direct service access
- Validates proposed business references

**Verification evidence:** Execute denied-user searches and direct payload changes using allowed and forbidden customer keys.

**Read and verify this answer:**

- [SAP Learning: authority checks and DCL](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.

<details>
<summary>Visual: CDS security boundaries</summary>

![CDS security boundaries](../visuals/cds-security-boundaries.svg)

Review security where consumers enter the model, rather than assuming that lower layers protect every upper view.

**Explain it:** Which two tests prove that an exposed service rejects unauthorized access?

**Limit:** Authorization behavior depends on the access path and supported DCL inheritance mechanisms.

</details>

<details>
<summary>Visual: Identity, authorization and feature control</summary>

![Identity, authorization and feature control](../visuals/security-three-gates.svg)

Treat identity, business permission and contextual availability as separate checks.

**Explain it:** If Submit is disabled in Fiori, what happens when someone calls the service directly?

**Limit:** Static operation characteristics differ from dynamic instance/global feature checks.

</details>

## MODEL-12 A batch job asks to use privileged EML because normal authorization rejects it. How do you evaluate the request?

**Level:** Senior

**Short answer:** First check whether narrowly scoped job permissions suffice. PRIVILEGED EML requires support in the provider's behavior definition. Review the authorization context and trusted entry points, preserve the job's intended scope and business checks, and record each repair for audit.

**Reasoning and example:** A repair job covers one sales organization. Grant access only to that scope. If privileged execution is justified, verify which checks the provider disables, log the initiator and test that an ordinary caller cannot invoke the repair.

Check the release-specific contract for with privileged mode and its authorization contexts. Test an out-of-scope record as well as a valid repair.

**Avoid this mistake:** A technical user identifies the caller. PRIVILEGED and IN LOCAL MODE have distinct RAP contracts.

**Interviewer follow-ups:**

- Which authorization context is disabled?
- Why cannot ordinary scoped authorization satisfy the requirement?

**Strong answer criteria:**

- Requires the provider to support the requested privilege
- Limits who can call the trusted operation
- Keeps business checks and an audit trail

**Verification evidence:** Review privilege configuration and demonstrate allowed repair plus rejected unauthorized invocation.

**Read and verify this answer:**

- [SAP EML local and privileged modes](https://help.sap.com/docs/abap-cloud/abap-rap/entity-manipulation-language-eml) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.
- [SAP ABAP keyword documentation on PRIVILEGED](https://help.sap.com/docs/abap-cloud/abap-keyword/abap-eml-privileged) - Check the business object's privilege configuration.

<details>
<summary>Visual: Identity, authorization and feature control</summary>

![Identity, authorization and feature control](../visuals/security-three-gates.svg)

Treat identity, business permission and contextual availability as separate checks.

**Explain it:** If Submit is disabled in Fiori, what happens when someone calls the service directly?

**Limit:** Static operation characteristics differ from dynamic instance/global feature checks.

</details>

## MODEL-13 A developer uses IN LOCAL MODE in a helper to avoid feature checks. What makes the helper safe or unsafe?

**Level:** Senior

**Short answer:** Trace every public call into the helper. IN LOCAL MODE is for permitted internal work in the object's behavior pool. Identify which checks it skips, authorize the public operation and ensure the caller cannot inject values intended to be derived internally.

**Reasoning and example:** A determination calculates a read-only total from the items. An internal EML update can set that total. A public action passing a caller-supplied Total into the same helper could let a user override it.

Test attempts to supply a protected value. Local mode keeps the current transaction rules. Review cross-object associations separately. On supported releases, an association target with a privileged context can be accessed in privileged mode when the source uses local mode.

**Avoid this mistake:** Local mode cannot replace the authorization checks required at the public entry point.

**Interviewer follow-ups:**

- Which controls does this specific operation bypass?
- Can a caller influence the supposedly derived values?

**Strong answer criteria:**

- Traces user input to the internal update
- Limits internal changes to their intended purpose
- Distinguishes own-object and other-object calls

**Verification evidence:** Use adversarial action inputs and verify that only approved derivations reach readonly or protected fields.

**Read and verify this answer:**

- [SAP EML local and privileged modes](https://help.sap.com/docs/abap-cloud/abap-rap/entity-manipulation-language-eml) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.
- [SAP RAP cross-BO associations](https://help.sap.com/docs/abap-cloud/abap-rap/cross-bo-transactional-enablement-and-orchestration) - Verify whether the target has a privileged context and check release support.

<details>
<summary>Visual: Identity, authorization and feature control</summary>

![Identity, authorization and feature control](../visuals/security-three-gates.svg)

Treat identity, business permission and contextual availability as separate checks.

**Explain it:** If Submit is disabled in Fiori, what happens when someone calls the service directly?

**Limit:** Static operation characteristics differ from dynamic instance/global feature checks.

</details>

<details>
<summary>Visual: Existing and proposed state authorization</summary>

![Existing and proposed state authorization](../visuals/senior-proposed-state-authorization.svg)

Editing the current A instance and moving it into B are different authorization decisions. Partial input must be interpreted with existing state without treating omitted fields as explicit clears.

**Explain it:** Which state does each check inspect, and what happens if a determination changes the target scope?

**Limit:** A policy example, not a universal company-code rule. Implement through the target RAP scenario's supported hooks; prechecks do not replace the complete authorization model.

</details>

## MODEL-14 A CDS unit test passes, but the same entity leaks data for a restricted user. What may the test be missing?

**Level:** Senior

**Short answer:** Check whether the test environment activates DCL and supplies meaningful authorization data. A test double can isolate a join from access control. Add positive and negative permission cases, then test the deployed service with restricted identities.

**Reasoning and example:** A join test expects three orders. One belongs to A and two to B. Repeat with access only to A, only to B and to neither. Expect one, two and zero rows respectively.

Inspect which entity the service reads and which identity the binding passes on. Confirm that legitimate access still works. Record the isolated query test and the deployed service result separately.

**Avoid this mistake:** Correct joins do not establish that deployed authorization works.

**Interviewer follow-ups:**

- Is DCL enabled in the test environment?
- Which real identity is used by the service?

**Strong answer criteria:**

- Inspects double behavior
- Adds denied and scoped authorization cases
- Separates unit and deployed evidence

**Verification evidence:** Show the test configuration and the service results for a restricted user. Confirm each independently.

**Read and verify this answer:**

- [SAP CDS access-control tests](https://help.sap.com/docs/abap-cloud/abap-development-tools-for-visual-studio-code/writing-test-for-cds-entity-with-access-control) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.

<details>
<summary>Visual: CDS security boundaries</summary>

![CDS security boundaries](../visuals/cds-security-boundaries.svg)

Review security where consumers enter the model, rather than assuming that lower layers protect every upper view.

**Explain it:** Which two tests prove that an exposed service rejects unauthorized access?

**Limit:** Authorization behavior depends on the access path and supported DCL inheritance mechanisms.

</details>

<details>
<summary>Visual: Real behavior under test and dependency doubles</summary>

![Real behavior under test and dependency doubles](../visuals/senior-real-cut-evidence.svg)

Two deliberately different inputs exercise the real Submit rule while a separate limit-provider dependency is controlled. Assertions inspect state and response identity, not only execution coverage.

**Explain it:** If the account-assignment rejection is removed, which test fails? What evidence remains missing after these tests pass?

**Limit:** The fixture is conceptual and not an executed ABAP Unit result. Framework double support and persistence setup depend on the target release and test boundary.

</details>

## MODEL-15 An integration user can access all tenants or clients through a custom read provider. What boundaries must be reviewed?

**Level:** Senior

**Short answer:** Check tenant isolation, ABAP client handling, business permissions and the remote identity separately. Derive the permitted scope from trusted runtime configuration. Reject unauthorized selectors before the remote request. Local CDS access rules do not automatically filter a remote response.

**Reasoning and example:** Two tenants each have document 100. A provider forwards an unchecked tenant parameter over a connection with broad permissions. Both responses contain 100, but the wrong customer's data may have been returned.

Verify the selected destination, downstream identity and actual document content for each customer. Check communication settings without copying credentials into logs or test reports.

**Avoid this mistake:** A client column, destination name or successful login alone cannot prove tenant isolation.

**Interviewer follow-ups:**

- Who controls the remote tenant selector?
- Which identity does the remote system evaluate?

**Strong answer criteria:**

- Separates technical and business scope
- Constrains untrusted selectors
- Checks end-to-end identity propagation

**Verification evidence:** Run cross-scope negative tests and review the permitted communication configuration without exposing secrets.

**Read and verify this answer:**

- [SAP RAP authorization control](https://help.sap.com/docs/abap-cloud/abap-rap/authorization-control) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.

## MODEL-16 A projection hides an operation, but another consumer can still call the base BO. Is hiding sufficient?

**Level:** Senior

**Short answer:** No. A projection narrows one interface. Other consumers may use a broader released interface or have access to the base object. Enforce authorization in the relevant behavior and review package access, release visibility and all supported write paths.

**Reasoning and example:** The Fiori projection omits Delete. A background cleanup job still needs it through a local interface. Give the job explicit permission and test that ordinary users cannot delete records through another route.

List consumers, operations and permitted identities. Check direct local and remote calls and verify where the decisive authorization check runs. Feature control alone cannot establish user permissions.

**Avoid this mistake:** A hidden button or omitted projection operation is only one part of access control.

**Interviewer follow-ups:**

- Which consumers are permitted to use the base contract?
- Where does the decisive permission check execute?

**Strong answer criteria:**

- Inventories alternate entry points
- Separates surface restriction from permission
- Tests local and remote consumers

**Verification evidence:** Provide a consumer/operation/identity matrix and evidence of denied mutation through each exposed path.

**Read and verify this answer:**

- [SAP BO interfaces](https://help.sap.com/docs/abap-cloud/abap-rap/business-object-interface) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.

<details>
<summary>Visual: RAP contract stack</summary>

![RAP contract stack](../visuals/rap-contract-stack.svg)

Read from the client down to storage, then explain what each artifact contributes.

**Explain it:** Where would you restrict the exposed operation set?

**Limit:** Conceptual layers; the exact artifact set depends on the scenario and release.

</details>

<details>
<summary>Visual: CDS security boundaries</summary>

![CDS security boundaries](../visuals/cds-security-boundaries.svg)

Review security where consumers enter the model, rather than assuming that lower layers protect every upper view.

**Explain it:** Which two tests prove that an exposed service rejects unauthorized access?

**Limit:** Authorization behavior depends on the access path and supported DCL inheritance mechanisms.

</details>

<details>
<summary>Visual: Identity, authorization and feature control</summary>

![Identity, authorization and feature control](../visuals/security-three-gates.svg)

Treat identity, business permission and contextual availability as separate checks.

**Explain it:** If Submit is disabled in Fiori, what happens when someone calls the service directly?

**Limit:** Static operation characteristics differ from dynamic instance/global feature checks.

</details>

<details>
<summary>Visual: Existing and proposed state authorization</summary>

![Existing and proposed state authorization](../visuals/senior-proposed-state-authorization.svg)

Editing the current A instance and moving it into B are different authorization decisions. Partial input must be interpreted with existing state without treating omitted fields as explicit clears.

**Explain it:** Which state does each check inspect, and what happens if a determination changes the target scope?

**Limit:** A policy example, not a universal company-code rule. Implement through the target RAP scenario's supported hooks; prechecks do not replace the complete authorization model.

</details>

## MODEL-17 A released entity gains a new field that is expensive and sensitive. Is an additive change automatically safe?

**Level:** Senior

**Short answer:** No. A new field may change default payloads, expose sensitive data or slow down existing calls. Check the release contract and test unchanged clients with both explicit and default field selection. Consider a separate restricted interface for costly or sensitive data.

**Reasoning and example:** An existing export selects all fields. A new personal-data field now appears in the export without a code change. If it also performs a remote lookup per row, the same request can become much slower.

Compare payloads, permissions and latency before and after the change. Include metadata-driven screens. If the field is sensitive, protect access on the server even when clients normally omit it.

**Avoid this mistake:** Existing code can still compile while access or response time changes.

**Interviewer follow-ups:**

- Does an existing broad select expose it?
- How does it affect authorization and request cost?

**Strong answer criteria:**

- Checks changes in meaning, access, and runtime cost
- Controls what existing reads expose by default
- Tests existing callers without changing them

**Verification evidence:** Compare old/new payloads, access results and latency for representative existing requests.

**Read and verify this answer:**

- [SAP BO interfaces](https://help.sap.com/docs/abap-cloud/abap-rap/business-object-interface) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.

## MODEL-18 An analytical requirement is added to a transactional BO. Would you put every aggregate into its projection?

**Level:** Senior

**Short answer:** Use a separate analytical read model when a group has a different identity from an editable record. Reuse shared business meanings and define aggregation, currency, access and freshness explicitly. Keep writes on supported transactional operations.

**Reasoning and example:** An approval app edits individual items. Management wants monthly spend by organization. A report row identifies an organization, month and currency. It has no single item key that the user could edit.

Reconcile totals with authorized source rows, including mixed currencies and late changes. Compare a live query with periodic refresh. If a delay is acceptable, define its limit and who investigates discrepancies.

**Avoid this mistake:** Source records may be editable while the aggregate remains read-only.

**Interviewer follow-ups:**

- What should one aggregate row represent?
- How do both models preserve permissions and currency meaning?

**Strong answer criteria:**

- Distinguishes editable objects from grouped results
- Reuses data meanings deliberately
- Defines freshness and reconciliation

**Verification evidence:** Reconcile grouped totals to authorized transactional fixtures and validate the intended analytical consumer.

**Read and verify this answer:**

- [SAP analytical projection modeling](https://learning.sap.com/courses/developing-analytical-models-with-cds-based-analytical-projection-views/describing-the-role-of-a-cds-analytical-projection-view) - Test the entity and service callers actually use. Include denied users, filters, and attempts to cross the allowed access boundary.

<details>
<summary>Visual: SQL join multiplication</summary>

![SQL join multiplication](../visuals/classic-sql-join-grain.svg)

Joining two order headers to three items repeats order 10's total, inflating a naive sum from EUR 180 to EUR 280. For outer joins, matching conditions in ON can preserve unmatched left rows, while right-side conditions in WHERE can remove them.

**Explain it:** What is one row of this result supposed to represent? Where should a language filter go for optional text?

**Limit:** This is an inner-join example. WHERE and ON placement must follow intended semantics; neither DISTINCT nor SUM(DISTINCT amount) repairs every incorrect join or aggregation.

</details>

<details>
<summary>Visual: Calculation placement and query semantics</summary>

![Calculation placement and query semantics](../visuals/rap-query-calculation-placement.svg)

Use the requirement to decide where a value must exist before filtering, ordering or aggregation.

**Explain it:** Why can a correct calculation still yield a wrong page of results?

**Limit:** Architecture alternatives, not a promise that all listed options are supported by each projection/custom provider.

</details>

## Official references

- [SAP RAP authorization control](https://help.sap.com/docs/abap-cloud/abap-rap/authorization-control)
- [SAP Learning: authority checks and DCL](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks)
- [SAP EML local and privileged modes](https://help.sap.com/docs/abap-cloud/abap-rap/entity-manipulation-language-eml)
- [SAP CDS access-control tests](https://help.sap.com/docs/abap-cloud/abap-development-tools-for-visual-studio-code/writing-test-for-cds-entity-with-access-control)
- [SAP CDS modeling course](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e)
- [SAP BO interfaces](https://help.sap.com/docs/abap-cloud/abap-rap/business-object-interface)
- [SAP custom-entity application example](https://learning.sap.com/courses/expanding-sap-s-4hana-using-key-user-side-by-side-extensibility/application-example)
- [SAP analytical projection modeling](https://learning.sap.com/courses/developing-analytical-models-with-cds-based-analytical-projection-views/describing-the-role-of-a-cds-analytical-projection-view)
- [SAP RAP: implementing sorting of virtual elements](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-sorting-of-virtual-elements)
- [RAP instance authorization](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-instance-authorization)
- [SAP: CDS unit and currency conversion functions](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/cds-ddl-cds-view-entity-unit-and-currency-conversion-functions)
