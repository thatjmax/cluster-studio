// Local web server for Cluster Studio (editor) and the on-screen cluster.
//   GET  /                  Cluster Studio (embedded editor.html)
//   GET  /dash              the cluster itself, shown full-screen on the 8.8" display
//   GET  /api/config        saved config (raw JSON, includes screen layouts)
//   POST /api/config        save config
//   GET  /api/activeconfig  editor preview config if previewing, else saved config
//   POST /api/preview       { Config, Profile } - preview on ring + screen (editor re-sends every 1.5 s)
//   POST /api/preview/stop
//   POST /api/simtel        editor demo telemetry (used when no game is running)
//   GET  /api/stream?p=a,b  Server-Sent Events: telemetry snapshot ~60 Hz
//   POST /api/launch        open the cluster full-screen on the 8.8" display

using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;

namespace LianLiRing
{
    public class PreviewState
    {
        public Config Config { get; set; }
        public int Profile { get; set; }
        public int Page { get; set; }
        public string RawConfig;
        public int Tick;
    }

    class EditorServer
    {
        readonly LianLiRingPlugin _p;
        volatile TcpListener _l, _l6;
        Thread _t;
        volatile bool _run;
        byte[] _page, _embedded;
        internal volatile bool HiddenByUser;
        // Hide or show the cluster window by hand (tray, studio, SimHub action); hidden stays hidden until shown again
        internal string SetDashHidden(bool hide)
        {
            HiddenByUser = hide;
            if (!hide) { UserClosedDash = false; _p.DashWanted = true; return DashAlive() ? "Cluster window is showing." : LaunchDash(); }
            try { DashWindow.KillAll(); } catch { }
            _p.LogLine("Cluster window hidden by you");
            return "Cluster window hidden.";
        }
        // where the cluster screen was last seen (position on the desktop). If a screen shows up there at the wrong size
        // (e.g. 3840×2160 after a USB hub change), we can say so instead of just "not connected".
        static string LastClusterPos { get { try { return File.ReadAllText(Path.Combine(Path.GetDirectoryName(typeof(EditorServer).Assembly.Location), "LianLiRing", "cluster-screen.txt")).Trim(); } catch { return null; } } }
        static void RememberCluster(DashWindow.Monitor m)
        {
            try
            {
                string f = Path.Combine(Path.GetDirectoryName(typeof(EditorServer).Assembly.Location), "LianLiRing", "cluster-screen.txt"), v = m.Rect.Left + "," + m.Rect.Top;
                if (LastClusterPos != v) { Directory.CreateDirectory(Path.GetDirectoryName(f)); File.WriteAllText(f, v); }
            }
            catch { }
        }
        object WrongMode()
        {
            var pos = LastClusterPos; if (pos == null) return null;
            var m = DashWindow.Monitors().FirstOrDefault(x => (x.Rect.Left + "," + x.Rect.Top) == pos && !x.Wide);
            return m == null ? null : new { name = m.Device, model = m.Name, width = m.W, height = m.H };
        }
        bool DashScreenConnected() { var c = _p.Cfg; DashWindow.ClusterMonitor(c?.DashScreen, c?.DashWhenMissing, out bool ok); return ok; }
        internal DashWindow.Monitor ClusterTarget() { var c = _p.Cfg; return DashWindow.ClusterMonitor(c?.DashScreen, c?.DashWhenMissing, out _); }
        internal volatile int LastBeat = -1000000;   // the cluster page checks in every 2 s
        internal bool BeatFresh => Environment.TickCount - LastBeat < 10000;
        internal Version PageVersion { get { Updater.PageMeta(_page, out var v, out _); return v; } }
        internal volatile string PageVer = "";
        internal void ReloadPage() { _page = Updater.PickPage(_embedded, _p.LogLine); PageVer = Updater.Short(PageVersion); }
        int _port;
        Process _dash;
        DateTime _dashLaunched = DateTime.MinValue;
        internal volatile bool UserClosedDash;

        // the cluster window is up (or was started in the last 20 s and is still opening)
        internal bool DashAlive()
        {
            if ((DateTime.Now - _dashLaunched).TotalSeconds < 20) return true;
            if (BeatFresh) return true;   // the cluster page checked in within the last 10 s
            try { if (DashWindow.Find() != IntPtr.Zero) return true; } catch { }
            try { return Process.GetProcessesByName("ClusterStudio").Any(p => p.MainWindowTitle == "Cluster Dash"); } catch { return false; }
        }

        public EditorServer(LianLiRingPlugin p) { _p = p; }

        public void Start(int port)
        {
            if (port <= 0) return;
            _port = port;
            try
            {
                using (var s = typeof(EditorServer).Assembly.GetManifestResourceStream("editor.html"))
                using (var ms = new MemoryStream()) { s?.CopyTo(ms); _embedded = ms.ToArray(); }
                Updater.CleanUp();
                ReloadPage();
                // If the port is taken (e.g. by a stuck program), use the next free one and tell the app via port.txt
                int want = port;
                for (int i = 0; ; i++)
                {
                    try { _l = new TcpListener(IPAddress.Loopback, want + i); _l.Start(); port = want + i; break; }
                    catch (SocketException e) when (e.SocketErrorCode == SocketError.AddressAlreadyInUse && i < 9)
                    { _p.LogLine("Port " + (want + i) + " is held by another program, trying " + (want + i + 1)); }
                }
                _port = port;
                NoInherit(_l.Server);
                try
                {
                    string d = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ClusterStudio");
                    Directory.CreateDirectory(d);
                    File.WriteAllText(Path.Combine(d, "port.txt"), port.ToString());
                }
                catch { }
                _run = true;
                _t = new Thread(() => Loop(_l)) { IsBackground = true, Name = "LianLiRingEditor" };
                _t.Start();
                // Also listen on IPv6 loopback: browsers try ::1 first for "localhost", and on Windows a refused
                // connection there costs ~1 s per request before falling back to 127.0.0.1.
                try
                {
                    _l6 = new TcpListener(IPAddress.IPv6Loopback, port);
                    _l6.Start();
                    NoInherit(_l6.Server);
                    new Thread(() => Loop(_l6)) { IsBackground = true, Name = "LianLiRingEditor6" }.Start();
                }
                catch (Exception e) { _p.LogLine("IPv6 listener unavailable (localhost may be slower): " + e.Message); }
                _p.LogLine("Cluster Studio at http://localhost:" + port + "/");
                new Thread(Watchdog) { IsBackground = true, Name = "LianLiRingWatchdog" }.Start();
            }
            catch (SocketException e) when (e.SocketErrorCode == SocketError.AddressAlreadyInUse)
            { _p.LogLine("Editor server failed: ports " + port + "-" + (port + 9) + " are all held by another program. Use Fix connection in Cluster Studio, or restart the PC."); }
            catch (Exception e) { _p.LogLine("Editor server failed: " + e.Message); }
        }

        // .NET Framework sockets are inheritable: without this, any program we start (e.g. the cluster window)
        // would keep our ports open after SimHub closes.
        [System.Runtime.InteropServices.DllImport("kernel32.dll", SetLastError = true)]
        static extern bool SetHandleInformation(IntPtr hObject, uint dwMask, uint dwFlags);
        internal static void NoInherit(Socket s) { try { SetHandleInformation(s.Handle, 1, 0); } catch { } }

        int _acceptErrors, _wdFails;
        DateTime _lastBackup = DateTime.MinValue, _lastSaveLog = DateTime.MinValue;

        string BackupDir => Path.Combine(Path.GetDirectoryName(_p.ConfigPath) ?? "", "LianLiRing", "backups");

        // keeps a copy of the config from before your edits: at most one every 10 minutes, the newest 30 kept
        void Backup(bool force)
        {
            try
            {
                if (!File.Exists(_p.ConfigPath) || (!force && (DateTime.Now - _lastBackup).TotalMinutes < 10)) return;
                Directory.CreateDirectory(BackupDir);
                File.Copy(_p.ConfigPath, Path.Combine(BackupDir, "LianLiRing-" + DateTime.Now.ToString("yyyy-MM-dd_HHmmss") + ".json"), true);
                _lastBackup = DateTime.Now;
                foreach (var old in new DirectoryInfo(BackupDir).GetFiles("LianLiRing-*.json").OrderByDescending(f => f.Name).Skip(30)) old.Delete();
            }
            catch { }
        }

        // Self-check every 5 s: if the server stops answering its own ping, rebuild the listeners on the same port.
        void Watchdog()
        {
            while (_run)
            {
                Thread.Sleep(5000);
                if (!_run) return;
                if (SelfPing()) { _wdFails = 0; continue; }
                if (++_wdFails < 2) continue;
                _wdFails = 0;
                _p.LogLine("Editor server stopped answering: restarting it");
                try
                {
                    var o4 = _l; var o6 = _l6;
                    _l = null; _l6 = null;
                    try { o4?.Stop(); } catch { }
                    try { o6?.Stop(); } catch { }
                    var n4 = new TcpListener(IPAddress.Loopback, _port); n4.Start(); NoInherit(n4.Server); _l = n4;
                    new Thread(() => Loop(n4)) { IsBackground = true, Name = "LianLiRingEditor" }.Start();
                    try { var n6 = new TcpListener(IPAddress.IPv6Loopback, _port); n6.Start(); NoInherit(n6.Server); _l6 = n6; new Thread(() => Loop(n6)) { IsBackground = true, Name = "LianLiRingEditor6" }.Start(); } catch { }
                    _p.LogLine("Editor server restarted on port " + _port);
                }
                catch (Exception e) { _p.LogLine("Editor server restart failed: " + e.Message); }
            }
        }

        bool SelfPing()
        {
            try
            {
                using (var c = new TcpClient())
                {
                    var ar = c.BeginConnect(IPAddress.Loopback, _port, null, null);
                    if (!ar.AsyncWaitHandle.WaitOne(3000)) return false;
                    c.EndConnect(ar);
                    c.ReceiveTimeout = 3000; c.SendTimeout = 3000;
                    var ns = c.GetStream();
                    var req = Encoding.ASCII.GetBytes("GET /api/ping HTTP/1.1\r\nHost: 127.0.0.1\r\nConnection: close\r\n\r\n");
                    ns.Write(req, 0, req.Length);
                    var buf = new byte[64];
                    int n = ns.Read(buf, 0, buf.Length);
                    return n > 0 && Encoding.ASCII.GetString(buf, 0, n).Contains(" 200 ");
                }
            }
            catch { return false; }
        }

        public void Stop()
        {
            _run = false;
            try { _l?.Stop(); } catch { }
            try { _l6?.Stop(); } catch { }
        }

        void Loop(TcpListener l)
        {
            while (_run)
            {
                TcpClient c;
                try { c = l.AcceptTcpClient(); }
                catch (SocketException e)
                {
                    // a client that gives up mid-connect (e.g. a probe timing out) raises an error here: keep serving.
                    // Only stop when this listener was shut down or replaced.
                    if (!_run || (!ReferenceEquals(l, _l) && !ReferenceEquals(l, _l6))) return;
                    if (++_acceptErrors % 50 == 1) _p.LogLine("Editor server: accept error " + e.SocketErrorCode + " (still running)");
                    Thread.Sleep(20); continue;
                }
                catch { return; }   // listener stopped
                try
                {
                    c.NoDelay = true;
                    new Thread(() => Handle(c)) { IsBackground = true }.Start();
                }
                catch (Exception e) { try { c.Close(); } catch { } _p.LogLine("Editor server: " + e.Message); }
            }
        }

        void Handle(TcpClient c)
        {
            using (c)
            {
                try
                {
                    c.ReceiveTimeout = 30000;   // keep-alive: idle connections close after 30 s
                    var ns = c.GetStream();
                    var js = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
                    while (_run)
                    {
                    if (!ReadRequest(ns, out var method, out var path, out var query, out var body, out var host, out var origin)) return;
                    // Only this PC's own pages may use the server: a website open in your browser can't change settings
                    // (foreign Origin on a write), and DNS-rebinding tricks fail the Host check.
                    if ((host != null && !IsLoopback(host)) || (method != "GET" && origin != null && !IsLoopback(origin)))
                    { Send(ns, 403, "text/plain", Encoding.ASCII.GetBytes("forbidden")); return; }
                    if (method == "GET" && path == "/api/stream") { SendStream(ns, query, js); return; }

                    if (path == "/api/beat") { LastBeat = Environment.TickCount; UserClosedDash = false; Send(ns, 200, "text/plain", Encoding.ASCII.GetBytes("ok")); continue; }
                    if (path == "/api/dash-closed") { UserClosedDash = true; Send(ns, 200, "text/plain", Encoding.ASCII.GetBytes("ok")); continue; }   // you closed the cluster window
                    if (method == "GET" && path == "/api/update") { Json(ns, js.Serialize(Updater.Check(PageVersion))); continue; }
                    if (path == "/api/dash/offscreen")
                    {
                        // the cluster page found itself on a screen that isn't the 8.8" (Windows moves windows off an
                        // unplugged screen): close it; it opens again when the screen is back
                        if ((DateTime.Now - _dashLaunched).TotalSeconds > 8) { try { DashWindow.KillAll(); } catch { } _p.LogLine("Cluster window ended up on another screen (8.8\" screen unplugged?): closed until it's back"); }
                        Json(ns, "{\"ok\":true}"); continue;
                    }
                    if (method == "POST" && path == "/api/update/apply")
                    {
                        // Same route as the tray's "Install update": the Cluster Studio app installs it, with admin rights if
                        // SimHub's folder needs them. Updating from inside SimHub is only the fallback when the app isn't running.
                        string cst = Companion("GET", "/api/_host/status", null);
                        if (!cst.Contains("\"missing\":true"))
                        {
                            Companion("POST", "/api/_host/update/check", null);
                            string r = Companion("POST", "/api/_host/update/install", null);
                            if (!r.Contains("\"missing\":true"))
                            {
                                _p.LogLine("Update handed to the Cluster Studio app");
                                Json(ns, js.Serialize(new Dictionary<string, object> { ["ok"] = true, ["via"] = "app", ["restart"] = true, ["message"] = "Installing the update through the Cluster Studio app. Restart SimHub when the tray asks." }));
                                continue;
                            }
                        }
                        Json(ns, js.Serialize(Updater.ApplyLatest(_p.LogLine, ReloadPage))); continue;
                    }
                    if (method == "POST" && path == "/api/update/file")
                    {
                        var f = js.DeserializeObject(body) as Dictionary<string, object>;
                        byte[] data = null; try { data = Convert.FromBase64String(f?["data"] as string ?? ""); } catch { }
                        Json(ns, js.Serialize(data == null ? new Dictionary<string, object> { ["ok"] = false, ["message"] = "Couldn't read that file." } : Updater.ApplyFile(f["name"] as string, data, _p.LogLine, ReloadPage)));
                        continue;
                    }
                    if (path.StartsWith("/api/companion/"))
                    {
                        // the Cluster Studio app (tray, updates) on port 34600: the studio reaches it through here
                        string sub = path.Substring("/api/companion".Length);
                        var allowed = new[] { "/api/_host/info", "/api/_host/status", "/api/_host/update/check", "/api/_host/update/install", "/api/settings" };
                        if (!allowed.Contains(sub)) { Send(ns, 404, "text/plain", Encoding.ASCII.GetBytes("not found")); continue; }
                        Json(ns, Companion(method, sub, body));
                        continue;
                    }
                    if (path == "/api/ping") { Send(ns, 200, "text/plain", Encoding.ASCII.GetBytes("ok")); continue; }
                    if (path == "/api/ping.js") { Send(ns, 200, "application/javascript", Encoding.ASCII.GetBytes("window.csReady&&csReady(" + _port + ")")); continue; }
                    if (method == "GET" && (path == "/" || path == "/index.html" || path == "/dash"))
                        Send(ns, 200, "text/html; charset=utf-8", _page ?? Encoding.UTF8.GetBytes("editor.html missing from build"));
                    else if (method == "GET" && path == "/api/config")
                        Json(ns, ReadSaved());
                    else if (method == "GET" && path == "/api/backups")
                    {
                        var list = Directory.Exists(BackupDir) ? new DirectoryInfo(BackupDir).GetFiles("LianLiRing-*.json").OrderByDescending(f => f.Name)
                                   .Select(f => "{\"name\":" + js.Serialize(f.Name) + ",\"size\":" + f.Length + "}") : Enumerable.Empty<string>();
                        Json(ns, "[" + string.Join(",", list) + "]");
                    }
                    else if (method == "GET" && path == "/api/backup")
                    {
                        string name = Path.GetFileName(Uri.UnescapeDataString(((query ?? "").Split('&').FirstOrDefault(q => q.StartsWith("name=")) ?? "name=").Substring(5)));
                        string f = Path.Combine(BackupDir, name);
                        if (name.StartsWith("LianLiRing-") && File.Exists(f)) Json(ns, File.ReadAllText(f)); else Send(ns, 404, "text/plain", Encoding.UTF8.GetBytes("not found"));
                    }
                    else if (method == "GET" && path == "/api/activeconfig")
                        Json(ns, _p.Preview?.RawConfig ?? ReadSaved());
                    else if (method == "POST" && path == "/api/config")
                    {
                        var cfg = js.Deserialize<Config>(body);
                        if (cfg?.Profiles == null) { Send(ns, 400, "text/plain", Encoding.UTF8.GetBytes("bad config")); return; }
                        Backup(false);
                        string tmp = _p.ConfigPath + ".tmp";       // write then swap, so a crash mid-save can't leave a broken file
                        // raw body, so screen layouts are kept
                        try
                        {
                            File.WriteAllText(tmp, body);
                            if (File.Exists(_p.ConfigPath)) File.Replace(tmp, _p.ConfigPath, null); else File.Move(tmp, _p.ConfigPath);
                        }
                        catch (Exception e) { _p.LogLine("Config save failed: " + e.Message); Send(ns, 500, "text/plain", Encoding.UTF8.GetBytes(e.Message)); continue; }
                        if ((DateTime.Now - _lastSaveLog).TotalSeconds > 60) { _lastSaveLog = DateTime.Now; _p.LogLine("Config saved (" + cfg.Profiles.Count + " profiles, ring offset " + cfg.RingOffset + (cfg.RingReverse ? ", reversed" : "") + ")"); }
                        Json(ns, "{\"ok\":true}");
                    }
                    else if (method == "POST" && path == "/api/preview")
                    {
                        var all = js.DeserializeObject(body) as Dictionary<string, object>;
                        var pv = js.Deserialize<PreviewState>(body);
                        if (pv?.Config?.Profiles != null && all != null && all.TryGetValue("Config", out var rawCfg))
                        {
                            pv.RawConfig = js.Serialize(rawCfg);
                            pv.Tick = Environment.TickCount;
                            var old = _p.Preview;
                            _p.Preview = pv;
                            if (old == null || old.RawConfig != pv.RawConfig || old.Profile != pv.Profile) _p.BumpCfg();
                            if (old != null && old.Page != pv.Page) Interlocked.Increment(ref _p.SnapSeq);
                        }
                        Json(ns, "{\"ok\":true}");
                    }
                    else if (method == "POST" && path == "/api/preview/stop")
                    {
                        _p.Preview = null; _p.SimTel = null; _p.BumpCfg();
                        Json(ns, "{\"ok\":true}");
                    }
                    else if (method == "POST" && path == "/api/simtel")
                    {
                        _p.SimTel = js.DeserializeObject(body) as Dictionary<string, object>;
                        _p.SimTelTick = Environment.TickCount;
                        Json(ns, "{\"ok\":true}");
                    }
                    else if (method == "POST" && (path == "/api/dash/hide" || path == "/api/dash/show"))
                    {
                        // hide or show the cluster window by hand (tray / studio); hidden stays hidden until you show it again
                        string m = SetDashHidden(!path.EndsWith("show"));
                        Json(ns, js.Serialize(new { ok = true, message = m, hidden = HiddenByUser }));
                    }
                    else if (method == "POST" && path == "/api/launch")
                    { UserClosedDash = false; HiddenByUser = false; Json(ns, js.Serialize(new { message = LaunchDash() })); }
                    else if (method == "POST" && path == "/api/closedash")
                    {
                        UserClosedDash = true;   // stays closed until you open it again or a game starts
                        try { DashWindow.Close(DashWindow.Find()); } catch { }
                        try { if (_dash != null && !_dash.HasExited && _dash.ProcessName == "ClusterStudio") _dash.Kill(); } catch { }
                        try { foreach (var p in Process.GetProcessesByName("ClusterStudio")) if (p.MainWindowTitle == "Cluster Dash") p.Kill(); } catch { }
                        Json(ns, "{\"ok\":true}");
                    }
                    else if (path.StartsWith("/api/action/"))
                    {
                        string val = "";
                        foreach (var part in (query ?? "").Split('&')) if (part.StartsWith("value=")) val = Uri.UnescapeDataString(part.Substring(6));
                        Json(ns, js.Serialize(_p.DoAction(path.Substring(12), val)));
                    }
                    else if (method == "GET" && path == "/api/log")
                        Json(ns, js.Serialize(_p.LogTail(40)));
                    else if (method == "GET" && path == "/api/status")
                        Json(ns, js.Serialize(Status()));
                    else if (method == "POST" && path == "/api/ambient")
                    {
                        // the cluster's standby screen: colours along its edges, in ring order, for the LED ring to copy
                        if (js.DeserializeObject(body) is object[] arr && arr.Length == 60)
                        {
                            var leds = new int[60][];
                            for (int i = 0; i < 60; i++)
                            {
                                var px = arr[i] as object[];
                                leds[i] = new int[3];
                                if (px != null) for (int j = 0; j < 3 && j < px.Length; j++) leds[i][j] = Math.Max(0, Math.Min(255, Convert.ToInt32(px[j])));
                            }
                            _p.AmbientFrame = leds; _p.AmbientTick = Environment.TickCount;
                        }
                        Json(ns, "{\"ok\":true}");
                    }
                    else if (method == "GET" && path == "/api/logo")
                    {
                        // finds a game's logo on Steam (fetched on this PC for your own display; nothing is bundled with the app)
                        string term = Uri.UnescapeDataString(((query ?? "").Split('&').FirstOrDefault(q => q.StartsWith("term=")) ?? "term=").Substring(5)).Replace('+', ' ');
                        Json(ns, FindLogo(term));
                    }
                    else if (method == "POST" && path == "/api/ringraw")
                    {
                        if (js.DeserializeObject(body) is object[] arr && arr.Length == 60)
                        {
                            var leds = new int[60][];
                            for (int i = 0; i < 60; i++)
                            {
                                var px = arr[i] as object[];
                                leds[i] = new int[3];
                                if (px != null) for (int j = 0; j < 3 && j < px.Length; j++) leds[i][j] = Convert.ToInt32(px[j]);
                            }
                            _p.RawFrame = leds; _p.RawTick = Environment.TickCount;
                        }
                        Json(ns, "{\"ok\":true}");
                    }
                    else if (method == "POST" && path == "/api/screentest")
                    {
                        _p.ScreenTest = (body ?? "").Trim();
                        Json(ns, "{\"ok\":true}");
                    }
                    else if (method == "POST" && path == "/api/ringreconnect")
                    {
                        _p.ReconnectRing = true;
                        Json(ns, "{\"ok\":true}");
                    }
                    else Send(ns, 404, "text/plain", Encoding.UTF8.GetBytes("not found"));
                    }
                }
                catch (IOException) { }
                catch (Exception e) { _p.LogLine("Request error: " + e.Message); }
            }
        }

        string ReadSaved()
        {
            try { return File.ReadAllText(_p.ConfigPath); }
            catch { return new JavaScriptSerializer().Serialize(_p.CurrentConfig); }
        }

        void SendStream(NetworkStream ns, string query, JavaScriptSerializer js)
        {
            foreach (var part in (query ?? "").Split('&'))
                if (part.StartsWith("p="))
                    foreach (var prop in Uri.UnescapeDataString(part.Substring(2).Replace('+', ' ')).Split(','))
                        if (prop.Trim().Length > 0 && _p.Watch.Count < 300) _p.Watch[prop.Trim()] = 1;

            var head = Encoding.ASCII.GetBytes("HTTP/1.1 200 OK\r\nContent-Type: text/event-stream\r\nCache-Control: no-store\r\nConnection: keep-alive\r\n\r\n");
            ns.Write(head, 0, head.Length);
            int lastSeq = -1;
            long lastSend = 0;
            while (_run)
            {
                int seq = _p.SnapSeq;
                long now = Environment.TickCount;
                if (seq != lastSeq || now - lastSend > 1000)
                {
                    lastSeq = seq; lastSend = now;
                    var msg = Encoding.UTF8.GetBytes("data: " + js.Serialize(_p.Snapshot) + "\n\n");
                    ns.Write(msg, 0, msg.Length);
                    ns.Flush();
                }
                Thread.Sleep(15);
            }
        }

        object Status()
        {
            object[] screens;
            try
            {
                var target = ClusterTarget();
                screens = DashWindow.Monitors().Select(s => (object)new
                {
                    name = s.Device, model = s.Name, key = s.Key,
                    width = s.W, height = s.H, x = s.Rect.Left, y = s.Rect.Top,
                    primary = s.Primary,
                    cluster = target != null && target.Key == s.Key && target.Rect.Left == s.Rect.Left && target.Rect.Top == s.Rect.Top
                }).ToArray();
            }
            catch { screens = new object[0]; }
            bool dashOpen = false;
            try { dashOpen = BeatFresh || DashWindow.Find() != IntPtr.Zero || Process.GetProcessesByName("ClusterStudio").Any(p => p.MainWindowTitle == "Cluster Dash"); } catch { }
            var c = _p.CurrentConfig;
            double udpAge = _p.UdpLast == DateTime.MinValue ? -1 : (DateTime.Now - _p.UdpLast).TotalSeconds;
            return new
            {
                version = Updater.Short(Updater.PluginVersion), fullVersion = Updater.PluginVersion.ToString(), page = Updater.Short(PageVersion), staged = Updater.Staged, browser = DashWindow.Browser(),
                ring = new { connected = _p.RingOpen, error = _p.RingError, fps = _p.RingFps, brightness = c.Brightness },
                screens,
                dashOpen, dashHidden = HiddenByUser, dashScreen = new { choice = _p.Cfg?.DashScreen ?? "auto", whenMissing = _p.Cfg?.DashWhenMissing ?? "hide", connected = DashScreenConnected(), wrongMode = DashScreenConnected() ? null : WrongMode() }, dashSeen = LastBeat == -1000000 ? -1 : (int)((Environment.TickCount - LastBeat) / 1000),
                game = _p.CurrentGame,
                udp = new { port = c.CustomUdpPort, packets = Interlocked.Read(ref _p.UdpPackets), secondsAgo = Math.Round(udpAge, 1), keys = _p.CustomKeys.ToArray() },
                config = _p.ConfigPath
            };
        }

        internal static string Companion(string method, string sub, string body)
        {
            try
            {
                var req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:34600" + sub);
                req.Method = method; req.Timeout = 20000; req.Headers["X-Installer"] = "control"; req.Proxy = null;
                if (method == "POST")
                {
                    var b = Encoding.UTF8.GetBytes(string.IsNullOrEmpty(body) ? "{}" : body);
                    req.ContentType = "application/json"; req.ContentLength = b.Length;
                    using (var rs = req.GetRequestStream()) rs.Write(b, 0, b.Length);
                }
                using (var resp = (HttpWebResponse)req.GetResponse()) using (var sr = new StreamReader(resp.GetResponseStream())) return sr.ReadToEnd();
            }
            catch { return "{\"missing\":true}"; }   // the app isn't installed or running
        }

        // Opens the cluster full-screen on the 8.8" screen in an Edge kiosk window (see DashWindow).
        public string LaunchDash()
        {
            try
            {
                var mon = ClusterTarget();
                if (mon == null) return "The cluster screen isn't connected, so the cluster window stays hidden (Devices → Cluster screen to change this).";
                DashWindow.RECT? target = mon.Rect;
                string browser = DashWindow.Browser();
                if (browser == null) return "Microsoft Edge wasn't found (it comes with Windows; reinstall it from microsoft.com/edge).";
                // start clean: one cluster browser, one window (stray windows would also use up the browser's connections to SimHub)
                try { int k = DashWindow.KillAll(); if (k > 0) { _p.LogLine("Closed " + k + " old cluster browser process(es)"); System.Threading.Thread.Sleep(600); } } catch { }
                try { foreach (var p in Process.GetProcessesByName("ClusterStudio")) if (p.MainWindowTitle == "Cluster Dash") p.Kill(); } catch { }   // the old app, if it's still around
                string url = "http://127.0.0.1:" + _port + "/dash";
                _dash = Process.Start(new ProcessStartInfo(browser, DashWindow.AppArgs(url, "dash", target)) { UseShellExecute = false });
                _dashLaunched = DateTime.Now;
                _p.LogLine("Cluster launched in " + Path.GetFileName(browser) + " on the screen " + target.Value);
                return "Cluster opened on " + (mon.Name ?? mon.Device) + " (" + mon.W + "×" + mon.H + ").";
            }
            catch (Exception e) { return "Launch failed: " + e.Message; }
        }

        // keep the window exactly on the 8.8" screen; restart it if the page stopped responding
        internal void TendDash()
        {
            if ((DateTime.Now - _dashLaunched).TotalSeconds < 6) return;
            var all = DashWindow.FindAll();
            if (all.Count == 0) return;
            var mon = ClusterTarget();
            if (HiddenByUser || mon == null)
            {
                // hidden by you, or its screen was unplugged: don't leave a full-screen window on another monitor
                DashWindow.KillAll();
                _p.LogLine(HiddenByUser ? "Cluster window hidden" : "Cluster screen disconnected: cluster window hidden until it's back");
                return;
            }
            var h = all[0];
            for (int i = 1; i < all.Count; i++) DashWindow.Close(all[i]);   // only ever one cluster window
            if (all.Count > 1) _p.LogLine("Closed " + (all.Count - 1) + " extra cluster window(s)");
            RememberCluster(mon);
            if (DashWindow.Pin(h, mon.Rect)) _p.LogLine("Cluster window moved onto the 8.8\" screen");
            if ((DateTime.Now - _dashLaunched).TotalSeconds > 40 && Environment.TickCount - LastBeat > 25000)
            {
                _p.LogLine("Cluster page stopped responding: reopening it");
                DashWindow.KillAll(); _dashLaunched = DateTime.MinValue; LastBeat = Environment.TickCount;
            }
        }

        // "127.0.0.1:34568", "localhost", "http://[::1]:34568" ... ("null" = sandboxed or file page: not allowed to write)
        string FindLogo(string term)
        {
            var js = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
            try
            {
                ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
                using (var wc = new WebClient())
                {
                    wc.Headers.Add("User-Agent", "ClusterStudio");
                    string res = wc.DownloadString("https://store.steampowered.com/api/storesearch/?cc=us&l=english&term=" + Uri.EscapeDataString(term ?? ""));
                    var found = js.DeserializeObject(res) as Dictionary<string, object>;
                    var items = found != null && found.TryGetValue("items", out var it) ? it as object[] : null;
                    if (items == null || items.Length == 0) return "{\"error\":\"No match on Steam for that name.\"}";
                    var first = items[0] as Dictionary<string, object>;
                    string id = Convert.ToString(first["id"], CultureInfo.InvariantCulture), name = Convert.ToString(first["name"], CultureInfo.InvariantCulture);
                    foreach (var url in new[] { "https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/" + id + "/logo.png",
                                                "https://cdn.cloudflare.steamstatic.com/steam/apps/" + id + "/logo.png",
                                                "https://shared.cloudflare.steamstatic.com/store_item_assets/steam/apps/" + id + "/header.jpg" })
                    {
                        try
                        {
                            byte[] img = wc.DownloadData(url);
                            if (img.Length < 500) continue;
                            string mime = url.EndsWith(".png") ? "image/png" : "image/jpeg";
                            return js.Serialize(new { name, image = "data:" + mime + ";base64," + Convert.ToBase64String(img), transparent = url.EndsWith("logo.png") });
                        }
                        catch { }
                    }
                    return "{\"error\":\"Found the game but not its logo.\"}";
                }
            }
            catch (Exception e) { return js.Serialize(new { error = "Couldn't reach Steam: " + e.Message }); }
        }

        static bool IsLoopback(string v)
        {
            v = v.Trim().ToLowerInvariant();
            int scheme = v.IndexOf("://", StringComparison.Ordinal);
            if (scheme >= 0) { if (!v.StartsWith("http://")) return false; v = v.Substring(scheme + 3); }
            v = v.TrimEnd('/');
            if (v.StartsWith("[")) { int e = v.IndexOf(']'); return e > 0 && v.Substring(1, e - 1) == "::1"; }
            int colon = v.IndexOf(':'); if (colon >= 0) v = v.Substring(0, colon);
            return v == "127.0.0.1" || v == "localhost";
        }

        static bool ReadRequest(NetworkStream ns, out string method, out string path, out string query, out string body, out string host, out string origin)
        {
            method = path = query = body = host = origin = null;
            var buf = new MemoryStream();
            var chunk = new byte[8192];
            int headerEnd = -1, contentLength = 0;
            while (true)
            {
                int n = ns.Read(chunk, 0, chunk.Length);
                if (n <= 0) return false;
                buf.Write(chunk, 0, n);
                var data = buf.GetBuffer();
                int len = (int)buf.Length;
                if (headerEnd < 0)
                {
                    for (int i = 3; i < len; i++)
                        if (data[i - 3] == 13 && data[i - 2] == 10 && data[i - 1] == 13 && data[i] == 10) { headerEnd = i + 1; break; }
                    if (headerEnd < 0) { if (len > 65536) return false; continue; }
                    var head = Encoding.ASCII.GetString(data, 0, headerEnd).Split(new[] { "\r\n" }, StringSplitOptions.None);
                    var first = head[0].Split(' ');
                    if (first.Length < 2) return false;
                    method = first[0].ToUpperInvariant();
                    var target = first[1].Split(new[] { '?' }, 2);
                    path = target[0];
                    query = target.Length > 1 ? target[1] : "";
                    foreach (var h in head)
                    {
                        if (h.StartsWith("Content-Length:", StringComparison.OrdinalIgnoreCase)) int.TryParse(h.Substring(15).Trim(), out contentLength);
                        else if (h.StartsWith("Host:", StringComparison.OrdinalIgnoreCase)) host = h.Substring(5).Trim();
                        else if (h.StartsWith("Origin:", StringComparison.OrdinalIgnoreCase)) origin = h.Substring(7).Trim();
                    }
                    if (contentLength > 48 * 1024 * 1024) return false;
                }
                if (len - headerEnd >= contentLength)
                {
                    body = Encoding.UTF8.GetString(data, headerEnd, contentLength);
                    return true;
                }
            }
        }

        static void Json(NetworkStream ns, string json) => Send(ns, 200, "application/json; charset=utf-8", Encoding.UTF8.GetBytes(json));

        static void Send(NetworkStream ns, int code, string type, byte[] body)
        {
            string status = code == 200 ? "OK" : code == 400 ? "Bad Request" : code == 403 ? "Forbidden" : code == 500 ? "Server Error" : "Not Found";
            var head = Encoding.ASCII.GetBytes("HTTP/1.1 " + code + " " + status + "\r\nContent-Type: " + type +
                "\r\nContent-Length: " + body.Length + "\r\nCache-Control: no-store\r\nConnection: keep-alive\r\nKeep-Alive: timeout=30\r\n\r\n");
            ns.Write(head, 0, head.Length);
            ns.Write(body, 0, body.Length);
        }
    }
}
