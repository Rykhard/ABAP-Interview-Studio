# Adobe Forms and SAP S/4HANA output control

Follow an order from data binding to a PDF. The first six questions cover classic ABAP forms and Adobe Document Services. The remaining cases use applications that support output control in SAP S/4HANA Cloud Public Edition.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## FORM-01 How do the interface, context and layout fit together in an SFP form?

**Level:** Core

**Short answer:** A form interface based on the ABAP Dictionary defines what the calling program can pass. The context selects and organizes the data for one form. The layout determines where the values appear on the page.

**Reasoning and example:** An invoice and a packing slip can share the same interface. Both use the items. Only the invoice needs unit prices, so the packing slip can leave them out of its context.

**Avoid this mistake:** Adding a field to a shared interface does not put it on every form that uses the interface.

**Read and verify this answer:**

- [SAP Form Builder interfaces](https://help.sap.com/docs/ABAP_PLATFORM_NEW/e0e3d14ea0214efc82251725ba84c4a1/40a25b7c9a1640679d84a50ff9be5aef.html) - Compare the interface types before applying the Dictionary-based example.
- [Selecting fields for the form context](https://help.sap.com/docs/ABAP_PLATFORM_NEW/e0e3d14ea0214efc82251725ba84c4a1/d8906ded014c4c029da1f9a16e36128e.html) - Trace a field from the interface into the active context of one template.

## FORM-02 The caller passes a customer name, but the Adobe form shows only the label. What do you check?

**Level:** Core

**Short answer:** Follow the value from the program through the active form context to the field binding in Adobe LiveCycle Designer. The binding tells a dynamic field which data to display. The caption can appear even when the value is missing.

**Reasoning and example:** Check that the name is present in the input for this document. Find the corresponding node in Data View, then compare its path with the Binding tab of the text field. Header and item data can contain fields with the same name.

**Avoid this mistake:** Renaming the label to match the ABAP field leaves the binding unchanged.

**Read and verify this answer:**

- [Data binding in Adobe LiveCycle Designer](https://learning.sap.com/courses/getting-started-with-sap-forms-service-by-adobe/creating-dynamic-form-elements_e2f938e5-686d-4b47-b687-943cf2015f7f) - See how Data View supplies a field path and where to inspect it in Designer.

## FORM-03 An order has 30 items, but the PDF shows only ten. Where can rows be lost?

**Level:** Core

**Short answer:** Count the items passed to the form. If all 30 are present, check the repeating row binding and the maximum row count. For a table that spans pages, use a flowed subform and allow page breaks.

**Reasoning and example:** Try orders with 9, 10 and 11 items. Then use long descriptions to force a page break before item ten. A fixed cutoff points to a row limit. A cutoff that moves with the text points to pagination.

**Avoid this mistake:** Repeating the column headings on the next page will not fix a limit on the number of item rows.

**Read and verify this answer:**

- [Dynamic tables and page breaks](https://learning.sap.com/courses/getting-started-with-sap-forms-service-by-adobe/adding-tables-to-a-form_dd40ec2e-a5bb-498a-bc41-6dc3e1b92738) - Check the row limits on the Binding tab and how a flowed parent lets a long table continue.

## FORM-04 How does a classic ABAP program call an Adobe form after a transport?

**Level:** Advanced

**Short answer:** Open the output job with FP_JOB_OPEN. Pass the logical form name to FP_FUNCTION_MODULE_NAME, call the returned function module with the document parameters and business data, then close the job with FP_JOB_CLOSE.

**Reasoning and example:** The function module generated for the same form can have a different name in the target system. If output fails after import, check the active interface and template there, then verify the name returned for this form.

**Avoid this mistake:** Hard-coding the generated name ties the driver to one system. Check the result of each call so that a later error does not obscure the first failure.

**Read and verify this answer:**

- [SAP example of a classic ABAP form call](https://help.sap.com/docs/ABAP_PLATFORM_NEW/e0e3d14ea0214efc82251725ba84c4a1/4aa193feacd5007fe10000000a42189c.html) - Follow the order of the four calls and distinguish job settings from document parameters.
- [Resolving a generated form function module](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/e0e3d14ea0214efc82251725ba84c4a1/8642247cbc414b2b802b3f39e7996051.html) - Check why the generated function module name must be resolved in the system that runs the form.

## FORM-05 How do you get a PDF back from one Adobe form call in classic ABAP?

**Level:** Advanced

**Short answer:** For a single form without bundling, set GETPDF in the output parameters for FP_JOB_OPEN. Read the PDF component of /1BCDWB/FORMOUTPUT returned by the generated function module.

**Reasoning and example:** For an attachment, check that the form call succeeded and returned PDF content, close the job and pass the bytes to the mail logic. This PDF return mode does not create a print spool request.

**Avoid this mistake:** Bundled PDF return uses a different procedure. Check that the job is in single-form mode before debugging an empty result.

**Read and verify this answer:**

- [PDF return and spool settings](https://help.sap.com/docs/ABAP_PLATFORM_NEW/e0e3d14ea0214efc82251725ba84c4a1/42b545f7dfe44845b49577f79d9d0e95.html) - Compare the output settings for a printer and for a PDF returned to the caller.
- [Document parameters and PDF output](https://help.sap.com/docs/ABAP_PLATFORM_NEW/e0e3d14ea0214efc82251725ba84c4a1/7096aa7442ee484386ca81dacfe08394.html) - Find the PDF component of FPFORMOUTPUT and the conditions for filling it.

## FORM-06 How do you tell an ADS connection check from an actual PDF test in classic ABAP?

**Level:** Advanced

**Short answer:** Adobe Document Services (ADS) renders the PDF. FP_PDF_TEST_00 asks ADS for its version. FP_TEST_00 exercises PDF generation with a sample form. Use the second test to go beyond basic connectivity.

**Reasoning and example:** If the version is returned but the sample fails, check the selected output device and the ADS error. If the sample works, compare the failing form’s template, input and output settings with the working case.

**Avoid this mistake:** A sample PDF proves only that the tested configuration can render that sample. The business form can still fail with its own data.

**Read and verify this answer:**

- [SAP checks for the ADS connection and test PDF](https://help.sap.com/docs/SUPPORT_CONTENT/interactiveforms/3353526760.html) - Compare the expected results of FP_PDF_TEST_00 and FP_TEST_00 and check the output device requirements.
- [How Adobe Document Services renders a form](https://learning.sap.com/courses/getting-started-with-sap-forms-service-by-adobe/outlining-form-architecture-in-sap-s-4hana_bc1bfd03-8d07-463c-aa54-876d0690fb4b) - Locate the rendering step in the path from an ABAP application to the finished PDF.

## FORM-07 In SAP S/4HANA Cloud Public Edition, where do you change a shared logo and where do you add an item column?

**Level:** Advanced

**Short answer:** Use Manage Logos to update the shared image. The master form controls its placement. Add the column to the application template and bind it to a field supplied for each item.

**Reasoning and example:** An invoice and an order confirmation share a logo. Before replacing it, check where the image is used and which master templates are assigned. Preview both documents. For an invoice-only column, verify that the invoice data provider supplies the field on every row.

**Avoid this mistake:** Some legal and special forms have their own master pages. Check whether a template actually references the shared master before changing it.

**Read and verify this answer:**

- [Application templates in SAP S/4HANA Cloud](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a630d57fc5004c6383e7a81efee7a8bb/29486b73324f47868a8aa1fa4a5a35bf.html) - Compare templates that reference master pages with standalone forms that contain their own.
- [Customizing templates in Public Edition](https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition/using-key-user-in-app-extensibility-to-customize-output-management-templates_bcf64855-3eca-4224-8054-c357d639a635) - Find the shared page elements and the application-specific content in a sample output form.

## FORM-08 A field is visible in a production order app but missing from its print form in Public Edition. How do you add it?

**Level:** Advanced

**Short answer:** Check whether the form data provider exposes the field. Extend it if the application supports that option. In Adobe LiveCycle Designer, load the updated XSD and bind the field in the XDP layout.

**Reasoning and example:** For a custom production order template in SAP S/4HANA Cloud, download the template package from Maintain Form Templates. Locate the field in the schema, place the bound field at the correct level, upload the revised template and test an order with a known value.

**Avoid this mistake:** The XSD describes which fields are available. An individual order can still have an empty value, or the output rules may select a different template.

**Read and verify this answer:**

- [Custom fields in production order forms](https://help.sap.com/docs/SAP_S4HANA_CLOUD/2bba750d1e124e1ea2a039bb1cd9b6c5/01851a54e7e44f698ffa6ecea320a274.html) - Follow the production order example from the downloaded XSD and XDP to the updated field binding.
- [Application templates in SAP S/4HANA Cloud](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a630d57fc5004c6383e7a81efee7a8bb/29486b73324f47868a8aa1fa4a5a35bf.html) - Identify the service assigned to the application form and check which extensions the application supports.

## FORM-09 A German customer gets the English order form in Public Edition. How do you distinguish a selection error from a missing translation?

**Level:** Senior

**Short answer:** Check the recipient, communication language and template on the output item. Trace any wrong selection back to its rules. If the selection is correct, inspect the translations in the application and master forms.

**Reasoning and example:** For a sales order using SAP S/4HANA output control, compare two test recipients with different communication languages. Check the active Form Template rules in Output Parameter Determination, including the order of specific and general rules. Compare a static label, a shared footer and an item description separately.

**Avoid this mistake:** The country alone does not determine the customer’s language. A description supplied with the order can also stay in English even when the form labels are translated.

**Interviewer follow-ups:**

- What would you investigate if only the footer were in English?
- How would you test a country with more than one communication language?

**Strong answer criteria:**

- Checks the actual recipient and output language.
- Traces the selected template and rule order.
- Separates shared text, application labels and source data.

**Verification evidence:** For each test recipient, record the output language, selected template and expected text in the generated PDF. Include one case that should keep the existing English output.

**Read and verify this answer:**

- [Recipient defaults for language and country](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a630d57fc5004c6383e7a81efee7a8bb/d1d4f3e11fdb4b72b709870c21c5b241.html) - Check when the recipient supplies default values and how later determination steps can override them.
- [Output Parameter Determination in Public Edition](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a630d57fc5004c6383e7a81efee7a8bb/fdc3cf565b1b6b15e10000000a441470.html) - Trace the decision table for the relevant application and locate general rules above more specific ones.
- [Customizing templates in Public Edition](https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition/using-key-user-in-app-extensibility-to-customize-output-management-templates_bcf64855-3eca-4224-8054-c357d639a635) - Review the language versions of the form template used for output.

## FORM-10 An order confirmation PDF looks correct in preview, but the customer has no email. How do you investigate in Public Edition?

**Level:** Senior

**Short answer:** Preview confirms that the document could be rendered. Check the sales order’s output item for the channel, recipient, dispatch time and status. For email, trace the send request in Monitor Email Transmissions.

**Reasoning and example:** In SAP S/4HANA output control, a scheduled item may still be waiting for its job. A failed send request points to the reported mail error. If the system reports a successful send, give the mail team the recipient and timestamp to trace delivery before repeating the output.

**Avoid this mistake:** An immediate resend can produce a duplicate or send the document to an incorrect address again. Confirm the recipient and first attempt before authorizing a retry.

**Interviewer follow-ups:**

- What do you check if no email request exists yet?
- How do you avoid sending the same confirmation twice?

**Strong answer criteria:**

- Separates PDF creation, output processing and mail delivery.
- Uses the output item and mail request to identify the last successful step.
- Checks the actual address and duplicate risk before retrying.

**Verification evidence:** Use a test mailbox. Match the output item, email request status and receipt time to the same order. Check that the mailbox contains only the intended confirmation.

**Read and verify this answer:**

- [Output items for sales documents](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a376cd9ea00d476b96f18dea1247e6a5/d9cc17d1aa404aee9bf2d10599c9a8d1.html) - Locate the output items of a sales document and distinguish pending processing from an error.
- [Monitor Email Transmissions](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a630d57fc5004c6383e7a81efee7a8bb/c5d60e507f584535b74ef5e11ea0c661.html) - Find the sending status and header details of one email request for a delivery investigation.
- [Output Parameter Determination in Public Edition](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a630d57fc5004c6383e7a81efee7a8bb/fdc3cf565b1b6b15e10000000a441470.html) - Check the channel and whether dispatch is immediate or scheduled for this business object.

## Official references

- [SAP Form Builder interfaces](https://help.sap.com/docs/ABAP_PLATFORM_NEW/e0e3d14ea0214efc82251725ba84c4a1/40a25b7c9a1640679d84a50ff9be5aef.html)
- [Selecting fields for the form context](https://help.sap.com/docs/ABAP_PLATFORM_NEW/e0e3d14ea0214efc82251725ba84c4a1/d8906ded014c4c029da1f9a16e36128e.html)
- [Data binding in Adobe LiveCycle Designer](https://learning.sap.com/courses/getting-started-with-sap-forms-service-by-adobe/creating-dynamic-form-elements_e2f938e5-686d-4b47-b687-943cf2015f7f)
- [Dynamic tables and page breaks](https://learning.sap.com/courses/getting-started-with-sap-forms-service-by-adobe/adding-tables-to-a-form_dd40ec2e-a5bb-498a-bc41-6dc3e1b92738)
- [SAP example of a classic ABAP form call](https://help.sap.com/docs/ABAP_PLATFORM_NEW/e0e3d14ea0214efc82251725ba84c4a1/4aa193feacd5007fe10000000a42189c.html)
- [Resolving a generated form function module](https://help.sap.com/docs/SAP_NETWEAVER_AS_ABAP_FOR_SOH_740/e0e3d14ea0214efc82251725ba84c4a1/8642247cbc414b2b802b3f39e7996051.html)
- [Document parameters and PDF output](https://help.sap.com/docs/ABAP_PLATFORM_NEW/e0e3d14ea0214efc82251725ba84c4a1/7096aa7442ee484386ca81dacfe08394.html)
- [PDF return and spool settings](https://help.sap.com/docs/ABAP_PLATFORM_NEW/e0e3d14ea0214efc82251725ba84c4a1/42b545f7dfe44845b49577f79d9d0e95.html)
- [How Adobe Document Services renders a form](https://learning.sap.com/courses/getting-started-with-sap-forms-service-by-adobe/outlining-form-architecture-in-sap-s-4hana_bc1bfd03-8d07-463c-aa54-876d0690fb4b)
- [SAP checks for the ADS connection and test PDF](https://help.sap.com/docs/SUPPORT_CONTENT/interactiveforms/3353526760.html)
- [Application templates in SAP S/4HANA Cloud](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a630d57fc5004c6383e7a81efee7a8bb/29486b73324f47868a8aa1fa4a5a35bf.html)
- [Customizing templates in Public Edition](https://learning.sap.com/courses/implementing-sap-s-4hana-cloud-public-edition/using-key-user-in-app-extensibility-to-customize-output-management-templates_bcf64855-3eca-4224-8054-c357d639a635)
- [Custom fields in production order forms](https://help.sap.com/docs/SAP_S4HANA_CLOUD/2bba750d1e124e1ea2a039bb1cd9b6c5/01851a54e7e44f698ffa6ecea320a274.html)
- [Output Parameter Determination in Public Edition](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a630d57fc5004c6383e7a81efee7a8bb/fdc3cf565b1b6b15e10000000a441470.html)
- [Recipient defaults for language and country](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a630d57fc5004c6383e7a81efee7a8bb/d1d4f3e11fdb4b72b709870c21c5b241.html)
- [Output items for sales documents](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a376cd9ea00d476b96f18dea1247e6a5/d9cc17d1aa404aee9bf2d10599c9a8d1.html)
- [Monitor Email Transmissions](https://help.sap.com/docs/SAP_S4HANA_CLOUD/a630d57fc5004c6383e7a81efee7a8bb/c5d60e507f584535b74ef5e11ea0c661.html)
