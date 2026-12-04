import { execFile } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import http, { type IncomingMessage, type ServerResponse } from "node:http";
import path from "node:path";
import type { AppInstance, Check } from "./contract";
import { createLogger, type Logger } from "./log";
import { statusPage } from "./status-page";
import { createUpdater } from "./updater";

export type HostOptions = {
  appId: string; appName: string; setupName: string;
  port: number; installDir: string; dataDir: string; updateDir: string;
  version: string; build: string; fullVersion: string; repo: string;
  firewall: boolean;
  startApp: (log: Logger) => Promise<AppInstance>;
  onStop: (restart: boolean) => void;
};

/** netsh commands (run elevated from a visible .cmd): one allow rule bound to the program, home network only. */
export function firewallCommands(exe: string, port: number, name: string) {
  return [
    `netsh advfirewall firewall delete rule name="${name}" >nul`,
    `netsh advfirewall firewall delete rule name=all program="${exe}" >nul`,
    `netsh advfirewall firewall add rule name="${name}" dir=in action=allow program="${exe}" protocol=TCP localport=${port} remoteip=localsubnet profile=any >nul`,
  ];
}

const json = (res: ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  res.end(JSON.stringify(body));
};
const readBody = (req: IncomingMessage) => new Promise<any>(resolve => {
  let data = "";
  req.on("data", chunk => { data += chunk; if (data.length > 100_000) req.destroy(); });
  req.on("end", () => { try { resolve(JSON.parse(data || "{}")); } catch { resolve({}); } });
});
const isLoopback = (req: IncomingMessage) => ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(req.socket.remoteAddress ?? "");
/** Same PC, addressed by name (blocks DNS-rebinding). */
const isLocal = (req: IncomingMessage) => isLoopback(req) && /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i.test(req.headers.host ?? "");
/** Plus a custom header a web page can't send cross-site. */
const isControl = (req: IncomingMessage) => isLocal(req) && req.headers["x-installer"] === "control";

export async function startHost(o: HostOptions) {
  const log = createLogger(o.dataDir);
  const started = Date.now();
  let app: AppInstance = {};
  let appError = "";
  const updater = createUpdater({
    repo: o.repo, current: o.fullVersion, dataDir: o.dataDir, log, appName: o.appName, setupName: o.setupName,
    downloadDir: o.updateDir, api: process.env.INSTALLER_UPDATE_API, isIdle: () => app.isIdle?.() ?? true,
  });

  let firewallCache = { at: 0, value: null as boolean | null };
  const firewallOk = () => new Promise<boolean | null>(resolve => {
    if (!o.firewall || process.platform !== "win32") return resolve(null);
    if (Date.now() - firewallCache.at < 30_000) return resolve(firewallCache.value);
    execFile("netsh", ["advfirewall", "firewall", "show", "rule", `name=${o.appName}`], { windowsHide: true, timeout: 5000 }, error => {
      firewallCache = { at: Date.now(), value: !error }; resolve(firewallCache.value);
    });
  });

  async function status() {
    let appChecks: Check[] = [];
    try { appChecks = (await app.checks?.()) ?? []; } catch (error) { appChecks = [{ id: "app", title: o.appName, state: "bad", detail: `Status check failed: ${error instanceof Error ? error.message : error}` }]; }
    const fw = await firewallOk();
    const checks: Check[] = [
      appError
        ? { id: "running", title: `${o.appName} didn't start`, state: "bad", detail: appError, help: ["Open the log folder below and send the end of app.log to whoever maintains the app.", "Press restart."] }
        : { id: "running", title: `${o.appName} is running`, state: "ok", detail: "Starts by itself when you sign in to Windows." },
      ...(fw === false ? [{ id: "firewall", title: "Windows Firewall", state: "warn" as const, detail: "Other devices on your network may be blocked.", help: ["Press \"allow through firewall\" below and approve the Windows prompt."] }] : []),
      ...appChecks,
    ];
    let links: { label: string; url: string }[] = [];
    try { links = app.links?.() ?? []; } catch { /* none */ }
    return {
      app: o.appName, version: `${o.version} (build ${o.build})`, startedAt: started, installDir: o.installDir, dataDir: o.dataDir,
      logFile: log.file, checks, links, firewall: fw, update: updater.status(), log: log.recent(60),
    };
  }

  async function route(req: IncomingMessage, res: ServerResponse) {
    const url = new URL(req.url || "/", "http://x");
    const p = url.pathname;
    if (p === "/api/_host/info") return json(res, 200, { app: o.appId, version: o.version, build: o.build, fullVersion: o.fullVersion });
    if (p === "/pc" || p === "/pc/") {
      if (!isLoopback(req)) { res.writeHead(302, { Location: "/" }); return res.end(); }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" });
      return res.end(statusPage(o.appName));
    }
    if (p === "/api/_host/status") return isLocal(req) ? json(res, 200, await status()) : json(res, 403, { error: "Not allowed." });
    if (p.startsWith("/api/_host/") && req.method === "POST") {
      if (!isControl(req)) return json(res, 403, { error: "Not allowed." });
      const body = await readBody(req);
      switch (p.slice("/api/_host/".length)) {
        case "stop": case "restart": {
          const restart = p.endsWith("restart");
          log.info(restart ? "Restart requested." : "Stop requested.");
          json(res, 200, { ok: true });
          setTimeout(async () => { try { await app.stop?.(); } catch { /* stopping anyway */ } o.onStop(restart); }, 100);
          return;
        }
        case "open-folder": {
          const dir = body.which === "data" ? o.dataDir : o.installDir;
          if (process.platform === "win32") execFile("explorer.exe", [dir], () => {});
          return json(res, 200, { ok: true });
        }
        case "fix-firewall": {
          if (process.platform !== "win32" || !o.firewall) return json(res, 200, { ok: false });
          const file = path.join(o.installDir, "scripts", "firewall.cmd");
          mkdirSync(path.dirname(file), { recursive: true });
          writeFileSync(file, ["@echo off", ...firewallCommands(process.execPath, o.port, o.appName)].join("\r\n") + "\r\n");
          execFile("powershell.exe", ["-NoProfile", "-WindowStyle", "Hidden", "-Command", `Start-Process -FilePath '${file.replace(/'/g, "''")}' -Verb RunAs -WindowStyle Hidden -Wait`],
            { windowsHide: true, timeout: 120_000 }, error => { firewallCache.at = 0; log[error ? "warn" : "info"](error ? "Firewall change was cancelled or failed." : "Firewall rule updated."); });
          return json(res, 200, { ok: true });
        }
        case "update/token": await updater.setToken(typeof body.token === "string" ? body.token.slice(0, 400) : ""); return json(res, 200, updater.status());
        case "update/check": await updater.check(); return json(res, 200, updater.status());
        case "update/install": return json(res, 200, { ok: await updater.installNow() });
        case "update/auto": updater.setAuto(body.auto !== false); return json(res, 200, updater.status());
      }
      return json(res, 404, { error: "Not found." });
    }
    if (app.handler) return app.handler(req, res);
    res.writeHead(302, { Location: "/pc" }); res.end();
  }

  const server = http.createServer((req, res) => {
    route(req, res).catch(error => {
      log.error(`${req.method} ${req.url} failed: ${error instanceof Error ? error.message : error}`);
      if (!res.headersSent) json(res, 500, { error: "Something went wrong." });
    });
  });
  server.keepAliveTimeout = 65_000;
  await new Promise<void>((resolve, reject) => {
    let attempts = 0;
    const listen = () => {
      server.once("error", (error: NodeJS.ErrnoException) => {
        // During an update the previous copy may still be letting go of the port.
        if (error.code === "EADDRINUSE" && ++attempts < 20) return setTimeout(listen, 500);
        log.error(error.code === "EADDRINUSE" ? `Port ${o.port} is already in use.` : `Could not start: ${error.message}`);
        reject(error);
      });
      server.listen(o.port, "0.0.0.0", () => resolve());
    };
    listen();
  });
  log.info(`${o.appName} ${o.version} (build ${o.build}) running on port ${o.port}.`);
  try { app = await o.startApp(log); }
  catch (error) { appError = error instanceof Error ? error.message : String(error); log.error(`App failed to start: ${appError}`); }
  server.on("close", () => updater.stop());
  return server;
}
