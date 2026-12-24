# Worked code examples

Read these excerpts alongside their linked questions in the app. Select a step there to highlight the important lines. These are teaching fragments with stated prerequisites, not complete activated SAP applications.

## Trace a classic function exit in sales order processing

Start at the call site to see which data the exit can use.

Questions: [ENH-04](https://abap-interview-studio.pages.dev/#q-ENH-04), [ENH-03](https://abap-interview-studio.pages.dev/#q-ENH-03), [RICEFW-03](https://abap-interview-studio.pages.dev/#q-RICEFW-03)

**Where this belongs:** The host is SAPMV45A in classic SD. This excerpt uses the documented interface of EXIT_SAPMV45A_003 with illustrative caller variables of the corresponding types. Verify the interface in your release.

```abap
CALL CUSTOMER-FUNCTION '003'
  EXPORTING
    xvbak     = ls_header
    xvbuk     = ls_status
    xkomk     = ls_pricing
  IMPORTING
    lvf_subrc = result_code
  TABLES
    xvbfa     = lt_flow
    xvbap     = lt_items
    xvbup     = lt_item_status.
```

**Read it step by step:**

1. **Find the function module** (lines 1): The program name SAPMV45A and suffix 003 identify EXIT_SAPMV45A_003. Check its enhancement in SMOD and the assigned project in CMOD.
2. **Supply the header** (lines 2, 3, 4, 5): EXPORTING supplies the order header, status and pricing data. A function exit extends the processing logic without adding a screen or menu item.
3. **Read the reply** (lines 6, 7): The caller receives the application result in result_code. This field is separate from the ABAP system field sy-subrc.
4. **Pass the item tables** (lines 8, 9, 10, 11): The classic TABLES parameters carry the document flow, items and their statuses. Check the exit documentation before changing any rows.

**What happens:** If the exit is inactive, ABAP skips the call. A breakpoint inside the function module stays silent and sy-subrc retains its previous value.

**Scope:** Implement the designated customer include in the CMOD project. Leave the delivered call site unchanged.

**Primary references:**

- [SAP customer exits and CMOD projects](https://help.sap.com/docs/SUPPORT_CONTENT/abap/3353525722.html)
- [ABAP keyword documentation for CALL CUSTOMER-FUNCTION](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-customer-function)

## Distinguish BAdI selection from the method call

A single-use BAdI must resolve to one implementation before the amount can be checked.

Questions: [ENH-06](https://abap-interview-studio.pages.dev/#q-ENH-06), [ENH-05](https://abap-interview-studio.pages.dev/#q-ENH-05), [ENH-07](https://abap-interview-studio.pages.dev/#q-ENH-07), [ENH-08](https://abap-interview-studio.pages.dev/#q-ENH-08), [ENH-09](https://abap-interview-studio.pages.dev/#q-ENH-09)

**Where this belongs:** The host method uses a fictional single-use BAdI Z_AMOUNT_CHECK with a COUNTRY filter. Its VALIDATE method imports AMOUNT. The caller has compatible country_code and net_amount values and declares ZCX_CHECK_CONFIG, a custom exception whose constructor accepts PREVIOUS.

```abap
DATA lo_check TYPE REF TO z_amount_check.

TRY.
    GET BADI lo_check
      FILTERS country = country_code.
  CATCH cx_badi_not_implemented
        cx_badi_multiply_implemented
        INTO DATA(lx_selection).
    RAISE EXCEPTION TYPE zcx_check_config
      EXPORTING previous = lx_selection.
ENDTRY.

CALL BADI lo_check->validate
  EXPORTING amount = net_amount.
```

**Read it step by step:**

1. **Type the reference** (lines 1): The reference is typed with the BAdI definition. The caller has no dependency on a particular implementation class.
2. **Select by country** (lines 4, 5): GET BADI evaluates the COUNTRY filter. When debugging, compare country_code with the conditions on active implementations.
3. **Handle selection errors** (lines 6, 7, 8, 9, 10): If selection yields no implementation or more than one, the wrapper preserves the original exception in PREVIOUS. The caller can distinguish both causes.
4. **Run the check** (lines 13, 14): CALL BADI invokes VALIDATE on the selected implementation. The amount is method input, while the country was a selection criterion.

**What happens:** With one match, VALIDATE receives the amount. With no match and no applicable default or fallback, the caller receives ZCX_CHECK_CONFIG before VALIDATE can run.

**Scope:** The catch block covers selection only. Handle business errors from VALIDATE according to its interface. A multiple-use BAdI has different selection rules.

**Primary references:**

- [ABAP kernel selection with GET BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/get-badi)
- [Single and multiple use of a BAdI](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/46a2cfc13d25463b8b9a3d2a3c3ba0d9/e45c3642eca5033be10000000a1550b0.html)
- [ABAP keyword documentation for CALL BADI](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/call-badi)

## Insert a step or replace the freight calculation

The section contains the calculation and its limit check. The point follows both steps.

Questions: [ENH-10](https://abap-interview-studio.pages.dev/#q-ENH-10), [RICEFW-04](https://abap-interview-studio.pages.dev/#q-RICEFW-04), [ENH-13](https://abap-interview-studio.pages.dev/#q-ENH-13)

**Where this belongs:** This is the provider’s source in a custom classic ABAP program. Z_SHIPPING is an illustrative simple enhancement spot for source code. The amount fields are declared in one currency and freight is writable.

```abap
ENHANCEMENT-SECTION calculate_freight SPOTS z_shipping.
  freight = base_fee + surcharge.
  IF freight > fee_limit.
    freight = fee_limit.
  ENDIF.
END-ENHANCEMENT-SECTION.

ENHANCEMENT-POINT after_freight SPOTS z_shipping.
```

**Read it step by step:**

1. **Locate the section** (lines 1, 6): The provider gives the section a name and associates it with Z_SHIPPING. An active replacement takes over every statement between the two markers.
2. **Check the limit** (lines 2, 3, 4, 5): A replacement needs to preserve the limit if the business rule still applies. Compare this block again after an upgrade.
3. **Find the insertion point** (lines 8): The provider explicitly marks a position for extra code, such as a trace of the final amount. Without an implementation the point adds no behavior.

**What happens:** With a base fee of 90, a surcharge of 25 and a limit of 100, the original section produces 100. A replacement that only adds the two amounts produces 115.

**Scope:** In a delivered SAP program, use the options already provided. Adding these declarations directly to SAP source would be a modification.

**Primary references:**

- [ABAP keyword documentation for ENHANCEMENT-POINT](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/enhancement-point)
- [ABAP keyword documentation for ENHANCEMENT-SECTION](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/enhancement-section)

## Trace an early return before an implicit enhancement

Would a log entry inserted just before ENDMETHOD record every call?

Questions: [ENH-11](https://abap-interview-studio.pages.dev/#q-ENH-11), [RICEFW-04](https://abap-interview-studio.pages.dev/#q-RICEFW-04)

**Where this belongs:** This classic ABAP method has an implicit enhancement option immediately before ENDMETHOD. The method imports completed of type abap_bool and the three amounts saved_fee, base_fee and surcharge. It returns fee in the same currency.

```abap
METHOD recalculate_fee.
  fee = saved_fee.
  IF completed = abap_true.
    RETURN.
  ENDIF.

  fee = base_fee + surcharge.
ENDMETHOD.
```

**Read it step by step:**

1. **Follow the completed order** (lines 2, 3, 4, 5): For a completed order the method returns the saved fee. RETURN leaves the method immediately.
2. **Follow the open order** (lines 7): For an open order the recalculation replaces the saved value with the base fee plus the surcharge.
3. **Locate the implicit option** (lines 8): The option is just before this line. Display implicit enhancement options in the ABAP Editor to see the position. It has no ENHANCEMENT-POINT declaration.

**What happens:** With saved_fee = 80, base_fee = 90 and surcharge = 5, a completed order returns 80 and skips the proposed log entry. An open order reaches that position with 95.

**Scope:** The excerpt shows the original method. No logging code has been added. An end-of-method source enhancement only runs on paths that reach its position.

**Primary references:**

- [Implicit enhancement options in ABAP source code](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_752/46a2cfc13d25463b8b9a3d2a3c3ba0d9/29e59441026aae5fe10000000a1550b0.html)
- [ABAP keyword documentation for RETURN](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/return)

## Give the business rule business values

The eligibility calculation can run without an HTTP request, database row or RAP message object.

Questions: [CLOUD-15](https://abap-interview-studio.pages.dev/#q-CLOUD-15)

**Where this belongs:** Method body of your own policy class. amount and minimum are importing decfloat34 values; blocked is an importing abap_bool; result is the returning abap_bool. The caller supplies values and translates the result into its UI or service response.

```abap
METHOD is_eligible.
  result = xsdbool(
    amount >= minimum
    AND blocked = abap_false ).
ENDMETHOD.
```

**Read it step by step:**

1. **Calculate one business decision** (lines 2, 3, 4): The method compares the amount and blocked flag. It does not read an HTTP request, issue SQL or build a framework message.
2. **Return a simple result** (lines 2): The caller receives abap_true or abap_false. A RAP adapter can report the decision without making the policy class depend on RAP response types.

**What happens:** For amount 500, minimum 300 and blocked = abap_false, the result is true. A unit test can check that rule without an HTTP server or a database.

**Scope:** A deliberately small policy, not a complete approval process or authorization check. Keep permission checks, currency rules, meaningful rejection reasons and transaction ownership in the complete design. No SAP execution is claimed.

**Primary references:**

- [SAP Clean ABAP: methods and testability](https://github.com/SAP/styleguides/blob/main/clean-abap/CleanABAP.md)

## The wrapper still calls a dependency

Renaming a call or converting its result does not change the release status of the API behind it.

Questions: [CORE-08](https://abap-interview-studio.pages.dev/#q-CORE-08), [GOV-03](https://abap-interview-studio.pages.dev/#q-GOV-03)

**Where this belongs:** Method body of a custom wrapper in a classic component on a system that permits this design. dependency is a bound object with a declared read_order method; order_id and result use your custom public types. Assume the implementation behind dependency was checked and still uses an unreleased SAP object. No particular SAP API is invented here.

```abap
METHOD read_order.
  DATA(ls_order) = dependency->read_order(
    order_id = order_id ).
  result = CORRESPONDING #( ls_order ).
ENDMETHOD.
```

**Read it step by step:**

1. **Follow the actual call** (lines 2, 3): This is the next dependency to inspect. Releasing the custom wrapper for its callers does not release the SAP object used underneath.
2. **Separate mapping from classification** (lines 4): Mapping into your own result type can protect callers from some interface changes. It cannot remove the implementation's original dependency or upgrade risk.

**What happens:** The caller sees a small custom interface, but the dependency still needs its real classification, an owner, tests and a replacement plan. The whole chain has not become Level A.

**Scope:** Illustrative wrapper body with prerequisite types and methods, not a workaround for restricted ABAP Cloud or Public Edition. Inspect actual SAP calls and configured implementations; this fragment alone cannot establish a Clean Core level.

**Primary references:**

- [SAP Learning: Clean Core checks and release contracts](https://learning.sap.com/courses/practicing-clean-core-extensibility-for-sap-s-4hana-cloud/creating-tier-2-cloud-apis_a75bf2cd-815c-42bb-8d3b-2bba4931ecad)

## Singleton: two calls, one reference

The static reference retains the object. CREATE PRIVATE alone is not enough.

Questions: [OO-11](https://abap-interview-studio.pages.dev/#q-OO-11), [OO-16](https://abap-interview-studio.pages.dev/#q-OO-16), [PAT-09](https://abap-interview-studio.pages.dev/#q-PAT-09)

**Where this belongs:** Local class definitions and implementations in a teaching report or class pool.

```abap
CLASS lcl_settings DEFINITION FINAL CREATE PRIVATE.
  PUBLIC SECTION.
    CLASS-METHODS get_instance
      RETURNING VALUE(instance) TYPE REF TO lcl_settings.
  PRIVATE SECTION.
    CLASS-DATA shared_instance TYPE REF TO lcl_settings.
ENDCLASS.

CLASS lcl_settings IMPLEMENTATION.
  METHOD get_instance.
    IF shared_instance IS NOT BOUND.
      shared_instance = NEW #( ).
    ENDIF.
    instance = shared_instance.
  ENDMETHOD.
ENDCLASS.

" Inside the caller's executable method:
" DATA(first) = lcl_settings=>get_instance( ).
" DATA(second) = lcl_settings=>get_instance( ).
" ASSERT first = second.
```

**Read it step by step:**

1. **Control creation** (lines 1, 3, 4, 6): Callers cannot use NEW directly. They request the object through get_instance. The class retains one reference in CLASS-DATA.
2. **Create once, reuse later** (lines 11, 12, 14): The first call creates the object. Later calls skip NEW and return the already bound reference.
3. **Check the lifetime** (lines 19, 20, 21): Put these statements in an executable method and remove the comment markers. Both references are equal within this internal session. Another session has its own static data.

**What happens:** The caller gets the same instance twice in one internal session.

**Scope:** This demonstrates instance lifetime, not a configuration loader. No shared memory, locking or automatic cache invalidation is implemented. Do not keep order-specific mutable state here.

**Primary references:**

- [SAP: Singleton buffer implementation](https://help.sap.com/docs/CP/c0d02c4330c34b3abca88bdd57eaccfc/71c0abf0e9bc4e3c84f82183890bd792.html?locale=en-US)

## Facade: one preview operation, three collaborators

The UI asks for a delivery preview. The facade coordinates the details.

Questions: [OO-10](https://abap-interview-studio.pages.dev/#q-OO-10), [OO-16](https://abap-interview-studio.pages.dev/#q-OO-16), [PAT-03](https://abap-interview-studio.pages.dev/#q-PAT-03)

**Where this belongs:** Method body of your application facade. The three collaborators are injected interfaces with the methods shown below.

```abap
METHOD preview_delivery.
  DATA(ls_order) = order_reader->read( order_id ).
  DATA(lt_packages) = packer->pack( ls_order ).
  result = carrier->estimate( lt_packages ).
ENDMETHOD.

" The UI only needs this operation:
" DATA(ls_preview) = delivery_facade->preview_delivery( order_id ).
```

**Read it step by step:**

1. **Coordinate the steps** (lines 2, 3, 4): Read the order, calculate packages, then estimate delivery. If a collaborator raises a declared exception, the method does not continue to the next step.
2. **Keep the caller simple** (lines 7, 8): The caller knows preview_delivery instead of repeating all three steps. The facade still exposes its result and failures clearly.

**What happens:** Several callers can reuse one clearly named business operation.

**Scope:** Teaching fragment: define the facade signature, result type, interfaces, constructor injection and declared exceptions in your application. These are fictional collaborators, not released SAP APIs. This read-only preview does not create a LUW or issue COMMIT.

**Primary references:**

- [SAP examples: Facade](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/34_OO_Design_Patterns.md#facade)

## A table action with a shared changeset

Request atomic grouping for selected instances in a supporting Fiori elements client.

Questions: [RAP-16](https://abap-interview-studio.pages.dev/#q-RAP-16)

**Where this belongs:** Metadata extension of your own projection ZC_Order, which allows metadata extensions and exposes the Approve action through its service.

```sql
@Metadata.layer: #CORE
annotate entity ZC_Order with
{
  @UI.lineItem: [
    { position: 10 },
    { type: #FOR_ACTION,
      dataAction: 'Approve',
      label: 'Approve',
      invocationGrouping: #CHANGE_SET }
  ]
  OrderID;
}
```

**Read it step by step:**

1. **Expose the action** (lines 6, 7, 8): Use the actual exposed RAP action name. The label is presentation text; it does not create the action implementation.
2. **Choose the group** (lines 9): #CHANGE_SET requests one changeset for the selected instances. #ISOLATED is the default and allows independent changesets. Either may be carried in $batch.
3. **Verify the failure case** (lines 4, 9, 11): Select three orders, make one invalid, inspect metadata and the network payload, then verify that none of the grouped updates persisted. Do not infer grouping from the URL alone.

**What happens:** In the supported all-or-nothing scenario, one rejected order prevents the whole shared changeset from committing.

**Scope:** Requires a matching projection, behavior, service and supported Fiori elements/OData version. The annotation does not configure arbitrary freestyle clients or provide rollback for already committed remote effects.

**Primary references:**

- [SAP: UI.lineItem.invocationGrouping](https://help.sap.com/docs/abap-cloud/abap-keyword/ui-lineitem-invocationgrouping?locale=en-US)

## Check the change permission before acting

A denied check leaves the result false.

Questions: [DEVCORE-01](https://abap-interview-studio.pages.dev/#q-DEVCORE-01)

**Where this belongs:** Method body of a boolean authorization helper with IMPORTING company_code TYPE bukrs and RETURNING VALUE(allowed) TYPE abap_bool. Prerequisite: custom authorization object ZORDER already exists with exactly ACTVT and BUKRS and appropriate role values. The caller must reject false before any protected work.

```abap
CONSTANTS co_object TYPE c LENGTH 10 VALUE 'ZORDER'.
CONSTANTS co_change TYPE c LENGTH 2 VALUE '02'.
allowed = abap_false.
AUTHORITY-CHECK OBJECT co_object
  ID 'ACTVT' FIELD co_change
  ID 'BUKRS' FIELD company_code.
IF sy-subrc <> 0.
  RETURN.
ENDIF.
allowed = abap_true.
```

**Read it step by step:**

1. **Check the requested operation** (lines 3, 4, 5, 6): The result starts false. ACTVT 02 checks change permission, not display permission.
2. **Use the result immediately** (lines 7, 8, 9, 10): No intervening statement can overwrite sy-subrc. Every nonzero result returns false.

**What happens:** With the check active and before update processing, a display-only user fails the check for company code 1000. A user authorized for activity 02 in that company passes.

**Scope:** This helper only evaluates permission; it performs no business write. Do not trust a caller-supplied company without resolving it from the protected object. Framework operations still need their own authorization response contract.

**Primary references:**

- [SAP Learning: AUTHORITY-CHECK](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/using-the-authority-check-statement_a60b8989-12c1-4764-89b2-e168feae035d)

## Keep the second record with the same timestamp

Continue after the timestamp and ID together.

Questions: [DEVCORE-03](https://abap-interview-studio.pages.dev/#q-DEVCORE-03)

**Where this belongs:** Self-contained method-body illustration with fixed UTC timestamp fixtures in an internal table. It demonstrates a continuation predicate and a two-row page, not database extraction or a live cursor.

```abap
TYPES: BEGIN OF ty_change,
         changed_at TYPE timestamp,
         order_id   TYPE i,
       END OF ty_change.
DATA lt_changes TYPE SORTED TABLE OF ty_change
  WITH UNIQUE KEY changed_at order_id.
lt_changes = VALUE #(
  ( changed_at = '20261013090000' order_id = 7 )
  ( changed_at = '20261013090000' order_id = 9 )
  ( changed_at = '20261013090100' order_id = 10 ) ).
CONSTANTS co_after_time TYPE timestamp VALUE '20261013090000'.
CONSTANTS co_after_id TYPE i VALUE 7.
CONSTANTS co_upper_time TYPE timestamp VALUE '20261013090100'.
CONSTANTS co_page_size TYPE i VALUE 2.
DATA lt_page TYPE STANDARD TABLE OF ty_change WITH EMPTY KEY.
LOOP AT lt_changes INTO DATA(ls_change)
  WHERE ( changed_at > co_after_time OR
        ( changed_at = co_after_time AND order_id > co_after_id ) )
    AND changed_at <= co_upper_time.
  APPEND ls_change TO lt_page.
  IF lines( lt_page ) = co_page_size.
    EXIT.
  ENDIF.
ENDLOOP.
```

**Read it step by step:**

1. **Define a stable order** (lines 5, 6, 7, 8, 9, 10): The key sorts by changed_at, then order_id. Orders 7 and 9 share a timestamp.
2. **Continue after the complete pair** (lines 16, 17, 18, 19): Equal timestamps are included when their ID exceeds 7. The fixed upper time bounds this run.
3. **Keep the page bounded** (lines 20, 21, 22, 23, 24): Stop after two rows: 9 and 10. Advance the extraction checkpoint after the page and continuation are durably staged atomically, or after downstream confirmation if there is no durable stage. Delivery has its own state.

**What happens:** lt_page contains orders 9 and 10 in that order. Order 9 is retained even though its timestamp equals the checkpoint timestamp.

**Scope:** The source is frozen in memory. Translating this to SQL requires the same deterministic ORDER BY, a bounded row limit, suitable indexes and a source-specific delta contract. It does not solve late commits, deletes or concurrent changes.

**Primary references:**

- [SAP: ABAP SQL selection and ordering](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md)

## Fresh input for each calculator test

Both test orders must give the same results.

Questions: [DEVCORE-04](https://abap-interview-studio.pages.dev/#q-DEVCORE-04)

**Where this belongs:** Complete local teaching class and ABAP Unit test class, placed in a suitable local class/test include. Requires a release supporting REDUCE and inline constructor expressions. Fixture integers are unitless and deliberately small.

```abap
CLASS lcl_total DEFINITION FINAL.
  PUBLIC SECTION.
    TYPES ty_values TYPE STANDARD TABLE OF i WITH EMPTY KEY.
    CLASS-METHODS calculate IMPORTING lt_values TYPE ty_values
      RETURNING VALUE(total) TYPE i.
ENDCLASS.
CLASS lcl_total IMPLEMENTATION.
  METHOD calculate.
    total = REDUCE i( INIT sum = 0
      FOR number IN lt_values NEXT sum = sum + number ).
  ENDMETHOD.
ENDCLASS.
CLASS ltc_total DEFINITION FINAL FOR TESTING
  DURATION SHORT RISK LEVEL HARMLESS.
  PRIVATE SECTION.
    DATA lt_values TYPE lcl_total=>ty_values.
    METHODS setup.
    METHODS adds_values FOR TESTING.
    METHODS empty_is_zero FOR TESTING.
ENDCLASS.
CLASS ltc_total IMPLEMENTATION.
  METHOD setup.
    lt_values = VALUE #( ( 40 ) ( 60 ) ).
  ENDMETHOD.
  METHOD adds_values.
    cl_abap_unit_assert=>assert_equals(
      act = lcl_total=>calculate( lt_values ) exp = 100 ).
  ENDMETHOD.
  METHOD empty_is_zero.
    CLEAR lt_values.
    cl_abap_unit_assert=>assert_equals(
      act = lcl_total=>calculate( lt_values ) exp = 0 ).
  ENDMETHOD.
ENDCLASS.
```

**Read it step by step:**

1. **Test the real calculation** (lines 8, 9, 10, 11): The empty input returns the initial sum 0; otherwise the actual values are added.
2. **Reset before each test** (lines 22, 23, 24): The test framework runs setup separately before both test methods.
3. **Check normal and empty input** (lines 25, 26, 27, 28, 29, 30, 31, 32, 33): The assertions verify 100 and 0. Neither test relies on the other running first.

**What happens:** adds_values expects 100. empty_is_zero expects 0. setup restores 40 and 60 before each test, so clearing one test input cannot affect the other.

**Scope:** No database or remote call is made. No teardown is needed for this local-only fixture. HARMLESS describes that design; changing the tested code to write real data would require a new isolation and risk review.

**Primary references:**

- [SAP: ABAP Unit fixtures and examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/14_ABAP_Unit_Tests.md)
- [SAP: Test attributes](https://help.sap.com/saphelp_gbt10/helpdata/EN/49/25667929ac16b7e10000000a42189d/content.htm?no_cache=true)

## Filter storage locations by plant

Use the plant already entered on a goods receipt to narrow the storage location list.

Questions: [FIORI-06](https://abap-interview-studio.pages.dev/#q-FIORI-06)

**Where this belongs:** A RAP service exposes this projection and ZI_StorageLocationVH. The root entity ZI_GoodsReceipt has the single key ReceiptID. Both entities expose Plant and StorageLocation.

```sql
define root view entity ZC_GoodsReceipt
  provider contract transactional_query
  as projection on ZI_GoodsReceipt
{
  key ReceiptID,
      Plant,
      @Consumption.valueHelpDefinition: [{
        entity: {
          name: 'ZI_StorageLocationVH',
          element: 'StorageLocation'
        },
        additionalBinding: [{
          localElement: 'Plant',
          element: 'Plant',
          usage: #FILTER
        }]
      }]
      StorageLocation
}
```

**Read it step by step:**

1. **Choose the return field** (lines 7, 8, 9, 10, 18): The annotation on StorageLocation names the value help provider and the field to copy back when the user selects a row.
2. **Pass the plant as a filter** (lines 12, 13, 14, 15): localElement refers to the receipt. element refers to the provider. With #FILTER, selecting a row leaves the plant unchanged.

**What happens:** With Plant set to 1000, the value help lists storage locations for plant 1000.

**Scope:** Check the plant and storage location together on save. A user can change the plant after choosing a storage location.

**Primary references:**

- [CDS consumption annotations](https://help.sap.com/docs/ABAP_PLATFORM_NEW/cc0c305d2fab47bd808adcad3ca7ee9d/d60c0bf6798a481fb7412bc89934cb8a.html?locale=en-US&state=PRODUCTION&version=202510.002)
- [Value help in a RAP projection](https://help.sap.com/docs/abap-cloud/abap-rap/creating-consumption-view-and-business-services)

## Subscribe once per view

Refresh an order list once per event, even after the table renders again.

Questions: [FIORI-17](https://abap-interview-studio.pages.dev/#q-FIORI-17)

**Where this belongs:** Component.js declares sap/ui/core/EventBus as a dependency. The view contains a read-only table with local ID orders and an absolute OData V4 items binding.

```javascript
sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {
  "use strict";
  return Controller.extend("demo.controller.Orders", {
    onInit() {
      this._bus = this.getOwnerComponent().getEventBus();
      this._bus.subscribe("Orders", "Changed", this._refresh, this);
    },

    _refresh() {
      this.byId("orders").getBinding("items").refresh();
    },

    onExit() {
      this._bus.unsubscribe("Orders", "Changed", this._refresh, this);
    }
  });
});
```

**Read it step by step:**

1. **Register in onInit** (lines 4, 5, 6): The controller subscribes once on the component’s event bus. Rendering the view again adds no listeners.
2. **Refresh the binding** (lines 9, 10): The final argument to subscribe sets this inside _refresh to the controller, so byId can find the table.
3. **Remove the same listener** (lines 13, 14): Reuse the channel, event, function and listener instance. Calling bind again here would create a different function.

**What happens:** One Changed event on the Orders channel calls _refresh once for this view, even after several renders.

**Scope:** onExit runs when the view is destroyed. Navigating away can leave a cached view subscribed.

**Primary references:**

- [SAPUI5 controller lifecycle](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/121b8e6337d147af9819129e428f1f75.html?locale=en-US&state=PRODUCTION&version=202310.000)
- [Component event bus dependencies](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/28fcd55b04654977b63dacbee0552712.html?version=1.143)

## Reuse one edit dialog per view

Cache the promise before the first load finishes so a second call can share it.

Questions: [FIORI-18](https://abap-interview-studio.pages.dev/#q-FIORI-18)

**Where this belongs:** In SAPUI5 1.93 or later, demo.view.EditOrder is an XML fragment with one sap.m.Dialog root. The caller awaits getEditDialog(), sets the order context, opens the dialog and handles errors.

```javascript
sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {
  "use strict";
  return Controller.extend("demo.controller.OrderEditor", {
    getEditDialog() {
      if (!this._pDialog) {
        this._pDialog = this.loadFragment({
          name: "demo.view.EditOrder"
        }).catch((error) => {
          this._pDialog = undefined;
          throw error;
        });
      }
      return this._pDialog;
    }
  });
});
```

**Read it step by step:**

1. **Start one load** (lines 5, 6, 7): The controller holds the pending promise. By default, loadFragment prefixes control IDs with the view ID and adds the dialog to the view’s dependents.
2. **Allow a retry** (lines 8, 9, 10): If loading fails, clear the cached promise and pass the error to the caller. A later call can try again.
3. **Return the same promise** (lines 13): Both the first caller and a second caller get the same dialog instance once loading succeeds.

**What happens:** Two calls during one load create a single set of fragment controls in this view.

**Scope:** Use close() for reuse. If you destroy the dialog manually, clear the cached promise as well.

**Primary references:**

- [XML fragments and reusable dialogs](https://learning.sap.com/courses/developing-uis-with-sapui5-1/implementing-and-instantiating-xml-fragments_bd9dc4a9-7c9f-40dc-967e-ff555716c0f1)

## Validate quantity before updating the model

Compare a fixed label, a changing total and an editable quantity in one XML view.

Questions: [FIORI-21](https://abap-interview-studio.pages.dev/#q-FIORI-21), [FIORI-22](https://abap-interview-studio.pages.dev/#q-FIORI-22)

**Where this belongs:** The default JSONModel already contains BuildLabel, Total and the number 2 in Quantity. The i18n model supplies the quantity label.

```xml
<mvc:View xmlns:mvc="sap.ui.core.mvc" xmlns="sap.m">
  <VBox>
    <Text text="{path: '/BuildLabel', mode: 'OneTime'}" />
    <Text text="{path: '/Total', mode: 'OneWay'}" />
    <Label text="{i18n>quantity}" labelFor="quantity" />
    <Input id="quantity" value="{
      path: '/Quantity',
      mode: 'TwoWay',
      type: 'sap.ui.model.type.Integer',
      constraints: { minimum: 1 }
    }" />
  </VBox>
</mvc:View>
```

**Read it step by step:**

1. **Read once or follow changes** (lines 3, 4): OneTime keeps the initial build label. OneWay updates the displayed total when the model changes.
2. **Allow edits** (lines 6, 7, 8): TwoWay lets the model update the input and lets a valid edit update /Quantity.
3. **Parse and check** (lines 9, 10): The Integer type parses the text and checks the minimum before writing the value. A display formatter alone cannot validate input.

**What happens:** Enter 0 and leave the field. Quantity stays at 2 in the model. Enter 3 and leave the field again. The model now holds 3.

**Scope:** The binding does not calculate Total. Application logic must update that property when the quantity changes.

**Primary references:**

- [Models and binding modes in SAPUI5](https://learning.sap.com/courses/developing-uis-with-sapui5-1/working-with-models_e8a80842-2cb6-48e3-86b3-321d324f8f2f)
- [SAPUI5 binding types and validation](https://learning.sap.com/courses/developing-uis-with-sapui5-1/using-data-types_d37f74ff-4075-405e-a0ca-7c05baf8bf7b)

## Read the first ten order IDs with OData V4

Request a short preview without attaching a table or keeping a list binding alive.

Questions: [FIORI-23](https://abap-interview-studio.pages.dev/#q-FIORI-23)

**Where this belongs:** The SAPUI5 OData V4 model exposes /Orders with a unique, sortable OrderID. The caller awaits readOrderPreview(model) and handles request failures.

```javascript
async function readOrderPreview(model) {
  const binding = model.bindList(
    "/Orders", undefined, undefined, undefined,
    { $select: "OrderID", $orderby: "OrderID" }
  );
  try {
    const contexts = await binding.requestContexts(0, 10);
    return contexts.map(context => context.getProperty("OrderID"));
  } finally {
    binding.destroy();
  }
}
```

**Read it step by step:**

1. **Create a dedicated binding** (lines 2, 3, 4): The fifth argument sets query options. Request OrderID and sort by that unique field for a predictable first page.
2. **Read a range of contexts** (lines 7, 8): requestContexts takes a start index and a length. Once the contexts arrive, getProperty reads the requested ID from each one.
3. **Release the binding** (lines 9, 10): The function returns plain IDs. It can destroy its own temporary binding even if the request fails.

**What happens:** The result is an array of up to ten order IDs in ascending order. If there are no orders, the array is empty.

**Scope:** Only destroy a binding you own. Destroying a table’s binding would interrupt its updates.

**Primary references:**

- [Reading OData V4 data in a controller](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/17b30ac2d5474078be31e695e97450cc.html)
- [Sorting an OData V4 list](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/d2ce3f51e5e34198b0c1a7f6ddd98def.html)

## Show order fields in two places

Follow Supplier from the filter bar to the order detail section.

Questions: [FIORI-03](https://abap-interview-studio.pages.dev/#q-FIORI-03)

**Where this belongs:** A metadata extension for a custom RAP projection with @Metadata.allowExtensions: true. The projection exposes all three elements through a UI service.

```sql
@Metadata.layer: #CORE
annotate entity ZC_PurchaseOrder with
{
  @UI.facet: [{
    id: 'General', type: #IDENTIFICATION_REFERENCE,
    label: 'General Information', position: 10
  }]
  @UI.lineItem: [{ position: 10 }]
  PurchaseOrder;

  @UI.selectionField: [{ position: 10 }]
  @UI.lineItem: [{ position: 20 }]
  @UI.identification: [{ position: 10 }]
  Supplier;

  @UI.lineItem: [{ position: 30 }]
  @UI.identification: [{ position: 20 }]
  Status;
}
```

**Read it step by step:**

1. **Create a detail section** (lines 4, 5, 6, 7): The facet references the unqualified identification fields. Its position orders sections on the object page.
2. **Follow Supplier** (lines 11, 12, 13, 14): The same field has three jobs. It is a filter, the second list column and the first identification field.
3. **Place the status** (lines 16, 17, 18): Status is the third list column and the second field in the General Information section.

**What happens:** A buyer can filter by supplier, see the order and status in the list and read the supplier and status together on the order page.

**Scope:** Check the effective annotations and saved variants. UI annotations control presentation. They cannot grant access to data.

**Primary references:**

- [CDS annotations for metadata-driven UIs](https://help.sap.com/docs/abap-cloud/abap-rap/defining-cds-annotations-for-metadata-driven-uis?version=s4hana_cloud)

## Connect the view to the right model

The service has a name, while its model is the default.

Questions: [FIORI-08](https://abap-interview-studio.pages.dev/#q-FIORI-08)

**Where this belongs:** Two sections of manifest.json for an OData V4 app on SAPUI5 1.110 or newer. Route the example URI to your service.

```json
{
  "sap.app": {
    "dataSources": {
      "orders": {
        "uri": "/odata/v4/orders/",
        "type": "OData",
        "settings": { "odataVersion": "4.0" }
      }
    }
  },
  "sap.ui5": {
    "models": {
      "": { "dataSource": "orders" },
      "ui": { "type": "sap.ui.model.json.JSONModel" }
    }
  }
}
```

**Read it step by step:**

1. **Define the service** (lines 3, 4, 5, 6, 7): The data source orders points at the service root and declares OData V4.
2. **Connect the default model** (lines 11, 12, 13): The empty key names the default model. Its dataSource value refers to orders above.
3. **Keep local state separate** (lines 14): The named ui model holds view state such as busy. Its properties do not become order fields.

**What happens:** An unprefixed binding can read orders. A binding prefixed with ui> reads the separate local model.

**Scope:** This excerpt omits component metadata, routing and service configuration. The app still has to initialize the local busy property.

**Primary references:**

- [SAPUI5 application descriptor](https://help.sap.com/docs/SAPUI5/538009aec85e4e99b31f4d2de2443abe/74038a52dcd7404e82b38be6d5fb1458.html)
- [SAPUI5 models](https://help.sap.com/docs/SAPUI5/7d0efeaa9ccd4731afb386284cfdc3a9/d2c8cf7ae19d447aad5b5ce40e3b14e3.html)
- [SAPUI5 1.110 model changes](https://help.sap.com/docs/SAPUI5/b2f662dd9d7a4ec680056733050b4d34/71a855cfc8ad43b2b19f03bcce65bef4.html?locale=en-US&state=PRODUCTION&version=1.149)

## Read a different order in each row

Follow four bindings across three models in one XML view.

Questions: [FIORI-09](https://abap-interview-studio.pages.dev/#q-FIORI-09)

**Where this belongs:** The default model exposes Orders and OrderID. The local ui model has a Boolean busy property. The i18n resource model supplies the column heading.

```xml
<mvc:View xmlns:mvc="sap.ui.core.mvc" xmlns="sap.m">
  <Table items="{/Orders}" busy="{ui>/busy}">
    <columns>
      <Column><Text text="{i18n>orderId}" /></Column>
    </columns>
    <items>
      <ColumnListItem>
        <cells>
          <Text text="{OrderID}" />
        </cells>
      </ColumnListItem>
    </items>
  </Table>
</mvc:View>
```

**Read it step by step:**

1. **Bind a collection** (lines 2): The leading slash in /Orders starts at the default model root. The items aggregation creates a row context for each order.
2. **Read the current order** (lines 7, 8, 9): OrderID has no leading slash. Each text control resolves it from its own row context.
3. **Use named models** (lines 2, 4): The table reads busy from ui. The column heading comes from i18n. Neither binding uses the order row.

**What happens:** With orders 4711 and 4712, each row displays its own ID. Changing ui>/busy changes the state of the whole table.

**Scope:** Names are case-sensitive. Check the actual property name and the model attached to the control before debugging the server.

**Primary references:**

- [List binding in SAPUI5](https://help.sap.com/docs/ABAP_PLATFORM_NEW/468a97775123488ab3345a0c48cadd8f/91f057786f4d1014b6dd926db0e91070.html)
- [SAPUI5 models](https://help.sap.com/docs/SAPUI5/7d0efeaa9ccd4731afb386284cfdc3a9/d2c8cf7ae19d447aad5b5ce40e3b14e3.html)

## One key, one order

Choose a table that matches the lookup you need.

Questions: [ABAP-01](https://abap-interview-studio.pages.dev/#q-ABAP-01), [ABAP-02](https://abap-interview-studio.pages.dev/#q-ABAP-02)

**Where this belongs:** Self-contained method-body fragment. Fixture values describe an in-memory example, not database orders.

```abap
TYPES: BEGIN OF ty_order,
         order_id TYPE i,
         amount   TYPE i,
       END OF ty_order.
DATA lt_orders TYPE HASHED TABLE OF ty_order
  WITH UNIQUE KEY order_id.
lt_orders = VALUE #( ( order_id = 7 amount = 100 )
                     ( order_id = 9 amount = 200 ) ).
DATA(ls_order) = lt_orders[ order_id = 9 ].
```

**Read it step by step:**

1. **Define the lookup** (lines 1, 2, 3, 4, 5, 6): The complete unique key is order_id. The hashed table is designed for this exact-key access.
2. **Read order 9** (lines 7, 8, 9): The result is the row with amount 200. No manual sorting or numeric row position is needed.

**What happens:** Order 9 is found by its identity. A standard table with an empty key would express a different access choice.

**Scope:** This example guarantees the row exists. Handle missing keys in real code; a hashed key is not a range-search index.

**Primary references:**

- [SAP: Internal tables](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md)

## Missing row: expected or an error?

A lookup that may miss needs an explicit decision.

Questions: [ABAP-03](https://abap-interview-studio.pages.dev/#q-ABAP-03)

**Where this belongs:** Self-contained method-body fragment. This example treats absence as expected and represents it as an unbound reference.

```abap
TYPES: BEGIN OF ty_order,
         order_id TYPE i,
         amount   TYPE i,
       END OF ty_order.
DATA lt_orders TYPE HASHED TABLE OF ty_order
  WITH UNIQUE KEY order_id.
INSERT VALUE #( order_id = 7 amount = 100 )
  INTO TABLE lt_orders.
DATA(order_ref) = REF #( lt_orders[ order_id = 9 ]
                        OPTIONAL ).
DATA(found) = xsdbool( order_ref IS BOUND ).
```

**Read it step by step:**

1. **Only order 7 exists** (lines 7, 8): There is deliberately no order 9 in the table.
2. **Keep absence visible** (lines 9, 10, 11): REF with OPTIONAL produces an unbound reference for the missing row. found is false.

**What happens:** A plain lt_orders[ order_id = 9 ] would raise CX_SY_ITAB_LINE_NOT_FOUND. This form avoids confusing a missing row with a real row containing initial values.

**Scope:** Use OPTIONAL only when absence is an allowed outcome. If the order is required, report or handle the missing-row error instead.

**Primary references:**

- [SAP: Internal tables](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md)
- [SAP: Default values for table expressions](https://help.sap.com/docs/abap-cloud/abap-keyword/table-exp-default)

## A copy and a direct row change

Watch which assignment actually changes the table.

Questions: [ABAP-04](https://abap-interview-studio.pages.dev/#q-ABAP-04), [BASE-05](https://abap-interview-studio.pages.dev/#q-BASE-05)

**Where this belongs:** Self-contained method-body fragment. Both reads succeed because fixture row 1 exists.

```abap
TYPES: BEGIN OF ty_order,
         amount TYPE i,
       END OF ty_order.
DATA lt_orders TYPE STANDARD TABLE OF ty_order
  WITH EMPTY KEY.
lt_orders = VALUE #( ( amount = 100 ) ).
READ TABLE lt_orders INDEX 1 INTO DATA(ls_order).
IF sy-subrc = 0.
  ls_order-amount = 200.
ENDIF.
READ TABLE lt_orders INDEX 1
  ASSIGNING FIELD-SYMBOL(<ls_order>).
IF sy-subrc = 0.
  <ls_order>-amount = 300.
ENDIF.
```

**Read it step by step:**

1. **Change the copy** (lines 7, 8, 9, 10): INTO copies the row. Setting ls_order to 200 leaves the table amount at 100.
2. **Change the actual row** (lines 11, 12, 13, 14, 15): ASSIGNING points to the row. The table amount becomes 300. Each sy-subrc is checked immediately after its read.

**What happens:** The work area ends at 200, while the table row ends at 300. A later statement must not overwrite sy-subrc before its result is checked.

**Scope:** Field symbols are aliases, not independent snapshots. Do not modify sorted or hashed primary key fields through them.

**Primary references:**

- [SAP: Internal tables](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md)

## Keep an unmatched field during mapping

BASE decides whether the new structure starts with existing values.

Questions: [ABAP-11](https://abap-interview-studio.pages.dev/#q-ABAP-11), [BASE-08](https://abap-interview-studio.pages.dev/#q-BASE-08)

**Where this belongs:** Self-contained method-body fragment with small local structures. Text literals are fixture data.

```abap
TYPES: BEGIN OF ty_request,
         status TYPE string,
         note   TYPE string,
       END OF ty_request.
TYPES: BEGIN OF ty_change,
         note TYPE string,
       END OF ty_change.
DATA(ls_old) = VALUE ty_request(
  status = `Approved` note = `Old note` ).
DATA(ls_change) = VALUE ty_change( note = `New note` ).
DATA(ls_plain) = CORRESPONDING ty_request( ls_change ).
DATA(ls_kept) = CORRESPONDING ty_request(
  BASE ( ls_old ) ls_change ).
```

**Read it step by step:**

1. **Start with approved data** (lines 8, 9, 10): The input change has a note field but no status field.
2. **Build from initial values** (lines 11): ls_plain gets the new note and an empty status.
3. **Build from the old value** (lines 12, 13): ls_kept keeps Approved and receives the new note.

**What happens:** The same source produces different status values. BASE preserves unmatched fields; it does not mean ignore initial source values.

**Scope:** If the source type also contained status, that matching field would overwrite the old status even when blank. API PATCH needs explicit field-presence rules.

**Primary references:**

- [SAP: Constructor expressions](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/05_Constructor_Expressions.md)

## Reject lost characters at the input boundary

An identifier must fit; silently cutting it changes its meaning.

Questions: [BASE-06](https://abap-interview-studio.pages.dev/#q-BASE-06)

**Where this belongs:** Self-contained method-body fragment. The four-character string is intentional test input.

```abap
TYPES ty_code TYPE c LENGTH 3.
DATA(input) = `ABCD`.
DATA(ordinary) = CONV ty_code( input ).
DATA rejected TYPE abap_bool.
TRY.
    DATA(lossless) = EXACT ty_code( input ).
  CATCH cx_sy_conversion_data_loss.
    rejected = abap_true.
ENDTRY.
```

**Read it step by step:**

1. **Normal conversion** (lines 1, 2, 3): The target has room for three characters. Normal conversion keeps ABC.
2. **Require an exact value** (lines 5, 6, 7, 8, 9): EXACT rejects the nonblank character loss. The catch marks this input as rejected.

**What happens:** The program can report invalid input instead of storing a different identifier. Technical exactness is checked before business validation.

**Scope:** The sample records rejection only. A real import must return a useful field-level error and also validate permitted values.

**Primary references:**

- [SAP: Constructor expressions](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/05_Constructor_Expressions.md)

## A local change is copied back only on success

The VALUE addition changes what an escaping exception leaves in the caller.

Questions: [BASE-01](https://abap-interview-studio.pages.dev/#q-BASE-01)

**Where this belongs:** Excerpts from one local class: first the public declaration, then its implementation method. Define lcx_rejected as a CX_STATIC_CHECK subclass. A caller starts amount at 10 and catches lcx_rejected.

```abap
METHODS change_amount
  CHANGING VALUE(amount) TYPE i
  RAISING lcx_rejected.

METHOD change_amount.
  amount = 20.
  RAISE EXCEPTION TYPE lcx_rejected.
ENDMETHOD.
```

**Read it step by step:**

1. **Declare value passing** (lines 1, 2, 3): The method works on its own amount value. Without VALUE, CHANGING defaults to reference passing.
2. **Exit with an exception** (lines 5, 6, 7, 8): The local amount becomes 20, but the method does not complete normally, so it is not copied back.

**What happens:** The caller keeps 10 with this VALUE signature. With reference passing, the same assignment would already have changed the caller value to 20.

**Scope:** This protects the plain value only. It does not undo database writes or changes to an object reached through a copied reference.

**Primary references:**

- [SAP: Method parameter passing](https://help.sap.com/docs/abap-cloud/abap-keyword/methods-parameters)

## Do not write through yesterday's field symbol

A failed dynamic lookup must not leave a usable old target.

Questions: [BASE-04](https://abap-interview-studio.pages.dev/#q-BASE-04)

**Where this belongs:** Self-contained method-body fragment. The misspelled component name is intentional test input. UNASSIGN avoids depending on newer ELSE UNASSIGN syntax.

```abap
DATA: BEGIN OF ls_order,
        amount TYPE i VALUE 100,
      END OF ls_order.
FIELD-SYMBOLS <amount> TYPE any.
ASSIGN COMPONENT 'AMOUNT' OF STRUCTURE ls_order
  TO <amount>.
UNASSIGN <amount>.
ASSIGN COMPONENT 'AMUONT' OF STRUCTURE ls_order
  TO <amount>.
IF sy-subrc = 0.
  <amount> = 200.
ENDIF.
```

**Read it step by step:**

1. **Clear the earlier binding** (lines 5, 6, 7): The first lookup succeeds. UNASSIGN deliberately removes that old target.
2. **Check the new lookup** (lines 8, 9, 10, 11, 12): AMUONT does not exist. sy-subrc is not zero, so the code cannot write through the old AMOUNT binding.

**What happens:** ls_order-amount stays 100. Checking only IS ASSIGNED without clearing the old binding could update the wrong field after a failed lookup.

**Scope:** The sample skips the invalid input to show the effect. A real mapper should report it or apply an explicitly documented skip rule.

**Primary references:**

- [SAP: Assignment failure and ELSE UNASSIGN](https://help.sap.com/docs/abap-cloud/abap-keyword/news-for-abap-release-7-89)

## Omitted is different from zero

The caller may deliberately ask for no rows.

Questions: [BASE-14](https://abap-interview-studio.pages.dev/#q-BASE-14)

**Where this belongs:** Excerpts from one local class: public declaration and matching implementation. effective is a returning integer; this method only chooses a limit and does not execute a query.

```abap
METHODS choose_limit
  IMPORTING requested TYPE i OPTIONAL
  RETURNING VALUE(effective) TYPE i.

METHOD choose_limit.
  CONSTANTS co_default_limit TYPE i VALUE 20.
  IF requested IS SUPPLIED.
    effective = requested.
  ELSE.
    effective = co_default_limit.
  ENDIF.
ENDMETHOD.
```

**Read it step by step:**

1. **Allow omission** (lines 1, 2, 3): OPTIONAL lets the caller omit requested.
2. **Test presence, not value** (lines 6, 7, 8, 9, 10, 11): choose_limit( ) returns 20. choose_limit( requested = 0 ) returns 0 because the argument was supplied.

**What happens:** The two calls keep their different meaning. Checking IS INITIAL would incorrectly treat an explicit zero as omission.

**Scope:** A wrapper that always forwards requested loses omission information. Also handle zero before any query syntax where zero might mean unlimited rows; validate negative input separately.

**Primary references:**

- [SAP: Optional method parameters](https://help.sap.com/docs/abap-cloud/abap-keyword/methods-parameters)
- [SAP: ABAP Objects](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md)

## A duplicate INSERT is not an update

The first order value does not silently become the second.

Questions: [BASE-15](https://abap-interview-studio.pages.dev/#q-BASE-15)

**Where this belongs:** Self-contained method-body fragment. This is single-row INSERT into an internal table with a unique primary key.

```abap
TYPES: BEGIN OF ty_order,
         order_id TYPE i,
         amount   TYPE i,
       END OF ty_order.
DATA lt_orders TYPE HASHED TABLE OF ty_order
  WITH UNIQUE KEY order_id.
INSERT VALUE #( order_id = 7 amount = 100 )
  INTO TABLE lt_orders.
INSERT VALUE #( order_id = 7 amount = 200 )
  INTO TABLE lt_orders.
DATA(duplicate) = xsdbool( sy-subrc = 4 ).
DATA(ls_kept) = lt_orders[ order_id = 7 ].
```

**Read it step by step:**

1. **Insert the first row** (lines 7, 8): Order 7 gets amount 100.
2. **Try the same key again** (lines 9, 10, 11, 12): The second INSERT fails with sy-subrc 4. The existing row still contains 100; duplicate is true.

**What happens:** The unique key prevents two rows, but it does not choose whether conflicting import values should be rejected or replaced.

**Scope:** This return-code behavior describes this single-row primary-key case. Other insertion forms and secondary-key violations can raise exceptions.

**Primary references:**

- [SAP: Internal tables](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md)

## Group rows even when they are apart

Customer 1 appears twice, with customer 2 between its orders.

Questions: [BASE-09](https://abap-interview-studio.pages.dev/#q-BASE-09)

**Where this belongs:** Self-contained method-body fragment. The grouped loop calculates a per-customer total in memory; inspect total during each outer-loop iteration.

```abap
TYPES: BEGIN OF ty_order,
         customer TYPE i,
         amount   TYPE i,
       END OF ty_order.
DATA lt_orders TYPE STANDARD TABLE OF ty_order
  WITH EMPTY KEY.
lt_orders = VALUE #( ( customer = 1 amount = 10 )
                     ( customer = 2 amount = 20 )
                     ( customer = 1 amount = 30 ) ).
LOOP AT lt_orders INTO DATA(ls_order)
  GROUP BY ls_order-customer INTO DATA(customer).
  DATA(total) = 0.
  LOOP AT GROUP customer INTO DATA(ls_member).
    total += ls_member-amount.
  ENDLOOP.
ENDLOOP.
```

**Read it step by step:**

1. **Notice the unsorted input** (lines 7, 8, 9): The customer sequence is 1, 2, 1. Related rows are not adjacent.
2. **Visit each group and its members** (lines 10, 11, 12, 13, 14, 15, 16): The outer loop runs twice. The member loop totals 40 for customer 1 and 20 for customer 2.

**What happens:** GROUP BY finds both customer 1 rows without a preceding SORT. This is different from relying on adjacent control-level groups.

**Scope:** This is ABAP memory processing. If only database totals are required, consider a supported SQL aggregation instead. Define output order separately.

**Primary references:**

- [SAP: Internal tables](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md)

## An empty driver must not become a full read

The guard is part of correctness, not just a speed trick.

Questions: [SQL-02](https://abap-interview-studio.pages.dev/#q-SQL-02), [SQL-03](https://abap-interview-studio.pages.dev/#q-SQL-03)

**Where this belongs:** Method-body fragment. Own fixture table zt_demo_order has key order_id and amount. lt_ids is an already-populated internal table whose row structure has order_id with the same type as the database field. lt_orders is a compatible result table.

```abap
CLEAR lt_orders.
IF lt_ids IS NOT INITIAL.
  SELECT order_id, amount
    FROM zt_demo_order
    FOR ALL ENTRIES IN @lt_ids
    WHERE order_id = @lt_ids-order_id
    INTO TABLE @lt_orders.
ENDIF.
```

**Read it step by step:**

1. **Handle no requested IDs** (lines 1, 2): The output is empty and the database statement is skipped when lt_ids is empty.
2. **Read the requested orders** (lines 3, 4, 5, 6, 7): For a nonempty driver, the query matches order_id against its values.

**What happens:** An empty request returns no orders. Without the guard, FOR ALL ENTRIES ignores its WHERE condition for an empty driver and can read all rows in scope.

**Scope:** FOR ALL ENTRIES removes duplicate result rows. Keep the identity columns needed by the result and compare a join using actual result and performance requirements. Fixture tables are not SAP APIs.

**Primary references:**

- [SAP: ABAP SQL](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md)
- [SAP: FOR ALL ENTRIES behavior](https://help.sap.com/docs/SUPPORT_CONTENT/abap/3353526117.html)

## Keep an order even without an English text

Put the language rule where text rows are matched.

Questions: [SQL-04](https://abap-interview-studio.pages.dev/#q-SQL-04), [SQL-05](https://abap-interview-studio.pages.dev/#q-SQL-05), [SQL-07](https://abap-interview-studio.pages.dev/#q-SQL-07)

**Where this belongs:** Method-body fragment. Own fixture tables: zt_demo_order has unique order_id; zt_demo_text has unique (order_id, language), plus description. language is CHAR 1. No extra business authorization is shown.

```abap
CONSTANTS co_english TYPE c LENGTH 1 VALUE 'E'.
SELECT o~order_id, t~description
  FROM zt_demo_order AS o
  LEFT OUTER JOIN zt_demo_text AS t
    ON t~order_id = o~order_id
   AND t~language = @co_english
  INTO TABLE @DATA(lt_orders).
```

**Read it step by step:**

1. **Choose right-side matches** (lines 3, 4, 5, 6): An English text matches if it exists. Its language condition belongs to ON here.
2. **Keep every left-side row** (lines 2, 3, 4, 5, 6, 7): An order without an English text still appears. A WHERE t~language = @co_english would remove it.

**What happens:** Orders stay visible even without translated text. The stated unique text key also prevents several English rows from multiplying each order.

**Scope:** The missing description is SQL NULL before transfer. Without null indicators, its ABAP target becomes initial, so this result alone cannot distinguish missing text from a stored empty description.

**Primary references:**

- [SAP: ABAP SQL](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md)
- [SAP: Left outer join](https://help.sap.com/docs/abap-cloud/abap-keyword/left-outer-join)

## Send totals instead of every item

Filter first, sum matching rows, then keep the required groups.

Questions: [SQL-06](https://abap-interview-studio.pages.dev/#q-SQL-06), [SQL-09](https://abap-interview-studio.pages.dev/#q-SQL-09), [SQLX-02](https://abap-interview-studio.pages.dev/#q-SQLX-02)

**Where this belongs:** Method-body fragment. Own fixture table zt_demo_item contains company, currency, amount and is_cancelled. amount is an exact decimal type; amounts within each currency use the same unit convention. minimum_total is deliberately zero for the example.

```abap
DATA minimum_total TYPE decfloat34 VALUE 0.
SELECT company, currency, SUM( amount ) AS total
  FROM zt_demo_item
  WHERE is_cancelled = @abap_false
  GROUP BY company, currency
  HAVING SUM( amount ) > @minimum_total
  INTO TABLE @DATA(lt_totals).
```

**Read it step by step:**

1. **Remove cancelled items** (lines 3, 4): WHERE acts on individual rows before they enter the totals.
2. **Keep currency groups separate** (lines 2, 3, 4, 5): The database calculates one total per company and currency instead of sending every item.
3. **Filter the totals** (lines 6, 7): HAVING keeps only groups whose calculated total is positive.

**What happens:** The output contains summarized rows with their currencies. There is no text join here that could multiply an item before summing it.

**Scope:** Currency grouping prevents mixing unlike currencies; it does not perform conversion. Real authorization, numeric range, decimal handling and measured query cost still need validation.

**Primary references:**

- [SAP: ABAP SQL](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md)

## Latest requires an explicit order

A one-row limit does not choose what latest means.

Questions: [SQL-08](https://abap-interview-studio.pages.dev/#q-SQL-08)

**Where this belongs:** Method-body fragment. Own fixture table zt_demo_order has unique numeric order_id, customer_id and changed_at timestamp. customer_id is the method input. No matching row leaves lt_latest empty.

```abap
SELECT order_id, changed_at
  FROM zt_demo_order
  WHERE customer_id = @customer_id
  ORDER BY changed_at DESCENDING, order_id DESCENDING
  INTO TABLE @DATA(lt_latest)
  UP TO 1 ROWS.
```

**Read it step by step:**

1. **Choose the relevant customer** (lines 1, 2, 3): The conditions may match many orders, so SELECT SINGLE would not express the latest one.
2. **Define the winning row** (lines 4, 5, 6): Sort by newest timestamp, then by order_id to break ties, and return at most one row.

**What happens:** The latest timestamp wins. If two timestamps are equal, the larger order ID wins according to this explicit example rule.

**Scope:** The tie-breaker is a chosen business rule, not a property of SELECT SINGLE. Validate authorization and an appropriate query plan for the real source.

**Primary references:**

- [SAP: ABAP SQL](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md)

## No allowed plants means no data

Do not let an empty permission result become an unrestricted filter.

Questions: [BASE-16](https://abap-interview-studio.pages.dev/#q-BASE-16), [TEST-06](https://abap-interview-studio.pages.dev/#q-TEST-06)

**Where this belongs:** Method-body fragment. A trusted authorization helper already supplied lt_allowed_plants as positive include-EQ range rows. lt_orders is the output. Own fixture table zt_demo_order contains order_id and plant.

```abap
CLEAR lt_orders.
IF lt_allowed_plants IS INITIAL.
  RETURN.
ENDIF.
SELECT order_id, plant
  FROM zt_demo_order
  WHERE plant IN @lt_allowed_plants
  INTO TABLE @lt_orders.
```

**Read it step by step:**

1. **Stop when permission is empty** (lines 1, 2, 3, 4): The method returns an empty result before running SQL.
2. **Apply mandatory permission** (lines 5, 6, 7, 8): Only a nonempty set of allowed plants reaches the query. Optional user filters must not replace this restriction.

**What happens:** A user with no allowed plants receives no rows. Directly using an initial range in IN would instead impose no restriction.

**Scope:** This is a guard, not a complete authorization implementation. The helper must return actual permitted values; test denied API access as well as UI behavior. Exclusion-only ranges require their own policy.

**Primary references:**

- [SAP: ABAP SQL](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md)

## Call the rule through one interface

The coordinator asks what the rule decides, without choosing its calculation.

Questions: [OO-01](https://abap-interview-studio.pages.dev/#q-OO-01), [OO-02](https://abap-interview-studio.pages.dev/#q-OO-02), [OO-09](https://abap-interview-studio.pages.dev/#q-OO-09), [PAT-01](https://abap-interview-studio.pages.dev/#q-PAT-01)

**Where this belongs:** Local-interface declaration followed by an excerpt inside a coordinator method. strategy is a bound reference to an implementing class, and amount is an input. Each implementation decides its own rule without committing or sending messages.

```abap
INTERFACE lif_approval.
  METHODS needs_manager
    IMPORTING amount TYPE decfloat34
    RETURNING VALUE(required) TYPE abap_bool.
ENDINTERFACE.

DATA rule TYPE REF TO lif_approval.
rule = strategy.
DATA(requires_manager) = rule->needs_manager(
  amount = amount ).
```

**Read it step by step:**

1. **Agree on one operation** (lines 1, 2, 3, 4, 5): Every strategy accepts an amount and returns whether a manager is required.
2. **Use the selected implementation** (lines 7, 8, 9, 10): The same call reaches the actual strategy object. The coordinator does not branch on country here.

**What happens:** Changing the rule object changes the decision logic while the coordinator call stays the same. That is Strategy through interface polymorphism.

**Scope:** The snippet defines the interface and call, not complete country rules. Test each implementation against the shared promises and keep workflow side effects in the coordinator.

**Primary references:**

- [SAP: ABAP Objects](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md)

## Require the helper when creating the service

Give the service its dependency once, then use that exact object.

Questions: [OO-06](https://abap-interview-studio.pages.dev/#q-OO-06), [OO-07](https://abap-interview-studio.pages.dev/#q-OO-07), [TEST-02](https://abap-interview-studio.pages.dev/#q-TEST-02), [PAT-10](https://abap-interview-studio.pages.dev/#q-PAT-10), [OODEEP-07](https://abap-interview-studio.pages.dev/#q-OODEEP-07)

**Where this belongs:** Constructor implementation excerpt. The class declares constructor IMPORTING repository TYPE REF TO lif_repository RAISING lcx_configuration, and a private repository attribute of that interface type. lcx_configuration is an application CX_STATIC_CHECK subclass.

```abap
METHOD constructor.
  IF repository IS NOT BOUND.
    RAISE EXCEPTION TYPE lcx_configuration.
  ENDIF.
  me->repository = repository.
ENDMETHOD.
```

**Read it step by step:**

1. **Reject missing setup early** (lines 1, 2, 3, 4): A typed reference can still be initial. This check prevents creating a service that fails much later.
2. **Keep the supplied helper** (lines 5, 6): Production supplies a real repository; tests supply a controlled implementation of the same interface.

**What happens:** The constructor makes the dependency visible and valid. The service no longer needs a hidden global factory lookup in each business method.

**Scope:** This is an application-owned class. Do not add unsupported constructor parameters to framework-created RAP handlers; delegate to a suitable service or use supported seams.

**Primary references:**

- [SAP: ABAP Objects](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md)
- [SAP: ABAP Unit tests](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/14_ABAP_Unit_Tests.md)

## Configuration chooses from known rules

An unknown country must not fall back to approval.

Questions: [OO-09](https://abap-interview-studio.pages.dev/#q-OO-09), [PAT-12](https://abap-interview-studio.pages.dev/#q-PAT-12)

**Where this belongs:** Simple-factory method excerpt. get_rule accepts a two-character country of a named character type, returns rule TYPE REF TO lif_approval and raises lcx_configuration. Both local rule classes implement lif_approval without required constructor parameters.

```abap
METHOD get_rule.
  CONSTANTS co_poland TYPE c LENGTH 2 VALUE 'PL'.
  CONSTANTS co_germany TYPE c LENGTH 2 VALUE 'DE'.
  CASE country.
    WHEN co_poland.
      rule = NEW lcl_polish_rule( ).
    WHEN co_germany.
      rule = NEW lcl_german_rule( ).
    WHEN OTHERS.
      RAISE EXCEPTION TYPE lcx_configuration.
  ENDCASE.
ENDMETHOD.
```

**Read it step by step:**

1. **Map supported choices** (lines 2, 3, 4, 5, 6, 7, 8): The factory creates one of two known implementations of the same interface.
2. **Fail unsupported setup** (lines 9, 10): Blank or unknown configuration produces an error instead of silently picking a permissive rule.

**What happens:** Test PL, DE and an unknown value separately from the approval calculations. This is a simple factory; it is not automatically the formal Factory Method pattern.

**Scope:** Class and exception names are local teaching fixtures, not SAP APIs. Real configuration may also need a policy version and an audit record of the chosen rule.

**Primary references:**

- [SAP: ABAP Objects](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md)

## Translate one interface into another

The caller uses business-friendly fields; the adapter handles the old format.

Questions: [OO-10](https://abap-interview-studio.pages.dev/#q-OO-10), [PAT-03](https://abap-interview-studio.pages.dev/#q-PAT-03)

**Where this belongs:** Implementation of lif_payment~post. Its inputs are amount TYPE decfloat34 and a three-character currency value declared through a named character type; returning result is TYPE i. Bound legacy has execute IMPORTING ls_request TYPE ty_legacy_request RETURNING VALUE(result) TYPE i. ty_legacy_request has gross_value and curr_key matching those inputs.

```abap
METHOD lif_payment~post.
  DATA(ls_request) = VALUE ty_legacy_request(
    gross_value = amount
    curr_key = currency ).
  result = legacy->execute( ls_request = ls_request ).
ENDMETHOD.
```

**Read it step by step:**

1. **Translate the request** (lines 1, 2, 3, 4): The public amount and currency become the names expected by the legacy dependency. An explicit zero is copied too.
2. **Delegate one operation** (lines 5, 6): The adapter calls the dependency and returns its result. The application caller need not know gross_value or curr_key.

**What happens:** This illustrates Adapter field mapping. A Facade would separately coordinate a larger prepare/check/post sequence.

**Scope:** legacy is a local illustrative interface, not a named SAP API. Real wrappers must also translate errors and preserve authorization and transaction ownership; wrapping cannot remove an internal commit or release an API.

**Primary references:**

- [SAP: ABAP Objects](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md)

## Add one behavior around the same call

A decorator forwards the real call while adding a small behavior of its own.

Questions: [PAT-04](https://abap-interview-studio.pages.dev/#q-PAT-04), [OO-06](https://abap-interview-studio.pages.dev/#q-OO-06)

**Where this belongs:** Implementation excerpt. This class implements lif_sender with send IMPORTING payload TYPE string RETURNING VALUE(response) TYPE string. inner is a required, bound lif_sender reference supplied through its constructor. attempts is a private integer attribute initialized to zero. The class also declares METHODS get_attempts RETURNING VALUE(count) TYPE i.

```abap
METHOD lif_sender~send.
  attempts += 1.
  response = inner->send( payload = payload ).
ENDMETHOD.

METHOD get_attempts.
  count = attempts.
ENDMETHOD.
```

**Read it step by step:**

1. **Wrap without replacing** (lines 1, 2, 3, 4): The decorator counts the attempt and forwards exactly once. The inner result and escaping exception are not turned into fake success.
2. **Observe the added behavior** (lines 6, 7, 8): get_attempts returns count TYPE i. The counter includes failed calls because it increments before delegation.

**What happens:** One wrapper invocation adds one attempt. Placing this inside or outside a retry wrapper would count attempts or logical operations differently.

**Scope:** The counter lives only in this object. It is neither durable logging nor a retry policy. Retrying a remote write needs explicit duplicate and unknown-outcome handling.

**Primary references:**

- [SAP: ABAP Objects](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md)

## Keep the original failure when translating it

Unavailable data must not become a successful empty result.

Questions: [ABAP-10](https://abap-interview-studio.pages.dev/#q-ABAP-10), [OODEEP-09](https://abap-interview-studio.pages.dev/#q-OODEEP-09)

**Where this belongs:** Method excerpt. repository is a bound local interface reference whose read_price( ) returns decfloat34 and raises lcx_repository. This get_price method returns price TYPE decfloat34 and declares RAISING lcx_price_unavailable. Both exceptions are application CX_STATIC_CHECK subclasses with the inherited PREVIOUS constructor parameter.

```abap
METHOD get_price.
  TRY.
      price = repository->read_price( ).
    CATCH lcx_repository INTO DATA(cause).
      RAISE EXCEPTION TYPE lcx_price_unavailable
        EXPORTING previous = cause.
  ENDTRY.
ENDMETHOD.
```

**Read it step by step:**

1. **Catch the failure you understand** (lines 2, 3, 4): Only the declared repository failure is translated here. It is not a successful no-price result.
2. **Preserve the cause** (lines 5, 6): The business-facing exception keeps the original exception in PREVIOUS for diagnosis.

**What happens:** The caller receives a clear unavailable failure instead of a zero price. Support can inspect why the repository failed.

**Scope:** The custom exception classes and signatures are prerequisites, not delivered SAP objects. Real user-facing messages should be translatable and must not expose sensitive technical details.

**Primary references:**

- [SAP: ABAP Objects](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md)

## Test the rule itself at its boundary

A threshold test must call the real calculation.

Questions: [TEST-01](https://abap-interview-studio.pages.dev/#q-TEST-01), [OO-14](https://abap-interview-studio.pages.dev/#q-OO-14), [OODEEP-12](https://abap-interview-studio.pages.dev/#q-OODEEP-12), [PAT-11](https://abap-interview-studio.pages.dev/#q-PAT-11)

**Where this belongs:** Two method excerpts in separate class implementations. lcl_discount declares CLASS-METHODS percent IMPORTING quantity TYPE i RETURNING VALUE(result) TYPE i. The local test class declares METHODS threshold FOR TESTING. The teaching rule is 10 percent from quantity 10, otherwise zero.

```abap
METHOD percent.
  result = COND #( WHEN quantity >= 10
                   THEN 10 ELSE 0 ).
ENDMETHOD.

METHOD threshold.
  cl_abap_unit_assert=>assert_equals(
    act = lcl_discount=>percent( quantity = 9 )
    exp = 0 ).
  cl_abap_unit_assert=>assert_equals(
    act = lcl_discount=>percent( quantity = 10 )
    exp = 10 ).
  cl_abap_unit_assert=>assert_equals(
    act = lcl_discount=>percent( quantity = 11 )
    exp = 10 ).
ENDMETHOD.
```

**Read it step by step:**

1. **Keep production behavior real** (lines 1, 2, 3, 4): The discount decision uses the actual quantity comparison. No mock replaces it.
2. **Check both sides and the boundary** (lines 6, 7, 8, 9, 10, 11, 12, 13, 14, 15): Quantities 9, 10 and 11 check below, exactly at and above the threshold with independently chosen expectations.

**What happens:** Changing >= to > would fail the quantity-10 assertion. A mocked percent result would not detect that bug.

**Scope:** This illustrates test source, not an executed SAP test. Add the class definitions and required ABAP Unit attributes; validate invalid-input rules separately. No coverage percentage is claimed.

**Primary references:**

- [SAP: ABAP Unit tests](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/14_ABAP_Unit_Tests.md)

## FILTER needs an appropriate access key

A standard table can keep arrival order and offer a sorted secondary key.

Questions: [BASE-10](https://abap-interview-studio.pages.dev/#q-BASE-10), [ABAP-02](https://abap-interview-studio.pages.dev/#q-ABAP-02)

**Where this belongs:** Self-contained method-body fragment. The key customer_key is explicit and matches the equality condition.

```abap
TYPES: BEGIN OF ty_order,
         customer TYPE i,
         amount   TYPE i,
       END OF ty_order.
TYPES ty_orders TYPE STANDARD TABLE OF ty_order
  WITH EMPTY KEY
  WITH NON-UNIQUE SORTED KEY customer_key
    COMPONENTS customer.
DATA(lt_orders) = VALUE ty_orders(
  ( customer = 2 amount = 10 )
  ( customer = 1 amount = 20 )
  ( customer = 2 amount = 30 ) ).
DATA(lt_selected) = FILTER #(
  lt_orders USING KEY customer_key WHERE customer = 2 ).
```

**Read it step by step:**

1. **Provide the key** (lines 5, 6, 7, 8): EMPTY KEY does not support this basic FILTER access by itself. The secondary sorted key does.
2. **Choose that key explicitly** (lines 9, 10, 11, 12, 13, 14): USING KEY customer_key selects both customer 2 rows, with amounts 10 and 30.

**What happens:** The result contains the two matching rows. A suitable secondary key enables this FILTER form on a standard table.

**Scope:** Keys consume memory and maintenance work. For a condition that does not fit the key rules, prefer a clear loop or FOR expression. Check syntax support on the target release.

**Primary references:**

- [SAP: Internal tables](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md)
- [SAP: Constructor expressions](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/05_Constructor_Expressions.md)

## Do not invent zero as the maximum

An all-negative input exposes the wrong starting value.

Questions: [BASE-11](https://abap-interview-studio.pages.dev/#q-BASE-11), [ABAP-11](https://abap-interview-studio.pages.dev/#q-ABAP-11)

**Where this belongs:** Self-contained method-body fragment. The fixture has at least one row. has_maximum explicitly represents whether any result exists.

```abap
TYPES ty_values TYPE STANDARD TABLE OF i
  WITH EMPTY KEY.
DATA(lt_values) = VALUE ty_values( ( -8 ) ( -3 ) ).
DATA maximum TYPE i.
DATA(has_maximum) = xsdbool( lt_values IS NOT INITIAL ).
IF has_maximum = abap_true.
  maximum = REDUCE i(
    INIT best = lt_values[ 1 ]
    FOR number IN lt_values
    NEXT best = COND #(
      WHEN number > best THEN number ELSE best ) ).
ENDIF.
```

**Read it step by step:**

1. **Handle no result separately** (lines 3, 4, 5, 6): The guard prevents reading row 1 of an empty table. has_maximum distinguishes no value from an actual zero.
2. **Start with a real candidate** (lines 7, 8, 9, 10, 11): The accumulator starts at -8, then becomes -3. Starting at zero would incorrectly keep zero.

**What happens:** The maximum is -3. The syntax is concise, but the initial value and empty-input policy still determine correctness.

**Scope:** Test empty, single-row, all-negative and mixed data. If the caller requires a value, reject empty input instead of relying on a separate presence flag.

**Primary references:**

- [SAP: Constructor expressions](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/05_Constructor_Expressions.md)

## STANDARD: preserve arrival order

Choose this when row order or position is the useful property.

Questions: [ABAP-01](https://abap-interview-studio.pages.dev/#q-ABAP-01), [ABAP-02](https://abap-interview-studio.pages.dev/#q-ABAP-02)

**Where this belongs:** Self-contained method-body fragment. Numeric values are local fixtures. lt_processed_ids records the actual processing order.

```abap
TYPES: BEGIN OF ty_order,
         order_id TYPE i,
         amount   TYPE i,
       END OF ty_order.
DATA lt_orders TYPE STANDARD TABLE OF ty_order
  WITH EMPTY KEY.
APPEND VALUE #( order_id = 9 amount = 200 ) TO lt_orders.
APPEND VALUE #( order_id = 7 amount = 100 ) TO lt_orders.
DATA(ls_first) = lt_orders[ 1 ].
DATA lt_processed_ids TYPE STANDARD TABLE OF i WITH EMPTY KEY.
LOOP AT lt_orders INTO DATA(ls_order).
  APPEND ls_order-order_id TO lt_processed_ids.
ENDLOOP.
```

**Read it step by step:**

1. **A sequence, not a unique lookup** (lines 5, 6): EMPTY KEY imposes no business-key uniqueness.
2. **Position follows insertion** (lines 7, 8, 9, 10, 11, 12, 13): The first row is order 9, even though 7 is numerically smaller.

**What happens:** ls_first contains order 9. Sequential processing keeps the append order: 9, then 7.

**Scope:** The primary index is not an order_id index. A free-key search normally scans this table; a suitable secondary key can offer another access path. Index 1 is safe here because two rows were appended.

**Primary references:**

- [SAP: Internal tables](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md)

## SORTED: process one customer’s orders

The leading key groups the rows needed by this lookup.

Questions: [ABAP-01](https://abap-interview-studio.pages.dev/#q-ABAP-01), [ABAP-02](https://abap-interview-studio.pages.dev/#q-ABAP-02)

**Where this belongs:** Self-contained method-body fragment. Every (customer, order_id) pair is unique. All amounts are unitless fixture values.

```abap
TYPES: BEGIN OF ty_order,
         customer TYPE i,
         order_id TYPE i,
         amount   TYPE i,
       END OF ty_order.
DATA lt_orders TYPE SORTED TABLE OF ty_order
  WITH UNIQUE KEY customer order_id.
INSERT VALUE #( customer = 2 order_id = 9 amount = 200 )
  INTO TABLE lt_orders.
INSERT VALUE #( customer = 1 order_id = 7 amount = 100 )
  INTO TABLE lt_orders.
INSERT VALUE #( customer = 2 order_id = 8 amount = 50 )
  INTO TABLE lt_orders.
DATA(total) = 0.
LOOP AT lt_orders INTO DATA(ls_order) WHERE customer = 2.
  total = total + ls_order-amount.
ENDLOOP.
```

**Read it step by step:**

1. **Order belongs to the table type** (lines 6, 7): INSERT places each row according to customer and order_id; no separate SORT is needed.
2. **Process the matching key group** (lines 14, 15, 16, 17): Only customer 2 contributes: 50 + 200 = 250.

**What happens:** Customer 2 is processed in order_id order: 8, then 9; total is 250. The complete table key order is (1,7), (2,8), (2,9).

**Scope:** The optimized selection uses equality on the leading key component customer. Searching by order_id alone is a different access pattern. Handle duplicate-key inserts in real input.

**Primary references:**

- [SAP: Internal tables](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/01_Internal_Tables.md)

## One class initialization, two object initializations

The counters make the different lifetimes visible.

Questions: [OO-17](https://abap-interview-studio.pages.dev/#q-OO-17), [OO-05](https://abap-interview-studio.pages.dev/#q-OO-05)

**Where this belongs:** Local class definition and implementation, followed by a separate caller fragment. Run the caller once in a fresh internal session. Counters and ASSERT statements are teaching instrumentation, not a recommended application design.

```abap
CLASS lcl_order_helper DEFINITION FINAL.
  PUBLIC SECTION.
    CLASS-DATA class_starts TYPE i READ-ONLY.
    CLASS-DATA created TYPE i READ-ONLY.
    DATA order_id TYPE i READ-ONLY.
    CLASS-METHODS class_constructor.
    METHODS constructor IMPORTING order_id TYPE i.
ENDCLASS.
CLASS lcl_order_helper IMPLEMENTATION.
  METHOD class_constructor.
    class_starts = class_starts + 1.
  ENDMETHOD.
  METHOD constructor.
    me->order_id = order_id.
    created = created + 1.
  ENDMETHOD.
ENDCLASS.
"Caller, for example inside a separate main method:
DATA(first) = NEW lcl_order_helper( order_id = 7 ).
DATA(second) = NEW lcl_order_helper( order_id = 9 ).
ASSERT lcl_order_helper=>class_starts = 1.
ASSERT lcl_order_helper=>created = 2.
ASSERT first->order_id = 7.
ASSERT second->order_id = 9.
```

**Read it step by step:**

1. **Once for the class** (lines 10, 11, 12): The runtime calls class_constructor once in this internal session.
2. **Once for each new object** (lines 13, 14, 15, 16): me->order_id belongs to this object; created belongs to the class.
3. **Observe the result** (lines 19, 20, 21, 22, 23, 24): Two successful NEW calls run two instance constructors.

**What happens:** Both objects keep their own order ID. The class initialization counter is 1 and the object counter is 2.

**Scope:** Earlier object creation in the same internal session changes created. A static method or attribute access may initialize the class before NEW. This example has no inheritance; do not infer superclass constructor rules from it.

**Primary references:**

- [SAP: Constructors](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/04_ABAP_Object_Orientation.md)

## AMDP procedure: call a method

Input and output parameters carry data across the ABAP/HANA boundary.

Questions: [SQL-15](https://abap-interview-studio.pages.dev/#q-SQL-15), [SQL-14](https://abap-interview-studio.pages.dev/#q-SQL-14)

**Where this belongs:** Global AMDP class for Standard ABAP on HANA. Create zcl_study_sum and place the separate caller inside an ABAP method. This is not a local class. No database table is required.

```abap
CLASS zcl_study_sum DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_amdp_marker_hdb.
    TYPES: BEGIN OF ty_item,
             quantity TYPE i,
           END OF ty_item,
           ty_items TYPE STANDARD TABLE OF ty_item WITH EMPTY KEY.
    CLASS-METHODS sum_quantities
      IMPORTING VALUE(lt_items) TYPE ty_items
      EXPORTING VALUE(total) TYPE i.
ENDCLASS.
CLASS zcl_study_sum IMPLEMENTATION.
  METHOD sum_quantities BY DATABASE PROCEDURE
    FOR HDB LANGUAGE SQLSCRIPT OPTIONS READ-ONLY.
    SELECT COALESCE(SUM(quantity), 0) INTO total FROM :lt_items;
  ENDMETHOD.
ENDCLASS.
"Separate ABAP caller fragment:
DATA lt_items TYPE zcl_study_sum=>ty_items.
lt_items = VALUE #( ( quantity = 40 ) ( quantity = 60 ) ).
zcl_study_sum=>sum_quantities(
  EXPORTING lt_items = lt_items
  IMPORTING total = DATA(total) ).
```

**Read it step by step:**

1. **Declare the procedure contract** (lines 3, 8, 9, 10): The marker identifies an AMDP class. Both parameters are passed by VALUE.
2. **Execute SQLScript on HANA** (lines 13, 14, 15, 16): COALESCE converts the empty aggregate’s NULL to zero.
3. **Call from ABAP** (lines 19, 20, 21, 22, 23): The caller receives the output through IMPORTING.

**What happens:** The expected total is 100; empty input produces 0. The procedure has EXPORTING total, not RETURNING.

**Scope:** This sum is intentionally trivial and does not justify AMDP. Use ordinary ABAP or SQL for it. Integer overflow, exceptions and real authorization need handling in a real calculation. Check the target release’s additional client-safety declarations before using this in ABAP Cloud.

**Primary references:**

- [SAP: AMDP](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/12_AMDP.md)

## CDS table function: declare the query shape

CDS defines the parameter and result columns; an AMDP method provides the rows.

Questions: [SQL-15](https://abap-interview-studio.pages.dev/#q-SQL-15), [SQLX-01](https://abap-interview-studio.pages.dev/#q-SQLX-01)

**Where this belongs:** Separate CDS data definition ZTF_Study_Amounts for a Standard ABAP/HANA sandbox with CDS table-function support. Its associated global class is shown in the next example. The deliberately client-independent fixture contains no real business data.

```sql
@EndUserText.label: 'Study order amounts'
@ClientHandling.type: #CLIENT_INDEPENDENT
define table function ZTF_Study_Amounts
  with parameters p_minimum : abap.int4
  returns {
    order_id : abap.int4;
    amount   : abap.int4;
  }
  implemented by method zcl_study_amounts=>read_amounts;
```

**Read it step by step:**

1. **A query contract** (lines 3, 4, 5, 6, 7, 8): The result is a table of order IDs and amounts, filtered by an input threshold.
2. **Connect the implementation** (lines 9): This method will be declared FOR TABLE FUNCTION, without manually repeating its parameter list.

**What happens:** Consumers see p_minimum and exactly two result columns. The implementation must return compatible types and columns in this declared order.

**Scope:** This classic annotation is shown for the stated Standard ABAP context. Check current client-safety annotations for ABAP Cloud. Do not copy client independence to real client-dependent business data, and do not treat this definition as an authorization check.

**Primary references:**

- [SAP: CDS table functions](https://help.sap.com/docs/ABAP_PLATFORM_NEW/67e4075c942e43d4a9f6f891a8dafcf4/ed4c5fc6d3fd43ebb355f12aa1e73757.html)

## Read a CDS entity, not its implementation method

FOR TABLE FUNCTION obtains the method contract from the CDS definition.

Questions: [SQL-15](https://abap-interview-studio.pages.dev/#q-SQL-15), [SQLX-01](https://abap-interview-studio.pages.dev/#q-SQLX-01)

**Where this belongs:** Standard ABAP/HANA: requires the preceding CDS table function and own table zt_study_amount. The global class and ABAP caller belong in separate places. The client-independent fixture has unique order_id INT4, amount INT4 and no client column; rows are (7,40), (9,60), (11,10). These are own teaching objects, not SAP APIs.

```abap
CLASS zcl_study_amounts DEFINITION PUBLIC FINAL CREATE PUBLIC.
  PUBLIC SECTION.
    INTERFACES if_amdp_marker_hdb.
    CLASS-METHODS read_amounts FOR TABLE FUNCTION ztf_study_amounts.
ENDCLASS.
CLASS zcl_study_amounts IMPLEMENTATION.
  METHOD read_amounts BY DATABASE FUNCTION
    FOR HDB LANGUAGE SQLSCRIPT OPTIONS READ-ONLY
    USING zt_study_amount.
    RETURN SELECT order_id, amount FROM zt_study_amount
      WHERE amount >= :p_minimum;
  ENDMETHOD.
ENDCLASS.
"Separate ABAP consumer fragment:
SELECT FROM ztf_study_amounts( p_minimum = 50 )
  FIELDS order_id, amount
  ORDER BY order_id
  INTO TABLE @DATA(lt_amounts).
```

**Read it step by step:**

1. **Implement a database function** (lines 4, 7, 8, 9): The function is read-only and declares its database dependency.
2. **Return matching rows** (lines 10, 11): The parameter p_minimum comes from the CDS contract.
3. **Consume through SELECT** (lines 15, 16, 17, 18): The CDS entity can be a query source. ORDER BY belongs in the consuming query when order matters.

**What happens:** SELECT returns one row: order_id 9, amount 60. No direct ABAP call to read_amounts is made.

**Scope:** The simple filter could be written directly in ABAP SQL; it only demonstrates the contract. Real business sources require client safety, authorization, released dependencies and numeric-type checks. READ-ONLY prevents writes; it does not supply those controls.

**Primary references:**

- [SAP: CDS table functions](https://help.sap.com/docs/ABAP_PLATFORM_NEW/67e4075c942e43d4a9f6f891a8dafcf4/ed4c5fc6d3fd43ebb355f12aa1e73757.html)

## 1. Resolve an approved outbound destination

The endpoint and credentials belong in communication management, not in ABAP source.

Questions: [HTTP-13](https://abap-interview-studio.pages.dev/#q-HTTP-13), [HTTP-14](https://abap-interview-studio.pages.dev/#q-HTTP-14), [HTTP-10](https://abap-interview-studio.pages.dev/#q-HTTP-10), [BTP-06](https://abap-interview-studio.pages.dev/#q-BTP-06)

**Where this belongs:** Destination setup excerpt. The enclosing method declares CX_HTTP_DEST_PROVIDER_ERROR, so a configuration failure reaches its caller before any HTTP client is opened. Example IDs must be replaced by your own configured objects.

```abap
CONSTANTS co_scenario TYPE c LENGTH 30
  VALUE 'Z_ORDER_API'.
CONSTANTS co_service TYPE c LENGTH 40
  VALUE 'Z_ORDER_API_REST'.
CONSTANTS co_system TYPE c LENGTH 60
  VALUE 'ORDER_PROVIDER'.

DATA(destination) =
  cl_http_destination_provider=>create_by_comm_arrangement(
    comm_scenario  = co_scenario
    service_id     = co_service
    comm_system_id = co_system ).
```

**Read it step by step:**

1. **Use configured object IDs** (lines 1, 2, 3, 4, 5, 6): Create and publish a custom communication scenario containing an HTTP outbound service. An administrator creates the communication system and arrangement with the endpoint and authentication.
2. **Resolve one destination** (lines 8, 9, 10, 11, 12): The custom scenario, outbound service and communication system identify the required arrangement. No password is embedded in the source.

**What happens:** destination is an IF_HTTP_DESTINATION reference. Pass it to either request example.

**Scope:** This API supports developed custom scenarios, not arbitrary SAP-delivered scenarios. SAP now recommends communication targets where the target supports them; this is the documented arrangement-based alternative. The following examples assume an empty destination path prefix and set the full application path. Check released status and signatures in your own edition. No SAP activation or remote call was performed.

**Primary references:**

- [SAP: Outbound HTTP, destinations and client methods](https://help.sap.com/doc/92f2c1b209a243639a63769070b0dd58/s4hana_cloud/en-US/6e28a25c7dcd4aa395328b1784736547.pdf#page=161)
- [IETF: Conditional requests and If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1)

## 2. GET: read, inspect, and always close

A returned response still needs its HTTP status checked. A connection exception is a different outcome.

Questions: [HTTP-13](https://abap-interview-studio.pages.dev/#q-HTTP-13)

**Where this belongs:** Method-body excerpt using destination from card 1. The fictional API returns order 4711 as JSON with HTTP 200; /api/orders/4711 is an example path, not an SAP standard endpoint. The enclosing adapter returns the captured outcomes to its caller.

```abap
CONSTANTS co_path TYPE string VALUE '/api/orders/4711'.
CONSTANTS co_accept TYPE string VALUE 'Accept'.
CONSTANTS co_json TYPE string VALUE 'application/json'.
CONSTANTS co_timeout TYPE i VALUE 30.
CONSTANTS co_etag TYPE string VALUE 'ETag'.
CONSTANTS co_content_type TYPE string VALUE 'Content-Type'.
DATA client TYPE REF TO if_web_http_client.
DATA failure TYPE REF TO cx_root.
DATA cleanup_failure TYPE REF TO cx_root.
DATA status_code TYPE i.
DATA response_text TYPE string.

TRY.
    client = cl_web_http_client_manager=>create_by_http_destination(
      i_destination = destination ).
    DATA(request) = client->get_http_request( ).
    request->set_uri_path( co_path ).
    request->set_header_field( i_name = co_accept i_value = co_json ).
    DATA(response) = client->execute(
      i_method = if_web_http_client=>get i_timeout = co_timeout ).
    DATA(ls_status) = response->get_status( ).
    status_code = ls_status-code.
    DATA(content_type) = response->get_header_field( co_content_type ).
    response_text = response->get_text( ).
    DATA(etag) = response->get_header_field( co_etag ).
  CATCH cx_web_http_client_error cx_web_message_error INTO failure.
ENDTRY.

IF client IS BOUND.
  TRY.
      client->close( ).
    CATCH cx_web_http_client_error INTO cleanup_failure.
  ENDTRY.
ENDIF.
DATA(read_succeeded) = xsdbool(
  failure IS NOT BOUND AND status_code = 200 ).
```

**Read it step by step:**

1. **Prepare one read** (lines 14, 15, 16, 17, 18): Create the released client, select the resource path and request JSON.
2. **Keep response and failure separate** (lines 19, 20, 21, 22, 23, 24, 25, 26): Keep the status, Content-Type, response body and original ETag. HTTP 404 and 500 are responses. Store client or message exceptions separately in failure.
3. **Close on both paths** (lines 29, 30, 31, 32, 33, 34, 35, 36): Close after success or failure. Preserve a separate cleanup error; it must not erase the primary error or change a known server result.

**What happens:** read_succeeded indicates HTTP 200 without a client or message exception. Pass content_type and response_text to the caller for media type and payload validation.

**Scope:** These local outcome variables are a teaching adapter boundary, not a silent error policy: return or map them into your application result and log redacted diagnostics. A cleanup failure is reported separately. The timeout controls this execute call, not every proxy or backend time limit. No automatic retry or SAP execution is shown.

**Primary references:**

- [SAP: Outbound HTTP, destinations and client methods](https://help.sap.com/doc/92f2c1b209a243639a63769070b0dd58/s4hana_cloud/en-US/6e28a25c7dcd4aa395328b1784736547.pdf#page=161)
- [IETF: Conditional requests and If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1)

## 3. PATCH: CSRF token, ETag, and a checked result

CSRF protects the request session; If-Match protects the version being changed. They solve different problems.

Questions: [HTTP-14](https://abap-interview-studio.pages.dev/#q-HTTP-14)

**Where this belongs:** Use the destination from the first example. Copy the strong ETag from the earlier GET of order 4711 unchanged. This generic HTTP API supports JSON Merge Patch, a HEAD request for a CSRF token, session cookies and HTTP 200 or 204 on completion.

```abap
CONSTANTS co_path TYPE string VALUE '/api/orders/4711'.
CONSTANTS co_if_match TYPE string VALUE 'If-Match'.
CONSTANTS co_content_type TYPE string VALUE 'Content-Type'.
CONSTANTS co_patch_type TYPE string VALUE 'application/merge-patch+json'.
CONSTANTS co_patch TYPE string VALUE '{"note":"Deliver on Friday"}'.
CONSTANTS co_timeout TYPE i VALUE 30.
DATA client TYPE REF TO if_web_http_client.
DATA failure TYPE REF TO cx_root.
DATA cleanup_failure TYPE REF TO cx_root.
DATA status_code TYPE i.
DATA response_text TYPE string.

TRY.
    client = cl_web_http_client_manager=>create_by_http_destination(
      i_destination = destination ).
    client->accept_cookies( i_allow = abap_true ).
    DATA(request) = client->get_http_request( ).
    request->set_uri_path( co_path ).
    client->set_csrf_token( ).
    request->set_header_field( i_name = co_if_match i_value = etag ).
    request->set_header_field(
      i_name = co_content_type i_value = co_patch_type ).
    request->set_text( co_patch ).
    DATA(response) = client->execute(
      i_method = if_web_http_client=>patch i_timeout = co_timeout ).
    DATA(ls_status) = response->get_status( ).
    status_code = ls_status-code.
    response_text = response->get_text( ).
  CATCH cx_web_http_client_error cx_web_message_error INTO failure.
ENDTRY.

IF client IS BOUND.
  TRY.
      client->close( ).
    CATCH cx_web_http_client_error INTO cleanup_failure.
  ENDTRY.
ENDIF.
DATA(change_confirmed) = xsdbool(
  failure IS NOT BOUND AND ( status_code = 200 OR status_code = 204 ) ).
```

**Read it step by step:**

1. **Prepare the CSRF session** (lines 16, 17, 18, 19): Keep cookies on the same client. SET_CSRF_TOKEN sends HEAD and stores the token; this endpoint must support that handshake. Set the modifying body afterward.
2. **Protect the version and describe the change** (lines 20, 21, 22, 23): Forward the actual ETag in If-Match. This API changes only note; its JSON Merge Patch media type explicitly defines that meaning.
3. **Inspect the server outcome** (lines 24, 25, 26, 27, 28, 29): 200/204 confirm this API operation. 412 means the version is stale; read again and resolve the conflict. A timeout leaves the business result uncertain.
4. **Close without hiding the first error** (lines 32, 33, 34, 35, 36, 37, 38, 39): Both normal and exceptional paths close the client. Return status/body, the primary failure and any cleanup failure to the surrounding adapter.

**What happens:** change_confirmed is true only for the API's documented completed-change statuses. Do not parse an empty 204 response as JSON.

**Scope:** This is not a universal OData payload: use the real service media type and field names. An OData ETag can be weak under OData concurrency rules; preserve its exact value. Do not use If-Match * to hide conflicts. If HEAD/token handling differs, follow that service's supported flow. SET_CSRF_TOKEN performs another request; configure its applicable connection limits separately. A failed close or local ROLLBACK cannot undo a remote change. No automatic PATCH replay.

**Primary references:**

- [SAP: Outbound HTTP, destinations and client methods](https://help.sap.com/doc/92f2c1b209a243639a63769070b0dd58/s4hana_cloud/en-US/6e28a25c7dcd4aa395328b1784736547.pdf#page=161)
- [IETF: Conditional requests and If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1)

## Read a request from top to bottom

The first line says what to do. Headers describe the message. The body carries the data.

Questions: [HTTP-01](https://abap-interview-studio.pages.dev/#q-HTTP-01), [HTTP-02](https://abap-interview-studio.pages.dev/#q-HTTP-02), [HTTP-05](https://abap-interview-studio.pages.dev/#q-HTTP-05), [HTTP-06](https://abap-interview-studio.pages.dev/#q-HTTP-06)

**Where this belongs:** Illustrative HTTPS exchange with a fictional /orders endpoint. Authentication headers are omitted for readability; lengths count the ASCII body bytes without a trailing newline.

```http
POST /orders HTTP/1.1
Host: api.example.com
Accept: application/json
Content-Type: application/json
Content-Length: 32

{"customer":"C100","quantity":2}

HTTP/1.1 201 Created
Location: /orders/4711
Content-Type: application/json
Content-Length: 29

{"id":"4711","status":"Open"}
```

**Read it step by step:**

1. **Send the order** (lines 1, 3, 4, 7): POST asks the server to create an order. Content-Type describes our JSON body; Accept asks for a JSON reply.
2. **Read the result** (lines 9, 10, 14): 201 says a resource was created. Location points to it, and the response body gives its ID.

**What happens:** The caller receives order 4711. A 202 response instead would mean accepted for processing, so the caller would still need the eventual result.

**Scope:** HTTP does not make this endpoint OData. Its URL, payload and error rules belong to the particular API.

**Primary references:**

- [IETF: HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110.html)

## Repeat a replacement, not an increment

Sending the same desired state twice should not add two more items.

Questions: [HTTP-03](https://abap-interview-studio.pages.dev/#q-HTTP-03), [HTTP-04](https://abap-interview-studio.pages.dev/#q-HTTP-04), [HTTP-12](https://abap-interview-studio.pages.dev/#q-HTTP-12)

**Where this belongs:** Fictional REST endpoint where PUT replaces the complete quantity resource. Two separate identical requests are shown.

```http
PUT /orders/4711/quantity HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 11

{"value":2}

PUT /orders/4711/quantity HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 11

{"value":2}
```

**Read it step by step:**

1. **Set the desired value** (lines 1, 6): The request says quantity is 2, not increase quantity by 2.
2. **Retry the same request** (lines 8, 13): After either one or two accepted requests, the intended quantity is still 2.

**What happens:** The operation is idempotent even if the first reply is 201 and the second is 200 or 204.

**Scope:** A retry can still race with another user. Use the API concurrency rule where needed. POST and PATCH are not automatically safe to retry.

**Primary references:**

- [IETF: Idempotent methods](https://www.rfc-editor.org/rfc/rfc9110.html#section-9.2.2)

## See a stale version get rejected

A version token lets the server notice that someone else changed the order.

Questions: [ODATA-06](https://abap-interview-studio.pages.dev/#q-ODATA-06), [OPS-05](https://abap-interview-studio.pages.dev/#q-OPS-05)

**Where this belongs:** OData V4 example. Another user has already changed order 4711 from version v1 to v2. The client below still sends v1.

```http
PATCH /Orders(4711) HTTP/1.1
Host: api.example.com
If-Match: W/"v1"
Content-Type: application/json
Content-Length: 28

{"Note":"Deliver on Friday"}

HTTP/1.1 412 Precondition Failed
Content-Length: 0
```

**Read it step by step:**

1. **Send the version you read** (lines 3): If-Match carries the earlier ETag returned by this OData service.
2. **Reject the stale update** (lines 9): The service detects the mismatch. It must not overwrite the newer order with this stale request.

**What happens:** The client reloads the order and lets the user reconcile changes before sending a new update.

**Scope:** The weak ETag shown follows OData concurrency rules. Generic HTTP If-Match uses strong comparison. Do not replace the token with * merely to bypass a conflict.

**Primary references:**

- [OASIS: OData conditional requests](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html#_Header_If-Match)
- [IETF: If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1)

## Keep a code, a number and null different

These values may look similar on screen, but they carry different information.

Questions: [HTTP-07](https://abap-interview-studio.pages.dev/#q-HTTP-07)

**Where this belongs:** Original JSON fixture for a fictional order API. The API defines null as clear the note and an omitted note as leave it unchanged.

```json
{
  "customerId": "0000123",
  "quantity": 0,
  "approved": false,
  "note": null,
  "amount": "12.30",
  "currency": "EUR"
}
```

**Read it step by step:**

1. **Preserve the types** (lines 2, 3, 4): The customer ID is text with leading zeros. Zero is a number and false is a boolean; neither means missing.
2. **Preserve field presence** (lines 5): This message explicitly contains note: null. A mapper that drops presence cannot distinguish clearing the note from leaving it alone.
3. **Follow the amount contract** (lines 6, 7): This API uses decimal text plus currency. Convert using the declared precision, not a binary floating-point guess.

**What happens:** Your ABAP mapping can preserve both the typed value and whether the sender supplied it.

**Scope:** JSON itself does not define update semantics or a decimal-money type. The clear/unchanged and amount rules above are fictional API rules, not universal JSON rules.

**Primary references:**

- [IETF: JSON data interchange format](https://www.rfc-editor.org/rfc/rfc8259.html)

## Read names, attributes and escaped text

The namespace identifies what an element means. Its prefix is only a short label.

Questions: [HTTP-08](https://abap-interview-studio.pages.dev/#q-HTTP-08)

**Where this belongs:** Well-formed fictional order document. It is an explanation of XML, not an SAP interface schema.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<ord:Order xmlns:ord="urn:example:orders:v1"
           id="4711">
  <ord:Customer>0000123</ord:Customer>
  <ord:Note>A &amp; B &lt;priority&gt;</ord:Note>
  <ord:Amount currency="EUR">12.30</ord:Amount>
</ord:Order>
```

**Read it step by step:**

1. **Resolve the namespace** (lines 2, 4): ord:Customer belongs to urn:example:orders:v1. Changing ord to a different prefix does not change its meaning if the URI stays the same.
2. **Read text and attributes** (lines 5, 6): The note means A & B <priority>. Currency is an attribute on Amount, not part of its numeric text.

**What happens:** A namespace-aware parser reads the intended customer, note and amount without confusing text with markup.

**Scope:** Well-formed XML is not proof that it matches the business schema. Configure safe parsing and validate required fields separately.

**Primary references:**

- [W3C: Namespaces in XML](https://www.w3.org/TR/xml-names/)

## Serialize an ABAP value and read it back

Use a serializer when you need XML, instead of joining strings and escaping characters yourself.

Questions: [HTTP-09](https://abap-interview-studio.pages.dev/#q-HTTP-09)

**Where this belongs:** ABAP method-body excerpt using the built-in identity transformation. Local demonstration values; no custom objects. Target language-version support must be checked.

```abap
CONSTANTS co_note TYPE string VALUE `A & B`.
DATA note TYPE string VALUE co_note.
DATA xml TYPE xstring.
DATA restored_note TYPE string.

CALL TRANSFORMATION id
  SOURCE note = note
  RESULT XML xml.

CALL TRANSFORMATION id
  SOURCE XML xml
  RESULT note = restored_note.
```

**Read it step by step:**

1. **Serialize the value** (lines 6, 7, 8): The transformation writes SAP canonical asXML and escapes the ampersand correctly.
2. **Read that format back** (lines 10, 11, 12): The same root binding, note, restores the original text into restored_note.

**What happens:** restored_note contains A & B. XML is the transport representation; it does not alter the note.

**Scope:** Identity transformation produces asXML, not an arbitrary partner schema. Use a suitable transformation for the partner format and handle CX_TRANSFORMATION_ERROR at the caller. Illustrative, not SAP-executed.

**Primary references:**

- [SAP: CALL TRANSFORMATION](https://help.sap.com/doc/abapdocu_750_index_htm/7.50/en-US/abapcall_transformation.htm)

## Ask for two fields and a small page

The URL tells the service which rows and fields the list needs.

Questions: [ODATA-03](https://abap-interview-studio.pages.dev/#q-ODATA-03), [OPS-07](https://abap-interview-studio.pages.dev/#q-OPS-07)

**Where this belongs:** Fictional OData V4 Orders entity set with numeric key ID. Each request is separate; the second adds total count for comparison.

```http
GET /Orders?$select=ID,Total&$top=20 HTTP/1.1
Host: api.example.com
Accept: application/json

GET /Orders?$select=ID,Total&$top=20&$count=true HTTP/1.1
Host: api.example.com
Accept: application/json
```

**Read it step by step:**

1. **Limit the list payload** (lines 1): $select asks for ID and Total. $top asks for at most 20 rows, not every order.
2. **Notice the extra work** (lines 5): The second request keeps the same fields and page limit, then adds the count of matching rows. Measuring that extra work can explain a slow list.

**What happens:** You can compare response size and backend timings with and without count before blaming the network or Fiori.

**Scope:** This short URL omits filters and ordering. A real paged list needs stable ordering, and the service must support the requested options. $top does not itself prove the database read is cheap.

**Primary references:**

- [OASIS: OData query options](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html)

## Filter by status and sort by a stable key

A filter chooses rows. Ordering makes their sequence predictable.

Questions: [ODATA-03](https://abap-interview-studio.pages.dev/#q-ODATA-03), [ODATA-04](https://abap-interview-studio.pages.dev/#q-ODATA-04)

**Where this belongs:** Fictional OData V4 Orders model: Status is text and ID is a unique numeric key. The request uses URI-encoded spaces.

```http
GET /Orders?$filter=Status%20eq%20%27Open%27 HTTP/1.1
Host: api.example.com
Accept: application/json

GET /Orders?$orderby=ID&$skip=20&$top=20 HTTP/1.1
Host: api.example.com
Accept: application/json
```

**Read it step by step:**

1. **Select matching rows** (lines 1): The decoded filter is Status eq 'Open'. This request asks the server for open orders.
2. **Request the next offset page** (lines 5): The second, separate request sorts all orders by ID, skips 20, and asks for the next 20.

**What happens:** You can explain which part changes the result set and which part changes the returned page.

**Scope:** The two requests deliberately isolate two options; combine them for a filtered paged list. Offset paging can shift when data changes. Follow a supplied nextLink for server-driven paging.

**Primary references:**

- [OASIS: OData query options](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html)

## Follow nextLink instead of guessing a URL

A page can be smaller than the total result. The server may tell you exactly where to continue.

Questions: [ODATA-04](https://abap-interview-studio.pages.dev/#q-ODATA-04)

**Where this belongs:** Illustrative OData V4 JSON response to a request that asked for count. The dataset has three matching orders and the server returned the first two.

```json
{
  "@odata.context": "$metadata#Orders",
  "@odata.count": 3,
  "value": [
    {"ID": 4711},
    {"ID": 4712}
  ],
  "@odata.nextLink": "Orders?$skiptoken=abc123"
}
```

**Read it step by step:**

1. **Separate total from page size** (lines 3, 4, 5, 6): The total is 3, but value contains only 2 orders.
2. **Continue using the supplied link** (lines 8): Resolve this relative link against the service URL and follow it. Treat the skip token as opaque.

**What happens:** The client obtains the remaining order without inventing the server paging token.

**Scope:** V2 uses different count and next-link conventions. The nextLink is not a promise of a frozen snapshot while other users change data.

**Primary references:**

- [OASIS: OData server-driven paging](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html)

## Group two writes in one atomicity group

Being in one batch envelope is different from being in one all-or-nothing group.

Questions: [ODATA-07](https://abap-interview-studio.pages.dev/#q-ODATA-07)

**Where this belongs:** OData 4.01 JSON batch request body for fictional Orders. Send it to $batch only if the SAP service explicitly supports JSON batch in this version.

```json
{
  "requests": [
    {
      "id": "1", "atomicityGroup": "g1",
      "method": "PATCH", "url": "Orders(4711)",
      "headers": {"content-type": "application/json"},
      "body": {"Note": "First"}
    },
    {
      "id": "2", "atomicityGroup": "g1",
      "method": "PATCH", "url": "Orders(4712)",
      "headers": {"content-type": "application/json"},
      "body": {"Note": "Second"}
    }
  ]
}
```

**Read it step by step:**

1. **Share one group** (lines 4, 10): Both writes belong to g1. If one fails, this group must not leave the other write committed.
2. **Keep the envelope separate** (lines 5, 11): The two URLs target different orders. Other requests in the batch need not share this transaction boundary.

**What happens:** The client checks each batch response and the group outcome instead of reading only the outer HTTP status.

**Scope:** Not a universal RAP wire format. Many SAP services use multipart batch change sets instead. Authentication, CSRF and required If-Match headers must be added according to the actual service.

**Primary references:**

- [OASIS: JSON batch requests](https://docs.oasis-open.org/odata/odata-json-format/v4.01/odata-json-format-v4.01.html#sec_BatchRequests)

## Read the model behind the payload

Metadata tells a client the key and field types before it reads an order.

Questions: [ODATA-02](https://abap-interview-studio.pages.dev/#q-ODATA-02), [ODATA-12](https://abap-interview-studio.pages.dev/#q-ODATA-12)

**Where this belongs:** Valid XML CSDL Schema excerpt from a fictional OData V4 $metadata document. The outer edmx document and EntityContainer are omitted.

```xml
<Schema Namespace="Demo"
 xmlns="http://docs.oasis-open.org/odata/ns/edm">
  <EntityType Name="Order">
    <Key><PropertyRef Name="ID"/></Key>
    <Property Name="ID" Type="Edm.Int32"
              Nullable="false"/>
    <Property Name="Note" Type="Edm.String"
              MaxLength="80"/>
  </EntityType>
</Schema>
```

**Read it step by step:**

1. **Find the identity** (lines 4, 5, 6): ID is the key, is an integer, and cannot be null.
2. **Read the field contract** (lines 7, 8): Note is text with a maximum length of 80. A client can use that limit when collecting input.

**What happens:** Changing ID to a different type or reducing Note to 20 characters can break an existing client.

**Scope:** This excerpt does not list permissions, behavior or every capability. Read the full metadata and annotations, then verify actual service behavior.

**Primary references:**

- [OASIS: OData CSDL](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part3-csdl/odata-v4.0-errata03-os-part3-csdl-complete.html)

## Compare a read function with a write action

A function answers a question. An action can change business state.

Questions: [ODATA-05](https://abap-interview-studio.pages.dev/#q-ODATA-05)

**Where this belongs:** Two separate calls to a fictional OData V4 service. Its metadata declares bound function Demo.CalculateTax and action Demo.Submit.

```http
GET /Orders(4711)/Demo.CalculateTax() HTTP/1.1
Host: api.example.com
Accept: application/json

POST /Orders(4711)/Demo.Submit HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 2

{}
```

**Read it step by step:**

1. **Read a calculation** (lines 1): The function returns a tax calculation without changing business state.
2. **Request a state change** (lines 5, 10): The action asks the service to submit the order. The empty object means this fictional action has no additional parameters.

**What happens:** A client must treat the submit call as a business operation with possible validation, authorization and concurrency failures.

**Scope:** These names are not SAP-delivered APIs. Use the actual service metadata, required headers and action parameters. GET must not be used for a hidden posting operation.

**Primary references:**

- [OASIS: Actions and functions](https://docs.oasis-open.org/odata/odata/v4.0/errata03/os/complete/part1-protocol/odata-v4.0-errata03-os-part1-protocol-complete.html)

## Separate transport failure from business data

An RFC call can fail before you get a business result.

Questions: [RFC-01](https://abap-interview-studio.pages.dev/#q-RFC-01), [RFC-03](https://abap-interview-studio.pages.dev/#q-RFC-03), [RFC-12](https://abap-interview-studio.pages.dev/#q-RFC-12)

**Where this belongs:** Classic ABAP method-body excerpt. Custom remote-enabled Z_GET_ORDER imports IV_ID and exports ES_ORDER. destination, order_id and typed ls_order already exist. The custom FM has no application exceptions in this illustration.

```abap
DATA rfc_message TYPE c LENGTH 255.
CALL FUNCTION 'Z_GET_ORDER'
  DESTINATION destination
  EXPORTING iv_id = order_id
  IMPORTING es_order = ls_order
  EXCEPTIONS
    system_failure = 1 MESSAGE rfc_message
    communication_failure = 2 MESSAGE rfc_message.
DATA(rfc_result) = sy-subrc.
IF rfc_result <> 0.
  RETURN.
ENDIF.
```

**Read it step by step:**

1. **Call a remote-enabled function** (lines 2, 3, 4, 5): The destination chooses the connection. Inputs go to the function; outputs come back to the caller.
2. **Capture transport failure immediately** (lines 7, 8, 9): Preserve sy-subrc before another statement changes it. The caller cannot treat this branch as a valid order response.

**What happens:** A successful transport call still needs the business-result checks defined by Z_GET_ORDER. Being RFC-enabled alone does not make it a released BAPI.

**Scope:** RETURN only illustrates stopping the success path. Production code must report the captured failure and validate authorizations. Custom FM/types are prerequisites; classic RFC usage is not assumed released for ABAP Cloud. Not SAP-executed.

**Primary references:**

- [SAP: RFC variants](https://help.sap.com/saphelp_em900/helpdata/en/48/99b53cee2b73e7e10000000a42189b/content.htm)
- [SAP: BAPI transaction model](https://help.sap.com/SAPHELP_SCM700_EHP02/helpdata/EN/4d/5b102ba1483d8fe10000000a42189e/content.htm)

## Let the outer BAPI caller decide the transaction

Check the BAPI result first. Only its transaction owner decides whether to commit.

Questions: [RFC-04](https://abap-interview-studio.pages.dev/#q-RFC-04), [RFC-05](https://abap-interview-studio.pages.dev/#q-RFC-05)

**Where this belongs:** Classic caller excerpt after a successful local BAPI call. has_business_error was derived from the BAPI-specific RETURN rules. The caller owns this LUW; it is not a RAP handler.

```abap
CONSTANTS co_error_types TYPE c LENGTH 3 VALUE 'AEX'.
DATA ls_commit_return TYPE bapiret2.
IF has_business_error = abap_true.
  CALL FUNCTION 'BAPI_TRANSACTION_ROLLBACK'.
  RETURN.
ENDIF.

CALL FUNCTION 'BAPI_TRANSACTION_COMMIT'
  EXPORTING wait = abap_true
  IMPORTING return = ls_commit_return.

IF ls_commit_return-type CA co_error_types.
  RETURN.
ENDIF.
```

**Read it step by step:**

1. **Stop on the business error** (lines 3, 4, 5): The caller rolls back instead of posting merely because the BAPI call returned normally.
2. **Commit and inspect its result** (lines 8, 9, 10): WAIT requests synchronous completion of relevant update processing. The commit result is separate from the earlier BAPI result.

**What happens:** The caller can distinguish a rejected business request from a failed commit, and report each correctly.

**Scope:** Failure branches here stop only; add real error reporting. WAIT does not wait for every workflow or remote system. For remote BAPIs, commit must run in the same remote transaction context, not locally. Check API-specific exceptions. Classic API; not permission to commit in RAP. Not SAP-executed.

**Primary references:**

- [SAP: BAPI transaction model](https://help.sap.com/SAPHELP_SCM700_EHP02/helpdata/EN/4d/5b102ba1483d8fe10000000a42189e/content.htm)

## Collect a worker result in its callback

Starting the task and receiving its result happen at different times.

Questions: [RFC-06](https://abap-interview-studio.pages.dev/#q-RFC-06), [RFC-07](https://abap-interview-studio.pages.dev/#q-RFC-07)

**Where this belongs:** Classic ABAP class excerpts. Custom remote FM Z_CALCULATE_PACKAGE exports EV_TOTAL. on_end has one importing character-like task_name parameter; task_id, callback_done, result_code and total are class attributes. The caller permits only a bounded number of active tasks.

```abap
CALL FUNCTION 'Z_CALCULATE_PACKAGE'
  STARTING NEW TASK task_id
  DESTINATION IN GROUP DEFAULT
  CALLING on_end ON END OF TASK
  EXCEPTIONS
    resource_failure = 1
    communication_failure = 2
    system_failure = 3.
DATA(start_result) = sy-subrc.

METHOD on_end.
  RECEIVE RESULTS FROM FUNCTION 'Z_CALCULATE_PACKAGE'
    IMPORTING ev_total = total
    EXCEPTIONS
      communication_failure = 1
      system_failure = 2.
  result_code = sy-subrc.
  callback_done = abap_true.
ENDMETHOD.
```

**Read it step by step:**

1. **Dispatch without assuming success** (lines 2, 3, 4, 6, 9): A resource failure means the worker did not start. Use bounded retry/backoff rather than flooding the group with more tasks.
2. **Collect the completed task** (lines 12, 17, 18): RECEIVE obtains the result or failure. Mark the callback received even on error, then use result_code to decide whether the work succeeded.

**What happens:** The coordinator tracks start_result separately from result_code and matches each callback task_name to its package.

**Scope:** Two excerpts, not a complete class. Production code needs per-task storage, start-error handling, timeout and safe retries. Callback completion is not proof of a committed business result. Classic ABAP; not assumed Cloud-released. Not SAP-executed.

**Primary references:**

- [SAP: Implementing parallel processing](https://help.sap.com/saphelp_ewm900/helpdata/en/4d/909309eba36e73e10000000a15822b/content.htm)

## See why WAIT belongs outside unfinished writes

A waiting coordinator must be designed around database boundaries.

Questions: [RFC-08](https://abap-interview-studio.pages.dev/#q-RFC-08)

**Where this belongs:** Classic method-body excerpt. No pending database writes or open cursor are allowed here. callbacks_received is maintained by aRFC callbacks; tasks_started counts only successfully dispatched tasks.

```abap
CONSTANTS co_timeout_seconds TYPE i VALUE 10.

WAIT FOR ASYNCHRONOUS TASKS UNTIL callbacks_received = tasks_started
  UP TO co_timeout_seconds SECONDS.
DATA(wait_result) = sy-subrc.

IF callbacks_received < tasks_started.
  RETURN.
ENDIF.
```

**Read it step by step:**

1. **Use a bounded wait** (lines 3, 4, 5): The caller gives callbacks time to arrive and keeps the wait result. It does not wait forever.
2. **Treat missing callbacks explicitly** (lines 7, 8): Some tasks may still be running. This path needs recovery or an operator-visible incomplete result, not a success message.

**What happens:** The coordinator checks each collected worker result after the wait; receiving every callback is different from every worker succeeding.

**Scope:** Classic WAIT can trigger a database commit. It is not COMMIT WORK AND WAIT and does not prove all business work finished. RETURN stands for an incomplete-outcome handoff. Not a RAP-handler pattern; not SAP-executed.

**Primary references:**

- [ABAP WAIT FOR ASYNCHRONOUS TASKS](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/wait-for-asynchronous-tasks)

## Open, add a step, then release a job

Creating the job header alone does not schedule useful work.

Questions: [RFC-10](https://abap-interview-studio.pages.dev/#q-RFC-10)

**Where this belongs:** Classic method-body excerpt. job_name is TYPE tbtcjob-jobname, job_count is TYPE tbtcjob-jobcount, released is TYPE c LENGTH 1. Custom report Z_RECONCILE is a background-safe report with no mandatory selection parameters.

```abap
CALL FUNCTION 'JOB_OPEN'
  EXPORTING jobname = job_name
  IMPORTING jobcount = job_count
  EXCEPTIONS OTHERS = 1.
IF sy-subrc <> 0.
  RETURN.
ENDIF.
SUBMIT z_reconcile
  VIA JOB job_name NUMBER job_count AND RETURN.
IF sy-subrc <> 0.
  RETURN.
ENDIF.
CALL FUNCTION 'JOB_CLOSE'
  EXPORTING jobname = job_name
            jobcount = job_count
            strtimmed = abap_true
  IMPORTING job_was_released = released
  EXCEPTIONS OTHERS = 1.
DATA(close_result) = sy-subrc.
```

**Read it step by step:**

1. **Create the header and step** (lines 1, 3, 8, 9): Keep both job name and job count. SUBMIT adds the report as a step of that specific job.
2. **Request release and inspect it** (lines 13, 16, 17, 19): An immediate start request still depends on release authorization and available processing resources.

**What happens:** Use close_result and released to report scheduling status, then use the same job identity to inspect SM37, the log and the business totals.

**Scope:** Production code must report each error and handle a partially built job; the excerpt stops the failed path only. Finished job status does not prove every record posted. Classic scheduler APIs are not the ABAP Cloud application-job API. Not SAP-executed.

**Primary references:**

- [SAP: Background processing function modules](https://help.sap.com/doc/saphelp_snc70/7.0/en-US/4d/906689eba36e73e10000000a15822b/content.htm)

## Distinguish the envelope from the order data

Control fields describe the interface. Segments carry the actual business values.

Questions: [INTF-01](https://abap-interview-studio.pages.dev/#q-INTF-01), [INTF-02](https://abap-interview-studio.pages.dev/#q-INTF-02), [INTF-03](https://abap-interview-studio.pages.dev/#q-INTF-03), [RICEFW-02](https://abap-interview-studio.pages.dev/#q-RICEFW-02)

**Where this belongs:** Teaching-only reduced XML representation of a custom IDoc. ZORDERS01, ZORDER and Z1ORDER are fictional custom definitions; this is not a complete generated IDoc XML schema.

```xml
<ZORDERS01>
  <IDOC BEGIN="1">
    <EDI_DC40 SEGMENT="1">
      <IDOCTYP>ZORDERS01</IDOCTYP>
      <MESTYP>ZORDER</MESTYP>
      <SNDPRN>PARTNER_A</SNDPRN>
      <RCVPRN>ERP_100</RCVPRN>
    </EDI_DC40>
    <Z1ORDER SEGMENT="1">
      <EXTERNAL_ID>PO-0071</EXTERNAL_ID>
      <CUSTOMER>0000123</CUSTOMER>
    </Z1ORDER>
  </IDOC>
</ZORDERS01>
```

**Read it step by step:**

1. **Read the control information** (lines 4, 5, 6, 7): The basic type describes the segment structure; message type describes the business message. Sender and receiver help select processing configuration.
2. **Read the business data** (lines 9, 10, 11): The order segment supplies the external order ID and customer. These values must still pass application checks.

**What happens:** A wrong receiver or missing partner profile is a routing/configuration problem; an unknown customer is a business-data problem.

**Scope:** Real control records have additional required fields and generated schemas. Ports, partner profiles and process codes are configuration, not created by this payload. No live IDoc was generated.

**Primary references:**

- [SAP: IDoc control record and structure](https://help.sap.com/saphelp_snc700_ehp01/helpdata/en/78/2177f051ce11d189570000e829fbbd/content.htm)

## Separate sent, failed and posted evidence

An outbound success status does not tell you that the receiving system posted an order.

Questions: [INTF-04](https://abap-interview-studio.pages.dev/#q-INTF-04), [INTF-05](https://abap-interview-studio.pages.dev/#q-INTF-05), [RICEFW-06](https://abap-interview-studio.pages.dev/#q-RICEFW-06)

**Where this belongs:** Original diagnostic note in JSON, not an SAP wire format or API. The source and receiver have different local IDoc numbers.

```json
{
  "businessKey": "PARTNER_A/PO-0071",
  "outbound": {
    "system": "SOURCE", "idoc": "0000000000000101",
    "status": "03"
  },
  "inbound": {
    "system": "ERP", "idoc": "0000000000000822",
    "status": "51", "error": "Customer not found"
  },
  "applicationDocument": null
}
```

**Read it step by step:**

1. **Check the sending side** (lines 3, 4, 5): Status 03 says data passed to the port. It does not prove that ERP created an order.
2. **Find the receiving business failure** (lines 7, 8, 9, 11): The receiver has status 51 and no confirmed application document. Investigate its detailed status messages before retrying.

**What happens:** Support links both technical messages using the business reference and repairs the customer data or mapping before controlled reprocessing.

**Scope:** These are common classic status meanings; use detailed messages and actual application evidence. An empty field in a support note is not proof that no document exists. No real customer or IDoc is represented.

**Primary references:**

- [SAP: IDoc communication status and application outcome](https://help.sap.com/docs/ERP_HCM/d9cb82c153454334bee3e640fc0b311e/058ce0535e56424de10000000a174cb4.html)

## See structure mapping and value mapping separately

One mapping moves a field. Another translates the value inside it.

Questions: [INTF-08](https://abap-interview-studio.pages.dev/#q-INTF-08), [INTF-10](https://abap-interview-studio.pages.dev/#q-INTF-10)

**Where this belongs:** Original input/expected-output test fixture for a fictional AIF interface. This is not AIF configuration syntax; configure the real interface engine and mappings separately.

```json
{
  "incoming": {
    "company": "EXT01",
    "orderRef": "PO-0071"
  },
  "expectedTarget": {
    "companyCode": "1000",
    "externalOrderId": "PO-0071"
  },
  "unmappedCompany": "EXT99",
  "expectedOnUnmapped": "Reject before posting"
}
```

**Read it step by step:**

1. **Translate the company value** (lines 3, 7): The maintained mapping converts EXT01 to 1000. A missing EXT99 mapping must have a defined error path.
2. **Move the reference field** (lines 4, 8): Structure mapping puts orderRef into externalOrderId without changing the reference itself.
3. **Test the rejection path** (lines 10, 11): A failed mapping must not quietly post to a guessed default company code.

**What happens:** The operator can identify the source value that needs a mapping fix, then reprocess according to the interface recovery rules.

**Scope:** Actual AIF processing order depends on its configured engine. Posting still requires business authorization, duplicate protection and correct transaction ownership.

**Primary references:**

- [SAP: AIF interface creation](https://help.sap.com/docs/ABAP_PLATFORM_NEW/4db1676c3f114f119b500bd80ccd944d/f0d1b60ff43c45efad71398b1214db04.html)

## Keep delivery ID and business version separate

A new delivery does not necessarily mean a new business command.

Questions: [BTP-08](https://abap-interview-studio.pages.dev/#q-BTP-08), [RICEFW-12](https://abap-interview-studio.pages.dev/#q-RICEFW-12), [INTF-06](https://abap-interview-studio.pages.dev/#q-INTF-06), [OPS-11](https://abap-interview-studio.pages.dev/#q-OPS-11)

**Where this belongs:** Original delivery fixture for a fictional approval integration. The same order version was delivered twice with different technical delivery IDs.

```json
[
  {
    "deliveryId": "delivery-901",
    "source": "ERP", "orderId": "4711",
    "version": 3, "event": "Submitted"
  },
  {
    "deliveryId": "delivery-902",
    "source": "ERP", "orderId": "4711",
    "version": 3, "event": "Submitted"
  }
]
```

**Read it step by step:**

1. **Notice the two deliveries** (lines 3, 8): Technical delivery IDs differ. Deduplicating only by that ID would allow both to start an approval.
2. **Match the business operation** (lines 4, 5, 9, 10): Source, order, version and event identify the same submission in this example. Store the accepted operation durably with its outcome.

**What happens:** The consumer returns the known approval result for the repeated submission instead of creating a second approval.

**Scope:** The example key is application-specific. The duplicate check and business effect need a concurrency-safe design; a check followed by an unprotected insert is not enough. For a timed-out remote call, query its known result before replaying.

**Primary references:**

- [SAP: RAP business-object contract](https://help.sap.com/docs/abap-cloud/abap-rap/rap-business-object-contract)
- [SAP: RFC quality-of-service scope](https://help.sap.com/saphelp_em900/helpdata/en/48/99b53cee2b73e7e10000000a42189b/content.htm)

## Let a BAdI select the implementation

The application calls a defined extension point, rather than editing the standard implementation.

Questions: [RICEFW-03](https://abap-interview-studio.pages.dev/#q-RICEFW-03)

**Where this belongs:** Custom single-use, new-style BAdI illustration. ZBADI_ORDER_CHECK has a COUNTRY filter and interface method CHECK importing IS_ORDER and exporting EV_ALLOWED. order_check is typed REF TO zbadi_order_check; ls_order and allowed match that interface. A fallback implementation is configured.

```abap
CONSTANTS co_country TYPE c LENGTH 2 VALUE 'PL'.

GET BADI order_check
  FILTERS country = co_country.

CALL BADI order_check->check
  EXPORTING is_order = ls_order
  IMPORTING ev_allowed = allowed.
```

**Read it step by step:**

1. **Select through the extension definition** (lines 3, 4): GET BADI uses the filter value to resolve the configured implementation or its fallback.
2. **Call the agreed method** (lines 6, 7, 8): The host supplies an order and receives the decision through the BAdI interface, without knowing the implementation class.

**What happens:** A different implementation can support another country while the caller continues to use the same interface.

**Scope:** All Z objects and signatures above are fictional prerequisites. Production code needs the actual BAdI exception and multiplicity rules. A visible BAdI is not automatically released for ABAP Cloud or safe at every transaction point. Not SAP-executed.

**Primary references:**

- [SAP: Object plug-ins and BAdIs](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/7bfe8cdcfbb040dcb6702dada8c3e2f0/a085408fd34b496798872ae307c0adb2.html)
- [SAP: Single-use and multiple-use BAdIs](https://help.sap.com/saphelp_autoid2007/helpdata/en/e4/5c3642eca5033be10000000a1550b0/content.htm)

## Read an HTTP response and close on every path

A returned response still needs its HTTP status checked. A connection exception is a different outcome.

Questions: [HTTP-10](https://abap-interview-studio.pages.dev/#q-HTTP-10), [BTP-06](https://abap-interview-studio.pages.dev/#q-BTP-06)

**Where this belongs:** Method-body excerpt with destination already resolved as an IF_HTTP_DESTINATION reference. The fictional API returns order 4711 as JSON with HTTP 200; /api/orders/4711 is an example path, not an SAP standard endpoint. The enclosing adapter returns the captured outcomes to its caller.

```abap
CONSTANTS co_path TYPE string VALUE '/api/orders/4711'.
CONSTANTS co_accept TYPE string VALUE 'Accept'.
CONSTANTS co_json TYPE string VALUE 'application/json'.
CONSTANTS co_timeout TYPE i VALUE 30.
CONSTANTS co_etag TYPE string VALUE 'ETag'.
CONSTANTS co_content_type TYPE string VALUE 'Content-Type'.
DATA client TYPE REF TO if_web_http_client.
DATA failure TYPE REF TO cx_root.
DATA cleanup_failure TYPE REF TO cx_root.
DATA status_code TYPE i.
DATA response_text TYPE string.

TRY.
    client = cl_web_http_client_manager=>create_by_http_destination(
      i_destination = destination ).
    DATA(request) = client->get_http_request( ).
    request->set_uri_path( co_path ).
    request->set_header_field( i_name = co_accept i_value = co_json ).
    DATA(response) = client->execute(
      i_method = if_web_http_client=>get i_timeout = co_timeout ).
    DATA(ls_status) = response->get_status( ).
    status_code = ls_status-code.
    DATA(content_type) = response->get_header_field( co_content_type ).
    response_text = response->get_text( ).
    DATA(etag) = response->get_header_field( co_etag ).
  CATCH cx_web_http_client_error cx_web_message_error INTO failure.
ENDTRY.

IF client IS BOUND.
  TRY.
      client->close( ).
    CATCH cx_web_http_client_error INTO cleanup_failure.
  ENDTRY.
ENDIF.
DATA(read_succeeded) = xsdbool(
  failure IS NOT BOUND AND status_code = 200 ).
```

**Read it step by step:**

1. **Prepare one read** (lines 14, 15, 16, 17, 18): Create the released client, select the resource path and request JSON.
2. **Keep response and failure separate** (lines 19, 20, 21, 22, 23, 24, 25, 26): Keep the status, Content-Type, response body and original ETag. HTTP 404 and 500 are responses. Store client or message exceptions separately in failure.
3. **Close on both paths** (lines 29, 30, 31, 32, 33, 34, 35, 36): Close after success or failure. Preserve a separate cleanup error; it must not erase the primary error or change a known server result.

**What happens:** read_succeeded indicates HTTP 200 without a client or message exception. Pass content_type and response_text to the caller for media type and payload validation.

**Scope:** These local outcome variables are a teaching adapter boundary, not a silent error policy: return or map them into your application result and log redacted diagnostics. A cleanup failure is reported separately. The timeout controls this execute call, not every proxy or backend time limit. No automatic retry or SAP execution is shown.

**Primary references:**

- [SAP: Outbound HTTP, destinations and client methods](https://help.sap.com/doc/92f2c1b209a243639a63769070b0dd58/s4hana_cloud/en-US/6e28a25c7dcd4aa395328b1784736547.pdf#page=161)
- [IETF: Conditional requests and If-Match](https://www.rfc-editor.org/rfc/rfc9110.html#section-13.1.1)

## V2: rows inside d.results

Two orders on screen, 42 in the complete set.

Questions: [ODATA-01](https://abap-interview-studio.pages.dev/#q-ODATA-01)

**Where this belongs:** Illustrative HTTP request/response pair at a fictional endpoint. Metadata defines Orders with an Edm.Int32 key named ID. Request and response are displayed together for comparison.

```http
GET /v2/Orders?$top=2&$orderby=ID&$inlinecount=allpages HTTP/1.1
Host: api.example.test
Accept: application/json

HTTP/1.1 200 OK
Content-Type: application/json
DataServiceVersion: 2.0

{
  "d": {
    "__count": "42",
    "results": [
      { "ID": 7 },
      { "ID": 9 }
    ]
  }
}
```

**Read it step by step:**

1. **Request the total** (lines 1): V2 uses $inlinecount=allpages; V4 uses $count=true. $top=2 limits this page, not the total count.
2. **Read the response** (lines 11, 12, 13, 14): V2 uses a string __count and d.results. V4 uses a numeric @odata.count in this example and value. A V2 parser must therefore change.

**What happens:** The user sees the same two orders; the contract between client and service changes.

**Scope:** This is not a speed measurement or a working SAP endpoint. Other metadata fields are omitted. The V4 example does not enable IEEE754Compatible=true, which would serialize the count as a string. Server-driven paging may add a next link.

**Primary references:**

- [OData V2: JSON format](https://www.odata.org/documentation/odata-version-2-0/json-format/)
- [OASIS: OData V4 JSON format](https://docs.oasis-open.org/odata/odata-json-format/v4.0/errata03/os/odata-json-format-v4.0-errata03-os-complete.html)

## V4: the same list, a different contract

Two orders on screen, 42 in the complete set.

Questions: [ODATA-01](https://abap-interview-studio.pages.dev/#q-ODATA-01)

**Where this belongs:** Illustrative HTTP request/response pair at a fictional endpoint. Metadata defines Orders with an Edm.Int32 key named ID. Request and response are displayed together for comparison.

```http
GET /v4/Orders?$top=2&$orderby=ID&$count=true HTTP/1.1
Host: api.example.test
Accept: application/json;odata.metadata=minimal

HTTP/1.1 200 OK
Content-Type: application/json;odata.metadata=minimal
OData-Version: 4.0

{
  "@odata.context": "https://api.example.test/v4/$metadata#Orders",
  "@odata.count": 42,
  "value": [
    { "ID": 7 },
    { "ID": 9 }
  ]
}
```

**Read it step by step:**

1. **Request the total** (lines 1): V2 uses $inlinecount=allpages; V4 uses $count=true. $top=2 limits this page, not the total count.
2. **Read the response** (lines 11, 12, 13, 14): V2 uses a string __count and d.results. V4 uses a numeric @odata.count in this example and value. A V2 parser must therefore change.

**What happens:** The user sees the same two orders; the contract between client and service changes.

**Scope:** This is not a speed measurement or a working SAP endpoint. Other metadata fields are omitted. The V4 example does not enable IEEE754Compatible=true, which would serialize the count as a string. Server-driven paging may add a next link.

**Primary references:**

- [OData V2: JSON format](https://www.odata.org/documentation/odata-version-2-0/json-format/)
- [OASIS: OData V4 JSON format](https://docs.oasis-open.org/odata/odata-json-format/v4.0/errata03/os/odata-json-format-v4.0-errata03-os-complete.html)

## Let RAP save the order

This behavior definition gives a custom order standard create and update operations.

Questions: [RAP-01](https://abap-interview-studio.pages.dev/#q-RAP-01), [RAP-02](https://abap-interview-studio.pages.dev/#q-RAP-02), [RAP-11](https://abap-interview-studio.pages.dev/#q-RAP-11), [RAP-14](https://abap-interview-studio.pages.dev/#q-RAP-14)

**Where this belongs:** Base behavior definition for an existing custom root CDS entity ZI_Order and table zorder. OrderUUID is a RAW(16) key; Comment is its business field. The generated global authorization handler must implement the application permissions.

```abap
managed implementation in class zbp_i_order unique;
strict ( 2 );
define behavior for ZI_Order alias Order
persistent table zorder
lock master
authorization master ( global )
{
  create;
  update;
  field ( numbering : managed, readonly ) OrderUUID;
  mapping for zorder
  {
    OrderUUID = order_uuid;
    Comment = order_comment;
  }
}
```

**Read it step by step:**

1. **RAP owns persistence** (lines 1, 4): Managed RAP buffers changes and writes them to zorder during a successful save. You do not write the CRUD SQL yourself.
2. **A technical key appears automatically** (lines 10): RAP generates the UUID during create. This is managed early numbering, not a final business document number assigned by a posting API.
3. **Match CDS names to table columns** (lines 11, 13, 14): Comment in the business object is stored in order_comment. Mapping connects the two names.

**What happens:** Creating an order gives it a UUID; a successful save stores Comment in the mapped database column.

**Scope:** Teaching BDEF fragment, not a deployable BO. Strict-mode requirements, complete field mapping, authorization and service exposure must be completed for the target release.

**Primary references:**

- [SAP sample: managed behavior, numbering and mapping](https://github.com/SAP-samples/abap-platform-rap-opensap/blob/main/week3/unit2.md)

## Read the user's unsaved value

EML reads the order that RAP is currently working on, including buffered changes.

Questions: [RAP-03](https://abap-interview-studio.pages.dev/#q-RAP-03), [RAP-08](https://abap-interview-studio.pages.dev/#q-RAP-08), [RAP-09](https://abap-interview-studio.pages.dev/#q-RAP-09)

**Where this belongs:** Inside a handler of custom BO ZI_Order. Its generated keys parameter contains transactional keys; Order is the BDEF alias. This fragment reads data only.

```abap
READ ENTITIES OF zi_order IN LOCAL MODE
  ENTITY Order
  FIELDS ( Comment )
  WITH CORRESPONDING #( keys )
  RESULT DATA(lt_orders)
  FAILED DATA(ls_failed)
  REPORTED DATA(ls_reported).
```

**Read it step by step:**

1. **Read the buffer** (lines 1, 3, 5): If Comment was changed from Old to New in this transaction, this read can return New before the database is saved.
2. **Keep the right instance** (lines 1, 4): The incoming transactional key keeps draft identity when present. Local mode is allowed here because the code belongs to this BO's own implementation.
3. **Check failed reads** (lines 6, 7): Not every requested key must produce a result row. Use the failure and message responses when continuing the surrounding handler.

**What happens:** The next business rule uses the newly entered comment instead of an older database value.

**Scope:** Local mode bypasses specified BO access checks; it is not an authorization workaround for an external consumer. Response handling is outside this small read fragment.

**Primary references:**

- [SAP: EML READ](https://help.sap.com/docs/abap-cloud/abap-rap/read)

## An empty value can be an intentional update

The control flag tells RAP to clear Comment instead of leaving it unchanged.

Questions: [SRAP-06](https://abap-interview-studio.pages.dev/#q-SRAP-06), [RAP-08](https://abap-interview-studio.pages.dev/#q-RAP-08)

**Where this belongs:** External EML consumer of non-draft custom BO ZI_Order, alias Order. order_uuid holds an existing UUID and Comment permits an empty value. The caller owns the later save decision.

```abap
MODIFY ENTITIES OF zi_order
  ENTITY Order
  UPDATE FROM VALUE #(
    ( OrderUUID = order_uuid
      Comment = ''
      %control-Comment = if_abap_behv=>mk-on ) )
  FAILED DATA(ls_failed)
  REPORTED DATA(ls_reported).
```

**Read it step by step:**

1. **Clear, do not ignore** (lines 5, 6): An empty Comment plus mk-on means replace the old text with an empty value. An initial field without its control flag means it was not supplied.
2. **Modification is not a save** (lines 7, 8): First inspect failures and messages. A successful modify only updates the RAP transaction; the external caller still needs a save decision.

**What happens:** If the update and later save succeed, the old comment disappears.

**Scope:** Use the full transactional identity for draft or late-numbering scenarios. UPDATE FIELDS ( Comment ) WITH is another way to identify the intended field.

**Primary references:**

- [SAP samples: EML update fields and control](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/08_EML_ABAP_for_RAP.md)

## Save from the outer caller

An external EML caller can save accepted changes; a RAP handler cannot commit them itself.

Questions: [RAP-04](https://abap-interview-studio.pages.dev/#q-RAP-04), [RAP-05](https://abap-interview-studio.pages.dev/#q-RAP-05), [SRAP-15](https://abap-interview-studio.pages.dev/#q-SRAP-15), [SRAP-20](https://abap-interview-studio.pages.dev/#q-SRAP-20)

**Where this belongs:** An external ABAP method after modifying custom BO ZI_Order. ls_failed is the preceding modify response. This example chooses to abandon the whole local transaction if any modification failed.

```abap
IF ls_failed IS NOT INITIAL.
  ROLLBACK ENTITIES.
  RETURN.
ENDIF.
COMMIT ENTITIES RESPONSE OF zi_order
  FAILED DATA(ls_save_failed)
  REPORTED DATA(ls_save_reported).
DATA(save_subrc) = sy-subrc.
IF save_subrc <> 0.
  ROLLBACK ENTITIES.
ENDIF.
```

**Read it step by step:**

1. **Choose the batch policy** (lines 1, 2, 3): This caller abandons all buffered changes after a failed modify. RAP does not make this the only possible policy for every mass operation.
2. **Save has its own result** (lines 5, 6, 7, 8): A modify can succeed and the save can still fail. Keep the save return code and responses instead of reporting success too early.
3. **This caller gives up after save failure** (lines 9, 10): Rollback clears the failed local transaction. For the supported late-save failure case with return code 8, rollback is required before continuing.

**What happens:** Only a successful commit is treated as a completed local save; unsuccessful transactions are abandoned.

**Scope:** Never paste this into a RAP handler or saver. Show the captured messages in the real caller. Rollback does not undo an independently committed remote request.

**Primary references:**

- [SAP: COMMIT ENTITIES response](https://help.sap.com/docs/abap-cloud/abap-keyword/commit-entities-response-of-long-form)
- [SAP: LUWs and late-save failure](https://help.sap.com/docs/abap-cloud/abap-concepts/luws-in-abap)

## Connect a new item to its new order

A temporary request label links the child to its parent before the caller knows the generated key.

Questions: [RAP-10](https://abap-interview-studio.pages.dev/#q-RAP-10), [SRAP-07](https://abap-interview-studio.pages.dev/#q-SRAP-07), [RAP-07](https://abap-interview-studio.pages.dev/#q-RAP-07)

**Where this belongs:** External consumer of non-draft managed BO ZI_Order with alias Order and create-enabled composition _Items. Both order and item have managed UUID keys; the sample supplies Comment and Quantity and allows an empty comment.

```abap
CONSTANTS co_order_cid TYPE abp_behv_cid VALUE 'O1'.
CONSTANTS co_item_cid TYPE abp_behv_cid VALUE 'I1'.
MODIFY ENTITIES OF zi_order
  ENTITY Order
  CREATE FIELDS ( Comment )
  WITH VALUE #( ( %cid = co_order_cid Comment = '' ) )
  CREATE BY \_Items FIELDS ( Quantity )
  WITH VALUE #(
    ( %cid_ref = co_order_cid
      %target = VALUE #(
        ( %cid = co_item_cid Quantity = 2 ) ) ) )
  MAPPED DATA(ls_mapped)
  FAILED DATA(ls_failed)
  REPORTED DATA(ls_reported).
```

**Read it step by step:**

1. **O1 means this new parent** (lines 1, 6, 9): The association row’s %cid_ref points to the new order’s %cid. O1 links the operations in this request. Each new item has its own %cid.
2. **Create through the composition** (lines 7, 10, 11): CREATE BY _Items creates an item under that order. The item gets its own request label I1.
3. **Map labels to returned keys** (lines 12, 13, 14): MAPPED connects successful creates to their generated identities. FAILED identifies rejected operations and REPORTED carries messages.

**What happens:** One request creates an order and its quantity-2 item in the RAP buffer with the correct parent-child relationship.

**Scope:** Inspect all responses before deciding to save. Draft creates need draft identity; late numbering adds preliminary-key handling not shown here.

**Primary references:**

- [SAP samples: EML content IDs and create by association](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/08_EML_ABAP_for_RAP.md)

## Tell RAP when to check the dates

A validation belongs in the behavior definition so every relevant save path runs the rule.

Questions: [RAP-06](https://abap-interview-studio.pages.dev/#q-RAP-06), [RAP-13](https://abap-interview-studio.pages.dev/#q-RAP-13), [SRAP-03](https://abap-interview-studio.pages.dev/#q-SRAP-03), [SRAP-19](https://abap-interview-studio.pages.dev/#q-SRAP-19)

**Where this belongs:** Fragment inside the entity body of a managed, draft-enabled Order BDEF. BeginDate and EndDate exist. The generated validateDates handler implements the date check.

```abap
validation validateDates on save
{
  create;
  field BeginDate, EndDate;
}
draft determine action Prepare
{
  validation validateDates;
}
```

**Read it step by step:**

1. **Cover creation and both inputs** (lines 1, 3, 4): The rule is triggered for a newly created order and changes to either date. It is not just a check in one screen's button handler.
2. **Include draft preparation** (lines 6, 8): Prepare includes the validation for draft preparation. The on-save rule still matters for applicable active-data save paths.

**What happens:** An order with EndDate before BeginDate can be rejected by its validation before it is persisted.

**Scope:** Merge into the existing Prepare declaration rather than adding a second one. Do not depend on a fixed execution order or on a rule running only once.

**Primary references:**

- [SAP sample: validation and draft Prepare](https://github.com/SAP-samples/abap-platform-rap120/blob/main/exercises/ex04/README.md)
- [SAP: determination and validation modeling](https://help.sap.com/docs/abap-cloud/abap-rap/determination-and-validation-modelling?locale=en-US)

## Reject the order and explain the reason

FAILED stops the invalid instance; REPORTED tells the user what to fix.

Questions: [RAP-06](https://abap-interview-studio.pages.dev/#q-RAP-06), [RAP-07](https://abap-interview-studio.pages.dev/#q-RAP-07), [ADV-08](https://abap-interview-studio.pages.dev/#q-ADV-08), [SRAP-24](https://abap-interview-studio.pages.dev/#q-SRAP-24)

**Where this belongs:** Inside Order's validateDates handler, after an EML read of BeginDate and EndDate into lt_orders. The named constants co_state_dates, co_message_id and co_bad_dates identify a state area and a translatable message-class error.

```abap
LOOP AT lt_orders INTO DATA(ls_order).
  APPEND VALUE #(
    %tky = ls_order-%tky
    %state_area = co_state_dates ) TO reported-order.
  IF ls_order-EndDate < ls_order-BeginDate.
    APPEND VALUE #( %tky = ls_order-%tky )
      TO failed-order.
    APPEND VALUE #(
      %tky = ls_order-%tky
      %state_area = co_state_dates
      %element-EndDate = if_abap_behv=>mk-on
      %msg = new_message(
        id = co_message_id
        number = co_bad_dates
        severity = if_abap_behv_message=>severity-error ) )
      TO reported-order.
  ENDIF.
ENDLOOP.
```

**Read it step by step:**

1. **Clear the previous check result** (lines 2, 3, 4): The empty state-area entry invalidates the old date message for this instance before the rule is evaluated again.
2. **Reject this instance** (lines 5, 6, 7): When the end date is too early, the transactional key is added to FAILED. An error message alone is not the rejection.
3. **Point to the field to fix** (lines 9, 10, 11, 12, 16): The reported error is attached to this order and its EndDate field. After correction, the old state message is cleared and no replacement error is added.

**What happens:** The invalid order cannot be saved, and the user sees a date error on the correct order; correcting the dates clears it on revalidation.

**Scope:** Draft-enabled root example. Include this validation in Prepare. Child errors also need the appropriate path to their parent; initial dates need a separate rule if they are forbidden.

**Primary references:**

- [SAP: implementing validations](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-validations)
- [SAP: generic message implementation](https://help.sap.com/docs/ABAP_Cloud/abap-rap/generic-message-implementation)

## Recalculate instead of adding twice

A determination should produce the same total when RAP runs it again with the same inputs.

Questions: [RAP-06](https://abap-interview-studio.pages.dev/#q-RAP-06), [RAP-13](https://abap-interview-studio.pages.dev/#q-RAP-13), [SRAP-11](https://abap-interview-studio.pages.dev/#q-SRAP-11), [MODEL-13](https://abap-interview-studio.pages.dev/#q-MODEL-13)

**Where this belongs:** Inside an Order determination of custom managed BO ZI_Order. The BDEF triggers it on create and changes to Quantity or UnitPrice. Total is derived and read-only to external consumers; numeric fields use suitable decimal types.

```abap
READ ENTITIES OF zi_order IN LOCAL MODE
  ENTITY Order
  FIELDS ( Quantity UnitPrice )
  WITH CORRESPONDING #( keys )
  RESULT DATA(lt_orders).
MODIFY ENTITIES OF zi_order IN LOCAL MODE
  ENTITY Order
  UPDATE FIELDS ( Total )
  WITH VALUE #( FOR ls_order IN lt_orders
    ( %tky = ls_order-%tky
      Total = ls_order-Quantity * ls_order-UnitPrice ) )
  REPORTED DATA(ls_reported).
APPEND LINES OF ls_reported-order TO reported-order.
```

**Read it step by step:**

1. **Read the current inputs** (lines 1, 3, 5): Use the transaction's current quantity and price, including unsaved edits.
2. **Replace the total** (lines 8, 10, 11): Quantity 3 and price 10 produce Total 30 every time. Adding 30 to the old total would incorrectly produce 60 on a second run.
3. **Only trusted derived input** (lines 6, 8, 11): Local mode updates readonly Total from Quantity and UnitPrice. A public action that instead passes an arbitrary caller-supplied Total can create an indirect write bypass. Check input and permissions at the public operation boundary.

**What happens:** The buffered Total becomes 30 for quantity 3 and unit price 10, regardless of repeated execution with those inputs.

**Scope:** Focused formula fragment; production code needs currency rounding and response handling appropriate to the actual BO. Determinations have no FAILED output and do not replace rejecting validations.

**Primary references:**

- [SAP: determination and validation modeling](https://help.sap.com/docs/abap-cloud/abap-rap/determination-and-validation-modelling?locale=en-US)

## Return the changed order from an action

Changing an order and returning the action result are two separate steps.

Questions: [ADV-04](https://abap-interview-studio.pages.dev/#q-ADV-04), [ADV-05](https://abap-interview-studio.pages.dev/#q-ADV-05)

**Where this belongs:** Tail of an instance action handler for Order with BDEF declaration action Approve result [1] $self. The preceding update has already succeeded for lt_successful_keys, a table of transactional keys; failures and messages have already been collected.

```abap
READ ENTITIES OF zi_order IN LOCAL MODE
  ENTITY Order
  ALL FIELDS
  WITH CORRESPONDING #( lt_successful_keys )
  RESULT DATA(lt_orders)
  FAILED DATA(ls_read_failed)
  REPORTED DATA(ls_read_reported).
result = VALUE #( FOR ls_order IN lt_orders
  ( %tky = ls_order-%tky
    %param = ls_order ) ).
```

**Read it step by step:**

1. **Read the changed data** (lines 3, 4, 5): Read the successful instances from the transaction after changing their status. Do not return the old input rows as the result.
2. **Fill the declared result** (lines 8, 9, 10): %tky identifies the action's instance and %param contains its returned order data for the declared $self result.

**What happens:** A successful Approve result contains the newly approved order data instead of an empty response.

**Scope:** Only the result-building step is shown; merge read failures/messages into the surrounding action responses. A copy or factory action needs its own declared create/result contract; this instance-action fragment does not implement CopyOrder.

**Primary references:**

- [SAP sample: instance actions and $self results](https://github.com/SAP-samples/abap-platform-rap-opensap/blob/main/week3/unit6.md)

## Choose which operations the service exposes

A projection reuses selected behavior from the underlying business object.

Questions: [RAP-01](https://abap-interview-studio.pages.dev/#q-RAP-01), [ADV-09](https://abap-interview-studio.pages.dev/#q-ADV-09), [CDS-05](https://abap-interview-studio.pages.dev/#q-CDS-05), [MODEL-16](https://abap-interview-studio.pages.dev/#q-MODEL-16)

**Where this belongs:** Projection behavior for custom CDS projection ZC_Order over ZI_Order. The underlying behavior already defines create, update and Approve; both behaviors use strict mode 2. This is a non-draft example.

```abap
projection;
strict ( 2 );
define behavior for ZC_Order alias Order
{
  use create;
  use update;
  use action Approve;
}
```

**Read it step by step:**

1. **This is the consumer-facing layer** (lines 1, 3): ZC_Order projects the underlying order BO. It does not implement a second database save.
2. **Expose selected operations** (lines 5, 6, 7): The consumer gets create, update and Approve from the base behavior. An operation missing from the underlying behavior cannot be invented by writing use here.

**What happens:** The projected BO offers these selected operations to its consumers.

**Scope:** A projection is not automatically a released SAP BO interface. Check the actual object's release contract before cross-component or SAP API consumption.

**Primary references:**

- [SAP: projection behavior definition](https://help.sap.com/docs/abap-cloud/abap-rap/projecting-behavior?locale=en-US)

## Give the entity its service name

The service definition selects entities; the service binding supplies the protocol.

Questions: [RAP-01](https://abap-interview-studio.pages.dev/#q-RAP-01), [ADV-09](https://abap-interview-studio.pages.dev/#q-ADV-09)

**Where this belongs:** Service definition ZUI_Order for an existing custom transactional projection ZC_Order. Create the appropriate service binding as a separate ADT repository object.

```sql
@EndUserText.label: 'Order service'
define service ZUI_Order
{
  expose ZC_Order as Orders;
}
```

**Read it step by step:**

1. **Publish this entity shape** (lines 2, 4): The service includes ZC_Order under the external entity name Orders.
2. **No OData version appears here** (lines 1, 2, 3, 4, 5): OData V4 UI or Web API is selected in a service binding, not in this definition. Activation of this source alone does not create a usable endpoint.

**What happens:** A matching published binding can expose the Orders entity with its projected fields and supported behavior.

**Scope:** Service access, binding publication, communication setup and UI annotations are separate tasks; available binding types depend on the target product and release.

**Primary references:**

- [SAP: service definition](https://help.sap.com/docs/abap-cloud/abap-keyword/cds-sdl-define-service)
- [SAP: service binding](https://help.sap.com/docs/abap-cloud/abap-rap/service-binding)

## Two timestamps protect two different checks

The entity ETag checks stale updates; the total ETag protects draft transitions against active changes.

Questions: [RAP-12](https://abap-interview-studio.pages.dev/#q-RAP-12), [ADV-01](https://abap-interview-studio.pages.dev/#q-ADV-01), [SRAP-09](https://abap-interview-studio.pages.dev/#q-SRAP-09), [SRAP-10](https://abap-interview-studio.pages.dev/#q-SRAP-10)

**Where this belongs:** Selected declarations from a managed draft Order BDEF. The full BDEF already has with draft, its persistent table, operations and readonly fields. zorder_d is a generated draft table; both timestamp fields have the proper CDS administrative annotations.

```abap
draft table zorder_d
etag master LocalLastChangedAt
lock master total etag LastChangedAt

// Inside the Order entity body:
draft action Edit;
draft action Activate optimized;
draft action Discard;
draft action Resume;
draft determine action Prepare;
```

**Read it step by step:**

1. **Check this entity version** (lines 2): LocalLastChangedAt supports the consumer's optimistic update check for the entity.
2. **Detect relevant active BO changes** (lines 3): LastChangedAt is the total ETag. If the active BO changed while a draft lock was no longer protecting it, a stale draft must not silently replace that newer state.
3. **Separate draft work from active data** (lines 6, 7, 8, 9): Edit starts editing. Activate transfers the validated draft into the active buffer. Discard drops the draft and Resume continues editing it. Persistence requires a successful save.

**What happens:** A stale client or stale draft can be rejected instead of overwriting a newer active change.

**Scope:** Two insertion regions are shown, not a complete BDEF. Keep child lock dependencies and timestamp maintenance correct; include relevant validations in the existing Prepare declaration.

**Primary references:**

- [SAP: optimistic concurrency control](https://help.sap.com/docs/abap-cloud/abap-rap/optimistic-concurrency-control)
- [SAP sample: draft and ETag declarations](https://github.com/SAP-samples/abap-platform-rap120/blob/main/exercises/ex04/README.md)
- [SAP: Draft actions](https://help.sap.com/docs/abap-cloud/abap-rap/draft-actions)

## Tell the UI to reload Total

A side effect refreshes a value on the screen after another value changes.

Questions: [ADV-07](https://abap-interview-studio.pages.dev/#q-ADV-07), [SRAP-21](https://abap-interview-studio.pages.dev/#q-SRAP-21)

**Where this belongs:** Place the first block inside the base Order entity body. Put use side effects in the projection BDEF header before its first define behavior. Quantity and Total exist, and a determination already recalculates Total.

```abap
// Base behavior: what must be reloaded?
side effects
{
  field Quantity affects field Total;
}

// Projection behavior: expose that rule.
use side effects;
```

**Read it step by step:**

1. **A UI refresh dependency** (lines 2, 4): When the user changes Quantity, the UI is told that Total should be read again.
2. **Expose it to the consumer** (lines 8): The projection reuses the base side-effect rules so a supporting consumer can receive them.

**What happens:** After Quantity changes from 2 to 3, a supporting Fiori consumer reloads the backend Total and displays the new value.

**Scope:** This does not calculate Total, save data or replace authorization. Verify RAP side-effect support and the generated metadata for the target binding and UI.

**Primary references:**

- [SAP: RAP side effect syntax](https://help.sap.com/docs/abap-cloud/abap-keyword/rap-side-effect?locale=en-US&state=PRODUCTION&version=latest)
- [SAP: Projecting draft behavior](https://help.sap.com/docs/abap-cloud/abap-rap/projecting-draft-bo-behavior)

## Items belong to the order's composition tree

A composition models the child entities that belong to one business object.

Questions: [RAP-01](https://abap-interview-studio.pages.dev/#q-RAP-01), [SRAP-07](https://abap-interview-studio.pages.dev/#q-SRAP-07), [CDS-04](https://abap-interview-studio.pages.dev/#q-CDS-04)

**Where this belongs:** To build this model, activate ZI_Order without _Items first. Activate ZI_OrderItem with its association to parent ZI_Order as _Order on the order UUID. Then add _Items and activate the root as shown.

```sql
define root view entity ZI_Order
  as select from zorder
  composition [0..*] of ZI_OrderItem as _Items
{
  key order_uuid as OrderUUID,
      order_comment as Comment,
      _Items
}
```

**Read it step by step:**

1. **One root, several children** (lines 1, 3): An order can own zero or more item instances in its BO tree. The child needs a matching association back to the parent.
2. **Expose the navigation** (lines 7): Including _Items in the element list makes the composition available in the CDS model. The BDEF separately enables create-by-association and defines lock and authorization dependencies.

**What happens:** The model has an Order-to-Items composition that RAP behavior can use for parent-child operations.

**Scope:** Composition syntax alone does not provide an entire transactional BO, cross-system atomicity or the required access-control design.

**Primary references:**

- [SAP sample: parent and child composition model](https://github.com/SAP-samples/abap-platform-rap-opensap/blob/main/week2/unit3.md)
- [CDS composition activation order](https://help.sap.com/docs/abap-cloud/abap-data-models/cds-compositions)

## Two handlers: one without keys, one with keys

Both return permissions; only the instance handler receives record keys.

Questions: [ADV-02](https://abap-interview-studio.pages.dev/#q-ADV-02)

**Where this belongs:** Declaration excerpts for an existing RAP entity with alias Project. Put the BDEF header line in its behavior definition; put the METHODS declarations in the local handler definition. Use ADT Quick Fix on the BDEF to generate the matching signatures for your target.

```abap
"BDEF header of entity Project:
"authorization master ( global, instance )

"Declarations in the local Project behavior handler:
METHODS get_global_authorizations FOR GLOBAL AUTHORIZATION
  IMPORTING REQUEST requested_authorizations
  FOR Project RESULT result.

METHODS get_instance_authorizations FOR INSTANCE AUTHORIZATION
  IMPORTING keys REQUEST requested_authorizations
  FOR Project RESULT result.
```

**Read it step by step:**

1. **Enable both checks** (lines 1, 2): The BDEF chooses global and instance authorization for this authorization master.
2. **Compare the inputs** (lines 5, 6, 7, 9, 10, 11): Both methods receive requested_authorizations. Only get_instance_authorizations receives keys; its result distinguishes records using %tky.

**What happens:** Select the next two examples to compare the actual global and per-record AUTHORITY-CHECK.

**Scope:** These declarations are not a complete BDEF or handler class. CDS, operations, lock handling and the authorization object must already exist. A declaration without correct handler logic does not protect data.

**Primary references:**

- [SAP: implementing instance authorization](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-instance-authorization)
- [SAP: AUTHORITY-CHECK and RAP authorization](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/25_Authorization_Checks.md)

## Global: may this user update projects at all?

Check the activity without choosing a particular project.

Questions: [ADV-02](https://abap-interview-studio.pages.dev/#q-ADV-02)

**Where this belongs:** Update-only fragment inside Project's generated get_global_authorizations handler. The BDEF declares authorization master ( global, instance ). The own authorization object Z_PROJECT must exist with fields ACTVT and BUKRS and assigned roles. Other requested operations need their own decisions.

```abap
CONSTANTS co_change TYPE c LENGTH 2 VALUE '02'.
IF requested_authorizations-%update = if_abap_behv=>mk-on.
  AUTHORITY-CHECK OBJECT 'Z_PROJECT'
    ID 'ACTVT' FIELD co_change
    ID 'BUKRS' DUMMY.
  result-%update = COND #(
    WHEN sy-subrc = 0
    THEN if_abap_behv=>auth-allowed
    ELSE if_abap_behv=>auth-unauthorized ).
ENDIF.
```

**Read it step by step:**

1. **Check the general activity** (lines 1, 2, 3, 4, 5): ACTVT 02 means Change. ID 'BUKRS' DUMMY skips the company-code field. It does not test access to every company code.
2. **Return the RAP decision** (lines 6, 7, 8, 9): Read sy-subrc immediately. A user with Change authority for company 1000 can pass this general check; the separate instance check must still evaluate each project.

**What happens:** The result answers Update globally. It contains no project key and does not grant access to all projects.

**Scope:** This is one operation, not a complete authorization model. Implement instance checks, DCL and needed prechecks separately. Verify the authorization object and check configuration in the target system.

**Primary references:**

- [SAP: AUTHORITY-CHECK and RAP authorization](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/25_Authorization_Checks.md)
- [SAP: implementing instance authorization](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-instance-authorization)

## Instance: permit company 1000, reject company 2000

Use the existing company code of each requested project.

Questions: [ADV-02](https://abap-interview-studio.pages.dev/#q-ADV-02)

**Where this belongs:** Update-only body of Project's generated get_instance_authorizations handler in its own behavior pool. Requires root CDS ZI_Project, alias Project, field CompanyCode, authorization master ( global, instance ), and configured Z_PROJECT with ACTVT and BUKRS. IN LOCAL MODE is an internal read used to make the permission decision, not an external access option.

```abap
CONSTANTS co_change TYPE c LENGTH 2 VALUE '02'.
IF requested_authorizations-%update <> if_abap_behv=>mk-on.
  RETURN.
ENDIF.
READ ENTITIES OF zi_project IN LOCAL MODE
  ENTITY Project FIELDS ( CompanyCode )
  WITH CORRESPONDING #( keys )
  RESULT DATA(lt_projects)
  FAILED DATA(ls_read_failed).
APPEND LINES OF ls_read_failed-Project TO failed-Project.
LOOP AT lt_projects INTO DATA(ls_project).
  AUTHORITY-CHECK OBJECT 'Z_PROJECT'
    ID 'ACTVT' FIELD co_change
    ID 'BUKRS' FIELD ls_project-CompanyCode.
  APPEND VALUE #(
    %tky = ls_project-%tky
    %update = COND #( WHEN sy-subrc = 0
      THEN if_abap_behv=>auth-allowed
      ELSE if_abap_behv=>auth-unauthorized ) ) TO result.
ENDLOOP.
```

**Read it step by step:**

1. **Read the requested records** (lines 2, 3, 4, 5, 6, 7, 8, 9, 10): Read the company code in one EML request. Forward missing-record failures; do not invent an allowed result for an unread record.
2. **Check this company code** (lines 11, 12, 13, 14): For a user permitted only in 1000, the check succeeds for project A in 1000 and fails for project B in 2000.
3. **Keep each decision with its key** (lines 15, 16, 17, 18, 19): %tky keeps the result attached to the correct transactional instance. It is not one global result for the entire request.

**What happens:** A mixed request receives an allowed decision for A and an unauthorized decision for B, subject to the configured roles.

**Scope:** No other operation is implemented by this excerpt. Instance authorization evaluates existing state, not a proposed CompanyCode in the incoming payload. Use the appropriate precheck for new values. Test DCL reads, Update, Create and draft behavior separately on the target release.

**Primary references:**

- [SAP: implementing instance authorization](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-instance-authorization)
- [SAP TechEd: modify authorization example](https://github.com/SAP-samples/teched2025-AD164/blob/main/exercises/ex08/README.md)

## Return the total count before cutting the page

The total count describes all matching rows, while the data response contains only the requested page.

Questions: [ADV-10](https://abap-interview-studio.pages.dev/#q-ADV-10), [MODEL-03](https://abap-interview-studio.pages.dev/#q-MODEL-03), [MODEL-05](https://abap-interview-studio.pages.dev/#q-MODEL-05)

**Where this belongs:** Inside IF_RAP_QUERY_PROVIDER~SELECT for a small in-memory demonstration. lt_all is a standard table of the query result type, already filtered, authorized and sorted exactly as requested, with a unique tie-breaker. lt_page has the same table type.

```abap
IF io_request->is_total_numb_of_rec_requested( ).
  io_response->set_total_number_of_records( lines( lt_all ) ).
ENDIF.
IF io_request->is_data_requested( ).
  DATA(paging) = io_request->get_paging( ).
  DATA(page_size) = paging->get_page_size( ).
  DATA(offset) = paging->get_offset( ).
  CLEAR lt_page.
  LOOP AT lt_all INTO DATA(ls_row).
    IF sy-tabix <= offset.
      CONTINUE.
    ENDIF.
    IF page_size <> if_rap_query_paging=>page_size_unlimited
       AND lines( lt_page ) >= page_size.
      EXIT.
    ENDIF.
    APPEND ls_row TO lt_page.
  ENDLOOP.
  io_response->set_data( lt_page ).
ENDIF.
```

**Read it step by step:**

1. **Count the full authorized result** (lines 1, 2): Lea can read matching orders 101, 104, 108 and 110. Return count 4 even when she requests only two rows.
2. **Apply skip and top** (lines 10, 11, 13, 14, 15): Skip the requested offset, then stop at the page size. Size zero returns no data; the unlimited constant does not impose a size limit.
3. **Send just this page** (lines 19): With skip 1 and top 2, return orders 104 and 108 from that same authorized and consistently ordered result.

**What happens:** The page contains orders 104 and 108; the total count remains 4.

**Scope:** This teaches response shaping, not a complete query provider. Apply filters, authorization, requested sorting, search and supported aggregation before paging; push work to the data source for large result sets.

**Primary references:**

- [SAP: implementing an unmanaged query](https://help.sap.com/docs/abap-cloud/abap-rap/implementing-unmanaged-query)
- [SAP: IF_RAP_QUERY_PAGING](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/c9e191cc92e54ca2bfec677037780c03.html?locale=en-us)

## Expose one new field through an allowed extension

Adding a field to the consumer projection is one step of extending a business object.

Questions: [ADV-12](https://abap-interview-studio.pages.dev/#q-ADV-12)

**Where this belongs:** A CDS view-entity extension for your own ZC_Order projection over ZI_Order. Your table and base entity already contain ApprovalReference, persistence mapping is maintained, and ZC_Order permits this extension in the target release. This is not an SAP standard BO.

```sql
extend view entity ZC_Order with
{
  @EndUserText.label: 'Order approval reference'
  ApprovalReference
}
```

**Read it step by step:**

1. **Extend the permitted layer** (lines 1): The extension adds to the existing projection. Before writing it, verify that this exact entity is allowed to be extended.
2. **Expose an existing base field** (lines 4): ApprovalReference already exists below the projection. This line makes it part of the projection's field list; it does not create a table column or implement a validation.

**What happens:** After activating compatible objects, the projection includes ApprovalReference. Verify the field in service metadata, then test read, update and save through the real service.

**Scope:** For an SAP BO, use only its released extension points and supported names. Also check persistence, BDEF extension support, field permissions, validation, UI metadata and old consumers; this snippet alone does not prove end-to-end extensibility.

**Primary references:**

- [SAP: RAP extensibility enablement](https://help.sap.com/docs/abap-cloud/abap-rap/rap-extensibility-enablement)
- [SAP: extending CDS projection views](https://help.sap.com/docs/abap-cloud/abap-keyword/abap-cds-projection-views)

## A late number is assigned during save

Late numbering tells RAP that the final business key is not available during the initial create.

Questions: [RAP-11](https://abap-interview-studio.pages.dev/#q-RAP-11), [SRAP-08](https://abap-interview-studio.pages.dev/#q-SRAP-08)

**Where this belongs:** Selected regions of a custom managed Order BDEF using business document number OrderNumber as its key, assigned by ADJUST_NUMBERS during save. The behavior implementation includes the required ADJUST_NUMBERS saver logic. This alternative model is separate from the UUID-numbered examples.

```abap
// In the Order entity header:
late numbering

// Inside the Order entity body:
create;
field ( readonly ) OrderNumber;
```

**Read it step by step:**

1. **Declare the timing** (lines 2): New instances use preliminary identity until the save sequence assigns their final key. The saver must map preliminary identity to the actual returned number.
2. **Do not ask the caller to invent the key** (lines 5, 6): The consumer creates an order without supplying OrderNumber. It must not treat a temporary label as the final posting number.

**What happens:** The model can represent a newly created order before its final document number is known.

**Scope:** Declaration only: it does not implement ADJUST_NUMBERS or make a self-committing API safe. Draft requires suitable preliminary-key modeling; BAPI integration and late-save failure support depend on the target release.

**Primary references:**

- [SAP sample: late-numbering declarations](https://github.com/SAP-samples/abap-platform-rap110/blob/main/exercises/ex03/README.md)
- [SAP: BAPI numbering and save sequence](https://help.sap.com/docs/abap-cloud/developer-guide-from-classic-abap-to-abap-cloud/bapi-consumption-in-rap-late-numbering-and-save-sequence?locale=en-US&state=PRODUCTION&version=sap_cross_product_abap)

## Keep an amount beside its currency

A number such as 100 is not a complete monetary amount until its currency is known.

Questions: [CDS-01](https://abap-interview-studio.pages.dev/#q-CDS-01), [MODEL-07](https://abap-interview-studio.pages.dev/#q-MODEL-07)

**Where this belongs:** Custom CDS view entity over zorder, with a suitable amount column total_amount and currency column currency_code. This is a data-model fragment, not an analytical query.

```sql
define view entity ZI_OrderAmount
  as select from zorder
{
  key order_uuid as OrderUUID,
      currency_code as CurrencyCode,
      @Semantics.amount.currencyCode: 'CurrencyCode'
      total_amount as TotalAmount
}
```

**Read it step by step:**

1. **Name the currency field** (lines 5, 6, 7): The annotation links TotalAmount to CurrencyCode in the same entity. A consumer can distinguish 100 EUR from 100 USD.
2. **This is meaning, not conversion** (lines 6): The annotation does not convert USD to EUR. Group by currency or perform an explicitly defined conversion before combining mixed-currency amounts.

**What happens:** The service can describe an amount together with its currency instead of presenting an unexplained number.

**Scope:** Do not assume a plain SQL SUM respects currency semantics automatically. Conversion requires the intended rate type, rate date, target currency and error policy.

**Primary references:**

- [SAP: amount and currency semantics in CDS](https://help.sap.com/docs/abap-cloud/abap-rap/defining-data-model-in-cds-views)

## Join only the text language you need

A complete text join avoids turning one order into several language rows.

Questions: [CDS-03](https://abap-interview-studio.pages.dev/#q-CDS-03), [CDS-11](https://abap-interview-studio.pages.dev/#q-CDS-11), [MODEL-06](https://abap-interview-studio.pages.dev/#q-MODEL-06), [MODEL-10](https://abap-interview-studio.pages.dev/#q-MODEL-10)

**Where this belongs:** Custom zorder has one row per order_uuid and a status column. ZI_StatusText has a genuine unique key of Status plus Language and a Description field; its Language uses the session language format.

```sql
define view entity ZI_OrderText
  as select from zorder as Orders
  association [0..1] to ZI_StatusText as _Text
    on Orders.status = _Text.Status
    and _Text.Language = $session.system_language
{
  key Orders.order_uuid as OrderUUID,
      Orders.status as Status,
      _Text.Description as StatusText
}
```

**Read it step by step:**

1. **Match both parts of the text key** (lines 4, 5): Matching only Status could find English, German and French rows. The language condition selects the current language.
2. **Cardinality must match real data** (lines 3, 7, 9): With at most one text row per status and language, selecting StatusText preserves one row per order. Writing [0..1] or key does not remove duplicate data.

**What happens:** An order with status texts in EN and DE still appears once when its text is selected for one language.

**Scope:** Missing text can remain empty; fallback-language logic is separate. Verify all key dimensions and the actual source uniqueness rather than using DISTINCT to hide an incomplete join.

**Primary references:**

- [SAP sample: text association with session language](https://github.com/SAP-samples/abap-partner-reference-application/blob/main/src/zpra_mf_service/zpra_mf_i_visit_status_vh.ddls.asddls)

## Put display hints in the metadata extension

UI annotations describe how a field is displayed without changing how the order is saved.

Questions: [CDS-08](https://abap-interview-studio.pages.dev/#q-CDS-08)

**Where this belongs:** Metadata extension for your own ZC_Order, which has @Metadata.allowExtensions: true. OrderNumber exists. This project uses CORE for its own base application metadata, not as a blanket layer choice for extending SAP applications.

```sql
@Metadata.layer: #CORE
annotate entity ZC_Order with
{
  @UI.lineItem: [ { position: 10 } ]
  @UI.identification: [ { position: 10 } ]
  OrderNumber;
}
```

**Read it step by step:**

1. **Annotate the existing entity** (lines 1, 2): The metadata extension targets ZC_Order. It adds presentation information rather than creating another BO or table.
2. **Show the field in the UI** (lines 4, 5, 6): LineItem describes list display and Identification describes an identification field. The position helps order these fields for a supporting Fiori elements consumer.

**What happens:** A supporting UI can show OrderNumber in the list and identification area using the service metadata.

**Scope:** Only annotations permitted in metadata extensions may be used there. The actual page layout also depends on facets and UI configuration; annotation layers control precedence, not authorization.

**Primary references:**

- [SAP: metadata extensions and allowed annotations](https://help.sap.com/docs/abap-cloud/abap-data-models/metadata-extensions)

## Protect the entity that the consumer actually reads

A higher CDS entity does not automatically inherit the lower entity's read restrictions.

Questions: [CDS-07](https://abap-interview-studio.pages.dev/#q-CDS-07), [MODEL-01](https://abap-interview-studio.pages.dev/#q-MODEL-01), [MODEL-14](https://abap-interview-studio.pages.dev/#q-MODEL-14)

**Where this belongs:** DCL access control for custom ZC_Order over ZI_Order. ZI_Order already has the intended DCL; ZC_Order uses #CHECK and exposes all authorization-relevant fields under compatible names. No other role grants broader access in this example.

```sql
@MappingRole: true
define role ZC_Order
{
  grant select on ZC_Order
    where inheriting conditions from entity ZI_Order;
}
```

**Read it step by step:**

1. **Protect the consumed entity** (lines 4): This rule names ZC_Order, which the consumer reads. A rule only on ZI_Order does not automatically protect reads of ZC_Order.
2. **Reuse the lower conditions explicitly** (lines 5): The inheritance condition applies the existing ZI_Order restrictions to this compatible model. Renamed or changed field paths may require explicit replacement mappings.

**What happens:** A normal DCL-protected read of ZC_Order applies the inherited row restrictions, rather than showing every order.

**Scope:** Test with restricted business users through the actual consumer. CDS read checks do not replace RAP operation authorization, and privileged reads or broader DCL grants need separate review.

**Primary references:**

- [SAP: CDS access control and nonautomatic inheritance](https://help.sap.com/docs/abap-cloud/abap-data-models/cds-authorization-concept)
- [SAP: implementing inherited read protection](https://help.sap.com/docs/btp/sap-business-technology-platform/implementing-read-protection)

## Declare the managed CRUD contract

One small model is used by all three CRUD variants.

Questions: [RAP-18](https://abap-interview-studio.pages.dev/#q-RAP-18)

**Where this belongs:** Base BDEF for existing non-draft root CDS ZI_Order over table zorder. OrderUUID is a RAW(16) key, Comment is a character business field; persistence columns are order_uuid and order_comment. Complete the generated global authorization handler and target strict-mode requirements.

```abap
managed implementation in class zbp_i_order unique;
strict ( 2 );
define behavior for ZI_Order alias Order
persistent table zorder
lock master
authorization master ( global )
{
  create;
  update;
  delete;
  field ( numbering : managed, readonly ) OrderUUID;
  mapping for zorder
  {
    OrderUUID = order_uuid;
    Comment = order_comment;
  }
}
```

**Read it step by step:**

1. **Use framework CRUD** (lines 1, 4, 8, 9, 10): The operations are declared here; managed RAP supplies their buffer and persistence implementation.
2. **Keep identity and mapping stable** (lines 11, 14, 15): RAP generates OrderUUID; Comment maps to order_comment. The EML variants use these exact names.

**What happens:** The BO contract admits create, update and delete; the caller still needs permission and a successful transaction.

**Scope:** Teaching contract, not a complete activated project: table, CDS, behavior pool, authorization implementation and service/projection if used are prerequisites.

**Primary references:**

- [SAP Learning: business objects and behavior](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-business-objects-and-their-behavior_e4b3e3ab-afc8-4453-b150-8031c41e7736)

## Create one order, then check the save

Two response checks separate an accepted request from a completed transaction.

Questions: [RAP-18](https://abap-interview-studio.pages.dev/#q-RAP-18)

**Where this belongs:** External IF_OO_ADT_CLASSRUN~main teaching method; out is its output object. Existing non-draft managed ZI_Order has alias Order, generated RAW(16) OrderUUID, writable Comment and enabled create/update/delete. The caller has permissions. This program owns an otherwise empty LUW. Literals are fixture input.

```abap
MODIFY ENTITIES OF zi_order
  ENTITY Order
  CREATE FIELDS ( Comment )
  WITH VALUE #( ( %cid = 'new-order' Comment = 'Draft' ) )
  MAPPED DATA(ls_mapped)
  FAILED DATA(ls_failed)
  REPORTED DATA(ls_reported).
out->write( ls_reported ).
IF ls_failed IS NOT INITIAL.
  out->write( ls_failed ).
  ROLLBACK ENTITIES.
  RETURN.
ENDIF.
COMMIT ENTITIES RESPONSE OF zi_order
  FAILED DATA(ls_save_failed)
  REPORTED DATA(ls_save_reported).
DATA(save_status) = sy-subrc.
out->write( ls_save_reported ).
IF save_status <> 0.
  out->write( ls_save_failed ).
  ROLLBACK ENTITIES.
  RETURN.
ENDIF.
out->write( ls_mapped-order ).
```

**Read it step by step:**

1. **Request creation** (lines 2, 3, 4): Comment is supplied; managed numbering generates the technical key.
2. **Handle interaction failure** (lines 6, 8, 9, 10, 11, 12): FAILED identifies rejected operations; REPORTED carries messages and may also contain non-error messages.
3. **Check the separate save** (lines 14, 15, 16, 17, 19): The save can fail after MODIFY succeeded. Capture sy-subrc immediately and retain its FAILED/REPORTED response.

**What happens:** Only the success path reaches the final output of the mapped order identity.

**Scope:** Requires the actual CDS/table/BDEF and implemented permissions. Output is a teaching diagnostic, not end-user messaging. Never move COMMIT/ROLLBACK into a behavior handler.

**Primary references:**

- [SAP Learning: RAP implementation lesson](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-to-access-business-objects_c1029021-7d35-429d-96f9-ee6735fe47d5)

## Read the value before saving

The read follows the update in the same transaction.

Questions: [RAP-18](https://abap-interview-studio.pages.dev/#q-RAP-18)

**Where this belongs:** Standalone external class-run excerpt for the same non-draft Order model. order_uuid is a supplied existing RAW(16) key. The caller owns this LUW. Ready is fixture input.

```abap
MODIFY ENTITIES OF zi_order
  ENTITY Order UPDATE FIELDS ( Comment )
  WITH VALUE #( ( OrderUUID = order_uuid Comment = 'Ready' ) )
  FAILED DATA(ls_failed)
  REPORTED DATA(ls_reported).
out->write( ls_reported ).
IF ls_failed IS NOT INITIAL.
  out->write( ls_failed ).
  ROLLBACK ENTITIES.
  RETURN.
ENDIF.
READ ENTITIES OF zi_order
  ENTITY Order FIELDS ( Comment )
  WITH VALUE #( ( OrderUUID = order_uuid ) )
  RESULT DATA(lt_orders)
  FAILED DATA(ls_read_failed)
  REPORTED DATA(ls_read_reported).
out->write( lt_orders ).
out->write( ls_read_failed ).
out->write( ls_read_reported ).
```

**Read it step by step:**

1. **Change one field** (lines 1, 2, 3): FIELDS marks Comment as supplied. Other fields are not updated.
2. **Read transactional state** (lines 12, 13, 14, 15): EML can return the pending Ready value; a database query is not an equivalent buffer read.
3. **Keep read failures visible** (lines 16, 17, 19, 20): Missing results and reported messages must be handled before continuing.

**What happens:** An accepted update can be read as Ready while the stored value is still unchanged.

**Scope:** The excerpt deliberately stops before save. On read failure, the caller must choose to roll back; otherwise use the separate checked COMMIT ENTITIES pattern. For delete, request ENTITY Order DELETE with the key and apply the same interaction/save checks.

**Primary references:**

- [SAP Learning: RAP implementation lesson](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-to-access-business-objects_c1029021-7d35-429d-96f9-ee6735fe47d5)

## The root owns the item lifecycle

Create a child through the order that owns it.

Questions: [RAP-19](https://abap-interview-studio.pages.dev/#q-RAP-19)

**Where this belongs:** Selected blocks of one managed base BDEF. CDS ZI_Order composes ZI_OrderItem through _Items; the child has association-to-parent _Order. Header, strict-mode requirements, key numbering, fields/mapping and authorization implementation are omitted.

```abap
define behavior for ZI_Order alias Order
persistent table zorder
lock master
authorization master ( global )
{
  create; update; delete;
  association _Items { create; }
}
define behavior for ZI_OrderItem alias Item
persistent table zorder_item
lock dependent by _Order
authorization dependent by _Order
{
  update; delete;
  association _Order;
}
```

**Read it step by step:**

1. **Create through the owner** (lines 6, 7): Root create creates orders; create on _Items creates their children.
2. **Use parent dependencies** (lines 11, 12, 14, 15): Items have update/delete and refer back to the parent for lock and authorization.

**What happens:** The child uses the root lock and authorization boundary; ordinary composition children follow root deletion.

**Scope:** This is not a complete activatable BDEF. Use RAP-10 for %cid/%cid_ref when creating a new parent and children together. This basic composition model does not describe newer cross-BO association features.

**Primary references:**

- [SAP Learning: RAP implementation lesson](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-composite-business-objects_c0c2774a-cf71-454d-a9fb-d6aa7f971595)

## Expose only the operations this app needs

A projection selects existing capabilities; it does not implement Submit.

Questions: [RAP-20](https://abap-interview-studio.pages.dev/#q-RAP-20)

**Where this belongs:** Non-draft behavior projection of existing ZC_Order over ZI_Order. Base behavior already declares create/update/delete and Submit with its implemented handler. The service exposes ZC_Order.

```abap
projection;
strict ( 2 );
define behavior for ZC_Order alias Order
{
  use create;
  use update;
  use delete;
  use action Submit;
}
```

**Read it step by step:**

1. **Select the consumer contract** (lines 3, 5, 6, 7): Operations omitted here are not automatically exposed just because the base supports them.
2. **Reuse the base action** (lines 8): If Submit is exposed but disabled, inspect availability and permissions next.

**What happens:** The projection reuses the four declared capabilities for this consumer.

**Scope:** Verify active binding metadata and release requirements. Reuse does not bypass permissions, dynamic availability or supply missing UI annotations.

**Primary references:**

- [SAP Learning: RAP implementation lesson](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-business-objects-and-their-behavior_e4b3e3ab-afc8-4453-b150-8031c41e7736)

## Read children and their parent links

Two output tables answer different questions.

Questions: [RAP-21](https://abap-interview-studio.pages.dev/#q-RAP-21)

**Where this belongs:** Inside this BO implementation, keys holds generated transactional Order identities. ZI_Order has alias Order and composition _Items to Item. The enclosing operation must propagate the allowed failure/message responses.

```abap
READ ENTITIES OF zi_order IN LOCAL MODE
  ENTITY Order BY \_Items
  ALL FIELDS WITH CORRESPONDING #( keys )
  RESULT DATA(lt_items)
  LINK DATA(lt_links)
  FAILED DATA(ls_failed)
  REPORTED DATA(ls_reported).
```

**Read it step by step:**

1. **Follow the declared association** (lines 2, 3): The input identities are orders, not item keys.
2. **Separate data and relationships** (lines 4, 5): RESULT returns item data; LINK preserves the source-to-target relationships.
3. **Inspect the responses** (lines 6, 7): Diagnose failed source reads separately from an order with no items.

**What happens:** lt_items contains item fields; lt_links connects source %tky to target %tky, such as A → A1 and B → B1.

**Scope:** Local mode is limited to this BO implementation; it is not for bypassing an external caller's permissions. Missing child rows do not by themselves prove that the parent read failed.

**Primary references:**

- [SAP Learning: RAP implementation lesson](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/implementing-the-behavior-of-composite-business-objects_afecfad9-0dea-48ab-995b-7cdf5fd8d51c)

## Clear a field deliberately

An empty value plus an active control flag requests a real change.

Questions: [RAP-22](https://abap-interview-studio.pages.dev/#q-RAP-22)

**Where this belongs:** External EML excerpt. ls_order is a previously read Order result with intact %tky; Comment is writable. lt_orders illustrates a read-result derived type, not update input. The enclosing caller owns response handling and save/rollback.

```abap
DATA lt_updates TYPE TABLE FOR UPDATE zi_order.
DATA lt_orders TYPE TABLE FOR READ RESULT zi_order.
lt_updates = VALUE #( (
  %tky = ls_order-%tky
  Comment = ''
  %control-Comment = if_abap_behv=>mk-on ) ).
MODIFY ENTITIES OF zi_order
  ENTITY Order UPDATE FROM lt_updates
  FAILED DATA(ls_failed)
  REPORTED DATA(ls_reported).
```

**Read it step by step:**

1. **Choose types by operation** (lines 1, 2): Update input and read results have different derived contracts.
2. **Preserve identity and intent** (lines 4, 5, 6): %tky identifies the right active/draft instance. mk-on means the initial Comment is intentionally supplied.

**What happens:** This update asks RAP to clear Comment. Marking a different writable field and leaving Comment unmarked would omit Comment from the update.

**Scope:** Skip the update if no non-key field is marked. Handle FAILED and REPORTED before continuing, then check the separate save result.

**Primary references:**

- [SAP Learning: RAP implementation lesson](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/using-the-entity-manipulation-language-to-access-business-objects_c1029021-7d35-429d-96f9-ee6735fe47d5)
- [SAP: RAP implementation rules](https://help.sap.com/docs/abap-cloud/abap-keyword/rap-implementation-rules)

## Compare three static field rules

Which fields can the caller supply through EML, and which can the user edit in SAP Fiori?

Questions: [ADV-13](https://abap-interview-studio.pages.dev/#q-ADV-13)

**Where this belongs:** Selected declarations from an Order base BDEF containing OrderUUID, CustomerID and DeliveryDate. Key numbering and business validations are defined separately.

```abap
field ( readonly ) OrderUUID;
field ( readonly : update ) CustomerID;
field ( mandatory ) DeliveryDate;
```

**Read it step by step:**

1. **Compare readonly with readonly:update** (lines 1, 2): The caller cannot set OrderUUID. An external EML CREATE can supply CustomerID, but an external UPDATE cannot change it. With readonly:update alone, Fiori also disables input during creation.
2. **Validate the delivery date** (lines 3): Here mandatory marks required input. Check for a missing or invalid date on the server.

**What happens:** With these declarations CustomerID can be supplied on EML CREATE. A Fiori user cannot enter it manually.

**Scope:** For required Fiori input on creation only, combine mandatory:create with readonly:update on CustomerID. In a draft, check that the field locks after the first value. Check business rules and permissions separately.

**Primary references:**

- [SAP Learning on RAP implementation](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-static-field-control-and-value-helps_dbbb2fb4-9b54-4ef4-b005-0fd77df63d30)
- [SAP on field control in EML and Fiori](https://help.sap.com/docs/abap-cloud/abap-rap/instance-feature-control)

## Reuse one validation on request

The determine action names an existing rule instead of implementing it twice.

Questions: [RAP-24](https://abap-interview-studio.pages.dev/#q-RAP-24)

**Where this belongs:** Selected declarations inside a managed Order BDEF with DeliveryDate. ValidateDate has an implemented validation handler returning FAILED and REPORTED for invalid instances.

```abap
validation ValidateDate on save
  { create; field DeliveryDate; }
determine action CheckDate
{
  validation ValidateDate;
}
```

**Read it step by step:**

1. **Define the rule trigger** (lines 1, 2): Create or a supplied DeliveryDate change participates in this validation trigger.
2. **Request the existing check** (lines 3, 5): CheckDate groups the validation; it is not a second ordinary action implementation.

**What happens:** A supported consumer can request evaluation of ValidateDate through CheckDate.

**Scope:** Trigger and optimization rules still apply. This is not COMMIT, and no execution order should be inferred from the list. Projection exposure and consumer configuration are separate.

**Primary references:**

- [SAP Learning: RAP implementation lesson](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-determine-actions-and-side-effect_bf4c0c52-03b0-45bc-9fa6-a0bfa112fb7f)

## Process every requested action instance

Update accepted instances, report failures, and return only successful results.

Questions: [ADV-05](https://abap-interview-studio.pages.dev/#q-ADV-05)

**Where this belongs:** SetComment action excerpt for distinct existing orders addressed by %tky. The single entity of ZI_Order has alias Order. The action accepts ZI_CommentInput with Comment and returns [1] $self. Authorization and business checks have passed. Requests with %cid_ref are outside this example.

```abap
MODIFY ENTITIES OF zi_order IN LOCAL MODE
  ENTITY Order UPDATE FIELDS ( Comment )
  WITH VALUE #( FOR ls_key IN keys
    ( %tky = ls_key-%tky Comment = ls_key-%param-Comment ) )
  FAILED DATA(ls_update_failed)
  REPORTED DATA(ls_update_reported).
failed-order = VALUE #( FOR ls_failure IN ls_update_failed-order
  ( %tky = ls_failure-%tky
    %fail-cause = ls_failure-%fail-cause
    %action-SetComment = if_abap_behv=>mk-on ) ).
APPEND LINES OF ls_update_reported-order TO reported-order.
DATA(lt_successful_keys) = keys.
LOOP AT ls_update_failed-order INTO DATA(ls_update_failure).
  DELETE lt_successful_keys WHERE %tky = ls_update_failure-%tky.
ENDLOOP.
READ ENTITIES OF zi_order IN LOCAL MODE
  ENTITY Order ALL FIELDS
  WITH CORRESPONDING #( lt_successful_keys )
  RESULT DATA(lt_orders)
  FAILED DATA(ls_read_failed)
  REPORTED DATA(ls_read_reported).
LOOP AT ls_read_failed-order INTO DATA(ls_read_failure).
  APPEND VALUE #( %tky = ls_read_failure-%tky
    %fail-cause = ls_read_failure-%fail-cause
    %action-SetComment = if_abap_behv=>mk-on ) TO failed-order.
ENDLOOP.
APPEND LINES OF ls_read_reported-order TO reported-order.
result = VALUE #( FOR ls_order IN lt_orders
  ( %tky = ls_order-%tky %param = ls_order ) ).
```

**Read it step by step:**

1. **Read each input parameter** (lines 1, 2, 3, 4): The handler builds one update per key. IN LOCAL MODE is internal to the BO and bypasses some checks. The action must enforce its own prerequisites.
2. **Keep rejected instances out** (lines 7, 8, 9, 10, 13, 14): Update failures become action failures; rejected keys are excluded from result reads.
3. **Return the declared result** (lines 22, 23, 24, 25, 27, 28, 29): Read failures and messages remain visible. Each successful order supplies its identity and $self data in %param.

**What happens:** A multi-selection request receives per-instance results and failure information.

**Scope:** The excerpt forwards inner messages. In a complete handler, associate operation-specific errors with SetComment. Return a related error for each failure except not_found. For a preceding CREATE in the same request, preserve %cid_ref as %cid in the failure. Save can still fail.

**Primary references:**

- [SAP Learning: actions and messages](https://learning.sap.com/courses/building-transactional-apps-with-the-abap-restful-application-programming-model/defining-actions-and-messages_aaa68d16-a16d-431f-a0fa-117478204c3b)
- [SAP: Action implementation contract](https://help.sap.com/docs/abap-cloud/abap-rap/implementation-contract-action)
- [SAP: RAP implementation contract](https://help.sap.com/docs/abap-cloud/abap-rap/general-rap-bo-implementation-contract)

## Declare a read-only calculation

PreviewTotal returns a small result without adding a business change.

Questions: [ADV-14](https://abap-interview-studio.pages.dev/#q-ADV-14)

**Where this belongs:** Inside the entity body of the existing custom ZI_Order BDEF with alias Order. Create the abstract result entity ZA_OrderPreview first, with Amount of type abap.dec(15,2) and CurrencyCode of type abap.cuky. The projection requires use function PreviewTotal; if this function is exposed through the service.

```abap
function PreviewTotal
  result [1] ZA_OrderPreview;
```

**Read it step by step:**

1. **Choose a function** (lines 1): This declares an instance function: the caller selects existing orders. The implementation must only read and calculate.
2. **Return one preview per successful input** (lines 2): The result has Amount and CurrencyCode. The [1] cardinality describes the declared result; a missing or rejected order still needs a failure response.

**What happens:** The behavior contract now names the operation and its result. The generated handler still needs an implementation.

**Scope:** A BDEF fragment, not a complete BO. Verify the result entity, authorization, projection, service binding and function support on the target release. A function is not automatically rendered as an action button.

**Primary references:**

- [SAP: function definition](https://help.sap.com/docs/abap-cloud/abap-rap/function-definition)

## Preview a total of 30 without changing the order

Read quantity 3 and unit price 10 in the current transaction and return the product.

Questions: [ADV-14](https://abap-interview-studio.pages.dev/#q-ADV-14)

**Where this belongs:** Excerpt from the PreviewTotal handler for ZI_Order, alias Order. ADT generates a FOR READ method with keys and result. Quantity and UnitPrice are decimal fields. ZA_OrderPreview has Amount DEC(15,2) and CurrencyCode CUKY. Configure authorization for calling the function separately.

```abap
METHOD PreviewTotal.
  READ ENTITIES OF zi_order
    ENTITY Order
    FIELDS ( Quantity UnitPrice CurrencyCode )
    WITH CORRESPONDING #( keys )
    RESULT DATA(lt_orders)
    FAILED DATA(ls_failed)
    REPORTED DATA(ls_reported).
  " Mapping input IDs, causes and the function marker to FAILED is omitted.
  " Supply a related error in REPORTED for each cause except not_found.
  result = VALUE #( FOR ls_order IN lt_orders
    ( %tky = ls_order-%tky
      %param-Amount = ls_order-Quantity * ls_order-UnitPrice
      %param-CurrencyCode = ls_order-CurrencyCode ) ).
ENDMETHOD.
```

**Read it step by step:**

1. **Read only visible orders** (lines 2, 4, 5, 6): A regular READ ENTITIES applies configured read access and includes buffered changes. A denied order must produce no preview.
2. **Map read errors to the function** (lines 7, 8, 9, 10): Mapping is omitted here. In FAILED identify the original input, the cause and the PreviewTotal function marker. For each cause except not_found return a related error in REPORTED.
3. **Return one calculation per order** (lines 11, 12, 13, 14): %tky links the result to the order. %param carries amount 30 and its currency. No update or commit occurs.

**What happens:** For an accessible order the caller receives 30 and the currency code. The buffer and database remain unchanged.

**Scope:** Complete the outer function failure mapping before use. Copying a nested READ response alone is insufficient. Test several keys, a missing order and denied access. Define amount precision and currency rounding for production.

**Primary references:**

- [SAP on the FOR READ handler contract](https://help.sap.com/docs/abap-cloud/abap-keyword/for-read-rap-handler-method)
- [SAP on function definitions and access controls](https://help.sap.com/docs/abap-cloud/abap-rap/function-definition)
- [SAP RAP function implementation contract](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/ae03d12ff94a45bca1303f1d1d165cb9.html)

## Connect a default function to an action

The action receives DiscountPercent; its default function proposes the initial value.

Questions: [ADV-15](https://abap-interview-studio.pages.dev/#q-ADV-15)

**Where this belongs:** Inside the Order entity body of custom BDEF ZI_Order. ZA_Discount is an existing abstract parameter entity with DiscountPercent of type abap.int1. Expose both use action ApplyDiscount; and use function GetDefaultsForApplyDiscount; in the consuming projection.

```abap
action ApplyDiscount parameter ZA_Discount
{
  default function GetDefaultsForApplyDiscount;
}
```

**Read it step by step:**

1. **Declare the real input** (lines 1): ApplyDiscount will receive the percentage the caller actually submits. The action must validate that value.
2. **Attach the input suggestion** (lines 3): The default function is associated with this action. RAP derives its parameters and result; the GetDefaultsFor name is a framework convention.

**What happens:** A supporting consumer can request suggested values before it executes ApplyDiscount.

**Scope:** This declares the link, not the action logic or UI button. Generate the required methods in ADT and verify backend, binding and Fiori elements support. A direct caller can skip defaulting.

**Primary references:**

- [SAP: defaulting input parameters](https://help.sap.com/docs/abap-cloud/abap-rap/defaulting-input-parameters-for-operations)
- [SAP sample: default function projection exposure](https://github.com/SAP-samples/abap-platform-fiori-feature-showcase/blob/main/01_general_features.md#default-values-function)

## Suggest a 10 or 5 percent discount

Use the selected order's total to suggest a discount without applying it.

Questions: [ADV-15](https://abap-interview-studio.pages.dev/#q-ADV-15)

**Where this belongs:** Excerpt from the GetDefaultsForApplyDiscount handler in ZI_Order, alias Order. The generated FOR READ method imports keys and returns result. ZA_Discount has DiscountPercent INT1. All sample orders use EUR and Total is decimal. The threshold of 1000 EUR is illustrative.

```abap
METHOD GetDefaultsForApplyDiscount.
  CONSTANTS co_large_order TYPE decfloat34 VALUE 1000.
  CONSTANTS co_large_discount TYPE i VALUE 10.
  CONSTANTS co_small_discount TYPE i VALUE 5.
  READ ENTITIES OF zi_order
    ENTITY Order
    FIELDS ( Total ) WITH CORRESPONDING #( keys )
    RESULT DATA(lt_orders)
    FAILED DATA(ls_failed)
    REPORTED DATA(ls_reported).
  " Mapping input IDs, causes and the function marker to FAILED is omitted.
  " Supply a related error in REPORTED for each cause except not_found.
  result = VALUE #( FOR ls_order IN lt_orders
    ( %tky = ls_order-%tky
      %param-DiscountPercent = COND #(
        WHEN ls_order-Total >= co_large_order
        THEN co_large_discount ELSE co_small_discount ) ) ).
ENDMETHOD.
```

**Read it step by step:**

1. **Check order visibility first** (lines 2, 3, 4, 5, 7, 8): Action parameter defaults follow the authority-like-read rule. Regular EML READ applies configured read access. An inaccessible order must yield no suggestion even if its key is known.
2. **Map read failures to the function** (lines 9, 10, 11, 12): Mapping is omitted here. In FAILED identify the original input, the cause and the GetDefaultsForApplyDiscount function marker. For every cause except not_found return a related error in REPORTED.
3. **Fill only the dialog values** (lines 13, 14, 15, 16, 17): For 1200 EUR, %param returns 10. For 200 EUR it returns 5. Cancelling the dialog changes nothing.

**What happens:** The caller receives one suggestion per successfully read order. ApplyDiscount must still check permissions and validate the submitted percentage.

**Scope:** Complete the outer function failure mapping before use. Simply copying READ responses is insufficient. Test allowed and denied orders together, cancellation and a direct action call without defaults. Real pricing must account for currency and rounding.

**Primary references:**

- [SAP on implementing default values functions](https://help.sap.com/docs/abap-cloud/abap-rap/defaulting-input-parameters-for-operations)
- [SAP on the FOR READ handler](https://help.sap.com/docs/abap-cloud/abap-keyword/for-read-rap-handler-method)
- [SAP RAP function implementation contract](https://help.sap.com/docs/ABAP_PLATFORM_NEW/fc4c71aa50014fd1b43721701471913d/ae03d12ff94a45bca1303f1d1d165cb9.html)

## Keep detail rows or return groups

Choose the output shape before choosing the function.

Questions: [SQL-16](https://abap-interview-studio.pages.dev/#q-SQL-16)

**Where this belongs:** Method-body ABAP SQL excerpts on a release supporting these window expressions. Prerequisite: your own permitted client-dependent table zstudy_sales with sale_id INT4 (unique within the client), customer_id CHAR(1), quantity INT4. The current client has exactly four fixture rows: (1,A,100), (2,A,100), (3,A,50), (4,B,80); all quantities use the same unit. Table creation and fixture loading are not included.

```abap
SELECT FROM zstudy_sales
  FIELDS sale_id, customer_id, quantity,
    SUM( quantity ) OVER( PARTITION BY customer_id ) AS total
  ORDER BY customer_id, sale_id
  INTO TABLE @DATA(lt_details).

SELECT FROM zstudy_sales
  FIELDS customer_id, SUM( quantity ) AS total
  GROUP BY customer_id
  ORDER BY customer_id
  INTO TABLE @DATA(lt_totals).
```

**Read it step by step:**

1. **Keep every sale** (lines 2, 3): The partition total repeats alongside each detail row; PARTITION BY does not collapse them.
2. **Return one total per customer** (lines 8, 9): GROUP BY removes the sale-level detail from this result.

**What happens:** lt_details has four rows: A rows each show 250, B shows 80. lt_totals has two rows: A/250 and B/80.

**Scope:** The table intentionally contains only the tiny fixture. Production selections must restrict the intended population and enforce access; direct table reads do not gain CDS DCL automatically.

**Primary references:**

- [SAP ABAP SQL: window expressions and worked examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md#window-expressions)
- [SAP ABAP Keyword Documentation: window functions](https://help.sap.com/docs/abap-cloud/abap-keyword/window-function)

## Make the running-total frame explicit

Each row includes its predecessors in that customer partition.

Questions: [SQL-16](https://abap-interview-studio.pages.dev/#q-SQL-16)

**Where this belongs:** Method-body ABAP SQL excerpts on a release supporting these window expressions. Prerequisite: your own permitted client-dependent table zstudy_sales with sale_id INT4 (unique within the client), customer_id CHAR(1), quantity INT4. The current client has exactly four fixture rows: (1,A,100), (2,A,100), (3,A,50), (4,B,80); all quantities use the same unit. Table creation and fixture loading are not included.

```abap
SELECT FROM zstudy_sales
  FIELDS sale_id, customer_id, quantity,
    SUM( quantity ) OVER(
      PARTITION BY customer_id
      ORDER BY sale_id
      ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
    ) AS running_total
  ORDER BY customer_id, sale_id
  INTO TABLE @DATA(lt_running).
```

**Read it step by step:**

1. **Define contributing rows** (lines 4, 5, 6): Reset by customer, order by sale ID, then include the first row through the current row.
2. **Separate calculation and presentation** (lines 7, 8, 9): running_total is calculated in the window; the outer ORDER BY defines the output order.

**What happens:** For A, sale IDs 1,2,3 show 100,200,250. B starts a separate partition at 80.

**Scope:** ROWS counts rows, not calendar days. The unique sale_id makes this fixture order deterministic. A real business timeline may need a date plus a unique tie-breaker.

**Primary references:**

- [SAP ABAP SQL: window expressions and worked examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md#window-expressions)
- [SAP ABAP Keyword Documentation: window functions](https://help.sap.com/docs/abap-cloud/abap-keyword/window-function)

## Decide what equal values mean

Give rows unique positions or let equal quantities share a rank.

Questions: [SQL-16](https://abap-interview-studio.pages.dev/#q-SQL-16)

**Where this belongs:** Method-body ABAP SQL excerpts on a release supporting these window expressions. Prerequisite: your own permitted client-dependent table zstudy_sales with sale_id INT4 (unique within the client), customer_id CHAR(1), quantity INT4. The current client has exactly four fixture rows: (1,A,100), (2,A,100), (3,A,50), (4,B,80); all quantities use the same unit. Table creation and fixture loading are not included.

```abap
SELECT FROM zstudy_sales
  FIELDS sale_id, customer_id, quantity,
    ROW_NUMBER( ) OVER( PARTITION BY customer_id
      ORDER BY quantity DESCENDING, sale_id ) AS position,
    RANK( ) OVER( PARTITION BY customer_id
      ORDER BY quantity DESCENDING ) AS rank_with_gaps,
    DENSE_RANK( ) OVER( PARTITION BY customer_id
      ORDER BY quantity DESCENDING ) AS dense_position
  ORDER BY customer_id, quantity DESCENDING, sale_id
  INTO TABLE @DATA(lt_ranks).
```

**Read it step by step:**

1. **Break ties for a unique position** (lines 3, 4): The unique sale_id stabilizes which equal-quantity row gets position 1 versus 2.
2. **Preserve ties for a business rank** (lines 5, 6, 7, 8): The rank orders only by quantity, so equal quantities share a rank. RANK leaves a gap afterward; DENSE_RANK does not.

**What happens:** For A quantities 100,100,50: position = 1,2,3; rank_with_gaps = 1,1,3; dense_position = 1,1,2. B starts at 1 for each function.

**Scope:** Only ROW_NUMBER uses sale_id inside its window ordering. Adding that unique key to RANK/DENSE_RANK would remove the intended quantity ties.

**Primary references:**

- [SAP ABAP SQL: window expressions and worked examples](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md#window-expressions)
- [SAP ABAP Keyword Documentation: window functions](https://help.sap.com/docs/abap-cloud/abap-keyword/window-function)

## Keep one package, not every package

The scalar result survives; the individual source rows do not accumulate.

Questions: [SQL-17](https://abap-interview-studio.pages.dev/#q-SQL-17)

**Where this belongs:** Method-body excerpt using the same own client-dependent zstudy_sales fixture as SQL-16: (1,A,100), (2,A,100), (3,A,50), (4,B,80), with sale_id INT4 and quantity INT4. Only sale_id and quantity are selected. The example sum fits INT8. Database setup, access checks and production filters are prerequisites.

```abap
CONSTANTS co_package_size TYPE i VALUE 2.
DATA total_quantity TYPE int8.
SELECT FROM zstudy_sales
  FIELDS sale_id, quantity
  INTO TABLE @DATA(lt_package) PACKAGE SIZE @co_package_size.
  LOOP AT lt_package INTO DATA(ls_sale).
    total_quantity += ls_sale-quantity.
  ENDLOOP.
ENDSELECT.
FREE lt_package.
```

**Read it step by step:**

1. **Replace the package contents** (lines 1, 3, 4, 5): INTO TABLE delivers the current package, unlike APPENDING TABLE. The package size is a teaching value, not a universally optimal setting.
2. **Retain only the required result** (lines 6, 7, 8): Each row contributes to one scalar total. No lt_all table, copied packages or long-lived row references are retained.
3. **Finish before releasing the target** (lines 9, 10): No COMMIT occurs inside the open SELECT loop. FREE releases the target table after reading; it does not prove that the database query used bounded memory.

**What happens:** Four fixture rows are processed in two packages. The final total_quantity is 330; only the current package and scalar accumulation are retained during the loop.

**Scope:** For this pure total, SELECT SUM on the database is simpler and avoids transferring all rows; the loop only illustrates package lifetime for processing that genuinely needs rows. This example has no FOR ALL ENTRIES. Deep output, retained packages or FAE materialization can still increase total memory.

**Primary references:**

- [SAP ABAP SQL: target packages](https://github.com/SAP-samples/abap-cheat-sheets/blob/main/03_ABAP_SQL.md#specifying-the-target-and-related-additions)
- [SAP SELECT INTO: PACKAGE SIZE restrictions](https://help.sap.com/docs/abap-cloud/abap-keyword/select-into-appending)
- [SAP ABAP 7.52: PACKAGE SIZE and FOR ALL ENTRIES restrictions](https://help.sap.com/doc/abapdocu_752_index_htm/7.52/en-US/abapinto_clause.htm)
