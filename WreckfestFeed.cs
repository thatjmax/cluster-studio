using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;
using System.Web.Script.Serialization;

namespace LianLiRing
{
    // Wreckfest 2 sends its own UDP telemetry (Bugbear's "Pino" format) with things SimHub's generic data doesn't carry:
    // health, every damaged part (armour panels, tyres, engine, gearbox...), wrecked status and the event type
    // (banger race, deathmatch, last man standing). The game can send to several addresses, so we add our own port
    // next to SimHub's in the game's telemetry\config.json and read the main packet ourselves.
    // Layout: Bugbear's TelemetryDataFormatPino.h, as published in github.com/JonathanSoszka/wf2-telemetry (layout.json).
    internal sealed class WreckfestFeed
    {
        public const int PartCount = 37;
        // part index -> name used in Cluster.Dmg.<name>
        public static readonly string[] PartNames = {
            "Engine", "Gearbox", "BrakeFL", "BrakeFR", "BrakeRL", "BrakeRR", "SuspFL", "SuspFR", "SuspRL", "SuspRR",
            "TireFL", "TireFR", "TireRL", "TireRR", "HeadGasket", "Radiator", "Pistons", "HubFL", "HubFR", "HubRL", "HubRR",
            "OilPan", "Coolant", "Oil", "EndBearings", "ShaftFL", "ShaftFR", "ShaftRL", "ShaftRR", "RadiatorLeak",
            "ArmorFL", "ArmorFR", "ArmorRL", "ArmorRR", "ArmorSL", "ArmorSR", "Misfire" };

        readonly Action<string> _log;
        UdpClient _udp; Thread _thread; volatile bool _run; int _port = -1;

        public volatile int LastTick = -1000000;
        public volatile int Health = -1, Status, GameMode = 255, DamageMode = 255, SessionStatus, Position, GridSize, GridLeft, Wrecks, Frags, LastCollision;
        public volatile byte[] Parts = new byte[PartCount];
        public double AccX, AccY, AccZ;   // local acceleration (m/s²): x right, y up, z forward
        public string Source = "";       // "udp" | "simhub"

        public WreckfestFeed(Action<string> log) { _log = log; }
        public bool Fresh => Environment.TickCount - LastTick < 2500;

        public void Start(int port)
        {
            if (port == _port) return;
            Stop(); _port = port;
            if (port <= 0) return;
            try
            {
                _udp = new UdpClient(new IPEndPoint(IPAddress.Loopback, port));
                EditorServer.NoInherit(_udp.Client);
                _run = true;
                _thread = new Thread(Loop) { IsBackground = true, Name = "LianLiRingWf2" };
                _thread.Start(_udp);
                _log("Wreckfest 2 feed listening on 127.0.0.1:" + port);
            }
            catch (Exception e) { _log("Wreckfest 2 feed: can't listen on " + port + ": " + e.Message); }
        }

        public void Stop() { _run = false; try { _udp?.Close(); } catch { } _udp = null; }

        void Loop(object o)
        {
            var udp = (UdpClient)o; var ep = new IPEndPoint(IPAddress.Any, 0);
            while (_run)
            {
                try { var b = udp.Receive(ref ep); if (b.Length >= 1092 && b[0] == 'p' && b[1] == 'k' && b[2] == 'r' && b[3] == 'o' && b[4] == 0) ParseMain(b); }
                catch (ObjectDisposedException) { return; }
                catch (SocketException) { return; }
                catch { }
            }
        }

        void ParseMain(byte[] b)
        {
            const int board = 16, info = 116, dmg = 329, car = 350, vel = car + 194, sess = 882;
            Status = b[board]; Position = b[board + 4]; Health = b[board + 5];
            Wrecks = BitConverter.ToUInt16(b, board + 6); Frags = BitConverter.ToUInt16(b, board + 8);
            LastCollision = BitConverter.ToInt32(b, info + 189);
            Parts = Unpack(b, dmg);
            AccX = BitConverter.ToSingle(b, vel + 24); AccY = BitConverter.ToSingle(b, vel + 28); AccZ = BitConverter.ToSingle(b, vel + 32);
            GridSize = b[sess + 168]; GridLeft = b[sess + 169];
            GameMode = b[sess + 179]; DamageMode = b[sess + 180]; SessionStatus = b[sess + 181];
            Source = "udp"; LastTick = Environment.TickCount;
        }

        // 37 parts packed as 3-bit states (0 ok .. 4 terminal) in 21 bytes
        static byte[] Unpack(byte[] b, int o)
        {
            var p = new byte[PartCount];
            for (int i = 0; i < PartCount; i++)
            {
                int bit = i * 3, at = o + bit / 8, sh = bit % 8;
                int v = b[at] >> sh; if (sh > 5) v |= b[at + 1] << (8 - sh);
                p[i] = (byte)(v & 7);
            }
            return p;
        }

        // ---- the game's own telemetry\config.json: add our port alongside SimHub's (keeps everything else as it was) ----
        public static string EnsureGameSendsTo(int port, Action<string> log)
        {
            try
            {
                string root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments), "My Games", "Wreckfest 2");
                if (!Directory.Exists(root)) return "Wreckfest 2 save folder not found";
                var files = Directory.GetDirectories(root).Select(d => Path.Combine(d, "savegame", "telemetry", "config.json"))
                    .Concat(new[] { Path.Combine(root, "savegame", "telemetry", "config.json") }).Where(File.Exists).ToList();
                if (files.Count == 0) return "Wreckfest 2 telemetry config not found (start the game once)";
                int changed = 0;
                var js = new JavaScriptSerializer();
                foreach (var f in files)
                {
                    var cfg = js.Deserialize<Dictionary<string, object>>(File.ReadAllText(f));
                    var list = (cfg.TryGetValue("udp", out var u) ? u as ArrayList : null) ?? new ArrayList();
                    bool has = list.OfType<Dictionary<string, object>>().Any(e => e.TryGetValue("port", out var pv) && Convert.ToString(pv) == port.ToString());
                    if (has) continue;
                    var first = list.OfType<Dictionary<string, object>>().FirstOrDefault();
                    object portVal = first != null && first.TryGetValue("port", out var fp) && !(fp is string) ? (object)port : port.ToString();
                    var entry = new Dictionary<string, object> { ["enabled"] = 1, ["ip"] = "127.0.0.1", ["port"] = portVal };
                    if (first != null) foreach (var kv in first) if (!entry.ContainsKey(kv.Key)) entry[kv.Key] = kv.Value;   // same shape as SimHub's entry
                    list.Add(entry); cfg["udp"] = list;
                    string bak = f + ".before-cluster-studio";
                    if (!File.Exists(bak)) File.Copy(f, bak);
                    string tmp = f + ".tmp";
                    File.WriteAllText(tmp, js.Serialize(cfg), new UTF8Encoding(false));
                    File.Copy(tmp, f, true); File.Delete(tmp);
                    changed++;
                }
                string msg = changed > 0 ? "Wreckfest 2 will also send telemetry to port " + port + " (restart the game once)" : "Wreckfest 2 already sends to port " + port;
                log(msg); return msg;
            }
            catch (Exception e) { log("Wreckfest 2 config: " + e.Message); return "Couldn't update the Wreckfest 2 config: " + e.Message; }
        }

        // ---- fallback: dig the same values out of SimHub's raw Wreckfest 2 data if our own feed isn't arriving ----
        object _rawType; List<MemberInfo> _pHealth, _pDamage, _pMode, _pStatus;
        int _lastRaw = -100000;
        public void FromSimHub(object raw)
        {
            if (raw == null || Fresh && Source == "udp") return;
            int now = Environment.TickCount; if (now - _lastRaw < 30) return; _lastRaw = now;
            try
            {
                if (!ReferenceEquals(_rawType, raw.GetType()))
                {
                    _rawType = raw.GetType();
                    _pHealth = Find(raw, n => n == "health", t => IsNum(t)); _pDamage = Find(raw, n => n == "damagestates" || n == "damage", t => t == typeof(byte[]));
                    _pMode = Find(raw, n => n == "gamemode", t => IsNum(t) || t.IsEnum); _pStatus = Find(raw, n => n == "status", t => IsNum(t) || t.IsEnum, "leaderboard");
                    if (_pHealth != null) _log("Wreckfest 2: reading health from SimHub's raw data (" + string.Join(".", _pHealth.Select(m => m.Name)) + ")");
                }
                if (_pHealth == null) return;
                Health = Convert.ToInt32(Get(raw, _pHealth));
                if (_pMode != null) GameMode = Convert.ToInt32(Get(raw, _pMode));
                if (_pStatus != null) Status = Convert.ToInt32(Get(raw, _pStatus));
                if (_pDamage != null && Get(raw, _pDamage) is byte[] d && d.Length >= 14) Parts = Unpack(d, 0);
                Source = "simhub"; LastTick = now;
            }
            catch { }
        }

        static bool IsNum(Type t) => t == typeof(byte) || t == typeof(int) || t == typeof(short) || t == typeof(ushort) || t == typeof(float) || t == typeof(double) || t == typeof(sbyte) || t == typeof(uint);

        static List<MemberInfo> Find(object root, Func<string, bool> name, Func<Type, bool> type, string under = null)
        {
            var q = new Queue<Tuple<Type, List<MemberInfo>>>(); q.Enqueue(Tuple.Create(root.GetType(), new List<MemberInfo>()));
            var seen = new HashSet<Type>();
            while (q.Count > 0)
            {
                var cur = q.Dequeue(); var t = cur.Item1; var path = cur.Item2;
                if (path.Count > 4 || !seen.Add(t)) continue;
                foreach (var m in t.GetMembers(BindingFlags.Public | BindingFlags.Instance))
                {
                    Type mt = m is FieldInfo fi ? fi.FieldType : m is PropertyInfo pi && pi.GetIndexParameters().Length == 0 ? pi.PropertyType : null;
                    if (mt == null) continue;
                    var p2 = new List<MemberInfo>(path) { m };
                    if (name(m.Name.ToLowerInvariant()) && type(mt) && (under == null || path.Any(x => x.Name.ToLowerInvariant().Contains(under)))) return p2;
                    if (!mt.IsPrimitive && !mt.IsEnum && mt != typeof(string) && !mt.IsArray && mt.Namespace != "System") q.Enqueue(Tuple.Create(mt, p2));
                }
            }
            return null;
        }

        static object Get(object o, List<MemberInfo> path)
        {
            foreach (var m in path) { if (o == null) return null; o = m is FieldInfo f ? f.GetValue(o) : ((PropertyInfo)m).GetValue(o, null); }
            return o;
        }
    }
}
