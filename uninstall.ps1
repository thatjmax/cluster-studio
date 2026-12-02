# Cluster Studio uninstaller (Windows Settings > Apps > Installed apps > Cluster Studio > Uninstall)
param([switch]$Elevated, [string]$Keep = '')
Add-Type -AssemblyName PresentationFramework
$dir = $PSScriptRoot
$simhub = Split-Path $dir -Parent

if (-not $Elevated) {
  $r = [System.Windows.MessageBox]::Show("Remove Cluster Studio and its SimHub plugin?`n`nSimHub will be closed.", 'Cluster Studio', 'YesNo', 'Question')
  if ($r -ne 'Yes') { exit }
  $k = [System.Windows.MessageBox]::Show('Keep your layouts and settings (LianLiRing.json) in case you reinstall later?', 'Cluster Studio', 'YesNo', 'Question')
  $keepArg = if ($k -eq 'Yes') { 'yes' } else { 'no' }
  # Program Files needs admin rights
  Start-Process "$env:SystemRoot\System32\WindowsPowerShell\v1.0\powershell.exe" "-NoProfile -ExecutionPolicy Bypass -File `"$PSCommandPath`" -Elevated -Keep $keepArg" -Verb RunAs
  exit
}

Get-Process ClusterStudio -ErrorAction SilentlyContinue | Stop-Process -Force
Get-Process msedge, chrome -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -eq 'Cluster Dash' } | Stop-Process -Force -ErrorAction SilentlyContinue
Get-Process SimHubWPF -ErrorAction SilentlyContinue | ForEach-Object { [void]$_.CloseMainWindow(); if (-not $_.WaitForExit(15000)) { $_ | Stop-Process -Force } }
Remove-Item "$simhub\LianLiRing.dll", "$simhub\LianLiRing.dll.old", "$simhub\LianLiRing.dll.new", "$simhub\LianLiRing.log" -Force -ErrorAction SilentlyContinue
if ($Keep -ne 'yes') { Remove-Item "$simhub\LianLiRing.json" -Force -ErrorAction SilentlyContinue }
foreach ($folder in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))) { Remove-Item (Join-Path $folder 'Cluster Studio.lnk') -Force -ErrorAction SilentlyContinue }
Remove-Item 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\ClusterStudio' -Recurse -Force -ErrorAction SilentlyContinue
Set-Location $env:TEMP
Remove-Item $dir -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item (Join-Path $env:LOCALAPPDATA 'ClusterStudio'), (Join-Path $env:LOCALAPPDATA 'ClusterStudioApp'), (Join-Path $env:LOCALAPPDATA 'LianLiClusterDash') -Recurse -Force -ErrorAction SilentlyContinue
[System.Windows.MessageBox]::Show('Cluster Studio has been removed. You can reopen L-Connect 3 to control the ring again.', 'Cluster Studio') | Out-Null
