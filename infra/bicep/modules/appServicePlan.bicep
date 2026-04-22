@description('Azure region for the App Service Plan.')
param location string

@description('Name of the App Service Plan.')
param name string

@description('SKU name for the App Service Plan.')
param skuName string = 'F1'

resource appServicePlan 'Microsoft.Web/serverfarms@2023-12-01' = {
  name: name
  location: location
  kind: 'linux'
  properties: {
    reserved: true
  }
  sku: {
    name: skuName
  }
}

@description('Resource ID of the App Service Plan.')
output id string = appServicePlan.id
