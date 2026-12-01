# Cluster Studio updater: Cluster Studio runs this (as admin) when you click "Install update".
# It fetches or unpacks the release zip and runs its installer, which keeps and backs up your setup.
param([string]$Zip, [string]$Url)
$ErrorActionPreference = 'Stop'
$Host.UI.RawUI.WindowTitle = 'Updating Cluster Studio'
try {
  $work = Join-Path $env:TEMP 'ClusterStudio-update'
  if (Test-Path $work) { Remove-Item $work -Recurse -Force }
  New-Item -ItemType Directory $work | Out-Null
  if ($Url) {
    Write-Host 'Downloading the update...'
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $Zip = Join-Path $work 'update.zip'
    Invoke-WebRequest $Url -OutFile $Zip -UseBasicParsing
  }
  if (-not $Zip -or -not (Test-Path $Zip)) { throw 'No update file was given.' }
  Write-Host 'Unpacking...'
  Expand-Archive $Zip -DestinationPath "$work\x" -Force
  Get-ChildItem "$work\x" -Recurse -File | Unblock-File
  $inst = Get-ChildItem "$work\x" -Recurse -Filter install.ps1 | Select-Object -First 1
  if (-not $inst) { throw "That zip doesn't contain the Cluster Studio installer." }
  & powershell -NoProfile -ExecutionPolicy Bypass -File $inst.FullName -Quiet
} catch {
  Write-Host ''
  Write-Host ('Update failed: ' + $_.Exception.Message) -ForegroundColor Red
  Write-Host 'You can also install by hand: download the zip from GitHub Releases, unzip it, run Install-ClusterStudio.bat.'
  Read-Host 'Press Enter to close'
}
