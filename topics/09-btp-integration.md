# SAP BTP and cloud integration for ABAP developers

Compare development models, hosting options and service access. Review how a remote system handles a retry and how operators can recover from a partial failure.

[Return to the study guide](../README.md) | [Study plan](../study/Study_Plan.md)

## BTP-01 What is BTP and how is ABAP Cloud different?

**Level:** Core

**Short answer:** SAP BTP is a platform for applications, integration and data services. ABAP Cloud is the ABAP development model built around restricted language features and released APIs. It works in SAP BTP ABAP environment and supported SAP S/4HANA systems.

**Reasoning and example:** A supplier portal can run alongside ERP in SAP BTP ABAP environment and call a released order API. A validation close to the order can use ABAP Cloud directly in an eligible S/4HANA system.

Choose the deployment location based on data ownership, transaction boundaries and available extension points. Then check which APIs are released there.

**Avoid this mistake:** SAP BTP ABAP environment has its own ABAP deployment process. The cf push command targets Cloud Foundry apps.

**Read and verify this answer:**

- [SAP ABAP Cloud FAQ](https://pages.community.sap.com/topics/abap/abap-cloud-faq) - Distinguish the ABAP Cloud development model from the runtime that hosts an application.

<details>
<summary>Visual: Extension placement decision</summary>

![Extension placement decision](../visuals/extensibility-decision.svg)

Start from the business need and transaction boundary before choosing an extension location.

**Explain it:** When would local transactional consistency favor an on-stack extension?

**Limit:** Placement does not establish Clean Core level or availability in a specific edition.

</details>

<details>
<summary>Visual: BTP account and runtime map</summary>

![BTP account and runtime map](../visuals/btp-account-runtime.svg)

Read the nesting as an organizational example, then distinguish the application, service instance and credentials.

**Explain it:** How is a service instance different from a binding or service key?

**Limit:** Schematic Cloud Foundry route; other BTP environments have different runtime structures.

</details>

## BTP-02 How do global accounts, subaccounts, entitlements and spaces relate?

**Level:** Core

**Short answer:** A global account manages entitlements and quotas. A subaccount receives access to specific service plans and separates administration by region or environment. In Cloud Foundry, an organization contains spaces for deploying applications and services.

**Reasoning and example:** A database plan is missing in test. Check the entitlement, the quota assigned to the test subaccount, and availability in its region. Then check the target Cloud Foundry org, space and developer role.

Entitlements describe what you may consume. Provisioning creates the actual service resource. Some services use subscriptions or other setup flows.

**Avoid this mistake:** An entitlement alone neither provisions a service instance nor grants a developer access to the space.

**Read and verify this answer:**

- [SAP BTP entitlements and quotas](https://help.sap.com/docs/btp/sap-business-technology-platform/configure-entitlements-and-quotas-for-subaccounts) - Check how a subaccount receives a plan and quota.
- [SAP BTP account model](https://help.sap.com/docs/btp/sap-business-technology-platform/account-model) - Find the account hierarchy and the environments available in the selected region.

<details>
<summary>Visual: BTP account and runtime map</summary>

![BTP account and runtime map](../visuals/btp-account-runtime.svg)

Read the nesting as an organizational example, then distinguish the application, service instance and credentials.

**Explain it:** How is a service instance different from a binding or service key?

**Limit:** Schematic Cloud Foundry route; other BTP environments have different runtime structures.

</details>

## BTP-03 What is the difference between IaaS, PaaS and SaaS?

**Level:** Core

**Short answer:** IaaS supplies infrastructure and leaves the operating system and application stack to you. PaaS runs the platform for your code. SaaS provides a finished application that you configure and use.

**Reasoning and example:** For approvals, you could run your own server on a virtual machine, deploy custom approval logic to a managed runtime, or configure a workflow in a hosted business application.

In each model, identify who patches each layer, controls access, retains data and restores service after failure.

**Avoid this mistake:** A managed database such as SAP HANA Cloud still needs an application to implement the approval process.

**Read and verify this answer:**

- [SAP Learning on shared cloud responsibilities](https://learning.sap.com/courses/architecting-security-for-sap-business-technology-platform/explaining-the-security-responsibilities-across-various-delivery-models) - For the chosen BTP service, identify who operates the runtime, application and data.

## BTP-04 How do a service instance, a binding and a service key differ?

**Level:** Core

**Short answer:** A service instance is a provisioned resource. A binding supplies a connected app with access details. A service key provides credentials for a supported client that needs separate configuration.

**Reasoning and example:** Bind a Cloud Foundry application to its database instance. Use the supplied connection settings in the app. A separate administration tool may need a narrowly scoped service key if the service supports one.

Store credentials in an approved secret store. Plan rotation and revocation. Check whether a restart or restage is required for the running app to pick up a change.

**Avoid this mistake:** A binding need not create a separate service key. Keep local credential files such as default-env.json out of Git.

**Read and verify this answer:**

- [SAP BTP service keys](https://help.sap.com/docs/r/09cc82baadc542a688176dce601398de/Cloud/en-US/6fcac08409db4b0f9ad55a6acd4d31c5.html) - Check whether the service plan supports keys or requires another access mechanism.
- [Cloud Foundry service bindings](https://docs.cloudfoundry.org/devguide/services/application-binding.html) - See how the application receives connection information from a bound service instance.

<details>
<summary>Visual: BTP account and runtime map</summary>

![BTP account and runtime map](../visuals/btp-account-runtime.svg)

Read the nesting as an organizational example, then distinguish the application, service instance and credentials.

**Explain it:** How is a service instance different from a binding or service key?

**Limit:** Schematic Cloud Foundry route; other BTP environments have different runtime structures.

</details>

## BTP-05 What do containers, buildpacks, droplets and routes do in Cloud Foundry?

**Level:** Advanced

**Short answer:** In a buildpack deployment, Cloud Foundry stages the code and runtime into a runnable droplet. Containers run instances of it. Routes direct incoming requests to the mapped application.

**Reasoning and example:** A Java buildpack prepares the runtime. Two app instances run the resulting droplet. Both can serve the same public route, so the caller uses one URL.

For a rollout, check instance health and compatibility with shared data before switching traffic. Keep running requests and rollback in mind.

**Avoid this mistake:** Reverting a route does not undo a database migration. Keep schema changes compatible with both app versions during rollout.

**Read and verify this answer:**

- [Cloud Foundry: Working with buildpacks](https://docs.cloudfoundry.org/buildpacks/understand-buildpacks.html) - Check how the buildpack detects the runtime and prepares the application.
- [Cloud Foundry: Starting, restarting and restaging apps](https://docs.cloudfoundry.org/devguide/deploy-apps/start-restart-restage.html) - Compare a restart using the existing droplet with restaging the application.
- [Cloud Foundry: Configuring routes and domains](https://docs.cloudfoundry.org/devguide/deploy-apps/routes-domains.html) - Check how routes map to applications and how to switch traffic.

<details>
<summary>Visual: BTP account and runtime map</summary>

![BTP account and runtime map](../visuals/btp-account-runtime.svg)

Read the nesting as an organizational example, then distinguish the application, service instance and credentials.

**Explain it:** How is a service instance different from a binding or service key?

**Limit:** Schematic Cloud Foundry route; other BTP environments have different runtime structures.

</details>

## BTP-06 What do destinations and Cloud Connector solve?

**Level:** Core

**Short answer:** A destination defines where and how an app connects, including authentication settings. SAP Cloud Connector provides a controlled path to explicitly exposed on-premise resources. The target still checks permissions.

**Reasoning and example:** A BTP app reads orders from an on-premise service. Match the destination’s virtual host and port to the Cloud Connector mapping. Check the exposed path and the identity seen by the backend.

For a failed call, separate network reachability, certificate trust, authentication and authorization. Confirm that the chosen API is released for the intended use.

**Avoid this mistake:** A successful connection test says little about permission to read a specific order or use an internal SAP API.

**Read and verify this answer:**

- [SAP BTP Connectivity](https://help.sap.com/docs/connectivity/sap-btp-connectivity-cf/connectivity) - Check the destination's authentication method and the resources exposed through Cloud Connector.

<details>
<summary>Visual: Local and remote transaction boundaries</summary>

![Local and remote transaction boundaries](../visuals/remote-transaction-boundary.svg)

The remote commit belongs to another system, so local failure needs an explicit recovery strategy.

**Explain it:** What should happen if the remote side succeeds but the response is lost?

**Limit:** This explains distributed consistency, not a particular messaging product guarantee.

</details>

## BTP-07 How do remote transactions differ from local RAP transactions?

**Level:** Advanced

**Short answer:** A remote service normally commits independently. Rolling back a local RAP transaction can leave the remote change in place. Treat timeouts as unknown outcomes and design a way to reconcile, retry or compensate.

**Reasoning and example:** A payment service accepts a transfer, but the reply is lost. Look up the transfer using its original business reference. If the API supports idempotency, reuse the same request key for a retry.

For work that can wait, record the intent with the local change and dispatch it after a successful commit using a supported mechanism. Define how to reconcile remote success with a local failure.

**Avoid this mistake:** An HTTP call inside a RAP action does not give the two systems a shared rollback.

**Read and verify this answer:**

- [SAP BTP retry pattern](https://help.sap.com/docs/btp/developing-resilient-apps-on-sap-btp/retry) - Check which failures permit a retry. The remote API defines its own commit and duplicate handling.
- [SAP LUWs in ABAP](https://help.sap.com/docs/abap-cloud/abap-concepts/luws-in-abap) - Identify transaction boundaries and implicit commit restrictions before integrating a remote call.

<details>
<summary>Visual: OData batch envelope and atomic groups</summary>

![OData batch envelope and atomic groups](../visuals/odata-batch-envelope.svg)

The outer envelope reduces HTTP packaging overhead; it does not establish one universal database transaction.

**Explain it:** If a later independent group fails, must an earlier successful group be rolled back?

**Limit:** Conceptual grouping, not an exact multipart or JSON batch payload.

</details>

<details>
<summary>Visual: Local and remote transaction boundaries</summary>

![Local and remote transaction boundaries](../visuals/remote-transaction-boundary.svg)

The remote commit belongs to another system, so local failure needs an explicit recovery strategy.

**Explain it:** What should happen if the remote side succeeds but the response is lost?

**Limit:** This explains distributed consistency, not a particular messaging product guarantee.

</details>

## BTP-08 What makes event-driven integration reliable?

**Level:** Advanced

**Short answer:** Publish events consistently with committed data. Expect retries and duplicates. Use a stable identifier so repeated delivery has one business effect, and give operators a way to investigate messages that keep failing.

**Reasoning and example:** Two deliveries of OrderSubmitted should start one approval workflow. Use a unique key for the submission. Record that key and the local outcome atomically, or use an idempotent downstream operation.

Acknowledge after durable processing. Set retry limits, isolate persistent failures and track the age of the oldest queued message. Confirm the ordering, retention and delivery guarantees of the actual broker.

**Avoid this mistake:** A delivery guarantee from the broker covers one part of the process. Verify the final business effect after a crash and redelivery.

**Read and verify this answer:**

- [SAP Event Mesh delivery](https://help.sap.com/docs/integration-suite/isuite-event-mesh/publish-and-consume-events) - Check the selected messaging protocol and delivery settings.
- [SAP Integration Suite queues and subscriptions](https://help.sap.com/docs/integration-suite/sap-integration-suite/queues-and-queue-subscriptions) - Follow how a subscription routes events to a queue and check the consumer's delivery settings.

<details>
<summary>Visual: Local and remote transaction boundaries</summary>

![Local and remote transaction boundaries](../visuals/remote-transaction-boundary.svg)

The remote commit belongs to another system, so local failure needs an explicit recovery strategy.

**Explain it:** What should happen if the remote side succeeds but the response is lost?

**Limit:** This explains distributed consistency, not a particular messaging product guarantee.

</details>

<details>
<summary>Visual: Duplicate events and stale approvals</summary>

![Duplicate events and stale approvals](../visuals/event-idempotency.svg)

The event identity and current business state decide whether to apply, ignore or reject the request.

**Explain it:** Two consumers process the same event simultaneously: what prevents a double effect?

**Limit:** Exact transactional deduplication mechanisms depend on the chosen infrastructure.

</details>

## BTP-09 Which tools matter to an ABAP developer on BTP?

**Level:** Core

**Short answer:** Use ABAP Development Tools (ADT) in Eclipse for ABAP code and tests, SAP Fiori tools for the UI, and SAP BTP cockpit for accounts, service access and connectivity. Choose diagnostics for the actual runtime.

**Reasoning and example:** For a new RAP service, connect ADT to the target system, verify API release status, run ABAP Unit and ATC, then inspect the service binding and test the UI.

For connectivity issues, identify the actual destination, communication arrangement and technical identity where applicable. Use the logs of the system that received the call.

**Avoid this mistake:** A successful local preview can use different credentials and routing from the deployed app.

**Read and verify this answer:**

- [SAP ABAP Cloud FAQ](https://pages.community.sap.com/topics/abap/abap-cloud-faq) - Check the ABAP development environment and released language scope of the chosen product.
- [SAP Fiori tools and ABAP Development Tools](https://help.sap.com/docs/SAP_FIORI_tools/17d50220bcd848aa854c9c182d65b699/20da2fd6cec64fc38d6d50641a4cf8d5.html) - Check how to continue UI development from ADT using SAP Fiori tools.

<details>
<summary>Visual: BTP account and runtime map</summary>

![BTP account and runtime map](../visuals/btp-account-runtime.svg)

Read the nesting as an organizational example, then distinguish the application, service instance and credentials.

**Explain it:** How is a service instance different from a binding or service key?

**Limit:** Schematic Cloud Foundry route; other BTP environments have different runtime structures.

</details>

## BTP-10 How would you secure and operate a side-by-side extension?

**Level:** Advanced

**Short answer:** Give users and technical identities the minimum permissions required. Protect service credentials, trace calls across systems without logging secrets, and assign owners for failures, upgrades and recovery.

**Reasoning and example:** For a supplier portal, verify which identity reads each order. Confirm that a supplier can only see its own data. Rotate service credentials and check that old access has been revoked.

Use a correlation ID to follow failures. Alert on error rates, latency and stalled processing. Test API compatibility, restore procedures and rollback before a release.

**Avoid this mistake:** Separate login to the portal from authorization to read an individual business document in the backend.

**Read and verify this answer:**

- [SAP Monitoring service for SAP BTP](https://help.sap.com/docs/monitoring-service/sap-monitoring-service-for-sap-btp/2dacf6f12dd047efad9bc8929ff1759d.html) - Check which application metrics and alerts the chosen runtime supports.

<details>
<summary>Visual: BTP account and runtime map</summary>

![BTP account and runtime map](../visuals/btp-account-runtime.svg)

Read the nesting as an organizational example, then distinguish the application, service instance and credentials.

**Explain it:** How is a service instance different from a binding or service key?

**Limit:** Schematic Cloud Foundry route; other BTP environments have different runtime structures.

</details>

## Official references

- [SAP ABAP Cloud FAQ](https://pages.community.sap.com/topics/abap/abap-cloud-faq)
- [Cloud Foundry service bindings](https://docs.cloudfoundry.org/devguide/services/application-binding.html)
- [Cloud Foundry environment variables](https://docs.cloudfoundry.org/devguide/deploy-apps/environment-variable.html)
- [SAP BTP entitlements and quotas](https://help.sap.com/docs/btp/sap-business-technology-platform/configure-entitlements-and-quotas-for-subaccounts)
- [SAP BTP service keys](https://help.sap.com/docs/r/09cc82baadc542a688176dce601398de/Cloud/en-US/6fcac08409db4b0f9ad55a6acd4d31c5.html)
- [SAP Event Mesh delivery](https://help.sap.com/docs/integration-suite/isuite-event-mesh/publish-and-consume-events)
- [SAP LUWs in ABAP](https://help.sap.com/docs/abap-cloud/abap-concepts/luws-in-abap)
- [Cloud Foundry: Working with buildpacks](https://docs.cloudfoundry.org/buildpacks/understand-buildpacks.html)
- [Cloud Foundry: Starting, restarting and restaging apps](https://docs.cloudfoundry.org/devguide/deploy-apps/start-restart-restage.html)
- [Cloud Foundry: Configuring routes and domains](https://docs.cloudfoundry.org/devguide/deploy-apps/routes-domains.html)
- [SAP BTP account model](https://help.sap.com/docs/btp/sap-business-technology-platform/account-model)
- [SAP Learning on shared cloud responsibilities](https://learning.sap.com/courses/architecting-security-for-sap-business-technology-platform/explaining-the-security-responsibilities-across-various-delivery-models)
- [SAP BTP Connectivity](https://help.sap.com/docs/connectivity/sap-btp-connectivity-cf/connectivity)
- [SAP BTP retry pattern](https://help.sap.com/docs/btp/developing-resilient-apps-on-sap-btp/retry)
- [SAP Integration Suite queues and subscriptions](https://help.sap.com/docs/integration-suite/sap-integration-suite/queues-and-queue-subscriptions)
- [SAP Fiori tools and ABAP Development Tools](https://help.sap.com/docs/SAP_FIORI_tools/17d50220bcd848aa854c9c182d65b699/20da2fd6cec64fc38d6d50641a4cf8d5.html)
- [SAP Monitoring service for SAP BTP](https://help.sap.com/docs/monitoring-service/sap-monitoring-service-for-sap-btp/2dacf6f12dd047efad9bc8929ff1759d.html)
