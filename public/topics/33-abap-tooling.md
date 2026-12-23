# BOPF, ATC and SAP HANA plans

Review a BOPF model, configure checks and read an execution plan.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## BOPF-01 How do nodes and associations model an order in BOPF?

**Level:** Core

**Short answer:** In the Business Object Processing Framework, a node groups data for one part of a business object. The root can hold the order header and a child node the items. An association lets a caller navigate from one instance to related instances.

**Reasoning and example:** Given the root key, follow the header-to-item association to find the items. An association can also point to a node in another business object, such as a product.

**Avoid this mistake:** A link to a product does not give the order ownership of the product lifecycle.

**Read and verify this answer:**

- [BOPF nodes](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a8ad24908d5847d289a4364ddf45664f/4ed08ba76e391014adc9fffe4e204223.html) - Check where parent and child nodes are defined in a business object.
- [Associations in a BOPF model](https://help.sap.com/docs/ABAP_PLATFORM_BW4HANA/aa7fc5c3c1524844b811735b9373252a/b3df12df0cd442bd841a41d04cf31fb9.html?locale=en-US&state=PRODUCTION&version=1809BW.001) - Compare navigation inside one business object with navigation between objects.

## BOPF-02 When would you use a BOPF determination instead of a validation?

**Level:** Advanced

**Short answer:** Use a determination to derive or update data on a configured trigger. A validation checks a rule and can report failed instances. An action validation checks whether an action is allowed for the current state.

**Reasoning and example:** After a quantity change, recalculate the line amount. Before approval, check that the order contains an item and that the required amounts are valid. Configure when each rule runs.

**Avoid this mistake:** A calculation cannot guarantee that every save or action has passed the business checks.

**Read and verify this answer:**

- [BOPF determination API](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_752/aa7fc5c3c1524844b811735b9373252a/ae9377d62db442e8a4b08d24068df3cc.html) - Review the configured trigger and the node instances passed to a determination.
- [BOPF validation](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_751_IP/aa7fc5c3c1524844b811735b9373252a/19cec23a49bd413ab41873ba95f25a0e.html?locale=en-US&state=PRODUCTION&version=7.51.16) - Compare an action validation with a consistency validation.

## ATC-01 Why can an ATC check variant change the findings for the same code?

**Level:** Core

**Short answer:** An ATC variant selects checks and configures their parameters. Compare the active variant, object scope and system used for each run before drawing conclusions.

**Reasoning and example:** A developer runs a local variant that checks syntax. The central run also checks a migration rule. Repeat the check on the same revision and inspect which rule reported the finding.

**Avoid this mistake:** A clean run says nothing about a rule missing from the selected variant.

**Read and verify this answer:**

- [Editing ATC check variants](https://help.sap.com/docs/abap_platform_bw4hana/c238d694b825421f940829321ffa326a/c32bd35cc5ad4eec938ebdc20a4bc832.html) - Find the enabled checks and parameter values in the variant editor.

## ATC-02 How would you introduce a custom ATC check for a project rule?

**Level:** Advanced

**Short answer:** Make the rule precise and test it on compliant and failing snippets. On ABAP Platform releases supporting CHKO in ADT, connect the check to its implementing class and add it to the relevant check variant (CHKV).

**Reasoning and example:** For a forbidden API, verify a real call is flagged at the right position. A comment mentioning that API should stay clean. Pilot the check on a package and inspect false positives before wider rollout.

**Avoid this mistake:** Creating the class alone does not enable the check in an existing variant. Verify the supported extension mechanism on the target release.

**Read and verify this answer:**

- [Creating ATC checks in ADT](https://help.sap.com/docs/ABAP_PLATFORM_NEW/c238d694b825421f940829321ffa326a/f25a06d20dc8462497a0b6ce7fdb24e0.html?locale=en-US&state=PRODUCTION&version=202310.latest) - Check the relation between the implementing class, CHKO and CHKV.

## HANA-01 How does a prepared SAP HANA plan differ from an executed plan in PlanViz?

**Level:** Core

**Short answer:** A prepared plan shows the optimizer’s choices and estimates. An executed plan also supplies measurements for a particular run, such as actual row counts and operator times. Use it to test a performance hypothesis.

**Reasoning and example:** A join estimated at 500 rows might produce 100,000 for one company code. Compare the estimates and actuals for the same parameters, then inspect the join keys and filters.

**Avoid this mistake:** A prepared plan cannot establish the elapsed time of the slow business request.

**Read and verify this answer:**

- [Plan Visualizer characteristics](https://help.sap.com/docs/SAP_HANA_PLATFORM/9de0171a6027400bb3b9bee385222eff/06c2dbdee81a4f0c966ebc17dd11d791.html?locale=en-US&state=PRODUCTION&version=2.0.08) - Identify which metrics require execution and which are estimates.
- [SAP HANA executed plan](https://help.sap.com/docs/hana-cloud/sap-hana-cloud-administration-guide/generate-sql-analyzer-plan-file?locale=en-US&state=PRODUCTION&version=hanacloud) - Check how an executed plan can be captured for analysis in SAP HANA Cloud.

## HANA-02 How do you use SQL Analyzer after an ABAP trace finds an expensive statement?

**Level:** Advanced

**Short answer:** Inspect the execution plan for a representative call. Follow row counts through filters, joins and aggregations to find where the work grows. Compare operator costs and validate the final result after the change.

**Reasoning and example:** If one order item joins to every text language, a later aggregation may process many extra rows. Check the required language and fallback rule before changing the join. Compare totals, missing texts and runtime.

**Avoid this mistake:** An expensive statement executed once and a cheap one executed thousands of times call for different fixes. Check the call count in the ABAP trace as well.

**Read and verify this answer:**

- [Reading an SQL query plan](https://help.sap.com/docs/sql-analyzer/sap-hana-sql-analyzer/read-visualized-execution-plan?version=1.5.1) - Read the operators and data flow shown in the plan graph.
- [SQL analyzer tool for SAP HANA](https://help.sap.com/docs/SAP_HANA_PLATFORM/6b94445c94ae495c83a19646e7c3fd56/f0c2cd381a39460aab7c20d9bb11f74d.html) - Review which SAP HANA plan files the analysis tool can visualize.

## Official references

- [BOPF nodes](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a8ad24908d5847d289a4364ddf45664f/4ed08ba76e391014adc9fffe4e204223.html)
- [Associations in a BOPF model](https://help.sap.com/docs/ABAP_PLATFORM_BW4HANA/aa7fc5c3c1524844b811735b9373252a/b3df12df0cd442bd841a41d04cf31fb9.html?locale=en-US&state=PRODUCTION&version=1809BW.001)
- [BOPF determination API](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_752/aa7fc5c3c1524844b811735b9373252a/ae9377d62db442e8a4b08d24068df3cc.html)
- [BOPF validation](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_751_IP/aa7fc5c3c1524844b811735b9373252a/19cec23a49bd413ab41873ba95f25a0e.html?locale=en-US&state=PRODUCTION&version=7.51.16)
- [Editing ATC check variants](https://help.sap.com/docs/abap_platform_bw4hana/c238d694b825421f940829321ffa326a/c32bd35cc5ad4eec938ebdc20a4bc832.html)
- [Creating ATC checks in ADT](https://help.sap.com/docs/ABAP_PLATFORM_NEW/c238d694b825421f940829321ffa326a/f25a06d20dc8462497a0b6ce7fdb24e0.html?locale=en-US&state=PRODUCTION&version=202310.latest)
- [Plan Visualizer characteristics](https://help.sap.com/docs/SAP_HANA_PLATFORM/9de0171a6027400bb3b9bee385222eff/06c2dbdee81a4f0c966ebc17dd11d791.html?locale=en-US&state=PRODUCTION&version=2.0.08)
- [SAP HANA executed plan](https://help.sap.com/docs/hana-cloud/sap-hana-cloud-administration-guide/generate-sql-analyzer-plan-file?locale=en-US&state=PRODUCTION&version=hanacloud)
- [Reading an SQL query plan](https://help.sap.com/docs/sql-analyzer/sap-hana-sql-analyzer/read-visualized-execution-plan?version=1.5.1)
- [SQL analyzer tool for SAP HANA](https://help.sap.com/docs/SAP_HANA_PLATFORM/6b94445c94ae495c83a19646e7c3fd56/f0c2cd381a39460aab7c20d9bb11f74d.html)
