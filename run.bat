@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download it from https://nodejs.org ^(version 20 or above^) and run this file again.
  pause
  exit /b 1
)
if not exist node_modules (
  echo Installing packages, please wait...
  call npm install
)
if not exist .env (
  copy .env.example .env >nul
  echo.
  echo Created a .env file. Open it and set MONGODB_URI ^(see README.md, "Set up MongoDB"^), then run this file again.
  pause
  exit /b 1
)
echo Starting the app...
start "" http://localhost:5173
call npm run dev
pause
