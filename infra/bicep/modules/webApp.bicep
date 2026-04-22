@description('Azure region for the Web App.')
param location string

@description('Name of the Web App.')
param name string

@description('Resource ID of the App Service Plan.')
param appServicePlanId string

@description('Name of the Storage Account for app settings.')
param storageAccountName string

resource webApp 'Microsoft.Web/sites@2023-12-01' = {
  name: name
  location: location
  kind: 'app,linux'
  identity: {
    type: 'SystemAssigned'
  }
  properties: {
    serverFarmId: appServicePlanId
    siteConfig: {
      linuxFxVersion: 'NODE|20-lts'
      appCommandLine: 'pm2 serve /home/site/wwwroot/dist --no-daemon --spa'
      appSettings: [
        {
          name: 'STORAGE_ACCOUNT_NAME'
          value: storageAccountName
        }
      ]
    }
    httpsOnly: true
  }
}

@description('Resource ID of the Web App.')
output id string = webApp.id

@description('Principal ID of the Web App managed identity.')
output principalId string = webApp.identity.principalId

@description('Default hostname of the Web App.')
output defaultHostName string = webApp.properties.defaultHostName
