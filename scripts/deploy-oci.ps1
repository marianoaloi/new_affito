<#
.SYNOPSIS
  Creates the new_affito OCI environment (Terraform in infra/oci) and deploys the app to the VM.

.DESCRIPTION
  -Provision  Logs the OCI CLI in if needed (oci setup bootstrap), writes infra/oci/terraform.tfvars
              on the first run, then runs terraform init + apply.
  (default)   Builds the SPA (VITE_API_BASE_URL=/api, output dist-oci) and the API (functions/lib),
              uploads them over SSH and restarts the affito-api service.
  -Secrets    Also uploads functions/.env and functions/X509-cert-*.pem to /etc/affito on the VM.

.EXAMPLE
  .\scripts\deploy-oci.ps1 -Provision -Secrets
  First time: create the environment, then deploy app + secrets.

.EXAMPLE
  .\scripts\deploy-oci.ps1
  Later: rebuild and redeploy the code only.

.EXAMPLE
  .\scripts\deploy-oci.ps1 -Provision -SkipDeploy -SshAllowedCidr 203.0.113.10/32
  Create/update the infrastructure only, allowing SSH from a specific IP.
#>
#Requires -Version 5.1
[CmdletBinding()]
param(
  [switch]$Provision,
  [switch]$Secrets,
  [switch]$SkipDeploy,
  [switch]$AutoApprove,
  [string]$TargetHost,
  [ValidatePattern('^[a-z_][a-z0-9_-]*$')]
  [string]$SshUser = 'ubuntu',
  [string]$SshAllowedCidr,
  [string]$SshPublicKeyPath = (Join-Path $HOME '.ssh\id_ed25519.pub')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$Root    = Split-Path -Parent $PSScriptRoot
$TfDir   = Join-Path $Root 'infra\oci'
$TfVars  = Join-Path $TfDir 'terraform.tfvars'
$Tar     = Join-Path $env:SystemRoot 'System32\tar.exe'   # bsdtar; Git's GNU tar mis-reads C:\ paths
$SshOpts = @('-o', 'StrictHostKeyChecking=accept-new')

# Runs on the VM as the SSH user. Kept LF-only when written to disk.
$RemoteScript = @'
set -euo pipefail
U="$HOME/affito-upload"
trap 'rm -f "$U/api.env" "$U/mongo-cert.pem"' EXIT

if [[ -f "$U/api.env" ]]; then
  sudo install -m 640 -o root -g affito "$U/api.env" /etc/affito/api.env
  sudo install -m 640 -o root -g affito "$U/mongo-cert.pem" /etc/affito/mongo-cert.pem
fi

mkdir -p "$U/web" "$U/api"
tar --warning=no-unknown-keyword -xzf "$U/web.tar.gz" -C "$U/web"
tar --warning=no-unknown-keyword -xzf "$U/api.tar.gz" -C "$U/api"
(cd "$U/api" && npm ci --omit=dev --no-audit --no-fund)

sudo rsync -a --delete "$U/web/" /var/www/affito/
sudo rsync -a --delete "$U/api/" /opt/affito/api/
sudo chown -R root:root /var/www/affito /opt/affito/api
sudo chmod -R a+rX /var/www/affito /opt/affito/api
rm -rf "$U"

for f in /etc/affito/api.env /etc/affito/mongo-cert.pem; do
  sudo test -f "$f" || echo "WARNING: $f missing - rerun with -Secrets"
done

sudo systemctl restart affito-api
sleep 3
if ! sudo systemctl is-active --quiet affito-api; then
  sudo journalctl -u affito-api -n 50 --no-pager
  exit 1
fi
echo "affito-api is active"
'@

function Write-Step([string]$Message) { Write-Host "==> $Message" -ForegroundColor Cyan }

# Native commands don't throw on failure; check the exit code. Don't capture the output of
# interactive calls (bootstrap, terraform apply) so their prompts reach the console.
function Invoke-Checked {
  param([Parameter(Mandatory)][string]$FilePath, [string[]]$ArgumentList = @())
  & $FilePath @ArgumentList
  if ($LASTEXITCODE -ne 0) { throw "'$FilePath $($ArgumentList -join ' ')' failed (exit $LASTEXITCODE)" }
}

function Write-LfFile([string]$Path, [string]$Text) {
  [IO.File]::WriteAllText($Path, ($Text -replace "`r`n", "`n"), (New-Object Text.UTF8Encoding $false))
}

function Find-Tool([string]$Name, [string]$Fallback, [string]$InstallHint) {
  $cmd = Get-Command $Name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($cmd) { return $cmd.Source }
  if (Test-Path -LiteralPath $Fallback) { return $Fallback }
  throw "$Name not found. $InstallHint"
}

function Find-Terraform {
  Find-Tool 'terraform' (Join-Path $env:LOCALAPPDATA 'Microsoft\WinGet\Links\terraform.exe') `
    'Install it with: winget install --id Hashicorp.Terraform --exact'
}

function Read-OciProfile([string]$Path, [string]$ProfileName = 'DEFAULT') {
  $values = @{}
  $section = ''
  foreach ($raw in Get-Content -LiteralPath $Path) {
    $line = $raw.Trim()
    if ($line -match '^\[(.+)\]$') { $section = $Matches[1]; continue }
    if ($section -eq $ProfileName -and $line -match '^([^#;=]+?)\s*=\s*(.*)$') { $values[$Matches[1]] = $Matches[2] }
  }
  return $values
}

function ConvertTo-HclString([string]$Value) {
  '"' + $Value.Replace('\', '\\').Replace('"', '\"').Replace('${', '$${') + '"'
}

function Get-PublicCidr {
  try { $ip = ([string](Invoke-RestMethod -Uri 'https://checkip.amazonaws.com' -TimeoutSec 15)).Trim() }
  catch { $ip = '' }
  if ($ip -notmatch '^\d{1,3}(\.\d{1,3}){3}$') { throw 'Could not detect your public IP; pass -SshAllowedCidr x.x.x.x/32' }
  return "$ip/32"
}

function Get-HttpStatus([string]$Uri) {
  try { return [int](Invoke-WebRequest -Uri $Uri -UseBasicParsing -TimeoutSec 15).StatusCode }
  catch {
    $resp = $_.Exception.PSObject.Properties['Response']
    if ($resp -and $resp.Value) { return [int]$resp.Value.StatusCode }
    return 'unreachable'
  }
}

function Invoke-Provision {
  $oci = Find-Tool 'oci' (Join-Path $HOME 'lib\oracle-cli\Scripts\oci.exe') `
    'Install it with: python -m venv $HOME\lib\oracle-cli; & $HOME\lib\oracle-cli\Scripts\python -m pip install oci-cli'
  $tf = Find-Terraform

  $ociConfig = Join-Path $HOME '.oci\config'
  if (-not (Test-Path -LiteralPath $ociConfig)) {
    Write-Step 'OCI CLI not configured: starting browser login (oci setup bootstrap)'
    Write-Host '   Pick your tenancy HOME region and leave the key passphrase empty.'
    Invoke-Checked $oci @('setup', 'bootstrap', '--profile-name', 'DEFAULT')
  }

  Write-Step 'Checking OCI credentials'
  $tenancy = (Read-OciProfile $ociConfig)['tenancy']
  if (-not $tenancy) { throw "No tenancy found in the DEFAULT profile of $ociConfig" }
  $subs = (Invoke-Checked $oci @('iam', 'region-subscription', 'list', '--tenancy-id', $tenancy) | Out-String) | ConvertFrom-Json
  $homeSub = @($subs.data | Where-Object { $_.'is-home-region' })
  if ($homeSub.Count -eq 0) { throw 'Could not determine the tenancy home region' }
  $homeRegion = $homeSub[0].'region-name'
  Write-Host "   Home region: $homeRegion"

  $extraVars = @()
  if (-not (Test-Path -LiteralPath $TfVars)) {
    if (-not (Test-Path -LiteralPath $SshPublicKeyPath)) {
      throw "SSH public key not found: $SshPublicKeyPath (create one with: ssh-keygen -t ed25519)"
    }
    $pubKey = (Get-Content -Raw -LiteralPath $SshPublicKeyPath).Trim()
    $cidr = if ($SshAllowedCidr) { $SshAllowedCidr } else { Get-PublicCidr }
    Write-Step "Writing $TfVars (SSH allowed from $cidr)"
    $lines = @(
      "tenancy_ocid     = $(ConvertTo-HclString $tenancy)",
      "region           = $(ConvertTo-HclString $homeRegion)",
      "ssh_public_key   = $(ConvertTo-HclString $pubKey)",
      "ssh_allowed_cidr = $(ConvertTo-HclString $cidr)"
    )
    Write-LfFile $TfVars (($lines -join "`n") + "`n")
  } else {
    Write-Step "Using existing $TfVars"
    if ($SshAllowedCidr) { $extraVars = @('-var', "ssh_allowed_cidr=$SshAllowedCidr") }
  }

  Write-Step 'terraform init'
  Invoke-Checked $tf @("-chdir=$TfDir", 'init', '-input=false')

  Write-Step 'terraform apply'
  $applyArgs = @("-chdir=$TfDir", 'apply') + $extraVars
  if ($AutoApprove) { $applyArgs += '-auto-approve' }
  Invoke-Checked $tf $applyArgs
}

function Copy-Secrets([string]$Stage) {
  $envFile = Join-Path $Root 'functions\.env'
  if (-not (Test-Path -LiteralPath $envFile)) { throw "Not found: $envFile" }
  $certs = @(Get-ChildItem -Path (Join-Path $Root 'functions') -Filter 'X509-cert-*.pem' -File)
  if ($certs.Count -ne 1) { throw "Expected exactly one functions\X509-cert-*.pem, found $($certs.Count)" }
  Write-Step 'Including secrets (functions/.env, MongoDB X.509 cert)'
  # LF endings and no BOM: systemd EnvironmentFile would otherwise keep the CR in every value
  Write-LfFile (Join-Path $Stage 'api.env') ([IO.File]::ReadAllText($envFile))
  Write-LfFile (Join-Path $Stage 'mongo-cert.pem') ([IO.File]::ReadAllText($certs[0].FullName))
}

function Wait-Ssh([string]$Target) {
  Write-Step "Waiting for SSH and cloud-init on $Target"
  for ($i = 1; $i -le 30; $i++) {
    & ssh @SshOpts -o ConnectTimeout=10 -o BatchMode=yes $Target 'cloud-init status --wait >/dev/null 2>&1; cloud-init status'
    if ($LASTEXITCODE -ne 255) { return }   # 255 = ssh connection error
    Write-Host "   not reachable yet ($i/30), retrying in 10s..."
    Start-Sleep -Seconds 10
  }
  throw "Cannot reach $Target over SSH (check ssh_allowed_cidr and your SSH key)"
}

function Invoke-Deploy([string]$HostName) {
  if ($HostName -notmatch '^[A-Za-z0-9.-]+$') { throw "Invalid host: '$HostName'" }
  $target = "$SshUser@$HostName"

  Push-Location $Root
  try {
    Write-Step 'Building SPA (API served same-origin at /api)'
    Invoke-Checked 'npx.cmd' @('tsc')
    $env:VITE_API_BASE_URL = '/api'
    try { Invoke-Checked 'npx.cmd' @('vite', 'build', '--mode', 'prod', '--outDir', 'dist-oci', '--emptyOutDir') }
    finally { Remove-Item Env:VITE_API_BASE_URL -ErrorAction SilentlyContinue }

    Write-Step 'Building API'
    Invoke-Checked 'npm.cmd' @('--prefix', 'functions', 'run', 'build')
  } finally { Pop-Location }

  $stage = Join-Path ([IO.Path]::GetTempPath()) ('affito-deploy-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
  New-Item -ItemType Directory -Path $stage | Out-Null
  try {
    Write-Step 'Packaging'
    Invoke-Checked $Tar @('-czf', (Join-Path $stage 'web.tar.gz'), '-C', (Join-Path $Root 'dist-oci'), '.')
    Invoke-Checked $Tar @('-czf', (Join-Path $stage 'api.tar.gz'), '-C', (Join-Path $Root 'functions'),
      'lib', 'package.json', 'package-lock.json')
    Write-LfFile (Join-Path $stage 'remote.sh') $RemoteScript
    if ($Secrets) { Copy-Secrets $stage }

    Wait-Ssh $target
    Write-Step "Uploading to $target"
    Invoke-Checked 'ssh' ($SshOpts + @($target, 'rm -rf ~/affito-upload && mkdir -m 700 ~/affito-upload'))
    Push-Location $stage
    try { Invoke-Checked 'scp' (@('-q') + $SshOpts + @(Get-ChildItem -Name) + @("${target}:affito-upload/")) }
    finally { Pop-Location }

    Write-Step 'Installing and restarting affito-api'
    Invoke-Checked 'ssh' ($SshOpts + @($target, 'bash affito-upload/remote.sh'))
  } finally {
    Remove-Item -Recurse -Force -LiteralPath $stage -ErrorAction SilentlyContinue
  }

  Write-Step 'Smoke test'
  Write-Host "   SPA: $(Get-HttpStatus "http://$HostName/")"
  Write-Host "   API: $(Get-HttpStatus "http://$HostName/api/public/featured")"
  Write-Host "Deployed: http://$HostName" -ForegroundColor Green
}

# ---- main ----
if ($Provision) { Invoke-Provision }
if ($SkipDeploy) { return }

if (-not $TargetHost) {
  $tf = Find-Terraform
  $ErrorActionPreference = 'Continue'   # PS 5.1 turns redirected stderr into terminating errors
  $out = & $tf "-chdir=$TfDir" output -raw public_ip 2>$null
  $ErrorActionPreference = 'Stop'
  if ($LASTEXITCODE -eq 0 -and $out) { $TargetHost = ($out | Out-String).Trim() }
  if (-not $TargetHost) {
    Write-Host 'No OCI environment yet. First run:  .\scripts\deploy-oci.ps1 -Provision -Secrets' -ForegroundColor Yellow
    Write-Host '(or pass -TargetHost <ip> to deploy to an existing VM)' -ForegroundColor Yellow
    exit 1
  }
}
Invoke-Deploy $TargetHost
