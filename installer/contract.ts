import type { IncomingMessage, ServerResponse } from "node:http";
import type { Logger } from "./log";

/**
 * What the app provides. The installer's entry (installer.config.json "entry") must export:
 *
 *   export async function start(ctx: AppContext): Promise<AppInstance>
 */
export type AppContext = {
  /** Port the host listens on. The app must NOT listen itself; return `handler` instead. */
  port: number;
  /** C:\<App>\data - settings, tokens, anything the app saves. Survives updates. */
  dataDir: string;
  /** C:\<App> */
  installDir: string;
  /** Folder of an unpacked payload entry, e.g. payloadDir("public") -> C:\<App>\public */
  payloadDir: (name: string) => string;
  log: Logger;
  version: string;
  build: string;
};

export type Check = {
  id: string;
  title: string;
  state: "ok" | "warn" | "bad" | "info";
  /** One line shown under the title. */
  detail: string;
  /** Shown when state is warn/bad: numbered steps to fix it. Plain text; `code` in backticks. */
  help?: string[];
};

export type AppInstance = {
  /** Handles every request the host doesn't (an Express app works as-is). Omit for no web UI. */
  handler?: (req: IncomingMessage, res: ServerResponse) => void;
  /** Setup checklist rows for the status page, after the host's own rows. Called every 2 s. */
  checks?: () => Promise<Check[]> | Check[];
  /** Addresses to show big on the status page (e.g. "Open on the tablet"). */
  links?: () => { label: string; url: string }[];
  /** Auto-updates install only when this returns true. Default: always idle. */
  isIdle?: () => boolean;
  /** Clean shutdown before an update replaces the files. */
  stop?: () => Promise<void> | void;
};
