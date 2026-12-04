import { appendFileSync, mkdirSync, renameSync, statSync } from "node:fs";
import path from "node:path";

/** A small activity log: app.log in the data folder (rotated at 1 MB) plus the last 200 lines in memory. */
export type Logger = ReturnType<typeof createLogger>;
export function createLogger(dataDir: string) {
  const file = path.join(dataDir, "app.log");
  const recent: string[] = [];
  try { mkdirSync(dataDir, { recursive: true }); } catch { /* logging is best-effort */ }
  function write(level: "info" | "warn" | "error", message: string) {
    const stamp = new Date();
    const line = `${stamp.toISOString()} ${level.padEnd(5)} ${message}`;
    recent.push(line);
    if (recent.length > 200) recent.shift();
    if (level === "error") console.error(line); else console.log(line);
    try {
      if ((statSync(file, { throwIfNoEntry: false })?.size ?? 0) > 1_000_000) renameSync(file, file + ".1");
      appendFileSync(file, line + "\n");
    } catch { /* never let logging break the server */ }
  }
  return {
    file,
    info: (message: string) => write("info", message),
    warn: (message: string) => write("warn", message),
    error: (message: string) => write("error", message),
    recent: (count = 80) => recent.slice(-count),
  };
}
