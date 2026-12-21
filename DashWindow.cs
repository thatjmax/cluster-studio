using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Runtime.InteropServices;
using System.Text;
using Microsoft.Win32;

namespace LianLiRing
{
    // The cluster window is a Microsoft Edge "app" window (no tabs or address bar) with its own profile, so it never
    // mixes with your normal browsing. Edge ships with Windows and is trusted by antivirus, so there's nothing of ours
    // to install or scan. We then make it borderless and pin it exactly over the 8.8" screen, in real pixels,
    // whatever the Windows display scaling is.
    internal static class DashWindow
    {
        public const string Title = "Cluster Dash";

        public static string Browser()
        {
            foreach (var exe in new[] { "msedge.exe", "chrome.exe" })
            {
                foreach (var hive in new[] { Registry.LocalMachine, Registry.CurrentUser })
                {
                    try
                    {
                        using (var k = hive.OpenSubKey(@"SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\" + exe))
                        { var p = k?.GetValue(null) as string; if (!string.IsNullOrEmpty(p) && File.Exists(p.Trim('"'))) return p.Trim('"'); }
                    }
                    catch { }
                }
            }
            var pf = new[] { Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), @"C:\Program Files", @"C:\Program Files (x86)" };
            foreach (var root in pf.Distinct())
            {
                var e = Path.Combine(root, @"Microsoft\Edge\Application\msedge.exe"); if (File.Exists(e)) return e;
                var c = Path.Combine(root, @"Google\Chrome\Application\chrome.exe"); if (File.Exists(c)) return c;
            }
            return null;
        }

        public static string ProfileDir(string name) =>
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ClusterStudio", name);

        public static string AppArgs(string url, string profile, RECT? at = null)
        {
            var a = new StringBuilder();
            // the cluster: full-screen kiosk on the 8.8" screen; the studio: a plain app window
            if (at.HasValue) a.Append("--kiosk \"").Append(url).Append("\" --edge-kiosk-type=fullscreen");
            else a.Append("--app=\"").Append(url).Append('"');
            a.Append(" --user-data-dir=\"").Append(ProfileDir(profile)).Append('"');
            a.Append(" --no-first-run --no-default-browser-check --disable-features=Translate,msEdgeTranslate --hide-crash-restore-bubble --disable-session-crashed-bubble");
            if (at.HasValue)
            {
                var r = at.Value;
                // the dash is drawn for 1920×480 pixels: keep it 1:1 even if Windows scales that screen, and keep it
                // running smoothly when another window has focus
                a.Append(" --window-position=").Append(r.Left).Append(',').Append(r.Top).Append(" --window-size=").Append(r.Right - r.Left).Append(',').Append(r.Bottom - r.Top);
                a.Append(" --force-device-scale-factor=1 --autoplay-policy=no-user-gesture-required --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows --noerrdialogs --disable-pinch --overscroll-history-navigation=0");
            }
            return a.ToString();
        }

        // ---- screens, in physical pixels ----
        public struct RECT { public int Left, Top, Right, Bottom; public override string ToString() => (Right - Left) + "×" + (Bottom - Top) + " at " + Left + "," + Top; }
        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        struct MONITORINFOEX { public int cbSize; public RECT rcMonitor, rcWork; public uint dwFlags; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string szDevice; }
        delegate bool MonitorEnum(IntPtr h, IntPtr dc, ref RECT r, IntPtr d);
        [DllImport("user32.dll")] static extern bool EnumDisplayMonitors(IntPtr dc, IntPtr clip, MonitorEnum cb, IntPtr d);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool GetMonitorInfo(IntPtr h, ref MONITORINFOEX mi);
        [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr ctx);

        // run on a per-monitor DPI aware thread context so every coordinate is a real pixel
        static T Physical<T>(Func<T> f)
        {
            IntPtr old = IntPtr.Zero;
            try { old = SetThreadDpiAwarenessContext(new IntPtr(-4)); } catch { }
            try { return f(); }
            finally { try { if (old != IntPtr.Zero) SetThreadDpiAwarenessContext(old); } catch { } }
        }

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        struct DISPLAY_DEVICE { public int cb; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 32)] public string DeviceName; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceString; public int StateFlags; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceID; [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string DeviceKey; }
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern bool EnumDisplayDevices(string device, uint i, ref DISPLAY_DEVICE dd, uint flags);

        public class Monitor
        {
            public string Device, Name; public RECT Rect; public bool Primary;
            public int W => Rect.Right - Rect.Left; public int H => Rect.Bottom - Rect.Top;
            public bool Wide => W >= H * 3 || H >= W * 3;
            // stable id for a saved choice: the monitor's name plus its resolution (DISPLAY numbers can change)
            public string Key => (Name ?? "Display") + "|" + W + "x" + H;
        }

        // every connected screen, in real pixels, with the monitor's own name where Windows knows it
        public static List<Monitor> Monitors()
        {
            return Physical(() =>
            {
                var list = new List<Monitor>();
                EnumDisplayMonitors(IntPtr.Zero, IntPtr.Zero, (IntPtr h, IntPtr dc, ref RECT r, IntPtr d) =>
                {
                    var mi = new MONITORINFOEX { cbSize = Marshal.SizeOf(typeof(MONITORINFOEX)) };
                    if (!GetMonitorInfo(h, ref mi)) return true;
                    string name = null;
                    try
                    {
                        var dd = new DISPLAY_DEVICE { cb = Marshal.SizeOf(typeof(DISPLAY_DEVICE)) };
                        if (EnumDisplayDevices(mi.szDevice, 0, ref dd, 0) && !string.IsNullOrWhiteSpace(dd.DeviceString)) name = dd.DeviceString.Trim();
                    }
                    catch { }
                    list.Add(new Monitor { Device = (mi.szDevice ?? "").Replace(@"\\.\", ""), Name = name, Rect = mi.rcMonitor, Primary = (mi.dwFlags & 1) != 0 });
                    return true;
                }, IntPtr.Zero);
                return list;
            });
        }

        // The screen the cluster belongs on. choice: "auto" = the very wide 8.8" screen, or a saved Monitor.Key.
        // Returns null when that screen isn't connected: the cluster window then stays hidden, unless whenMissing is
        // "main" (show it on the main screen instead). Never falls back to some other random screen.
        public static Monitor ClusterMonitor(string choice, string whenMissing, out bool connected)
        {
            var all = Monitors();
            Monitor m = null;
            if (string.IsNullOrEmpty(choice) || choice == "auto") m = all.FirstOrDefault(x => x.Wide);
            else
            {
                m = all.FirstOrDefault(x => x.Key == choice);
                if (m == null)   // same resolution under another name (driver update, other port)
                {
                    var parts = choice.Split('|'); var res = parts.Length > 1 ? parts[1] : "";
                    m = all.FirstOrDefault(x => (x.W + "x" + x.H) == res);
                }
            }
            connected = m != null;
            if (m == null && whenMissing == "main") m = all.FirstOrDefault(x => x.Primary);
            return m;
        }

        public static RECT? ClusterScreen() => ClusterMonitor("auto", "hide", out _)?.Rect;

        // ---- the window ----
        delegate bool WinEnum(IntPtr h, IntPtr p);
        [DllImport("user32.dll")] static extern bool EnumWindows(WinEnum cb, IntPtr p);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
        [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
        [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
        [DllImport("user32.dll", EntryPoint = "GetWindowLong")] static extern int GetWindowLong(IntPtr h, int i);
        [DllImport("user32.dll", EntryPoint = "SetWindowLong")] static extern int SetWindowLong(IntPtr h, int i, int v);
        [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int cx, int cy, uint f);
        [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
        [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
        [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int cmd);

        [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);

        // Edge processes running the cluster's own profile (…\ClusterStudio\dash), found by command line, so we never touch
        // your normal browser windows and don't depend on what Edge puts in the window title
        static HashSet<uint> _pids = new HashSet<uint>(); static int _pidsAt = -100000;
        public static HashSet<uint> DashPids(bool fresh = false)
        {
            if (!fresh && Environment.TickCount - _pidsAt < 4000) return _pids;
            var set = new HashSet<uint>();
            try
            {
                string marker = ProfileDir("dash").ToLowerInvariant();
                // WMI can stall while Windows is busy with a device being unplugged: give it 4 s, else keep the last answer
                var t = System.Threading.Tasks.Task.Run(() =>
                {
                    var found = new HashSet<uint>();
                    using (var q = new System.Management.ManagementObjectSearcher("SELECT ProcessId, CommandLine FROM Win32_Process WHERE Name='msedge.exe' OR Name='chrome.exe'"))
                        foreach (System.Management.ManagementObject o in q.Get())
                        {
                            var cl = (o["CommandLine"] as string ?? "").ToLowerInvariant();
                            if (cl.Contains(marker)) found.Add((uint)o["ProcessId"]);
                        }
                    return found;
                });
                if (!t.Wait(4000)) return _pids;
                set = t.Result;
            }
            catch { }
            _pids = set; _pidsAt = Environment.TickCount;
            return set;
        }

        // every visible top-level window of the cluster's browser (normally exactly one)
        public static List<IntPtr> FindAll()
        {
            var pids = DashPids(); var list = new List<IntPtr>();
            EnumWindows((h, p) =>
            {
                if (!IsWindowVisible(h)) return true;
                var cls = new StringBuilder(64); GetClassName(h, cls, 64);
                if (!cls.ToString().StartsWith("Chrome_WidgetWin")) return true;
                var sb = new StringBuilder(256); GetWindowText(h, sb, 256);
                GetWindowThreadProcessId(h, out uint pid);
                if (pids.Contains(pid) ? sb.Length > 0 : sb.ToString().StartsWith(Title)) list.Add(h);
                return true;
            }, IntPtr.Zero);
            return list;
        }

        public static IntPtr Find() { var l = FindAll(); return l.Count > 0 ? l[0] : IntPtr.Zero; }

        // end every process of the cluster's browser profile (clears any stray or stuck cluster windows)
        public static int KillAll()
        {
            int n = 0;
            foreach (var pid in DashPids(true)) { try { Process.GetProcessById((int)pid).Kill(); n++; } catch { } }
            _pidsAt = -100000;
            return n;
        }

        // borderless and exactly over the screen; returns true if it had to change anything
        public static bool Pin(IntPtr h, RECT r)
        {
            return Physical(() =>
            {
                const int GWL_STYLE = -16; const int WS_CAPTION = 0x00C00000, WS_THICKFRAME = 0x00040000, WS_SYSMENU = 0x00080000, WS_MINMAX = 0x00030000;
                bool changed = false;
                if (IsIconic(h)) { ShowWindow(h, 9); changed = true; }
                int st = GetWindowLong(h, GWL_STYLE), want = st & ~(WS_CAPTION | WS_THICKFRAME | WS_SYSMENU | WS_MINMAX);
                if (want != st) { SetWindowLong(h, GWL_STYLE, want); changed = true; }
                GetWindowRect(h, out var cur);
                if (changed || cur.Left != r.Left || cur.Top != r.Top || cur.Right != r.Right || cur.Bottom != r.Bottom)
                {
                    SetWindowPos(h, IntPtr.Zero, r.Left, r.Top, r.Right - r.Left, r.Bottom - r.Top, 0x0020 | 0x0040 | 0x0010);   // FRAMECHANGED | SHOWWINDOW | NOACTIVATE
                    changed = true;
                }
                return changed;
            });
        }

        public static void Close(IntPtr h) { if (h != IntPtr.Zero) PostMessage(h, 0x0010, IntPtr.Zero, IntPtr.Zero); }
    }
}
