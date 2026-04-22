# Yuan's Race Car Website

## Purpose

This website is intended to host a race car game. Ther are 3 race cars (blue, green, and red). anyone can start the game by clicking a Start buttone. One of 3 cars is selcted to win the race each time. Add sound effect during the race and cheering at the end of the game. Draw pictures a winner and loser at the end of game. 

## Application Architecture

The application should be created as a React application, and should be built using TypeScript.  The website should be styled using CSS, and should be responsive so that it looks good on both desktop and mobile devices.

The application files should live in the src/website folder.

## Deployment

The application should be deployed to Azure using Bicep files.  The bicep files should live in the infra/bicep folder. The bicep files should create an Azure Storage account to host race records, and should also create an Azure Web App to host the website.  The bicep files should also set up the necessary permissions for the Web App to read from the Storage account.

The user should be able to deploy the application using GitHub Actions or an `azd up` command.  The pipelines should be set to run only when triggered manually by the user..


