/**
 * Builds release/<App>-Setup.exe from installer.config.json (repo root). Run: node installer/build.mjs
 *
 * Flags: --skip-prebuild (reuse the last app build), --no-bump, --linux (also build a Linux copy for testing)
 * In GitHub Actions the build number is config.build + GITHUB_RUN_NUMBER and nothing is written back.
 */
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const args = new Set(process.argv.slice(2));
// On Windows a shell is only needed for .cmd/.bat (npm, pnpm). Running an .exe through cmd.exe would strip the quotes
// from arguments like --define __VERSION__="1.2.3" and split "App Name" at the space.
const run = (command, commandArgs, options = {}) => {
  const shell = process.platform === "win32" && (/\.(cmd|bat)$/i.test(command) || !/[\\/]/.test(command) && command !== "bun");
  const result = spawnSync(command, commandArgs, { stdio: "inherit", shell, cwd: root, ...options });
  if (result.status !== 0) throw new Error(`${command} ${commandArgs.join(" ")} failed`);
};

// 1. Config and version
const configFile = path.join(root, "installer.config.json");
const config = JSON.parse(readFileSync(configFile, "utf8"));
for (const key of ["name", "id", "port", "version", "entry", "payload"]) if (config[key] === undefined) throw new Error(`installer.config.json is missing "${key}"`);
if (!/^\d+\.\d+\.\d+$/.test(config.version)) throw new Error('"version" must look like 1.2.3');
const ci = process.env.GITHUB_RUN_NUMBER;
let build = Number(config.build) || 0;
if (ci) build += Number(ci);
else if (!args.has("--no-bump")) { build += 1; config.build = build; writeFileSync(configFile, JSON.stringify(config, null, 2) + "\n"); }
if (build > 65535) throw new Error("Build number too large (Chrome extension versions cap parts at 65535); bump version and reset build.");
const full = `${config.version}.${build}`;
const repo = process.env.GITHUB_REPOSITORY || config.repo || "";
const setupName = `${config.name.replace(/[^A-Za-z0-9]+/g, "-")}-Setup.exe`;
console.log(`\nBuilding ${config.name} ${config.version} (build ${build})${repo ? ` · updates from ${repo}` : " · no update repo set"}\n`);

// 2. The app's own build
if (config.prebuild && !args.has("--skip-prebuild")) run(config.prebuild, [], { shell: true });

// 3. Stamp versions into files that carry one (e.g. a Chrome extension manifest)
const stamped = [];
for (const file of config.stampVersion ?? []) {
  const target = path.join(root, file);
  const original = readFileSync(target, "utf8");
  const data = JSON.parse(original);
  data.version = full;
  stamped.push([target, original]);
  writeFileSync(target, JSON.stringify(data, null, 2) + "\n");
}

try {
  // 4. Payload: every file under each payload folder, subfolders included
  const entries = [], chunks = [];
  const add = (folder, source) => {
    const walk = dir => {
      for (const name of readdirSync(dir).sort()) {
        const file = path.join(dir, name);
        if (statSync(file).isDirectory()) { walk(file); continue; }
        const bytes = readFileSync(file);
        entries.push({ p: `${folder}/${path.relative(source, file).split(path.sep).join("/")}`, n: bytes.length });
        chunks.push(bytes);
      }
    };
    if (!existsSync(source)) throw new Error(`Payload folder not found: ${source}. Did the app build run?`);
    statSync(source).isDirectory() ? walk(source) : (() => { const bytes = readFileSync(source); entries.push({ p: `${folder}/${path.basename(source)}`, n: bytes.length }); chunks.push(bytes); })();
  };
  for (const [folder, source] of Object.entries(config.payload)) {
    if (["data", "updates", "scripts", "installer-assets"].includes(folder)) throw new Error(`Payload name "${folder}" is reserved.`);
    add(folder, path.join(root, source));
  }
  const icon = path.join(root, config.icon || "installer/icon.ico");
  if (existsSync(icon)) add("installer-assets", icon);
  else console.warn("No icon found (installer/icon.ico); shortcuts will use a generic icon.");
  const header = Buffer.from(JSON.stringify(entries));
  const length = Buffer.alloc(4); length.writeUInt32LE(header.length);
  writeFileSync(path.join(here, ".payload.bin"), gzipSync(Buffer.concat([length, header, ...chunks]), { level: 9 }));
  console.log(`Packed ${entries.length} files.`);

  // 5. Entry shim: the app's start()
  const entry = path.relative(here, path.join(root, config.entry)).split(path.sep).join("/").replace(/\.(ts|js|mjs)$/, "");
  writeFileSync(path.join(here, ".entry.ts"), `export { start } from "${entry.startsWith(".") ? entry : "./" + entry}";\n`);

  // 6. Compile with Bun (Windows exe is cross-compiled; works from Linux CI)
  const releaseDir = path.join(root, "release");
  mkdirSync(releaseDir, { recursive: true });
  const localBun = path.join(root, "node_modules", ".bin", process.platform === "win32" ? "bun.exe" : "bun");
  const bun = existsSync(localBun) ? localBun : "bun";
  const define = { __APP_ID__: config.id, __APP_NAME__: config.name, __PORT__: Number(config.port), __VERSION__: config.version,
    __BUILD__: String(build), __REPO__: repo, __FIREWALL__: config.firewall !== false, __LEGACY_DIRS__: config.legacyDataDirs ?? [] };
  const common = ["build", "--compile", "--minify", ...(config.conditions ?? []).flatMap(c => ["--conditions", c]),
    ...Object.entries(define).flatMap(([k, v]) => ["--define", `${k}=${JSON.stringify(v)}`]), path.join(here, "main.ts")];
  // Icon and file details can only be written when compiling on Windows.
  const details = process.platform === "win32" && existsSync(icon) ? ["--windows-icon", icon, "--windows-title", config.name,
    "--windows-publisher", config.name, "--windows-version", full, "--windows-description", config.description || config.name] : [];
  run(bun, [...common, "--target", "bun-windows-x64-baseline", "--windows-hide-console", ...details, "--outfile", path.join(releaseDir, setupName)]);
  if (args.has("--linux")) run(bun, [...common, "--target", "bun-linux-x64", "--outfile", path.join(releaseDir, `${config.id}-linux`)]);
  writeFileSync(path.join(releaseDir, "version.txt"), full);
  writeFileSync(path.join(releaseDir, "setup-name.txt"), setupName);
  console.log(`\nDone: release/${setupName} (${full})\n`);
} finally {
  for (const [file, original] of stamped) writeFileSync(file, original);
}
