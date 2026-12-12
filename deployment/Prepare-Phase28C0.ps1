$ErrorActionPreference = "Stop"
$root = Join-Path $env:USERPROFILE "AndroidStudioProjects\srmdc_trust_website"
Set-Location $root
git fetch origin main
if ($LASTEXITCODE -ne 0) { throw "Fetch failed" }
$commit = (git rev-parse origin/main).Trim()
if ($LASTEXITCODE -ne 0) {throw "Cannot resolve production"}
$expected = "fc68f7d9baa7e68419671a0caa88325c7bad1002"
if ($commit -ne $expected) {throw "Production changed from approved baseline. Review before building."}
$stage = Join-Path $env:USERPROFILE ("srmdc_cloudflare_staging_" + (Get-Date -Format yyyyMMdd_HHmmss))
New-Item -ItemType Directory -Path $stage | Out-Null
$archive = Join-Path $stage "approved-source.zip"
git archive --format=zip "--output=$archive" $commit index.html admin village account-recovery assets
if ($LASTEXITCODE -ne 0) {throw "Archive failed"}
$public = Join-Path $stage "public"
Expand-Archive -LiteralPath $archive -DestinationPath $public
Remove-Item -LiteralPath $archive
foreach ($f in @('index.html','admin\index.html','village\index.html','account-recovery\index.html','assets\video\hanuma-dhyanam.mp4')) {
  if (!(Test-Path (Join-Path $public $f) -PathType Leaf)) {throw "Missing $f"}
}
@'
{
  "name": "srmdc-portal-staging",
  "compatibility_date": "2026-12-11",
  "assets": {
    "directory": "./public",
    "html_handling": "force-trailing-slash",
    "not_found_handling": "none"
  }
}
'@ | Set-Content -Encoding ASCII (Join-Path $stage "wrangler.jsonc")
Write-Host "PASS: Staging built from $commit" -ForegroundColor Green
Write-Host "No DNS, database or production changes have been made."
Write-Host "Staging folder: $stage"
Set-Location $stage
