using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Net;
using System.Reflection;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

namespace LianLiRing
{
    // Updates without an installer. The plugin itself (inside SimHub, which you already trust) downloads the release:
    //  - the studio/cluster page (editor.html) is swapped in straight away, no restart, nothing run;
    //  - if the plugin DLL changed too, the new one is put in place next to the running one and takes over the next time
    //    SimHub starts. No PowerShell, no admin prompt, no new program for antivirus to quarantine.
    internal static class Updater
    {
        const string Repo = "thatjmax/cluster-studio";
        public const int ApiLevel = 2;   // bump when the page needs something new from the plugin

        public static Version PluginVersion => typeof(Updater).Assembly.GetName().Version;
        public static string Short(Version v) => v == null ? "?" : v.Revision > 0 ? v.ToString(4) : v.Build > 0 ? v.ToString(3) : v.ToString(2);
        static string Dir => Path.GetDirectoryName(typeof(Updater).Assembly.Location);
        public static string WebPagePath => Path.Combine(Dir, "LianLiRing", "web", "editor.html");
        public static string DllPath => typeof(Updater).Assembly.Location;
        public static volatile string Staged;   // plugin version waiting for a SimHub restart

        // editor.html carries <meta name="cs-version" content="6.24"><meta name="cs-api" content="2">
        public static void PageMeta(byte[] html, out Version ver, out int api)
        {
            ver = null; api = 99;
            if (html == null) return;
            string head = Encoding.UTF8.GetString(html, 0, Math.Min(html.Length, 4096));
            var m = Regex.Match(head, "name=\"cs-version\" content=\"([0-9.]+)\""); if (m.Success) Version.TryParse(m.Groups[1].Value, out ver);
            var a = Regex.Match(head, "name=\"cs-api\" content=\"([0-9]+)\""); if (a.Success) api = int.Parse(a.Groups[1].Value);
        }

        // the page to serve: a downloaded one if it's newer than the one built into the plugin and this plugin can run it
        public static byte[] PickPage(byte[] embedded, Action<string> log)
        {
            try
            {
                if (!File.Exists(WebPagePath)) return embedded;
                var disk = File.ReadAllBytes(WebPagePath);
                PageMeta(disk, out var dv, out var da); PageMeta(embedded, out var ev, out _);
                if (dv != null && (ev == null || dv > ev) && da <= ApiLevel) { log("Using updated page " + Short(dv)); return disk; }
            }
            catch (Exception e) { log("Updated page not used: " + e.Message); }
            return embedded;
        }

        public static void CleanUp()
        {
            try { foreach (var f in Directory.GetFiles(Path.GetDirectoryName(DllPath), Path.GetFileName(DllPath) + ".old*")) { try { File.Delete(f); } catch { } } } catch { }
        }

        static WebClient Web()
        {
            ServicePointManager.SecurityProtocol |= SecurityProtocolType.Tls12;
            var wc = new WebClient(); wc.Headers.Add("User-Agent", "ClusterStudio"); return wc;
        }

        // what's on GitHub vs what's running
        public static Dictionary<string, object> Check(Version page)
        {
            var r = new Dictionary<string, object> { ["plugin"] = Short(PluginVersion), ["page"] = Short(page), ["staged"] = Staged };
            try
            {
                using (var wc = Web())
                {
                    var rel = new JavaScriptSerializer().DeserializeObject(wc.DownloadString("https://api.github.com/repos/" + Repo + "/releases/latest")) as Dictionary<string, object>;
                    string tag = (rel?["tag_name"] as string ?? "").TrimStart('v');
                    r["latest"] = tag; r["notes"] = rel?["body"] as string ?? "";
                    Version.TryParse(tag, out var lv);
                    var cur = page != null && page > PluginVersion ? page : PluginVersion;
                    r["available"] = lv != null && lv > cur && (Staged == null || Staged != tag);
                }
            }
            catch (Exception e) { r["error"] = "Couldn't reach GitHub: " + e.Message; }
            return r;
        }

        static Dictionary<string, string> Assets()
        {
            using (var wc = Web())
            {
                var rel = new JavaScriptSerializer().DeserializeObject(wc.DownloadString("https://api.github.com/repos/" + Repo + "/releases/latest")) as Dictionary<string, object>;
                var d = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
                foreach (var a in (rel?["assets"] as object[]) ?? new object[0])
                    if (a is Dictionary<string, object> x) d[x["name"] as string ?? ""] = x["browser_download_url"] as string;
                return d;
            }
        }

        // download and apply the latest release
        public static Dictionary<string, object> ApplyLatest(Action<string> log, Action pageChanged)
        {
            try
            {
                var a = Assets();
                byte[] page = null, dll = null;
                using (var wc = Web())
                {
                    if (a.TryGetValue("editor.html", out var pu)) page = wc.DownloadData(pu);
                    if (a.TryGetValue("LianLiRing.dll", out var du)) dll = wc.DownloadData(du);
                }
                if (page == null && dll == null) return Fail("This release has no update files. Download the zip and use Install from file.");
                return Apply(page, dll, log, pageChanged);
            }
            catch (Exception e) { return Fail("Update failed: " + e.Message); }
        }

        // a file you picked: the release zip, editor.html or LianLiRing.dll
        public static Dictionary<string, object> ApplyFile(string name, byte[] data, Action<string> log, Action pageChanged)
        {
            try
            {
                byte[] page = null, dll = null;
                string n = (name ?? "").ToLowerInvariant();
                if (n.EndsWith(".html")) page = data;
                else if (n.EndsWith(".dll")) dll = data;
                else if (n.EndsWith(".zip"))
                {
                    using (var z = new ZipArchive(new MemoryStream(data), ZipArchiveMode.Read))
                    {
                        var pe = z.Entries.Where(e => e.Name.Equals("editor.html", StringComparison.OrdinalIgnoreCase)).OrderBy(e => e.FullName.Length).FirstOrDefault();
                        var de = z.Entries.Where(e => e.Name.Equals("LianLiRing.dll", StringComparison.OrdinalIgnoreCase)).OrderBy(e => e.FullName.Length).FirstOrDefault();
                        if (pe != null) page = Read(pe); if (de != null) dll = Read(de);
                    }
                }
                if (page == null && dll == null) return Fail("That file isn't a Cluster Studio update (pick the release zip, editor.html or LianLiRing.dll).");
                return Apply(page, dll, log, pageChanged);
            }
            catch (Exception e) { return Fail("Couldn't read that file: " + e.Message); }
        }

        static Dictionary<string, object> Apply(byte[] page, byte[] dll, Action<string> log, Action pageChanged)
        {
            var msgs = new List<string>(); bool restart = false, pageNow = false; string manual = null;
            Version dv = null;
            if (dll != null)
            {
                string tmp = Path.Combine(Path.GetTempPath(), "LianLiRing-" + Guid.NewGuid().ToString("N") + ".dll");
                File.WriteAllBytes(tmp, dll);
                try
                {
                    var an = AssemblyName.GetAssemblyName(tmp);
                    if (!string.Equals(an.Name, "LianLiRing", StringComparison.OrdinalIgnoreCase)) return Fail("That DLL isn't the Cluster Studio plugin.");
                    dv = an.Version;
                    if (dv <= PluginVersion) msgs.Add("The plugin is already " + Short(PluginVersion) + ".");
                    else
                    {
                        try
                        {
                            // Windows lets a loaded DLL be renamed (not overwritten): the running copy steps aside, the new one
                            // is loaded next time SimHub starts.
                            string cur = DllPath, old = cur + ".old";
                            // an earlier update can leave a .old that only an admin can delete: step aside to a fresh name instead
                            try { if (File.Exists(old)) File.Delete(old); } catch { old = cur + ".old-" + DateTime.Now.ToString("yyyyMMddHHmmss"); }
                            File.Copy(tmp, cur + ".new", true);
                            File.Move(cur, old);
                            File.Move(cur + ".new", cur);
                            Staged = Short(dv); restart = true;
                            msgs.Add("Plugin " + Short(dv) + " is ready: restart SimHub to finish.");
                            log("Plugin " + Short(dv) + " staged; restart SimHub to load it");
                        }
                        catch (Exception e)
                        {
                            // no write access to the SimHub folder: leave it somewhere easy to copy from
                            string dl = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads", "ClusterStudio-plugin-" + Short(dv));
                            Directory.CreateDirectory(dl); File.Copy(tmp, Path.Combine(dl, "LianLiRing.dll"), true);
                            manual = dl;
                            msgs.Add("Couldn't replace the plugin from inside SimHub (" + e.Message + "). Close SimHub, copy LianLiRing.dll from " + dl + " into " + Path.GetDirectoryName(DllPath) + ", then start SimHub.");
                            log("Plugin update needs a manual copy: " + e.Message);
                        }
                    }
                }
                catch (BadImageFormatException) { return Fail("That DLL isn't a valid plugin file."); }
                finally { try { File.Delete(tmp); } catch { } }
            }
            if (page != null)
            {
                PageMeta(page, out var pv, out var pa);
                if (pv == null) return Fail("That page isn't a Cluster Studio page.");
                Directory.CreateDirectory(Path.GetDirectoryName(WebPagePath));
                File.WriteAllBytes(WebPagePath, page);
                if (pa <= ApiLevel) { pageNow = true; pageChanged(); msgs.Insert(0, "Updated to " + Short(pv) + "."); log("Page updated to " + Short(pv)); }
                else msgs.Insert(0, "Page " + Short(pv) + " needs the new plugin: it switches on after the SimHub restart.");
            }
            return new Dictionary<string, object> { ["ok"] = true, ["pageNow"] = pageNow, ["restart"] = restart, ["manual"] = manual, ["message"] = string.Join(" ", msgs) };
        }

        static byte[] Read(ZipArchiveEntry e) { using (var st = e.Open()) using (var m = new MemoryStream()) { st.CopyTo(m); return m.ToArray(); } }
        static Dictionary<string, object> Fail(string m) => new Dictionary<string, object> { ["ok"] = false, ["message"] = m };
    }
}
