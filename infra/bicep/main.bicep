targetScope = 'resourceGroup'

@description('Short environment name used to derive resource names (e.g., racecar-dev).')
param environmentName string

@description('Azure region for all resources.')
param location string = resourceGroup().location

@description('App Service Plan SKU name.')
param appServicePlanSkuName string = 'F1'

// Derived resource names
var appServicePlanName = 'plan-${environmentName}'
var webAppName = 'app-${environmentName}'
var storageAccountName = 'st${replace(environmentName, '-', '')}'

module appServicePlan 'modules/appServicePlan.bicep' = {
  name: 'appServicePlan'
  params: {
    location: location
    name: appServicePlanName
    skuName: appServicePlanSkuName
  }
}

module storageAccount 'modules/storageAccount.bicep' = {
  name: 'storageAccount'
  params: {
    location: location
    name: storageAccountName
  }
}

module webApp 'modules/webApp.bicep' = {
  name: 'webApp'
  params: {
    location: location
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

@description('Public URL of the deployed Web App.')
output webAppUrl string = 'https://${webApp.outputs.defaultHostName}'

@description('Name of the Storage Account.')
output storageAccountName string = storageAccount.outputs.name
