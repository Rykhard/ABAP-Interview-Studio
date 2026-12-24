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

**Short answer:** A List Report helps users find records. @UI.selectionField proposes filters and @UI.lineItem defines table columns. An Object Page shows one record. There, @UI.facet organizes sections that can reference fields marked with @UI.identification.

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

## FIORI-07 A calculated field updates only after reopening a Fiori elements page. How do you trace the refresh?

**Level:** Advanced

**Short answer:** Inspect the requests sent when the edit is accepted. Check that the source property was sent, the server updated the dependent value and the client requested it. In a RAP service, verify the projected side effect in the published metadata.

**Reasoning and example:** A buyer changes a quantity from 2 to 3 at 10 EUR each. In the network trace, find the update and the request for the new total. If they share a $batch, inspect the individual requests and responses inside it.

If the service returns 30 EUR but the field still shows 20 EUR, check which property and context the control displays. If the request is missing, verify the side effect identifies the edited field and the right target.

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

## FIORI-11 When should a Fiori elements annotation go in CDS and when in local XML?

**Level:** Advanced

**Short answer:** Put shared UI annotations in a CDS metadata extension on the exposed projection. Use local XML for app-specific layouts. A local annotation can override a service annotation with the same target, term and qualifier.

**Reasoning and example:** Two apps use the same Orders service. Purchasing and accounting both need the order number, but only accounting needs a tax column. Keep the shared columns in CDS and define the accounting layout in that app.

Compare $metadata with the local XML loaded by the app. If both define the same UI.LineItem, inspect the effective list of columns after the override.

**Avoid this mistake:** A local UI.LineItem can replace the whole collection. A new column can make older columns disappear if the other entries are omitted.

**Read and verify this answer:**

- [CDS metadata extensions](https://help.sap.com/docs/abap-cloud/abap-data-models/metadata-extensions) - Check which CDS annotations can be defined outside the view and how @Metadata.allowExtensions enables this.
- [Service Modeler and local annotations](https://help.sap.com/docs/bas/developing-sap-fiori-app-in-sap-business-application-studio/visualizing-annotations-with-service-modeler) - Compare the target, term and qualifier in the local and service annotations.

## FIORI-12 Why might a List Report column disappear for just one buyer or only on a phone?

**Level:** Advanced

**Short answer:** Compare the same record in the standard variant. If only one buyer is affected, check personalization. On a narrow screen, check column importance and row details. If everyone is affected, inspect the active UI.LineItem and UI.Hidden.

**Reasoning and example:** The supplier column appears on a desktop. For the affected buyer, switch to the standard variant and check the table settings without overwriting their saved layout.

Then narrow the same window. In a responsive table, a lower-priority value may appear below the main row or only in the expanded details. Check @UI.lineItem and its importance setting.

**Avoid this mistake:** Changing CDS for all users can disturb a working desktop layout when just one variant hides the column.

**Read and verify this answer:**

- [Table personalization in Fiori elements for OData V4](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/3e2b4d212b66481a829ccef1dc0ca16b.html) - Check the OData V4 table settings that let a user choose which columns appear.
- [Table columns and visibility in Fiori elements](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/c0f6592a592e47f9bb6d09900de47412.html) - Look at column visibility, UI.Hidden and how responsive tables handle lower priorities.

## FIORI-13 How do UI.SelectionVariant and UI.PresentationVariant differ in a List Report?

**Level:** Core

**Short answer:** UI.SelectionVariant supplies filter values. UI.PresentationVariant describes how to present the results, for example their sort order. UI.SelectionPresentationVariant can combine both for one view.

**Reasoning and example:** A worklist should initially show open orders with the earliest delivery first. Set the status condition in SelectOptions and the ascending delivery date in SortOrder. Check which variant the page actually uses.

If the buyer has a personal default variant, compare it with the standard one before changing the annotations.

**Avoid this mistake:** Sorting by status still leaves closed orders in the results. Only a filter excludes them.

**Read and verify this answer:**

- [List Report views and presentation variants](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/37aeed74e17a42caa2cba3123f0c15fc.html) - Follow a List Report example that combines filters and sorting in a selection presentation variant.
- [Default filter values in Fiori elements](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/f27ad7bc1f9c4b0d947b1fb18c37e94c.html) - Check which defaults apply to the standard variant and to a user’s own variant.

## FIORI-14 Why is Approve disabled for a selected order in Fiori elements for OData V4?

**Level:** Advanced

**Short answer:** UI.DataFieldForAction can add a toolbar button. Core.OperationAvailable can control whether the action is enabled for a selected order. If it points to a Boolean property, check whether the service returns true for that order.

**Reasoning and example:** Select one pending order and one approved order in turn. Here Core.OperationAvailable points to CanApprove. A pending order returns true and an approved order returns false. If the flag is missing, inspect the binding path and the fields requested by the table.

Recheck the order’s status and the user’s permission when the backend executes the action.

**Avoid this mistake:** An enabled button cannot guarantee that an approval will succeed. Another user may already have approved the order.

**Read and verify this answer:**

- [Action availability in Fiori elements for OData V4](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/cbf16c599f2d4b8796e3702f7d4aae6c.html) - Trace how a bound action uses the selected context and a path in Core.OperationAvailable.

## FIORI-15 How would you add a custom action to a Fiori elements page without relying on generated controls?

**Level:** Advanced

**Short answer:** Check annotations and manifest settings first. For app-specific logic, use a documented extension point, a handler and the public extensionAPI. For behavior after binding, check whether the page supports a controller extension with onAfterBinding.

**Reasoning and example:** A buyer wants a shipping preview for a selected order. Register a custom table action in manifest.json. The handler uses the selected context to open a dialog owned by the extension.

Verify the extension point against the app’s floorplan, OData version and deployed SAPUI5 release. Test empty and changed selections.

**Avoid this mistake:** Looking up a generated toolbar button by its internal ID couples the extension to implementation details that may change on upgrade.

**Read and verify this answer:**

- [Custom actions in Fiori elements](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/7619517a92414e27b71f02094bd08d06.html) - Check how to register a table action and handler for the relevant OData version.
- [SAPUI5 extension guidelines](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/d9c146a4e0f049108cf8231bfca5585b.html) - Identify the supported boundary between the extension and the generated app.
- [Fiori elements controller extensions](https://learning.sap.com/courses/developing-an-sap-fiori-elements-app-based-on-a-cap-odata-v4-service/using-controller-extensions_f47e841f-2dd8-4b88-ba5e-39c0eedd983e) - See how an OData V4 controller extension uses getExtensionAPI in onAfterBinding.

## FIORI-16 A Fiori table shows 125 without a currency or unit. What should the CDS model provide?

**Level:** Advanced

**Short answer:** Link an amount to its currency field with @Semantics.amount.currencyCode and a quantity to its unit field with @Semantics.quantity.unitOfMeasure. Expose both the value and its reference field through the service. Check the metadata and the returned row.

**Reasoning and example:** For a sales item, NetAmount refers to CurrencyCode and Quantity refers to SalesUnit. A row can now distinguish 125 EUR from 125 KG.

If a projection renames a reference field, check the reference on the exposed entity. Verify that the request brings back the currency or unit and the UI has room to display it.

**Avoid this mistake:** A fixed EUR suffix mislabels foreign orders. The annotation describes the amount and leaves its value in the original currency.

**Read and verify this answer:**

- [ABAP CDS semantics for amounts and quantities](https://help.sap.com/docs/ABAP_PLATFORM_NEW/cc0c305d2fab47bd808adcad3ca7ee9d/fbcd3a59a94148f6adad80b9c97304ff.html) - Match each measure to its reference field and check the resulting OData semantics.

## FIORI-17 Why might a single click send several requests after a view is rendered again in SAPUI5?

**Level:** Core

**Short answer:** Check for duplicate event subscriptions. Use onInit for setup once per view instance and onExit to detach external listeners. onBeforeRendering and onAfterRendering can run repeatedly, before and after the view renders.

**Reasoning and example:** A controller subscribes to an event bus in onAfterRendering. Repeated renders can register the handler three times. One click publishes one event, but the handler requests the order three times.

Subscribe in onInit and unsubscribe in onExit with the same handler and listener. Compare the number of handler calls with the actual requests.

**Avoid this mistake:** Leaving a page can keep the view in the router’s cache. Navigation alone does not guarantee that onExit ran.

**Read and verify this answer:**

- [SAPUI5 controller lifecycle](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/121b8e6337d147af9819129e428f1f75.html?locale=en-US&state=PRODUCTION&version=202310.000) - Distinguish the lifetime of a controller from individual rendering cycles.

## FIORI-18 How do you reuse a dialog fragment in SAPUI5 without duplicate IDs?

**Level:** Advanced

**Short answer:** An XML fragment groups controls and has no controller of its own. In a view controller, call loadFragment once, store the returned promise immediately and reuse the dialog. By default, the view ID prefixes the fragment’s control IDs.

**Reasoning and example:** A buyer double-clicks Edit before the first dialog finishes loading. Both calls should await the same promise. After the dialog closes, the next click can reuse it with the newly selected order’s context.

For two simultaneous copies in one view, assign distinct fragment IDs. If loading fails, clear the rejected promise before retrying.

**Avoid this mistake:** Caching only the finished dialog leaves a race while it loads. Two calls can start creating controls with identical IDs.

**Read and verify this answer:**

- [XML fragments and reusable dialogs](https://learning.sap.com/courses/developing-uis-with-sapui5-1/implementing-and-instantiating-xml-fragments_bd9dc4a9-7c9f-40dc-967e-ff555716c0f1) - Follow loadFragment from the first click through the saved promise, ID prefix and dialog reuse.

## FIORI-19 Why does the detail page in SAPUI5 open from a list but fail on a direct link?

**Level:** Advanced

**Short answer:** Pass the record key in the route. navTo updates the URL hash, the router matches a pattern and the target displays the page. Bind the detail page from the matched route parameters so it can also open independently.

**Reasoning and example:** Define the orders/{orderId} route in manifest.json. The list passes 4711 to navTo. The detail controller uses attachPatternMatched to read orderId and bind the order. Test the URL in a fresh tab, then follow a link to another order.

A launchpad intent resolves the application. The app’s router takes care of navigation inside it.

**Avoid this mistake:** A selected row kept only in the previous controller disappears on reload. A visible row number can also change after sorting.

**Read and verify this answer:**

- [SAPUI5 routes with mandatory parameters](https://learning.sap.com/courses/developing-uis-with-sapui5-1/navigating-to-routes-with-mandatory-parameters_e6978588-dc8c-4e23-8dfe-34edf19b278a) - Follow the route argument from navTo to the detail controller’s patternMatched event.
- [Intent-based navigation](https://help.sap.com/docs/ABAP_PLATFORM_NEW/a7b390faab1140c087b8926571e942b7/bd8ae3d327ab4541bcce8e7353c046fc.html) - Separate launchpad target resolution from navigation within the app.

## FIORI-20 When do you use element, property and list binding together in SAPUI5?

**Level:** Core

**Short answer:** Element binding sets the context for an object. Property binding reads a value from it. List binding supplies contexts for a collection. Bind the parent once and use relative paths for the fields and child list.

**Reasoning and example:** With a JSONModel, call bindElement on the detail page for /Orders/0. Bind the customer text to {CustomerName} and the table’s items aggregation to {Items}. Each item row can display {Product} relative to that item.

When the page switches to /Orders/1, the name and item list follow the new order. Check that the controls use the same model.

**Avoid this mistake:** An absolute path such as /Orders/0/Items keeps showing the first order’s items even when the page displays the second order.

**Read and verify this answer:**

- [Element binding and inherited contexts](https://help.sap.com/docs/SAPUI5/fbdf2b2c05364a829185721c6ce5daa0/91f05e8b6f4d1014b6dd926db0e91070.html) - Check how bindElement changes the context inherited by child controls.
- [OData bindings and paging in SAPUI5](https://learning.sap.com/courses/developing-uis-with-sapui5-1/reading-data-through-an-odata-model_e7de231b-e1ae-46f9-a298-14da24ef940b) - Trace a relative property binding from its parent list binding.

## FIORI-21 How do OneTime, OneWay and TwoWay binding differ in SAPUI5?

**Level:** Core

**Short answer:** OneTime reads the initial value once. OneWay reflects model changes in the control. TwoWay also writes valid user edits back to the model. Check which modes the model supports and which mode the binding uses.

**Reasoning and example:** In a JSONModel, use OneTime for a fixed build label, OneWay for a calculated total and TwoWay for an editable quantity. Change the quantity, confirm the edit and inspect the model.

Then change the quantity through the model. The input should follow the change. The total needs its own calculation.

**Avoid this mistake:** TwoWay updates the model. Saving a change to the server depends on the model and its submission rules.

**Read and verify this answer:**

- [Models and binding modes in SAPUI5](https://learning.sap.com/courses/developing-uis-with-sapui5-1/working-with-models_e8a80842-2cb6-48e3-86b3-321d324f8f2f) - Compare the direction of updates and the defaults of different model types.
- [OData V4 binding modes](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/e37a0c323db94ea880ea0f5c9140fa08.html) - Check the binding modes supported by the SAPUI5 OData V4 model.

## FIORI-22 In SAPUI5, when should you use a formatter and when should you use a binding type?

**Level:** Advanced

**Short answer:** Use a formatter for one-way display conversion, such as a status code to a label. For editable fields, a binding type can format the value, parse user input and validate constraints before updating the model.

**Reasoning and example:** Use a formatter to map a status code to a localized label. For a quantity in a JSONModel, bind an input through sap.ui.model.type.Integer with a minimum of 1.

Try a valid quantity, letters and zero. The type should accept the number, reject invalid input and leave the last valid model value intact.

**Avoid this mistake:** Attaching a formatter to an editable value makes the binding one-way. A display conversion cannot tell SAPUI5 how to parse the edited text.

**Read and verify this answer:**

- [Formatter functions in SAPUI5](https://learning.sap.com/courses/developing-uis-with-sapui5-1/implementing-and-using-formatter-functions_c7f9608b-de6f-44a4-b022-98cab121a6d2) - Check what adding a formatter does to the direction of a binding.
- [SAPUI5 binding types and validation](https://learning.sap.com/courses/developing-uis-with-sapui5-1/using-data-types_d37f74ff-4075-405e-a0ca-7c05baf8bf7b) - Follow the formatting, parsing and validation steps when a user edits a field.

## FIORI-23 What replaces model.read for a collection when moving from OData V2 to V4 in SAPUI5?

**Level:** Advanced

**Short answer:** In V2, model.read can fetch a collection. In V4, create a list binding with bindList, then call requestContexts on it. Await the promise to get an array of contexts.

**Reasoning and example:** A controller needs the first ten orders for a preview. Bind /Orders with a stable sort and call requestContexts(0, 10). On each context, use getProperty for an order number already loaded or await requestProperty to fetch it.

If a table already has the required filtered list binding, consider using it instead of creating a second binding and an extra request.

**Avoid this mistake:** V2 code may look for a results array on the response. After await binding.requestContexts(0, 10), iterate over the contexts directly.

**Read and verify this answer:**

- [Manual reads in the SAPUI5 OData V2 model](https://help.sap.com/docs/SAPUI5/3f47ec0c79a547aeaa23090b74c9520c/6c47b2b39db9404582994070ec3d57a2.html?version=1.120) - Locate the manual read operation on the V2 model.
- [Reading OData V4 data in a controller](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/17b30ac2d5474078be31e695e97450cc.html) - Follow bindList, requestContexts and access to a property on an individual context.

## FIORI-24 SAPUI5 shows an OData V4 error in the message list. Why is the input still unmarked?

**Level:** Advanced

**Short answer:** Check the message target. For a field error, the resolved target must match the input’s binding path, including the entity key. A message without a target can appear in the message list without identifying any particular field.

**Reasoning and example:** Order 4711 has an invalid quantity. Inspect the error response, then use getMessageModel from sap/ui/core/Messaging to examine the parsed message. Compare the resolved target with the context and property of the quantity input.

An error for the whole order or for order 4712 cannot identify the quantity field on 4711. Correct the target and repeat the same edit.

**Avoid this mistake:** Hard-coding an error state on every quantity input can mark rows the backend accepted.

**Read and verify this answer:**

- [Server messages and targets in the OData V4 model](https://help.sap.com/docs/abap_platform/468a97775123488ab3345a0c48cadd8f/fbe1cb5613cf4a40a841750bf813238e.html) - Compare bound and unbound messages and how the model resolves a field target.
- [SAPUI5 message model](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/8956f0a223284d729900ebad4ca88356.html) - Check how to inspect displayed messages with the public Messaging module.

## FIORI-25 The service responds quickly but sap.m.Table freezes. What do you measure?

**Level:** Advanced

**Short answer:** Measure the gap between response completion and a usable table. Profile binding work and rendering. Check how many rows and controls are created. Reduce the initial row count, simplify complex cells and use growing where appropriate.

**Reasoning and example:** A read-only table renders 600 orders with several controls per cell. With the same test data, compare the original page with one that starts at 30 rows. Then simplify the cells and measure again.

Check the requests too. Apply restrictive filters on the server if the app still downloads far more data than users need.

**Avoid this mistake:** Enabling growing on a JSONModel after loading all 600 records can reduce initial rendering work, but those records have already crossed the network.

**Read and verify this answer:**

- [Choosing a table in SAPUI5 for a large result set](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/148892ff9aea4a18b912829791e38f3e.html) - Check the guidance on table choice, cell complexity, filtering and the number of items.
- [OData bindings and paging in SAPUI5](https://learning.sap.com/courses/developing-uis-with-sapui5-1/reading-data-through-an-odata-model_e7de231b-e1ae-46f9-a298-14da24ef940b) - Look at the initial OData request and the next page when growing is enabled.

## FIORI-26 When is a QUnit test enough in SAPUI5 and when would you add OPA5?

**Level:** Advanced

**Short answer:** Use QUnit to test a small function with controlled inputs. Use OPA5 with QUnit to interact with controls, wait for a UI condition and check a user journey.

**Reasoning and example:** Test a status formatter in QUnit with open, closed and unknown status codes. In OPA5, start the app with known orders, select order 4711 and use waitFor to check that its detail page displays the correct status.

If the formatter test passes but the page is wrong, inspect the route, field binding and test data.

**Avoid this mistake:** A fixed delay makes the test depend on machine speed. A passing journey with a mock service still leaves the real backend integration untested.

**Read and verify this answer:**

- [Unit testing a formatter with QUnit](https://learning.sap.com/courses/advanced-sapui5-development/performing-unit-tests-with-qunit_a0276b9b-1753-423c-b4a6-5e42376d0c8b) - Review a unit test with an isolated formatter and explicit assertions.
- [Integration testing with OPA5](https://learning.sap.com/courses/advanced-sapui5-development/performing-integration-tests-with-one-page-acceptance-opa5-tests_da92f900-b08f-4ec2-bd3d-5c7184ce6927) - Trace how waitFor locates controls and checks the expected outcome in an integration test.

## FIORI-27 When would you use Flexible Column Layout in SAP Fiori elements?

**Level:** Core

**Short answer:** Use it when people switch between a list and the details of several records. A wide screen can show both pages side by side. On a phone, the next page takes over the available space.

**Reasoning and example:** A buyer checks delivery dates on several orders. Keep the List Report open in the first column and show the selected order’s Object Page in the second.

For a wide item table, let the buyer expand the detail page to full screen.

**Avoid this mistake:** Test the Back action on a narrow screen. A workflow that requires both pages to be visible at once breaks there.

**Read and verify this answer:**

- [Flexible Column Layout in Fiori elements](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/e762257125b34513b0859faa1610b09e.html) - Compare list and detail navigation with full-screen behavior.
- [Layout behavior on small screens](https://help.sap.com/docs/SAPUI5/7d0efeaa9ccd4731afb386284cfdc3a9/3b9f760da5b64adf8db7f95247879086.html) - Check how the active column changes on a small screen.

## FIORI-28 Why is a field group missing from a Fiori elements Object Page?

**Level:** Advanced

**Short answer:** Check the link between the facet and the group. In ABAP CDS, @UI.fieldGroup collects the fields. Set @UI.facet to type #FIELDGROUP_REFERENCE and match its targetQualifier to the group’s qualifier.

**Reasoning and example:** Group Street and City under the qualifier Delivery. Set the facet’s targetQualifier to Delivery. In the exposed annotations, look for a reference to @UI.FieldGroup#Delivery on the correct entity.

If the reference is present, check whether the facet or its fields are hidden.

**Avoid this mistake:** A facet ID identifies the facet itself. Giving it the same ID as the group does not set the target.

**Read and verify this answer:**

- [Field groups and object page facets](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/7d7a0c467e944ac8bcac751f8ab1e342.html) - Follow the reference from UI.Facets to a qualified UI.FieldGroup in ABAP CDS and XML.

## FIORI-29 How do you show a plant code and its name together in Fiori elements?

**Level:** Core

**Short answer:** Common.Text links the code to its description. UI.TextArrangement sets the display order. In a read-only OData V4 field, use TextLast for the code first or TextFirst for the name first.

**Reasoning and example:** For Plant 1000, let Common.Text point to PlantName. With PlantName set to Berlin, TextLast shows 1000 (Berlin). If only 1000 appears, check the text path in the metadata and the value returned for that row.

**Avoid this mistake:** The value help dialog can use annotations from a different entity. Its display can differ from the field on the page.

**Read and verify this answer:**

- [Text arrangement and field control in OData V4](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/f49a0f7eaafe444daf4cd62d48120ad0.html?locale=en-US&state=PRODUCTION&version=1.146) - Compare text arrangements for display fields and the value help dialog.

## FIORI-30 Fiori elements highlights the status field. How do you flag the whole table row?

**Level:** Advanced

**Short answer:** Set UI.Criticality on the UI.LineItem collection and point it to a property on each row. Criticality on a single UI.DataField affects just that field.

**Reasoning and example:** Expose DeliveryCriticality alongside DeliveryStatus. Return 1 for an overdue delivery and 3 for an on-time delivery. Check the annotation target and both values in the response.

The table can now mark each row while the status text explains why.

**Avoid this mistake:** A business status code can have a different meaning from the criticality value. Map it explicitly and keep the status text visible.

**Read and verify this answer:**

- [Highlighting table rows by criticality](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/0d501b16e43d45d0a19ae54a3be883d3.html) - Compare criticality on the collection and on a single field. Check the supported values.

## FIORI-31 Why can a user edit a field on the Object Page but only read it in the table?

**Level:** Advanced

**Short answer:** In Fiori elements for OData V4, check Common.FieldControl on the property and where the field is used. A UI.LineItem entry can restrict editing in the table while a UI.FieldGroup on the form allows it.

**Reasoning and example:** The order note is editable in the service. In edit mode, check whether the table’s data field has ReadOnly. Compare it with the form. If the property uses a dynamic field control path, inspect the control value for the same order.

**Avoid this mistake:** An editable control cannot grant update permission. The service must still check whether the user may change the order.

**Read and verify this answer:**

- [Text arrangement and field control in OData V4](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/f49a0f7eaafe444daf4cd62d48120ad0.html?locale=en-US&state=PRODUCTION&version=1.146) - Check field control on the property and on individual uses in UI.LineItem and UI.FieldGroup.

## FIORI-32 How do you translate a message that includes an order number in SAPUI5?

**Level:** Core

**Short answer:** Store the complete sentence in an i18n resource bundle with a {0} placeholder. In the controller, call getText with the key and an array containing the order number. Each translation can position the number naturally.

**Reasoning and example:** Give orderSaved the English text “Order {0} saved”. For an asynchronous ResourceModel, await getResourceBundle() first. Calling bundle.getText("orderSaved", [orderId]) with orderId 4711 returns “Order 4711 saved”.

**Avoid this mistake:** Concatenating translated fragments around the number fixes the word order and can produce an awkward translation.

**Read and verify this answer:**

- [Resource models and text placeholders](https://learning.sap.com/courses/developing-uis-with-sapui5-1/working-with-a-resource-model_da9e4eef-3a80-4db7-b23f-e318ffd6a5e7) - Check how getText replaces indexed placeholders and how to obtain the resource bundle.

## FIORI-33 How do you combine AND and OR in a list filter in SAPUI5?

**Level:** Core

**Short answer:** Nest sap.ui.model.Filter objects. Use and: false for alternatives inside one group, then and: true to combine that group with a required condition. Apply the outer filter to the list binding.

**Reasoning and example:** Show open orders where the search term matches either the customer name or the city. Combine the two Contains filters with OR. Then combine that result with Status equal to Open using AND.

Test a closed order in a matching city. It must stay out of the list.

**Avoid this mistake:** A single OR across all three conditions also admits closed orders and open orders that miss the search term.

**Read and verify this answer:**

- [SAPUI5 Filter API](https://ui5.sap.com/#/api/sap.ui.model.Filter) - See the Filter constructor options for nested filters and the and flag.

## FIORI-34 Why can a saved UI adaptation break after an app update in SAPUI5?

**Level:** Advanced

**Short answer:** Check whether the affected controls still have the same stable IDs. SAPUI5 flexibility uses IDs to find adaptation targets. Give the view and its controls explicit IDs and keep them stable across releases.

**Reasoning and example:** A key user moved the supplier field. Keep its local XML ID supplier and its view ID unchanged. In the controller, use this.byId("supplier"). For a control created in JavaScript, the view’s createId adds its prefix.

**Avoid this mistake:** A generated runtime ID can change when a different control is created first. Copying that ID from the DOM makes tests and lookups fragile.

**Read and verify this answer:**

- [Stable IDs in SAPUI5](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/f51dbb78e7d5448e838cdc04bdf65403.html?locale=en-US&state=PRODUCTION&version=1.154) - Review stable IDs for views, controls, flexibility changes and local lookup.

## FIORI-35 How do you load OData V4 data automatically but send edits only on Save in SAPUI5?

**Level:** Advanced

**Short answer:** Use $$groupId for reads and $$updateGroupId for writes. Keep reads in $auto. Assign edits to an application group with SubmitMode.API and call submitBatch for that group on Save.

**Reasoning and example:** Set $$updateGroupId to orderEdit on the binding that owns the order changes. Edit the note and inspect the network traffic. The update should wait until the app calls model.submitBatch("orderEdit").

Then check for service errors and any changes still pending in that group.

**Avoid this mistake:** Two editors sharing the same update group can submit each other’s pending changes. Give independent Save actions separate groups.

**Read and verify this answer:**

- [SAPUI5 OData V4 batch control](https://help.sap.com/docs/SAPUI5/3f47ec0c79a547aeaa23090b74c9520c/74142a38e3d4467c8d6a70b28764048f.html?locale=en-US&state=PRODUCTION&version=1.120) - Check binding group IDs, submission modes and the scope of submitBatch.

## FIORI-36 SAPUI5 received an OData V4 validation error. Why is context.created() still pending?

**Level:** Advanced

**Short answer:** A validation error leaves the new row transient. The created() promise stays pending so the user can correct it. Show the service message and, for SubmitMode.API, submit the same update group again.

**Reasoning and example:** The server rejects a quantity of 0. Check the createCompleted event for this attempt and show the error. Change the quantity to 2 on the original context and call submitBatch again. When creation succeeds, the original created() promise resolves.

Deleting the transient row instead cancels creation and rejects the promise.

**Avoid this mistake:** Calling create again adds a second transient row. Both rows could be submitted on the next save.

**Read and verify this answer:**

- [Creating an entity with the OData V4 model](https://help.sap.com/docs/SAPUI5/fbdf2b2c05364a829185721c6ce5daa0/c9723f8265f644af91c0ed941e114d46.html) - Follow a transient context through a failed POST, correction and retry.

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
- [CDS metadata extensions](https://help.sap.com/docs/abap-cloud/abap-data-models/metadata-extensions)
- [Service Modeler and local annotations](https://help.sap.com/docs/bas/developing-sap-fiori-app-in-sap-business-application-studio/visualizing-annotations-with-service-modeler)
- [Table personalization in Fiori elements for OData V4](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/3e2b4d212b66481a829ccef1dc0ca16b.html)
- [Table columns and visibility in Fiori elements](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/c0f6592a592e47f9bb6d09900de47412.html)
- [List Report views and presentation variants](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/37aeed74e17a42caa2cba3123f0c15fc.html)
- [Default filter values in Fiori elements](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/f27ad7bc1f9c4b0d947b1fb18c37e94c.html)
- [Action availability in Fiori elements for OData V4](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/cbf16c599f2d4b8796e3702f7d4aae6c.html)
- [Custom actions in Fiori elements](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/7619517a92414e27b71f02094bd08d06.html)
- [Fiori elements controller extensions](https://learning.sap.com/courses/developing-an-sap-fiori-elements-app-based-on-a-cap-odata-v4-service/using-controller-extensions_f47e841f-2dd8-4b88-ba5e-39c0eedd983e)
- [ABAP CDS semantics for amounts and quantities](https://help.sap.com/docs/ABAP_PLATFORM_NEW/cc0c305d2fab47bd808adcad3ca7ee9d/fbcd3a59a94148f6adad80b9c97304ff.html)
- [SAPUI5 controller lifecycle](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/121b8e6337d147af9819129e428f1f75.html?locale=en-US&state=PRODUCTION&version=202310.000)
- [XML fragments and reusable dialogs](https://learning.sap.com/courses/developing-uis-with-sapui5-1/implementing-and-instantiating-xml-fragments_bd9dc4a9-7c9f-40dc-967e-ff555716c0f1)
- [SAPUI5 routes with mandatory parameters](https://learning.sap.com/courses/developing-uis-with-sapui5-1/navigating-to-routes-with-mandatory-parameters_e6978588-dc8c-4e23-8dfe-34edf19b278a)
- [Element binding and inherited contexts](https://help.sap.com/docs/SAPUI5/fbdf2b2c05364a829185721c6ce5daa0/91f05e8b6f4d1014b6dd926db0e91070.html)
- [OData bindings and paging in SAPUI5](https://learning.sap.com/courses/developing-uis-with-sapui5-1/reading-data-through-an-odata-model_e7de231b-e1ae-46f9-a298-14da24ef940b)
- [Models and binding modes in SAPUI5](https://learning.sap.com/courses/developing-uis-with-sapui5-1/working-with-models_e8a80842-2cb6-48e3-86b3-321d324f8f2f)
- [OData V4 binding modes](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/e37a0c323db94ea880ea0f5c9140fa08.html)
- [Formatter functions in SAPUI5](https://learning.sap.com/courses/developing-uis-with-sapui5-1/implementing-and-using-formatter-functions_c7f9608b-de6f-44a4-b022-98cab121a6d2)
- [SAPUI5 binding types and validation](https://learning.sap.com/courses/developing-uis-with-sapui5-1/using-data-types_d37f74ff-4075-405e-a0ca-7c05baf8bf7b)
- [Manual reads in the SAPUI5 OData V2 model](https://help.sap.com/docs/SAPUI5/3f47ec0c79a547aeaa23090b74c9520c/6c47b2b39db9404582994070ec3d57a2.html?version=1.120)
- [Reading OData V4 data in a controller](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/17b30ac2d5474078be31e695e97450cc.html)
- [Server messages and targets in the OData V4 model](https://help.sap.com/docs/abap_platform/468a97775123488ab3345a0c48cadd8f/fbe1cb5613cf4a40a841750bf813238e.html)
- [SAPUI5 message model](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/8956f0a223284d729900ebad4ca88356.html)
- [Choosing a table in SAPUI5 for a large result set](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/148892ff9aea4a18b912829791e38f3e.html)
- [Unit testing a formatter with QUnit](https://learning.sap.com/courses/advanced-sapui5-development/performing-unit-tests-with-qunit_a0276b9b-1753-423c-b4a6-5e42376d0c8b)
- [Integration testing with OPA5](https://learning.sap.com/courses/advanced-sapui5-development/performing-integration-tests-with-one-page-acceptance-opa5-tests_da92f900-b08f-4ec2-bd3d-5c7184ce6927)
- [Flexible Column Layout in Fiori elements](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/e762257125b34513b0859faa1610b09e.html)
- [Layout behavior on small screens](https://help.sap.com/docs/SAPUI5/7d0efeaa9ccd4731afb386284cfdc3a9/3b9f760da5b64adf8db7f95247879086.html)
- [Field groups and object page facets](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/7d7a0c467e944ac8bcac751f8ab1e342.html)
- [Text arrangement and field control in OData V4](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/f49a0f7eaafe444daf4cd62d48120ad0.html?locale=en-US&state=PRODUCTION&version=1.146)
- [Highlighting table rows by criticality](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/0d501b16e43d45d0a19ae54a3be883d3.html)
- [Resource models and text placeholders](https://learning.sap.com/courses/developing-uis-with-sapui5-1/working-with-a-resource-model_da9e4eef-3a80-4db7-b23f-e318ffd6a5e7)
- [SAPUI5 Filter API](https://ui5.sap.com/#/api/sap.ui.model.Filter)
- [Stable IDs in SAPUI5](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/f51dbb78e7d5448e838cdc04bdf65403.html?locale=en-US&state=PRODUCTION&version=1.154)
- [Creating an entity with the OData V4 model](https://help.sap.com/docs/SAPUI5/fbdf2b2c05364a829185721c6ce5daa0/c9723f8265f644af91c0ed941e114d46.html)
