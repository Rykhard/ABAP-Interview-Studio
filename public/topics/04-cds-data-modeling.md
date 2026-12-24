# CDS data modeling

Practice identifying one result row, explaining a relationship and checking who can read the data. Then choose a model for a transactional application or an analytical report.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## CDS-01 What does ABAP CDS add to a SQL query?

**Level:** Core

**Short answer:** ABAP Core Data Services (CDS) lets applications share a data model. It describes the fields a query returns, their relationships and meanings, such as which currency belongs to an amount. You can define read restrictions separately in CDS access control.

**Reasoning and example:** An order list and a sales report both need the customer and the order amount. They can read the same CDS view, follow its customer association and use the currency assigned to the amount.

If you change what the amount means, verify both consumers. The SQL may still run even though the report now shows a different total.

**Avoid this mistake:** To create or change orders through RAP, you also need to define the supported operations in the behavior definition.

**Read and verify this answer:**

- [SAP Learning on CDS concepts](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e) - Compare what the view selects with the meaning its annotations add for consumers.

## CDS-02 What is the difference between a classic CDS view and a CDS view entity?

**Level:** Core

**Short answer:** A classic CDS view creates a CDS entity and a separately named SQL view in the ABAP Dictionary (DDIC). A CDS view entity has no separate DDIC SQL view. Check callers that rely on the old SQL view name before migrating.

**Reasoning and example:** A report selects from the name in @AbapCatalog.sqlViewName. Before switching to a view entity, check whether the report can read the CDS entity directly. Compare the rows and effective access restrictions for the same user.

Prefer view entities for new models when your release and consumers support them.

**Avoid this mistake:** @AbapCatalog.sqlViewName belongs to the classic CDS view.

**Read and verify this answer:**

- [SAP Learning on CDS concepts](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e) - Compare DEFINE VIEW and DEFINE VIEW ENTITY. Which one generates a separate DDIC view?

## CDS-03 When would you use an association or a join, and how do you choose cardinality?

**Level:** Core

**Short answer:** A join combines rows in this query. An association defines a reusable relationship. Selecting a target field through it usually generates a join. Choose the cardinality from the matches the full ON condition allows, including missing and multiple matches.

**Reasoning and example:** Order 4710 is worth 100 EUR. Its status has an English text and a German text. Joining by status alone returns the order twice and can turn the total into 200 EUR.

Include the language in the match. If each status and language has at most one text, and a translation can be missing, the target cardinality is zero or one. Check for both duplicates and missing texts.

**Avoid this mistake:** Declaring a to-one relationship cannot make duplicate data unique. A wrong cardinality can give incorrect results.

**Read and verify this answer:**

- [SAP Learning on CDS concepts](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e) - In the course sections on associations and path expressions, trace when a target field requires a join.

<details>
<summary>Visual: CDS links and ownership</summary>

![CDS links and ownership](../visuals/cds-relationships.svg)

Items belong to the order BO; a partner reference crosses to an independently managed object.

**Explain it:** What breaks if a declared to-one relationship actually returns two partners?

**Limit:** Composition semantics and generated operations still require the corresponding RAP model.

</details>

## CDS-04 How does a composition differ from an association in RAP?

**Level:** Core

**Short answer:** An association links two entities. A composition is a special association in which a child belongs to its parent within one business object. Choose it when the two share a lifecycle, as an order and its items do.

**Reasoning and example:** An order item is created through its order and belongs to it. A customer exists independently and can have many orders, so the order links to the customer through an ordinary association.

For a composition, check delete behavior, locks and authorization dependencies. In a projection, redirect the relationships to the matching projected entities.

**Avoid this mistake:** A foreign key alone does not tell you who owns the child.

**Read and verify this answer:**

- [SAP Learning on compositions](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-compositions-in-odata-ui-services_a9693e2f-6d64-4a05-b0c2-003a30e836cf) - Follow the composition from parent to child and the to-parent association back to that parent.

<details>
<summary>Visual: CDS links and ownership</summary>

![CDS links and ownership](../visuals/cds-relationships.svg)

Items belong to the order BO; a partner reference crosses to an independently managed object.

**Explain it:** What breaks if a declared to-one relationship actually returns two partners?

**Limit:** Composition semantics and generated operations still require the corresponding RAP model.

</details>

## CDS-05 What do interface, composite, consumption and projection mean in CDS?

**Level:** Core

**Short answer:** An interface view provides reusable data. A composite view combines reusable views. A consumption view serves a particular consumer. In RAP, a projection adapts an underlying entity for a use case within the limits of its provider contract.

**Reasoning and example:** An approval app needs a request amount and an Approve action. A tracking app only needs the status. Both can share one request model, with their own projections of the data and behavior.

The virtual data model (VDM) labels basic, composite and consumption describe modeling roles. Add a layer only if it serves a purpose. Check which expressions and associations the chosen provider contract permits.

**Avoid this mistake:** A VDM label does not publish an OData service or change the projection syntax.

**Read and verify this answer:**

- [SAP Learning on CDS concepts](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e) - Find the definition of a projection view. Distinguish a CDS entity type from the role a view plays in a model.

<details>
<summary>Visual: RAP contract stack</summary>

![RAP contract stack](../visuals/rap-contract-stack.svg)

Read from the client down to storage, then explain what each artifact contributes.

**Explain it:** Where would you restrict the exposed operation set?

**Limit:** Conceptual layers; the exact artifact set depends on the scenario and release.

</details>

## CDS-06 What are CDS abstract and custom entities?

**Level:** Advanced

**Short answer:** An abstract entity describes the shape of data, such as the parameters of an action. A custom entity describes the result of a query that an ABAP class implements. Neither creates a database view to select from.

**Reasoning and example:** A Submit action takes a comment and an approval date. An abstract entity describes these fields. The behavior definition declares the action itself.

For a supplier search in a remote system, a custom entity describes the result rows. Its ABAP provider must enforce access rules and handle the requested filters, order, pages and count.

**Avoid this mistake:** A custom entity alone cannot fetch or filter remote records.

**Read and verify this answer:**

- [SAP CDS abstract entities](https://help.sap.com/docs/abap-cloud/abap-data-models/cds-abstract-entities) - Check how an abstract entity describes fields for an operation without creating a database view.

## CDS-07 Does DCL on a base view automatically protect every higher view?

**Level:** Core

**Short answer:** No. CDS access control (DCL) applies to the entity the caller reads. Define rules on the exposed entity or explicitly inherit suitable conditions and map their fields. The #CHECK annotation alone does not define a rule.

**Reasoning and example:** Lea may read orders for sales organization A. Test the service she uses with orders A1 and B1. Only A1 should appear. Check that the customer value help also hides customers outside her permitted scope.

Inspect the rules and inherited field mappings on the exposed entity. Repeat the test as a user with different permissions.

**Avoid this mistake:** Test permission to update or approve an order separately in RAP.

**Read and verify this answer:**

- [SAP Learning on DCL inheritance](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks_dbd02628-5e35-42c0-85bb-17fabfd24b5d) - Trace which entity the access rule protects and how a projection inherits conditions explicitly.

<details>
<summary>Visual: CDS security boundaries</summary>

![CDS security boundaries](../visuals/cds-security-boundaries.svg)

Review security where consumers enter the model, rather than assuming that lower layers protect every upper view.

**Explain it:** Which two tests prove that an exposed service rejects unauthorized access?

**Limit:** Authorization behavior depends on the access path and supported DCL inheritance mechanisms.

</details>

## CDS-08 Where do UI annotations and value helps belong?

**Level:** Core

**Short answer:** I keep supported UI and value-help annotations in a metadata extension when the CDS entity permits it. The data model still defines business meaning, such as which currency belongs to an amount. The backend checks the submitted values and permissions.

**Reasoning and example:** For a Fiori elements list, put the columns and supported cost-center value help in a metadata extension. The entity needs @Metadata.allowExtensions: true. Check the annotation's availability and layer priority on the target release.

Try submitting a forbidden cost center directly to the service. It must reject the change even if the picker never shows that value.

**Avoid this mistake:** Hiding fields with @UI.hidden or narrowing a value help cannot enforce authorization.

**Read and verify this answer:**

- [SAP Learning on CDS concepts](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e) - See how a metadata extension holds annotations outside the data definition. Which annotations may you move there?

<details>
<summary>Visual: RAP contract stack</summary>

![RAP contract stack](../visuals/rap-contract-stack.svg)

Read from the client down to storage, then explain what each artifact contributes.

**Explain it:** Where would you restrict the exposed operation set?

**Limit:** Conceptual layers; the exact artifact set depends on the scenario and release.

</details>

## CDS-09 What is a virtual element and what are its limits?

**Level:** Advanced

**Short answer:** A virtual element is a field calculated by ABAP when a supported query runs. The database has no stored value to filter or sort. Check whether the runtime can translate those requests into operations on the source fields.

**Reasoning and example:** A list calculates how many days each invoice is overdue. The calculation exit requests the due date. If the list must show the most overdue invoices first, sorting one page after the calculation gives the wrong order across pages.

Where supported, translate the sort to the due date before paging. Otherwise consider a database expression that produces the required order. Verify the behavior for the chosen service and release.

**Avoid this mistake:** A sortable virtual element may still be unavailable for filtering. Check the service and release before offering a filter.

**Read and verify this answer:**

- [SAP RAP: implementing sorting of virtual elements](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-sorting-of-virtual-elements) - Check how sorting is translated before the query runs. Verify support in your release for the API, projection, protocol and client.

<details>
<summary>Visual: Calculation placement and query semantics</summary>

![Calculation placement and query semantics](../visuals/rap-query-calculation-placement.svg)

Use the requirement to decide where a value must exist before filtering, ordering or aggregation.

**Explain it:** Why can a correct calculation still yield a wrong page of results?

**Limit:** Architecture alternatives, not a promise that all listed options are supported by each projection/custom provider.

</details>

## CDS-10 How do analytical CDS models differ from transactional models?

**Level:** Advanced

**Short answer:** Transactional RAP models identify individual objects and let users act on them, for example to approve an order. Analytical models summarize data. They define measures such as revenue, dimensions such as month, and how to aggregate the values.

**Reasoning and example:** A purchasing report groups spending by supplier and month. If one order is for 100 EUR and another for 80 USD, show separate totals by currency or convert both amounts to the reporting currency before adding them.

Test a small data set with known totals through the actual query engine and client. Check units as well as currencies.

**Avoid this mistake:** An OData $apply request can group rows even when the totals make no business sense.

**Read and verify this answer:**

- [SAP analytical projection views](https://learning.sap.com/courses/developing-analytical-models-with-cds-based-analytical-projection-views/describing-the-role-of-a-cds-analytical-projection-view) - Trace how an analytical projection turns the underlying model into a query for a reporting application.

## CDS-11 How do CDS keys and database keys relate?

**Level:** Core

**Short answer:** A database primary key enforces uniqueness in a table. A CDS key tells consumers which fields identify a result row. Joins can multiply rows, so check that the declared key is truly unique and stable in the final RAP or OData result.

**Reasoning and example:** A flight runs every day. If only the airline and route are keys, flights on Monday and Tuesday have the same identity. Include the flight date to distinguish them.

Now join each flight to its bookings. A flight can have several bookings, so decide whether the result represents flights or bookings before choosing the final key.

**Avoid this mistake:** Marking an element key does not remove duplicate rows.

**Read and verify this answer:**

- [SAP Learning on CDS concepts](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e) - Compare a table definition with a view entity. Then check whether your joins preserve one row per declared CDS key.

<details>
<summary>Visual: CDS links and ownership</summary>

![CDS links and ownership](../visuals/cds-relationships.svg)

Items belong to the order BO; a partner reference crosses to an independently managed object.

**Explain it:** What breaks if a declared to-one relationship actually returns two partners?

**Limit:** Composition semantics and generated operations still require the corresponding RAP model.

</details>

## CDS-12 Is a maintenance view a RAP view? How are default values supplied?

**Level:** Core

**Short answer:** A classic maintenance view is a Dictionary object used in table maintenance, often through SM30. A RAP maintenance app uses CDS entities and behavior. In RAP, a determination can fill initial values, or a supported default function can propose values to the client.

**Reasoning and example:** When a new configuration entry needs a currency, first identify the application. In an SM30 dialog, check the maintenance events. In RAP, a determination can set the currency on creation if the user left it empty.

Check whether the chosen release and consumer support a default function. Validate submitted values on the server even when the UI proposes them.

**Avoid this mistake:** There is no general @Metadata.defaultValue or @Metadata.ignore shortcut for implementing this behavior.

**Read and verify this answer:**

- [SAP: Table Maintenance Generator and events](https://help.sap.com/docs/SUPPORT_CONTENT/abap/3353523936.html) - Identify the maintenance event for a newly created entry in a classic dialog.
- [SAP: Defaulting input parameters for operations](https://help.sap.com/docs/abap-cloud/abap-rap/defaulting-input-parameters-for-operations) - Check which operations and clients support proposed defaults in the target release.

## Official references

- [SAP Learning on CDS concepts](https://learning.sap.com/courses/building-data-models-with-the-abap-dictionary-and-abap-core-data-services/exploring-abap-core-data-services_f6b58d1f-ca51-461b-8355-aef95aa3864e)
- [SAP Learning on DCL inheritance](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-authority-checks_dbd02628-5e35-42c0-85bb-17fabfd24b5d)
- [SAP Learning on compositions](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-compositions-in-odata-ui-services_a9693e2f-6d64-4a05-b0c2-003a30e836cf)
- [SAP analytical projection views](https://learning.sap.com/courses/developing-analytical-models-with-cds-based-analytical-projection-views/describing-the-role-of-a-cds-analytical-projection-view)
- [SAP CDS abstract entities](https://help.sap.com/docs/abap-cloud/abap-data-models/cds-abstract-entities)
- [SAP RAP: implementing sorting of virtual elements](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-sorting-of-virtual-elements)
- [SAP: Table Maintenance Generator and events](https://help.sap.com/docs/SUPPORT_CONTENT/abap/3353523936.html)
- [SAP: Defaulting input parameters for operations](https://help.sap.com/docs/abap-cloud/abap-rap/defaulting-input-parameters-for-operations)
