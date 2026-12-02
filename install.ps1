# Cluster Studio installer / updater. Run via Install-ClusterStudio.bat (it asks for admin rights).
# Safe to run again for every update: it replaces the previous version in place and keeps your layouts.
param([string]$SimHub = "${env:ProgramFiles(x86)}\SimHub", [switch]$Quiet)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$version = '6.21'
function Step($m) { Write-Host "`n== $m" -ForegroundColor Cyan }
function Fail($m) { Write-Host "`n$m" -ForegroundColor Red; Read-Host 'Press Enter to close'; exit 1 }

if (-not (Test-Path "$SimHub\SimHub.Plugins.dll")) {
  $alt = Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue |
         Where-Object { $_.DisplayName -like 'SimHub*' } | Select-Object -First 1 -ExpandProperty InstallLocation
  if ($alt -and (Test-Path "$alt\SimHub.Plugins.dll")) { $SimHub = $alt.TrimEnd('\') } else { Fail "SimHub not found. Run: Install-ClusterStudio.bat ""C:\path\to\SimHub""" }
}
$log = Join-Path $env:TEMP 'ClusterStudio-install.log'
try { Start-Transcript -Path $log -Force | Out-Null } catch { }
Write-Host "Cluster Studio $version -> $SimHub"
Write-Host "(A log of this install is saved to $log)"

Step 'Checking .NET SDK'
if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) {
  Write-Host 'Installing the .NET SDK (one time, a few minutes)...'
  winget install --id Microsoft.DotNet.SDK.8 -e --silent --accept-source-agreements --accept-package-agreements
  $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
  if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) { Fail 'Could not install the .NET SDK. Install it from https://dotnet.microsoft.com/download and run this again.' }
}

# files from a downloaded zip are marked as 'from the internet'; clear that so Windows doesn't block the build
Get-ChildItem $here -Recurse -File -ErrorAction SilentlyContinue | Unblock-File -ErrorAction SilentlyContinue

Step 'Building the plugin'
dotnet build "$here\LianLiRing.csproj" -c Release "-p:SimHubDir=$SimHub" --nologo -v q
if ($LASTEXITCODE -ne 0) { Fail 'Plugin build failed. Copy the red error lines above and send them over.' }

# Releases from GitHub include the app ready-built (prebuilt\app), so nothing new is compiled here:
# antivirus (Bitdefender in particular) blocks freshly compiled programs. A source checkout still builds it.
$pre = Join-Path $here 'prebuilt\app'
if (-not (Test-Path "$pre\ClusterStudio.exe")) {
  # Running from a source download (GitHub's green Code button): fetch the ready-built app from the latest release instead of compiling it
  try {
    Write-Host '  Getting the ready-built app from the latest GitHub release...'
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $rel = Invoke-RestMethod 'https://api.github.com/repos/thatjmax/cluster-studio/releases/latest' -Headers @{ 'User-Agent' = 'ClusterStudio-installer' }
    $asset = $rel.assets | Where-Object { $_.name -like 'ClusterStudio-*.zip' } | Select-Object -First 1
    $tmp = Join-Path $env:TEMP ('ClusterStudio-rel-' + [guid]::NewGuid().ToString('N').Substring(0, 8))
    New-Item -ItemType Directory $tmp | Out-Null
    Invoke-WebRequest $asset.browser_download_url -OutFile "$tmp\rel.zip" -UseBasicParsing
    Expand-Archive "$tmp\rel.zip" "$tmp\x" -Force
    $found = Get-ChildItem "$tmp\x" -Recurse -Filter ClusterStudio.exe | Where-Object { $_.DirectoryName -like '*prebuilt*' } | Select-Object -First 1
    if ($found) { $pre = $found.DirectoryName; Get-ChildItem $pre -Recurse -File | Unblock-File }
  } catch { Write-Host "  Couldn't reach GitHub, so the app will be built here instead." -ForegroundColor Yellow }
}
if (Test-Path "$pre\ClusterStudio.exe") {
  Step 'Cluster Studio app (ready-built)'
  $appBin = $pre
} else {
  Step 'Building the Cluster Studio app'
  $appOut = Join-Path $env:TEMP ("ClusterStudio-build-" + [guid]::NewGuid().ToString('N').Substring(0, 8))
  for ($try = 1; $try -le 4; $try++) {
    dotnet build "$here\app\ClusterStudio.csproj" -c Release --nologo -v q "-p:OutDir=$appOut\bin\" "-p:IntermediateOutputPath=$appOut\obj\"
    if ($LASTEXITCODE -eq 0) { break }
    if ($try -lt 4) { Write-Host "  The new app file is still being scanned by antivirus. Retrying in 5 seconds ($try of 3)..." -ForegroundColor Yellow; Start-Sleep -Seconds 5 }
  }
  if ($LASTEXITCODE -ne 0) { Fail "Windows wouldn't let the new ClusterStudio.exe be written. That's antivirus blocking a freshly compiled program.`nUse the release zip from GitHub (Releases) instead: it has the app ready-built, so nothing is compiled." }
  $appBin = "$appOut\bin"
}

Step 'Closing SimHub'
$procs = Get-Process SimHubWPF -ErrorAction SilentlyContinue
$wasRunning = [bool]$procs
foreach ($p in $procs) { [void]$p.CloseMainWindow() }
foreach ($p in $procs) { if (-not $p.WaitForExit(15000)) { $p | Stop-Process -Force } }
Get-Process ClusterStudio -ErrorAction SilentlyContinue | Stop-Process -Force

# An old cluster window (from versions before 6.3) could keep the plugin's port; only end those, by name.
Get-Process msedge -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -like '*Cluster*' } | Stop-Process -Force -ErrorAction SilentlyContinue

# L-Connect 3 locks the LED ring while it runs
$lc = Get-Process -Name 'L-Connect*','LConnect*' -ErrorAction SilentlyContinue
$svc = Get-Service -Name '*LConnect*','*L-Connect*' -ErrorAction SilentlyContinue | Where-Object Status -eq 'Running'
if ($lc -or $svc) {
  $a = if ($Quiet) { 'y' } else { Read-Host '  L-Connect 3 is running and will block the LED ring. Stop it and keep its service from auto-starting? (Y/n)' }
  if ($a -notmatch '^[nN]') {
    $lc | Stop-Process -Force -ErrorAction SilentlyContinue
    foreach ($sv in $svc) { Stop-Service $sv.Name -Force -ErrorAction SilentlyContinue; Set-Service $sv.Name -StartupType Manual -ErrorAction SilentlyContinue }
    Write-Host '  L-Connect stopped (open it manually whenever you need it).' -ForegroundColor Green
  }
}

Step 'Backing up your setup'
$dir = Join-Path $SimHub 'LianLiRing'
if (Test-Path "$SimHub\LianLiRing.json") {
  New-Item -ItemType Directory -Force "$dir\backups" | Out-Null
  Copy-Item "$SimHub\LianLiRing.json" ("$dir\backups\LianLiRing-" + (Get-Date -Format 'yyyy-MM-dd_HHmmss') + '.json') -Force
  Write-Host '  Saved a copy of LianLiRing.json (restore it from Import / export in Cluster Studio).'
} else { Write-Host '  No setup yet, nothing to back up.' }

Step 'Installing'
New-Item -ItemType Directory -Force "$dir\x86", "$dir\x64" | Out-Null
Copy-Item "$here\bin\Release\net48\LianLiRing.dll" $SimHub -Force
Copy-Item "$here\libusb\x86\libusb-1.0.dll" "$dir\x86\" -Force
Copy-Item "$here\libusb\x64\libusb-1.0.dll" "$dir\x64\" -Force
# The app goes in its own folder (LianLiRing\app). Antivirus can leave an older ClusterStudio.exe locked so it can't be
# replaced; a separate folder sidesteps that. Old copies in LianLiRing itself are removed where Windows allows.
$appDir = Join-Path $dir 'app'
Get-Process ClusterStudio -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
Start-Sleep -Milliseconds 800
New-Item -ItemType Directory -Force $appDir | Out-Null
$copied = $false
for ($i = 1; $i -le 3 -and -not $copied; $i++) {   # antivirus may still be scanning the new files
  try { Copy-Item "$appBin\*" $appDir -Recurse -Force; $copied = $true } catch { if ($i -lt 3) { Write-Host '  Waiting for antivirus to finish scanning...'; Start-Sleep -Seconds 4 } }
}
if (-not $copied) {
  $appDir = Join-Path $dir ('app-' + (Get-Date -Format 'yyyyMMddHHmmss'))   # even app\ is locked: use a brand-new folder
  New-Item -ItemType Directory -Force $appDir | Out-Null
  Copy-Item "$appBin\*" $appDir -Recurse -Force
}
Copy-Item "$here\update.ps1", "$here\ClusterStudio.ico" $appDir -Force
foreach ($f in 'ClusterStudio.exe', 'ClusterStudio.exe.config', 'Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll', 'Microsoft.Web.WebView2.Wpf.dll', 'WebView2Loader.dll') {
  Remove-Item (Join-Path $dir $f) -Force -ErrorAction SilentlyContinue
}
Copy-Item "$here\ClusterStudio.ico", "$here\uninstall.ps1" $dir -Force
# tidy up files from older versions
Remove-Item "$dir\ClusterStudio.ps1", "$dir\loading.html" -Force -ErrorAction SilentlyContinue
foreach ($old in 'libusb-1.0.dll', 'ClusterStudio.ps1', 'ClusterStudio.ico') { if (Test-Path "$SimHub\$old") { Remove-Item "$SimHub\$old" -Force -ErrorAction SilentlyContinue } }
Remove-Item "$SimHub\libusb-1.0.dll.old" -Force -ErrorAction SilentlyContinue

Step 'Shortcuts'
$shell = New-Object -ComObject WScript.Shell
foreach ($folder in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))) {
  # shortcuts are nice-to-have: if an old one is locked (antivirus), make a new name and carry on
  $path = Join-Path $folder 'Cluster Studio.lnk'
  foreach ($try in @($path, (Join-Path $folder 'Cluster Studio (new).lnk'))) {
    try {
      Remove-Item $try -Force -ErrorAction SilentlyContinue
      $lnk = $shell.CreateShortcut($try)
      $lnk.TargetPath = "$appDir\ClusterStudio.exe"
      $lnk.IconLocation = "$appDir\ClusterStudio.exe,0"
      $lnk.WorkingDirectory = $appDir
      $lnk.Description = 'Design and test the Lian Li 8.8in cluster and LED ring'
      $lnk.Save(); break
    } catch { if ($try -ne $path) { Write-Host "  Couldn't update the shortcut in $folder (skipped)." -ForegroundColor Yellow } }
  }
}

Step 'Registering in Windows Installed apps'
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\ClusterStudio'
try { New-Item $key -Force | Out-Null } catch { }
$props = @{ DisplayName = 'Cluster Studio (Lian Li 8.8" cluster for SimHub)'; DisplayVersion = $version; Publisher = 'Josef'
            DisplayIcon = "$appDir\ClusterStudio.exe"; InstallLocation = $dir
            UninstallString = "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$dir\uninstall.ps1`""; NoModify = 1; NoRepair = 1
            EstimatedSize = 1024 }
try { foreach ($k in $props.Keys) { Set-ItemProperty $key $k $props[$k] } } catch { Write-Host "  Couldn't update the Installed apps entry (skipped)." -ForegroundColor Yellow }

Step 'Done'
Write-Host "Cluster Studio $version installed." -ForegroundColor Green
Write-Host 'Opening Cluster Studio (SimHub starts in the background). If SimHub asks to enable "Lian Li Ring Shift Lights", click Yes.'
Start-Process "$appDir\ClusterStudio.exe" -WorkingDirectory $appDir
Start-Sleep -Seconds 3
