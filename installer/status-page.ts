/** Status page at http://127.0.0.1:<port>/pc - setup checklist, links, updates, activity log. Restyle freely. */
export function statusPage(appName: string) {
  const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(appName)}</title>
<style>
  :root { color-scheme: dark; --bg:#0d0d0f; --panel:#17171b; --line:#2a2a30; --text:#ececf1; --dim:#8d8d99; --accent:#ff7a1a; --ok:#3ecf8e; --warn:#f5b942; --bad:#ff5a5f; }
  * { box-sizing: border-box; } [hidden] { display:none !important; }
  body { margin:0; background:var(--bg); color:var(--text); font:15px/1.5 "Segoe UI", system-ui, sans-serif; }
  main { max-width:880px; margin:0 auto; padding:40px 24px 64px; }
  h1 { font-weight:300; font-size:40px; margin:0; } .sub { color:var(--dim); margin:4px 0 24px; }
  h2 { font-weight:300; font-size:22px; margin:32px 0 12px; color:var(--dim); }
  .banner { background:#22170d; border:1px solid #5a3510; border-radius:10px; padding:14px 16px; margin-bottom:16px; }
  .steps { display:grid; gap:10px; }
  .step { display:grid; grid-template-columns:28px 1fr; gap:12px; background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:14px 16px; }
  .dot { width:14px; height:14px; border-radius:50%; margin-top:5px; background:var(--dim); }
  .ok .dot { background:var(--ok); } .warn .dot { background:var(--warn); } .bad .dot { background:var(--bad); }
  .step strong { display:block; font-weight:600; } .detail { color:var(--dim); font-size:14px; }
  ol { margin:8px 0 0; padding-left:20px; } li { margin:4px 0; }
  code { font-family:Consolas, ui-monospace, monospace; font-size:13px; background:#0b0b0d; border:1px solid var(--line); border-radius:6px; padding:1px 6px; word-break:break-all; }
  button { font:inherit; font-size:13px; color:var(--text); background:#24242b; border:1px solid #3a3a44; border-radius:8px; padding:5px 11px; cursor:pointer; }
  button:hover { border-color:var(--accent); }
  .link { background:var(--panel); border:1px solid var(--line); border-radius:12px; padding:14px 16px; margin-bottom:10px; }
  .link .url { font-size:24px; font-weight:300; word-break:break-all; }
  input { font:inherit; font-size:13px; background:#0b0b0d; color:var(--text); border:1px solid var(--line); border-radius:8px; padding:5px 8px; flex:1; min-width:240px; }
  pre { background:#0b0b0d; border:1px solid var(--line); border-radius:12px; padding:12px; font:12px/1.5 Consolas, ui-monospace, monospace; color:#c9c9d3; max-height:300px; overflow:auto; white-space:pre-wrap; }
  .row { display:flex; gap:8px; flex-wrap:wrap; align-items:center; margin-top:10px; } .muted { color:var(--dim); font-size:13px; }
</style></head>
<body><main>
  <h1>${esc(appName)}</h1><div class="sub" id="sub">…</div>
  <div class="banner" id="banner" hidden></div>
  <h2>setup</h2><div class="steps" id="checks"></div>
  <div id="links-wrap" hidden><h2>open on another device</h2><div id="links"></div></div>
  <h2>updates</h2>
  <div class="step" id="s-update"><span class="dot"></span><div><strong>Automatic updates</strong><span class="detail" id="d-update">…</span>
    <div class="muted" id="update-access"></div>
    <div class="row" id="update-actions"><button id="check">check now</button><button id="install" hidden>install now</button>
      <label class="muted"><input type="checkbox" id="auto" style="flex:none;min-width:0"> install by itself when idle</label></div>
    <div id="token-box" hidden><div class="muted" style="margin-top:10px">The GitHub repo is private. Create a fine-grained token: github.com → Settings → Developer settings → Fine-grained tokens → Only select repositories (this app's repo) → Add permissions → Contents → Read-only. Paste it here.</div>
      <div class="row"><input id="token" type="password" placeholder="github_pat_…"><button id="save-token">save</button></div></div>
  </div></div>
  <h2>activity</h2><pre id="log">…</pre>
  <div class="row"><button data-open="data">open log folder</button><button data-open="install">open install folder</button><button id="restart">restart</button><button id="fw" hidden>allow through firewall</button><span class="muted" id="paths"></span></div>
</main>
<script>
(() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const fmt = s => esc(s).replace(/\`([^\`]+)\`/g, "<code>$1</code>");
  const control = (p, body) => fetch("/api/_host/" + p, { method: "POST", headers: { "Content-Type": "application/json", "X-Installer": "control" }, body: JSON.stringify(body || {}) });
  const copy = (text, b) => navigator.clipboard.writeText(text).then(() => { const t = b.textContent; b.textContent = "copied"; setTimeout(() => b.textContent = t, 1200); });
  const q = new URLSearchParams(location.search);
  if (q.get("installed") || q.get("updated")) { $("banner").hidden = false; $("banner").textContent = q.get("installed") ? "Installed " + q.get("installed") + ". Anything not green below needs a one-time step." : "Updated to " + q.get("updated") + "."; }
  document.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (b.dataset.open) control("open-folder", { which: b.dataset.open }); if (b.dataset.copy) copy(b.dataset.copy, b); });
  $("restart").onclick = () => { control("restart"); $("banner").hidden = false; $("banner").textContent = "Restarting…"; };
  $("fw").onclick = () => control("fix-firewall");
  $("check").onclick = async e => { e.target.textContent = "checking…"; await control("update/check"); e.target.textContent = "check now"; refresh(); };
  $("install").onclick = () => control("update/install");
  $("auto").onchange = e => control("update/auto", { auto: e.target.checked });
  $("save-token").onclick = async e => { e.target.textContent = "checking with GitHub…"; await control("update/token", { token: $("token").value }); e.target.textContent = "save"; $("token").value = ""; refresh(); };
  let down = 0;
  async function refresh() {
    let s; try { s = await (await fetch("/api/_host/status", { cache: "no-store" })).json(); down = 0; } catch { if (++down > 1) $("sub").textContent = "Not responding. Start it from the Start menu."; return; }
    $("sub").textContent = "version " + s.version + " · running since " + new Date(s.startedAt).toLocaleTimeString();
    $("paths").textContent = s.logFile;
    $("checks").innerHTML = s.checks.map(c => '<div class="step ' + c.state + '"><span class="dot"></span><div><strong>' + esc(c.title) + '</strong><span class="detail">' + fmt(c.detail) + '</span>' +
      (c.help && c.state !== "ok" ? "<ol>" + c.help.map(h => "<li>" + fmt(h) + "</li>").join("") + "</ol>" : "") + "</div></div>").join("");
    $("links-wrap").hidden = !s.links.length;
    $("links").innerHTML = s.links.map(l => '<div class="link"><div class="muted">' + esc(l.label) + '</div><div class="url">' + esc(l.url) + '</div><div class="row"><button data-copy="' + esc(l.url) + '">copy</button></div></div>').join("");
    $("fw").hidden = s.firewall !== false;
    const u = s.update, step = $("s-update");
    $("auto").checked = u.auto; $("install").hidden = !u.available || u.installing;
    $("update-actions").hidden = !u.enabled;
    $("token-box").hidden = !u.enabled || u.access === "ok" || u.access === "public";
    const access = { ok: "✓ Access token accepted by GitHub.", public: "✓ Public repo, no token needed.", rejected: "✗ GitHub rejected the saved token.", "no-access": "✗ The token works but can't see " + u.repo + ".", "needs-token": "Private repo: an access token is needed." }[u.access] || "";
    $("update-access").textContent = u.enabled ? access + "  ·  Latest " + (u.latest || "?") + "  ·  Running " + u.current : "";
    const set = (state, text) => { step.className = "step " + state; $("d-update").textContent = text; };
    const checked = u.lastCheck ? " Checked " + new Date(u.lastCheck).toLocaleTimeString() + "." : "";
    if (!u.enabled) set("", "Not set up in this build.");
    else if (u.installing) set("warn", "Installing " + u.available.version + "… restarts in a moment.");
    else if (u.available) set("warn", u.summary + (u.auto ? " Installs by itself when idle." : ""));
    else if (u.error) set("bad", u.error + checked);
    else set(u.summary ? "ok" : "", (u.summary || "Not checked yet.") + checked);
    const log = $("log"), atBottom = log.scrollTop + log.clientHeight >= log.scrollHeight - 8;
    log.textContent = s.log.map(l => l.replace(/^\\S+Z/, iso => new Date(iso).toLocaleString())).join("\\n") || "Nothing yet.";
    if (atBottom) log.scrollTop = log.scrollHeight;
  }
  refresh(); setInterval(refresh, 2000);
})();
</script></body></html>`;
}
