// Lian Li 8.8" Universal Screen - LED ring zones for SimHub (v2: per-game profiles)
// Ring: USB 0416:8050, 60 LEDs, 3 x 64-byte packets per frame (0x11, offset, 0, 0, RGB x20)
//
// Logical LED map used by profiles (clockwise from top-left corner):
//   0-23  top     (left -> right)
//   24-29 right   (top -> bottom)
//   30-53 bottom  (right -> left)
//   54-59 left    (bottom -> top)
// RingOffset/RingReverse map logical index 0 onto the physical LED.

using GameReaderCommon;
using SimHub.Plugins;
using System;
using System.Collections.Concurrent;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;

namespace LianLiRing
{
    public class Zone
    {
        public string Name { get; set; } = "Zone";
        public string Type { get; set; } = "rpm";          // rpm | bar | flag
        public int Start { get; set; } = 0;                // logical LED
        public int Length { get; set; } = 24;
        public bool Reverse { get; set; } = false;         // fill from the far end
        public List<int> Leds { get; set; }                // explicit logical LEDs in fill order; overrides Start/Length/Reverse
        public string Property { get; set; } = "";         // SimHub property, or custom:<key>
        public double Min { get; set; } = 0;
        public double Max { get; set; } = 100;
        public bool Invert { get; set; } = false;          // bar: show (max - value); flag: trigger below threshold
        public string ColorMode { get; set; } = "position"; // position (stepped segments) | value (whole bar one colour)
        public List<int[]> Colors { get; set; } = new List<int[]> { new[] { 0, 255, 0 }, new[] { 255, 170, 0 }, new[] { 255, 0, 0 } };
        public int[] Background { get; set; } = { 0, 0, 0 };
        public double Threshold { get; set; } = 0.5;       // flag
        public bool Flash { get; set; } = false;           // flag
        public double BarStartPercent { get; set; } = 60;  // rpm
    }

    public class Profile
    {
        public string Game { get; set; } = "Default";      // SimHub game name; aliases separated by |
        public string ShiftFlash { get; set; } = "all";    // all | zone | off
        public int[] ShiftColor { get; set; } = { 0, 80, 255 };
        public List<Zone> Zones { get; set; } = new List<Zone>();
        public DashInfo Dash { get; set; }                 // only the bits the plugin needs; the studio keeps the rest
    }

    public class DashInfo
    {
        public string accent { get; set; }
        public string bg { get; set; }
        public HitsInfo hits { get; set; }
    }

    public class HitsInfo
    {
        public string ring { get; set; } = "side";    // side (LEDs facing the hit) | all | off
        public string color { get; set; } = "#ff2a00";
        public bool wreck { get; set; } = true;        // ring pulses red and fades when you're wrecked
    }

    public class Config
    {
        public int RingOffset { get; set; } = 0;
        public int RingMaxFps { get; set; } = 30;
        public bool RingWatchOnly { get; set; }     // test: don't drive the ring, only log when it leaves / returns to USB   // ring updates per second at most (lower = gentler on USB)
        public bool RingReverse { get; set; } = false;
        public int Brightness { get; set; } = 100;
        public int FlashHz { get; set; } = 8;
        public double FallbackShiftPercent { get; set; } = 97;   // "Shift at": % of the rev limit that counts as time to shift
        public double AmbientSpeed { get; set; } = 1;           // standby ring/screen colour drift speed
        public double ImpactG { get; set; } = 2.0;              // (old) replaced by HitSensitivity
        public int HitSensitivity { get; set; } = 7;            // 1 = only big crashes .. 10 = every nudge
        public bool HitSwapSides { get; set; } = false;         // for games that report sideways g the other way round
        public int Wf2Port { get; set; } = 23124;               // Wreckfest 2 also sends its telemetry here (0 = off)
        public int[] IdleColor { get; set; } = { 20, 0, 40 };
        public string IdleMode { get; set; } = "ambient";   // no game running: ambient (matches the standby screen) | glow | breathe | off
        public int IdleOffMinutes { get; set; } = 0;         // ring sleeps (goes dark) after this long with no game; 0 = never
        public int ScreenSleepMinutes { get; set; } = 0;     // cluster screen goes black after this long with no game; 0 = never
        public int CustomUdpPort { get; set; } = 34567;     // 0 = off
        public int EditorPort { get; set; } = 34568;        // editor at http://localhost:34568
        public string DashScreen { get; set; } = "auto";      // which screen is the cluster: "auto" (the 8.8" 1920×480) or a saved screen
        public string DashWhenMissing { get; set; } = "hide"; // that screen isn't connected: "hide" the cluster window, or show it on the "main" screen
        public bool AutoLaunchDash { get; set; } = true;    // keep the cluster open on the 8.8" screen while SimHub runs   // open the cluster on the 8.8" screen when SimHub starts
        public List<Profile> Profiles { get; set; } = new List<Profile>();
    }

    [PluginDescription("Drives the Lian Li 8.8\" screen RGB ring with per-game zones")]
    [PluginAuthor("Josef")]
    [PluginName("Lian Li Ring Shift Lights")]
    public class LianLiRingPlugin : IPlugin, IDataPlugin
    {
        const int Leds = 60;
        public PluginManager PluginManager { get; set; }

        Config _c = DefaultConfig();
        internal Config Cfg => _c;
        string _cfgPath, _logPath, _lastGame;
        DateTime _cfgStamp;
        long _lastCfgCheck;

        readonly object _lock = new object();
        byte[][] _frame = Blank();
        bool _dirty = true;
        Thread _worker, _udpThread;
        volatile bool _running;
        UdpClient _udp;
        EditorServer _server;
        int _udpPort = -1;
        readonly ConcurrentDictionary<string, double> _custom = new ConcurrentDictionary<string, double>(StringComparer.OrdinalIgnoreCase);
        readonly ConcurrentDictionary<string, string> _customText = new ConcurrentDictionary<string, string>(StringComparer.OrdinalIgnoreCase);   // e.g. weapon names

        public void Init(PluginManager pluginManager)
        {
            var dir = Path.GetDirectoryName(typeof(LianLiRingPlugin).Assembly.Location);
            _cfgPath = Path.Combine(dir, "LianLiRing.json");
            _limPath = Path.Combine(dir, "LianLiRing", "limiters2.json");   // limiters.json (before 6.29) could hold wrong values: start fresh
            LoadLimiters();
            _logPath = Path.Combine(dir, "LianLiRing.log");
            LoadConfig(true);
            // SimHub is a 32-bit process on most installs: load the libusb build that matches it.
            string arch = Environment.Is64BitProcess ? "x64" : "x86";
            string dll = Path.Combine(dir, "LianLiRing", arch, "libusb-1.0.dll");
            if (File.Exists(dll)) Log(LibUsb.LoadLibrary(dll) != IntPtr.Zero ? "Loaded " + arch + " libusb" : "Failed to load " + dll);
            else Log("libusb not found at " + dll + " (re-run build_and_install.bat)");
            Log("SimHub process is " + (Environment.Is64BitProcess ? "64" : "32") + "-bit");
            _running = true;
            _worker = new Thread(WorkerLoop) { IsBackground = true, Name = "LianLiRing" };
            _worker.Start();
            _wf = new WreckfestFeed(Log);
            new Thread(() => { Thread.Sleep(4000); if (_c.Wf2Port > 0) Wf2Setup = WreckfestFeed.EnsureGameSendsTo(_c.Wf2Port, Log); }) { IsBackground = true }.Start();
            _server = new EditorServer(this);
            _server.Start(_c.EditorPort);
            RegisterActions(pluginManager);
            new Thread(StartCompanion) { IsBackground = true, Name = "LianLiRingApp" }.Start();
            Log("Plugin started (v" + Updater.Short(Updater.PluginVersion) + ")");
            DashWanted = true;
            new Thread(DashKeeper) { IsBackground = true, Name = "LianLiRingDash" }.Start();
        }

        // Keeps the cluster window open: at SimHub start, whenever a game starts, and again if it closes or crashes.
        // If you close it yourself it stays closed until the next game starts.
        void DashKeeper()
        {
            Thread.Sleep(3000);
            while (_running)
            {
                try
                {
                    var c = _c;
                    try { _server.TendDash(); } catch { }
                    if (c != null && c.AutoLaunchDash && DashWanted && !_server.UserClosedDash && !_server.HiddenByUser && _server.ClusterTarget() != null && !_server.DashAlive())
                    {
                        string msg = _server.LaunchDash();
                        if (msg != _lastDashMsg) { _lastDashMsg = msg; Log("Cluster window: " + msg); }
                        if (!msg.StartsWith("Cluster opened")) for (int i = 0; i < 250 && _running; i++) Thread.Sleep(100);   // no screen yet: check again in ~30 s
                    }
                }
                catch (Exception e) { Log("Cluster window: " + e.Message); }
                for (int i = 0; i < 50 && _running; i++) Thread.Sleep(100);
            }
        }

        public void End(PluginManager pluginManager)
        {
            lock (_lock) { _frame = Blank(); _dirty = true; }
            Thread.Sleep(100);
            _running = false;
            try { _udp?.Close(); } catch { }
            _wf?.Stop();
            _server?.Stop();
            try { DashWindow.KillAll(); } catch { }   // close the cluster window with SimHub, so it isn't left frozen on the last frame
            _worker?.Join(1000);
        }

        // ---------- rendering ----------
        // Live preview from the editor (see EditorServer.cs)
        internal volatile PreviewState Preview;
        internal volatile Dictionary<string, object> SimTel;      // editor's demo telemetry (used when no game runs)
        internal int SimTelTick;
        internal volatile Dictionary<string, object> Snapshot = new Dictionary<string, object>();
        internal int SnapSeq, CfgVer;
        internal readonly ConcurrentDictionary<string, byte> Watch = new ConcurrentDictionary<string, byte>(StringComparer.OrdinalIgnoreCase);
        internal void BumpCfg() => Interlocked.Increment(ref CfgVer);

        // Device test bench (Cluster Studio > Devices)
        internal volatile bool RingOpen, ReconnectRing;
        internal volatile string RingError;
        internal volatile int RingFps;
        internal volatile int[][] RawFrame;       // 60 x RGB, physical LED order, shown while fresh
        internal int RawTick;
        internal volatile string ScreenTest = "";
        // Stream Deck / external actions
        internal volatile int Page;
        internal volatile bool RingAsleep;
        int _idleSince = Environment.TickCount;
        internal volatile bool RingOff, FxOff;
        internal long UdpPackets; internal DateTime UdpLast = DateTime.MinValue;
        internal string CurrentGame => _lastGame ?? "";
        internal IEnumerable<string> CustomKeys => _custom.Keys.Concat(_customText.Keys).Distinct(StringComparer.OrdinalIgnoreCase);

        // SimHub calls this ~60 times a second. Anything that throws here would freeze the ring, the cluster and the studio's
        // live data, so failures are caught and written to the log (once every 30 s) instead.
        int _lastErrLog = -100000; string _lastErr;
        public void DataUpdate(PluginManager pm, ref GameData data)
        {
            try { DataUpdateCore(pm, data); }
            catch (Exception e)
            {
                string m = e.GetType().Name + ": " + e.Message;
                if (m != _lastErr || Environment.TickCount - _lastErrLog > 30000) { _lastErr = m; _lastErrLog = Environment.TickCount; Log("Update error: " + e); }
            }
        }

        void DataUpdateCore(PluginManager pm, GameData data)
        {
            if (Environment.TickCount - _lastCfgCheck > 2000) { _lastCfgCheck = Environment.TickCount; LoadConfig(false); }

            bool running = data.GameRunning && data.NewData != null;
            string game = running ? (data.GameName ?? "") : "";
            bool open = data.GameRunning;   // the game is open, even if it isn't sending car data yet (menus, loading)
            string openGame = open ? (data.GameName ?? "") : "";
            string selected = Str(pm, "DataCorePlugin.CurrentGame") ?? data.GameName ?? "";   // the game picked in SimHub
            string phase = Phase(pm, open, running);
            string raceMode = RaceMode(pm, running);
            if (open && _c != null && IsWf2(openGame)) _wf?.FromSimHub(pm.GetPropertyValue("DataCorePlugin.GameRawData"));
            if (running && _c != null) ImpactUpdate(pm, _c, game); else if (!open) ResetDamage();
            SaveLimitersSoon();
            if (open && openGame != _lastOpenGame) { _lastOpenGame = openGame; DashWanted = true; if (_server != null) _server.UserClosedDash = false; }   // a game started: make sure the cluster is up
            if (!open) _lastOpenGame = "";
            var pv = Preview;
            if (pv != null && Environment.TickCount - pv.Tick > 4000) { Preview = pv = null; BumpCfg(); }
            var st = SimTel;
            if (st != null && Environment.TickCount - SimTelTick > 4000) { SimTel = st = null; }
            bool sim = !running && pv != null && st != null;

            Config c = pv?.Config ?? _c;
            Profile p = null;
            int pIndex = -1;
            if (pv != null) { pIndex = pv.Profile; p = (pIndex >= 0 && pIndex < c.Profiles.Count) ? c.Profiles[pIndex] : null; }
            else if (running) { p = FindProfile(c, game); pIndex = p == null ? -1 : c.Profiles.IndexOf(p); }

            if (running && game != _lastGame) { RememberView(_lastGame, game); _lastGame = game; Log("Game detected: \"" + game + "\" -> profile \"" + (FindProfile(_c, game)?.Game ?? "none") + "\""); }

            double rpmPct = sim ? SimNum(st, "_RpmPct") : running ? RpmPercent(pm) : 0;
            bool shift = sim ? SimNum(st, "_Shift") > 0 : running && IsShift(pm, c);

            // ---- ring ----
            var frame = new byte[Leds][];
            bool idle = p == null || (!running && !sim);
            if (!idle || pv != null) _idleSince = Environment.TickCount;   // studio open or a game running keeps it awake
            double idleMin = (Environment.TickCount - _idleSince) / 60000.0;
            RingAsleep = idle && c.IdleOffMinutes > 0 && idleMin >= c.IdleOffMinutes;
            if (idle)
            {
                string mode = (c.IdleMode ?? "glow").ToLowerInvariant();
                if (RingAsleep || mode == "off") Fill(frame, new[] { 0, 0, 0 }, c);
                else if (mode == "ambient" && AmbientFrame != null && Environment.TickCount - AmbientTick < 1500)
                {
                    // the cluster's standby screen sends the colours along its edges: the ring shows exactly that
                    var af = AmbientFrame;
                    for (int i = 0; i < Leds && i < af.Length; i++)
                    {
                        int phys = (((c.RingReverse ? -i : i) + c.RingOffset) % Leds + Leds) % Leds;
                        frame[phys] = Scale(af[i], c);
                    }
                }
                else if (mode == "ambient")
                {
                    // slow lava-lamp drift in the colours of the selected game's dash, like the standby screen
                    var sp = FindProfile(c, open ? openGame : selected);
                    int[] a = Hex(sp?.Dash?.accent) ?? c.IdleColor ?? new[] { 255, 59, 48 };
                    double t = Environment.TickCount / 1000.0 * Math.Max(0.1, c.AmbientSpeed);
                    for (int i = 0; i < Leds; i++)
                    {
                        double u = i / (double)Leds * Math.PI * 2;
                        double k = 0.55 * (0.5 + 0.5 * Math.Sin(u + t * 0.35)) + 0.45 * (0.5 + 0.5 * Math.Sin(2 * u - t * 0.23 + 1.3));
                        double hi = Math.Max(0, Math.Sin(u * 3 + t * 0.17) - 0.75) * 2.4;   // the odd brighter blob
                        double lv = 0.08 + 0.92 * k * k;
                        var col = new[] { Clamp255(a[0] * lv + 255 * hi * 0.35), Clamp255(a[1] * lv + 255 * hi * 0.35), Clamp255(a[2] * lv + 255 * hi * 0.35) };
                        int phys = (((c.RingReverse ? -i : i) + c.RingOffset) % Leds + Leds) % Leds;
                        frame[phys] = Scale(col, c);
                    }
                }
                else if (mode == "breathe")
                {
                    double k = 0.15 + 0.85 * (0.5 + 0.5 * Math.Sin(Environment.TickCount / 1000.0 * 1.6));
                    var ic = c.IdleColor ?? new[] { 20, 0, 40 };
                    Fill(frame, new[] { (int)(ic[0] * k), (int)(ic[1] * k), (int)(ic[2] * k) }, c);
                }
                else Fill(frame, c.IdleColor, c);
            }
            else
            {
                Fill(frame, new[] { 0, 0, 0 }, c);
                bool flashOn = ((long)Environment.TickCount * c.FlashHz * 2 / 1000) % 2 == 0;
                foreach (var z in p.Zones)
                {
                    string type = (z.Type ?? "").ToLowerInvariant();
                    double level;
                    if (type == "rpm") level = Clamp01((rpmPct - z.BarStartPercent) / Math.Max(1, 100 - z.BarStartPercent));
                    else
                    {
                        double raw = sim ? SimNum(st, z.Property) : Read(pm, z.Property);
                        if (double.IsNaN(raw)) level = double.NaN;
                        else if (type == "flag") level = (z.Invert ? raw < z.Threshold : raw > z.Threshold) ? 1 : 0;
                        else { level = Clamp01((raw - z.Min) / (z.Max - z.Min == 0 ? 1 : z.Max - z.Min)); if (z.Invert) level = 1 - level; }
                    }
                    DrawZone(frame, z, type, level, shift, flashOn, p, c);
                }
                if (shift && p.ShiftFlash == "all") Fill(frame, flashOn ? p.ShiftColor : new[] { 0, 0, 0 }, c);
            }
            var testFrame = RawFrame;
            if (testFrame != null && Environment.TickCount - RawTick < 1500)
                for (int i = 0; i < Leds && i < testFrame.Length; i++) frame[i] = Scale(testFrame[i], c);
            // ignition: a quick sweep around the ring when you set off
            int sinceDrive = Environment.TickCount - _driveStart;
            if (sinceDrive < 1300 && p != null && (phase == "drive" || sim))
            {
                double t = sinceDrive / 1300.0, k = t < 0.5 ? t / 0.5 : 1 - (t - 0.5) / 0.5;
                int lit = (int)Math.Round(k * Leds);
                var col = Scale(p.ShiftColor ?? new[] { 255, 255, 255 }, c);
                for (int i = 0; i < Leds; i++)
                {
                    int phys = (((c.RingReverse ? -i : i) + c.RingOffset) % Leds + Leds) % Leds;
                    frame[phys] = i < lit ? col : new byte[3];
                }
            }
            if (running && p != null && !sim) HitRing(frame, p, c);
            if (RingOff) frame = Blank();
            lock (_lock) { _frame = frame; _dirty = true; }

            // ---- telemetry snapshot for the screen + editor (SSE stream) ----
            var snap = new Dictionary<string, object>
            {
                ["_Running"] = running, ["_Game"] = game, ["_PageVer"] = _server?.PageVer, ["_Preview"] = pv != null, ["_Sim"] = sim,
                ["_Profile"] = pIndex, ["_CfgVer"] = CfgVer, ["_RpmPct"] = Math.Round(rpmPct, 2), ["_Shift"] = shift, ["_Limiter"] = running ? Math.Round(LearnedLimiter) : 0,
                ["_Matched"] = running ? FindProfile(_c, game)?.Game : null, ["_ScreenTest"] = ScreenTest,
                ["_Page"] = pv != null ? pv.Page : Page, ["_FxOff"] = FxOff, ["_RingOff"] = RingOff,
                ["_IdleSec"] = idle ? (int)((Environment.TickCount - _idleSince) / 1000) : 0, ["_RingAsleep"] = RingAsleep,
                ["_Phase"] = ForcePhase != null && pv != null && Environment.TickCount - ForceTick < 20000 ? ForcePhase : phase,
                ["_Hold"] = _hold, ["_Mode"] = raceMode, ["_Sub"] = RaceSub(pm, raceMode),
                ["_CarPI"] = open ? Plain(pm, "DataCorePlugin.GameRawData.CarPerformanceIndex") : null,
                ["_CarClass"] = open ? Plain(pm, "DataCorePlugin.GameRawData.CarClass") : null,
                ["_Drive"] = open ? Plain(pm, "DataCorePlugin.GameRawData.DrivetrainType") : null,
                ["_Cyl"] = open ? Plain(pm, "DataCorePlugin.GameRawData.NumCylinders") : null,
                ["_CarGroup"] = open ? Plain(pm, "DataCorePlugin.GameRawData.CarGroup") : null,
                ["_CarOrdinal"] = open ? Plain(pm, "DataCorePlugin.GameRawData.CarOrdinal") : null,
                ["_Diag"] = open ? new Dictionary<string, object> {
                    ["IsRaceOn"] = Plain(pm, "DataCorePlugin.GameRawData.IsRaceOn"), ["RawRpm"] = Plain(pm, "DataCorePlugin.GameRawData.CurrentEngineRpm"),
                    ["Running"] = running, ["Session"] = Str(pm, "DataCorePlugin.GameData.SessionTypeName"), ["Position"] = Plain(pm, "DataCorePlugin.GameData.Position"),
                    ["TotalLaps"] = Plain(pm, "DataCorePlugin.GameData.TotalLaps"), ["Lap"] = Plain(pm, "DataCorePlugin.GameData.CurrentLap"),
                    ["Smash"] = Plain(pm, "DataCorePlugin.GameRawData.SmashableVelDiff"),
                    ["Wf2"] = _wf != null && _wf.Fresh ? _wf.Source + " health " + _wf.Health + " mode " + _wf.GameMode + " status " + _wf.Status : (Wf2Setup ?? "no feed") } : null, ["_Intro"] = IntroSeq, ["_Forced"] = ForcePhase != null && pv != null && Environment.TickCount - ForceTick < 20000,
                ["_Best"] = open ? Plain(pm, "DataCorePlugin.GameData.BestLapTime") : null,
                ["_Pos"] = open ? Plain(pm, "DataCorePlugin.GameData.Position") : null, ["_Open"] = open, ["_OpenGame"] = openGame, ["_Selected"] = selected,
                ["_SelProfile"] = ProfileIndex(c, open ? openGame : selected),
                ["_Car"] = open ? Str(pm, "DataCorePlugin.GameData.CarModel") : null,
                ["_Track"] = open ? Str(pm, "DataCorePlugin.GameData.TrackName") : null,
                ["_Session"] = open ? Str(pm, "DataCorePlugin.GameData.SessionTypeName") : null
            };
            if (sim) { foreach (var kv in st) if (!kv.Key.StartsWith("_")) snap[kv.Key] = kv.Value; }
            else if (running)
            {
                foreach (var key in Watch.Keys)
                {
                    if (key.StartsWith("_") || key.StartsWith("custom:", StringComparison.OrdinalIgnoreCase) || key.StartsWith("Cluster.", StringComparison.OrdinalIgnoreCase)) continue;
                    snap[key] = Plain(pm, key);
                }
                foreach (var kv in _custom) snap["custom:" + kv.Key] = kv.Value;
                foreach (var kv in _customText) snap["custom:" + kv.Key] = kv.Value;
                foreach (var kv in _cluster) snap[kv.Key] = kv.Value;
                if (!UdpHitFresh) snap["custom:hit"] = Impact ? 1 : 0;
            }
            Snapshot = snap;
            Interlocked.Increment(ref SnapSeq);
        }

        // idle: no game open | menu: open but not driving (menus, loading, paused, on the grid before moving) | drive
        string _phase = "idle", _lastOpenGame = "", _phaseTrack = "";
        int _driveStart = -100000, _driveLast;
        bool _drove;
        internal volatile bool DashWanted;
        internal volatile int IntroSeq;
        internal volatile int[][] AmbientFrame; internal int AmbientTick;
        internal volatile string ForcePhase;
        internal int ForceTick;
        string _hold = "";   // why we're on the hold screen: paused, menu, replay, loading, grid
        string _lastDashMsg;

        // drive as soon as the car is loaded and sending data; pauses and replays stay on the dash.
        // menu = game open but no car yet (title screen, loading a race, event menus)
        // The car is "present" while the game is sending car data, even if it says the race isn't on:
        // Forza reports IsRaceOn = 0 during pause, rewind and the 3-2-1 countdown, but keeps streaming the car (engine RPM etc.).
        double _rawStamp = double.NaN; int _rawStampTick = -100000, _carGone = -100000;
        bool CarPresent(PluginManager pm, bool running)
        {
            if (running) return true;
            int now = Environment.TickCount;
            double ts = Num(pm, "DataCorePlugin.GameRawData.TimestampMS");
            if (!double.IsNaN(ts) && ts != _rawStamp) { _rawStamp = ts; _rawStampTick = now; }
            bool fresh = now - _rawStampTick < 1500;
            double rpm = Num(pm, "DataCorePlugin.GameRawData.CurrentEngineRpm");
            return fresh && rpm > 0;
        }

        // idle: game closed | menu: game open, no car (title screen, loading an event) | drive: car loaded
        string Phase(PluginManager pm, bool open, bool running)
        {
            int now = Environment.TickCount;
            if (!open) { _drove = false; _phaseTrack = ""; _hold = ""; return _phase = "idle"; }
            bool car = CarPresent(pm, running) && !Truthy(pm, "DataCorePlugin.GameInMenu");
            if (car) _carGone = now;
            string next = car || (_phase == "drive" && now - _carGone < 4000) ? "drive" : "menu";   // ride out short gaps
            _hold = next == "menu" ? (_drove ? "between" : "loading") : "";
            if (next == "drive") { if (_phase != "drive") _driveStart = now; _driveLast = now; _drove = true; }
            return _phase = next;
        }

        // race | free roam | qualify | practice | time trial | hot lap ... from the game's session type, or for games that don't say (Forza), from whether you have a race position
        string RaceMode(PluginManager pm, bool running)
        {
            if (!running) { _raceKey = ""; return ""; }
            string st = (Str(pm, "DataCorePlugin.GameData.SessionTypeName") ?? "").Trim().ToLowerInvariant().Replace('_', ' ');   // AC EVO says AC_TIME_ATTACK, AC_PRACTICE ...
            if (_wf != null && _wf.Fresh && IsWf2(_lastGame))   // Wreckfest 2 says which event this is
            {
                if (_wf.GameMode == 1) return "deathmatch";
                if (_wf.GameMode == 2) return "derby";
                if (_wf.GameMode == 0) return "race";
            }
            if (st.Contains("qual")) return "qualify";
            if (st.Contains("practice") || st.Contains("warm")) return "practice";
            if (st.Contains("hot") || st.Contains("time trial") || st.Contains("timetrial") || st.Contains("time attack")) return "time trial";
            if (st.Contains("drift")) return "drift";
            if (st.Contains("derby") || st.Contains("demolition")) return "derby";
            double pos = Num(pm, "DataCorePlugin.GameData.Position");
            if (st.Contains("race") || pos > 0) return "race";
            return "free roam";
        }

        // circuit (laps) or sprint (A to B). Games that report total laps say so; Forza doesn't, so a race counts as a
        // sprint until you complete a lap.
        string _raceKey = ""; bool _lapped;
        string RaceSub(PluginManager pm, string mode)
        {
            if (mode != "race") { _lapped = false; return ""; }
            string key = (Str(pm, "DataCorePlugin.GameData.TrackName") ?? "") + "|" + (Str(pm, "DataCorePlugin.GameData.SessionTypeName") ?? "");
            if (key != _raceKey) { _raceKey = key; _lapped = false; }
            double total = Num(pm, "DataCorePlugin.GameData.TotalLaps"), lap = Num(pm, "DataCorePlugin.GameData.CompletedLaps");
            if (double.IsNaN(lap)) lap = Num(pm, "DataCorePlugin.GameRawData.LapNumber");
            if (lap >= 1) _lapped = true;
            if (total > 1 || _lapped) return "circuit";
            return "sprint";
        }

        static int Clamp255(double v) => (int)Math.Max(0, Math.Min(255, v));

        static int[] Hex(string h)
        {
            if (string.IsNullOrEmpty(h)) return null;
            h = h.Trim().TrimStart('#');
            if (h.Length == 3) h = new string(new[] { h[0], h[0], h[1], h[1], h[2], h[2] });
            if (h.Length < 6 || !int.TryParse(h.Substring(0, 6), NumberStyles.HexNumber, CultureInfo.InvariantCulture, out int v)) return null;
            return new[] { (v >> 16) & 255, (v >> 8) & 255, v & 255 };
        }

        static string Str(PluginManager pm, string prop)
        {
            try { var v = pm.GetPropertyValue(prop); var s = v == null ? null : Convert.ToString(v, CultureInfo.InvariantCulture); return string.IsNullOrWhiteSpace(s) ? null : s; }
            catch { return null; }
        }

        static bool Truthy(PluginManager pm, string prop)
        {
            try { var v = pm.GetPropertyValue(prop); return v is bool b ? b : (TryD(v, out var d) && d != 0); }
            catch { return false; }
        }

        int ProfileIndex(Config c, string g)
        {
            if (string.IsNullOrEmpty(g) || c?.Profiles == null) return -1;
            var p = FindProfile(c, g);
            return p == null ? -1 : c.Profiles.IndexOf(p);
        }

        static double SimNum(Dictionary<string, object> st, string key)
        {
            if (st == null || string.IsNullOrEmpty(key) || !st.TryGetValue(key.Trim(), out var v) || v == null) return double.NaN;
            return TryD(v, out var d) ? d : double.NaN;
        }

        static object Plain(PluginManager pm, string prop)
        {
            try
            {
                var v = pm.GetPropertyValue(prop);
                if (v == null) return null;
                if (v is bool || v is string) return v;
                if (v is TimeSpan ts) return Math.Round(ts.TotalSeconds, 3);
                if (v is IConvertible) { try { return Math.Round(Convert.ToDouble(v, CultureInfo.InvariantCulture), 4); } catch { } }
                return v.ToString();
            }
            catch { return null; }
        }

        // Each game keeps the view you last picked, so switching games doesn't carry one game's page into another
        readonly Dictionary<string, int> _viewByProfile = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
        void RememberView(string from, string to)
        {
            string a = FindProfile(_c, from ?? "")?.Game, b = FindProfile(_c, to ?? "")?.Game;
            if (a == b) return;
            if (a != null) _viewByProfile[a] = Page;
            Page = b != null && _viewByProfile.TryGetValue(b, out int v) ? v : 0;
            Interlocked.Increment(ref SnapSeq);
        }

        // When SimHub starts, start the Cluster Studio app (tray icon, updates) too if it's installed but not running,
        // e.g. after it was quit from the tray. Only at SimHub start: quitting it mid-session keeps it closed.
        void StartCompanion()
        {
            try
            {
                Thread.Sleep(8000);
                if (!EditorServer.Companion("GET", "/api/_host/status", null).Contains("\"missing\":true")) return;
                string drive = Path.GetPathRoot(Environment.GetFolderPath(Environment.SpecialFolder.Windows)) ?? @"C:\";
                string exe = Path.Combine(drive, "ClusterStudio", "Cluster Studio.exe");
                if (!File.Exists(exe)) return;
                System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(exe, "--server") { UseShellExecute = true, WorkingDirectory = Path.GetDirectoryName(exe) });
                Log("Started the Cluster Studio app (tray icon, updates)");
            }
            catch (Exception e) { Log("Couldn't start the Cluster Studio app: " + e.Message); }
        }

        // SimHub > Controls and events: wheel buttons, button boxes and SimHub's Stream Deck plugin can trigger these
        // with no web request. Views cycle within whichever game is running (its pages in Cluster Studio).
        void RegisterActions(PluginManager pm)
        {
            var t = typeof(LianLiRingPlugin);
            Action<string, string> add = (name, action) =>
            {
                try { pm.AddAction(name, t, (m, s) => { try { DoAction(action.Split('?')[0], action.Contains("=") ? action.Split('=')[1] : null); } catch (Exception e) { Log("Action error: " + e.Message); } }, (m, s) => { }); }
                catch (Exception e) { Log("Couldn't register SimHub action " + name + ": " + e.Message); }
            };
            add("NextView", "page-next");
            add("PreviousView", "page-prev");
            for (int i = 1; i <= 8; i++) add("View" + i, "page?value=" + i);
            add("ToggleDisplay", "display-toggle");
            add("HideDisplay", "display-hide");
            add("ShowDisplay", "display-show");
            add("BrightnessUp", "brightness-up");
            add("BrightnessDown", "brightness-down");
            add("ToggleRing", "ring-toggle");
            add("ToggleEffects", "effects-toggle");
            add("ReplayStartup", "startup");
            add("ForgetRevLimiter", "limiter-forget");
            Log("SimHub actions registered (Controls and events)");
        }

        internal Config CurrentConfig => _c;
        internal string ConfigPath => _cfgPath;
        internal void LogLine(string m) => Log(m);
        // Actions for Stream Deck, button boxes, scripts: GET/POST http://127.0.0.1:34568/api/action/<name>
        internal object DoAction(string name, string value)
        {
            name = (name ?? "").ToLowerInvariant();
            int.TryParse(value, out int v);
            if (!name.StartsWith("wf2")) Log("Action: " + name + (string.IsNullOrEmpty(value) ? "" : " " + value));   // Stream Deck / studio buttons, so page changes can be traced
            switch (name)
            {
                case "page-next": Page++; break;
                case "page-prev": Page--; break;   // the cluster wraps it around this game's views
                case "page": Page = Math.Max(0, v - 1); break;
                case "brightness-up": _c.Brightness = Math.Min(100, _c.Brightness + 10); break;
                case "brightness-down": _c.Brightness = Math.Max(5, _c.Brightness - 10); break;
                case "brightness": _c.Brightness = Math.Max(0, Math.Min(100, v)); break;
                case "ring-toggle": RingOff = !RingOff; break;
                case "effects-toggle": FxOff = !FxOff; break;
                case "startup": IntroSeq++; _driveStart = Environment.TickCount; break;          // replay the startup animation
                case "show-idle": ForcePhase = "idle"; ForceTick = Environment.TickCount; break;   // preview a screen for 20 s
                case "show-hold": ForcePhase = "menu"; ForceTick = Environment.TickCount; break;
                case "show-drive": ForcePhase = null; break;
                case "display-hide": return new { ok = true, message = _server.SetDashHidden(true) };
                case "display-show": return new { ok = true, message = _server.SetDashHidden(false) };
                case "limiter-forget": return new { ok = true, message = ForgetLimiter() };
                case "display-toggle": return new { ok = true, message = _server.SetDashHidden(!_server.HiddenByUser) };
                case "wf2-setup": return new { ok = true, message = Wf2Setup = WreckfestFeed.EnsureGameSendsTo(_c.Wf2Port > 0 ? _c.Wf2Port : 23124, Log), receiving = _wf != null && _wf.Fresh, source = _wf?.Source };
                default: return new { ok = false, error = "Unknown action. Try page-next, page-prev, page?value=2, brightness-up, brightness-down, ring-toggle, effects-toggle, startup, show-idle, show-hold, show-drive" };
            }
            Interlocked.Increment(ref SnapSeq);
            return new { ok = true, action = name, page = Page + 1, brightness = _c.Brightness, ringOff = RingOff, effectsOff = FxOff };
        }

        internal string[] LogTail(int n)
        {
            try { var all = File.ReadAllLines(_logPath); return all.Skip(Math.Max(0, all.Length - n)).ToArray(); }
            catch { return new string[0]; }
        }

        static Profile FindProfile(Config c, string game)
        {
            string g = Norm(game);
            Profile exact = null, partial = null, def = null;
            foreach (var p in c.Profiles)
            {
                foreach (var alias in (p.Game ?? "").Split('|'))
                {
                    string a = Norm(alias);
                    if (a.Length == 0) continue;
                    if (a == "default") { def = def ?? p; continue; }
                    if (a == g) exact = exact ?? p;
                    else if (g.Length > 0 && (g.Contains(a) || a.Contains(g))) partial = partial ?? p;
                }
            }
            if (exact != null || partial != null) return exact ?? partial;
            // same game series under another name: SimHub's code (FH5) vs. the full name (ForzaHorizon6), and so on
            string fam = Family(g);
            if (fam != null)
                foreach (var p in c.Profiles)
                    foreach (var alias in (p.Game ?? "").Split('|'))
                        if (Family(Norm(alias)) == fam) return p;
            return def;
        }

        static string Family(string n)
        {
            if (string.IsNullOrEmpty(n)) return null;
            if (n.Contains("forzahorizon") || System.Text.RegularExpressions.Regex.IsMatch(n, "^fh\\d*$")) return "forzahorizon";
            if (n.Contains("forzamotorsport") || System.Text.RegularExpressions.Regex.IsMatch(n, "^fm\\d*$")) return "forzamotorsport";
            if (n.StartsWith("wreckfest")) return "wreckfest";
            if (n.StartsWith("beamng")) return "beamng";
            if (n.StartsWith("assettocorsacompetizione") || n == "acc") return "acc";
            if (n.StartsWith("assettocorsaevo") || n == "ace") return "acevo";
            if (n.StartsWith("assettocorsa") || n == "ac") return "ac";
            return null;
        }

        static string Norm(string s) => new string((s ?? "").ToLowerInvariant().Where(char.IsLetterOrDigit).ToArray());

        // Shift lights: SimHub's RPM % and redline, plus our own reading against the car's real rev limiter.
        // Some games (Forza) report a max RPM above where the limiter actually cuts in, so the bar never filled.
        // We learn each car's limiter from the highest RPM it reaches at full throttle.
        readonly Dictionary<string, double> _limiter = new Dictionary<string, double>();
        // learned limiters are kept on disk, so each car only needs to hit its limiter once, ever
        string _limPath; volatile bool _limDirty; int _limSaved;
        void LoadLimiters()
        {
            try
            {
                if (!File.Exists(_limPath)) return;
                foreach (var kv in new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(File.ReadAllText(_limPath)))
                    if (TryD(kv.Value, out var d) && d > 0) _limiter[kv.Key] = d;
            }
            catch (Exception e) { Log("Limiter memory not loaded: " + e.Message); }
        }
        void SaveLimitersSoon()
        {
            if (!_limDirty || Environment.TickCount - _limSaved < 20000) return;
            _limDirty = false; _limSaved = Environment.TickCount;
            Dictionary<string, double> copy; lock (_limiter) copy = new Dictionary<string, double>(_limiter);
            ThreadPool.QueueUserWorkItem(_ => { try { Directory.CreateDirectory(Path.GetDirectoryName(_limPath)); File.WriteAllText(_limPath, new JavaScriptSerializer().Serialize(copy)); } catch { } });
        }
        string _carKey = "", _winCar = "";
        readonly Queue<KeyValuePair<int, double>> _win = new Queue<KeyValuePair<int, double>>();
        readonly Dictionary<int, double> _cand = new Dictionary<int, double>();
        readonly Queue<double> _spdWin = new Queue<double>();
        static bool LearnsLimiter(string game) => !string.IsNullOrEmpty(game) && (game.IndexOf("Forza", StringComparison.OrdinalIgnoreCase) >= 0 || game.StartsWith("FH") || game.StartsWith("FM"));   // steady full-throttle revs per gear, waiting for a second gear to agree
        internal string CurrentCarKey => _carKey;
        internal double LearnedLimiter { get { if (!LearnsLimiter(_lastGame)) return 0; lock (_limiter) return _limiter.TryGetValue(_carKey ?? "", out var v) ? v : 0; } }
        internal string ForgetLimiter()
        {
            lock (_limiter) _limiter.Remove(_carKey ?? "");
            _cand.Clear(); _limDirty = true; _limSaved = 0;
            Log("Rev limiter forgotten for " + _carKey + ": using the game's max RPM until it's learned again");
            return "Using the game's max RPM for this car until its limiter is learned again.";
        }

        bool IsShift(PluginManager pm, Config c)
        {
            double red = Num(pm, "DataCorePlugin.GameData.CarSettings_RPMRedLineReached");
            return (!double.IsNaN(red) && red > 0) || RpmPercent(pm) >= c.FallbackShiftPercent;
        }

        double RpmPercent(PluginManager pm)
        {
            double sh = Num(pm, "DataCorePlugin.GameData.CarSettings_CurrentDisplayedRPMPercent");
            double rpm = Num(pm, "DataCorePlugin.GameData.Rpms"), max = Num(pm, "DataCorePlugin.GameData.MaxRpm");
            double own = 0;
            if (!double.IsNaN(rpm) && max > 0)
            {
                string car = (Str(pm, "DataCorePlugin.GameData.CarId") ?? Str(pm, "DataCorePlugin.GameData.CarModel") ?? "") + "|" + Math.Round(max);
                if (car != _carKey) _carKey = car;
                if (car != _winCar) { _winCar = car; _win.Clear(); _spdWin.Clear(); _cand.Clear(); }
                // Only Forza reports a max RPM above where the engine really cuts out, so only Forza learns the limiter.
                // Every other game's max RPM is the real limiter (learning there kept picking up full-throttle stretches
                // in high gears and flashing far too early).
                bool learn = LearnsLimiter(_lastGame);
                double lim = 0;
                if (learn) _limiter.TryGetValue(car, out lim);
                double thr = Num(pm, "DataCorePlugin.GameData.Throttle");
                // on the limiter the revs bounce in a narrow band at full throttle: that band's top is the limiter
                int now = Environment.TickCount;
                double spd = Num(pm, "DataCorePlugin.GameData.SpeedKmh");
                _win.Enqueue(new KeyValuePair<int, double>(now, rpm));
                _spdWin.Enqueue(double.IsNaN(spd) ? -1 : spd);
                while (_win.Count > 0 && now - _win.Peek().Key > 500) { _win.Dequeue(); _spdWin.Dequeue(); }
                // On the limiter the car can't gain speed in that gear; accelerating hard in a high gear it still does.
                bool speedFlat = _spdWin.Count > 0 && _spdWin.Min() >= 0 && _spdWin.Max() - _spdWin.Min() <= 1.0;
                if (learn && speedFlat && !double.IsNaN(thr) && thr > 85 && rpm >= max * 0.8 && _win.Count >= 12 && now - _win.Peek().Key >= 400)
                {
                    double lo = _win.Min(k => k.Value), hi = _win.Max(k => k.Value);
                    double gear = Num(pm, "DataCorePlugin.GameData.Gear");
                    if (hi - lo <= max * 0.03 && Math.Abs(rpm - _win.Peek().Value) <= max * 0.01 && hi <= max * 1.02 && !double.IsNaN(gear) && gear >= 1)
                    {
                        if (lim > 0 && hi > lim) { lim = hi; lock (_limiter) _limiter[car] = lim; _limDirty = true; _cand.Clear(); }   // higher than we knew: always safe (the flash only comes later)
                        else if (lim <= 0 || hi < lim * 0.97)
                        {
                            // A new or lower limiter is only believed once the revs top out at the same place in two different gears.
                            // A real limiter is the same in every gear; top speed on a straight, traction control or a long
                            // full-throttle corner only holds the revs steady in one gear, and that used to get learned as the limiter.
                            int g = (int)gear;
                            _cand[g] = hi;
                            var agree = _cand.Where(k => k.Key != g && Math.Abs(k.Value - hi) <= max * 0.015).ToList();
                            if (agree.Count > 0)
                            {
                                lim = Math.Max(hi, agree.Max(k => k.Value));
                                lock (_limiter) _limiter[car] = lim; _limDirty = true; _cand.Clear();
                                Log("Rev limiter learned for " + car + ": " + Math.Round(lim) + " rpm (gears " + g + " and " + agree[0].Key + ")");
                            }
                        }
                    }
                }
                double top = lim > 0 ? Math.Min(lim, max) : max;
                own = rpm / top * 100;
            }
            return double.IsNaN(sh) ? own : Math.Max(sh, own);
        }

        void DrawZone(byte[][] f, Zone z, string type, double level, bool shift, bool flashOn, Profile p, Config c)
        {
            int len = ZoneLen(z);
            if (len == 0) return;
            var bg = z.Background;   // black = see-through, so zones underneath stay visible
            if (bg != null && bg.Length >= 3 && bg[0] + bg[1] + bg[2] > 0) for (int i = 0; i < len; i++) Put(f, z, i, len, bg, c);
            if (type == "rpm" && shift && p.ShiftFlash == "zone")
            {
                if (flashOn) for (int i = 0; i < len; i++) Put(f, z, i, len, p.ShiftColor, c);
                return;
            }
            if (double.IsNaN(level)) return;
            var cols = z.Colors != null && z.Colors.Count > 0 ? z.Colors : new List<int[]> { new[] { 255, 255, 255 } };
            if (type == "flag")
            {
                if (level > 0.5 && (!z.Flash || flashOn)) for (int i = 0; i < len; i++) Put(f, z, i, len, cols[0], c);
                return;
            }
            int lit = (int)Math.Round(level * len);
            int[] valueCol = Gradient(cols, level);
            for (int i = 0; i < lit; i++)
                Put(f, z, i, len, z.ColorMode == "value" ? valueCol : cols[Math.Min(cols.Count - 1, i * cols.Count / len)], c);
        }

        static int[] Gradient(List<int[]> cols, double t)
        {
            if (cols.Count == 1) return cols[0];
            double x = t * (cols.Count - 1);
            int i = Math.Min(cols.Count - 2, (int)x);
            double k = x - i;
            var a = cols[i]; var b = cols[i + 1];
            return new[] { (int)(a[0] + (b[0] - a[0]) * k), (int)(a[1] + (b[1] - a[1]) * k), (int)(a[2] + (b[2] - a[2]) * k) };
        }

        static int ZoneLen(Zone z) => z.Leds != null && z.Leds.Count > 0 ? Math.Min(Leds, z.Leds.Count) : Math.Max(0, Math.Min(Leds, z.Length));

        // i = position along the zone (0 = fill start)
        static void Put(byte[][] f, Zone z, int i, int len, int[] col, Config c)
        {
            int logical = z.Leds != null && z.Leds.Count > 0 ? z.Leds[Math.Min(i, z.Leds.Count - 1)] : z.Start + (z.Reverse ? len - 1 - i : i);
            int phys = (c.RingReverse ? -logical : logical) + c.RingOffset;
            phys = ((phys % Leds) + Leds) % Leds;
            f[phys] = Scale(col, c);
        }

        static void Fill(byte[][] f, int[] col, Config c) { var b = Scale(col, c); for (int i = 0; i < Leds; i++) f[i] = b; }

        static byte[] Scale(int[] col, Config c)
        {
            if (col == null || col.Length < 3) return new byte[3];
            double k = Math.Max(0, Math.Min(100, c.Brightness)) / 100.0;
            return new[] { B(col[0] * k), B(col[1] * k), B(col[2] * k) };
        }

        static byte B(double v) => (byte)Math.Max(0, Math.Min(255, v));
        static double Clamp01(double v) => double.IsNaN(v) ? 0 : Math.Max(0, Math.Min(1, v));
        static byte[][] Blank() { var f = new byte[Leds][]; for (int i = 0; i < Leds; i++) f[i] = new byte[3]; return f; }

        // ---- hits, health and damage ----
        // Most games don't report hits, so we spot them as a sudden change in g-force (the direction of that change says
        // which side you were hit from). Wreckfest 2 also tells us when a part gets damaged and by how much health,
        // which is both more sensitive and exact about the side. Everything ends up in Cluster.* properties.
        internal WreckfestFeed _wf; internal string Wf2Setup;
        readonly ConcurrentDictionary<string, object> _cluster = new ConcurrentDictionary<string, object>(StringComparer.OrdinalIgnoreCase);
        double _gSmooth, _hAvg, _lastSmash, _prevSurge = double.NaN, _prevSway = double.NaN, _wear;
        int _samples, _impactUntil, _hitUdpTick = -1000000, _hitSeq, _lastHitTick = -100000, _lastHealth = -1, _wreckTick = -100000, _lastColl = int.MinValue;
        double _impactG, _hitSev, _hitAngle; byte[] _lastParts; bool _wrecked; string _dmgGame = "";
        bool Impact => Environment.TickCount - _impactUntil < 0;
        bool UdpHitFresh => Environment.TickCount - _hitUdpTick < 15000;   // a mod sending "hit" over UDP takes priority
        static bool IsWf2(string g) => (g ?? "").IndexOf("wreckfest", StringComparison.OrdinalIgnoreCase) >= 0;

        // severity 0..1; angle: where the hit came from, 0 = front, 90 = right, 180 = rear, -90 = left
        void Hit(double sev, double angle, double g)
        {
            int now = Environment.TickCount;
            if (now - _lastHitTick < 120 && sev <= _hitSev) return;   // one crash, not a burst of hits
            _lastHitTick = now; _hitSeq++;
            _hitSev = Math.Max(0.05, Math.Min(1, sev)); _hitAngle = angle; _impactG = Math.Round(g, 1);
            _impactUntil = now + 300 + (int)(500 * _hitSev);
            _wear = Math.Min(1, _wear + _hitSev * _hitSev * 0.12);    // screen cracks build up from the big ones
        }

        void ResetDamage() { _wear = 0; _lastParts = null; _lastHealth = -1; _wrecked = false; _prevSurge = _prevSway = double.NaN; _cluster.Clear(); }

        void ImpactUpdate(PluginManager pm, Config c, string game)
        {
            if (game != _dmgGame) { _dmgGame = game; ResetDamage(); }
            int now = Environment.TickCount;
            double thr = Math.Max(0.35, 3.2 - 0.3 * Math.Max(1, Math.Min(10, c.HitSensitivity)));   // g jump that counts as a hit
            bool wf = _wf != null && _wf.Fresh && IsWf2(game);

            // g-force: magnitude jump for "was there a hit", the change in the surge/sway vector for "from where"
            double sx = Num(pm, "DataCorePlugin.GameData.AccelerationSurge"), sy = Num(pm, "DataCorePlugin.GameData.AccelerationSway");
            double h = !double.IsNaN(sx) && !double.IsNaN(sy) ? Math.Sqrt(sx * sx + sy * sy) : Num(pm, "DataCorePlugin.GameData.GlobalAccelerationG");
            if (!double.IsNaN(h))
            {
                // some games report m/s² rather than g: tell them apart by the long-run average (normal driving sits well under 2.5 g)
                _hAvg = _samples == 0 ? h : _hAvg * 0.998 + h * 0.002;
                if (_samples < 10000) _samples++;
                double k = _hAvg > 2.5 ? 9.81 : 1;
                h /= k;
                double jump = h - _gSmooth;
                _gSmooth = _gSmooth * 0.85 + h * 0.15;
                double ds = double.IsNaN(_prevSurge) || double.IsNaN(sx) ? 0 : (sx - _prevSurge) / k, dw = double.IsNaN(_prevSway) || double.IsNaN(sy) ? 0 : (sy - _prevSway) / k;
                _prevSurge = sx; _prevSway = sy;
                double dv = Math.Sqrt(ds * ds + dw * dw);
                double big = Math.Max(jump, dv * 0.8);
                if (_samples > 180 && big > thr)
                {
                    // the car is shoved away from what hit it: a hit from the front pushes you backwards
                    double fx = -ds, fy = c.HitSwapSides ? dw : -dw;
                    double ang = dv > 0.2 ? Math.Atan2(fy, fx) * 180 / Math.PI : 0;
                    if (!wf) Hit((big - thr) / 5 + 0.15, ang, big);
                    else _wfAngle = ang;   // Wreckfest: keep the direction, the damage tells us the rest
                }
            }

            double smash = Num(pm, "DataCorePlugin.GameRawData.SmashableVelDiff");   // Forza Horizon 6: speed lost hitting a smashable
            if (!double.IsNaN(smash) && smash > 0.8 && smash != _lastSmash) Hit(Math.Min(1, smash / 12) + 0.1, 0, smash / 9.81);
            _lastSmash = double.IsNaN(smash) ? 0 : smash;

            double health = double.NaN, wear = double.NaN; bool wrecked = false;
            if (wf)
            {
                var w = _wf; var parts = w.Parts;
                health = w.Health;
                wrecked = w.Status == 8 || (w.Health == 0 && (w.Status == 2 || w.Status == 8));
                for (int i = 0; i < parts.Length; i++) _cluster["Cluster.Dmg." + WreckfestFeed.PartNames[i]] = (int)parts[i];
                _cluster["Cluster.Wrecks"] = w.Wrecks; _cluster["Cluster.Frags"] = w.Frags;
                _cluster["Cluster.CarsLeft"] = w.GridLeft; _cluster["Cluster.CarsTotal"] = w.GridSize; _cluster["Cluster.EventType"] = w.GameMode;
                // which side took it: the armour panel (or wheel) that just got worse
                double ang = double.NaN; int worst = 0;
                if (_lastParts != null && _lastParts.Length == parts.Length)
                    for (int i = 0; i < parts.Length; i++)
                    {
                        int d = parts[i] - _lastParts[i]; if (d <= 0) continue;
                        double a = PartAngle(i); if (!double.IsNaN(a) && d >= worst) { worst = d; ang = a; }
                    }
                bool hp = _lastHealth >= 0 && w.Health < _lastHealth;
                bool coll = _lastColl != int.MinValue && w.LastCollision != _lastColl && w.LastCollision > 0;
                if (hp || worst > 0 || coll)
                {
                    double drop = hp ? _lastHealth - w.Health : 0;
                    double sev = Math.Max(drop / 22.0, worst * 0.3);
                    if (coll && sev < 0.12) sev = 0.12;
                    if (sev > 0) Hit(sev + 0.08, !double.IsNaN(ang) ? ang : _wfAngle, drop);
                }
                _lastParts = parts; _lastHealth = w.Health; _lastColl = w.LastCollision;
                wear = 1 - w.Health / 100.0;
            }
            else
            {
                double ch = Read(pm, "custom:health");
                double dmax = Num(pm, "DataCorePlugin.GameData.CarDamagesMax");
                if (!double.IsNaN(ch)) health = ch <= 1.0001 ? ch * 100 : ch;
                else if (!double.IsNaN(dmax) && dmax > 0) health = 100 - Math.Min(100, dmax);
                if (!double.IsNaN(health))
                {
                    if (_lastHealth >= 0 && health < _lastHealth - 0.5 && !Impact) Hit((_lastHealth - health) / 22.0 + 0.1, _hitAngle, 0);
                    _lastHealth = (int)Math.Round(health);
                }
                double cw = Read(pm, "custom:wrecked");
                wrecked = (!double.IsNaN(cw) && cw > 0.5) || (!double.IsNaN(ch) && health <= 0.01);
                foreach (var n in new[] { "FL", "FR", "RL", "RR", "SL", "SR" })   // a mod can send dmg_fl .. dmg_sr as 0..1
                {
                    double v = Read(pm, "custom:dmg_" + n.ToLowerInvariant());
                    if (!double.IsNaN(v)) _cluster["Cluster.Dmg.Armor" + n] = (int)Math.Round(Math.Max(0, Math.Min(1, v)) * 4);
                }
                foreach (var n in new[] { "engine", "gearbox" })
                {
                    double v = Read(pm, "custom:dmg_" + n);
                    if (!double.IsNaN(v)) _cluster["Cluster.Dmg." + char.ToUpper(n[0]) + n.Substring(1)] = (int)Math.Round(Math.Max(0, Math.Min(1, v)) * 4);
                }
                if (!double.IsNaN(health)) wear = 1 - health / 100;
            }
            if (wrecked && !_wrecked) _wreckTick = now;
            _wrecked = wrecked;
            if (!double.IsNaN(health) && health >= 99.5 && _wear > 0 && !Impact) _wear = 0;   // repaired / new event: clean screen
            _cluster["Cluster.Health"] = double.IsNaN(health) ? (object)null : Math.Round(health, 1);
            _cluster["Cluster.Damage"] = Math.Round(Math.Max(double.IsNaN(wear) ? 0 : wear, _wear), 3);
            _cluster["Cluster.Wrecked"] = wrecked ? 1 : 0;
            bool imp = Impact;
            _cluster["Cluster.Impact"] = imp ? 1 : 0; _cluster["Cluster.ImpactG"] = imp ? _impactG : 0;
            _cluster["Cluster.HitSeq"] = _hitSeq; _cluster["Cluster.HitSeverity"] = imp ? Math.Round(_hitSev, 2) : 0; _cluster["Cluster.HitAngle"] = Math.Round(_hitAngle);
            double na = ((_hitAngle % 360) + 540) % 360 - 180;
            _cluster["Cluster.HitFront"] = imp && Math.Abs(na) <= 60 ? 1 : 0; _cluster["Cluster.HitRear"] = imp && Math.Abs(na) >= 120 ? 1 : 0;
            _cluster["Cluster.HitRight"] = imp && na > 30 && na < 150 ? 1 : 0; _cluster["Cluster.HitLeft"] = imp && na < -30 && na > -150 ? 1 : 0;
            if (!UdpHitFresh) _cluster["custom:hit"] = imp ? 1 : 0; else _cluster.TryRemove("custom:hit", out _);
        }
        double _wfAngle;

        // which way an armour panel / wheel faces (0 front, 90 right, 180 rear, -90 left); NaN for parts inside the car
        static double PartAngle(int i)
        {
            switch (WreckfestFeed.PartNames[i])
            {
                case "ArmorFL": return -35; case "ArmorFR": return 35; case "ArmorSL": return -90; case "ArmorSR": return 90;
                case "ArmorRL": return -145; case "ArmorRR": return 145;
                case "TireFL": case "SuspFL": case "HubFL": return -45; case "TireFR": case "SuspFR": case "HubFR": return 45;
                case "TireRL": case "SuspRL": case "HubRL": return -135; case "TireRR": case "SuspRR": case "HubRR": return 135;
                case "Radiator": case "RadiatorLeak": return 0;
                default: return double.NaN;
            }
        }

        // ring: light the LEDs facing the hit, and pulse red then fade out when you're wrecked
        void HitRing(byte[][] frame, Profile p, Config c)
        {
            var hs = p?.Dash?.hits ?? new HitsInfo();
            int now = Environment.TickCount;
            if (hs.wreck && _wrecked)
            {
                double t = (now - _wreckTick) / 1000.0, k = t < 0.25 ? 1 : t < 3 ? (0.5 + 0.5 * Math.Cos((t - 0.25) * 9)) * (1 - (t - 0.25) / 2.75) : 0.06;
                Fill(frame, new[] { Clamp255(255 * k), Clamp255(20 * k), 0 }, c);
                return;
            }
            string mode = (hs.ring ?? "side").ToLowerInvariant();
            if (mode == "off" || !Impact) return;
            int[] col = Hex(hs.color) ?? new[] { 255, 42, 0 };
            double fade = Math.Max(0, (_impactUntil - now) / (300.0 + 500 * _hitSev));
            for (int i = 0; i < Leds; i++)
            {
                double k = fade;
                if (mode == "side")
                {
                    double d = Math.Abs(((LedAngle(i) - _hitAngle) % 360 + 540) % 360 - 180);
                    double spread = 50 + 40 * _hitSev;
                    k *= d >= spread ? 0 : 1 - d / spread;
                }
                if (k <= 0.02) continue;
                int phys = (((c.RingReverse ? -i : i) + c.RingOffset) % Leds + Leds) % Leds;
                var cur = frame[phys] ?? new byte[3]; var add = Scale(col, c);
                frame[phys] = new[] { B(cur[0] * (1 - k) + add[0] * k), B(cur[1] * (1 - k) + add[1] * k), B(cur[2] * (1 - k) + add[2] * k) };
            }
        }

        // logical LED -> direction around the screen: 0-23 along the top (front), 24-29 right, 30-53 bottom (rear), 54-59 left
        static double LedAngle(int i)
        {
            double x, y;
            if (i < 24) { x = (i + 0.5) / 24; y = 0; }
            else if (i < 30) { x = 1; y = (i - 24 + 0.5) / 6; }
            else if (i < 54) { x = 1 - (i - 30 + 0.5) / 24; y = 1; }
            else { x = 0; y = 1 - (i - 54 + 0.5) / 6; }
            return Math.Atan2(x - 0.5, 0.5 - y) * 180 / Math.PI;
        }

        double Read(PluginManager pm, string prop)
        {
            if (string.IsNullOrWhiteSpace(prop)) return double.NaN;
            if (prop.Equals("Cluster.Impact", StringComparison.OrdinalIgnoreCase) || (prop.Equals("custom:hit", StringComparison.OrdinalIgnoreCase) && !UdpHitFresh)) return Impact ? 1 : 0;
            if (prop.StartsWith("Cluster.", StringComparison.OrdinalIgnoreCase))
                return _cluster.TryGetValue(prop.Trim(), out var cv) && cv != null ? Convert.ToDouble(cv, CultureInfo.InvariantCulture) : double.NaN;
            if (prop.StartsWith("custom:", StringComparison.OrdinalIgnoreCase))
                return _custom.TryGetValue(prop.Substring(7).Trim(), out var v) ? v : double.NaN;
            return Num(pm, prop.Trim());
        }

        static double Num(PluginManager pm, string prop)
        {
            try
            {
                var v = pm.GetPropertyValue(prop);
                if (v == null) return double.NaN;
                if (v is bool b) return b ? 1 : 0;
                if (v is TimeSpan ts) return ts.TotalSeconds;
                return Convert.ToDouble(v, CultureInfo.InvariantCulture);
            }
            catch { return double.NaN; }
        }

        // ---------- custom game input (UDP) ----------
        // Send JSON like {"health":0.75,"ammo":12,"hit":1}  or  health=0.75;ammo=12
        // Read in profiles as custom:health, custom:ammo, ...
        void EnsureUdp()
        {
            int port = _c.CustomUdpPort;
            if (port == _udpPort) return;
            try { _udp?.Close(); } catch { }
            _udp = null; _udpPort = port;
            if (port <= 0) return;
            try
            {
                _udp = new UdpClient(new IPEndPoint(IPAddress.Loopback, port));
                EditorServer.NoInherit(_udp.Client);
                _udpThread = new Thread(UdpLoop) { IsBackground = true, Name = "LianLiRingUdp" };
                _udpThread.Start(_udp);
                Log("Custom UDP input listening on 127.0.0.1:" + port);
            }
            catch (Exception e) { Log("UDP listen failed: " + e.Message); }
        }

        void UdpLoop(object o)
        {
            var udp = (UdpClient)o;
            var js = new JavaScriptSerializer();
            var ep = new IPEndPoint(IPAddress.Any, 0);
            while (_running)
            {
                try
                {
                    string msg = Encoding.UTF8.GetString(udp.Receive(ref ep)).Trim();
                    if (msg.StartsWith("{"))
                    {
                        foreach (var kv in js.Deserialize<Dictionary<string, object>>(msg)) SetCustom(kv.Key, kv.Value);
                        Interlocked.Increment(ref UdpPackets); UdpLast = DateTime.Now;
                    }
                    else
                    {
                        foreach (var part in msg.Split(';', '\n', ','))
                        {
                            var kv = part.Split('=');
                            if (kv.Length == 2 && kv[0].Trim().Length > 0) SetCustom(kv[0].Trim(), kv[1].Trim());
                        }
                        Interlocked.Increment(ref UdpPackets); UdpLast = DateTime.Now;
                    }
                }
                catch (ObjectDisposedException) { return; }
                catch (SocketException) { return; }
                catch { }
            }
        }

        // numbers (and true/false) drive zones and meters; any other text (a weapon name, say) is kept for text gauges
        void SetCustom(string key, object v)
        {
            if (v == null) return;
            if (string.Equals(key, "hit", StringComparison.OrdinalIgnoreCase)) _hitUdpTick = Environment.TickCount;
            if (TryD(v, out var d)) { _custom[key] = d; _customText.TryRemove(key, out _); }
            else { _customText[key] = Convert.ToString(v, CultureInfo.InvariantCulture); _custom.TryRemove(key, out _); }
        }

        static bool TryD(object v, out double d)
        {
            d = 0;
            if (v is bool b) { d = b ? 1 : 0; return true; }
            if (v is string str) { if (bool.TryParse(str, out var sb)) { d = sb ? 1 : 0; return true; } return double.TryParse(str, NumberStyles.Float, CultureInfo.InvariantCulture, out d); }
            try { d = Convert.ToDouble(v, CultureInfo.InvariantCulture); return true; } catch { return false; }
        }

        // ---------- USB worker ----------
        void WorkerLoop()
        {
            var ring = new Ring();
            int sent = 0; long fpsT = Environment.TickCount;
            byte[][] last = null; int lastSend = Environment.TickCount - 10000; bool? watchState = null;
            while (_running)
            {
                if (ReconnectRing) { ReconnectRing = false; ring.Close(); RingOpen = false; }
                if (_c != null && _c.RingWatchOnly)
                {
                    // Test mode: never talk to the ring, just note when Windows loses or finds it. If it still drops
                    // here, the USB link (extender, hub, power) is at fault, not what the plugin sends.
                    if (ring.IsOpen) { ring.Close(); RingOpen = false; Log("Ring watch-only test started: nothing will be sent to the ring"); watchState = null; }
                    var here = ring.Present();
                    if (here != null && here != watchState)
                    {
                        if (watchState != null) Log(here.Value ? "Watch-only: ring is back on USB" : "Watch-only: ring LEFT USB (nothing was being sent)");
                        else Log("Watch-only: ring " + (here.Value ? "is on USB" : "is not on USB"));
                        watchState = here;
                    }
                    RingFps = 0; RingError = "Watch-only test (ring not driven)";
                    Thread.Sleep(500); continue;
                }
                if (watchState != null) { watchState = null; Log("Ring watch-only test ended"); }
                if (!ring.IsOpen)
                {
                    string err = ring.Open();
                    if (err != null) { if (err != RingError) Log("Open failed: " + err); RingError = err; RingOpen = false; RingFps = 0; Thread.Sleep(2000); continue; }
                    Log("Ring opened"); RingError = null; RingOpen = true;
                    _dirty = true; last = null;
                }
                // Gentle on USB: only send when the colours actually changed, at most RingMaxFps times a second, plus a
                // keep-alive once a second. (Sending ~100 frames a second regardless made the Lian controller reset
                // through USB-over-Cat6 extenders.) A failed write gets one retry before the device is reopened.
                int now = Environment.TickCount, minGap = 1000 / Math.Max(5, Math.Min(60, _c?.RingMaxFps ?? 30));
                byte[][] f = null;
                if (now - lastSend >= minGap)
                    lock (_lock) { if (_dirty) { _dirty = false; if (!Same(_frame, last) || now - lastSend >= 1000) f = _frame; } else if (now - lastSend >= 1000 && last != null) f = last; }
                if (f != null)
                {
                    bool ok = ring.Send(f);
                    if (!ok) { Thread.Sleep(50); ok = ring.Send(f); }
                    if (ok) { sent++; last = f; lastSend = now; }
                    else { Log("Write failed, reopening (" + sent + " frames in the last second)"); RingError = "USB write failed"; ring.Close(); RingOpen = false; last = null; }
                }
                if (Environment.TickCount - fpsT >= 1000) { RingFps = sent; sent = 0; fpsT = Environment.TickCount; }
                Thread.Sleep(5);
            }
            ring.Send(Blank());
            ring.Close();
        }

        static bool Same(byte[][] a, byte[][] b)
        {
            if (a == null || b == null || a.Length != b.Length) return false;
            for (int i = 0; i < a.Length; i++) { var x = a[i]; var y = b[i]; if (x[0] != y[0] || x[1] != y[1] || x[2] != y[2]) return false; }
            return true;
        }

        // ---------- config ----------
        void LoadConfig(bool first)
        {
            try
            {
                var js = new JavaScriptSerializer { MaxJsonLength = int.MaxValue };
                if (!File.Exists(_cfgPath))
                {
                    File.WriteAllText(_cfgPath, js.Serialize(_c));
                    _cfgStamp = File.GetLastWriteTimeUtc(_cfgPath);
                    Log("Wrote default LianLiRing.json");
                }
                else
                {
                    var stamp = File.GetLastWriteTimeUtc(_cfgPath);
                    if (first || stamp != _cfgStamp)
                    {
                        _cfgStamp = stamp;
                        string text = File.ReadAllText(_cfgPath);
                        if (text.Contains("\"Profiles\""))
                        {
                            _c = js.Deserialize<Config>(text) ?? DefaultConfig();
                            Log("Config loaded: " + _c.Profiles.Count + " profiles");
                            BumpCfg();
                        }
                        else
                        {
                            // v1 settings file - keep calibration, add default profile
                            var old = js.Deserialize<Dictionary<string, object>>(text);
                            var c = DefaultConfig();
                            if (old.TryGetValue("Brightness", out var br) && TryD(br, out var brd)) c.Brightness = (int)brd;
                            _c = c;
                            File.WriteAllText(_cfgPath, js.Serialize(_c));
                            _cfgStamp = File.GetLastWriteTimeUtc(_cfgPath);
                            Log("Upgraded v1 settings to v2 config");
                        }
                    }
                }
            }
            catch (Exception e) { Log("Config error: " + e.Message); }
            EnsureUdp();
            _wf?.Start(_c.Wf2Port);
        }

        static Config DefaultConfig()
        {
            var c = new Config();
            c.Profiles.Add(new Profile
            {
                Game = "Default",
                ShiftFlash = "zone",
                Zones = { new Zone { Name = "RPM", Type = "rpm", Start = 0, Length = 24 } }
            });
            return c;
        }

        void Log(string m) { try { File.AppendAllText(_logPath, DateTime.Now.ToString("HH:mm:ss ") + m + "\r\n"); } catch { } }
    }

    class Ring
    {
        const ushort Vid = 0x0416, Pid = 0x8050;
        IntPtr _ctx = IntPtr.Zero, _h = IntPtr.Zero;
        public bool IsOpen => _h != IntPtr.Zero;

        // Is the ring on USB? Only lists devices: nothing is opened or sent.
        public bool? Present()
        {
            try
            {
                if (_ctx == IntPtr.Zero && LibUsb.libusb_init(out _ctx) != 0) return null;
                int n = (int)LibUsb.libusb_get_device_list(_ctx, out IntPtr list);
                if (n < 0) return null;
                try
                {
                    var desc = new byte[18];
                    for (int i = 0; i < n; i++)
                    {
                        IntPtr d = Marshal.ReadIntPtr(list, i * IntPtr.Size);
                        if (LibUsb.libusb_get_device_descriptor(d, desc) != 0) continue;
                        if ((desc[8] | desc[9] << 8) == Vid && (desc[10] | desc[11] << 8) == Pid) return true;
                    }
                    return false;
                }
                finally { LibUsb.libusb_free_device_list(list, 1); }
            }
            catch { return null; }
        }

        public string Open()
        {
            try
            {
                if (_ctx == IntPtr.Zero && LibUsb.libusb_init(out _ctx) != 0) return "libusb could not start";
                int n = (int)LibUsb.libusb_get_device_list(_ctx, out IntPtr list);
                if (n < 0) return "Could not list USB devices (error " + n + ")";
                IntPtr dev = IntPtr.Zero;
                try
                {
                    var desc = new byte[18];
                    for (int i = 0; i < n; i++)
                    {
                        IntPtr d = Marshal.ReadIntPtr(list, i * IntPtr.Size);
                        if (LibUsb.libusb_get_device_descriptor(d, desc) != 0) continue;
                        int vid = desc[8] | desc[9] << 8, pid = desc[10] | desc[11] << 8;
                        if (vid == Vid && pid == Pid) { dev = d; break; }
                    }
                    if (dev == IntPtr.Zero) return "Ring not found on USB (is the screen's USB cable connected?)";
                    int r = LibUsb.libusb_open(dev, out _h);
                    if (r != 0) { _h = IntPtr.Zero; return Explain(r, "open"); }
                }
                finally { LibUsb.libusb_free_device_list(list, 1); }
                int cr = LibUsb.libusb_claim_interface(_h, 0);
                if (cr != 0) { Close(); return Explain(cr, "claim"); }
                return null;
            }
            catch (DllNotFoundException) { return "libusb-1.0.dll not found: re-run build_and_install.bat"; }
            catch (BadImageFormatException) { return "Wrong libusb build for SimHub (32/64-bit): re-run build_and_install.bat"; }
            catch (EntryPointNotFoundException e) { return "libusb is too old: " + e.Message; }
        }

        static string Explain(int code, string step)
        {
            switch (code)
            {
                case -3: return "Ring is in use by another app: quit L-Connect 3 and its service (LConnect3Service)";
                case -6: return "Ring is busy: quit L-Connect 3 / SignalRGB / OpenRGB";
                case -4: return "Ring was unplugged";
                case -12: return "Ring has no WinUSB driver: assign WinUSB with Zadig";
                default: return "USB " + step + " failed (libusb error " + code + ")";
            }
        }

        public bool Send(byte[][] colors)
        {
            if (!IsOpen) return false;
            for (int off = 0; off < 60; off += 20)
            {
                var p = new byte[64];
                p[0] = 0x11; p[1] = (byte)off;
                for (int i = 0; i < 20; i++)
                {
                    var c = colors[off + i];
                    p[4 + i * 3] = c[0]; p[5 + i * 3] = c[1]; p[6 + i * 3] = c[2];
                }
                if (LibUsb.libusb_bulk_transfer(_h, 0x01, p, p.Length, out _, 1000) != 0) return false;   // extenders add latency: allow 1 s
            }
            return true;
        }

        public void Close()
        {
            if (_h != IntPtr.Zero) { LibUsb.libusb_release_interface(_h, 0); LibUsb.libusb_close(_h); _h = IntPtr.Zero; }
        }
    }

    static class LibUsb
    {
        const string Dll = "libusb-1.0.dll";
        [DllImport("kernel32", CharSet = CharSet.Unicode, SetLastError = true)] public static extern IntPtr LoadLibrary(string path);
        [DllImport(Dll, CallingConvention = CallingConvention.Winapi)] public static extern IntPtr libusb_get_device_list(IntPtr ctx, out IntPtr list);
        [DllImport(Dll, CallingConvention = CallingConvention.Winapi)] public static extern void libusb_free_device_list(IntPtr list, int unref);
        [DllImport(Dll, CallingConvention = CallingConvention.Winapi)] public static extern int libusb_get_device_descriptor(IntPtr dev, [Out] byte[] desc);
        [DllImport(Dll, CallingConvention = CallingConvention.Winapi)] public static extern int libusb_open(IntPtr dev, out IntPtr handle);
        [DllImport(Dll, CallingConvention = CallingConvention.Winapi)] public static extern int libusb_init(out IntPtr ctx);
        [DllImport(Dll, CallingConvention = CallingConvention.Winapi)] public static extern IntPtr libusb_open_device_with_vid_pid(IntPtr ctx, ushort vid, ushort pid);
        [DllImport(Dll, CallingConvention = CallingConvention.Winapi)] public static extern int libusb_claim_interface(IntPtr h, int iface);
        [DllImport(Dll, CallingConvention = CallingConvention.Winapi)] public static extern int libusb_release_interface(IntPtr h, int iface);
        [DllImport(Dll, CallingConvention = CallingConvention.Winapi)] public static extern void libusb_close(IntPtr h);
        [DllImport(Dll, CallingConvention = CallingConvention.Winapi)] public static extern int libusb_bulk_transfer(IntPtr h, byte ep, byte[] data, int len, out int transferred, uint timeout);
    }
}
