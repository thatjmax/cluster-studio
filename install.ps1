# Cluster Studio installer / updater. Run via Install-ClusterStudio.bat (it asks for admin rights).
# Safe to run again for every update: it replaces the previous version in place and keeps your layouts.
param([string]$SimHub = "${env:ProgramFiles(x86)}\SimHub", [switch]$Quiet)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$version = '6.24'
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

# Files from a downloaded zip are marked as 'from the internet'; clear that so Windows doesn't block them
Get-ChildItem $here -Recurse -File -ErrorAction SilentlyContinue | Unblock-File -ErrorAction SilentlyContinue

# 6.24+: nothing is compiled or installed as a program. The plugin comes ready-built from GitHub (prebuilt\LianLiRing.dll in
# the release zip), and the cluster window is Microsoft Edge. After this install, updates happen inside Cluster Studio.
Step 'Plugin (ready-built)'
$dll = Join-Path $here 'prebuilt\LianLiRing.dll'
if (-not (Test-Path $dll)) {
  try {
    Write-Host '  Getting the ready-built plugin from the latest GitHub release...'
    [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
    $rel = Invoke-RestMethod 'https://api.github.com/repos/thatjmax/cluster-studio/releases/latest' -Headers @{ 'User-Agent' = 'ClusterStudio-installer' }
    $asset = $rel.assets | Where-Object { $_.name -eq 'LianLiRing.dll' } | Select-Object -First 1
    if ($asset) { $dll = Join-Path $env:TEMP 'LianLiRing-download.dll'; Invoke-WebRequest $asset.browser_download_url -OutFile $dll -UseBasicParsing; Unblock-File $dll }
  } catch { Write-Host "  Couldn't reach GitHub." -ForegroundColor Yellow }
}
if (-not (Test-Path $dll)) {
  # a source checkout with no internet: build it (needs the .NET SDK)
  if (-not (Get-Command dotnet -ErrorAction SilentlyContinue)) { Fail 'No ready-built plugin found. Download ClusterStudio-<version>.zip from the GitHub Releases page and run this from there.' }
  Step 'Building the plugin'
  dotnet build "$here\LianLiRing.csproj" -c Release "-p:SimHubDir=$SimHub" --nologo -v q
  if ($LASTEXITCODE -ne 0) { Fail 'Plugin build failed. Copy the red error lines above and send them over.' }
  $dll = "$here\bin\Release\net48\LianLiRing.dll"
}

Step 'Closing SimHub'
$procs = Get-Process SimHubWPF -ErrorAction SilentlyContinue
$wasRunning = [bool]$procs
foreach ($p in $procs) { [void]$p.CloseMainWindow() }
foreach ($p in $procs) { if (-not $p.WaitForExit(15000)) { $p | Stop-Process -Force } }
Get-Process ClusterStudio -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue   # the old app (before 6.24)
# the cluster window (an Edge window called "Cluster Dash"): only that one, by title
Get-Process msedge, chrome -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -eq 'Cluster Dash' } | Stop-Process -Force -ErrorAction SilentlyContinue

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
$target = Join-Path $SimHub 'LianLiRing.dll'
try { Copy-Item $dll $target -Force } catch {
  # SimHub still had it open: step it aside (Windows allows renaming a file in use) and put the new one in place
  Remove-Item "$target.old" -Force -ErrorAction SilentlyContinue; Rename-Item $target 'LianLiRing.dll.old' -Force; Copy-Item $dll $target -Force }
# let Cluster Studio replace its own plugin file later, from inside SimHub, without asking for admin rights
try { icacls $target /grant '*S-1-5-32-545:(M)' | Out-Null } catch { }
Copy-Item "$here\libusb\x86\libusb-1.0.dll" "$dir\x86\" -Force
Copy-Item "$here\libusb\x64\libusb-1.0.dll" "$dir\x64\" -Force
Copy-Item "$here\start.html", "$here\ClusterStudio.ico", "$here\uninstall.ps1" $dir -Force
Remove-Item "$dir\web" -Recurse -Force -ErrorAction SilentlyContinue   # a page from an in-app update; the plugin you just installed has the newest

# The old Cluster Studio app (ClusterStudio.exe) isn't used any more. Remove it where Windows allows; anything antivirus
# still has locked is harmless and can be deleted later.
foreach ($old in @(Get-ChildItem $dir -Directory -Filter 'app*' -ErrorAction SilentlyContinue)) { Remove-Item $old.FullName -Recurse -Force -ErrorAction SilentlyContinue }
foreach ($f in 'ClusterStudio.exe', 'ClusterStudio.exe.config', 'Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll', 'Microsoft.Web.WebView2.Wpf.dll', 'WebView2Loader.dll', 'update.ps1', 'ClusterStudio.ps1', 'loading.html') {
  Remove-Item (Join-Path $dir $f) -Force -ErrorAction SilentlyContinue
}
foreach ($old in 'libusb-1.0.dll', 'ClusterStudio.ps1', 'ClusterStudio.ico') { if (Test-Path "$SimHub\$old") { Remove-Item "$SimHub\$old" -Force -ErrorAction SilentlyContinue } }
Remove-Item "$SimHub\libusb-1.0.dll.old" -Force -ErrorAction SilentlyContinue

Step 'Shortcuts'
# Cluster Studio opens as its own Edge app window (separate profile, no tabs)
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
$startUrl = 'file:///' + ("$dir\start.html" -replace '\\', '/')
$profileDir = Join-Path $env:LOCALAPPDATA 'ClusterStudio\studio'
$shell = New-Object -ComObject WScript.Shell
foreach ($folder in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))) {
  $path = Join-Path $folder 'Cluster Studio.lnk'
  foreach ($try in @($path, (Join-Path $folder 'Cluster Studio (new).lnk'))) {
    try {
      Remove-Item $try -Force -ErrorAction SilentlyContinue
      $lnk = $shell.CreateShortcut($try)
      if ($edge) { $lnk.TargetPath = $edge; $lnk.Arguments = "--app=""$startUrl"" --user-data-dir=""$profileDir"" --no-first-run --no-default-browser-check" }
      else { $lnk.TargetPath = "$dir\start.html" }
      $lnk.IconLocation = "$dir\ClusterStudio.ico,0"
      $lnk.WorkingDirectory = $dir
      $lnk.Description = 'Design and test the Lian Li 8.8in cluster and LED ring'
      $lnk.Save(); break
    } catch { if ($try -ne $path) { Write-Host "  Couldn't update the shortcut in $folder (skipped)." -ForegroundColor Yellow } }
  }
}

Step 'Registering in Windows Installed apps'
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\ClusterStudio'
try { New-Item $key -Force | Out-Null } catch { }
$props = @{ DisplayName = 'Cluster Studio (Lian Li 8.8" cluster for SimHub)'; DisplayVersion = $version; Publisher = 'Josef'
            DisplayIcon = "$dir\ClusterStudio.ico"; InstallLocation = $dir
            UninstallString = "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$dir\uninstall.ps1`""; NoModify = 1; NoRepair = 1
            EstimatedSize = 1024 }
try { foreach ($k in $props.Keys) { Set-ItemProperty $key $k $props[$k] } } catch { Write-Host "  Couldn't update the Installed apps entry (skipped)." -ForegroundColor Yellow }

Step 'Done'
Write-Host "Cluster Studio $version installed." -ForegroundColor Green
Write-Host 'From now on, updates install from inside Cluster Studio (Devices > Check for updates): no installer needed.'
Write-Host 'Starting SimHub: the cluster opens on the 8.8" screen by itself. If SimHub asks to enable "Lian Li Ring Shift Lights", click Yes.'
# start SimHub as you (not as admin) through Explorer, then open the studio
$simExe = Join-Path $SimHub 'SimHubWPF.exe'
if (Test-Path $simExe) { Start-Process explorer.exe "`"$simExe`"" }
Start-Sleep -Seconds 2
$lnkPath = Join-Path ([Environment]::GetFolderPath('Desktop')) 'Cluster Studio.lnk'
if (Test-Path $lnkPath) { Start-Process explorer.exe "`"$lnkPath`"" }
Start-Sleep -Seconds 3
