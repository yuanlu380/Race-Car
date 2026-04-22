# Infrastructure Implementation Results

## Summary

The Azure infrastructure Bicep files for Yuan's Race Car Website have been successfully implemented following the `infrastructure_plan.md`. All Bicep code is in `infra/bicep/`.

## What Was Built

### Files Created

**Modules (`infra/bicep/modules/`):**
- `appServicePlan.bicep` — Linux App Service Plan with configurable SKU (default: F1 free tier)
- `storageAccount.bicep` — StorageV2 account with Standard_LRS, HTTPS-only, TLS 1.2, public blob access disabled, plus a `race-records` blob container
- `webApp.bicep` — Linux Web App (Node 20 LTS) with System-Assigned Managed Identity, `STORAGE_ACCOUNT_NAME` app setting, HTTPS-only, and `pm2 serve` startup command for SPA routing
- `roleAssignment.bicep` — Storage Blob Data Reader RBAC role assignment (Web App identity → Storage Account)

**Orchestrator (`infra/bicep/`):**
- `main.bicep` — Deploys all 4 modules with derived resource names from `environmentName` parameter
- `main.bicepparam` — Parameters file reading `AZURE_ENV_NAME` and `AZURE_LOCATION` environment variables (for `azd up` compatibility)

**Project root:**
- `azure.yaml` — Azure Developer CLI project definition pointing to `src/website` (JS, App Service host) and `infra/bicep` for infrastructure

### Resource Architecture

```
Resource Group (rg-{environmentName})
├── App Service Plan (plan-{environmentName})
│   └── Web App (app-{environmentName})
│       ├── System-Assigned Managed Identity
│       ├── Node 20 LTS runtime
│       └── STORAGE_ACCOUNT_NAME app setting
├── Storage Account (st{environmentName})
│   └── Blob Container: race-records
└── RBAC: Web App → Storage Blob Data Reader
```

### Deployment Order

1. App Service Plan + Storage Account (parallel, no dependencies)
2. Web App (depends on plan ID + storage name)
3. Role Assignment (depends on Web App principal ID + storage ID)

## Build Verification

| Check | Result |
|-------|--------|
| `az bicep build --file main.bicep` | ✅ Compiles — zero errors |
| `az bicep build --file modules/appServicePlan.bicep` | ✅ Compiles — zero errors |
| `az bicep build --file modules/storageAccount.bicep` | ✅ Compiles — zero errors |
| `az bicep build --file modules/webApp.bicep` | ✅ Compiles — zero errors |
| `az bicep build --file modules/roleAssignment.bicep` | ✅ Compiles — zero errors |

## Security Features

- **No secrets in app settings** — uses Managed Identity for Storage access
- **RBAC least privilege** — only Storage Blob Data Reader (read-only)
- **HTTPS enforced** — `httpsOnly: true` on Web App
- **TLS 1.2 minimum** on Storage Account
- **Public blob access disabled** on Storage Account
- **Container set to None** public access level

## Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `environmentName` | string | (required) | Prefix for all resource names |
| `location` | string | resource group location | Azure region |
| `appServicePlanSkuName` | string | `F1` | App Service Plan pricing tier |

## Outputs

| Output | Description |
|--------|-------------|
| `webAppUrl` | `https://app-{environmentName}.azurewebsites.net` |
| `storageAccountName` | `st{environmentName}` (no hyphens) |

## Deployment Methods

1. **`azd up`** — reads `azure.yaml` + `main.bicepparam`, provisions infra, builds and deploys the React app
2. **Azure CLI** — `az deployment group create --template-file infra/bicep/main.bicep --parameters environmentName=racecar-dev`
3. **GitHub Actions** — calls `az deployment group create` in a workflow step (see deployment pipelines plan)
