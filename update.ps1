# Cluster Studio updater: Cluster Studio runs this (as admin) when you click "Install update".
# It fetches or unpacks the release zip and runs its installer, which keeps and backs up your setup.
param([string]$Zip, [string]$Url)
$ErrorActionPreference = 'Stop'
$Host.UI.RawUI.WindowTitle = 'Updating Cluster Studio'
try {
  # a fresh folder every time: antivirus may still be scanning the last one
  $work = Join-Path $env:TEMP ('ClusterStudio-update-' + (Get-Date -Format 'yyyyMMddHHmmss'))
  New-Item -ItemType Directory $work | Out-Null
  Get-ChildItem $env:TEMP -Directory -Filter 'ClusterStudio-update*' -ErrorAction SilentlyContinue | Where-Object { $_.FullName -ne $work } | Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
  if ($Url) {
    Write-Host 'Downloading the update...'
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $Zip = Join-Path $work 'update.zip'
    Invoke-WebRequest $Url -OutFile $Zip -UseBasicParsing
  }
  if (-not $Zip -or -not (Test-Path $Zip)) { throw 'No update file was given.' }
  Write-Host 'Unpacking...'
  # antivirus scans the unpacked app and briefly holds it: retry, then give it a moment before installing
  for ($i = 1; $i -le 4; $i++) {
    try { Expand-Archive $Zip -DestinationPath "$work\x" -Force; break }
    catch { if ($i -eq 4) { throw }; Write-Host '  Waiting for antivirus to finish scanning...'; Start-Sleep -Seconds 4 }
  }
  Get-ChildItem "$work\x" -Recurse -File -ErrorAction SilentlyContinue | Unblock-File -ErrorAction SilentlyContinue
  Start-Sleep -Seconds 3
  $inst = Get-ChildItem "$work\x" -Recurse -Filter install.ps1 | Select-Object -First 1
  if (-not $inst) { throw "That zip doesn't contain the Cluster Studio installer." }
  & powershell -NoProfile -ExecutionPolicy Bypass -File $inst.FullName -Quiet
} catch {
  Write-Host ''
  Write-Host ('Update failed: ' + $_.Exception.Message) -ForegroundColor Red
  Write-Host 'You can also install by hand: download the zip from GitHub Releases, unzip it, run Install-ClusterStudio.bat.'
  Read-Host 'Press Enter to close'
}
