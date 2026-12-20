@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Node.js not found. Install Node.js 24 or use Node.js 25.
  pause
  exit /b 1
)
if not exist "server\hivemeet.cjs" goto incomplete
if not exist "client\dist\index.html" goto incomplete
node ".\server\hivemeet.cjs"
if errorlevel 1 pause
exit /b
:incomplete
echo Extract the entire ZIP before starting HiveMeet.
pause
exit /b 1
