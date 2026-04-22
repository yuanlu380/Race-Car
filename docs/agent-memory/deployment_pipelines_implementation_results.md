# Deployment Pipelines Implementation Results

## Summary

The deployment pipelines for Yuan's Race Car Website have been successfully implemented following the `deployment_pipelines_plan.md`.

## What Was Built

### Files Created

- `.github/workflows/deploy.yml` — GitHub Actions workflow for provisioning infrastructure and deploying the React app

### Files Already Existing (from infrastructure implementation)

- `azure.yaml` — Azure Developer CLI project definition (created during infrastructure step)
- `infra/bicep/main.bicepparam` — Bicep parameters file with `azd` environment variable support

## GitHub Actions Workflow (`.github/workflows/deploy.yml`)

### Trigger

- **Manual only** via `workflow_dispatch`
- Two inputs: `environmentName` (default: `racecar-dev`) and `location` (default: `eastus2`)
- No push, PR, or schedule triggers

### Authentication

- **OIDC federated credentials** (no client secrets)
- Permissions: `id-token: write`, `contents: read`
- Required repository secrets: `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`

### Job 1: `provision` — Provision Infrastructure

| Step | What it does |
|------|-------------|
| Checkout | `actions/checkout@v4` |
| Azure Login | `azure/login@v2` with OIDC |
| Create Resource Group | `az group create --name rg-{env} --location {location}` |
| Deploy Bicep | `az deployment group create` with `main.bicep` |
| Capture Outputs | Parses `webAppUrl` and `storageAccountName` into job outputs |

### Job 2: `deploy` — Build & Deploy Application

| Step | What it does |
|------|-------------|
| Checkout | `actions/checkout@v4` |
| Setup Node.js | `actions/setup-node@v4` (Node 20, npm cache) |
| Install dependencies | `npm ci` in `src/website/` |
| Build React app | `npm run build` in `src/website/` |
| Azure Login | `azure/login@v2` with OIDC |
| Deploy to Web App | Zips `dist/` and runs `az webapp deploy --type zip` |

### Job Dependency

`deploy` runs only after `provision` succeeds (`needs: provision`).

### Step Summaries

Both jobs write markdown summaries to `$GITHUB_STEP_SUMMARY` so deployment outputs and status are visible in the GitHub Actions UI.

## Azure Developer CLI (`azd`) Support

Already configured via:
- `azure.yaml` — maps `src/website` → App Service, `infra/bicep` → infrastructure
- `main.bicepparam` — reads `AZURE_ENV_NAME` and `AZURE_LOCATION` from environment

**Usage:**
```bash
azd auth login
azd up
```

## How to Set Up OIDC Authentication for GitHub Actions

1. Create an Azure AD App Registration (or use an existing service principal)
2. Add a **Federated Credential**:
   - Issuer: `https://token.actions.githubusercontent.com`
   - Subject: `repo:yuanlu380/Race-Car:ref:refs/heads/master`
   - Audience: `api://AzureADTokenExchange`
3. Assign the service principal **Contributor** role on the target subscription or resource group
4. Add these GitHub repository secrets:
   - `AZURE_CLIENT_ID`
   - `AZURE_TENANT_ID`
   - `AZURE_SUBSCRIPTION_ID`

## Security Features

- **No client secrets** — OIDC federated credentials only
- **Manual trigger only** — no accidental deployments on push/PR
- **`npm ci`** — deterministic lockfile-based installs
- **No secrets in logs** — Azure login action masks credentials automatically

## Deployment Methods Summary

| Method | Command | What it does |
|--------|---------|-------------|
| GitHub Actions | Trigger manually in Actions tab | Provisions infra + builds + deploys |
| `azd up` | `azd up` from terminal | Provisions infra + builds + deploys |
| `azd provision` | `azd provision` | Infra only |
| `azd deploy` | `azd deploy` | Build + deploy only |
