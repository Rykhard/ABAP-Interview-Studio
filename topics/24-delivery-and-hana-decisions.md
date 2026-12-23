# Supporting skills: HANA decisions and source-to-release delivery

Review three decisions about ABAP Cloud and HANA. Keep client data separate, validate totals before optimizing queries and verify that tested code works after delivery. Check the product and release for each scenario.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## SQLX-01 A CDS table function joins client-dependent purchasing data in SQLScript, writes a helper table, and assumes the outer CDS DCL protects every internal read. Would you approve it?

**Level:** Senior

**Short answer:** No. A CDS table function must be read-only. I remove the write and verify client isolation in each data source and join. I check user permissions separately because an outer CDS access rule cannot protect every internal SQLScript read.

**Reasoning and example:** Two clients each have purchase order 4711. If both clients' rows are visible to a join on order number alone, the total can include items from both orders. Filtering the final result cannot repair a total already calculated from the wrong rows.

I test overlapping keys and allowed and denied purchasing roles through the actual read path. I inspect the client-handling options, USING dependencies and return types. If supported ABAP SQL or CDS can express the calculation, I compare that simpler option too.

**Avoid this mistake:** ABAP for Cloud Development also requires read-only, client-safe AMDP procedures. Standard ABAP allows broader procedure capabilities. Read-only access still needs authorization.

**Interviewer follow-ups:**

- How can joining data from two clients produce a wrong total even if final rows are filtered?
- Which tests prove both client separation and the user's purchasing permissions?

**Strong answer criteria:**

- Distinguishes CDS table-function rules from general AMDP capabilities
- Checks client separation and user permissions independently
- Verifies target support, sources and returned results

**Verification evidence:** Activate on the target release and inspect the real read path. Test overlapping keys across clients and users with allowed and denied purchasing access.

**Read and verify this answer:**

- [SAP: Client handling in AMDP](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/ABENAMDP_CLIENT_HDL_DEF.html) - Check the client-safety requirements for the actual method and its dependencies.
- [SAP CDS table functions: SQLScript, read-only and client safety](https://help.sap.com/docs/ABAP_PLATFORM_NEW/67e4075c942e43d4a9f6f891a8dafcf4/ed4c5fc6d3fd43ebb355f12aa1e73757.html) - This source was reviewed for 2025 FPS01. Verify the same feature and rules in your actual target release.
- [SAP ABAP data models and access-control concepts](https://help.sap.com/docs/abap-cloud/abap-data-models/learn) - Explains CDS models and authorization separately. The example tests across clients and user permissions are original study guidance.

<details>
<summary>Visual: HANA pushdown: result grain and table-function review</summary>

![HANA pushdown: result grain and table-function review](../visuals/hana-grain-review.svg)

A two-language text join duplicates both item amounts. Repair the relationship before accepting a performance rewrite, then verify security, client isolation and the chosen implementation contract.

**Explain it:** Why would DISTINCT or dividing by two be an unreliable repair, and what metrics would justify pushdown?

**Limit:** Illustrative data, not a benchmark. Read-only here refers to the cited CDS table-function scenario, not every AMDP method; check target rules and consumption-path security.

</details>

## SQLX-02 A report transfers one million item rows to ABAP to calculate totals. A rewrite uses AMDP but doubles amounts after a text join. Which implementation would you recommend?

**Level:** Senior

**Short answer:** I fix the join first and verify the totals. Then I compare aggregation in ABAP SQL or CDS with AMDP on representative data. I keep currencies and permissions intact and choose the simplest supported solution that meets the measured performance target.

**Reasoning and example:** Order 4711 contains items of EUR 40 and EUR 60. Two language texts per item turn two rows into four and EUR 100 into EUR 200. I join the required language or aggregate before adding a single applicable description.

I check missing and duplicate texts, multiple currencies and NULL values. Then I compare database work, transferred rows and full request time. Sending fewer rows to ABAP may help even when the database still has work to do.

**Avoid this mistake:** Do not hide a wrong join with DISTINCT or a fixed division factor. HANA being available is not a reason by itself to choose AMDP.

**Interviewer follow-ups:**

- Which measurements distinguish too much data transfer from expensive database work?
- How would you test several currencies, missing texts and duplicate texts?

**Strong answer criteria:**

- Proves the totals are correct before accepting faster code
- Uses the simplest supported database calculation that fits
- Measures database work, transferred rows and total time

**Verification evidence:** Use data with known totals and realistic larger datasets. Compare results, duplicated rows, SQL trace records and full request timings.

**Read and verify this answer:**

- [SAP Learning: code pushdown with ABAP SQL and CDS](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/implementing-sql-expressions-in-cds-views_a9962c08-c5df-46a6-ba30-a74acf5c86b2) - Explains SQL/CDS expressions run in the database. The implementation comparison and numeric example are original study guidance.
- [SAP SQL trace analysis](https://help.sap.com/docs/ABAP_PLATFORM_NEW/6d9d967c861d4f78b5b90a4fe9b7d2e7/fcee1d4c512b48c281593c862858e983.html) - Explains how to inspect runtime, accessed records and the database plan. Interpret measurements for the system you actually tested.

<details>
<summary>Visual: HANA pushdown: result grain and table-function review</summary>

![HANA pushdown: result grain and table-function review](../visuals/hana-grain-review.svg)

A two-language text join duplicates both item amounts. Repair the relationship before accepting a performance rewrite, then verify security, client isolation and the chosen implementation contract.

**Explain it:** Why would DISTINCT or dividing by two be an unreliable repair, and what metrics would justify pushdown?

**Limit:** Illustrative data, not a benchmark. Read-only here refers to the cited CDS table-function scenario, not every AMDP method; check target rules and consumption-path security.

</details>

## DELIV-01 A pull request passes local linting and its ABAP sources are pushed with abapGit. The team calls the cloud feature deployed. What evidence and delivery steps are missing?

**Level:** Senior

**Short answer:** Git records source history and abapGit transfers supported objects. I still need the target product's delivery process, a successful import and activation, test results and configuration checks. I verify the real service with users who should be allowed and denied access.

**Reasoning and example:** The source passes lint, but a missing dependency prevents activation in the target system. I link the tested revision to component versions, delivery IDs and import logs. SAP BTP ABAP environment supports delivery scenarios such as gCTS or an add-on, depending on the landscape.

I verify syntax, activation, ATC, ABAP Unit and integration results for that revision. I check publication, roles, communication settings and recovery ownership. Credentials stay out of version control.

**Avoid this mistake:** An abapGit push does not release a transport. gCTS is a separate delivery mechanism. Check which route the target product supports.

**Interviewer follow-ups:**

- How do you prove the target received the same source revision that was tested?
- Which missing configuration can break an active service after a successful import?

**Strong answer criteria:**

- Separates Git history, source transfer and deployment
- Chooses the delivery route for the actual product
- Requires target-system results and working configuration

**Verification evidence:** Record the commit, component and dependency versions, and delivery IDs. Keep target activation, ATC, test and import logs plus real allowed-user and denied-user service checks.

**Read and verify this answer:**

- [SAP: working with abapGit](https://help.sap.com/docs/btp/sap-business-technology-platform/working-with-abapgit?ai=true) - Explains source transfer, supported object types and activation after import. Transferring source alone does not prove deployment.
- [SAP BTP ABAP environment: delivery via add-on or gCTS](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/delivery-via-add-on-or-gcts?locale=en-US) - Explains these BTP ABAP environment delivery options and checks. Other ABAP Cloud products may use different routes.

<details>
<summary>Visual: Source transfer, delivery and verified runtime evidence</summary>

![Source transfer, delivery and verified runtime evidence](../visuals/delivery-source-runtime-evidence.svg)

Four evidence layers answer different questions. A release links the reviewed and tested revision to an actual imported state, then verifies the target consumer and configuration.

**Explain it:** Which artifact proves what was imported, and what can fail after a successful import?

**Limit:** REV-42, D-17 and TST are fictional identifiers. The table is an evidence checklist, not a mandatory sequence requiring abapGit in every transport landscape.

</details>

## Official references

- [SAP CDS table functions: SQLScript, read-only and client safety](https://help.sap.com/docs/ABAP_PLATFORM_NEW/67e4075c942e43d4a9f6f891a8dafcf4/ed4c5fc6d3fd43ebb355f12aa1e73757.html)
- [SAP ABAP data models and access-control concepts](https://help.sap.com/docs/abap-cloud/abap-data-models/learn)
- [SAP Learning: code pushdown with ABAP SQL and CDS](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/implementing-sql-expressions-in-cds-views_a9962c08-c5df-46a6-ba30-a74acf5c86b2)
- [SAP SQL trace analysis](https://help.sap.com/docs/ABAP_PLATFORM_NEW/6d9d967c861d4f78b5b90a4fe9b7d2e7/fcee1d4c512b48c281593c862858e983.html)
- [SAP: working with abapGit](https://help.sap.com/docs/btp/sap-business-technology-platform/working-with-abapgit?ai=true)
- [SAP BTP ABAP environment: delivery via add-on or gCTS](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/delivery-via-add-on-or-gcts?locale=en-US)
