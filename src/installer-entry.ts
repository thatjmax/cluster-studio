// Cluster Studio's companion program (C:\ClusterStudio\Cluster Studio.exe), on the standard installer template.
//
// The real work happens inside SimHub: the LianLiRing plugin drives the LED ring, serves the studio and opens the
// cluster window. This program:
//   - puts the plugin into SimHub's folder (on install and on every update) and says when SimHub needs a restart
//   - shows the setup checklist at http://127.0.0.1:34600/pc
//   - runs the tray icon (installer/tray.ps1), which draws whatever menu /api/tray describes
// The installer host (installer/host.ts) owns the port, the status page and updates; this file only adds the above.
import { execFile, spawn, spawnSync } from "node:child_process";
import { closeSync, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeFileSync, readdirSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import type { AppContext, AppInstance, Check } from "../installer/contract";
import { trayModel, type TrayState, type Notice } from "./tray-model";

const WINDOWS = process.platform === "win32";
const PLUGIN_PORTS = Array.from({ length: 10 }, (_, i) => 34568 + i);
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

type PluginStatus = {
  version?: string; fullVersion?: string; game?: string; ring?: { connected?: boolean; error?: string | null; fps?: number };
  screens?: { name: string; model?: string; width: number; height: number; primary: boolean; cluster: boolean }[];
  dashOpen?: boolean; dashHidden?: boolean; dashScreen?: { choice: string; whenMissing: string; connected: boolean }; browser?: string | null;
};

export async function start(ctx: AppContext): Promise<AppInstance> {
  const full = `${ctx.version}.${ctx.build}`;
  const settingsFile = path.join(ctx.dataDir, "settings.json");
  const quitFlag = path.join(ctx.dataDir, "cluster-hidden-by-quit");
  let quitFlagChecked = false;
  type Settings = { notifyFinish: boolean; notifyUpdate: boolean; tray: boolean; noticedUpdate?: string };
  let settings: Settings = { notifyFinish: true, notifyUpdate: true, tray: true };
  try { settings = { ...settings, ...JSON.parse(readFileSync(settingsFile, "utf8")) }; } catch { /* defaults */ }
  const saveSettings = () => { try { writeFileSync(settingsFile, JSON.stringify(settings, null, 2)); } catch (e) { ctx.log.warn(`Couldn't save settings: ${e}`); } };

  // ---------- small Windows helpers: visible script files, never encoded commands ----------
  function ps(name: string, script: string, timeout = 30_000): string {
    if (!WINDOWS) return "";
    const file = path.join(ctx.installDir, "scripts", `${name}.ps1`);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, "\uFEFF$ProgressPreference = 'SilentlyContinue'\r\n" + script.replace(/\r?\n/g, "\r\n"));
    const r = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", file], { windowsHide: true, encoding: "utf8", timeout });
    return (r.stdout || "").trim();
  }
  const q = (v: string) => `'${v.replace(/'/g, "''")}'`;

  // ---------- SimHub ----------
  let simhubDir = "";
  function findSimHub(): string {
    if (process.env.SIMHUB_DIR) return process.env.SIMHUB_DIR;
    const candidates = [
      process.env["ProgramFiles(x86)"] && path.join(process.env["ProgramFiles(x86)"]!, "SimHub"),
      process.env.ProgramFiles && path.join(process.env.ProgramFiles, "SimHub"),
      "C:\\Program Files (x86)\\SimHub", "C:\\SimHub", "D:\\SimHub",
    ].filter(Boolean) as string[];
    for (const c of candidates) if (existsSync(path.join(c, "SimHubWPF.exe"))) return c;
    // installed somewhere else: ask Windows where the running SimHub is, or where it was installed
    const found = ps("find-simhub", [
      `$p = Get-Process SimHubWPF -ErrorAction SilentlyContinue | Select-Object -First 1`,
      `if ($p -and $p.Path) { Split-Path $p.Path; exit }`,
      `foreach ($k in 'HKLM:\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKLM:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*','HKCU:\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\*') {`,
      `  Get-ItemProperty $k -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -like 'SimHub*' -and $_.InstallLocation } | ForEach-Object { $_.InstallLocation.TrimEnd('\\'); exit }`,
      `}`,
    ].join("\n"));
    return found && existsSync(path.join(found, "SimHubWPF.exe")) ? found : "";
  }
  const simhubRunning = () => {
    if (!WINDOWS) return !!process.env.SIMHUB_RUNNING;
    const r = spawnSync("tasklist.exe", ["/FI", "IMAGENAME eq SimHubWPF.exe", "/NH"], { windowsHide: true, encoding: "utf8" });
    return (r.stdout || "").toLowerCase().includes("simhubwpf.exe");
  };

  // ---------- the plugin inside SimHub ----------
  let pluginPort = 0, plugin: PluginStatus | null = null, pluginSeen = 0;
  async function pollPlugin() {
    const ports = pluginPort ? [pluginPort, ...PLUGIN_PORTS.filter(p => p !== pluginPort)] : PLUGIN_PORTS;
    for (const port of ports) {
      try {
        const r = await fetch(`http://127.0.0.1:${port}/api/status`, { signal: AbortSignal.timeout(1200) });
        if (r.ok) {
          plugin = await r.json() as PluginStatus; pluginPort = port; pluginSeen = Date.now();
          // only once, right after the app starts (checking later would undo the quit that just wrote the note)
          if (!quitFlagChecked) { quitFlagChecked = true; if (existsSync(quitFlag)) { try { unlinkSync(quitFlag); } catch { } pluginPost("/api/dash/show"); ctx.log.info("Cluster window back on (it was turned off when the app quit)"); } }
          return;
        }
      } catch { /* try the next port */ }
      if (pluginPort && port === pluginPort && Date.now() - pluginSeen < 6000) return;   // brief hiccup: keep last answer
    }
    if (Date.now() - pluginSeen > 6000) plugin = null;
  }
  const pluginPost = (p: string) => fetch(`http://127.0.0.1:${pluginPort}${p}`, { method: "POST", body: "", signal: AbortSignal.timeout(8000) }).then(r => r.json()).catch(() => null);
  const studioUrl = () => `http://127.0.0.1:${pluginPort || 34568}/`;

  // ---------- put the plugin into SimHub ----------
  const payload = ctx.payloadDir("plugin");
  const payloadVersion = (() => { try { return readFileSync(path.join(payload, "version.txt"), "utf8").trim(); } catch { return full; } })();
  let deploy = { state: "pending" as "pending" | "ok" | "restart" | "failed" | "no-simhub", detail: "", at: 0 };
  const FILES: [string, string][] = [
    ["LianLiRing.dll", "LianLiRing.dll"],
    ["x86/libusb-1.0.dll", "LianLiRing/x86/libusb-1.0.dll"],
    ["x64/libusb-1.0.dll", "LianLiRing/x64/libusb-1.0.dll"],
    ["start.html", "LianLiRing/start.html"],
    ["ClusterStudio.ico", "LianLiRing/ClusterStudio.ico"],
  ];
  const same = (a: string, b: string) => { try { const x = readFileSync(a), y = readFileSync(b); return x.length === y.length && x.equals(y); } catch { return false; } };

  async function deployPlugin(): Promise<void> {
    simhubDir = findSimHub();
    if (!simhubDir) { deploy = { state: "no-simhub", detail: "SimHub wasn't found.", at: Date.now() }; return; }
    const todo = FILES.filter(([from, to]) => existsSync(path.join(payload, from)) && !same(path.join(payload, from), path.join(simhubDir, to)));
    if (todo.length === 0) {
      deploy = { state: plugin?.fullVersion && plugin.fullVersion !== payloadVersion ? "restart" : "ok", detail: `Plugin ${payloadVersion} is in SimHub's folder.`, at: Date.now() };
      return;
    }
    ctx.log.info(`Putting plugin ${payloadVersion} into ${simhubDir} (${todo.length} file${todo.length > 1 ? "s" : ""})…`);
    const failed: string[] = [];
    for (const [from, to] of todo) {
      const src = path.join(payload, from), dst = path.join(simhubDir, to);
      try {
        mkdirSync(path.dirname(dst), { recursive: true });
        try { copyFileSync(src, dst); }
        catch {
          // SimHub has the plugin loaded: Windows lets a file in use be renamed, so step it aside and copy the new one in
          const old = `${dst}.old`;
          try { unlinkSync(old); } catch { /* none */ }
          renameSync(dst, old);
          copyFileSync(src, dst);
        }
      } catch { failed.push(to); }
    }
    if (failed.length && WINDOWS) {
      // SimHub's folder is under Program Files: copy with admin rights from a visible script (one Windows prompt)
      ctx.log.info("SimHub's folder needs admin rights to change; asking Windows…");
      const cmd = path.join(ctx.installDir, "scripts", "deploy-plugin.cmd");
      mkdirSync(path.dirname(cmd), { recursive: true });
      const lines = ["@echo off"];
      for (const to of failed) {
        const from = FILES.find(f => f[1] === to)![0];
        const src = path.join(payload, from), dst = path.join(simhubDir, to);
        lines.push(`if not exist "${path.dirname(dst)}" mkdir "${path.dirname(dst)}"`);
        lines.push(`del /f /q "${dst}.old" >nul 2>&1`, `move /y "${dst}" "${dst}.old" >nul 2>&1`, `copy /y "${src}" "${dst}" >nul`);
      }
      lines.push(`icacls "${path.join(simhubDir, "LianLiRing.dll")}" /grant *S-1-5-32-545:(M) >nul`, `icacls "${path.join(simhubDir, "LianLiRing")}" /grant *S-1-5-32-545:(OI)(CI)(M) >nul`);
      writeFileSync(cmd, lines.join("\r\n") + "\r\n");
      ps("deploy-plugin-elevate", `Start-Process -FilePath ${q(cmd)} -Verb RunAs -WindowStyle Hidden -Wait`, 180_000);
      for (const to of [...failed]) { const from = FILES.find(f => f[1] === to)![0]; if (same(path.join(payload, from), path.join(simhubDir, to))) failed.splice(failed.indexOf(to), 1); }
    }
    if (failed.length) {
      deploy = { state: "failed", detail: `Couldn't copy ${failed.join(", ")} into ${simhubDir}.`, at: Date.now() };
      ctx.log.error(deploy.detail);
      return;
    }
    const restart = simhubRunning() || (!!plugin && plugin.fullVersion !== payloadVersion);   // SimHub has the old plugin loaded
    deploy = { state: restart ? "restart" : "ok", detail: restart ? `Plugin ${payloadVersion} is ready; SimHub loads it when it restarts.` : `Plugin ${payloadVersion} installed.`, at: Date.now() };
    ctx.log.info(deploy.detail);
    if (restart) notify("restart", "Restart SimHub to finish", `Cluster Studio ${payloadVersion} is installed. It starts working the next time SimHub starts (tray menu → Restart SimHub).`, "finish");
    else notify("installed", "Cluster Studio updated", `Plugin ${payloadVersion} is in SimHub. Start SimHub to use it.`, "finish");
  }

  async function restartSimHub(): Promise<string> {
    if (!simhubDir) simhubDir = findSimHub();
    if (!simhubDir) return "SimHub wasn't found.";
    ctx.log.info("Restarting SimHub…");
    if (WINDOWS) {
      spawnSync("taskkill.exe", ["/IM", "SimHubWPF.exe"], { windowsHide: true });   // ask it to close (saves its settings)
      for (let i = 0; i < 40 && simhubRunning(); i++) await sleep(500);
      if (simhubRunning()) spawnSync("taskkill.exe", ["/F", "/IM", "SimHubWPF.exe"], { windowsHide: true });
      await sleep(800);
      // start it through Explorer so it runs as you, not with this program's rights
      spawn("explorer.exe", [path.join(simhubDir, "SimHubWPF.exe")], { detached: true, stdio: "ignore", windowsHide: true }).unref();
    }
    deploy.state = "ok";
    return "SimHub is restarting.";
  }

  function openStudio() {
    const page = simhubDir ? path.join(simhubDir, "LianLiRing", "start.html") : "";
    if (!WINDOWS) { ctx.log.info(`Open ${studioUrl()}`); return; }
    const edge = [process.env["ProgramFiles(x86)"], process.env.ProgramFiles].filter(Boolean).map(p => path.join(p!, "Microsoft", "Edge", "Application", "msedge.exe")).find(existsSync);
    const url = page && existsSync(page) ? "file:///" + page.replace(/\\/g, "/") : studioUrl();
    const profile = path.join(process.env.LOCALAPPDATA || ctx.dataDir, "ClusterStudio", "studio");
    if (edge) spawn(edge, [`--app=${url}`, `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check"], { detached: true, stdio: "ignore" }).unref();
    else spawn("rundll32.exe", ["url.dll,FileProtocolHandler", studioUrl()], { detached: true, stdio: "ignore" }).unref();
  }

  // ---------- notices (Windows notifications, shown by the tray) ----------
  const notices: Notice[] = [];
  function notify(id: string, title: string, text: string, kind: "finish" | "update" | "warn") {
    if (kind === "finish" && !settings.notifyFinish) return;
    if (kind === "update" && !settings.notifyUpdate) return;
    notices.push({ id: `${id}-${Date.now()}`, title, text, level: kind === "warn" ? "warning" : "info", at: Date.now() });
    while (notices.length > 20) notices.shift();
  }

  // the host's own status (update availability) - read over loopback like any other client
  let hostStatus: any = null;
  async function pollHost() {
    try { const r = await fetch(`http://127.0.0.1:${ctx.port}/api/_host/status`, { signal: AbortSignal.timeout(4000) }); if (r.ok) hostStatus = await r.json(); } catch { /* next time */ }
    const v = hostStatus?.update?.available?.version;
    if (v && settings.noticedUpdate !== v) {
      settings.noticedUpdate = v; saveSettings();
      notify("update", `Cluster Studio ${v} is out`, "Right-click the tray icon → Install update, or it installs by itself when no game is running.", "update");
    }
  }

  // ---------- background ----------
  let lastConnected: boolean | null = null, lastGame = "";
  const timers = [
    setInterval(async () => {
      await pollPlugin();
      const c = plugin?.dashScreen?.connected ?? null;
      if (plugin && lastConnected !== null && c !== null && c !== lastConnected)
        ctx.log.info(c ? "Cluster screen connected." : "Cluster screen disconnected: the cluster window is hidden until it's back.");
      if (c !== null) lastConnected = c;
      const g = plugin?.game || "";
      if (g !== lastGame) { if (g) ctx.log.info(`Game: ${g}`); lastGame = g; }
      if (deploy.state === "restart" && plugin?.fullVersion === payloadVersion) { deploy.state = "ok"; ctx.log.info(`SimHub is running plugin ${payloadVersion}.`); }
    }, 2000),
    setInterval(pollHost, 10_000),
    setInterval(() => { if (deploy.state === "failed" || deploy.state === "no-simhub") deployPlugin().catch(e => ctx.log.error(String(e))); }, 60_000),
  ];
  await pollPlugin();
  await deployPlugin().catch(e => { deploy = { state: "failed", detail: String(e), at: Date.now() }; ctx.log.error(`Plugin install failed: ${e}`); });
  setTimeout(pollHost, 3000);

  // ---------- tray ----------
  let exiting = false, trayProc: ReturnType<typeof spawn> | null = null, trayPoll = 0, trayStarts = 0;
  const trayLog = path.join(ctx.dataDir, "tray.log");
  function startTray() {
    if (!WINDOWS || !settings.tray || exiting) return;
    try {
      const script = path.join(ctx.installDir, "scripts", "tray.ps1");
      mkdirSync(path.dirname(script), { recursive: true });
      copyFileSync(path.join(payload, "tray.ps1"), script);
      const icon = path.join(ctx.installDir, "installer-assets", "icon.ico");
      trayStarts++;
      const started = Date.now();
      // Windows PowerShell by full path, as a normal child (not detached), with its own console output kept in
      // data\tray-console.log: if it can't start or the script fails, the reason ends up in app.log.
      const psExe = path.join(process.env.SystemRoot || "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
      const consoleLog = path.join(ctx.dataDir, "tray-console.log");
      let out: number | "ignore" = "ignore";
      try { out = openSync(consoleLog, "a"); } catch { /* no console log then */ }
      const proc = spawn(psExe, ["-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", script, "-Port", String(ctx.port), "-Icon", icon, "-Name", "Cluster Studio", "-Log", trayLog],
        { stdio: ["ignore", out, out], windowsHide: true });
      trayProc = proc;
      ctx.log.info(`Tray icon starting (PowerShell pid ${proc.pid ?? "?"})…`);
      proc.on("error", e => ctx.log.warn(`Tray icon couldn't start: ${e.message}`));
      proc.on("exit", code => {
        if (typeof out === "number") { try { closeSync(out); } catch { /* closed */ } }
        if (trayProc === proc) trayProc = null;
        if (exiting || !settings.tray) return;
        const ran = ((Date.now() - started) / 1000).toFixed(1);
        const tail = (f: string) => { try { return readFileSync(f, "utf8").trim().split(/\r?\n/).slice(-4).join(" | "); } catch { return "(empty)"; } };
        ctx.log.warn(`Tray icon stopped after ${ran}s (exit code ${code}). tray.log: ${tail(trayLog)} · console: ${tail(consoleLog)}`);
        // it should run as long as the app does: try again, a few times, further apart each time
        if (trayStarts < 4) setTimeout(startTray, 5000 * trayStarts);
        else ctx.log.warn("Tray icon gave up after 4 tries; the status page has a Tray icon row with what to do.");
      });
    } catch (e) { ctx.log.warn(`Tray icon didn't start: ${e instanceof Error ? e.message : e}`); }   // never blocks startup
  }
  startTray();

  const busy = () => !!plugin?.game;
  const state = (): TrayState => ({
    appName: "Cluster Studio", version: full, pluginVersion: plugin?.fullVersion || plugin?.version || "",
    simhub: plugin ? "running" : simhubRunning() ? "starting" : "stopped",
    game: plugin?.game || "", ring: plugin ? !!plugin.ring?.connected : null,
    screenConnected: plugin?.dashScreen ? plugin.dashScreen.connected : null,
    screenName: plugin?.screens?.find(s => s.cluster)?.model || "",
    clusterOpen: !!plugin?.dashOpen, clusterHidden: !!plugin?.dashHidden,
    update: hostStatus?.update?.available?.version || "", updateInstalling: !!hostStatus?.update?.installing,
    restartNeeded: deploy.state === "restart", deployFailed: deploy.state === "failed" ? deploy.detail : "",
    notifyFinish: settings.notifyFinish, notifyUpdate: settings.notifyUpdate,
  });

  // ---------- requests the host passes on ----------
  const isControl = (req: IncomingMessage) =>
    ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "") &&
    /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(req.headers.host ?? "") && req.headers["x-installer"] === "control";
  const send = (res: ServerResponse, status: number, body: unknown) => { res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" }); res.end(JSON.stringify(body)); };
  const body = (req: IncomingMessage) => new Promise<any>(resolve => { let d = ""; req.on("data", c => { d += c; if (d.length > 10_000) req.destroy(); }); req.on("end", () => { try { resolve(JSON.parse(d || "{}")); } catch { resolve({}); } }); });
  const hostPost = (p: string, data: unknown = {}) => fetch(`http://127.0.0.1:${ctx.port}${p}`, { method: "POST", headers: { "X-Installer": "control", "Content-Type": "application/json" }, body: JSON.stringify(data), signal: AbortSignal.timeout(20_000) }).then(r => r.json()).catch(() => null);

  async function click(id: string): Promise<string> {
    switch (id) {
      case "open": openStudio(); return "";
      case "status": if (WINDOWS) spawn("rundll32.exe", ["url.dll,FileProtocolHandler", `http://127.0.0.1:${ctx.port}/pc`], { detached: true, stdio: "ignore" }).unref(); return "";
      case "cluster-show": return (await pluginPost("/api/dash/show"))?.message ?? "SimHub isn't answering.";
      case "cluster-hide": return (await pluginPost("/api/dash/hide"))?.message ?? "SimHub isn't answering.";
      case "update-install": await hostPost("/api/_host/update/install"); return "Installing the update…";
      case "update-check": { const s = await hostPost("/api/_host/update/check"); await pollHost(); return s?.summary || s?.error || "Checked for updates."; }
      case "restart-simhub": return await restartSimHub();
      case "folder": if (WINDOWS) execFile("explorer.exe", [simhubDir ? path.join(simhubDir, "LianLiRing") : ctx.installDir], () => {}); return "";
      case "notify-finish": settings.notifyFinish = !settings.notifyFinish; saveSettings(); return "";
      case "notify-update": settings.notifyUpdate = !settings.notifyUpdate; saveSettings(); return "";
      case "quit": {
        // Quitting turns the cluster window off too; it comes back the next time the app starts.
        exiting = true;
        if ((await pluginPost("/api/dash/hide"))?.ok) { try { writeFileSync(quitFlag, new Date().toISOString()); } catch { } }
        setTimeout(() => hostPost("/api/_host/stop"), 1500); return "";
      }
    }
    return "";
  }

  const handler = async (req: IncomingMessage, res: ServerResponse) => {
    const url = new URL(req.url || "/", "http://x");
    if (url.pathname === "/api/tray") {
      if (!isControl(req)) { ctx.log.warn(`Tray request refused (from ${req.socket.remoteAddress}, host ${req.headers.host})`); return send(res, 403, { error: "Not allowed." }); }
      trayPoll = Date.now();
      const since = Number(url.searchParams.get("since") || 0);
      return send(res, 200, { ...trayModel(state()), notices: notices.filter(n => n.at > since), exit: exiting });
    }
    if (url.pathname === "/api/tray/click" && req.method === "POST") {
      if (!isControl(req)) return send(res, 403, { error: "Not allowed." });
      const b = await body(req);
      return send(res, 200, { ok: true, message: await click(String(b.id || "")) });
    }
    if (url.pathname === "/api/settings" && req.method === "POST") {
      if (!isControl(req)) return send(res, 403, { error: "Not allowed." });
      const b = await body(req);
      for (const k of ["notifyFinish", "notifyUpdate", "tray"] as const) if (typeof b[k] === "boolean") settings[k] = b[k];
      saveSettings();
      if (b.tray === true && !trayProc) startTray();
      if (b.tray === false) { exiting = true; setTimeout(() => { exiting = false; trayProc = null; }, 6000); }
      return send(res, 200, settings);
    }
    if (url.pathname === "/api/settings") return send(res, 200, settings);
    // anything else: the studio lives in SimHub
    res.writeHead(302, { Location: plugin ? studioUrl() : "/pc" }); res.end();
  };

  const checks = async (): Promise<Check[]> => {
    const rows: Check[] = [];
    if (!simhubDir) rows.push({ id: "simhub", title: "SimHub", state: "bad", detail: "SimHub isn't installed (or isn't where Windows says).", help: ["Install SimHub from `https://www.simhubdash.com/download-2/`.", "Then press restart below: Cluster Studio puts its plugin into SimHub by itself."] });
    else rows.push({ id: "simhub", title: "SimHub", state: "ok", detail: `Found in \`${simhubDir}\`.` });

    if (deploy.state === "failed") rows.push({ id: "plugin", title: "Plugin in SimHub", state: "bad", detail: deploy.detail, help: [
      "Close SimHub, then press restart below (it tries again with admin rights; approve the Windows prompt).",
      `If antivirus blocked it, add \`${ctx.installDir}\` as an exception and also \`${path.join(simhubDir || "C:\\Program Files (x86)\\SimHub", "LianLiRing.dll")}\`.`] });
    else if (deploy.state === "restart") rows.push({ id: "plugin", title: "Plugin in SimHub", state: "warn", detail: `Plugin ${payloadVersion} is installed; SimHub is still running ${plugin?.fullVersion || "the old one"}.`, help: ["Restart SimHub: tray icon → Restart SimHub, or close and reopen it yourself."] });
    else if (simhubDir) rows.push({ id: "plugin", title: "Plugin in SimHub", state: "ok", detail: `Plugin ${payloadVersion} installed.` });

    if (simhubDir) {
      if (plugin) rows.push({ id: "running", title: "SimHub and the plugin", state: "ok", detail: `Running · plugin ${plugin.fullVersion || plugin.version}${plugin.game ? ` · game: ${plugin.game}` : ""}.` });
      else if (simhubRunning()) rows.push({ id: "running", title: "SimHub and the plugin", state: "warn", detail: "SimHub is open but the plugin isn't answering.", help: [
        "In SimHub: Settings → Plugins → tick **Lian Li Ring Shift Lights**, then restart SimHub.",
        "If SimHub asked whether to enable a new plugin when it started, answer Yes.",
        `Still nothing? Send the end of \`${path.join(simhubDir, "LianLiRing.log")}\`.`] });
      else rows.push({ id: "running", title: "SimHub and the plugin", state: "info", detail: "SimHub isn't running. The ring, cluster and studio work while it is." });
    }
    if (WINDOWS && settings.tray) {
      if (Date.now() - trayPoll < 10_000) rows.push({ id: "tray", title: "Tray icon", state: "ok", detail: "Running. Windows may hide it behind the ^ arrow by the clock; drag it onto the taskbar to keep it visible." });
      else rows.push({ id: "tray", title: "Tray icon", state: "warn", detail: "The tray icon isn't running.", help: [
        "Press restart below to start it again.",
        `If it keeps stopping, send \`${trayLog}\` (and \`${path.join(ctx.dataDir, "app.log")}\`).`,
        `If Bitdefender blocks PowerShell scripts, add \`${path.join(ctx.installDir, "scripts")}\` to its exceptions.`] });
    }
    if (plugin) {
      rows.push(plugin.ring?.connected
        ? { id: "ring", title: "LED ring", state: "ok", detail: `Connected · ${plugin.ring.fps ?? 0} updates/s.` }
        : { id: "ring", title: "LED ring", state: "warn", detail: plugin.ring?.error || "Not found.", help: ["Close **L-Connect 3** (tray icon → Exit): only one program can drive the ring.", "Check the ring's USB cable, then Devices → Reconnect in the studio."] });
      const sc = plugin.dashScreen;
      if (plugin.dashHidden) rows.push({ id: "screen", title: "Cluster screen", state: "info", detail: "The cluster window is hidden (tray menu → Show cluster window)." });
      else if (sc && !sc.connected && (sc as any).wrongMode) { const w = (sc as any).wrongMode; rows.push({ id: "screen", title: "Cluster screen", state: "warn", detail: `The 8.8" screen is connected but Windows runs it at ${w.width}×${w.height}, so the cluster window stays hidden.`, help: ["Windows Settings → System → Display → pick that screen → Display resolution **1920 × 480**.", "If 1920 × 480 isn't offered, plug the screen straight into the PC (not a hub): the hub isn't passing on the screen's details.", "The cluster opens by itself once it's 1920 × 480."] }); }
      else if (sc && !sc.connected) rows.push({ id: "screen", title: "Cluster screen", state: "info", detail: sc.whenMissing === "main" ? "The 8.8\" screen isn't connected; the cluster shows on the main screen instead." : "The 8.8\" screen isn't connected, so the cluster window stays hidden. It opens by itself when the screen is back.", help: ["Connect the screen and set it to secondary-screen (extended) mode in Windows display settings.", "Using another screen? Studio → Devices → Cluster screen."] });
      else rows.push({ id: "screen", title: "Cluster screen", state: "ok", detail: `${plugin.screens?.find(s => s.cluster)?.model || "8.8\" screen"} connected${plugin.dashOpen ? " · cluster showing" : ""}.` });
      if (!plugin.browser) rows.push({ id: "edge", title: "Microsoft Edge", state: "bad", detail: "The cluster window uses Microsoft Edge, which wasn't found.", help: ["Install Edge from `https://www.microsoft.com/edge`."] });
    }
    return rows;
  };

  return {
    handler,
    checks,
    links: () => plugin ? [{ label: "Open Cluster Studio on this PC (also: double-click the tray icon)", url: studioUrl() }] : [],
    isIdle: () => !busy(),   // never update in the middle of a race
    async stop() {
      exiting = true;                       // the tray sees this, removes its icon and exits
      for (const t of timers) clearInterval(t);
      await sleep(2500);
    },
  };
}
