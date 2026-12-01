# Cluster Studio installer / updater. Run via Install-ClusterStudio.bat (it asks for admin rights).
# Safe to run again for every update: it replaces the previous version in place and keeps your layouts.
param([string]$SimHub = "${env:ProgramFiles(x86)}\SimHub", [switch]$Quiet)
$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$version = '6.16'
function Step($m) { Write-Host "`n== $m" -ForegroundColor Cyan }
function Fail($m) { Write-Host "`n$m" -ForegroundColor Red; Read-Host 'Press Enter to close'; exit 1 }

if (-not (Test-Path "$SimHub\SimHub.Plugins.dll")) {
  $alt = Get-ItemProperty 'HKLM:\SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall\*' -ErrorAction SilentlyContinue |
         Where-Object { $_.DisplayName -like 'SimHub*' } | Select-Object -First 1 -ExpandProperty InstallLocation
  if ($alt -and (Test-Path "$alt\SimHub.Plugins.dll")) { $SimHub = $alt.TrimEnd('\') } else { Fail "SimHub not found. Run: Install-ClusterStudio.bat ""C:\path\to\SimHub""" }
}
Write-Host "Cluster Studio $version -> $SimHub"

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

# Free the plugin's ports from anything left over. Windows lists an inherited socket under the (often already closed)
# program that created it, so also end that program's children and any old Edge kiosk / cluster window.
$ids = @()
$ids += Get-NetTCPConnection -LocalPort 34568 -State Listen -ErrorAction SilentlyContinue | Select-Object -Expand OwningProcess
$ids += Get-NetUDPEndpoint -LocalPort 34567 -ErrorAction SilentlyContinue | Select-Object -Expand OwningProcess
$ids = @($ids | Where-Object { $_ -gt 4 } | Sort-Object -Unique)
foreach ($p in Get-CimInstance Win32_Process) {
  if ($p.Name -eq 'SimHubWPF.exe' -or $p.ProcessId -eq $PID) { continue }
  $cl = [string]$p.CommandLine
  if ($ids -contains $p.ProcessId -or $ids -contains $p.ParentProcessId -or ($p.Name -eq 'msedge.exe' -and $cl -match '--kiosk|127\.0\.0\.1:34568|localhost:34568')) {
    Write-Host "  Ending $($p.Name) ($($p.ProcessId)), it was holding Cluster Studio's port" -ForegroundColor Yellow
    Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
  }
}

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
Copy-Item "$appBin\*" $dir -Recurse -Force
Copy-Item "$here\update.ps1" $dir -Force
Copy-Item "$here\ClusterStudio.ico", "$here\uninstall.ps1" $dir -Force
# tidy up files from older versions
Remove-Item "$dir\ClusterStudio.ps1", "$dir\loading.html" -Force -ErrorAction SilentlyContinue
foreach ($old in 'libusb-1.0.dll', 'ClusterStudio.ps1', 'ClusterStudio.ico') { if (Test-Path "$SimHub\$old") { Remove-Item "$SimHub\$old" -Force -ErrorAction SilentlyContinue } }
Remove-Item "$SimHub\libusb-1.0.dll.old" -Force -ErrorAction SilentlyContinue

Step 'Shortcuts'
$shell = New-Object -ComObject WScript.Shell
foreach ($folder in @([Environment]::GetFolderPath('Desktop'), [Environment]::GetFolderPath('Programs'))) {
  $lnk = $shell.CreateShortcut((Join-Path $folder 'Cluster Studio.lnk'))
  $lnk.TargetPath = "$dir\ClusterStudio.exe"
  $lnk.IconLocation = "$dir\ClusterStudio.exe,0"
  $lnk.WorkingDirectory = $dir
  $lnk.Description = 'Design and test the Lian Li 8.8in cluster and LED ring'
  $lnk.Save()
}

Step 'Registering in Windows Installed apps'
$key = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\ClusterStudio'
New-Item $key -Force | Out-Null
$props = @{ DisplayName = 'Cluster Studio (Lian Li 8.8" cluster for SimHub)'; DisplayVersion = $version; Publisher = 'Josef'
            DisplayIcon = "$dir\ClusterStudio.exe"; InstallLocation = $dir
            UninstallString = "powershell.exe -NoProfile -ExecutionPolicy Bypass -File `"$dir\uninstall.ps1`""; NoModify = 1; NoRepair = 1
            EstimatedSize = 1024 }
foreach ($k in $props.Keys) { Set-ItemProperty $key $k $props[$k] }

Step 'Done'
Write-Host "Cluster Studio $version installed." -ForegroundColor Green
Write-Host 'Opening Cluster Studio (SimHub starts in the background). If SimHub asks to enable "Lian Li Ring Shift Lights", click Yes.'
Start-Process "$dir\ClusterStudio.exe" -WorkingDirectory $dir
Start-Sleep -Seconds 3
