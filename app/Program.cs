using System.Collections.Generic;
// Cluster Studio desktop app.
//   ClusterStudio.exe          the studio, in its own window
//   ClusterStudio.exe --dash   the cluster, full-screen on the 8.8" display (started by the SimHub plugin)
// Both show a loading screen with live diagnostics until the SimHub plugin answers, and reconnect on their own
// if SimHub restarts.

using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace ClusterStudio
{
    static class Program
    {
        [STAThread]
        static void Main(string[] args)
        {
            bool dash = args.Any(a => a.Equals("--dash", StringComparison.OrdinalIgnoreCase));
            using (var mutex = new Mutex(true, dash ? "ClusterStudio.Dash" : "ClusterStudio.App", out bool first))
            {
                if (!first) { BringToFront(dash ? "Cluster Dash" : "Cluster Studio"); return; }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new MainForm(dash));
            }
        }

        static void BringToFront(string title)
        {
            var me = Process.GetCurrentProcess();
            foreach (var p in Process.GetProcessesByName(me.ProcessName))
            {
                if (p.Id == me.Id || p.MainWindowHandle == IntPtr.Zero || p.MainWindowTitle != title) continue;
                ShowWindow(p.MainWindowHandle, 9);
                SetForegroundWindow(p.MainWindowHandle);
            }
        }

        [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hWnd);
        [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    }

    class MainForm : Form
    {
        readonly bool _dash;
        readonly WebView2 _wv = new WebView2();
        readonly string _dir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');   // ...\SimHub\LianLiRing
        DateTime _t0 = DateTime.Now;
        int _port, _cfgPort;
        int _hbFails, _hbTick, _blank;
        bool _fixing;
        string _note = "";
        const string AppVersion = "6.14";
        System.Windows.Forms.Timer _timer;
        bool _ready, _busy;
        int _misses;

        public MainForm(bool dash)
        {
            _dash = dash;
            _cfgPort = _port = ReadPort();
            Text = dash ? "Cluster Dash" : "Cluster Studio";
            BackColor = Color.FromArgb(11, 13, 16);
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }
            if (dash)
            {
                FormBorderStyle = FormBorderStyle.None;
                StartPosition = FormStartPosition.Manual;
                Bounds = ClusterScreen().Bounds;
            }
            else
            {
                StartPosition = FormStartPosition.CenterScreen;
                Size = new Size(1500, 940);
                MinimumSize = new Size(900, 600);
            }
            _wv.Dock = DockStyle.Fill;
            _wv.DefaultBackgroundColor = BackColor;
            Controls.Add(_wv);
            Load += async (s, e) => await InitAsync();
            FormClosed += (s, e) => _timer?.Stop();
        }

        async Task InitAsync()
        {
            string data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ClusterStudio", _dash ? "dash" : "app");
            try
            {
                var env = await CoreWebView2Environment.CreateAsync(null, data);
                await _wv.EnsureCoreWebView2Async(env);
            }
            catch (Exception ex)
            {
                MessageBox.Show("Cluster Studio needs the Microsoft Edge WebView2 Runtime (built into Windows 11).\n\n" + ex.Message +
                                "\n\nGet it from: https://developer.microsoft.com/microsoft-edge/webview2/", "Cluster Studio");
                Close();
                return;
            }
            var s = _wv.CoreWebView2.Settings;
            s.IsStatusBarEnabled = false;
            s.AreDefaultContextMenusEnabled = !_dash;
            s.IsZoomControlEnabled = !_dash;
            s.AreBrowserAcceleratorKeysEnabled = !_dash;
            _wv.CoreWebView2.WebMessageReceived += async (o, e) =>
            {
                string msg = null; try { msg = e.TryGetWebMessageAsString(); } catch { }
                if (msg == "fix") await FixConnectionAsync(false);
                else if (msg == "update") RunUpdate();
                else if (msg == "checkupdate") await CheckNowAsync();
                else if (msg == "pickfile") PickUpdateFile();
                else if (msg == "info") await SendUpdateInfo(null);
                else if (msg == "retry") { _t0 = DateTime.Now; _note = ""; }
                else if (msg == "log") { try { Process.Start(new ProcessStartInfo("notepad.exe", "\"" + LogPath + "\"") { UseShellExecute = true }); } catch { } }
                else if (msg == "folder") { try { Process.Start(new ProcessStartInfo("explorer.exe", "\"" + Path.GetDirectoryName(_dir) + "\"") { UseShellExecute = true }); } catch { } }
            };
            // the page's renderer crashed or hung (the grey window): go back to the loading screen, which reconnects by itself
            _wv.CoreWebView2.ProcessFailed += (o, e) => BeginInvoke((Action)(() => Recover("The window's page stopped (" + e.ProcessFailedKind + "). Reconnected automatically.")));
            _wv.CoreWebView2.NavigationCompleted += (o, e) => { if (_ready && !e.IsSuccess) BeginInvoke((Action)(() => Recover("The page didn't load (" + e.WebErrorStatus + "). Retrying."))); };
            ShowSplash();
            if (!_dash) StartSimHubIfNeeded();
            _timer = new System.Windows.Forms.Timer { Interval = 700 };
            _timer.Tick += async (o, e) => await CheckAsync();
            _timer.Start();
        }

        // ---------- updates: a newer ClusterStudio*.zip in Downloads installs with one click ----------
        string _updZip, _updVer, _updUrl;
        DateTime _updCheck = DateTime.MinValue, _ghCheck = DateTime.MinValue;
        volatile string _ghVer, _ghUrl;
        const string Repo = "thatjmax/cluster-studio";

        volatile string _ghState = "";   // "", checking, ok, offline
        DateTime _ghDone = DateTime.MinValue;

        // latest GitHub release: checked at start and every 6 hours, in the background
        Task CheckGitHub(bool force = false)
        {
            if (!force && (DateTime.Now - _ghCheck).TotalHours < 6) return Task.CompletedTask;
            _ghCheck = DateTime.Now; _ghState = "checking";
            return Task.Run(() =>
            {
                try
                {
                    ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                    var req = (HttpWebRequest)WebRequest.Create("https://api.github.com/repos/" + Repo + "/releases/latest");
                    req.UserAgent = "ClusterStudio/" + AppVersion; req.Accept = "application/vnd.github+json"; req.Timeout = 10000;
                    string body;
                    using (var r = req.GetResponse()) using (var sr = new StreamReader(r.GetResponseStream())) body = sr.ReadToEnd();
                    var tag = Regex.Match(body, "\"tag_name\"\\s*:\\s*\"v?([\\d.]+)\"");
                    var url = Regex.Match(body, "\"browser_download_url\"\\s*:\\s*\"([^\"]+\\.zip)\"");
                    if (tag.Success && url.Success) { _ghVer = tag.Groups[1].Value; _ghUrl = url.Groups[1].Value; }
                    _ghState = "ok"; _ghDone = DateTime.Now;
                }
                catch { _ghCheck = DateTime.Now.AddHours(-5.5); _ghState = "offline"; }   // offline: try again in ~30 min
            });
        }

        void CheckForUpdate()
        {
            if ((DateTime.Now - _updCheck).TotalSeconds < 15) return;
            _updCheck = DateTime.Now;
            CheckGitHub();
            try
            {
                string dl = DownloadsFolder();
                if (!Directory.Exists(dl)) return;
                foreach (var f in new DirectoryInfo(dl).GetFiles("ClusterStudio*.zip").OrderByDescending(x => x.LastWriteTime).Take(5))
                {
                    string v = ZipVersion(f.FullName);
                    if (v != null && Newer(v, AppVersion) && (_ghVer == null || !Newer(_ghVer, v))) { _updZip = f.FullName; _updVer = v; _updUrl = null; return; }
                }
                _updZip = null; _updVer = null; _updUrl = null;
                if (_ghVer != null && Newer(_ghVer, AppVersion)) { _updVer = _ghVer; _updUrl = _ghUrl; }
            }
            catch { }
        }

        [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
        static extern int SHGetKnownFolderPath([MarshalAs(UnmanagedType.LPStruct)] Guid rfid, uint flags, IntPtr token, out string path);

        // the real Downloads folder, even when it has been moved (OneDrive, another drive)
        static string DownloadsFolder()
        {
            try { if (SHGetKnownFolderPath(new Guid("374DE290-123F-4565-9164-39C4925E467B"), 0, IntPtr.Zero, out string p) == 0 && Directory.Exists(p)) return p; } catch { }
            return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads");
        }

        // "Check for updates" in the studio
        async Task CheckNowAsync()
        {
            await SendUpdateInfo("checking");
            await Task.WhenAny(CheckGitHub(true), Task.Delay(12000));
            _updCheck = DateTime.MinValue; CheckForUpdate();
            await SendUpdateInfo(null);
        }

        // "Install from file…": any Cluster Studio zip, including the same or an older version
        void PickUpdateFile()
        {
            using (var d = new OpenFileDialog { Title = "Choose a Cluster Studio zip", Filter = "Cluster Studio zip|*.zip", InitialDirectory = DownloadsFolder() })
            {
                if (d.ShowDialog(this) != DialogResult.OK) return;
                string v = ZipVersion(d.FileName);
                if (v == null) { MessageBox.Show(this, "That zip doesn't look like a Cluster Studio release (no install.ps1 with a version inside).", "Cluster Studio"); return; }
                if (!Newer(v, AppVersion) && MessageBox.Show(this, "That zip is version " + v + " and you're running " + AppVersion + ". Install it anyway?", "Cluster Studio", MessageBoxButtons.YesNo) != DialogResult.Yes) return;
                _updZip = d.FileName; _updUrl = null; _updVer = v;
                RunUpdate();
            }
        }

        // tells the studio page the app version and update state
        async Task SendUpdateInfo(string state)
        {
            if (_dash || !_ready) return;
            string st = state ?? (_ghState == "checking" ? "checking" : _updVer != null ? "available" : _ghState == "offline" ? "offline" : _ghState == "ok" ? "latest" : "");
            string json = "{\"app\":" + J(AppVersion) + ",\"state\":" + J(st) + ",\"update\":" + J(_updVer) + ",\"source\":" + J(_updUrl != null ? "GitHub" : _updZip != null ? Path.GetFileName(_updZip) : null) +
                          ",\"checked\":" + J(_ghDone == DateTime.MinValue ? null : _ghDone.ToString("t")) + "}";
            try { await _wv.CoreWebView2.ExecuteScriptAsync("window.csInfo&&csInfo(" + json + ")"); } catch { }
        }

        static string ZipVersion(string zip)
        {
            try
            {
                using (var z = System.IO.Compression.ZipFile.OpenRead(zip))
                {
                    var e = z.Entries.FirstOrDefault(x => x.Name.Equals("install.ps1", StringComparison.OrdinalIgnoreCase));
                    if (e == null) return null;
                    using (var r = new StreamReader(e.Open()))
                    {
                        var m = Regex.Match(r.ReadToEnd(), @"\$version\s*=\s*'([\d.]+)'");
                        return m.Success ? m.Groups[1].Value : null;
                    }
                }
            }
            catch { return null; }
        }

        static bool Newer(string a, string b) => Version.TryParse(a.Contains('.') ? a : a + ".0", out var va) && Version.TryParse(b.Contains('.') ? b : b + ".0", out var vb) && va > vb;

        async void RunUpdate()
        {
            if (_updUrl != null)
            {
                // download the release zip, then install it like a local one
                try
                {
                    string tmp = Path.Combine(Path.GetTempPath(), "ClusterStudio-" + _updVer + ".zip");
                    ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                    using (var wc = new WebClient()) { wc.Headers.Add("User-Agent", "ClusterStudio/" + AppVersion); await wc.DownloadFileTaskAsync(_updUrl, tmp); }
                    if (ZipVersion(tmp) == null) { MessageBox.Show("The downloaded update looks damaged. Try again in a minute.", "Cluster Studio"); return; }
                    _updZip = tmp;
                }
                catch (Exception ex) { MessageBox.Show("Couldn't download the update: " + ex.Message, "Cluster Studio"); return; }
            }
            if (_updZip == null || !File.Exists(_updZip)) return;
            try
            {
                string dest = Path.Combine(Path.GetTempPath(), "ClusterStudio-update");
                if (Directory.Exists(dest)) Directory.Delete(dest, true);
                System.IO.Compression.ZipFile.ExtractToDirectory(_updZip, dest);
                string bat = Directory.GetFiles(dest, "Install-ClusterStudio.bat", SearchOption.AllDirectories).FirstOrDefault();
                if (bat == null) { MessageBox.Show("That zip doesn't contain the installer.", "Cluster Studio"); return; }
                // the installer closes SimHub and this window, installs, keeps your setup (with a backup), and reopens Cluster Studio
                Process.Start(new ProcessStartInfo(bat, "-Quiet") { UseShellExecute = true, Verb = "runas", WorkingDirectory = Path.GetDirectoryName(bat) });
            }
            catch (System.ComponentModel.Win32Exception) { }   // UAC prompt cancelled
            catch (Exception ex) { MessageBox.Show("Update failed: " + ex.Message, "Cluster Studio"); }
        }

        string LogPath => Path.Combine(Path.GetDirectoryName(_dir) ?? "", "LianLiRing.log");

        void Recover(string why)
        {
            _note = why; _ready = false; _misses = 0; _hbFails = 0; _blank = 0; _t0 = DateTime.Now;
            try { ShowSplash(); } catch { }
        }

        string[] LogTail(int n)
        {
            try
            {
                using (var fs = new FileStream(LogPath, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete))
                using (var r = new StreamReader(fs))
                {
                    var lines = r.ReadToEnd().Split(new[] { '\r', '\n' }, StringSplitOptions.RemoveEmptyEntries);
                    return lines.Skip(Math.Max(0, lines.Length - n)).ToArray();
                }
            }
            catch { return new string[0]; }
        }

        static string J(string v) => v == null ? "null" : "\"" + v.Replace("\\", "\\\\").Replace("\"", "\\\"").Replace("\r", "").Replace("\n", "\\n").Replace("<", "\\u003c") + "\"";

        // fixes that close SimHub run at most once every 2 minutes across both windows
        static string FixStamp => Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ClusterStudio", "lastfix.txt");
        static bool FixedRecently()
        {
            try { return File.Exists(FixStamp) && (DateTime.Now - File.GetLastWriteTime(FixStamp)).TotalSeconds < 120; } catch { return false; }
        }

        void ShowSplash()
        {
            using (var st = typeof(MainForm).Assembly.GetManifestResourceStream("loading.html"))
            using (var r = new StreamReader(st))
                _wv.CoreWebView2.NavigateToString(r.ReadToEnd());
        }

        // 0 = plugin answering, 1 = SimHub not running, 2 = SimHub running but plugin not listening, 3 = listening but not answering
        int Probe()
        {
            bool simhub = Process.GetProcessesByName("SimHubWPF").Length > 0;
            if (!_ready) _port = CurrentPort();
            try
            {
                var req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + _port + "/api/ping");
                int to = _ready ? 4000 : 2000; req.Timeout = to; req.ReadWriteTimeout = to; req.Proxy = null; req.KeepAlive = false;
                using (var resp = (HttpWebResponse)req.GetResponse()) return 0;
            }
            catch (WebException we)
            {
                if (we.Response is HttpWebResponse) { we.Response.Dispose(); return 0; }   // answered (older plugin without /api/ping)
                if (we.Status == WebExceptionStatus.Timeout) return 3;
                return simhub ? 2 : 1;
            }
            catch { return simhub ? 2 : 1; }
        }

        async Task CheckAsync()
        {
            if (_busy || _wv.CoreWebView2 == null) return;
            _busy = true;
            try
            {
                int state = await Task.Run(() => Probe());
                if (_ready)
                {
                    // connected: ride out short stalls (SimHub can freeze for a few seconds while a game or track loads).
                    // Only if SimHub has really gone, or the plugin hasn't answered for ~20 s, show the loading screen;
                    // it reconnects by itself when SimHub is back.
                    bool gone = state == 1;
                    if (state == 0) _misses = 0;
                    else if ((gone && ++_misses >= 3) || (!gone && ++_misses >= 6)) { Recover(gone ? "SimHub closed. Waiting for it to start again." : "SimHub stopped answering. Reconnecting."); return; }
                    if (!_dash && _hbTick % 20 == 0) { CheckForUpdate(); await SendUpdateInfo(null); if (_updVer != null) { try { await _wv.CoreWebView2.ExecuteScriptAsync("window.csUpdate&&csUpdate(" + J(_updVer) + ")"); } catch { } } }
                    // heartbeat every ~3.5 s: a hung page doesn't answer, a blank (grey) page has no content
                    if (++_hbTick % 5 == 0)
                    {
                        var t = _wv.CoreWebView2.ExecuteScriptAsync("(document.body&&document.body.childElementCount)||0");
                        if (await Task.WhenAny(t, Task.Delay(4000)) != t) { if (++_hbFails >= 2) Recover("The window stopped responding. Reloaded automatically."); return; }
                        _hbFails = 0;
                        _blank = (t.Result ?? "0").Trim() == "0" ? _blank + 1 : 0;
                        if (_blank >= 3) Recover("The page was blank. Reloaded automatically.");
                    }
                    return;
                }
                if (state == 0)
                {
                    _ready = true; _misses = 0; _hbFails = 0; _blank = 0; _hbTick = 19; _updCheck = DateTime.MinValue;
                    _wv.CoreWebView2.Navigate("http://127.0.0.1:" + _port + "/" + (_dash ? "dash" : ""));
                    return;
                }
                int sec = (int)(DateTime.Now - _t0).TotalSeconds;
                var log = LogTail(8);
                if (!_dash) CheckForUpdate();
                // it's all local, so repair on our own: port blocked (3), or the plugin logged that its server couldn't start
                int lastStart = Array.FindLastIndex(log, l => l.Contains("Plugin started"));
                int prevStart = lastStart > 0 ? Array.FindLastIndex(log, lastStart - 1, l => l.Contains("Plugin started")) : -1;
                bool serverFailed = state == 2 && lastStart >= 0 && log.Skip(prevStart + 1).Take(lastStart - prevStart).Any(l => l.Contains("Editor server failed"));
                if (!_fixing && ((state == 3 && sec >= 15) || (serverFailed && sec >= 10)) && !FixedRecently())
                { _note = "Fixed automatically: something was blocking the connection."; await FixConnectionAsync(true); return; }
                string info = "{\"v\":" + J(AppVersion) + ",\"dash\":" + (_dash ? "true" : "false") + ",\"simhub\":" + (state != 1 ? "true" : "false") +
                              ",\"note\":" + J(_note) + ",\"fixing\":" + (_fixing ? "true" : "false") + ",\"update\":" + J(_updVer) + ",\"log\":[" + string.Join(",", log.Select(J)) + "]}";
                await _wv.CoreWebView2.ExecuteScriptAsync("window.setStatus&&setStatus(" + state + "," + sec + "," + _port + "," + info + ")");
            }
            catch { }
            finally { _busy = false; }
        }

        // Repair: close SimHub, end any leftover program still holding our ports (e.g. an old cluster window), start SimHub again.
        async Task FixConnectionAsync(bool auto)
        {
            if (_fixing) return;
            _fixing = true;
            try { Directory.CreateDirectory(Path.GetDirectoryName(FixStamp)); File.WriteAllText(FixStamp, DateTime.Now.ToString("o")); } catch { }
            try { await _wv.CoreWebView2.ExecuteScriptAsync("window.fixing&&fixing('Closing SimHub…')"); } catch { }
            int killed = await Task.Run(() =>
            {
                foreach (var p in Process.GetProcessesByName("SimHubWPF"))
                {
                    try { p.CloseMainWindow(); if (!p.WaitForExit(12000)) { p.Kill(); p.WaitForExit(5000); } } catch { }
                }
                return FreePorts(_cfgPort, Process.GetCurrentProcess().Id);
            });
            try { await _wv.CoreWebView2.ExecuteScriptAsync("window.fixing&&fixing('Starting SimHub…" + (killed > 0 ? " (freed " + killed + " stuck program" + (killed > 1 ? "s" : "") + ")" : "") + "')"); } catch { }
            StartSimHubIfNeeded();
            _t0 = DateTime.Now; _misses = 0; _ready = false; _fixing = false;
        }

        // Ends whatever holds our ports. Windows reports an inherited socket under the PID of the program that created it
        // (an old SimHub that has since exited), so we also end that program's leftover children and any old Edge kiosk cluster.
        internal const string FreePortsScript = @"
$ids = @()
$ids += Get-NetTCPConnection -LocalPort {0} -State Listen -ErrorAction SilentlyContinue | Select-Object -Expand OwningProcess
$ids += Get-NetUDPEndpoint -LocalPort 34567 -ErrorAction SilentlyContinue | Select-Object -Expand OwningProcess
$ids = @($ids | Where-Object {{ $_ -gt 4 }} | Sort-Object -Unique)
$n = 0
foreach ($p in Get-CimInstance Win32_Process) {{
  if ($p.Name -eq 'SimHubWPF.exe' -or $p.ProcessId -eq $PID -or $p.ProcessId -eq {1}) {{ continue }}
  $cl = [string]$p.CommandLine
  if ($ids -contains $p.ProcessId -or $ids -contains $p.ParentProcessId -or ($p.Name -eq 'msedge.exe' -and $cl -match '--kiosk|127\.0\.0\.1:{0}|localhost:{0}') -or ($p.Name -eq 'ClusterStudio.exe' -and $cl -match '--dash')) {{
    Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue; $n++
  }}
}}
exit $n";

        static int FreePorts(int port, int self)
        {
            try
            {
                string script = string.Format(FreePortsScript, port, self);
                string enc = Convert.ToBase64String(System.Text.Encoding.Unicode.GetBytes(script));
                var psi = new ProcessStartInfo("powershell.exe", "-NoProfile -ExecutionPolicy Bypass -EncodedCommand " + enc)
                { UseShellExecute = false, CreateNoWindow = true, WindowStyle = ProcessWindowStyle.Hidden };
                using (var p = Process.Start(psi)) { p.WaitForExit(20000); return p.HasExited ? p.ExitCode : 0; }
            }
            catch { return 0; }
        }

        // The plugin writes the port it actually got (it moves up if the usual one is taken)
        int CurrentPort()
        {
            try
            {
                string f = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ClusterStudio", "port.txt");
                if (File.Exists(f) && int.TryParse(File.ReadAllText(f).Trim(), out int p) && p > 0) return p;
            }
            catch { }
            return _cfgPort;
        }

        void StartSimHubIfNeeded()
        {
            if (Process.GetProcessesByName("SimHubWPF").Length > 0) return;
            string exe = Path.Combine(Path.GetDirectoryName(_dir) ?? "", "SimHubWPF.exe");
            if (!File.Exists(exe)) return;
            try { Process.Start(new ProcessStartInfo(exe) { WindowStyle = ProcessWindowStyle.Minimized, WorkingDirectory = Path.GetDirectoryName(exe) }); } catch { }
        }

        int ReadPort()
        {
            try
            {
                string json = File.ReadAllText(Path.Combine(Path.GetDirectoryName(_dir) ?? "", "LianLiRing.json"));
                var m = Regex.Match(json, "\"EditorPort\"\\s*:\\s*(\\d+)");
                if (m.Success && int.TryParse(m.Groups[1].Value, out int p) && p > 0) return p;
            }
            catch { }
            return 34568;
        }

        static Screen ClusterScreen()
        {
            var all = Screen.AllScreens;
            return all.FirstOrDefault(s => s.Bounds.Width >= s.Bounds.Height * 3 || s.Bounds.Height >= s.Bounds.Width * 3)
                   ?? all.FirstOrDefault(s => !s.Primary) ?? Screen.PrimaryScreen;
        }
    }
}
