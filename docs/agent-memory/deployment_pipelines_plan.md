# Yuan's Race Car Website — Deployment Pipelines Plan

## Overview

Create deployment pipelines that provision Azure infrastructure and deploy the React application for Yuan's Race Car Website. Two pipeline mechanisms are required:

1. **GitHub Actions workflow** — stored in `.github/workflows/`.
2. **Azure Developer CLI (`azd`)** — leveraging `azure.yaml` and `infra/bicep/main.bicep`.

Both approaches must be **manually triggered only** (no automatic triggers on push or PR).

---

## 1. File & Folder Structure

```
.github/
  workflows/
    deploy.yml            # GitHub Actions workflow — provision + deploy

azure.yaml                # Azure Developer CLI project definition (project root)
```

The Bicep files referenced by both pipelines live in `infra/bicep/` (see infrastructure plan). The React source lives in `src/website/`.

---

## 2. GitHub Actions Workflow (`.github/workflows/deploy.yml`)

### 2.1 Trigger

- **Manual only** — use `workflow_dispatch` with input parameters.
- **No** `push`, `pull_request`, or `schedule` triggers.

```yaml
on:
  workflow_dispatch:
    inputs:
      environmentName:
        description: 'Environment name (e.g., racecar-dev)'
        required: true
        default: 'racecar-dev'
      location:
        description: 'Azure region'
        required: true
        default: 'eastus2'
```

### 2.2 Secrets & Variables Required

| Secret / Variable | Type | Description |
|-------------------|------|-------------|
| `AZURE_CLIENT_ID` | Secret | Service principal or federated identity client ID |
| `AZURE_TENANT_ID` | Secret | Azure AD tenant ID |
| `AZURE_SUBSCRIPTION_ID` | Secret | Target Azure subscription |

Use **OpenID Connect (OIDC) federated credentials** for authentication (no client secret). This is the recommended approach for GitHub Actions → Azure.

### 2.3 Jobs & Steps

The workflow contains two jobs that run sequentially:

#### Job 1: `provision` — Provision Infrastructure

| Step | Action / Command | Details |
|------|-----------------|---------|
| 1 | `actions/checkout@v4` | Check out the repository |
| 2 | `azure/login@v2` | Authenticate to Azure using OIDC (`auth-type: IDENTITY`) |
| 3 | Create resource group | `az group create --name rg-${{ inputs.environmentName }} --location ${{ inputs.location }}` |
| 4 | Deploy Bicep | `az deployment group create --resource-group rg-${{ inputs.environmentName }} --template-file infra/bicep/main.bicep --parameters environmentName=${{ inputs.environmentName }} location=${{ inputs.location }}` |
| 5 | Capture outputs | Parse deployment outputs (`webAppUrl`, `storageAccountName`) and set as job outputs for the next job |

#### Job 2: `deploy` — Build & Deploy Application

| Step | Action / Command | Details |
|------|-----------------|---------|
| 1 | `actions/checkout@v4` | Check out the repository |
| 2 | `actions/setup-node@v4` | Install Node.js 20.x |
| 3 | Install dependencies | `npm ci` (in `src/website/`) |
| 4 | Build the React app | `npm run build` (in `src/website/`) — produces `src/website/dist/` |
| 5 | `azure/login@v2` | Authenticate to Azure using OIDC |
| 6 | Deploy to Web App | `az webapp deploy --resource-group rg-${{ inputs.environmentName }} --name app-${{ inputs.environmentName }} --src-path src/website/dist --type zip` |

### 2.4 Job Dependency

```yaml
jobs:
  provision:
    runs-on: ubuntu-latest
    # ... provision steps
  deploy:
    runs-on: ubuntu-latest
    needs: provision
    # ... build & deploy steps
```

### 2.5 Permissions

The workflow needs `id-token: write` permission for OIDC authentication:

```yaml
permissions:
  id-token: write
  contents: read
```

---

## 3. Azure Developer CLI (`azd`) Setup

### 3.1 `azure.yaml` (project root)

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
infra:
  provider: bicep
  path: infra/bicep
```

### 3.2 How `azd up` Works

When a user runs `azd up`:

1. **`azd init`** (first time) — prompts for environment name and Azure location; stores in `.azure/<envName>/.env`.
2. **`azd provision`** — runs `infra/bicep/main.bicep` with parameters from the `.env` file; creates the resource group, App Service Plan, Web App, Storage Account, and RBAC assignment.
3. **`azd deploy`** — runs `npm install && npm run build` in `src/website/`, then zips `dist/` and deploys it to the Web App.

### 3.3 Environment Variables

`azd` automatically sets these and passes them to the Bicep parameters file (`main.bicepparam`):

| Variable | Source |
|----------|--------|
| `AZURE_ENV_NAME` | User-provided environment name |
| `AZURE_LOCATION` | User-selected region |
| `AZURE_SUBSCRIPTION_ID` | User's active subscription |

### 3.4 Pre/Post Hooks (Optional)

If any custom steps are needed (e.g., running tests before deploy), add hook scripts:

```
infra/bicep/
  hooks/
    predeploy.sh    # Runs before azd deploy (e.g., npm test)
    predeploy.ps1   # Windows equivalent
```

---

## 4. Authentication Setup Instructions

### 4.1 For GitHub Actions (OIDC)

Include these setup instructions in the pipeline documentation or README:

1. Create an Azure AD App Registration (or use an existing service principal).
2. Add a **Federated Credential** scoped to the GitHub repository and branch:
   - Issuer: `https://token.actions.githubusercontent.com`
   - Subject: `repo:<owner>/<repo>:ref:refs/heads/main`
   - Audience: `api://AzureADTokenExchange`
3. Assign the service principal the **Contributor** role on the target subscription (or resource group).
4. Add the following secrets to the GitHub repository:
   - `AZURE_CLIENT_ID`
   - `AZURE_TENANT_ID`
   - `AZURE_SUBSCRIPTION_ID`

### 4.2 For `azd up`

- The user must be logged in via `azd auth login` (uses browser-based interactive auth).
- No additional secrets or service principals are required for local use.

---

## 5. Security Considerations

| Concern | Mitigation |
|---------|-----------|
| Credential exposure | Use OIDC federated credentials — no long-lived client secrets |
| Unauthorized deployments | `workflow_dispatch` only — no auto-triggers on push/PR |
| Least privilege | Service principal should have Contributor only on the target resource group, not the entire subscription |
| Build integrity | `npm ci` (not `npm install`) for deterministic, lockfile-based installs |
| Secrets in logs | Never echo secrets; Azure login action masks credentials automatically |

---

## 6. Implementation Order

| Step | Task | Verify |
|------|------|--------|
| 1 | Create `azure.yaml` in the project root | `azd init` recognizes the project without errors |
| 2 | Test `azd up` locally (provision + deploy) | Resources created in Azure; website is accessible |
| 3 | Create `.github/workflows/deploy.yml` with `workflow_dispatch` trigger | YAML is valid; workflow appears in the GitHub Actions tab |
| 4 | Configure OIDC federated credentials in Azure AD | App registration has a federated credential for the repo |
| 5 | Add `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` as GitHub repository secrets | Secrets visible in repo Settings → Secrets |
| 6 | Manually trigger the GitHub Actions workflow | Workflow runs successfully: infra provisioned, app deployed |
| 7 | Verify the deployed site is accessible via the Web App URL | Website loads in browser; game works |

---

## 7. Acceptance Criteria

- [ ] GitHub Actions workflow lives in `.github/workflows/deploy.yml`.
- [ ] Workflow triggers **only** via `workflow_dispatch` (manual).
- [ ] Workflow accepts `environmentName` and `location` as inputs.
- [ ] Workflow authenticates to Azure using OIDC (no client secrets).
- [ ] Workflow provisions infrastructure by deploying `infra/bicep/main.bicep`.
- [ ] Workflow builds the React app (`npm ci` + `npm run build`).
- [ ] Workflow deploys the built app to the Azure Web App.
- [ ] `azure.yaml` exists in the project root and is configured correctly.
- [ ] `azd up` provisions infrastructure and deploys the app in a single command.
- [ ] No secrets or credentials are hard-coded in any pipeline file.
