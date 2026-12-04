// Collects what goes into SimHub into build/plugin (the installer payload "plugin"):
// LianLiRing.dll (built by CI's Windows job, or PLUGIN_DLL=path), libusb, the studio launcher page and icon.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "build", "plugin");
const config = JSON.parse(readFileSync(path.join(root, "installer.config.json"), "utf8"));
const full = `${config.version}.${(Number(config.build) || 0) + Number(process.env.GITHUB_RUN_NUMBER || 0)}`;
const dll = process.env.PLUGIN_DLL || [path.join(root, "prebuilt-plugin", "LianLiRing.dll"), path.join(root, "bin", "Release", "net48", "LianLiRing.dll")].find(existsSync);
if (!dll || !existsSync(dll)) throw new Error("LianLiRing.dll not found. Build the plugin first (CI's Windows job), or set PLUGIN_DLL=path.");
rmSync(out, { recursive: true, force: true });
for (const d of ["x86", "x64"]) mkdirSync(path.join(out, d), { recursive: true });
copyFileSync(dll, path.join(out, "LianLiRing.dll"));
copyFileSync(path.join(root, "libusb", "x86", "libusb-1.0.dll"), path.join(out, "x86", "libusb-1.0.dll"));
copyFileSync(path.join(root, "libusb", "x64", "libusb-1.0.dll"), path.join(out, "x64", "libusb-1.0.dll"));
for (const f of ["start.html", "ClusterStudio.ico"]) copyFileSync(path.join(root, f), path.join(out, f));
copyFileSync(path.join(root, "installer", "tray.ps1"), path.join(out, "tray.ps1"));
writeFileSync(path.join(out, "version.txt"), full);
console.log(`Staged the plugin ${full} from ${path.relative(root, dll)}`);
