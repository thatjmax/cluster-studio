# Tray icon for an app on the standard installer template.
# Visible script (no encoded commands), started hidden by the app. It draws whatever the app describes at
# GET /api/tray (hover text, menu items, notices) and sends clicks to POST /api/tray/click. All wording and rules
# live in the app; this file only renders them. It removes its icon and exits when the app stops or says exit.
param([int]$Port = 34600, [string]$Icon = "", [string]$Name = "Cluster Studio")

# a failure inside a menu click must never pop up an error dialog or end the tray
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing

# one tray icon per app
$created = $false
$mutex = New-Object System.Threading.Mutex($true, "Local\InstallerTray-$Port", [ref]$created)
if (-not $created) { exit }

$base = "http://127.0.0.1:$Port"
$headers = @{ 'X-Installer' = 'control' }
$script:model = $null
$script:since = 0
$script:misses = 0
$script:seen = @{}

$ni = New-Object System.Windows.Forms.NotifyIcon
try { $ni.Icon = New-Object System.Drawing.Icon($Icon) } catch { $ni.Icon = [System.Drawing.SystemIcons]::Application }
$ni.Text = 'Starting...'
$ni.Visible = $true
$menu = New-Object System.Windows.Forms.ContextMenuStrip
$ni.ContextMenuStrip = $menu
# an invisible topmost window to own message boxes, so questions appear in front of everything
$owner = New-Object System.Windows.Forms.Form
$owner.TopMost = $true; $owner.ShowInTaskbar = $false; $owner.WindowState = 'Minimized'; $owner.Opacity = 0

function Quit-Tray {
  try { $ni.Visible = $false; $ni.Dispose() } catch { }
  try { $mutex.ReleaseMutex() } catch { }
  [System.Windows.Forms.Application]::Exit()
}

# Windows allows 127 characters of hover text; the .NET wrapper stops at 63, so set it directly when it can
function Set-Tip([string]$text) {
  if ($text.Length -gt 127) { $text = $text.Substring(0, 126) + [char]0x2026 }
  try {
    $t = [System.Windows.Forms.NotifyIcon]
    $flags = [System.Reflection.BindingFlags]'NonPublic,Instance'
    $t.GetField('text', $flags).SetValue($ni, $text)
    if ($t.GetField('added', $flags).GetValue($ni)) { $t.GetMethod('UpdateIcon', $flags).Invoke($ni, @($true)) | Out-Null }
  } catch {
    if ($text.Length -gt 63) { $text = $text.Substring(0, 62) + [char]0x2026 }
    $ni.Text = $text
  }
}

function Send-Click([string]$id) {
  try {
    $r = Invoke-RestMethod -Uri "$base/api/tray/click" -Method Post -Headers $headers -ContentType 'application/json' -Body (@{ id = $id } | ConvertTo-Json) -TimeoutSec 60
    if ($r.message) { $ni.ShowBalloonTip(4000, $Name, [string]$r.message, 'Info') }
  } catch { }
  Poll
}

function Do-Item($item) {
  if ($item.confirm) {
    $answer = [System.Windows.Forms.MessageBox]::Show($owner, [string]$item.confirm, $Name, 'YesNo', 'Question')
    if ($answer -ne 'Yes') { return }
  }
  Send-Click ([string]$item.id)
}

function Add-Items($collection, $items) {
  foreach ($it in $items) {
    switch ($it.kind) {
      'sep' { [void]$collection.Add((New-Object System.Windows.Forms.ToolStripSeparator)) }
      'status' { $m = New-Object System.Windows.Forms.ToolStripMenuItem([string]$it.text); $m.Enabled = $false; [void]$collection.Add($m) }
      'submenu' { $m = New-Object System.Windows.Forms.ToolStripMenuItem([string]$it.text); Add-Items $m.DropDownItems $it.items; [void]$collection.Add($m) }
      default {
        $m = New-Object System.Windows.Forms.ToolStripMenuItem([string]$it.text)
        if ($it.kind -eq 'check') { $m.Checked = [bool]$it.checked }
        if ($it.default) { $m.Font = New-Object System.Drawing.Font($m.Font, [System.Drawing.FontStyle]::Bold) }
        $m.Tag = $it
        $m.Add_Click({ param($s, $e) Do-Item $s.Tag })
        [void]$collection.Add($m)
      }
    }
  }
}

function Build-Menu {
  $menu.Items.Clear()
  if ($null -eq $script:model) {
    $m = New-Object System.Windows.Forms.ToolStripMenuItem('Starting...'); $m.Enabled = $false; [void]$menu.Items.Add($m); return
  }
  Add-Items $menu.Items $script:model.items
}

function Poll {
  try {
    $r = Invoke-RestMethod -Uri "$base/api/tray?since=$($script:since)" -Headers $headers -TimeoutSec 3
    $script:misses = 0
    if ($r.exit) { Quit-Tray; return }
    $script:model = $r
    Set-Tip ([string]$r.tooltip)
    foreach ($n in $r.notices) {
      if ($script:seen.ContainsKey([string]$n.id)) { continue }
      $script:seen[[string]$n.id] = $true
      if ([double]$n.at -gt $script:since) { $script:since = [double]$n.at }
      $level = if ($n.level -eq 'warning') { 'Warning' } elseif ($n.level -eq 'error') { 'Error' } else { 'Info' }
      $ni.ShowBalloonTip(6000, [string]$n.title, [string]$n.text, $level)
    }
  } catch {
    # the app stopped (quit, update, restart): don't leave a ghost icon behind
    $script:misses++
    if ($script:misses -ge 4) { Quit-Tray }
  }
}

$menu.Add_Opening({ Build-Menu })
$ni.Add_DoubleClick({
  if ($script:model) { foreach ($it in $script:model.items) { if ($it.default) { Do-Item $it; break } } }
})
$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 2000
$timer.Add_Tick({ Poll })
$timer.Start()
Poll

try { [System.Windows.Forms.Application]::Run() }
finally { try { $ni.Visible = $false; $ni.Dispose() } catch { } }
