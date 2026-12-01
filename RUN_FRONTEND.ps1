$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot 'frontend')
if (-not (Test-Path 'node_modules')) {
  npm ci
  if ($LASTEXITCODE -ne 0) { throw 'npm ci failed. Install Node.js 20+ and retry.' }
}
npm start
