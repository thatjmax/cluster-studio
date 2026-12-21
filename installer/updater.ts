import { spawn } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Logger } from "./log";

/**
 * Updates from GitHub Releases. Each push to main builds "<App>-Setup.exe" in GitHub Actions and
 * publishes it as a release; this checks for a newer one, downloads it, and runs it quietly.
 * A private repo needs a read-only access token, saved once from the status page.
 */
export type UpdaterOptions = {
  repo: string;            // "owner/name"; empty disables updates
  current: string;         // full version, e.g. 2.1.0.12
  dataDir: string;
  log: Logger;
  /** Installs wait until the app isn't in use (the app decides what idle means). */
  isIdle: () => boolean;
  api?: string;            // override for tests
  /** Where the setup program is downloaded. Always the same file name, so one antivirus exception covers every update. */
  downloadDir?: string;
  /** File name of the downloaded setup program, e.g. "Rig-Remote-Setup.exe". */
  setupName: string;
  /** Display name for log lines. */
  appName: string;
};
type Release = { version: string; tag: string; notes: string; assetUrl: string; published: string };
type Settings = { token?: string; auto?: boolean };

const newer = (a: string, b: string) => {
  const x = a.split(".").map(Number), y = b.split(".").map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};

export function createUpdater(options: UpdaterOptions) {
  const { repo, current, dataDir, log } = options;
  const api = options.api || "https://api.github.com";
  const settingsFile = path.join(dataDir, "update.json");
  const downloads = options.downloadDir || path.join(dataDir, "updates");
  let settings: Settings = (() => { try { return JSON.parse(readFileSync(settingsFile, "utf8")); } catch { return {}; } })();
  type Access = "unknown" | "public" | "ok" | "rejected" | "no-access" | "needs-token";
  let state: { checking: boolean; lastCheck: number; error: string; available: Release | null; installing: boolean;
    access: Access; latest: string; summary: string } =
    { checking: false, lastCheck: 0, error: "", available: null, installing: false, access: "unknown", latest: "", summary: "" };
  const save = () => { mkdirSync(dataDir, { recursive: true }); writeFileSync(settingsFile, JSON.stringify(settings, null, 2)); };
  const headers = (accept = "application/vnd.github+json") => ({
    Accept: accept, "User-Agent": "windows-installer", "X-GitHub-Api-Version": "2022-11-28",
    ...(settings.token ? { Authorization: `Bearer ${settings.token}` } : {}),
  });
  const get = (url: string) => fetch(url, { headers: headers(), signal: AbortSignal.timeout(15_000) });

  /** Two separate questions: can we see the repo (is the token good), and is there a newer release. */
  async function check(): Promise<Release | null> {
    if (!repo || state.checking) return state.available;
    state.checking = true;
    let outcome = "";
    try {
      const repoResponse = await get(`${api}/repos/${repo}`);
      if (repoResponse.status === 401) {
        state.access = "rejected";
        throw new Error("GitHub rejected the access token (mistyped, revoked or expired). Paste a new one.");
      }
      if (repoResponse.status === 404 || repoResponse.status === 403) {
        state.access = settings.token ? "no-access" : "needs-token";
        throw new Error(settings.token
          ? `The token works but can't see ${repo}. Edit the token: Repository access → ${repo}, Permissions → Contents: Read-only.`
          : `${repo} is private, so this PC needs an access token to download updates.`);
      }
      if (!repoResponse.ok) throw new Error(`GitHub answered ${repoResponse.status}. Try again later.`);
      state.access = settings.token ? "ok" : "public";

      const response = await get(`${api}/repos/${repo}/releases/latest`);
      if (response.status === 404) {
        state.latest = "";
        state.available = null;
        state.error = "";
        state.summary = "No releases published yet. They appear after GitHub finishes a build.";
        outcome = "no releases yet";
        return null;
      }
      if (!response.ok) throw new Error(`GitHub answered ${response.status} for the latest release.`);
      const release = await response.json() as { tag_name: string; body?: string; published_at: string; assets: { name: string; url: string }[] };
      const asset = release.assets.find(item => /setup\.exe$/i.test(item.name));
      const version = release.tag_name.replace(/^v/, "");
      state.latest = version;
      state.error = "";
      if (!asset) {
        state.available = null;
        state.summary = `Release ${version} has no installer attached yet.`;
        outcome = `release ${version} has no installer`;
      } else if (newer(version, current)) {
        state.available = { version, tag: release.tag_name, notes: (release.body || "").slice(0, 2000), assetUrl: asset.url, published: release.published_at };
        state.summary = `Update ${version} is available (running ${current}).`;
        outcome = `update ${version} available`;
      } else {
        state.available = null;
        state.summary = `Up to date: running ${current}, latest release ${version}.`;
        outcome = `up to date (${current})`;
      }
    } catch (error) {
      state.error = error instanceof Error ? error.message : String(error);
      state.summary = "";
      outcome = state.error;
    } finally {
      state.checking = false;
      state.lastCheck = Date.now();
      if (outcome && outcome !== lastOutcome) log[state.error ? "warn" : "info"](`Update check: ${outcome}`);
      lastOutcome = outcome;
    }
    return state.available;
  }
  let lastOutcome = "";

  async function install(release: Release) {
    if (state.installing) return;
    state.installing = true;
    try {
      log.info(`Downloading update ${release.version}…`);
      mkdirSync(downloads, { recursive: true });
      for (const name of readdirSync(downloads)) { try { rmSync(path.join(downloads, name), { force: true }); } catch { /* replaced below */ } }
      // GitHub redirects to a storage URL that must not receive the token.
      const first = await fetch(release.assetUrl, { headers: headers("application/octet-stream"), redirect: "manual", signal: AbortSignal.timeout(30_000) });
      const location = first.headers.get("location");
      const response = location ? await fetch(location, { signal: AbortSignal.timeout(300_000) }) : first;
      if (!response.ok) throw new Error(`Download failed (${response.status}).`);
      const file = path.join(downloads, process.platform === "win32" ? options.setupName : options.setupName.replace(/\.exe$/i, ""));
      writeFileSync(file, Buffer.from(await response.arrayBuffer()));
      if (process.platform !== "win32") chmodSync(file, 0o755);
      log.info(`Installing update ${release.version}. ${options.appName} restarts in a moment.`);
      // The setup program stops this server, replaces it, and starts the new one.
      spawn(file, ["--install", "--quiet"], { detached: true, stdio: "ignore", windowsHide: true }).unref();
    } catch (error) {
      state.installing = false;
      state.error = error instanceof Error ? error.message : String(error);
      log.warn(`Update failed: ${state.error}`);
    }
  }

  // Check shortly after start, then every 30 minutes; install when the app is idle.
  const EVERY = 30 * 60_000;
  let nextCheck = Date.now() + EVERY;
  if (repo) setTimeout(() => { check().catch(() => {}); }, 5000).unref?.();
  const timer = setInterval(async () => {
    if (!repo || state.installing) return;
    if (Date.now() >= nextCheck) { nextCheck = Date.now() + EVERY; await check(); }
    if (state.available && settings.auto !== false && options.isIdle()) install(state.available);
  }, 60_000);
  timer.unref?.();

  return {
    status: () => ({ enabled: !!repo, repo, current, hasToken: !!settings.token, auto: settings.auto !== false,
      checking: state.checking, lastCheck: state.lastCheck, error: state.error, available: state.available, installing: state.installing,
      access: state.access, latest: state.latest, summary: state.summary }),
    async setToken(token: string) {
      settings.token = token.trim() || undefined; save();
      lastOutcome = "";
      await check();
      const verdict = state.access === "ok" ? `accepted: it can read ${repo}`
        : state.access === "rejected" ? "rejected by GitHub" : state.access === "no-access" ? `saved, but it has no access to ${repo}`
        : settings.token ? "saved; GitHub couldn't be reached to verify it" : "removed";
      log[state.access === "ok" || !settings.token ? "info" : "warn"](`Update token ${verdict}.`);
      return state.available;
    },
    setAuto(auto: boolean) { settings.auto = auto; save(); },
    check,
    async installNow() { const release = state.available || await check(); if (release) await install(release); return !!release; },
    stop: () => clearInterval(timer),
  };
}
