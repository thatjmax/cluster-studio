// What the tray icon shows, as plain data. installer/tray.ps1 draws exactly this, so all wording and rules live
// here (and are tested in src/tray-model.test.ts).

export type TrayState = {
  appName: string; version: string; pluginVersion: string;
  simhub: "running" | "starting" | "stopped";
  game: string; ring: boolean | null;
  screenConnected: boolean | null; screenName: string;
  clusterOpen: boolean; clusterHidden: boolean;
  update: string; updateInstalling: boolean;
  restartNeeded: boolean; deployFailed: string;
  notifyFinish: boolean; notifyUpdate: boolean;
};
export type Notice = { id: string; title: string; text: string; level: "info" | "warning" | "error"; at: number };
export type TrayItem =
  | { kind: "action"; id: string; text: string; default?: boolean; confirm?: string }
  | { kind: "status"; text: string }
  | { kind: "check"; id: string; text: string; checked: boolean }
  | { kind: "sep" }
  | { kind: "submenu"; text: string; items: TrayItem[] };
export type TrayModel = { tooltip: string; items: TrayItem[]; busy: boolean };

/** One line for the hover text (Windows cuts it at 127 characters). */
export function activity(s: TrayState): string {
  if (s.updateInstalling) return "Installing update";
  if (s.deployFailed) return "Plugin install failed";
  if (s.restartNeeded) return "Restart SimHub to finish update";
  if (s.simhub !== "running") return s.simhub === "starting" ? "Waiting for SimHub" : "SimHub not running";
  if (s.game) return `Racing · ${s.game}`;
  return "Idle";
}

export function tooltip(s: TrayState): string {
  const t = `${s.appName} ${s.version} · ${activity(s)}`;
  return t.length > 127 ? t.slice(0, 126) + "…" : t;
}

export function statusLines(s: TrayState): string[] {
  const lines: string[] = [];
  if (s.simhub !== "running") lines.push(s.simhub === "starting" ? "SimHub is starting…" : "SimHub isn't running");
  else {
    lines.push(s.game ? `Game: ${s.game}` : "Idle · no game running");
    lines.push(s.ring ? "LED ring: connected" : "LED ring: not found");
    if (s.clusterHidden) lines.push("Cluster window: hidden by you");
    else if (s.screenConnected === false) lines.push("Cluster screen: not connected (window hidden)");
    else lines.push(`Cluster screen: ${s.screenName || "connected"}${s.clusterOpen ? " · showing" : ""}`);
  }
  if (s.restartNeeded) lines.push("Update installed · restart SimHub to finish");
  if (s.deployFailed) lines.push("Plugin install failed (open the status page)");
  return lines;
}

const busyText = (s: TrayState) => `${s.game} is running in SimHub.`;

export function trayModel(s: TrayState): TrayModel {
  const busy = !!s.game;
  const items: TrayItem[] = [
    { kind: "action", id: "open", text: `Open ${s.appName}`, default: true },
    { kind: "sep" },
    ...statusLines(s).map(text => ({ kind: "status" as const, text })),
    { kind: "sep" },
  ];
  if (s.simhub === "running") {
    items.push(s.clusterHidden
      ? { kind: "action", id: "cluster-show", text: "Show cluster window" }
      : { kind: "action", id: "cluster-hide", text: "Hide cluster window" });
  }
  if (s.restartNeeded) items.push({ kind: "action", id: "restart-simhub", text: "Restart SimHub to finish update", confirm: busy ? `${busyText(s)} Restarting SimHub ends the session. Restart now?` : undefined });
  if (s.update) items.push({ kind: "action", id: "update-install", text: `Install update (v${s.update})`, confirm: busy ? `${busyText(s)} Installing the update restarts Cluster Studio and may need a SimHub restart. Install now?` : undefined });
  items.push(
    { kind: "action", id: "update-check", text: "Check for updates" },
    { kind: "action", id: "status", text: "Status and setup page" },
    { kind: "action", id: "folder", text: "Open the plugin folder" },
    { kind: "submenu", text: "Notifications", items: [
      { kind: "check", id: "notify-finish", text: "When an update finishes installing", checked: s.notifyFinish },
      { kind: "check", id: "notify-update", text: "When an update is out", checked: s.notifyUpdate },
    ] },
    { kind: "sep" },
    { kind: "action", id: "quit", text: `Quit ${s.appName} (v${s.version})`, confirm: busy ? `${busyText(s)} Quitting closes the cluster window and stops the tray icon and updates (the ring keeps working). Quit now?` : undefined },
  );
  return { tooltip: tooltip(s), items, busy };
}
