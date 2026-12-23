# SAP Fiori and SAPUI5

Review page design, launchpad navigation and data binding. Follow an order from a filtered list through editing and saving.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## FIORI-01 How do SAP Fiori, SAPUI5 and SAP Fiori elements fit together?

**Level:** Core

**Short answer:** SAP Fiori defines how an app should work for the user. SAPUI5 supplies the controls and runtime. SAP Fiori elements uses SAPUI5 to build standard pages from OData metadata, annotations and app settings.

**Reasoning and example:** A buyer filters purchase orders, opens one and approves it. Fiori guides the interaction, Fiori elements provides the list and detail pages, and SAPUI5 renders the controls.

A RAP service can supply the orders and enforce the approval rules. Another backend can supply the same kind of OData contract.

**Avoid this mistake:** An app built with SAPUI5 still needs a clear task flow and accessible controls to follow Fiori design guidelines.

**Read and verify this answer:**

- [SAP Learning on SAP Fiori development](https://learning.sap.com/courses/learning-the-basics-of-sap-fiori/explaining-sap-fiori-development_e7330fcf-e183-495b-8485-1b53b23595d6) - Compare the user experience, the UI toolkit and metadata-driven floorplans.

## FIORI-02 When would you choose SAP Fiori elements over freestyle SAPUI5?

**Level:** Advanced

**Short answer:** I start with Fiori elements when a standard page fits the task. I check annotations, app settings and supported extensions for any gaps. I choose freestyle SAPUI5 when a custom interaction drives most of the workflow.

**Reasoning and example:** For a list of orders with filters and an approval action, I would configure a List Report first. For a planning board where dispatchers drag loads between vehicles, I would prototype the interaction before choosing a custom page or freestyle app.

In a mixed design I keep standard pages and isolate the custom part. I check the public extension API for the actual floorplan and OData version.

**Avoid this mistake:** Reaching into generated controls by internal ID makes an extension dependent on framework implementation details.

**Read and verify this answer:**

- [SAP Learning on SAP Fiori development](https://learning.sap.com/courses/learning-the-basics-of-sap-fiori/explaining-sap-fiori-development_e7330fcf-e183-495b-8485-1b53b23595d6) - Compare the requested interaction with the supported Fiori elements floorplans.
- [SAPUI5 extension guidelines](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/d9c146a4e0f049108cf8231bfca5585b.html) - Use only public extension points supported by the deployed SAPUI5 version.

## FIORI-03 How do a List Report and an Object Page use CDS UI annotations?

**Level:** Core

**Short answer:** A List Report helps users find records. @UI.selectionField proposes filters and @UI.lineItem defines table columns. An Object Page shows one record. Its facets organize sections that can reference fields marked with @UI.identification.

**Reasoning and example:** The buyer filters orders by supplier, sees the status in the table and opens order 4711. Its General Information section shows the supplier and status together.

For a RAP UI service, inspect the exposed projection and the annotations delivered to the app. A local annotation, qualifier or saved table variant can change which fields appear.

**Avoid this mistake:** A column in the list does not automatically place that field in a detail section. Check which annotation the facet references.

**Read and verify this answer:**

- [List Report and Object Page features](https://learning.sap.com/courses/developing-an-sap-fiori-elements-app-based-on-a-cap-odata-v4-service/examining-list-report-and-object-page-features_f4eed58a-6c42-430f-9eda-1b0f49c065f3) - The lesson uses CAP. The page roles also apply when RAP supplies the OData service.
- [CDS annotations for metadata-driven UIs](https://help.sap.com/docs/abap-cloud/abap-rap/defining-cds-annotations-for-metadata-driven-uis?version=s4hana_cloud) - Compare the annotations on the service projection with the effective OData metadata.

## FIORI-04 How do catalogs, roles, spaces and pages work in SAP Fiori launchpad?

**Level:** Core

**Short answer:** A business catalog groups the apps available through a role. A space groups pages, and each page arranges the apps a user sees. A role connects users to the appropriate content. The backend still checks access to data and operations.

**Reasoning and example:** A buyer can find an app in the app finder but cannot see its tile on the purchasing page. I check the assigned space, the page layout and personalization before changing authorizations.

If the app opens but order data is denied, I check the specific service request and the user's business permissions separately.

**Avoid this mistake:** Removing a tile from a page changes navigation. It does not revoke permission to use a service.

**Read and verify this answer:**

- [SAP Fiori launchpad content](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a7b390faab1140c087b8926571e942b7/c0cb377b1b694116bc469622b258d0f1.html?locale=en-US) - This example assumes an ABAP launchpad using spaces and pages.

## FIORI-05 How does intent-based navigation in SAP Fiori resolve an app?

**Level:** Advanced

**Short answer:** An intent combines a semantic object and an action. The launchpad resolves them through a target mapping available to the user. Parameters can carry context, such as the order to display.

**Reasoning and example:** In #SalesOrder-display?SalesOrder=4711 the object is SalesOrder, the action is display and 4711 identifies the order. The target app must understand the parameter.

If navigation fails for just one role, I compare target mappings and required parameters. If the correct app opens on the wrong record, I check how that app consumes the startup parameters.

**Avoid this mistake:** An intent can resolve to different apps for different roles. A successful launch says nothing about permission to read order 4711.

**Read and verify this answer:**

- [Intent-based navigation](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a7b390faab1140c087b8926571e942b7/bd8ae3d327ab4541bcce8e7353c046fc.html) - Check how the launchpad resolves the semantic object, action and parameters.
- [Configuring launchpad navigation](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a7b390faab1140c087b8926571e942b7/03dbca33e25b44398e13be2f77082e79.html) - Check the target mapping available to the user's role.

## FIORI-06 How do you filter a value help by another field in SAP Fiori elements?

**Level:** Advanced

**Short answer:** I define the value help with @Consumption.valueHelpDefinition and connect the local context field to the matching field in the provider using additionalBinding. I use #FILTER when the context should only narrow the choices.

**Reasoning and example:** For an order at plant 1000, the storage-location help should list locations at that plant. I bind the order's Plant to the provider's Plant and check that the help request actually carries 1000.

I also try typing a location directly and changing the plant after a location was selected. The backend must validate the combination on save.

**Avoid this mistake:** A filtered suggestion list cannot prevent an inconsistent value sent directly to the service.

**Read and verify this answer:**

- [CDS consumption annotations](https://help.sap.com/docs/ABAP_PLATFORM_NEW/cc0c305d2fab47bd808adcad3ca7ee9d/d60c0bf6798a481fb7412bc89934cb8a.html?locale=en-US&state=PRODUCTION&version=202510.002) - See valueHelpDefinition and its additionalBinding options for the target release.
- [CDS annotations for metadata-driven UIs](https://help.sap.com/docs/abap-cloud/abap-rap/defining-cds-annotations-for-metadata-driven-uis?version=s4hana_cloud) - Compare the exposed value help and its filter parameters with the service metadata.

## FIORI-07 A total is correct after reopening. Why is it stale in SAP Fiori elements?

**Level:** Advanced

**Short answer:** I check whether the backend recalculated the total for the current edit and whether the client requested the new value. A RAP side effect tells a supporting client what to refresh when an input changes.

**Reasoning and example:** A buyer changes the quantity from 2 to 3 at 10 per unit. I check the draft response for 30. If it is correct but the screen still shows 20, I inspect side-effect metadata, the follow-up read and the field binding.

If the response still says 20, I investigate when the calculation runs and which instance it reads. I also check that the behavior projection exposes the side effects.

**Avoid this mistake:** A field refresh can only display a value that the service supplies. A calculation that runs solely at save time needs a different design for immediate feedback.

**Read and verify this answer:**

- [RAP side effects for a booking](https://help.sap.com/docs/abap-cloud/abap-rap/defining-side-effects-for-booking-entity) - The example uses a managed draft business object with a calculated total.

## FIORI-08 How do MVC and manifest.json divide responsibilities in SAPUI5?

**Level:** Core

**Short answer:** The model provides data. The view declares controls and bindings. The controller handles events and coordinates changes. The manifest describes app configuration such as data sources, models and routes.

**Reasoning and example:** A buyer selects an order. The controller reads the selected row context and asks the router to open the detail page. The view displays the bound properties. I check the route and target in manifest.json if the wrong page opens.

For a missing value, I compare the model name in the binding with sap.ui5/models and the service referenced under sap.app/dataSources.

**Avoid this mistake:** onAfterRendering can run many times. Registering the same listener there on every render can trigger duplicate actions.

**Read and verify this answer:**

- [SAPUI5 view controllers](https://learning.sap.com/courses/developing-uis-with-sapui5-1/working-with-view-controllers_c4691c5c-320a-4097-bb54-6f50364ebc38) - Check the lifecycle of the view instance and its event handlers.
- [SAPUI5 application descriptor](https://help.sap.com/docs/SAPUI5/538009aec85e4e99b31f4d2de2443abe/74038a52dcd7404e82b38be6d5fb1458.html) - Check the descriptor schema supported by the installed version.

## FIORI-09 How do JSONModel, ODataModel and data binding work together in SAPUI5?

**Level:** Advanced

**Short answer:** I use a JSONModel for small local state and an ODataModel for service data. A list binding supplies a context for each row. A relative property binding reads from that context, while an absolute path starts at the model root.

**Reasoning and example:** A table binds its items to /Orders and each row displays {OrderID}. The first two rows show 4711 and 4712. A JSONModel named ui stores a Boolean at /busy. The table binds its busy property with {ui>/busy}.

For an empty cell I check the model name, row context, property spelling and fields returned by the service. An OData model may hold just the requested part of a collection.

**Avoid this mistake:** Binding every row to the same absolute property can repeat a single value even when the row contexts differ.

**Read and verify this answer:**

- [SAPUI5 models](https://help.sap.com/docs/SAPUI5/7d0efeaa9ccd4731afb386284cfdc3a9/d2c8cf7ae19d447aad5b5ce40e3b14e3.html) - Compare models that keep data locally with models backed by an OData service.
- [List binding in SAPUI5](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/91f057786f4d1014b6dd926db0e91070.html) - See how a list binding supplies a row context for relative property paths.

## FIORI-10 Does a resolved submitBatch promise in SAPUI5 OData V4 mean Save succeeded?

**Level:** Advanced

**Short answer:** No. submitBatch returns a promise for the whole batch. Individual changes can fail. I check service messages and hasPendingChanges for the update group. I also handle each explicit operation’s own promise.

**Reasoning and example:** submitBatch returns Promise<void>. It does not return the individual responses.

The service accepts the batch but rejects a price update during validation. I leave the edited price available, show the error on that field and let the user correct it.

For a draft I also distinguish saving a draft from activating it. If the result is uncertain, I read the relevant record before retrying an operation with side effects.

**Avoid this mistake:** An outer HTTP success status is insufficient evidence that the order was saved. Clearing pending edits immediately can lose the user's correction.

**Read and verify this answer:**

- [SAPUI5 OData V4 create and edit flow](https://help.sap.com/docs/SAPUI5/538009aec85e4e99b31f4d2de2443abe/b4f12660538147f8839b05cb03f1d478.html) - Check the promise returned by submitBatch and the handling of individual errors.
- [SAPUI5 OData V4 batch control](https://help.sap.com/docs/SAPUI5/3f47ec0c79a547aeaa23090b74c9520c/74142a38e3d4467c8d6a70b28764048f.html?locale=en-US&state=PRODUCTION&version=1.120) - Separate the batch request from updates and retries in the same group.

## Official references

- [SAP Learning on SAP Fiori development](https://learning.sap.com/courses/learning-the-basics-of-sap-fiori/explaining-sap-fiori-development_e7330fcf-e183-495b-8485-1b53b23595d6)
- [SAPUI5 extension guidelines](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/d9c146a4e0f049108cf8231bfca5585b.html)
- [List Report and Object Page features](https://learning.sap.com/courses/developing-an-sap-fiori-elements-app-based-on-a-cap-odata-v4-service/examining-list-report-and-object-page-features_f4eed58a-6c42-430f-9eda-1b0f49c065f3)
- [CDS annotations for metadata-driven UIs](https://help.sap.com/docs/abap-cloud/abap-rap/defining-cds-annotations-for-metadata-driven-uis?version=s4hana_cloud)
- [SAP Fiori launchpad content](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a7b390faab1140c087b8926571e942b7/c0cb377b1b694116bc469622b258d0f1.html?locale=en-US)
- [Intent-based navigation](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a7b390faab1140c087b8926571e942b7/bd8ae3d327ab4541bcce8e7353c046fc.html)
- [Configuring launchpad navigation](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a7b390faab1140c087b8926571e942b7/03dbca33e25b44398e13be2f77082e79.html)
- [CDS consumption annotations](https://help.sap.com/docs/ABAP_PLATFORM_NEW/cc0c305d2fab47bd808adcad3ca7ee9d/d60c0bf6798a481fb7412bc89934cb8a.html?locale=en-US&state=PRODUCTION&version=202510.002)
- [RAP side effects for a booking](https://help.sap.com/docs/abap-cloud/abap-rap/defining-side-effects-for-booking-entity)
- [SAPUI5 view controllers](https://learning.sap.com/courses/developing-uis-with-sapui5-1/working-with-view-controllers_c4691c5c-320a-4097-bb54-6f50364ebc38)
- [SAPUI5 application descriptor](https://help.sap.com/docs/SAPUI5/538009aec85e4e99b31f4d2de2443abe/74038a52dcd7404e82b38be6d5fb1458.html)
- [SAPUI5 models](https://help.sap.com/docs/SAPUI5/7d0efeaa9ccd4731afb386284cfdc3a9/d2c8cf7ae19d447aad5b5ce40e3b14e3.html)
- [List binding in SAPUI5](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/91f057786f4d1014b6dd926db0e91070.html)
- [SAPUI5 OData V4 create and edit flow](https://help.sap.com/docs/SAPUI5/538009aec85e4e99b31f4d2de2443abe/b4f12660538147f8839b05cb03f1d478.html)
- [SAPUI5 OData V4 batch control](https://help.sap.com/docs/SAPUI5/3f47ec0c79a547aeaa23090b74c9520c/74142a38e3d4467c8d6a70b28764048f.html?locale=en-US&state=PRODUCTION&version=1.120)
