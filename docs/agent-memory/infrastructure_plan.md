# Yuan's Race Car Website — Infrastructure (Bicep) Plan

## Overview

Provision the Azure infrastructure for Yuan's Race Car Website using Bicep templates. The infrastructure consists of two core resources:

1. **Azure Web App** (App Service) — hosts the React front-end application.
2. **Azure Storage Account** — stores race records.

The Web App must have read access to the Storage Account via Azure RBAC (role-based access control). All Bicep files live in `infra/bicep`. The deployment must be compatible with both **GitHub Actions** and the **`azd up`** command.

---

## 1. File & Folder Structure

```
infra/bicep/
  main.bicep              # Orchestrator — deploys all modules, accepts top-level parameters
  main.bicepparam         # Bicep parameters file (for azd up / CLI usage)

  modules/
    appServicePlan.bicep  # App Service Plan (hosting plan for the Web App)
    webApp.bicep          # Azure Web App resource
    storageAccount.bicep  # Azure Storage Account resource
    roleAssignment.bicep  # RBAC role assignment (Web App → Storage Account)
```

---

## 2. Parameter Design

### 2.1 `main.bicep` Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `location` | `string` | `resourceGroup().location` | Azure region for all resources |
| `environmentName` | `string` | (required) | Short name used as prefix/suffix for resource names (e.g., `racecar-dev`) |
| `appServicePlanSkuName` | `string` | `'F1'` | App Service Plan SKU (Free tier for dev) |

### 2.2 Naming Convention

All resource names should be derived from `environmentName` to ensure uniqueness and consistency:

| Resource | Name Pattern | Example |
|----------|-------------|---------|
| Resource Group | (created externally or by azd) | `rg-racecar-dev` |
| App Service Plan | `plan-${environmentName}` | `plan-racecar-dev` |
| Web App | `app-${environmentName}` | `app-racecar-dev` |
| Storage Account | `st${sanitizedEnvName}` (max 24 chars, lowercase, no hyphens) | `stracecardev` |

### 2.3 `main.bicepparam` File

```
using './main.bicep'

param environmentName = readEnvironmentVariable('AZURE_ENV_NAME', 'racecar-dev')
param location = readEnvironmentVariable('AZURE_LOCATION', 'eastus2')
```

This enables `azd up` to inject values via environment variables while providing sensible defaults.

---

## 3. Module Specifications

### 3.1 `modules/appServicePlan.bicep`

**Purpose**: Create a Linux App Service Plan to host the Web App.

| Property | Value |
|----------|-------|
| `kind` | `'linux'` |
| `sku.name` | Parameter (default `F1`) |
| `reserved` | `true` (required for Linux) |

**Inputs**: `location`, `name`, `skuName`
**Outputs**: `id` (App Service Plan resource ID)

### 3.2 `modules/webApp.bicep`

**Purpose**: Create the Web App that serves the React application.

| Property | Value |
|----------|-------|
| `kind` | `'app,linux'` |
| `serverFarmId` | App Service Plan ID (from 3.1) |
| `siteConfig.linuxFxVersion` | `'NODE|20-lts'` |
| `identity.type` | `'SystemAssigned'` |
| `siteConfig.appSettings` | `STORAGE_ACCOUNT_NAME` → storage account name |

Key details:
- Enable **System-Assigned Managed Identity** so the Web App can authenticate to the Storage Account without secrets.
- Set the `STORAGE_ACCOUNT_NAME` app setting so the application code knows which account to connect to.
- Configure `siteConfig.appCommandLine` to serve the static React build (e.g., `pm2 serve /home/site/wwwroot/dist --no-daemon --spa`).

**Inputs**: `location`, `name`, `appServicePlanId`, `storageAccountName`
**Outputs**: `id`, `principalId` (managed identity principal ID), `defaultHostName`

### 3.3 `modules/storageAccount.bicep`

**Purpose**: Create a Storage Account to persist race records.

| Property | Value |
|----------|-------|
| `kind` | `'StorageV2'` |
| `sku.name` | `'Standard_LRS'` |
| `properties.allowBlobPublicAccess` | `false` |
| `properties.supportsHttpsTrafficOnly` | `true` |
| `properties.minimumTlsVersion` | `'TLS1_2'` |

Additionally, create a **Blob container** named `race-records` inside the storage account (using a child `blobServices/default/containers` resource).

**Inputs**: `location`, `name`
**Outputs**: `id`, `name`, `blobEndpoint`

### 3.4 `modules/roleAssignment.bicep`

**Purpose**: Grant the Web App's managed identity **read access** to the Storage Account.

| Property | Value |
|----------|-------|
| Role | `Storage Blob Data Reader` (built-in role ID: `2a2b9908-6ea1-4ae2-8e65-a410df84e7d1`) |
| `principalId` | Web App's system-assigned managed identity principal ID |
| `principalType` | `'ServicePrincipal'` |
| Scope | Storage Account resource ID |

**Inputs**: `storageAccountId`, `webAppPrincipalId`
**Outputs**: (none)

---

## 4. Main Orchestrator (`main.bicep`)

### 4.1 Resource Deployment Order

```
1. App Service Plan           (no dependencies)
2. Storage Account            (no dependencies)
3. Web App                    (depends on: App Service Plan, Storage Account name)
4. Role Assignment            (depends on: Web App principal ID, Storage Account ID)
```

Steps 1 and 2 can deploy in parallel. Step 3 needs the plan ID and storage name. Step 4 needs outputs from both the Web App and Storage Account modules.

### 4.2 Orchestration Pseudocode

```bicep
targetScope = 'resourceGroup'

param environmentName string
param location string = resourceGroup().location
param appServicePlanSkuName string = 'F1'

// Derived names
var appServicePlanName = 'plan-${environmentName}'
var webAppName = 'app-${environmentName}'
var storageAccountName = 'st${replace(environmentName, '-', '')}'

module appServicePlan 'modules/appServicePlan.bicep' = {
  name: 'appServicePlan'
  params: { location, name: appServicePlanName, skuName: appServicePlanSkuName }
}

module storageAccount 'modules/storageAccount.bicep' = {
  name: 'storageAccount'
  params: { location, name: storageAccountName }
}

module webApp 'modules/webApp.bicep' = {
  name: 'webApp'
  params: {
    location
    name: webAppName
    appServicePlanId: appServicePlan.outputs.id
    storageAccountName: storageAccount.outputs.name
  }
}

module roleAssignment 'modules/roleAssignment.bicep' = {
  name: 'roleAssignment'
  params: {
    storageAccountId: storageAccount.outputs.id
    webAppPrincipalId: webApp.outputs.principalId
  }
}

output webAppUrl string = 'https://${webApp.outputs.defaultHostName}'
output storageAccountName string = storageAccount.outputs.name
```

### 4.3 Outputs

| Output | Description |
|--------|-------------|
| `webAppUrl` | The public URL of the deployed Web App |
| `storageAccountName` | The name of the storage account (for deployment scripts) |

---

## 5. Azure Developer CLI (`azd`) Compatibility

### 5.1 `azure.yaml` (project root)

Create an `azure.yaml` file in the repository root so `azd` recognizes the project:

```yaml
name: racecar-website
metadata:
  template: racecar-website
services:
  web:
    project: src/website
    language: js
    host: appservice
    dist: dist
```

### 5.2 `azd` Integration Points

- `azd provision` → runs `infra/bicep/main.bicep` to create resources.
- `azd deploy` → builds the React app and deploys to the Web App.
- `azd up` → does both provision + deploy in one command.
- The `main.bicepparam` file reads `AZURE_ENV_NAME` and `AZURE_LOCATION` environment variables that `azd` sets automatically.

---

## 6. Security Considerations

| Concern | Mitigation |
|---------|-----------|
| Storage access | Use Managed Identity + RBAC instead of storage keys or connection strings |
| Public blob access | Set `allowBlobPublicAccess = false` |
| Transport security | Enforce HTTPS-only and TLS 1.2 minimum on Storage Account |
| Least privilege | Assign only `Storage Blob Data Reader` (not Contributor or Owner) |
| Secret management | No secrets stored in app settings — identity-based auth only |

---

## 7. Implementation Order

Follow this sequence to build and test incrementally:

| Step | Task | Verify |
|------|------|--------|
| 1 | Create `infra/bicep/modules/appServicePlan.bicep` | `az bicep build` compiles without errors |
| 2 | Create `infra/bicep/modules/storageAccount.bicep` with blob container | `az bicep build` compiles without errors |
| 3 | Create `infra/bicep/modules/webApp.bicep` with managed identity and app settings | `az bicep build` compiles without errors |
| 4 | Create `infra/bicep/modules/roleAssignment.bicep` | `az bicep build` compiles without errors |
| 5 | Create `infra/bicep/main.bicep` wiring all modules together | `az bicep build` compiles; review with `what-if` deployment |
| 6 | Create `infra/bicep/main.bicepparam` | Parameters resolve correctly |
| 7 | Create `azure.yaml` in the project root | `azd init` recognizes the project |
| 8 | Test full deployment with `azd up` or `az deployment group create` | Resources appear in the Azure portal with correct configuration |
| 9 | Verify RBAC: Web App identity can read blobs from the storage account | App can list/read from the `race-records` container |

---

## 8. Acceptance Criteria

- [ ] All Bicep files live in `infra/bicep/`.
- [ ] `main.bicep` deploys: App Service Plan, Web App, Storage Account, RBAC role assignment.
- [ ] Storage Account has a `race-records` blob container.
- [ ] Web App uses a System-Assigned Managed Identity.
- [ ] Web App has `Storage Blob Data Reader` role on the Storage Account.
- [ ] No storage keys or connection strings are stored in app settings.
- [ ] Storage Account enforces HTTPS-only and TLS 1.2.
- [ ] Public blob access is disabled.
- [ ] Deployment works via `azd up`.
- [ ] Deployment works via GitHub Actions (calling `az deployment group create` or `azd`).
- [ ] All Bicep files compile cleanly with `az bicep build`.
