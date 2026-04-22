using './main.bicep'

param environmentName = readEnvironmentVariable('AZURE_ENV_NAME', 'racecar-dev')
param location = readEnvironmentVariable('AZURE_LOCATION', 'eastus2')
