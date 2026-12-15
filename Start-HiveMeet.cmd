@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1 || goto failed
where npm >nul 2>&1 || goto failed
for %%D in (server client) do (
  pushd %%D
  if not exist node_modules (
    echo Installing %%D dependencies...
    call npm ci || goto failed
  )
  popd
)
start "HiveMeet server" /D "%~dp0server" cmd /k npm start
pushd client
call npm run dev -- --open --strictPort
popd
pause
exit /b
:failed
echo Check that Node.js 24 and npm are installed. First setup needs internet access.
pause
exit /b 1
