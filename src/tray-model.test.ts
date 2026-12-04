import { expect, test } from "bun:test";
import { activity, statusLines, tooltip, trayModel, type TrayState } from "./tray-model";

const base: TrayState = { appName: "Cluster Studio", version: "6.27.0.5", pluginVersion: "6.27.0.5", simhub: "running", game: "", ring: true,
  screenConnected: true, screenName: "Lian Li SM088X", clusterOpen: true, clusterHidden: false, update: "", updateInstalling: false,
  restartNeeded: false, deployFailed: "", notifyFinish: true, notifyUpdate: true };
const ids = (s: TrayState) => trayModel(s).items.filter((i: any) => i.id).map((i: any) => i.id);

test("idle: open first and default, quit last, no update item", () => {
  const m = trayModel(base);
  expect(m.items[0]).toMatchObject({ id: "open", default: true });
  expect(m.items.at(-1)).toMatchObject({ id: "quit", text: "Quit Cluster Studio (v6.27.0.5)" });
  expect(ids(base)).not.toContain("update-install");
  expect(m.busy).toBe(false);
  expect(tooltip(base)).toBe("Cluster Studio 6.27.0.5 · Idle");
});
test("update shows only when out, and asks first during a race", () => {
  expect(ids({ ...base, update: "6.28.0.1" })).toContain("update-install");
  const racing = trayModel({ ...base, update: "6.28.0.1", game: "Wreckfest 2" });
  const item: any = racing.items.find((i: any) => i.id === "update-install");
  expect(item.text).toBe("Install update (v6.28.0.1)");
  expect(item.confirm).toContain("Wreckfest 2 is running");
  expect((racing.items.at(-1) as any).confirm).toContain("Quit now?");
  expect((trayModel({ ...base, update: "6.28.0.1" }).items.find((i: any) => i.id === "update-install") as any).confirm).toBeUndefined();
});
test("cluster window: hide/show and screen states", () => {
  expect(ids(base)).toContain("cluster-hide");
  expect(ids({ ...base, clusterHidden: true })).toContain("cluster-show");
  expect(statusLines({ ...base, screenConnected: false })).toContain("Cluster screen: not connected (window hidden)");
  expect(statusLines(base)).toContain("Cluster screen: Lian Li SM088X · showing");
  expect(ids({ ...base, simhub: "stopped" })).not.toContain("cluster-hide");
});
test("activity and restart after update", () => {
  expect(activity({ ...base, game: "Forza Horizon 6" })).toBe("Racing · Forza Horizon 6");
  expect(activity({ ...base, simhub: "stopped" })).toBe("SimHub not running");
  const s = { ...base, restartNeeded: true };
  expect(ids(s)).toContain("restart-simhub");
  expect(statusLines(s)).toContain("Update installed · restart SimHub to finish");
});
test("hover text stays within 127 characters", () => {
  expect(tooltip({ ...base, game: "x".repeat(300) }).length).toBeLessThanOrEqual(127);
});
test("notification switches are checkmarks", () => {
  const sub: any = trayModel({ ...base, notifyUpdate: false }).items.find((i: any) => i.kind === "submenu");
  expect(sub.items.map((i: any) => i.checked)).toEqual([true, false]);
});
