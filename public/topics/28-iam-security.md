# IAM and authorization checks

Trace access from a business role to a specific action and data value. Compare SAP S/4HANA Cloud Public Edition, classic ABAP and SAP BTP ABAP environment.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## IAM-01 How do you turn an SAP business role template into a production role in SAP S/4HANA Cloud Public Edition?

**Level:** Core

**Short answer:** Use the template to identify the apps for a job. Create a business role with the required catalogs and dependencies, restrict the data it can access and assign it to the intended users.

**Reasoning and example:** A buyer needs to display purchase orders and look up suppliers. Check which catalog provides the lookup. Test that the buyer can select a supplier and cannot change supplier master data.

**Avoid this mistake:** A template can cover several jobs. Copying all its catalogs may give a buyer more access than the job requires.

**Read and verify this answer:**

- [Designing production roles in SAP S/4HANA Cloud Public Edition](https://learning.sap.com/courses/managing-user-identity-and-access-in-sap-s-4hana-cloud-public-edition/defining-business-roles-for-production_f4fcca1c-68be-48a0-afdf-d4d7114be478) - Check how dependent catalogs support related tasks such as looking up master data.

## IAM-02 Two users share a launchpad space and page in SAP S/4HANA Cloud Public Edition. Why does only one see the approval tile?

**Level:** Core

**Short answer:** The page defines which tiles can appear. Each user sees the tiles their roles make available. Compare the catalogs and active IAM apps for the approval function in both users’ roles.

**Reasoning and example:** A buyer and a manager can share the purchasing space. Only the manager needs approval access. If the role assignments match, check personal page settings.

**Avoid this mistake:** The role context in Manage Launchpad Pages does not check whether each IAM app is active. Verify the result with a representative user.

**Read and verify this answer:**

- [Assigning launchpad spaces and pages](https://help.sap.com/docs/SAP_S4HANA_CLOUD/4fc8d03390c342da8a60f8ee387bca1a/e55f5cc8ccec490f83a00284659bce9f.html) - Follow the assignment from the page through the space to the business role.
- [Catalogs and tile visibility](https://help.sap.com/docs/SAP_S4HANA_CLOUD/4fc8d03390c342da8a60f8ee387bca1a/8ec44bfc8276499b9a4a5b72174e70b9.html?locale=en-US) - Compare the tile’s target with the catalogs available to each user.
- [App Authorization Variants in SAP S/4HANA Cloud Public Edition](https://help.sap.com/docs/SAP_S4HANA_CLOUD/53e36b5493804bcdb3f6f14de8b487dd/e2b39fb01689420393931a9eb3f627ec.html) - Read how role context previews handle the activation status of IAM apps.

## IAM-03 In SAP S/4HANA Cloud Public Edition, why can a user select a business partner in value help but fail to open the record?

**Level:** Core

**Short answer:** Value Help can include more entries than Read. A user may pick a partner for a transaction without permission to display the partner’s full record.

**Reasoning and example:** An order clerk finds a partner by name. To explain why the details are unavailable, check access to the display app and the Read restrictions for the partner’s authorization group.

**Avoid this mistake:** Extending Value Help alone leaves the Read restriction unchanged.

**Read and verify this answer:**

- [Read, write and value help restrictions](https://help.sap.com/docs/SAP_S4HANA_CLOUD/53e36b5493804bcdb3f6f14de8b487dd/c926d691d7144f7dba16f8e12ad81d28.html) - Compare the scope of Value Help with the values allowed for Read.

## IAM-04 A user may display data for plant A and change data for plant B. Will AUTHORITY-CHECK allow changes in A?

**Level:** Advanced

**Short answer:** No, if those are the only authorizations and both fields are checked. One authorization for the object must cover the requested activity and plant together.

**Reasoning and example:** Suppose an object has fields ACTVT and WERKS. The user has 03 with plant A and 02 with plant B. An active check for 02 with A finds no matching pair. Checking 02 with B succeeds.

**Avoid this mistake:** Two separate checks can each succeed against a different authorization and admit a combination the user was never granted.

**Read and verify this answer:**

- [AUTHORITY-CHECK in Standard ABAP](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/authority-check-object?locale=en-US&state=PRODUCTION&version=classic_2025) - Look for the rule that all checked values must fit one authorization for the object.
- [Checking an activity and an organizational value together](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/using-the-authority-check-statement_a60b8989-12c1-4764-89b2-e168feae035d) - Compare the activity and country in the example with the activity and plant in this case.

## IAM-05 What does DUMMY mean for a field in AUTHORITY-CHECK?

**Level:** Advanced

**Short answer:** The statement skips that field. If the operation is restricted by plant, pass the actual plant with FIELD. A successful activity check alone says nothing about the allowed plants.

**Reasoning and example:** In a plant-specific report, the check supplies ACTVT 03 and marks WERKS as DUMMY. A positive result cannot establish that the user may display the selected plant. Check the plant before returning its data.

**Avoid this mistake:** DUMMY gives no evidence that the role contains a wildcard for that field.

**Read and verify this answer:**

- [AUTHORITY-CHECK in Standard ABAP](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/authority-check-object?locale=en-US&state=PRODUCTION&version=classic_2025) - Follow the treatment of fields marked DUMMY and compare it with an explicit FIELD value.

## IAM-06 In classic ABAP, when would you use STAUTHTRACE after SU53?

**Level:** Advanced

**Short answer:** Check SU53 immediately after the denial for recent failed authorizations. For the full operation, collect a short authorization trace for the affected user and inspect the object, values and result.

**Reasoning and example:** An order opens, but Save fails. In a controlled test, trace just the save attempt. Compare the activity and company code in the trace with the change the user was supposed to make.

**Avoid this mistake:** An optional feature can trigger a failed check without blocking Save. Confirm which result stopped processing before changing a role.

**Read and verify this answer:**

- [Analyzing a recent authorization failure with SU53](https://help.sap.com/docs/ABAP_PLATFORM_NEW/c6e6d078ab99452db94ed7b3b7bbcccf/526716b3439b11d1896f0000e8322d00.html?version=202210.000) - Check when SU53 captured the failure in the system you are investigating.
- [Authorization traces on ABAP Platform](https://help.sap.com/docs/ABAP_PLATFORM_NEW/c6e6d078ab99452db94ed7b3b7bbcccf/cac80adc77a440e0a855364a4267079f.html) - Identify the trace that records checks for the operation under investigation.
- [Updated SU53 display](https://help.sap.com/docs/ABAP_PLATFORM_BW4HANA/0120a9e442b44ad9925841dde3bc521f/475ea9e95c4c413d8dfd7a01e66f4d1b.html) - Compare how the number and scope of displayed failures changed in the updated transaction.

## IAM-07 What does an IAM app add to a custom business service in SAP BTP ABAP environment?

**Level:** Advanced

**Short answer:** An IAM app defines authorizations for one or more business services. In the catalog-based setup, the developer assigns it to a business catalog. The administrator uses that catalog in a business role and assigns the role to users.

**Reasoning and example:** For a bonus service, payroll staff need to calculate bonuses while auditors only review them. Model the activities separately so the administrator can grant the required access to each group.

**Avoid this mistake:** Publishing a service binding alone does not grant users permission to call the service.

**Read and verify this answer:**

- [IAM app for a business service in SAP BTP ABAP environment](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/developer-defining-iam-app-for-business-service) - Check how the developer groups service activities so they can be granted separately.
- [Business catalogs for custom services](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/authorizations-business-user-creating-business-catalog) - Trace how predefined authorizations become available to the role administrator.

## IAM-08 How do App Authorization Variants give two roles different rights to one app in SAP S/4HANA Cloud Public Edition?

**Level:** Advanced

**Short answer:** One transaction can have several IAM apps with different authorization values. In a catalog that supports variants, activate the variant needed by each role and check the required restrictions.

**Reasoning and example:** For Maintain Business Users (F1303), an auditor needs Display Business Users. Assigning users to roles is a separate capability. Check which variants and prerequisites the target release provides before authorizing that task.

**Avoid this mistake:** A saved table layout or filter variant changes the view. It cannot grant an additional operation.

**Read and verify this answer:**

- [App Authorization Variants in SAP S/4HANA Cloud Public Edition](https://help.sap.com/docs/SAP_S4HANA_CLOUD/53e36b5493804bcdb3f6f14de8b487dd/e2b39fb01689420393931a9eb3f627ec.html) - Follow the link between one transaction, its IAM apps and the permissions enabled for a role.
- [Combined permissions of business users](https://help.sap.com/docs/SAP_S4HANA_CLOUD/53e36b5493804bcdb3f6f14de8b487dd/b9fd81647cdf45f5ad462a50222c2caa.html) - Review the prerequisites for display and assignment in the business user example.

## IAM-09 In SAP S/4HANA Cloud Public Edition, a user still sees sales organization B after a role was restricted to A. Why?

**Level:** Senior

**Short answer:** Permissions from assigned business roles add up. A role limited to A cannot cancel another role’s grant for B. Identify which assignment still permits the read and check who else depends on it before making a change.

**Reasoning and example:** The sales role allows Read for A. A reporting role grants Read for A and B on the same orders. If the user only needs reporting for A, assign a narrower reporting role and remove the broader assignment for that user.

**Avoid this mistake:** Changing a shared role can cut off other teams. Adding a narrower role while leaving the broader one assigned can leave access unchanged.

**Interviewer follow-ups:**

- How would you identify the roles that grant access to B?
- What would you retest if reporting and order maintenance use different access categories?

**Strong answer criteria:**

- Checks all roles for the same operation and restriction value.
- Considers other users of the shared role.
- Tests allowed and denied reads and checks write permissions separately.

**Verification evidence:** Compare the user’s role assignments and relevant restriction values before and after the change. Verify that an order in A opens and an equivalent order in B is excluded.

**Read and verify this answer:**

- [Read, write and value help restrictions](https://help.sap.com/docs/SAP_S4HANA_CLOUD/53e36b5493804bcdb3f6f14de8b487dd/c926d691d7144f7dba16f8e12ad81d28.html) - Follow the sales organization example with two roles assigned to the same person.
- [Combined permissions of business users](https://help.sap.com/docs/SAP_S4HANA_CLOUD/53e36b5493804bcdb3f6f14de8b487dd/b9fd81647cdf45f5ad462a50222c2caa.html) - Use the IAM Information System to relate the user’s roles to the apps and restrictions involved.

## IAM-10 An upgrade adds a successor IAM app to a catalog in SAP BTP ABAP environment. How do you decide when to enable it?

**Level:** Senior

**Short answer:** New and successor IAM apps added by a release start inactive. Compare permissions, restrictions and dependencies with the old app. Test the affected roles before activating the replacement for the users who need it.

**Reasoning and example:** Suppose the old app allowed display only. Check which operations the successor provides and whether the same organizational limits still apply. Test with a reader and an editor. Agree on a transition date with the process owner before the old capability is removed.

**Avoid this mistake:** Activating the successor for every role can broaden access. Waiting until the old app disappears can interrupt a business process.

**Interviewer follow-ups:**

- Which changed restriction types would block the rollout?
- What is the fallback if the previous app is no longer available?

**Strong answer criteria:**

- Checks the successor’s activation status and affected roles.
- Compares allowed operations and data scope for each role.
- Plans a transition around the retirement date and verifies a fallback.

**Verification evidence:** Show the role and permission changes, the read and edit results for representative users and the agreed response if a required action fails after rollout.

**Read and verify this answer:**

- [Activating IAM apps in SAP BTP ABAP environment](https://help.sap.com/docs/btp/sap-business-technology-platform/how-to-activate-or-deactivate-iam-apps-app-authorization-variants) - Verify the initial activation status of an IAM app added to an existing catalog in a new release.
- [Reviewing IAM app changes after an upgrade](https://help.sap.com/docs/btp/sap-business-technology-platform/how-to-view-and-manage-changed-iam-apps-after-upgrade) - Find the changed restriction types, dependencies and affected business roles in the upgrade review.

## Official references

- [Designing production roles in SAP S/4HANA Cloud Public Edition](https://learning.sap.com/courses/managing-user-identity-and-access-in-sap-s-4hana-cloud-public-edition/defining-business-roles-for-production_f4fcca1c-68be-48a0-afdf-d4d7114be478)
- [Assigning launchpad spaces and pages](https://help.sap.com/docs/SAP_S4HANA_CLOUD/4fc8d03390c342da8a60f8ee387bca1a/e55f5cc8ccec490f83a00284659bce9f.html)
- [Catalogs and tile visibility](https://help.sap.com/docs/SAP_S4HANA_CLOUD/4fc8d03390c342da8a60f8ee387bca1a/8ec44bfc8276499b9a4a5b72174e70b9.html?locale=en-US)
- [App Authorization Variants in SAP S/4HANA Cloud Public Edition](https://help.sap.com/docs/SAP_S4HANA_CLOUD/53e36b5493804bcdb3f6f14de8b487dd/e2b39fb01689420393931a9eb3f627ec.html)
- [Read, write and value help restrictions](https://help.sap.com/docs/SAP_S4HANA_CLOUD/53e36b5493804bcdb3f6f14de8b487dd/c926d691d7144f7dba16f8e12ad81d28.html)
- [AUTHORITY-CHECK in Standard ABAP](https://help.sap.com/docs/abap-cloud/abap-keywords-standard-abap/authority-check-object?locale=en-US&state=PRODUCTION&version=classic_2025)
- [Checking an activity and an organizational value together](https://learning.sap.com/courses/deepening-your-abap-programming-knowledge/using-the-authority-check-statement_a60b8989-12c1-4764-89b2-e168feae035d)
- [Analyzing a recent authorization failure with SU53](https://help.sap.com/docs/ABAP_PLATFORM_NEW/c6e6d078ab99452db94ed7b3b7bbcccf/526716b3439b11d1896f0000e8322d00.html?version=202210.000)
- [Authorization traces on ABAP Platform](https://help.sap.com/docs/ABAP_PLATFORM_NEW/c6e6d078ab99452db94ed7b3b7bbcccf/cac80adc77a440e0a855364a4267079f.html)
- [IAM app for a business service in SAP BTP ABAP environment](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/developer-defining-iam-app-for-business-service)
- [Business catalogs for custom services](https://help.sap.com/docs/sap-btp-abap-environment/abap-environment/authorizations-business-user-creating-business-catalog)
- [Combined permissions of business users](https://help.sap.com/docs/SAP_S4HANA_CLOUD/53e36b5493804bcdb3f6f14de8b487dd/b9fd81647cdf45f5ad462a50222c2caa.html)
- [Activating IAM apps in SAP BTP ABAP environment](https://help.sap.com/docs/btp/sap-business-technology-platform/how-to-activate-or-deactivate-iam-apps-app-authorization-variants)
- [Reviewing IAM app changes after an upgrade](https://help.sap.com/docs/btp/sap-business-technology-platform/how-to-view-and-manage-changed-iam-apps-after-upgrade)
- [Updated SU53 display](https://help.sap.com/docs/ABAP_PLATFORM_BW4HANA/0120a9e442b44ad9925841dde3bc521f/475ea9e95c4c413d8dfd7a01e66f4d1b.html)
