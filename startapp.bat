@echo off
setlocal

REM ServerGuard launcher (Windows)
REM Starts backend (serves frontend) then opens browser.

cd /d "%~dp0"

REM Pick a less-common port to avoid conflicts
set PORT=48973
set "BACKEND_DIR=%~dp0backend-node"

if not exist "backend-node\package.json" (
  echo backend-node\package.json not found. Make sure you are in the serverguard folder.
  pause
  exit /b 1
)

REM If PORT is busy, auto-pick another port (PORT..PORT+50)
for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "$base=%PORT%; $chosen=$null; for($p=$base; $p -lt ($base+51); $p++){ $inUse = @(Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue).Count -gt 0; if(-not $inUse){ $chosen=$p; break } }; if(-not $chosen){ $chosen=$base }; Write-Output $chosen"`) do set PORT=%%P

echo Starting ServerGuard backend...
start "ServerGuard Backend" cmd /k "title ServerGuard Backend & cd /d ""%BACKEND_DIR%"" & set PORT=%PORT% & node server.js"

echo Opening ServerGuard in your browser...
start "" "http://localhost:%PORT%/login.html"

echo Done.
endlocal

