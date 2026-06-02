$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $root

$port = 48973

if (-not (Test-Path ".\backend-node\package.json")) {
  Write-Host "backend-node\package.json not found. Run this from the serverguard folder." -ForegroundColor Red
  exit 1
}

Write-Host "Starting ServerGuard backend..." -ForegroundColor Cyan
Start-Process -WindowStyle Normal -FilePath "cmd.exe" -ArgumentList "/k", "cd /d `"$root\backend-node`" && npm install && set PORT=$port && node server.js"

Write-Host "Waiting for server on port $port..." -ForegroundColor Cyan
$ok = $false
for ($i = 0; $i -lt 60; $i++) {
  try {
    Invoke-RestMethod -Uri "http://localhost:$port/health" -TimeoutSec 2 | Out-Null
    $ok = $true
    break
  } catch {
    Start-Sleep -Milliseconds 500
  }
}
if (-not $ok) {
  Write-Host "Server did not start (or port is busy). Change `$port in startapp.ps1." -ForegroundColor Red
  exit 1
}

Write-Host "Opening ServerGuard in your browser..." -ForegroundColor Cyan
Start-Process "http://localhost:$port/login.html"

