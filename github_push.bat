@echo off
echo Starting GitHub push process...

:: Initialize git repository
git init
git branch -M main

:: Configure remote if not exists
git remote remove origin 2>nul
git remote add origin https://github.com/yathboss/LifeShift.git

:: Commit 1: Project Setup and Config
echo [1/5] Committing project setup and configuration...
git add .gitignore README.md package.json package-lock.json *.ts *.mjs *.json
git commit -m "chore: initial project setup and configuration"

:: Commit 2: Core Engine, Types, and State
echo [2/5] Committing core engine and state management...
git add src/lib src/types src/store
git commit -m "feat: core simulation engine, AI context, and state management"

:: Commit 3: Experience Data
echo [3/5] Committing scenario data...
git add src/data
git commit -m "feat: scenario content and founder experience data"

:: Commit 4: UI Components and LifeOS
echo [4/5] Committing UI components and LifeOS applications...
git add src/components
git commit -m "feat: player UI, LifeOS applications, and base components"

:: Commit 5: App Routes and Remaining Assets
echo [5/5] Committing app routes and remaining assets...
git add .
git commit -m "feat: next.js app router setup and remaining assets"

:: Push to remote
echo Pushing to GitHub...
git push -u origin main --force

echo Done!
pause

