$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot 'backend')
if (-not (Test-Path '.venv\Scripts\python.exe')) {
  py -m venv .venv
  if ($LASTEXITCODE -ne 0) { throw 'Python venv setup failed; install Python 3.11+' }
}
$python = Join-Path (Get-Location) '.venv\Scripts\python.exe'
& $python -m pip install -r requirements.txt
if ($LASTEXITCODE -ne 0) { throw 'Could not install backend dependencies.' }
if (-not (Test-Path '.env')) { Copy-Item .env.example .env }
if (-not (Select-String -Path .env -Pattern '^SECRET_KEY=' -Quiet)) {
  $secret = & $python -c 'import secrets; print(secrets.token_urlsafe(64))'
  Add-Content -Path '.env' -Value "`nSECRET_KEY=$secret"
  Write-Host 'Generated unique local Django SECRET_KEY into backend/.env (ignored by Git).'
}
& $python manage.py migrate
if ($LASTEXITCODE -ne 0) { throw 'Django migration failed; do not delete your database.' }
& $python manage.py check
if ($LASTEXITCODE -ne 0) { throw 'Django system check failed.' }
Write-Host 'Backend setup complete. Run .\RUN_BACKEND.ps1 in project root.'
