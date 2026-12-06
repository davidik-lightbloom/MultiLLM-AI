# Copies the production-required variables from .env.local into the Vercel
# project's *production* environment, plus the production-only ones.
#
#   .\scripts\push-prod-env.ps1 -ContactEmail you@yourdomain.com
#
# Deliberately NOT pushed:
#   - OPENAI/GEMINI/MISTRAL/GROQ_API_KEY: MultiLLM is BYOK-only, there is no
#     platform key pool, so production must not hold provider keys.
#   - VERCEL_OIDC_TOKEN, SUPABASE_PROJECT_ID: local tooling only.
# ENCRYPTION_KEY must be the same value that encrypted the keys already stored
# in Supabase, which is why it is copied from .env.local instead of regenerated.
param(
  [Parameter(Mandatory = $true)][string]$ContactEmail,
  [string]$AppOrigin = "https://multillm.link"
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$local = @{}
Get-Content (Join-Path $root ".env.local") | ForEach-Object {
  if ($_ -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
    $local[$Matches[1]] = $Matches[2].Trim().Trim('"').Trim("'")
  }
}

$fromLocal = @(
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "ENCRYPTION_KEY",
  "INTERNAL_API_SECRET"
)

$vars = [ordered]@{}
foreach ($name in $fromLocal) {
  if (-not $local.ContainsKey($name) -or -not $local[$name]) {
    throw "$name is missing from .env.local"
  }
  $vars[$name] = $local[$name]
}
$vars["NEXT_PUBLIC_CONTACT_EMAIL"] = $ContactEmail
$vars["APP_ENV"] = "production"
$vars["APP_ORIGIN"] = $AppOrigin

# NEXT_PUBLIC_* values are inlined into the browser bundle, so they can't be secrets.
foreach ($name in $vars.Keys) {
  $isPublic = $name.StartsWith("NEXT_PUBLIC_") -or $name -in @("APP_ENV", "APP_ORIGIN")
  $sens = if ($isPublic) { "--no-sensitive" } else { "--sensitive" }
  Write-Host "Setting $name ..."
  vercel env add $name --environment production --value $vars[$name] --force --yes $sens
  if ($LASTEXITCODE -ne 0) { throw "vercel env add $name failed" }
}

Write-Host ""
Write-Host "Done. Now run:  vercel --prod"
