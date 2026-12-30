// OP Debloater WebUI — by Ox1d3x3
// Works in KernelSU / SukiSU Ultra / KSU Next / APatch WebUI, and WebUI X / KsuWebUI on Magisk.

const VERSION = "2.2.0";
const MODID = "debloater_systemless_x1";
const ENGINE = `/data/adb/modules/${MODID}/bin/debloater`;
const PKG_RE = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)+$/;
const PAGE = 80;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RISK_ORDER = { expert: 0, caution: 1, safe: 2 };
const STATUS_TEXT = { active: "active", frozen: "frozen", disabled: "disabled", suspended: "paused", removed: "uninstalled", gone: "deleted · backup" };
const METHOD_TEXT = { uninstalled: "uninstalled", disabled: "disabled", suspended: "paused" };

// ------------------------------------------------------------------ bridge
function bridge() {
  return globalThis.ksu || globalThis.kernelsu || null;
}

let cbSeq = 0;
function exec(cmd, timeoutMs = 180000) {
  return new Promise((resolve) => {
    const b = bridge();
    if (!b || typeof b.exec !== "function") return resolve({ code: 127, stdout: "", stderr: "WebUI bridge not available" });
    const name = `__opd_cb_${Date.now()}_${cbSeq++}`;
    let done = false;
    const finish = (r) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      try { delete window[name]; } catch { window[name] = undefined; }
      resolve(r);
    };
    const timer = setTimeout(() => finish({ code: 124, stdout: "", stderr: "Timed out" }), timeoutMs);
    window[name] = (code, stdout, stderr) =>
      finish({ code: Number(code) || 0, stdout: String(stdout ?? ""), stderr: String(stderr ?? "") });
    try {
      // async (callback) form — never the blocking single-argument form
      b.exec(cmd, "{}", name);
    } catch (e) {
      finish({ code: 1, stdout: "", stderr: String(e?.message ?? e) });
    }
  });
}

const q = (s) => `'${String(s).replace(/'/g, `'\\''`)}'`;
const eng = (args) => exec(`sh ${ENGINE} ${args.map(q).join(" ")}`);

function toast(msg, ms = 2200) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.hidden = true), ms);
}

// ------------------------------------------------------------------ state
const S = {
  info: {},
  catalog: new Map(),
  profiles: [],     // {id,name,desc,pkgs:Set,kind}
  protect: { exact: new Set(), prefix: [] },
  ops: [],
  apps: new Map(),
  selected: new Set(),
  labels: {},
  iconOK: false,
  view: "home",
  f: { type: "all", state: "any", known: false, sort: "name", q: "", profile: null },
  ns: { st: {}, apps: [], sleep: [], set: new Set() },
  rendered: 0,
  list: [],
};

try { S.labels = JSON.parse(localStorage.getItem("opd.labels") || "{}") || {}; } catch { S.labels = {}; }
function saveLabels() { try { localStorage.setItem("opd.labels", JSON.stringify(S.labels)); } catch {} }

function sections(text) {
  const out = {};
  let cur = null;
  for (const raw of text.split("\n")) {
    const l = raw.replace(/\r$/, "");
    if (l.startsWith("@")) { cur = l.slice(1).trim(); out[cur] = []; continue; }
    if (cur && l !== "") out[cur].push(l);
  }
  return out;
}

function isProtected(p) {
  if (S.protect.exact.has(p)) return true;
  return S.protect.globs.some((re) => re.test(p));
}

function applyInit(sec) {
  S.info = {};
  for (const l of sec.INFO || []) {
    const i = l.indexOf("=");
    if (i > 0) S.info[l.slice(0, i)] = l.slice(i + 1);
  }
  S.trials = (sec.TRIALS || []).filter((l) => l.startsWith("T|")).map((l) => {
    const [, pkg, end, start, method] = l.split("|");
    return { pkg, end: +end, start: +start, method };
  });
  S.ota = null;
  for (const l of sec.OTA || []) {
    const [k, a, b, t] = l.split("|");
    if (k === "V") S.ota = { from: a, to: b, t: Number(t) || 0, added: [], gone: [] };
    else if (S.ota && k === "N") S.ota.added.push(a);
    else if (S.ota && k === "G") S.ota.gone.push(a);
  }
  S.protect = { exact: new Set(), globs: [] };
  for (const l of sec.PROTECT || []) {
    if (l.includes("*")) S.protect.globs.push(new RegExp("^" + l.split("*").map((x) => x.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join(".*") + "$"));
    else S.protect.exact.add(l);
  }
  S.catalog = new Map();
  for (const l of sec.CATALOG || []) {
    const [pkg, risk, cat, profs, name, desc] = l.split("|");
    if (!pkg) continue;
    S.catalog.set(pkg, { pkg, risk: risk || "caution", cat: cat || "", profs: (profs || "").split(",").filter((x) => x && x !== "-"), name: name || pkg, desc: desc || "" });
  }
  S.profiles = [];
  for (const l of sec.PROFILES || []) {
    const [id, name, desc] = l.split("|");
    const pkgs = new Set([...S.catalog.values()].filter((c) => c.profs.includes(id)).map((c) => c.pkg));
    if (!pkgs.size) continue;   // e.g. no confirmed apps for this brand yet
    S.profiles.push({ id, name, desc, pkgs, kind: "builtin" });
  }
  for (const l of sec.CUSTOM || []) {
    const [, id, name, list] = l.split("|");
    S.profiles.push({ id, name, desc: "Custom profile", pkgs: new Set((list || "").split(",").filter(Boolean)), kind: "custom" });
  }
  S.ops = (sec.OPS || []).map((l) => { const [op, action, ok, label] = l.split("\t"); return { op, action, ok: Number(ok) || 0, label }; });
  applyNs(sec.NOSLEEP || []);
  applyApps(sec);
}

function applyApps(sec) {
  const all = new Set(sec.ALL || []);
  const sys = new Set(sec.SYS || []);
  const dis = new Set(sec.DIS || []);
  const inst = new Set(sec.INST || []);
  const state = new Map();
  for (const l of sec.STATE || []) {
    const [pkg, method, op, ts] = l.split("\t");
    if (pkg) state.set(pkg, { method, op, ts: Number(ts) || 0 });
  }
  const apk = new Set(sec.APK || []);
  const frz = new Set(sec.FROZEN || []);
  const apps = new Map();
  const add = (p, status) => {
    const st = state.get(p);
    apps.set(p, {
      pkg: p, sys: sys.has(p), status, mine: !!st, method: st?.method || "",
      cat: S.catalog.get(p) || null, prot: isProtected(p), backup: apk.has(p),
    });
  };
  for (const p of all) {
    let status = "active";
    if (!inst.has(p)) status = "removed";
    else if (dis.has(p)) status = frz.has(p) ? "frozen" : "disabled";
    else if (state.get(p)?.method === "suspended") status = "suspended";
    add(p, status);
  }
  for (const p of state.keys()) if (!all.has(p)) add(p, "gone");
  S.apps = apps;
  for (const p of [...S.selected]) if (!apps.has(p)) S.selected.delete(p);
}

const label = (a) => S.labels[a.pkg] || a.cat?.name || KNOWN_NAMES[a.pkg] || a.pkg.split(".").pop();
const isBloat = (a) => !!a.cat && a.status === "active" && !a.prot;
const isOff = (a) => a.status !== "active";

// ------------------------------------------------------------------ load
async function boot() {
  const bootEl = $("#boot");
  if (!bridge()) {
    bootEl.classList.add("err");
    bootEl.innerHTML = `<div style="font-size:40px">🔌</div><b>No root WebUI bridge</b>
      <div class="muted">Open OP Debloater from KernelSU, SukiSU Ultra, KSU Next or APatch.<br/>On Magisk use the WebUI X or KsuWebUI app,<br/>or run <code>su -c debloater</code> in Termux.</div>`;
    return;
  }
  // Fast start: draw the last known state immediately, then refresh in the background.
  const cached = readInitCache();
  if (cached) {
    try {
      applyInit(sections(cached));
      renderAll();
      bootEl.hidden = true;
      wire();
      go(startView());
      loadLabels();
      reload(false);   // fresh data replaces the cached view in a moment
      autoCheckCatalog();
      return;
    } catch { /* cache unusable: fall through to a normal start */ }
  }
  $("#bootMsg").textContent = "Reading packages…";
  const ok = await reload(true);
  if (!ok) return;
  bootEl.hidden = true;
  wire();
  go(startView());
  loadLabels();
  autoCheckCatalog();
}

// Changing the display size makes the manager reopen this page: come back to the same tab.
function startView() {
  try {
    const r = JSON.parse(localStorage.getItem("opd.return") || "null");
    localStorage.removeItem("opd.return");
    if (r && Date.now() - r.t < 30000) return r.v;
  } catch {}
  return location.hash.slice(1) || "home";
}
function rememberView() { try { localStorage.setItem("opd.return", JSON.stringify({ v: S.view, t: Date.now() })); } catch {} }

const INIT_KEY = "opd.init";
function readInitCache() {
  try {
    const c = JSON.parse(localStorage.getItem(INIT_KEY) || "null");
    // same version and less than a week old
    if (c && c.v === VERSION && Date.now() - c.t < 7 * 864e5 && String(c.out).includes("@INFO")) return c.out;
  } catch {}
  return null;
}
function writeInitCache(out) {
  try { localStorage.setItem(INIT_KEY, JSON.stringify({ v: VERSION, t: Date.now(), out })); } catch {}
}

async function reload(first = false) {
  const btn = $("#btnRefresh");
  btn.classList.add("spin");
  const r = await eng(["webinit"]);
  btn.classList.remove("spin");
  if (!r.stdout.includes("@INFO")) {
    const msg = (r.stderr || r.stdout || "No output").trim().slice(0, 400);
    if (first) {
      const b = $("#boot");
      b.classList.add("err");
      b.innerHTML = `<div style="font-size:40px">⚠️</div><b>Engine did not respond</b>
        <div class="muted">${esc(msg)}</div>
        <div class="muted">If you just installed or updated, reboot first.<br/>Engine: <code>${esc(ENGINE)}</code></div>
        <button class="btn primary" onclick="location.reload()">Retry</button>`;
    } else toast("Refresh failed: " + msg.slice(0, 80));
    return false;
  }
  applyInit(sections(r.stdout));
  renderAll();
  writeInitCache(r.stdout);
  return true;
}

async function reloadApps() {
  const r = await eng(["apps"]);
  if (r.stdout.includes("@ALL")) {
    applyApps(sections(r.stdout));
    renderAll();
  }
}

async function loadLabels() {
  const b = bridge();
  if (typeof b?.getPackagesInfo !== "function") return;
  S.iconOK = true;
  const need = [...S.apps.values()].filter((a) => a.status !== "gone" && !S.labels[a.pkg]).map((a) => a.pkg);
  const take = (json) => {
    let arr = JSON.parse(json);
    if (!Array.isArray(arr)) arr = Object.values(arr || {});
    for (const i of arr) if (i?.packageName && i.appLabel) S.labels[i.packageName] = String(i.appLabel);
  };
  for (let i = 0; i < need.length; i += 60) {
    const chunk = need.slice(i, i + 60);
    try { take(b.getPackagesInfo(JSON.stringify(chunk))); }
    catch {
      for (const p of chunk) { try { take(b.getPackagesInfo(JSON.stringify([p]))); } catch {} }
    }
    await sleep(0);
  }
  saveLabels();
  if (S.view === "apps") renderList(true);
}

// ------------------------------------------------------------------ navigation
function go(view) {
  if (!["home", "apps", "profiles", "nosleep", "battery", "backup", "tools"].includes(view)) view = "home";
  S.view = view;
  for (const v of $$(".view")) v.hidden = v.dataset.view !== view;
  for (const b of $$(".tabbar button")) b.classList.toggle("on", b.dataset.tab === view);
  history.replaceState(null, "", "#" + view);
  if (view === "apps") renderList(true);
  if (view === "nosleep") a11yRefresh();
  if (view === "profiles") renderProfiles();
  if (view === "nosleep") { renderNoSleep(); nsRefresh(); }
  nsPoll(view === "nosleep");
  if (view === "battery") batLoad();
  batPoll(view === "battery");
  updateSelBar();
  window.scrollTo({ top: 0 });
}

const isOplus = () => S.info.family !== "other" && (!S.info.family || S.info.family === "oplus");
// options that only apply at boot: the engine compares the config with what this boot applied
const PENDING_NAMES = { gms_unlock: "Remove CN GMS restrictions", ai_power: "Hold power for Gemini" };
function pendingList() { return (S.info.reboot_pending || "").split(",").filter(Boolean); }
function isPending(k) { return pendingList().includes(k); }
function renderRebootBar() {
  const p = pendingList();
  $("#rebootBar").hidden = !p.length;
  $("#rebootWhat").textContent = p.map((k) => PENDING_NAMES[k] || k).join(", ");
}
async function refreshPending() {
  const r = await eng(["pending"]);
  const m = /reboot_pending=(.*)/.exec(r.stdout || "");
  S.info.reboot_pending = m ? m[1].trim() : "";
  renderRebootBar();
}

function askReboot(title, text) {
  modal({
    title,
    body: `<p>${text} Reboot now?</p>`,
    buttons: [{ label: "Later" }, { label: "Reboot now", cls: "primary", onClick: () => eng(["reboot"]) }],
  });
}

function renderAll() {
  renderHeader();
  renderRebootBar();
  renderHome();
  renderTools();
  if (S.view === "apps") renderList(true);
  if (S.view === "profiles") renderProfiles();
  if (S.view === "nosleep") renderNoSleep();
  updateSelBar();
}

// ------------------------------------------------------------------ header / home
function renderHeader() {
  const i = S.info;
  $("#subline").textContent = `v${VERSION} · ${i.rom || "Android"} · Android ${i.android || "?"}`;
  const chip = (k, v) => (v ? `<span class="chip"><b>${esc(k)}</b>${esc(v)}</span>` : "");
  $("#devChips").innerHTML =
    chip("Device", i.model) + chip("ROM", i.rom) + chip("Region", i.region !== "?" ? i.region : "") +
    chip("Android", i.android) + (i.converted === "1" ? chip("Hardware", i.hw_variant === "cn" ? "China model" : "Global model") : "") + chip("App list", i.catalog_name) + chip("Root", i.root) + chip("Mode", i.mode === "disable" ? "disable" : "uninstall → disable");
  $("#aboutVer").textContent = "v" + VERSION;
  $("#expDir").textContent = (i.userdir || "/sdcard/debloater") + "/exports";
  $("#impDir").textContent = (i.userdir || "/sdcard/debloater") + "/import";
  $("#aboutPaths").innerHTML = `Lists: <code>${esc(i.userdir || "")}</code>`;
}

function fmtWhen(op) {
  const t = Number(op) * 1000;
  if (!t) return "";
  const d = (Date.now() - t) / 1000;
  if (d < 60) return "just now";
  if (d < 3600) return Math.floor(d / 60) + " min ago";
  if (d < 86400) return Math.floor(d / 3600) + " h ago";
  return new Date(t).toLocaleDateString();
}

function renderStatus() {
  const i = S.info, st = S.ns.st || {}, n = S.ns.apps.length;
  const put = (id, cls, txt) => { const el = $(id); el.className = cls; el.textContent = txt; };
  if (!n && st.daemon === "1") put("#stWatch", "ok", "✅ Running");
  else if (!n) put("#stWatch", "idle", "⛔ No apps added");
  else if (st.on === "0") put("#stWatch", "idle", "⛔ Turned off");
  else if (st.daemon !== "1") put("#stWatch", "bad", "⛔ Not running");
  else {
    const run = S.ns.apps.filter((a) => a.running).length;
    const night = st.phase === "bedtime" || st.phase === "lowbat";
    if (night) put("#stWatch", "ok", `✅ ${run}/${n} running · ${st.phase === "lowbat" ? "low battery" : "bedtime"}`);
    else put("#stWatch", run >= n ? "ok" : "bad", `${run >= n ? "✅" : "⛔"} ${run}/${n} apps running`);
  }
  if (i.optimised === "1") put("#stOpt", "ok", "✅ This build");
  else put("#stOpt", "bad", "⛔ Run Optimise apps");
  $("#rowGms").hidden = !isOplus();
  const gR = i.gms_restricted, gOn = i.gms_unlock === "1";
  if (gR === "0") put("#stGms", "ok", gOn ? "✅ Removed" : "✅ None");
  else if (gR === "1") put("#stGms", "bad", gOn ? "⛔ Reboot to remove" : "⛔ Active");
  else put("#stGms", "idle", "Unknown");
}

function renderFrozen() {
  const f = [...S.apps.values()].filter((a) => a.status === "frozen").sort((a, b) => label(a).localeCompare(label(b)));
  $("#frzCard").hidden = !f.length;
  $("#btnUnfreezeAll").hidden = f.length < 2;
  $("#frzList").innerHTML = f.map((a) => `<div class="reqrow"><span><b>${esc(label(a))}</b><small>${esc(a.pkg)}</small></span>
    <button class="btn sm" data-unfreeze="${esc(a.pkg)}">Unfreeze</button></div>`).join("");
}

function renderTrials() {
  const t = S.trials || [];
  $("#trialCard").hidden = !t.length;
  if (!t.length) return;
  const now = Date.now() / 1000;
  $("#trialList").innerHTML = t.map((x, i) => {
    const left = Math.max(0, x.end - now);
    const when = left < 3600 ? "ends within the hour" : left < 86400 ? `ends in ${Math.round(left / 3600)} h` : `ends in ${Math.round(left / 86400)} day${Math.round(left / 86400) === 1 ? "" : "s"}`;
    const a = S.apps.get(x.pkg);
    return `<div class="reqrow"><span><b>${esc(a ? label(a) : x.pkg)}</b><small>${when} · ${x.method === "suspended" ? "paused" : "disabled"}</small></span>
      <span class="btnrow"><button class="btn sm" data-trial-restore="${i}">Restore</button><button class="btn sm danger" data-trial-end="${i}">Remove now</button></span></div>`;
  }).join("");
}

// What the last system update changed. "Came back" is live: it shrinks as apps are removed again.
function otaLists() {
  const known = S.ota.added.map((p) => S.apps.get(p)).filter(Boolean);
  return { known, bloat: known.filter(isBloat), back: [...S.apps.values()].filter((a) => a.mine && a.status === "active") };
}
function renderOta() {
  $("#otaCard").hidden = !S.ota;
  if (!S.ota) return;
  const { bloat, back } = otaLists(), o = S.ota;
  $("#otaSub").textContent = o.from && o.from !== o.to ? `${o.from} to ${o.to}` : o.to;
  const row = (title, sub, act, btn, cls = "") => `<div class="reqrow"><span><b>${title}</b><small>${sub}</small></span>${act ? `<button class="btn sm ${cls}" data-ota="${act}">${btn}</button>` : ""}</div>`;
  const cnt = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  $("#otaRows").innerHTML =
    row(cnt(back.length, "removed app came back", "removed apps came back"), back.length ? esc(back.slice(0, 3).map(label).join(", ")) + (back.length > 3 ? "…" : "") : "Nothing to do", back.length ? "again" : "", "Remove again", "primary") +
    row(cnt(o.added.length, "new system app", "new system apps"), bloat.length ? `${bloat.length} in the bloat list` : "None in the bloat list", o.added.length ? "new" : "", "View") +
    row(cnt(o.gone.length, "system app gone", "system apps gone"), "Taken out by the update", o.gone.length ? "gone" : "", "View");
}
function otaAction(act) {
  if (act === "again") return runJob("Re-apply after OTA", ["reapply"]);
  const { bloat } = otaLists();
  const pkgs = act === "new" ? S.ota.added : S.ota.gone;
  const name = (p) => { const a = S.apps.get(p); return a ? label(a) : S.catalog.get(p)?.name || KNOWN_NAMES[p] || p.split(".").pop(); };
  modal({
    title: act === "new" ? "New system apps" : "System apps gone",
    body: `<div class="reqlist">${pkgs.map((p) => `<div class="reqrow"><span><b>${esc(name(p))}</b><small>${esc(p)}</small></span>${act === "new" && bloat.some((a) => a.pkg === p) ? `<span class="st bad">bloat</span>` : ""}</div>`).join("")}</div>`,
    buttons: act === "new" && bloat.length
      ? [{ label: "Close" }, { label: `Remove ${bloat.length} bloat app${bloat.length === 1 ? "" : "s"}`, cls: "danger", onClick: () => confirmRemove(bloat.map((a) => a.pkg)) }]
      : [{ label: "Close" }],
  });
}

// ------------------------------------------------------------------ share this phone's apps
const REPO = "https://github.com/ox1d3x3/op-debloat";
async function makeShare() {
  const i = S.info, b = $("#btnShareMake"), box = $("#shareResult");
  b.disabled = true;
  const clean = (s) => String(s || "").replace(/[|\r\n\t]+/g, " ").trim().slice(0, 60);
  const sys = [...S.apps.values()].filter((a) => a.sys && !a.prot && !a.cat && !/overlay|[._]rro([._]|$)/i.test(a.pkg)).sort((x, y) => x.pkg.localeCompare(y.pkg));
  const done = sys.filter((a) => a.mine && isOff(a)), rest = sys.filter((a) => !done.includes(a));
  const known = [...S.apps.values()].filter((a) => a.sys && a.cat && a.mine && isOff(a)).map((a) => a.pkg).sort();
  const phone = clean(`${i.brand} ${i.model}`), rom = clean(`${i.rom}, Android ${i.android}`);
  const text = [
    `# OP Debloater phone report`, `# Phone : ${phone}`, `# System: ${rom}`, `# Build : ${clean(i.build)}`, `# List  : ${i.catalog_files}`, "",
    `# --- 1. Removed on this phone and not in the list yet (${done.length})`,
    `# Please replace "What it does" before you submit. Move the risk to safe only after a few days without problems.`,
    ...done.map((a) => `${a.pkg}|caution|Unsorted|max|${clean(label(a))}|What it does`), "",
    `# --- 2. In the list already and removed on this phone (${known.length}): confirms that they can go`,
    ...known.map((p) => `# ok ${p}`), "",
    `# --- 3. Other system apps on this phone (${rest.length})`,
    ...rest.map((a) => `# ${a.pkg}  ${clean(label(a))}`), "",
  ].join("\n");
  const f = `op-debloat-apps_${String(i.model || "phone").replace(/[^A-Za-z0-9_-]+/g, "_")}.txt`;
  const dir = (i.userdir || "/sdcard/debloater") + "/exports";
  const ok = await putFile(`${dir}/${f}`, text);
  if (ok) await exec(`cp -f ${q(dir + "/" + f)} /sdcard/Download/ 2>/dev/null; true`);
  b.disabled = false;
  box.hidden = false;
  box.innerHTML = ok
    ? `Saved to <code>${esc(dir + "/" + f)}</code> and Download: ${done.length} new tested app${done.length === 1 ? "" : "s"}, ${known.length} confirmed, ${rest.length} other system apps. Open it once to check it, then attach it on GitHub.`
    : "Could not save the file.";
  $("#btnShareOpen").hidden = !ok;
  S.shareUrl = `${REPO}/issues/new?template=phone-apps.yml&title=${encodeURIComponent("[Phone] " + phone)}&phone=${encodeURIComponent(phone)}&system=${encodeURIComponent(rom)}`;
}
function wireShare() {
  $("#btnShareMake").onclick = makeShare;
  $("#btnShareOpen").onclick = async () => {
    const r = await eng(["open-repo", S.shareUrl]);
    if (!r.stdout.includes("OK")) toast("No browser found. Open github.com/ox1d3x3/op-debloat/issues");
  };
}

// ------------------------------------------------------------------ health check
const HC_MARK = { ok: "✅", info: "ℹ️", warn: "⚠️", bad: "⛔" };
async function runCheck() {
  const b = $("#btnCheck");
  b.disabled = true; b.textContent = "Checking…";
  const r = await eng(["check"]);
  b.disabled = false; b.textContent = "Run again";
  const order = { bad: 0, warn: 1, info: 2, ok: 3 };
  const rows = r.stdout.split("\n").filter((l) => l.startsWith("H|")).map((l) => { const [, st, title, text, fix] = l.trim().split("|"); return { st, title, text, fix }; })
    .sort((x, y) => order[x.st] - order[y.st]);
  if (!rows.length) return toast("The check did not finish. Try again.");
  const n = rows.filter((x) => x.st === "bad" || x.st === "warn").length;
  $("#hcSub").textContent = n ? `${n} thing${n === 1 ? " needs" : "s need"} attention.` : `All ${rows.length} checks look good.`;
  $("#hcList").hidden = false;
  $("#hcList").innerHTML = rows.map((x) => `<div class="reqrow"><span><b>${HC_MARK[x.st] || ""} ${esc(x.title)}</b><small>${esc(x.text)}</small></span>${x.fix ? `<button class="btn sm primary" data-fix="${esc(x.fix)}">${x.fix === "reboot" ? "Reboot" : x.fix === "reapply" ? "Remove again" : "Fix"}</button>` : ""}</div>`).join("");
}
async function hcFix(key, btn) {
  if (key === "reboot") return askReboot("Reboot required", "Your change applies after a reboot.");
  if (key === "reapply") return runJob("Re-apply after OTA", ["reapply"]);
  btn.disabled = true; btn.textContent = "Fixing…";
  if (key === "display") rememberView();
  const r = await eng(["fix", key]);
  if (!r.stdout.includes("OK")) toast((r.stdout + r.stderr).replace(/^E\t|^\[!\]\s*/m, "").trim() || "Could not fix it");
  if (key === "nosleep") await new Promise((z) => setTimeout(z, 4000));   // give the watcher a moment to start the apps
  await reload(false);
  await runCheck();
}
function wireHealth() {
  $("#btnCheck").onclick = runCheck;
  $("#hcList").onclick = (e) => { const b = e.target.closest("[data-fix]"); if (b) hcFix(b.dataset.fix, b); };
  $("#btnReport").onclick = async () => {
    const b = $("#btnReport"); b.disabled = true;
    const r = await eng(["report"]);
    b.disabled = false;
    const f = (/^FILE (.*)$/m.exec(r.stdout) || [])[1], box = $("#reportResult");
    box.hidden = false;
    box.innerHTML = f ? `Saved to <code>${esc(f)}</code> and Download. It holds your phone model, settings, app lists and logs. Your private DNS address is left out.` : "Could not save the report.";
  };
  $("#otaRows").onclick = (e) => { const b = e.target.closest("[data-ota]"); if (b) otaAction(b.dataset.ota); };
  $("#btnOtaDone").onclick = () => { S.ota = null; renderOta(); eng(["ota", "dismiss"]); };
}

function renderHome() {
  renderStatus();
  renderOta();
  renderFrozen();
  renderTrials();
  const apps = [...S.apps.values()];
  $("#stMine").textContent = apps.filter((a) => a.mine).length;
  $("#stBloat").textContent = apps.filter(isBloat).length;
  $("#stDis").textContent = apps.filter((a) => a.status === "disabled" || a.status === "frozen").length;
  $("#stRem").textContent = apps.filter((a) => a.status === "removed").length;
  const ops = [...S.ops].reverse().slice(0, 8);
  $("#opsList").innerHTML = ops.length
    ? ops.map((o) => `<div class="op"><span><span class="kind ${esc(o.action)}">${esc(o.action)}</span>${esc(o.label)} · ${o.ok}</span><span class="when">${esc(fmtWhen(o.op))}</span></div>`).join("")
    : `<div class="muted">No activity yet.</div>`;
  const lastRemove = [...S.ops].reverse().find((o) => o.action === "remove");
  $("#undoHint").textContent = lastRemove ? `Last: ${lastRemove.label} (${lastRemove.ok})` : "Nothing to undo yet";
}

// ------------------------------------------------------------------ apps list
function filtered() {
  const f = S.f;
  const qs = f.q.trim().toLowerCase();
  let arr = [...S.apps.values()];
  if (f.type === "sys") arr = arr.filter((a) => a.sys);
  else if (f.type === "user") arr = arr.filter((a) => !a.sys);
  switch (f.state) {
    case "active": arr = arr.filter((a) => a.status === "active"); break;
    case "bloat": arr = arr.filter(isBloat); break;
    case "frozen": arr = arr.filter((a) => a.status === "frozen"); break;
    case "disabled": arr = arr.filter((a) => a.status === "disabled" || a.status === "frozen" || a.status === "suspended"); break;
    case "removed": arr = arr.filter((a) => a.status === "removed" || a.status === "gone"); break;
    case "mine": arr = arr.filter((a) => a.mine); break;
  }
  if (f.known) arr = arr.filter((a) => a.cat);
  if (f.profile) arr = arr.filter((a) => f.profile.pkgs.has(a.pkg));
  if (qs) arr = arr.filter((a) => a.pkg.toLowerCase().includes(qs) || label(a).toLowerCase().includes(qs) || (a.cat && (a.cat.cat + " " + a.cat.desc).toLowerCase().includes(qs)));
  const byName = (a, b) => label(a).localeCompare(label(b), undefined, { sensitivity: "base" });
  const sorters = {
    name: byName,
    risk: (a, b) => (RISK_ORDER[a.cat?.risk] ?? 3) - (RISK_ORDER[b.cat?.risk] ?? 3) || byName(a, b),
    cat: (a, b) => (a.cat?.cat || "~").localeCompare(b.cat?.cat || "~") || byName(a, b),
    state: (a, b) => a.status.localeCompare(b.status) || byName(a, b),
  };
  arr.sort(sorters[f.sort] || byName);
  return arr;
}

function rowHtml(a) {
  const nm = label(a);
  const letter = esc(nm.charAt(0).toUpperCase());
  const icon = S.iconOK && a.status !== "gone"
    ? `<img loading="lazy" src="ksu://icon/${esc(a.pkg)}" alt="" onerror="this.replaceWith(document.createTextNode('${letter}'))"/>`
    : letter;
  let desc = a.cat?.desc || "";
  if (a.mine) desc = `Removed by OP Debloater (${METHOD_TEXT[a.method] || a.method})` + (a.backup ? " · APK backed up" : "");
  if (a.status === "frozen") desc = "Frozen: can't run until you unfreeze it";
  const statusBadge = a.prot ? `<span class="badge protected">protected</span>` : `<span class="badge ${a.status}">${STATUS_TEXT[a.status]}</span>`;
  const risk = a.cat ? `<span class="risk ${a.cat.risk}">${a.cat.risk}</span>` : !a.sys ? `<span class="risk">user app</span>` : "";
  return `<div class="app-row${S.selected.has(a.pkg) ? " sel" : ""}${isOff(a) ? " dim" : ""}" data-p="${esc(a.pkg)}">
    <div class="cbx"></div><div class="ava">${icon}</div>
    <div class="app-txt"><div class="app-name">${esc(nm)}</div><div class="app-pkg">${esc(a.pkg)}</div>${desc ? `<div class="app-desc">${esc(desc)}</div>` : ""}</div>
    <div class="badges">${statusBadge}${S.ns.set.has(a.pkg) ? `<span class="badge ns">no sleep</span>` : ""}${S.ns.sleep.some((x) => x.pkg === a.pkg) ? `<span class="badge ns">sleep list</span>` : ""}${risk}</div></div>`;
}

function renderList(reset) {
  const box = $("#appList");
  if (reset) {
    S.list = filtered();
    S.rendered = 0;
    box.innerHTML = "";
  }
  const next = S.list.slice(S.rendered, S.rendered + PAGE);
  if (next.length) box.insertAdjacentHTML("beforeend", next.map(rowHtml).join(""));
  S.rendered += next.length;
  if (!S.list.length) box.innerHTML = `<div class="empty">No apps match these filters.</div>`;
  updateCount();
}

function updateCount() {
  const selVis = S.list.filter((a) => S.selected.has(a.pkg)).length;
  $("#countText").textContent = `${S.list.length} apps` + (S.selected.size ? ` · ${S.selected.size} selected${selVis !== S.selected.size ? ` (${selVis} visible)` : ""}` : "");
  const pc = $("#profChip");
  pc.hidden = !S.f.profile;
  if (S.f.profile) $("#profChipText").textContent = S.f.profile.name;
}

function toggleSel(p, row) {
  const a = S.apps.get(p);
  if (!a) return;
  if (a.prot && a.status === "active") { toast("Protected — OP Debloater won't remove this app"); return; }
  if (S.selected.has(p)) S.selected.delete(p); else S.selected.add(p);
  row?.classList.toggle("sel", S.selected.has(p));
  updateSelBar();
  updateCount();
}

function updateSelBar() {
  const n = S.selected.size;
  const bar = $("#selBar");
  bar.hidden = n === 0 || !["apps", "profiles"].includes(S.view);
  $("#selCount").textContent = `${n} selected`;
  const sel = [...S.selected].map((p) => S.apps.get(p)).filter(Boolean);
  $("#btnSelRemove").disabled = !sel.some((a) => !isOff(a) || ["disabled", "frozen", "suspended"].includes(a.status));
  const off = sel.filter(isOff);
  $("#btnSelFreeze").hidden = !sel.some((a) => a.status === "active" && !a.prot);
  $("#btnSelRestore").hidden = !off.length;
  $("#btnSelRestore").textContent = off.length && off.every((a) => a.status === "frozen") ? "Unfreeze" : "Restore";
  if (!$("#btnSelFreeze").hidden && off.length) $("#selCount").textContent = n;   // four buttons: keep it on one line
  const hint = $("#profSelHint");
  hint.hidden = n === 0;
  $("#profSelText").textContent = `${n} app(s) selected`;
}

function setProfileFilter(prof, preselect) {
  S.f.profile = prof;
  if (preselect) {
    S.selected.clear();
    for (const p of prof.pkgs) {
      const a = S.apps.get(p);
      if (a && !a.prot && a.status === "active") S.selected.add(p);
    }
  }
  S.f.state = "any";
  $("#fState").value = "any";
  go("apps");
}

// ------------------------------------------------------------------ profiles
function profStats(p) {
  const on = [...p.pkgs].map((x) => S.apps.get(x)).filter((a) => a && a.status !== "gone" && !a.prot);
  const off = on.filter(isOff).length;
  return { on: on.length, off, active: on.length - off, total: p.pkgs.size };
}

function renderProfiles() {
  const i = S.info;
  const name = (r) => (r === "cn" ? "COS CN (China)" : "COS GLO (Global / OxygenOS)");
  $("#segRom").hidden = !isOplus();
  $("#romSub").textContent = !isOplus()
    ? ((i.catalog_files || "").trim().includes(" ") ? `${i.catalog_name} · community list (beta) · review before you remove` : `No list for this phone yet. The apps found on every Android phone are listed; remove others by hand on the Apps tab.`)
    : i.catalog_setting === "auto" || !i.catalog_setting
    ? `${name(i.catalog)} · picked automatically for the installed system`
    : `${name(i.catalog)} · set manually (this phone looks ${i.catalog_auto === "cn" ? "CN" : "Global"})`;
  for (const b of $$("#segRom button")) b.classList.toggle("on", b.dataset.v === (i.catalog_setting || "auto"));
  renderCatalog();
  const box = $("#profList");
  box.innerHTML = S.profiles.map((p, i) => {
    const st = profStats(p);
    const pct = st.on ? Math.round((st.off / st.on) * 100) : 0;
    return `<div class="prof" data-i="${i}">
      <div class="prof-h"><span class="prof-name">${esc(p.name)}</span><span class="prof-tag">${p.kind === "custom" ? "custom" : "built-in"}</span></div>
      <div class="prof-desc">${esc(p.desc)}</div>
      <div class="prof-meter"><i style="width:${pct}%"></i></div>
      <div class="prof-stats">${st.on} on this phone · ${st.off} removed · ${st.active} still active${st.total > st.on ? ` · ${st.total - st.on} not present` : ""}</div>
      <div class="btnrow">
        <button class="btn sm" data-pa="review">Review</button>
        <button class="btn sm primary" data-pa="apply" ${st.active ? "" : "disabled"}>Apply</button>
        <button class="btn sm" data-pa="restore" ${st.off ? "" : "disabled"}>Restore</button>
        ${p.kind === "custom" ? `<button class="btn sm ghost" data-pa="export">Export</button><button class="btn sm ghost" data-pa="delete">Delete</button>` : ""}
      </div></div>`;
  }).join("") || `<div class="empty">No profiles.</div>`;
}

async function profileAction(p, act) {
  const st = profStats(p);
  if (act === "review") return setProfileFilter(p, true);
  if (act === "apply") {
    const pkgs = [...p.pkgs].filter((x) => { const a = S.apps.get(x); return a && !a.prot && a.status === "active"; });
    return confirmRemove(pkgs, `Apply “${p.name}”`);
  }
  if (act === "restore") {
    const pkgs = [...p.pkgs].filter((x) => { const a = S.apps.get(x); return a && isOff(a); });
    return confirmRestore(pkgs, `Restore “${p.name}”`);
  }
  if (act === "export") {
    const r = await eng(["export", "--profile", p.id]);
    return showExportResult(r);
  }
  if (act === "delete") {
    modal({
      title: `Delete “${p.name}”?`,
      body: `<p>This deletes the profile file only. Apps stay as they are.</p>`,
      buttons: [{ label: "Cancel" }, {
        label: "Delete", cls: "danger", onClick: async () => {
          await eng(["profile-delete", p.id]);
          await reload();
          renderProfiles();
          toast("Profile deleted");
        },
      }],
    });
  }
  void st;
}

function saveProfileDialog(pkgs) {
  pkgs = pkgs.filter((p) => PKG_RE.test(p));
  if (!pkgs.length) return toast("Nothing selected");
  const m = modal({
    title: "Save as profile",
    body: `<p class="muted">${pkgs.length} package(s). Saved to <code>${esc(S.info.userdir || "/sdcard/debloater")}/profiles</code> — editable as plain text.</p>
      <input class="input" id="profName" maxlength="40" placeholder="My profile" />`,
    buttons: [{ label: "Cancel" }, {
      label: "Save", cls: "primary", keepOpen: true, onClick: async () => {
        const name = $("#profName").value.trim();
        if (!name) { toast("Enter a name"); return; }
        const r = await eng(["profile-save", name, ...pkgs]);
        if (!r.stdout.includes("OK")) { toast("Save failed"); return; }
        m.close();
        await reload();
        toast(`Saved “${name}”`);
      },
    }],
  });
  setTimeout(() => $("#profName")?.focus(), 50);
}

// ------------------------------------------------------------------ modal
function modal({ title, body, buttons = [{ label: "Close" }], dismissable = true }) {
  const m = $("#modal");
  $("#mTitle").textContent = title;
  const b = $("#mBody");
  if (typeof body === "string") b.innerHTML = body; else { b.innerHTML = ""; b.append(body); }
  const foot = $("#mFoot");
  foot.innerHTML = "";
  const api = {
    close() { m.hidden = true; m.onclick = null; },
    foot,
    body: b,
    setButtons(btns) { foot.innerHTML = ""; btns.forEach(addBtn); },
  };
  function addBtn(bt) {
    const el = document.createElement("button");
    el.className = "btn " + (bt.cls || "");
    el.textContent = bt.label;
    if (bt.id) el.id = bt.id;
    if (bt.disabled) el.disabled = true;
    el.onclick = async () => {
      if (!bt.keepOpen) api.close();
      if (bt.onClick) await bt.onClick(api);
    };
    foot.append(el);
  }
  buttons.forEach(addBtn);
  m.hidden = false;
  m.onclick = (e) => { if (e.target === m && dismissable) api.close(); };
  return api;
}

// ------------------------------------------------------------------ confirm + jobs
function confirmRemove(pkgs, title = "Remove apps") {
  const apps = pkgs.map((p) => S.apps.get(p)).filter((a) => a && !a.prot && a.status !== "removed" && a.status !== "gone");
  if (!apps.length) return toast("Nothing to remove");
  const expert = apps.filter((a) => a.cat?.risk === "expert");
  const caution = apps.filter((a) => a.cat?.risk === "caution");
  const unknownSys = apps.filter((a) => !a.cat && a.sys);
  const mode = S.info.mode === "disable" ? "disable" : "uninstall";
  const li = (arr) => `<ul>${arr.slice(0, 12).map((a) => `<li>${esc(label(a))} <span class="muted">${esc(a.cat?.desc || a.pkg)}</span></li>`).join("")}${arr.length > 12 ? `<li>…and ${arr.length - 12} more</li>` : ""}</ul>`;
  const needAck = expert.length > 0 || unknownSys.length > 0;
  const body = `
    <p><b>${apps.length}</b> app(s) will be ${mode === "uninstall" ? "uninstalled for user 0 (falls back to disable if the ROM refuses)" : "disabled"}.
    Everything can be restored from Home or Profiles.</p>
    ${expert.length ? `<div class="warn expert"><b>Expert — can break features:</b>${li(expert)}</div>` : ""}
    ${unknownSys.length ? `<div class="warn expert"><b>Unknown system apps (not in catalog):</b>${li(unknownSys)}</div>` : ""}
    ${caution.length ? `<div class="warn caution"><b>Caution:</b>${li(caution)}</div>` : ""}
    ${needAck ? `<label class="ack"><input type="checkbox" id="ackBox"/> I understand these may break things</label>` : ""}
    <div class="pkglist">${apps.map((a) => `<div>${esc(a.pkg)}</div>`).join("")}</div>`;
  const m = modal({
    title,
    body,
    buttons: [{ label: "Cancel" }, {
      label: "Try first", id: "btnTryFirst", disabled: needAck,
      onClick: () => setTimeout(() => confirmTrial(apps.map((a) => a.pkg)), 0),
    }, {
      label: `Remove ${apps.length}`, cls: "danger", id: "btnDoRemove", disabled: needAck,
      onClick: () => runJob(title, ["remove", "--label", title.replace(/[“”]/g, ""), ...apps.map((a) => a.pkg)]),
    }],
  });
  if (needAck) $("#ackBox").onchange = (e) => { $("#btnDoRemove").disabled = !e.target.checked; $("#btnTryFirst").disabled = !e.target.checked; };
  return m;
}

// Freeze: disabled until unfrozen, data stays, nothing is uninstalled
function confirmFreeze(pkgs) {
  const all = pkgs.map((p) => S.apps.get(p)).filter((a) => a && a.status === "active" && !a.prot);
  const awake = all.filter((a) => S.ns.set.has(a.pkg)), apps = all.filter((a) => !S.ns.set.has(a.pkg));
  if (!apps.length) return toast(awake.length ? "Kept awake by No Sleep. Remove it there first" : "Nothing to freeze");
  const risky = apps.filter((a) => a.cat?.risk === "expert" || (!a.cat && a.sys));
  modal({
    title: "Freeze apps",
    body: `<p><b>${apps.length}</b> app(s) will be stopped and can't run until you unfreeze them. They disappear from the launcher; their data stays.</p>
      ${risky.length ? `<div class="warn expert"><b>Expert or unknown system apps, can break features:</b><ul>${risky.slice(0, 12).map((a) => `<li>${esc(label(a))} <span class="muted">${esc(a.pkg)}</span></li>`).join("")}</ul></div>
      <label class="ack"><input type="checkbox" id="ackFrz"/> I understand these may break things</label>` : ""}
      ${awake.length ? `<div class="warn caution">Skipped, because No Sleep keeps them awake: ${awake.map((a) => esc(label(a))).join(", ")}</div>` : ""}
      <div class="pkglist">${apps.map((a) => `<div>${esc(a.pkg)}</div>`).join("")}</div>`,
    buttons: [{ label: "Cancel" }, { label: `Freeze ${apps.length}`, id: "btnDoFreeze", cls: "primary", disabled: risky.length > 0,
      onClick: () => runJob("Freeze apps", ["freeze", "--label", "Freeze apps", ...apps.map((a) => a.pkg)]) }],
  });
  if (risky.length) $("#ackFrz").onchange = (e) => { $("#btnDoFreeze").disabled = !e.target.checked; };
}
const unfreeze = (pkgs) => runJob("Unfreeze apps", ["unfreeze", "--label", "Unfreeze apps", ...pkgs]);

// Try before removing: disable now, uninstall when the trial ends
function confirmTrial(pkgs) {
  const body = document.createElement("div");
  body.innerHTML = `<p><b>${pkgs.length}</b> app(s) are disabled now. If nothing breaks, they're uninstalled automatically when the trial ends. Restore any of them from the Home tab before then.</p>
    <div class="seg" id="trialDays"><button data-d="1">1 day</button><button data-d="3" class="on">3 days</button><button data-d="7">7 days</button></div>`;
  body.querySelector("#trialDays").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    for (const x of body.querySelectorAll("#trialDays button")) x.classList.toggle("on", x === b);
  };
  modal({
    title: "Try before removing",
    body,
    buttons: [{ label: "Cancel" }, { label: "Start trial", cls: "primary", onClick: () => {
      const d = body.querySelector("#trialDays .on")?.dataset.d || "3";
      runJob(`Try for ${d} day${d === "1" ? "" : "s"}`, ["trial", d, "--label", `Try for ${d} days`, ...pkgs]);
    } }],
  });
}

function confirmRestore(pkgs, title = "Restore apps") {
  const apps = pkgs.map((p) => S.apps.get(p)).filter((a) => a && isOff(a));
  if (!apps.length) return toast("Nothing to restore");
  modal({
    title,
    body: `<p><b>${apps.length}</b> app(s) will be reinstalled / enabled for user 0.</p>
      <div class="pkglist">${apps.map((a) => `<div>${esc(a.pkg)}</div>`).join("")}</div>`,
    buttons: [{ label: "Cancel" }, { label: `Restore ${apps.length}`, cls: "primary", onClick: () => runJob(title, ["restore", "--label", title.replace(/[“”]/g, ""), ...apps.map((a) => a.pkg)]) }],
  });
}

async function runDexopt(force) {
  const body = document.createElement("div");
  body.innerHTML = `<div class="progress"><i id="dxBar" class="indet"></i></div>
    <p><b id="dxState">Starting…</b></p>
    <p class="muted" id="dxNote">Compiling apps with their usage profiles. You can keep using the phone; it may get warm.</p>`;
  const m = modal({ title: "Optimise apps", body, dismissable: false, buttons: [
    { label: "Stop", keepOpen: true, onClick: async () => { await eng(["dexopt-cancel"]); $("#dxState").textContent = "Stopping…"; } },
  ] });
  const start = await eng(["job", "dexopt", ...(force ? ["--force"] : [])]);
  if (!/JOB \d+/.test(start.stdout)) {
    $("#dxState").textContent = start.stdout.includes("BUSY") ? "Another operation is running. Try again in a moment." : (start.stderr || start.stdout || "Could not start");
    m.setButtons([{ label: "Close" }]);
    return;
  }
  const t0 = Date.now();
  const clock = () => { const el = Math.floor((Date.now() - t0) / 1000); $("#dxState").textContent = `Optimising… ${Math.floor(el / 60)}m ${String(el % 60).padStart(2, "0")}s`; };
  clock();
  const timer = setInterval(clock, 1000);
  let done = false, out = "";
  while (!done && Date.now() - t0 < 45 * 60 * 1000) {
    await sleep(3000);
    const s = await eng(["job-status", "0"]);
    out = s.stdout;
    done = /@DONE/.test(out);
  }
  clearInterval(timer);
  const err = (out.match(/^E\t(.*)$/m) || [])[1];
  const res = out.split("\n").find((l) => l.startsWith("R\t"))?.split("\t") || [];
  $("#dxBar").style.transition = "none";
  $("#dxBar").classList.remove("indet");
  $("#dxBar").style.width = "100%";
  $("#dxNote").textContent = done ? "Apps will open at full speed from now on." : "";
  $("#dxState").textContent = !done ? "Still running in the background. Check the log in Tools."
    : err ? err : res[2] === "ok" ? `Done: ${res[4] || "all apps optimised"}`
    : /^cancelled/.test(res[4] || "") ? "Stopped before finishing. Android pauses it when the phone is busy, hot or low on battery. Try again on the charger."
    : `Failed: ${res[4] || "see the log"}`;
  m.setButtons([{ label: "Close", cls: "primary" }]);
  await reload();
}

async function runJob(title, args) {
  const body = document.createElement("div");
  body.innerHTML = `<div class="progress"><i id="pBar"></i></div>
    <div class="pcount"><span class="ok">OK <b id="pOk">0</b></span><span class="sk">Skipped <b id="pSk">0</b></span><span class="fl">Failed <b id="pFl">0</b></span><span class="muted" id="pOf"></span></div>
    <div class="results" id="pRes"></div>`;
  const m = modal({ title, body, dismissable: false, buttons: [{ label: "Working…", disabled: true, keepOpen: true }] });

  const start = await eng(["job", ...args]);
  if (!/JOB \d+/.test(start.stdout)) {
    $("#pRes").innerHTML = `<div class="warn expert">${esc(start.stdout.includes("BUSY") ? "Another operation is still running. Try again in a moment." : (start.stderr || start.stdout || "Could not start job"))}</div>`;
    m.setButtons([{ label: "Close" }]);
    return;
  }

  let off = 0, total = 0, ok = 0, sk = 0, fl = 0, done = false, exitCode = 0, err = "";
  const res = $("#pRes");
  const t0 = Date.now();
  while (!done && Date.now() - t0 < 15 * 60 * 1000) {
    const s = await eng(["job-status", String(off)]);
    let lines = s.stdout.replace(/\r/g, "").split("\n");
    const di = lines.findIndex((l) => l.startsWith("@DONE"));
    if (di >= 0) { done = true; exitCode = Number(lines[di].split(" ")[1]) || 0; lines = lines.slice(0, di); }
    else lines = lines.slice(0, -1); // last line may still be in progress
    for (const l of lines) {
      off++;
      const f = l.split("\t");
      if (f[0] === "T") { total = Number(f[1]) || 0; }
      else if (f[0] === "R") {
        const [, pkg, r, method, msg] = f;
        if (r === "ok") ok++; else if (r === "skip") sk++; else fl++;
        res.insertAdjacentHTML("afterbegin", `<div class="res"><span class="r ${esc(r)}">${esc(r)}</span><span class="p">${esc(pkg)} <span class="m">${esc(method && method !== "-" ? method : "")}${msg ? " · " + esc(msg) : ""}</span></span></div>`);
      } else if (f[0] === "E") err = f.slice(1).join(" ");
    }
    $("#pOk").textContent = ok; $("#pSk").textContent = sk; $("#pFl").textContent = fl;
    const n = ok + sk + fl;
    $("#pOf").textContent = total ? `${n}/${total}` : "";
    $("#pBar").style.width = (total ? Math.round((n / total) * 100) : done ? 100 : 5) + "%";
    if (!done) await sleep(350);
  }
  if (err) res.insertAdjacentHTML("afterbegin", `<div class="warn expert">${esc(err)}</div>`);
  if (!done) res.insertAdjacentHTML("afterbegin", `<div class="warn caution">Still running in background. Check the log in Tools.</div>`);
  $("#pBar").style.width = "100%";
  m.setButtons([{ label: "Done", cls: "primary" }]);
  S.selected.clear();
  await reload();
  toast(exitCode === 0 && !err ? `Done · ${ok} changed` : "Finished with errors");
}

// ------------------------------------------------------------------ export / import
function showExportResult(r) {
  const files = r.stdout.split("\n").filter((l) => l.startsWith("FILE ")).map((l) => l.slice(5));
  const box = $("#exportResult");
  if (!files.length) {
    const msg = (r.stdout + r.stderr).replace(/^E\t/, "").trim() || "Export failed";
    if (S.view === "backup") { box.hidden = false; box.textContent = msg; } else toast(msg);
    return;
  }
  const count = (r.stdout.match(/COUNT (\d+)/) || [])[1];
  const html = `Exported ${count || ""} package(s):<br/>${files.map((f) => `<code>${esc(f)}</code>`).join("<br/>")}`;
  if (S.view === "backup") { box.hidden = false; box.innerHTML = html; }
  else modal({ title: "Exported", body: `<p>${html}</p>` });
  toast("Exported");
}

function parseText(text) {
  const found = new Set();
  const addAll = (arr) => arr.forEach((x) => {
    const p = typeof x === "string" ? x : (x?.pkg || x?.package || x?.packageName || x?.name);
    if (typeof p === "string" && PKG_RE.test(p.trim())) found.add(p.trim());
  });
  const t = text.trim();
  if (t.startsWith("{") || t.startsWith("[")) {
    try {
      const j = JSON.parse(t);
      if (Array.isArray(j)) addAll(j);
      else if (Array.isArray(j.packages)) addAll(j.packages);
      else if (Array.isArray(j.apps)) addAll(j.apps);
      if (found.size) return [...found];
    } catch {}
  }
  for (let line of t.split(/\r?\n/)) {
    line = line.replace(/#.*$/, "").trim().replace(/^package:/, "");
    const tok = line.split(/[\s,;|]+/)[0]?.replace(/["']/g, "");
    if (tok && PKG_RE.test(tok)) found.add(tok);
  }
  return [...found];
}

function showImportPreview(pkgs, name) {
  if (!pkgs.length) return toast("No package names found");
  const present = pkgs.filter((p) => S.apps.has(p) && !S.apps.get(p).prot);
  const prof = { id: "import", name: `Import: ${name}`, desc: "", pkgs: new Set(pkgs), kind: "import" };
  modal({
    title: `Import “${name}”`,
    body: `<p><b>${pkgs.length}</b> package(s) found · <b>${present.length}</b> on this phone${pkgs.length - present.length ? ` · ${pkgs.length - present.length} missing or protected (ignored)` : ""}.</p>
      <div class="pkglist">${pkgs.map((p) => `<div class="${present.includes(p) ? "" : "miss"}">${esc(p)}</div>`).join("")}</div>`,
    buttons: [
      { label: "Save as profile", onClick: () => saveProfileDialog(pkgs) },
      { label: "Review in Apps", onClick: () => setProfileFilter(prof, true) },
      { label: "Remove now", cls: "danger", onClick: () => confirmRemove(present, `Import ${name}`) },
    ],
  });
}

async function scanImports() {
  const box = $("#importFiles");
  box.innerHTML = `<div class="muted">Scanning…</div>`;
  const r = await eng(["scan-imports"]);
  const rows = r.stdout.split("\n").filter((l) => l.startsWith("F|") || l.startsWith("B|")).map((l) => { const [t, path, size, mtime, count] = l.split("|"); return { setup: t === "B", path, size: +size, mtime: +mtime, count: +count }; });
  rows.sort((a, b) => b.mtime - a.mtime);
  box.innerHTML = rows.length
    ? rows.map((f, i) => `<button class="file-row" data-i="${i}"><span><div class="fn">${esc(f.path.split("/").pop())}</div><div class="fm">${esc(f.path.replace(/\/[^/]*$/, ""))} · ${new Date(f.mtime * 1000).toLocaleString()}</div></span><span class="badge">${f.setup ? (/\/backups\/auto_/.test(f.path) ? "Auto backup" : "Full setup") : f.count + " pkgs"}</span></button>`).join("")
    : `<div class="muted">No list files found. Put .json / .list / .txt files in the import folder or Download.</div>`;
  box.onclick = async (e) => {
    const b = e.target.closest(".file-row");
    if (!b) return;
    const f = rows[+b.dataset.i];
    if (f.setup) return showSetupPreview(f.path);
    const p = await eng(["parse", f.path]);
    showImportPreview(p.stdout.split("\n").map((x) => x.trim()).filter((x) => PKG_RE.test(x)), f.path.split("/").pop());
  };
}



// ------------------------------------------------------------------ catalog updates from GitHub
const CAT_URL = "https://raw.githubusercontent.com/ox1d3x3/op-debloat/main/data/";
// the lists this phone uses, plus profiles and the protected list
const catFiles = () => [...(S.info.catalog_files || "").trim().split(/\s+/).filter((f) => /^catalog-[a-z]+\.tsv$/.test(f)), "profiles.conf", "protected.txt"];
const CAT_DIR = "/data/adb/op-debloat/run/catup";
function renderCatalog() {
  const i = S.info;
  const t = Number(i.catalog_time) || 0;
  $("#catSub").textContent = i.catalog_src === "updated"
    ? `${i.catalog_n || "?"} apps · updated from GitHub ${t ? new Date(t * 1000).toLocaleDateString() : ""}`
    : `${i.catalog_n || "?"} apps · bundled with v${VERSION}`;
  $("#btnCatReset").hidden = i.catalog_src !== "updated";
}
async function checkCatalog(manual) {
  const btn = $("#btnCatCheck");
  if (manual) { btn.disabled = true; btn.textContent = "Checking…"; }
  try {
    const files = {}, CAT_FILES = catFiles();
    for (const f of CAT_FILES) {
      const res = await fetch(CAT_URL + f + "?t=" + Date.now(), { cache: "no-store" });
      if (!res.ok) throw new Error(f + ": HTTP " + res.status);
      files[f] = await res.text();
    }
    await exec(`rm -rf ${q(CAT_DIR)}; mkdir -p ${q(CAT_DIR)}`);
    for (const f of CAT_FILES) if (!(await putFile(`${CAT_DIR}/${f}`, files[f]))) throw new Error("could not save " + f);
    const r = await eng(["catalog-install", CAT_DIR]);
    try { localStorage.setItem("opd.catcheck", String(Date.now())); } catch {}
    if (!r.stdout.includes("OK")) throw new Error((r.stdout + r.stderr).replace(/^E\t|^\[!\]\s*/m, "").trim());
    const m = /new=(\d+)/.exec(r.stdout);
    if (r.stdout.includes("updated")) {
      const n = m ? Number(m[1]) : 0;
      toast(n ? `Catalog updated: ${n} new app${n === 1 ? "" : "s"}` : "Catalog updated");
      await reload(false);
    } else if (manual) toast("The catalog is up to date");
  } catch (e) {
    if (manual) toast("Couldn't check: " + String(e.message || e).slice(0, 80));
  } finally {
    if (manual) { btn.disabled = false; btn.textContent = "Check for updates"; }
  }
}
function autoCheckCatalog() {
  let last = 0;
  try { last = Number(localStorage.getItem("opd.catcheck")) || 0; } catch {}
  if (Date.now() - last > 864e5) setTimeout(() => checkCatalog(false), 4000);
}

// ------------------------------------------------------------------ accessibility services + watcher cost
async function a11yRefresh() {
  const r = await eng(["nosleep", "a11y", "list"]);
  const rows = r.stdout.split("\n").filter((l) => l.startsWith("A|")).map((l) => {
    const [, comp, en, kept] = l.split("|");
    return { comp, pkg: comp.split("/")[0], cls: comp.split("/")[1] || "", on: en === "1", kept: kept === "1" };
  });
  S.a11y = rows;
  renderA11y();
}
function renderA11y() {
  const box = $("#a11yList");
  const rows = S.a11y || [];
  if (!rows.length) { box.innerHTML = `<div class="muted">No accessibility services installed.</div>`; return; }
  box.innerHTML = rows.map((a, i) => `<div class="reqrow">
      <div><b>${esc(nsLabel(a.pkg))}</b>
        <small>${esc(a.cls.split(".").pop())} · ${a.on ? "on" : "off"}${a.kept ? " · kept on" : ""}</small></div>
      <label class="switch"><input type="checkbox" data-a11y="${i}" ${a.kept ? "checked" : ""} /><i></i></label>
    </div>`).join("");
}
function renderCost() {
  const st = S.ns?.st || {};
  const box = $("#nsCost");
  if (st.daemon !== "1") { box.textContent = "The watcher isn't running (no apps to keep awake)."; return; }
  const cpu = (Number(st.cpu) || 0) / 100, age = Number(st.age) || 0, iv = Number(st.iv) || 60;
  const dur = age >= 3600 ? `${Math.floor(age / 3600)}h ${Math.floor((age % 3600) / 60)}m` : `${Math.max(1, Math.floor(age / 60))}m`;
  const pct = age ? (cpu / age) * 100 : 0;
  box.innerHTML = `<div class="costgrid">
      <div><b>${Math.round(3600 / iv)}/h</b><small>checks (every ${iv} s)</small></div>
      <div><b>${cpu.toFixed(1)} s</b><small>CPU in ${dur}</small></div>
      <div><b>${pct < 0.01 ? "<0.01" : pct.toFixed(2)}%</b><small>of one CPU core</small></div>
      <div><b>${Number(st.revived) || 0} / ${Number(st.a11y_fixes) || 0}</b><small>apps revived / services back on (since boot)</small></div>
    </div>`;
}


// ------------------------------------------------------------------ battery
const bnum = (v) => (v === undefined || v === null || v === "" || isNaN(Number(v)) ? null : Number(v));
function fmtDur(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}
const fmtAt = (t) => new Date(t * 1000).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const kv = (k, v, tone = "") => (v === null || v === undefined || v === "" ? "" : `<div><span>${esc(k)}</span><b class="${tone}">${esc(String(v))}</b></div>`);
const tile = (v, l, tone = "") => `<div><b class="${tone}">${esc(String(v))}</b><small>${esc(l)}</small></div>`;
const toneT = (c) => (c >= 45 ? "t-bad" : c >= 40 ? "t-warn" : "t-ok");
function batAge(d) {
  const m = /^(\d{4})-(\d{2})-\d{2}$/.exec(d || ""); if (!m) return "";
  const n = new Date(); const t = (n.getFullYear() - +m[1]) * 12 + (n.getMonth() + 1 - +m[2]);
  if (t < 0) return "";
  return t >= 12 ? `${Math.floor(t / 12)}y ${t % 12}m` : `${t} month${t === 1 ? "" : "s"}`;
}

async function batLoad() {
  const r = await eng(["battery", "report"]);
  const B = { g: {}, n: {}, C: [], X: [], D: [], N: [], L: [], k: {} };
  for (const l of (r.stdout || "").split("\n")) {
    if (l.startsWith("C|")) B.C.push(l.split("|").slice(1).map(Number).map((x, i, a) => (i === 8 ? l.split("|")[9] : x)));
    else if (l.startsWith("X|")) B.X.push(l.split("|").slice(1).map(Number));
    else if (l.startsWith("D|")) { const [, d, c, soh, q, f] = l.split("|"); B.D.push({ d, c: bnum(c), soh: bnum(soh), q: bnum(q), f: bnum(f) }); }
    else if (l.startsWith("N|")) {
      const p = l.split("|");
      B.N.push({ t0: +p[1], t1: +p[2], s0: +p[3], s1: +p[4], m0: +p[5], m1: +p[6], awake: +p[7], looks: +p[8],
        apps: (p[9] || "").split(";").filter(Boolean).map((x) => { const i = x.lastIndexOf(":"); return { pkg: x.slice(0, i), mah: Number(x.slice(i + 1)) }; }) });
    }
    else if (l.startsWith("L|")) { const [, k, v] = l.split("|"); B.L.push([k, v]); }
    else {
      const i = l.indexOf("="); if (i < 1) continue;
      const k = l.slice(0, i), v = l.slice(i + 1).trim();
      if (k.startsWith("g_")) B.g[k.slice(2)] = v; else if (k.startsWith("n_")) B.n[k.slice(2)] = v; else B.k[k] = v;
    }
  }
  S.bat = B;
  renderBattery();
}
async function batNow() {
  if (!S.bat || batNow._busy) return;   // never queue a reading behind a slow one
  batNow._busy = true;
  const r = await eng(["battery", "now"]);
  batNow._busy = false;
  const n = {};
  for (const l of (r.stdout || "").split("\n")) { const i = l.indexOf("="); if (i > 0) n[l.slice(2, i)] = l.slice(i + 1).trim(); }
  if (Object.keys(n).length) { S.bat.n = n; renderBatNow(); }
}
function batPoll(on) {
  clearInterval(batPoll._t);
  if (on) batPoll._t = setInterval(() => { if (!document.hidden && $("#modal").hidden) batNow(); }, 3000);
}

function renderBattery() {
  const B = S.bat; if (!B) return;
  const g = B.g, design = bnum(g.design), fcc = bnum(g.fcc), qmax = bnum(g.qmax), soh = bnum(g.soh), cyc = bnum(g.cycles);
  const real = qmax || fcc;
  const health = soh ?? (real && design ? Math.min(100, Math.round((real * 100) / design)) : null);
  const ring = $("#batRing");
  ring.style.strokeDashoffset = health === null ? 326.7 : 326.7 * (1 - Math.min(100, health) / 100);
  ring.setAttribute("class", "val " + (health === null ? "" : health >= 85 ? "" : health >= 75 ? "warn" : "bad"));
  $("#batHealth").textContent = health === null ? "–" : health + "%";
  $("#batHeroR").innerHTML = [
    cyc !== null ? `<div><span>Charge cycles</span><b>${cyc}</b></div>` : "",
    real && design ? `<div><span>Real capacity</span><b>${real} mAh</b></div><div><span></span><small class="muted">${Math.round((real * 1000) / design) / 10}% of ${design} mAh${qmax ? " (Qmax)" : ""}</small></div>` : "",
    batAge(g.manu) ? `<div><span>Battery age</span><b>${batAge(g.manu)}</b></div>` : "",
    g.auth === "1" ? `<div><span>Genuine</span><b class="t-ok">✅ Yes</b></div>` : g.auth === "0" ? `<div><span>Genuine</span><b>⛔ Not authenticated</b></div>` : "",
  ].join("") || `<div class="muted">This phone's battery driver doesn't expose health data.</div>`;

  // gauge details
  const pct = (a) => (a && design ? ` (${Math.round((a * 1000) / design) / 10}%)` : "");
  const chem = /sic|sili/i.test(g.type || "") ? `Silicon-carbon (${g.type})` : g.type;
  $("#batGauge").innerHTML = [
    kv("Health (state of health)", soh !== null ? soh + "%" : "", soh === null ? "" : soh >= 85 ? "t-ok" : soh >= 75 ? "t-warn" : "t-bad"),
    kv("Design capacity", design ? design + " mAh" : ""),
    kv("Full-charge capacity", fcc ? fcc + " mAh" + pct(fcc) : ""),
    kv("Chemical max (Qmax)", qmax ? qmax + " mAh" + pct(qmax) : ""),
    kv("Charge left now", bnum(B.n.rm) !== null ? B.n.rm + " mAh" : ""),
    kv("Gauge % / shown %", g.gsoc ? `${g.gsoc}% / ${B.n.soc}%` : ""),
    kv("Charge cycles", cyc),
    kv("Deep discharges", g.deep, bnum(g.deep) > 30 ? "t-warn" : ""),
    kv("Gauge status", g.health, g.health === "Good" ? "t-ok" : g.health ? "t-warn" : ""),
    kv("Cell type", chem || g.tech),
    kv("Made", g.manu ? `${g.manu}${batAge(g.manu) ? " · " + batAge(g.manu) + " ago" : ""}` : ""),
    kv("First used", /^19/.test(g.first || "") ? "" : g.first),
  ].join("") || `<div class="muted">No fuel-gauge data on this phone.</div>`;
  const oem = B.L;
  $("#batOemCard").hidden = !oem.length;
  $("#batOem").innerHTML = oem.map(([k, v]) => kv(k, v)).join("");

  renderBatNow();
  renderBatTrend(design);
  renderBatNight(design);
  renderBatDrain(design);
  renderBatCharge(design);
  renderBatHabits();
  $("#batLog").checked = B.k.log_on !== "0";
}

function renderBatNow() {
  const n = S.bat.n, st = n.status || "Unknown";
  const ma = bnum(n.ma), mv = bnum(n.mv), t = bnum(n.t10);
  const chg = st === "Charging" || st === "Full";
  $("#batNowSt").textContent = `· ${st}${n.soc ? " · " + n.soc + "%" : ""}`;
  const w = ma !== null && mv !== null ? (Math.abs(ma) * mv) / 1e6 : null;
  $("#batNow").innerHTML = [
    ma !== null ? tile(`${Math.abs(ma)} mA`, chg ? "into the battery" : "drawn") : "",
    w !== null ? tile(`${w.toFixed(w < 10 ? 2 : 1)} W`, "power") : "",
    mv !== null ? tile(`${(mv / 1000).toFixed(3)} V`, "voltage") : "",
    t !== null ? tile(`${(t / 10).toFixed(1)}°C`, "battery temp", toneT(t / 10)) : "",
  ].join("");
  const ttf = bnum(n.ttf), tte = bnum(n.tte), ap = bnum(n.adapter);
  $("#batNowRows").innerHTML = chg
    ? [kv("Input", n.plug), kv("Charge type", n.ctype), kv("Time to full (Android estimate)", ttf > 0 ? fmtDur(ttf) : ""), kv("Adapter power", ap > 0 ? Math.round(ap / 1000) + " W" : "")].join("")
    : kv("Time to empty (Android estimate)", tte > 0 ? fmtDur(tte) : "");
}

function renderBatTrend(design) {
  const D = S.bat.D.filter((x) => x.q || x.soh);
  const box = $("#batTrend");
  if (D.length < 2) { box.innerHTML = `<p class="muted">A health snapshot is saved once a day. The trend and a wear forecast appear here after a few days.</p>`; return; }
  const useQ = D.every((x) => x.q) && design;
  const val = (x) => (useQ ? (x.q * 100) / design : x.soh);
  const day = (x) => Date.parse(x.d) / 864e5;
  const pts = D.map((x) => [day(x), val(x)]);
  const x0 = pts[0][0], x1 = pts[pts.length - 1][0] || x0 + 1;
  const ys = pts.map((p) => p[1]); let lo = Math.min(...ys), hi = Math.max(...ys);
  if (hi - lo < 2) { lo -= 1; hi += 1; }
  const W = 320, H = 110, P = 18;
  const sx = (x) => P + ((x - x0) / Math.max(1, x1 - x0)) * (W - P - 6), sy = (y) => 8 + (1 - (y - lo) / (hi - lo)) * (H - 26);
  const line = pts.map((p) => `${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join(" ");
  const area = `${sx(x0)},${H - 18} ${line} ${sx(x1)},${H - 18}`;
  // least-squares slope (per day)
  const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = ys.reduce((a, y) => a + y, 0) / n;
  const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0), sxy = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0);
  const slope = sxx ? sxy / sxx : 0;
  const span = x1 - x0, last = ys[ys.length - 1];
  const first = D[0], lastD = D[D.length - 1];
  const dc = first.c !== null && lastD.c !== null ? lastD.c - first.c : null;
  let forecast = "Not enough data yet (needs two weeks of snapshots).";
  if (span >= 14) {
    if (slope >= -0.0005) forecast = "No measurable wear so far.";
    else {
      const days = (last - 80) / -slope;
      forecast = last <= 80 ? "Below 80% already." : `About ${days > 730 ? Math.round(days / 365) + " years" : Math.round(days / 30) + " months"} until 80% at this rate.`;
    }
  }
  const per100 = dc && dc >= 20 ? ((ys[ys.length - 1] - ys[0]) / dc) * 100 : null;
  box.innerHTML = `<svg class="bat-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">
      <line class="g" x1="${P}" y1="${H - 18}" x2="${W}" y2="${H - 18}"/>
      <polygon class="ar" points="${area}"/><polyline class="ln" points="${line}"/>
      <text x="${P}" y="${H - 4}">${esc(first.d)}</text><text x="${W - 4}" y="${H - 4}" text-anchor="end">${esc(lastD.d)}</text>
      <text x="2" y="12">${hi.toFixed(1)}%</text><text x="2" y="${H - 22}">${lo.toFixed(1)}%</text></svg>
    <div class="kv">
      ${kv(useQ ? "Real capacity (Qmax) now" : "Health now", last.toFixed(1) + "%")}
      ${kv("Tracked since", first.d)}
      ${kv("Cycles since then", dc)}
      ${kv("Change", (last - ys[0] >= 0 ? "+" : "") + (last - ys[0]).toFixed(1) + " points")}
      ${per100 !== null ? kv("Wear per 100 cycles", per100.toFixed(2) + " points") : ""}
      ${kv("Forecast", forecast)}
    </div>`;
}

// One night: percent per hour from the gauge's mAh (finer than whole percents) when it has them
function nightRate(n, design) {
  const h = (n.t1 - n.t0) / 3600, mah = n.m0 > 0 && n.m1 > 0 && n.m0 >= n.m1 ? n.m0 - n.m1 : null;
  const pct = mah !== null && design ? (mah * 100) / design : n.s0 - n.s1;
  return { h, mah, rate: pct / h, deep: Math.max(0, Math.min(100, 100 - (n.awake * 100) / (n.t1 - n.t0))) };
}
const toneNight = (r) => (r <= 0.6 ? "t-ok" : r <= 1.2 ? "t-warn" : "t-bad");
function renderBatNight(design) {
  const B = S.bat, box = $("#batNight"), N = B.N;
  if (!N.length) {
    box.innerHTML = `<p class="muted">${B.k.log_on === "0" ? "Turn on the logger below to get a report after each night." : "The first report appears after a night without the charger (3 hours or more with the screen off)."}</p>`;
    return;
  }
  const n = N[N.length - 1], r = nightRate(n, design);
  const last = Date.now() / 1000 - n.t1 < 86400;
  const prev = N.slice(-8, -1).map((x) => nightRate(x, design).rate);
  const avg = prev.length >= 2 ? prev.reduce((a, x) => a + x, 0) / prev.length : null;
  const top = n.apps[0];
  const say = [];
  say.push(r.rate <= 0.6 ? "A quiet night." : r.rate <= 1.2 ? "A little more than a quiet night (up to 0.6% per hour)." : "High for a night: something kept the phone busy.");
  if (avg !== null) say.push(r.rate > avg * 1.4 && r.rate - avg > 0.2 ? `More than your usual ${avg.toFixed(2)}% per hour.` : r.rate < avg * 0.7 ? `Better than your usual ${avg.toFixed(2)}% per hour.` : `About your usual (${avg.toFixed(2)}% per hour).`);
  if (r.rate > 0.6 && top) say.push(`${nightName(top.pkg)} used the most.`);
  if (r.rate > 0.6 && r.deep < 80) say.push("The phone was often awake instead of in deep sleep.");
  box.innerHTML = `<p class="muted">${last ? "Last night" : "Last recorded night"} · ${fmtAt(n.t0)} · ${fmtDur(n.t1 - n.t0)}</p>
    <div class="costgrid">
      ${tile(`${n.s0}% → ${n.s1}%`, r.mah !== null ? `${r.mah} mAh used` : "battery")}
      ${tile(r.rate.toFixed(2) + " %/h", "drain", toneNight(r.rate))}
      ${tile(r.deep.toFixed(0) + "%", "deep sleep", r.deep >= 85 ? "t-ok" : "t-warn")}
      ${tile(n.looks, n.looks === 1 ? "short look at the phone" : "short looks at the phone")}
    </div>
    <p class="night-say">${esc(say.join(" "))}</p>
    ${n.apps.length ? n.apps.map((a) => `<div class="approw"><span>${esc(nightName(a.pkg))}</span><span>${a.mah.toFixed(1)} mAh</span>
      <div class="bar"><i style="width:${Math.max(2, (a.mah * 100) / n.apps[0].mah)}%"></i></div></div>`).join("") + `<p class="muted">Per app: Android's own estimate for this night.</p>` : `<p class="muted">Android gave no figures per app for this night.</p>`}
    ${N.length > 1 ? `<div class="sess">${N.slice(-8, -1).reverse().map((x) => { const q = nightRate(x, design); return `<div><span>${x.s0}% → ${x.s1}%<small>${fmtAt(x.t0)} · ${fmtDur(x.t1 - x.t0)}</small></span>
      <span style="text-align:right"><b class="${toneNight(q.rate)}">${q.rate.toFixed(2)} %/h</b><small>deep sleep ${q.deep.toFixed(0)}%</small></span></div>`; }).join("")}</div>` : ""}`;
}
const nightName = (p) => (p === "android" ? "Android system" : p === "root" ? "Root processes" : /^uid \d+$/.test(p) ? p.toUpperCase() : nsLabel(p));

function renderBatDrain(design) {
  const B = S.bat, box = $("#batDrain");
  const rows = B.X.slice(-20);
  const cur = (B.k.d_cur || "").split(" ").map(Number);
  let on = 0, off = 0, ond = 0, offd = 0;
  for (const x of rows) { on += x[4]; off += x[5]; ond += x[6]; offd += x[7]; }
  if (cur.length >= 9) { on += cur[5]; off += cur[6]; ond += cur[7]; offd += cur[8]; }
  if (on + off < 1800) { box.innerHTML = `<p class="muted">${B.k.log_on === "0" ? "Turn on the logger below to measure battery life." : "Collecting data: the first figures appear after the phone has been off the charger for a while."}</p>`; return; }
  const rOn = on > 600 && ond > 0 ? (ond / on) * 3600 : null, rOff = off > 600 ? (offd / off) * 3600 : null;
  const rAll = ((ond + offd) / (on + off)) * 3600;
  const mah = (r) => (design && r !== null ? ` · ~${Math.round((r * design) / 100)} mA` : "");
  box.innerHTML = `<div class="costgrid">
      ${tile(rOn !== null ? rOn.toFixed(1) + " %/h" : "–", "screen on" + mah(rOn))}
      ${tile(rOff !== null ? rOff.toFixed(2) + " %/h" : "–", "screen off" + mah(rOff))}
      ${tile(rOn ? fmtDur((100 / rOn) * 3600) : "–", "screen-on time per full charge")}
      ${tile(rAll ? fmtDur((100 / rAll) * 3600) : "–", "full charge lasts (your mix)")}
    </div>
    ${cur.length >= 9 ? `<div class="kv">${kv("Since unplugged", `${cur[1]}% → ${cur[3]}% · ${fmtDur(cur[2] - cur[0])} · screen on ${fmtDur(cur[5])}`)}</div>` : ""}
    <div class="sess">${rows.slice(-6).reverse().map((x) => `<div><span>${x[2]}% → ${x[3]}%<small>${fmtAt(x[0])} · ${fmtDur(x[1] - x[0])}</small></span>
      <span style="text-align:right">on ${fmtDur(x[4])} · ${x[6]}%<small>off ${fmtDur(x[5])} · ${x[7]}%</small></span></div>`).join("")}</div>`;
}

function renderBatCharge(design) {
  const B = S.bat, box = $("#batCharge"), C = B.C;
  const cur = (B.k.c_cur || "").split(" ");
  const curTxt = cur.length >= 10 ? kv("Charging now", `${cur[1]}% → ${cur[9]}% · ${fmtDur(Number(cur[8]) - Number(cur[0]))} · peak ${(Number(cur[3]) / 10).toFixed(1)}°C`) : "";
  if (!C.length) { box.innerHTML = `<p class="muted">No charges logged yet. Every charge from now on is recorded: start and end %, mAh added, time, peak temperature and input.</p>${curTxt ? `<div class="kv">${curTxt}</div>` : ""}`; return; }
  const big = C.filter((c) => c[3] - c[2] >= 30 && c[4] > 0);
  const meas = big.length ? Math.round(big.reduce((a, c) => a + (c[4] * 100) / (c[3] - c[2]), 0) / big.length) : null;
  const hot = Math.max(...C.map((c) => c[5]));
  const fast = Math.max(...C.map((c) => c[6]));
  box.innerHTML = `<div class="costgrid">
      ${tile(C.length, "charges logged")}
      ${tile(meas ? `~${meas} mAh` : "–", meas ? `measured from ${big.length} charge${big.length === 1 ? "" : "s"}${design ? " · " + Math.round((meas * 100) / design) + "%" : ""}` : "measured capacity (needs a 30%+ charge)")}
      ${tile(hot.toFixed(1) + "°C", "hottest charge", toneT(hot))}
      ${tile(fast ? (fast / 1000).toFixed(1) + " A" : "–", "highest current")}
    </div>
    ${curTxt ? `<div class="kv">${curTxt}</div>` : ""}
    <div class="sess">${C.slice(-8).reverse().map((c) => `<div><span>${c[2]}% → ${c[3]}%${c[3] < c[2] && c[4] >= 0 ? "" : ` · ${c[4] < 0 ? "" : "+"}${c[4]} mAh`}<small>${c[3] < c[2] ? "used more than the charger gave · " : ""}${fmtAt(c[0])} · ${esc(c[8] || "")}</small></span>
      <span style="text-align:right">${fmtDur(c[1] - c[0])}<small class="${toneT(c[5])}">${c[5]}°C peak</small></span></div>`).join("")}</div>`;
}

function renderBatHabits() {
  const C = S.bat.C, box = $("#batHabits");
  if (C.length < 3) { box.innerHTML = `<p class="muted">A score and tips appear after three logged charges.</p>`; return; }
  const n = C.length, share = (f) => C.filter(f).length / n;
  const full = share((c) => c[3] >= 95), hot = share((c) => c[5] >= 40), deep = share((c) => c[2] <= 10);
  const night = share((c) => c[3] >= 99 && c[1] - c[0] > 6 * 3600);
  const pen = 20 * full + 25 * hot + 15 * deep + 10 * night + (bnum(S.bat.g.deep) > 30 ? 5 : 0);
  const score = Math.max(0, Math.round(100 - pen));
  const tips = [];
  if (full > 0.5) tips.push(`${Math.round(full * 100)}% of charges go to 95% or more. Stopping around 80–90% (battery protection or smart charging in Settings) slows wear the most.`);
  if (hot > 0.2) tips.push(`${Math.round(hot * 100)}% of charges reach 40°C or more. Avoid gaming, navigation or a thick case while charging.`);
  if (deep > 0.2) tips.push(`${Math.round(deep * 100)}% of charges start at 10% or less. Plugging in a bit earlier is gentler on the cell.`);
  if (night > 0.3) tips.push("Long overnight charges keep the battery at 100% for hours. Turn on optimised or smart charging.");
  if (!tips.length) tips.push("Nothing to improve. Your charging habits are easy on the battery.");
  box.innerHTML = `<div class="score"><b class="${score >= 80 ? "t-ok" : score >= 60 ? "t-warn" : "t-bad"}">${score}</b><span class="muted">/ 100 · ${score >= 80 ? "good" : score >= 60 ? "okay" : "hard on the battery"} · from ${n} charges</span></div>
    <ul class="tips">${tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>`;
}

async function batApps() {
  const btn = $("#btnBatApps"); btn.disabled = true; btn.textContent = "Reading…";
  const r = await eng(["battery", "apps"]);
  btn.disabled = false; btn.textContent = "Refresh";
  const A = [], G = {};
  for (const l of (r.stdout || "").split("\n")) {
    const p = l.split("|");
    if (p[0] === "A") A.push({ uid: p[1], pkg: p[2], mah: Number(p[3]), fg: p[4], bg: p[5] });
    else if (p[0] === "G") G[p[1]] = p.slice(2).join("|");
  }
  if (!A.length) { $("#batApps").innerHTML = `<p class="muted">${esc((r.stdout || "").replace(/^E\s*/, "").trim() || "No data from Android yet.")}</p>`; return; }
  const drain = Number((/Computed drain: ([\d.]+)/.exec(G.capacity || "") || [])[1]) || A.reduce((a, x) => a + x.mah, 0);
  const top = A[0].mah;
  const tb = /realtime, (.+?) \(([\d.]+)%\) uptime/.exec(G.on_battery || "");
  const onb = /Time on battery: (.+?) \(/.exec(G.on_battery || "");
  const so = /Screen on: (.+?) \(/.exec(G.screen_on || "");
  const clean = (t) => (t || "").replace(/ \d+ms/, "").replace(/(\d+m) \d+s/, "$1");
  const name = (a) => (a.pkg === "android" ? "Android system" : a.pkg === "root" ? "Root processes" : a.pkg ? nsLabel(a.pkg) : `UID ${a.uid}`);
  $("#batApps").innerHTML = `
    <div class="costgrid">
      ${tile(clean(onb && onb[1]) || "–", "on battery")}
      ${tile(clean(so && so[1]) || "–", "screen on")}
      ${tile(tb ? (100 - Number(tb[2])).toFixed(0) + "%" : "–", "deep sleep (screen off and idle)", tb && 100 - Number(tb[2]) >= 70 ? "t-ok" : "t-warn")}
      ${tile(drain ? Math.round(drain) + " mAh" : "–", "used (Android estimate)")}
    </div>
    ${A.slice(0, 15).map((a) => `<div class="approw"><span>${esc(name(a))}${a.bg && Number(a.bg) > a.mah * 0.4 ? ' <small>· mostly in background</small>' : ""}</span>
      <span>${a.mah.toFixed(a.mah < 10 ? 1 : 0)} mAh <small>${drain ? ((a.mah * 100) / drain).toFixed(1) + "%" : ""}</small></span>
      <div class="bar"><i style="width:${Math.max(2, (a.mah * 100) / top)}%"></i></div></div>`).join("")}`;
}

// ------------------------------------------------------------------ full setup backup
const SETUP_LABELS = {
  mode: "Removal method", rom: "Catalog", reapply_boot: "Re-apply on boot", bootguard: "Boot-loop guard",
  restore_on_uninstall: "Restore when module is removed", gms_unlock: "Remove CN GMS restrictions",
  ai_power: "Hold power for Gemini", ai_cts: "Circle to Search on the gesture bar", net_global: "Global connection check and time",
  auto_dexopt: "Optimise after a system update", auto_backup: "Back up before every change",
  google_defaults: "Google Phone and Messages as defaults", batt_log: "Battery logger",
  anim_fast: "Animation Enhance", dpi_sw: "Smallest width", sl_delay: "Sleep list delay", dpi_keep: "Preserve DPI",
  ns_on: "No Sleep", ns_start: "Day starts", ns_end: "Bedtime", ns_charge: "Stay awake while charging",
  ns_lowbat: "Low battery pause", ns_launch: "Open apps that can't start silently",
};
const SETUP_TMP = "/data/adb/op-debloat/run/setup-pick.json";

// write any setup JSON in the fixed one-item-per-line layout the engine reads
function setupLayout(j) {
  const s = (v) => JSON.stringify(String(v ?? ""));
  const L = ["{", `  "format": "op-debloat-setup",`, `  "schema": 1,`,
    `  "app_version": ${s(j.app_version)},`, `  "created": ${s(j.created)},`, `  "device": ${s(j.device)},`,
    `  "rom": ${s(j.rom)},`, `  "android": ${s(j.android)},`, `  "settings": {`];
  const st = Object.entries(j.settings || {}).filter(([k]) => /^[a-z_]+$/.test(k));
  st.forEach(([k, v], i) => L.push(`    "${k}": ${s(v)}${i < st.length - 1 ? "," : ""}`));
  L.push("  },", `  "dns": {`, `    "mode": ${s(j.dns?.mode)},`, `    "host": ${s(j.dns?.host)}`, "  },", `  "removed": [`);
  const rm = (j.removed || []).filter((p) => PKG_RE.test(p));
  rm.forEach((p, i) => L.push(`    "${p}"${i < rm.length - 1 ? "," : ""}`));
  for (const key of ["frozen", "sleep"]) {
    const x = (j[key] || []).filter((p) => PKG_RE.test(p));
    L.push("  ],", `  "${key}": [`, ...x.map((p, i) => `    "${p}"${i < x.length - 1 ? "," : ""}`));
  }
  L.push("  ],", `  "nosleep": [`);
  const ns = (j.nosleep || []).filter((x) => PKG_RE.test(x?.pkg || ""));
  ns.forEach((x, i) => L.push(`    {"pkg": "${x.pkg}", "mode": "${x.mode === "agg" ? "agg" : "opt"}"}${i < ns.length - 1 ? "," : ""}`));
  L.push("  ],", `  "profiles": [`);
  const pf = (j.profiles || []).filter((x) => x && x.id);
  pf.forEach((x, i) => {
    const pk = (x.packages || []).filter((p) => PKG_RE.test(p)).map((p) => `"${p}"`).join(", ");
    L.push(`    {"id": ${s(x.id)}, "name": ${s(x.name || x.id)}, "packages": [${pk}]}${i < pf.length - 1 ? "," : ""}`);
  });
  L.push("  ]", "}");
  return L.join("\n") + "\n";
}

async function putFile(path, text) {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = btoa(bin);
  await exec(`: > ${q(path)}`);
  for (let i = 0; i < b64.length; i += 12000) {
    const r = await exec(`printf '%s' ${q(b64.slice(i, i + 12000))} | base64 -d >> ${q(path)}`);
    if (r.code !== 0) return false;
  }
  return true;
}

async function showSetupPreview(path) {
  const r = await eng(["setup-show", path]);
  if (r.code !== 0 || !r.stdout.includes("n_settings=")) return toast((r.stdout + r.stderr).replace(/^E\t/, "").trim() || "Not a setup file");
  const kv = {}, set = [], ns = [], pf = [], rm = [], fz = [], sl = [];
  let dns = {};
  for (const l of r.stdout.split("\n")) {
    const p = l.split("|");
    if (p[0] === "S") set.push([p[1], p[2]]);
    else if (p[0] === "D") dns[p[1]] = p[2];
    else if (p[0] === "N") ns.push([p[1], p[2]]);
    else if (p[0] === "P") pf.push(p[2] || p[1]);
    else if (p[0] === "X") rm.push(p[1]);
    else if (p[0] === "F") fz.push(p[1]);
    else if (p[0] === "Z") sl.push(p[1]);
    else { const k = l.indexOf("="); if (k > 0) kv[l.slice(0, k)] = l.slice(k + 1).trim(); }
  }
  const here = rm.filter((p) => S.apps.get(p)?.status === "active" && !S.apps.get(p).prot).length;
  const nsHere = ns.filter(([p]) => S.apps.has(p)).length;
  const dnsTxt = dns.mode === "hostname" && dns.host && dns.host !== "null" ? dns.host : "Automatic";
  const val = (k, v) => (k === "mode" ? (v === "disable" ? "disable only" : "uninstall") : k === "rom" ? v : /^(ns_start|ns_end)$/.test(k) ? v.replace(/^(\d\d)(\d\d)$/, "$1:$2") : k === "ns_lowbat" ? v + "%" : k === "dpi_sw" ? v + " dp" : k === "sl_delay" ? v + " min" : v === "1" ? "on" : v === "0" ? "off" : v);
  const sec = (id, title, sub, n) => `<label class="setup-sec"><input type="checkbox" data-sec="${id}" ${n ? "checked" : "disabled"} />
      <span><b>${title}</b><small>${sub}</small></span></label>`;
  const other = kv.device && kv.device !== kv.this_device;
  const otherRom = kv.rom && kv.rom !== kv.this_rom;
  const body = document.createElement("div");
  body.innerHTML = `<p class="muted">Made on <b>${esc(kv.device || "?")}</b> (${esc({ cn: "COS CN", glo: "COS GLO" }[kv.rom] || kv.rom || "?")}) · ${esc((kv.created || "").replace("T", " ").slice(0, 16))} · v${esc(kv.app_version || "?")}</p>
    ${other || otherRom ? `<div class="warn caution">${other ? "This file is from another phone. " : ""}${otherRom ? "It was made on a different ROM catalog. " : ""}Apps that aren't on this phone are skipped.</div>` : ""}
    ${sec("settings", `Settings (${set.length})`, set.map(([k, v]) => `${esc(SETUP_LABELS[k] || k)}: ${esc(val(k, v))}`).join(" · ") || "none", set.length)}
    ${sec("dns", "Private DNS", esc(dnsTxt), Object.keys(dns).length)}
    ${sec("profiles", `Profiles (${pf.length})`, pf.map(esc).join(", ") || "none", pf.length)}
    ${sec("nosleep", `No Sleep apps (${ns.length})`, `${nsHere} on this phone`, ns.length)}
    ${sl.length ? sec("sleep", `Sleep list (${sl.length})`, `${sl.filter((p) => S.apps.has(p)).length} on this phone`, sl.length) : ""}
    ${fz.length ? sec("frozen", `Frozen apps (${fz.length})`, `${fz.filter((p) => S.apps.get(p)?.status === "active").length} still to freeze on this phone`, fz.length) : ""}
    ${sec("removed", `Removed apps (${rm.length})`, `${here} still to remove on this phone · method: ${S.info.mode === "disable" ? "disable only" : "uninstall → disable"}`, rm.length)}`;
  modal({
    title: "Import setup",
    body,
    buttons: [
      { label: "Cancel" },
      { label: "Import", cls: "primary", onClick: async () => {
        const only = [...body.querySelectorAll("input[data-sec]:checked")].map((c) => c.dataset.sec);
        if (!only.length) return toast("Nothing selected");
        await runJob("Import setup", ["setup-import", path, "--only", only.join(",")]);
        await refreshPending();
        if (pendingList().length) askReboot("Reboot required", "Some imported settings take effect after a reboot.");
      } },
    ],
  });
}


// ------------------------------------------------------------------ Google apps the AI features need
const AI_REQ = [
  { k: "gms", pkg: "com.google.android.gms", name: "Google Play services", why: "Required" },
  { k: "gsa", pkg: "com.google.android.googlequicksearchbox", name: "Google app", why: "Required: runs Gemini and Circle to Search" },
  { k: "gemini", pkg: "com.google.android.apps.bard", name: "Gemini", why: "For Gemini. Without it, Google Assistant opens" },
  { k: "store", pkg: "com.android.vending", name: "Play Store", why: "To install the apps above" },
];
const DEF_REQ = [
  { k: "dialer", pkg: "com.google.android.dialer", name: "Google Phone", why: "Phone app" },
  { k: "messages", pkg: "com.google.android.apps.messaging", name: "Google Messages", why: "SMS app" },
];
const REQ_TXT = { ok: "✅ Installed", missing: "Not installed", uninstalled: "Removed", disabled: "Disabled", suspended: "Paused" };
const reqOk = (k) => S.info["req_" + k] === "ok";
function reqRow(r) {
  const st = S.info["req_" + r.k] || "?";
  const mine = S.info[`req_${r.k}_mine`] === "1";
  const btn = st === "ok" ? "" : st === "missing"
    ? `<button class="btn sm primary" data-req-store="${r.pkg}">Install</button>`
    : `<button class="btn sm primary" data-req-fix="${r.pkg}">${st === "disabled" ? "Enable" : "Restore"}</button>`;
  return `<div class="reqrow"><span><b>${r.name}</b><small>${r.why}${mine && st !== "ok" ? " · removed by OP Debloater" : ""}</small></span>
    <span class="st ${st === "ok" ? "ok" : "bad"}">${REQ_TXT[st] || st}</span>${btn}</div>`;
}
function renderReq() {
  const show = AI_REQ.filter((r) => r.k !== "store" || !reqOk("store"));
  $("#aiReq").innerHTML = show.map(reqRow).join("");
}
async function refreshReq() {
  const r = await eng(["ai", "req"]);
  for (const l of r.stdout.split("\n")) { const k = l.indexOf("="); if (k > 0) S.info[l.slice(0, k)] = l.slice(k + 1).trim(); }
  S.info.ai_gsa = reqOk("gsa") ? "1" : "0";
  renderTools();
}
async function reqAction(el) {
  const fix = el.dataset.reqFix, store = el.dataset.reqStore;
  if (!fix && !store) return false;
  el.disabled = true;
  const r = await eng(["ai", fix ? "fix" : "store", fix || store]);
  if (store) {
    toast(r.stdout.includes("OK") ? "Install it from the store, then come back here" : "Couldn't open the store");
    // re-check when the user returns from the store
    const back = () => { if (document.visibilityState === "visible") { document.removeEventListener("visibilitychange", back); refreshReq(); } };
    document.addEventListener("visibilitychange", back);
  } else toast(r.stdout.includes("OK") ? "Restored" : "Couldn't restore it");
  await refreshReq();
  return true;
}
// shown when a feature is turned on but apps it needs aren't ready
function needAppsDialog(feature, keys) {
  const body = document.createElement("div");
  body.innerHTML = `<p>${feature} needs these Google apps. Install or restore them, then turn it on again.</p>
    <div class="reqlist">${AI_REQ.filter((r) => keys.includes(r.k)).map(reqRow).join("")}</div>`;
  body.onclick = async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    await reqAction(b);
    body.querySelector(".reqlist").innerHTML = AI_REQ.filter((r) => keys.includes(r.k)).map(reqRow).join("");
  };
  modal({ title: "Install the required apps first", body });
}

// ------------------------------------------------------------------ tools
function renderTools() {
  const i = S.info;
  for (const r of $$('input[name="mode"]')) r.checked = r.value === (i.mode || "uninstall");
  for (const c of $$("[data-conf]")) c.checked = i[c.dataset.conf] === "1";
  const host = i.dns_host && i.dns_host !== "null" ? i.dns_host : "";
  const mode = !i.dns_mode || i.dns_mode === "null" || i.dns_mode === "opportunistic" ? "Automatic" : i.dns_mode === "off" ? "Off" : host;
  $("#dnsNow").textContent = `Current: ${mode}`;
  const gOn = i.gms_unlock === "1", gR = i.gms_restricted, gM = Number(i.gms_mounted) || 0;
  $("#gmsOn").checked = gOn;
  $("#gmsState").textContent =
    gOn && isPending("gms_unlock") ? "Turned on. Reboot required."
    : gOn && gR === "0" ? `Restriction removed${gM ? ` (${gM} system file${gM > 1 ? "s" : ""} patched)` : ""}. Google Play services runs normally.`
    : gOn ? "Turned on. Reboot required."
    : gR === "1" ? "Restriction is active on this phone."
    : isPending("gms_unlock") ? "Turned off. Reboot required to restore the original files."
    : gR === "0" ? "This phone isn't restricted (Global ROM), so there's nothing to remove."
    : "Status unknown.";
  // live from the No Sleep list, so removing it on the No Sleep tab turns this off too
  const pushOn = S.ns?.apps ? S.ns.apps.some((a) => a.pkg === "com.google.android.gms" && a.mode === "agg") : i.push === "1";
  $("#pushOn").checked = pushOn;
  $("#pushOn").disabled = i.push_avail !== "1" && !pushOn;
  $("#netOn").checked = i.net_global === "1";
  const cnRom = i.catalog_auto === "cn";
  const offCount = [gOn, pushOn, i.net_global === "1"].filter((x) => !x).length;
  $("#cnHint").hidden = !(cnRom && offCount);
  $("#cnHint").textContent = i.converted === "1"
    ? "This Global phone runs the China ROM. The tools below bring back the Google behaviour of the Global ROM."
    : "China ROM detected. Turn these on if you use Google apps outside China.";
  // Google Phone and Messages
  const defOk = S.info.req_dialer === "ok" || S.info.req_messages === "ok";
  $("#defOn").checked = S.info.google_defaults === "1";
  $("#defReq").innerHTML = DEF_REQ.filter((r) => S.info["req_" + r.k] !== "ok" || S.info.google_defaults === "1")
    .map((r) => {
      const st = S.info["req_" + r.k] || "?";
      const holder = r.k === "dialer" ? S.info.def_dialer : S.info.def_sms;
      const isDef = holder === r.pkg;
      const txt = st === "ok" ? (isDef ? "✅ Default" : "Installed") : REQ_TXT[st] || st;
      const btn = st === "ok" ? "" : st === "missing" ? `<button class="btn sm primary" data-req-store="${r.pkg}">Install</button>`
        : `<button class="btn sm primary" data-req-fix="${r.pkg}">${st === "disabled" ? "Enable" : "Restore"}</button>`;
      return `<div class="reqrow"><span><b>${r.name}</b><small>${r.why}</small></span><span class="st ${st === "ok" ? "ok" : "bad"}">${txt}</span>${btn}</div>`;
    }).join("");
  void defOk;
  // AI and gestures
  renderReq();
  const aiP = i.ai_power === "1", gsa = reqOk("gsa") && reqOk("gms"), breeno = Number(i.ai_breeno) || 0;
  $("#aiPower").checked = aiP;
  $("#aiPowerState").classList.toggle("req", isPending("ai_power"));
  $("#gmsState").classList.toggle("req", isPending("gms_unlock"));
  $("#aiPowerState").textContent =
    !gsa ? (aiP ? "⛔ A required Google app is missing. Install or restore it above." : "Needs Google Play services and the Google app (see above).")
    : isPending("ai_power") ? (aiP ? "Turned on. Reboot required." : "Turned off. Reboot required to bring Breeno back.")
    : aiP && Number(i.ai_fail) > 0 ? "⛔ This ROM's feature file couldn't be patched. Send the log."
    : aiP && i.ai_assistant === "1" ? (reqOk("gemini") ? "✅ Holding power opens Gemini." : "✅ Holding power opens Google Assistant. Install Gemini (above) to get Gemini.")
    : aiP ? "⛔ Gemini isn't the default assistant. Turn this off and on again."
    : breeno ? "Off. Holding power opens Breeno."
    : "Off. Holding power opens the default assistant or the power menu.";
  const ctsN = i.ai_cts_native === "1";
  const ctsApps = reqOk("gsa") && reqOk("gms");
  $("#aiCts").checked = ctsN && ctsApps && i.ai_navi !== "0";
  $("#aiCts").disabled = !ctsN;
  $("#aiCtsState").textContent = ctsN && !ctsApps
    ? "Needs Google Play services and the Google app (see above)."
    : ctsN
    ? (i.ai_navi === "0" ? "Off." : "✅ On. Long-press the gesture bar.")
    : i.ai_area === "domestic"
      ? "Not available on the China system build: ColorOS uses this gesture for its own screen recognition."
      : "This ROM doesn't include Circle to Search.";
  if (!isOplus()) {   // these change ColorOS itself: shown, but locked on other phones
    for (const id of ["#aiPower", "#aiCts", "#gmsOn"]) { $(id).checked = false; $(id).disabled = true; }
    for (const id of ["#aiPowerState", "#aiCtsState", "#gmsState"]) $(id).textContent = "Not available on this phone.";
    $("#aiReq").innerHTML = "";
  }
  renderDisplay();
  const last = Number(i.dexopt_last) || 0, secs = Number(i.dexopt_secs) || 0;
  $("#dexoptLast").textContent = (i.optimised === "1" ? "✅ This system build is optimised. "
    : i.auto_dexopt === "1" ? "⏳ Not optimised on this build yet: runs automatically the next time the phone charges with the screen off. "
    : "⛔ Not run on this system build yet. ")
    + (last ? `Last run: ${new Date(last * 1000).toLocaleString()} · took ${Math.floor(secs / 60)}m ${String(secs % 60).padStart(2, "0")}s` : "");
}

// ------------------------------------------------------------------ display and animation
function renderDisplay() {
  const i = S.info, now = Number(i.dpi_sw_now) || 0, def = Number(i.dpi_sw_def) || 0, saved = Number(i.dpi_sw) || 0;
  const keep = i.dpi_keep === "1";
  $("#dpiNow").textContent = now ? `Now ${now} dp${now === def ? " (default)" : ` · default ${def} dp`}` : "Could not read the display size.";
  if (document.activeElement !== $("#dpiSw")) $("#dpiSw").value = now || "";
  for (const id of ["#dpiSw", "#btnDpi", "#btnDpiReset"]) $(id).disabled = !now;
  $("#dpiKeep").checked = keep;
  $("#dpiKeep").disabled = !now && !keep;
  const diff = keep && now && saved && now !== saved;
  $("#dpiFix").hidden = !diff;
  $("#btnDpiSaved").textContent = `Use ${saved} dp`;
  $("#btnDpiCur").textContent = `Keep ${now} dp`;
  $("#dpiState").textContent = diff ? `${saved} dp is saved for the next restart, but the display is at ${now} dp now.`
    : keep ? `✅ ${saved} dp is kept after a restart.` : "";
  $("#animFast").checked = i.anim_fast === "1";
  const a = (i.anim_now || "").trim().split(/\s+/).filter(Boolean);
  const same = a.every((x) => Number(x) === Number(a[0]));
  $("#animState").textContent = !a.length ? "" : `Scales now: ${same ? a[0] + "x" : a.map((x) => x + "x").join(" / ") + " (window / transition / animator)"}`;
}
async function displayCmd(args, okMsg) {
  if (args[0] !== "anim") rememberView();
  const r = await eng(["display", ...args]);
  const ok = r.stdout.includes("OK");
  const st = await eng(["display", "status"]);
  for (const l of st.stdout.split("\n")) { const k = l.indexOf("="); if (k > 0) S.info[l.slice(0, k)] = l.slice(k + 1).trim(); }
  renderDisplay();
  toast(ok ? okMsg : (r.stdout + r.stderr).replace(/^E\t|^\[!\]\s*/m, "").trim() || "Could not change setting");
  return ok;
}
function wireDisplay() {
  $("#btnDpi").onclick = () => {
    const v = Number($("#dpiSw").value);
    if (!Number.isInteger(v) || v < 320 || v > 900) return toast("Enter a number from 320 to 900");
    $("#dpiSw").blur();
    displayCmd(["sw", String(v)], S.info.dpi_keep === "1" ? `${v} dp set and saved` : `${v} dp set. Turn on Preserve DPI to keep it after a restart`);
  };
  $("#btnDpiReset").onclick = () => displayCmd(["reset"], "Default display size");
  $("#dpiKeep").onchange = (e) => displayCmd(["keep", e.target.checked ? "on" : "off"], e.target.checked ? "The current size is kept after a restart" : "Preserve DPI off");
  $("#btnDpiSaved").onclick = () => displayCmd(["apply"], "Saved size applied");
  $("#btnDpiCur").onclick = () => displayCmd(["keep", "on"], "Current size saved");
  $("#animFast").onchange = (e) => displayCmd(["anim", e.target.checked ? "on" : "off"], e.target.checked ? "Animations at 0.5x" : "Previous animation scales restored");
}

// ------------------------------------------------------------------ wiring
function wire() {
  $("#tabbar").onclick = (e) => { const b = e.target.closest("button[data-tab]"); if (b) go(b.dataset.tab); };
  $("#btnRefresh").onclick = () => reload().then((ok) => ok && toast("Refreshed"));

  // home
  $$(".srow[data-goto-tab]").forEach((b) => (b.onclick = () => go(b.dataset.gotoTab)));
  $$(".stat[data-goto]").forEach((b) => (b.onclick = () => {
    S.f.state = b.dataset.filter; $("#fState").value = S.f.state; S.f.profile = null; go("apps");
  }));
  $$(".qa-btn").forEach((b) => (b.onclick = () => {
    const a = b.dataset.action;
    if (a === "review-rec") {
      const p = S.profiles.find((x) => x.id === "rec");
      if (p) { setProfileFilter(p, true); toast("Review the selection, then tap Remove"); }
      else { go("profiles"); toast("No confirmed list for this phone yet"); }
    } else if (a === "reapply") runJob("Re-apply after OTA", ["reapply"]);
    else if (a === "undo") {
      const last = [...S.ops].reverse().find((o) => o.action === "remove");
      if (!last) return toast("Nothing to undo");
      modal({ title: "Undo last removal?", body: `<p>Restores apps from “${esc(last.label)}”.</p>`, buttons: [{ label: "Cancel" }, { label: "Undo", cls: "primary", onClick: () => runJob("Undo", ["undo"]) }] });
    } else if (a === "restore-all") {
      const mine = [...S.apps.values()].filter((x) => x.mine || x.status === "frozen").map((x) => x.pkg);
      if (!mine.length) return toast("Nothing to restore");
      modal({ title: "Restore everything?", body: `<p>All <b>${mine.length}</b> removed or frozen apps will be reinstalled / enabled.</p>`, buttons: [{ label: "Cancel" }, { label: "Restore all", cls: "primary", onClick: () => runJob("Restore everything", ["restore", "--all", "--label", "Restore all"]) }] });
    }
  }));

  // apps filters
  let qT;
  $("#q").oninput = (e) => { clearTimeout(qT); qT = setTimeout(() => { S.f.q = e.target.value; renderList(true); }, 120); };
  $("#segType").onclick = (e) => {
    const b = e.target.closest("button"); if (!b) return;
    $$("#segType button").forEach((x) => x.classList.toggle("on", x === b));
    S.f.type = b.dataset.v; renderList(true);
  };
  $("#fState").onchange = (e) => { S.f.state = e.target.value; renderList(true); };
  $("#fKnown").onchange = (e) => { S.f.known = e.target.checked; renderList(true); };
  $("#fSort").onchange = (e) => { S.f.sort = e.target.value; renderList(true); };
  $("#profChipX").onclick = () => { S.f.profile = null; renderList(true); };
  $("#selVisible").onclick = () => {
    for (const a of S.list) if (!a.prot || a.status !== "active") S.selected.add(a.pkg);
    renderList(true); updateSelBar();
  };
  $("#selClear").onclick = () => { S.selected.clear(); renderList(true); updateSelBar(); };
  $("#appList").onclick = (e) => { const row = e.target.closest(".app-row"); if (row) toggleSel(row.dataset.p, row); };

  const io = new IntersectionObserver((ents) => {
    if (ents.some((x) => x.isIntersecting) && S.view === "apps" && S.rendered < S.list.length) renderList(false);
  }, { rootMargin: "600px" });
  io.observe($("#listSentinel"));

  // selection bar
  $("#btnSelRemove").onclick = () => confirmRemove([...S.selected]);
  $("#btnSelRestore").onclick = () => {
    const off = [...S.selected].map((p) => S.apps.get(p)).filter((a) => a && isOff(a));
    if (off.length && off.every((a) => a.status === "frozen")) unfreeze(off.map((a) => a.pkg)); else confirmRestore([...S.selected]);
  };
  $("#btnSelFreeze").onclick = () => confirmFreeze([...S.selected]);
  $("#frzList").onclick = (e) => { const b = e.target.closest("[data-unfreeze]"); if (b) unfreeze([b.dataset.unfreeze]); };
  $("#btnUnfreezeAll").onclick = () => unfreeze([...S.apps.values()].filter((a) => a.status === "frozen").map((a) => a.pkg));
  $("#btnSelMore").onclick = () => modal({
    title: `${S.selected.size} selected`,
    body: `<p class="muted">More actions for the current selection.</p>`,
    buttons: [
      { label: "Clear selection", onClick: () => { S.selected.clear(); renderList(true); updateSelBar(); } },
      { label: "Export", onClick: async () => showExportResult(await eng(["export", "--label", "selection", ...S.selected])) },
      { label: "Keep awake (No Sleep)", onClick: () => nsAddDialog([...S.selected]) },
      { label: "Stop when the screen is off (Sleep list)", onClick: () => nsAddDialog([...S.selected], true) },
      { label: "Save as profile", cls: "primary", onClick: () => saveProfileDialog([...S.selected]) },
    ],
  });

  // profiles
  $("#profList").onclick = (e) => {
    const b = e.target.closest("[data-pa]"); if (!b) return;
    const p = S.profiles[+b.closest(".prof").dataset.i];
    if (p) profileAction(p, b.dataset.pa);
  };
  $("#btnSaveProfile").onclick = () => saveProfileDialog([...S.selected]);

  // catalog switch
  $("#segRom").onclick = async (e) => {
    const b = e.target.closest("button"); if (!b || b.classList.contains("on")) return;
    const r = await eng(["config", "set", "rom", b.dataset.v]);
    if (!r.stdout.includes("OK")) return toast("Could not change catalog");
    S.f.profile = null;
    await reload();
    renderProfiles();
    toast(`Catalog: ${S.info.catalog === "cn" ? "COS CN" : "COS GLO"}`);
  };

  wireDisplay();
  wireHealth();
  wireShare();

  // no sleep
  wireNoSleep();

  // backup
  $("#btnExportMine").onclick = async () => showExportResult(await eng(["export"]));
  $("#btnExportSel").onclick = async () => {
    if (!S.selected.size) return toast("Select apps in the Apps tab first");
    showExportResult(await eng(["export", "--label", "selection", ...S.selected]));
  };
  $("#btnBatApps").onclick = batApps;
  $("#btnWhy").onclick = nsWhy;
  $("#batLog").onchange = async (e) => {
    const r = await eng(["config", "set", "batt_log", e.target.checked ? "1" : "0"]);
    if (!r.stdout.includes("OK")) { e.target.checked = !e.target.checked; return toast("Could not change setting"); }
    toast(e.target.checked ? "Battery logger on" : "Battery logger off");
    batLoad();
  };
  $("#btnBatClear").onclick = () => modal({
    title: "Clear battery history",
    body: "<p>Deletes the logged charges, discharges and daily health snapshots. The fuel-gauge readings aren't affected.</p>",
    buttons: [{ label: "Cancel" }, { label: "Clear", cls: "danger", onClick: async () => { await eng(["battery", "clear"]); toast("Battery history cleared"); batLoad(); } }],
  });
  $("#btnCatCheck").onclick = () => checkCatalog(true);
  $("#btnCatReset").onclick = async () => {
    const r = await eng(["catalog-reset"]);
    if (r.stdout.includes("OK")) { toast("Using the catalog bundled with the module"); await reload(false); }
  };
  $("#a11yList").onchange = async (e) => {
    const c = e.target.closest("input[data-a11y]"); if (!c) return;
    const a = S.a11y[+c.dataset.a11y];
    c.disabled = true;
    const r = await eng(["nosleep", "a11y", c.checked ? "keep" : "unkeep", a.comp]);
    c.disabled = false;
    if (!r.stdout.includes("OK")) { c.checked = !c.checked; return toast("Could not change setting"); }
    toast(c.checked ? `${nsLabel(a.pkg)} is kept on` : `${nsLabel(a.pkg)} no longer kept on`);
    await a11yRefresh();
    nsRefresh();
  };
  $("#btnSetupExport").onclick = async () => {
    const r = await eng(["setup-export"]);
    const files = r.stdout.split("\n").filter((l) => l.startsWith("FILE ")).map((l) => l.slice(5));
    const box = $("#setupResult");
    box.hidden = false;
    if (!files.length) { box.textContent = (r.stdout + r.stderr).replace(/^E\t/, "").trim() || "Export failed"; return; }
    const c = Object.fromEntries(((r.stdout.match(/COUNT (.*)/) || [])[1] || "").split(" ").map((x) => x.split("=")));
    box.innerHTML = `Saved ${c.settings || 0} settings, ${c.removed || 0} removed apps, ${c.nosleep || 0} No Sleep apps and ${c.profiles || 0} profiles:<br/>${files.map((f) => `<code>${esc(f)}</code>`).join("<br/>")}`;
    toast("Setup exported");
  };
  $("#setupPick").onchange = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    e.target.value = "";
    const rd = new FileReader();
    rd.onload = async () => {
      let j;
      try { j = JSON.parse(String(rd.result || "")); } catch { return toast("Not a valid JSON file"); }
      if (j?.format !== "op-debloat-setup") return toast("Not an OP Debloater setup file. For app lists use Import below.");
      if (!(await putFile(SETUP_TMP, setupLayout(j)))) return toast("Could not read the file");
      showSetupPreview(SETUP_TMP);
    };
    rd.onerror = () => toast("Could not read file");
    rd.readAsText(f);
  };
  $("#btnScan").onclick = scanImports;
  $("#filePick").onchange = (e) => {
    const f = e.target.files?.[0]; if (!f) return;
    const rd = new FileReader();
    rd.onload = () => showImportPreview(parseText(String(rd.result || "")), f.name);
    rd.onerror = () => toast("Could not read file");
    rd.readAsText(f);
    e.target.value = "";
  };
  $("#btnParsePaste").onclick = () => showImportPreview(parseText($("#pasteBox").value), "pasted list");

  // tools
  $$('input[name="mode"]').forEach((r) => (r.onchange = async () => {
    const res = await eng(["config", "set", "mode", r.value]);
    if (res.stdout.includes("OK")) { S.info.mode = r.value; renderHeader(); toast("Mode: " + (r.value === "disable" ? "disable only" : "uninstall → disable")); }
    else toast("Could not save setting");
  }));
  $$("[data-conf]").forEach((c) => (c.onchange = async () => {
    const res = await eng(["config", "set", c.dataset.conf, c.checked ? "1" : "0"]);
    if (res.stdout.includes("OK")) { S.info[c.dataset.conf] = c.checked ? "1" : "0"; toast("Saved"); renderTools(); }
    else { c.checked = !c.checked; toast("Could not save setting"); }
  }));
  $("#dnsSel").onchange = (e) => ($("#dnsCustom").hidden = e.target.value !== "custom");
  $("#btnDns").onclick = async () => {
    let v = $("#dnsSel").value;
    if (v === "custom") {
      v = $("#dnsCustom").value.trim();
      if (!/^[A-Za-z0-9][A-Za-z0-9.-]*\.[A-Za-z]{2,}$/.test(v)) return toast("Enter a valid DNS hostname");
    }
    const r = await eng(["dns", v]);
    toast((r.stdout || r.stderr).replace(/^E\t/, "").trim() || "Done");
    const g = await eng(["dns", "get"]);
    const mm = g.stdout.match(/mode=(.*)/), hh = g.stdout.match(/host=(.*)/);
    S.info.dns_mode = mm?.[1]?.trim(); S.info.dns_host = hh?.[1]?.trim();
    renderTools();
  };
  $("#gmsOn").onchange = async (e) => {
    const on = e.target.checked;
    const r = await eng(["gms", on ? "on" : "off"]);
    if (!r.stdout.includes("OK")) { e.target.checked = !on; return toast("Could not save setting"); }
    S.info.gms_unlock = on ? "1" : "0";
    await refreshPending();
    renderTools();
    askReboot(on ? "Remove CN GMS restrictions" : "Restore CN GMS restrictions",
      on ? "The restriction flags are hidden from the next boot." : "The original system files come back on the next boot.");
  };
  $("#btnReboot").onclick = () => askReboot("Reboot required",
    "These settings take effect after a reboot: " + pendingList().map((k) => PENDING_NAMES[k] || k).join(", ") + ".");
  $("#pushOn").onchange = async (e) => {
    const on = e.target.checked;
    e.target.disabled = true;
    const r = await eng(["push", on ? "on" : "off"]);
    e.target.disabled = false;
    if (!r.stdout.includes("OK")) { e.target.checked = !on; return toast((r.stdout || "").replace(/^E\s*/, "").trim() || "Could not change setting"); }
    S.info.push = on ? "1" : "0";
    toast(on ? "Google Play services kept awake 24/7" : "Google Play services back to normal");
    await nsRefresh();
    renderTools();
  };
  $("#netOn").onchange = async (e) => {
    const on = e.target.checked;
    const r = await eng(["net", on ? "on" : "off"]);
    if (!r.stdout.includes("OK")) { e.target.checked = !on; return toast("Could not change setting"); }
    S.info.net_global = on ? "1" : "0";
    toast(on ? "Using global connection check and time servers" : "Original servers restored");
    renderTools();
  };
  $("#aiReq").onclick = (e) => { const b = e.target.closest("button"); if (b) reqAction(b); };
  $("#defReq").onclick = async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    await reqAction(b);
    const r = await eng(["defaults", "status"]);
    for (const l of r.stdout.split("\n")) { const k = l.indexOf("="); if (k > 0) S.info[l.slice(0, k)] = l.slice(k + 1).trim(); }
    renderTools();
  };
  $("#defOn").onchange = async (e) => {
    const on = e.target.checked;
    const r = await eng(["defaults", on ? "on" : "off"]);
    if (r.stdout.includes("E NEED")) { e.target.checked = false; return toast("Install Google Phone or Google Messages first (listed below)"); }
    if (!r.stdout.includes("OK")) { e.target.checked = !on; return toast("Could not change setting"); }
    const st = await eng(["defaults", "status"]);
    for (const l of st.stdout.split("\n")) { const k = l.indexOf("="); if (k > 0) S.info[l.slice(0, k)] = l.slice(k + 1).trim(); }
    toast(on ? "Google Phone and Messages are now the defaults" : "Previous default apps restored");
    renderTools();
  };
  $("#trialList").onclick = async (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const t = S.trials[+(b.dataset.trialRestore ?? b.dataset.trialEnd)];
    if (!t) return;
    if (b.dataset.trialRestore != null) return confirmRestore([t.pkg], "Restore app on trial");
    modal({
      title: "Finish trial now",
      body: `<p>${esc(S.apps.get(t.pkg) ? label(S.apps.get(t.pkg)) : t.pkg)} will be uninstalled for user 0 now. It can still be restored later.</p>`,
      buttons: [{ label: "Cancel" }, { label: "Remove now", cls: "danger", onClick: () => runJob("Finish trial", ["trial-end", t.pkg]) }],
    });
  };
  $("#aiPower").onchange = async (e) => {
    const on = e.target.checked;
    e.target.disabled = true;
    const r = await eng(["ai", "power", on ? "on" : "off"]);
    e.target.disabled = false;
    if (r.stdout.includes("E NEED")) { e.target.checked = false; await refreshReq(); return needAppsDialog("Hold power for Gemini", ["gms", "gsa", "gemini"]); }
    if (!r.stdout.includes("OK")) { e.target.checked = !on; return toast((r.stdout || "").replace(/^E\s*/, "").trim() || "Could not change setting"); }
    S.info.ai_power = on ? "1" : "0";
    if (on) S.info.ai_assistant = "1";
    await refreshPending();
    renderTools();
    askReboot(on ? "Hold power for Gemini" : "Hold power for Gemini off",
      on ? (reqOk("gemini") ? "Gemini is now the default assistant. The power key switches from Breeno to Gemini after a reboot."
            : "The Google app is now the default assistant. The power key switches from Breeno to it after a reboot. Install Gemini to get Gemini instead of Google Assistant.")
         : "Your original assistant is back. The power key returns to Breeno after a reboot.");
  };
  $("#aiCts").onchange = async (e) => {
    const on = e.target.checked;
    const r = await eng(["ai", "cts", on ? "on" : "off"]);
    if (r.stdout.includes("E NEED")) { e.target.checked = false; await refreshReq(); return needAppsDialog("Circle to Search", ["gms", "gsa"]); }
    if (!r.stdout.includes("OK")) { e.target.checked = !on; return toast("Could not change setting"); }
    S.info.ai_cts = on ? "1" : "0";
    S.info.ai_navi = on ? "1" : "0";
    toast(on ? "Circle to Search on" : "Circle to Search off");
    renderTools();
  };
  $("#btnDexopt").onclick = async () => {
    const r = await exec(`cat /sys/class/power_supply/battery/status /sys/class/power_supply/battery/capacity 2>/dev/null`);
    const [status = "", cap = "100"] = r.stdout.trim().split(/\s+/);
    const charging = /Charging|Full/.test(status);
    const go = () => runDexopt(!charging);
    if (charging) return go();
    if (Number(cap) < 15) return toast("Battery below 15%. Charge the phone first.");
    modal({
      title: "Not charging",
      body: `<p>Optimising takes 5–15 minutes and uses a fair amount of battery (now ${esc(cap)}%). Best done on the charger.</p>`,
      buttons: [{ label: "Cancel" }, { label: "Run anyway", cls: "primary", onClick: go }],
    });
  };
  $("#btnLog").onclick = async () => {
    const r = await eng(["log", "300"]);
    const box = $("#logBox");
    box.hidden = false;
    box.textContent = r.stdout.trim() || "(log is empty)";
    box.scrollTop = box.scrollHeight;
  };
  $("#btnCopyLog").onclick = async () => {
    const r = await eng(["log", "300"]);
    try { await navigator.clipboard.writeText(r.stdout); toast("Copied"); }
    catch {
      const ta = document.createElement("textarea"); ta.value = r.stdout; document.body.append(ta); ta.select();
      try { document.execCommand("copy"); toast("Copied"); } catch { toast("Copy failed"); }
      ta.remove();
    }
  };
}

// ------------------------------------------------------------------ No Sleep
const NS_SUGGEST = [
  "com.whatsapp", "com.whatsapp.w4b", "org.telegram.messenger", "org.thunderdog.challegram", "org.thoughtcrime.securesms",
  "com.discord", "com.facebook.orca", "com.instagram.android", "com.viber.voip", "com.tencent.mm", "com.tencent.mobileqq",
  "com.google.android.gm", "com.microsoft.office.outlook", "com.microsoft.teams", "com.Slack", "com.google.android.apps.messaging",
  "io.homeassistant.companion.android", "io.heckel.ntfy", "com.tailscale.ipn", "com.google.android.gms",
];
const KNOWN_NAMES = {
  "com.whatsapp": "WhatsApp", "com.whatsapp.w4b": "WhatsApp Business", "org.telegram.messenger": "Telegram",
  "org.thunderdog.challegram": "Telegram X", "org.thoughtcrime.securesms": "Signal", "com.discord": "Discord",
  "com.facebook.orca": "Messenger", "com.instagram.android": "Instagram", "com.viber.voip": "Viber", "com.tencent.mm": "WeChat",
  "com.tencent.mobileqq": "QQ", "com.google.android.gm": "Gmail", "com.microsoft.office.outlook": "Outlook",
  "com.microsoft.teams": "Teams", "com.Slack": "Slack", "com.google.android.apps.messaging": "Google Messages",
  "io.homeassistant.companion.android": "Home Assistant", "io.heckel.ntfy": "ntfy", "com.tailscale.ipn": "Tailscale",
  "com.google.android.gms": "Google Play services",
};
const NS_PHASE = {
  day: ["Daytime: apps are kept awake", "Optimised and Aggressive apps are running"],
  charging: ["Bedtime, but charging", "Optimised apps stay awake while on the charger"],
  bedtime: ["Bedtime: saving battery", "Optimised apps sleep normally · Aggressive apps stay awake"],
  lowbat: ["Battery low: Optimised paused", "Aggressive apps stay awake · resumes when charged"],
  off: ["No Sleep is off", "All apps use the phone's normal battery rules"],
};
const hhmm = (v) => { v = String(v || "").padStart(4, "0"); return `${v.slice(0, 2)}:${v.slice(2, 4)}`; };
const mins = (v) => { v = String(v || "0").padStart(4, "0"); return Number(v.slice(0, 2)) * 60 + Number(v.slice(2, 4)); };

function applyNs(lines) {
  const st = {}, apps = [], sleep = [];
  for (const l of lines) {
    const f = l.split("|");
    if (f[0] === "S") { const i = f[1].indexOf("="); st[f[1].slice(0, i)] = f[1].slice(i + 1); }
    else if (f[0] === "N") apps.push({ pkg: f[1], mode: f[2], applied: f[3] === "1", running: f[4] === "1", frozen: f[5] === "1", revived: Number(f[6]) || 0, how: f[7] || "", needsOpen: f[8] === "1" });
    else if (f[0] === "Z") sleep.push({ pkg: f[1], running: f[2] === "1", last: Number(f[3]) || 0 });
  }
  S.ns = { st, apps, sleep, set: new Set(apps.map((a) => a.pkg)) };
}

async function nsRefresh() {
  const r = await eng(["nosleep", "webdump"]);
  if (!r.stdout.includes("S|")) return;
  applyNs(r.stdout.split("\n").map((x) => x.trim()).filter(Boolean));
  if (S.view === "nosleep") renderNoSleep();
  renderStatus();
}

function nsPoll(on) {
  clearInterval(nsPoll._t);
  if (on) nsPoll._t = setInterval(() => { if (!document.hidden && $("#modal").hidden) nsRefresh(); }, 15000);
}

function nsLabel(p) {
  const a = S.apps.get(p);
  return S.labels[p] || (a ? label(a) : KNOWN_NAMES[p] || p.split(".").pop());
}

function renderNoSleep() {
  renderCost();
  renderA11y();
  const st = S.ns.st;
  const on = st.on !== "0";
  const [t1, t2] = NS_PHASE[st.phase] || NS_PHASE.off;
  $("#nsPhase").textContent = t1;
  const bat = st.battery ? ` · Battery ${st.battery}%${st.charging === "1" ? " ⚡" : ""}` : "";
  const watcher = S.ns.apps.length ? (st.daemon === "1" ? " · watcher running" : " · watcher stopped") : "";
  $("#nsPhaseSub").textContent = `${t2}${bat}${watcher}`;
  $("#nsOn").checked = on;

  // 24 h timeline: awake window + now marker
  const s = mins(st.start || "0700"), e = mins(st.end || "2200"), pct = (m) => (m / 1440) * 100;
  const d1 = $("#nsDay"), d2 = $("#nsDay2");
  if (s < e) { d1.style.left = pct(s) + "%"; d1.style.width = pct(e - s) + "%"; d2.style.width = "0"; }
  else { d1.style.left = pct(s) + "%"; d1.style.width = pct(1440 - s) + "%"; d2.style.left = "0"; d2.style.width = pct(e) + "%"; }
  $("#nsNow").style.left = pct(mins(st.now || "0")) + "%";

  if (document.activeElement !== $("#nsStart")) $("#nsStart").value = hhmm(st.start || "0700");
  if (document.activeElement !== $("#nsEnd")) $("#nsEnd").value = hhmm(st.end || "2200");
  $("[data-ns=ns_charge]").checked = st.charge !== "0";
  $("#nsLowbat").value = ["0", "10", "15", "20", "25", "30"].includes(st.lowbat) ? st.lowbat : "15";
  $("#nsLaunch").value = ["0", "1", "2"].includes(st.launch) ? st.launch : "1";

  $("#slDelay").value = ["1", "5", "15", "30", "60"].includes(st.sl_delay) ? st.sl_delay : "5";
  $("#slList").innerHTML = S.ns.sleep.map((x) => `<div class="reqrow"><span><b>${esc(nsLabel(x.pkg))}</b><small>${x.running ? "running now" : "not running"}${x.last ? ` · last stopped ${fmtAt(x.last)}` : ""}</small></span>
    <button class="btn sm" data-sl-del="${esc(x.pkg)}">Remove</button></div>`).join("") || `<div class="ns-empty">No apps yet. Good choices are shopping, social and game apps that you only need when you open them.</div>`;

  const box = $("#nsList");
  if (!S.ns.apps.length) {
    box.innerHTML = `<div class="ns-empty">No apps yet. Add messaging, mail or smart-home apps that must deliver notifications on time.</div>`;
    return;
  }
  box.innerHTML = S.ns.apps.map((a) => {
    const nm = nsLabel(a.pkg);
    const letter = esc(nm.charAt(0).toUpperCase());
    const icon = S.iconOK ? `<img loading="lazy" src="ksu://icon/${esc(a.pkg)}" alt="" onerror="this.replaceWith(document.createTextNode('${letter}'))"/>` : letter;
    const awake = a.applied && on;
    const tags = [
      `<span class="ns-tag ${awake ? "awake" : "asleep"}">${awake ? "awake" : "sleeping"}</span>`,
      `<span class="ns-tag">${a.running ? "running" : "not running"}</span>`,
      a.frozen ? `<span class="ns-tag frozen">frozen</span>` : "",
      a.how === "provider" || a.how === "boot" ? `<span class="ns-tag">starts silently</span>`
        : a.how === "launch" || a.needsOpen ? `<span class="ns-tag">${st.launch === "0" ? "can't auto-start" : st.launch === "2" ? "starts by opening" : "starts when screen off"}</span>` : "",
    ].join("");
    return `<div class="ns-row" data-p="${esc(a.pkg)}">
      <div class="ava">${icon}</div>
      <div class="app-txt"><div class="app-name">${esc(nm)}</div><div class="app-pkg">${esc(a.pkg)}</div><div class="ns-tags">${tags}</div></div>
      <div class="ns-ctrl">
        <div class="seg"><button data-m="opt" class="${a.mode === "opt" ? "on" : ""}">Optimised</button><button data-m="agg" class="${a.mode === "agg" ? "on agg" : ""}">Aggressive</button></div>
        <div class="ns-acts">${a.running ? "" : `<button data-a="start">Start now</button>`}<button data-a="settings">Battery settings</button><button data-a="remove">Remove</button></div>
      </div></div>`;
  }).join("");
}

// Close reasons, read from Android when asked for
const WHY = {
  swipe: ["Removed from recent apps", "Swiping an app away or tapping Clear all closes it. Lock it in the recent apps screen (long-press the card or open its menu, then Lock), so Clear all skips it."],
  memory: ["Low memory", "The phone needed memory for something else. Aggressive mode makes the app one of the last to be closed."],
  clean: ["Background cleanup", "The phone's cleaner closed it. Allow background activity for the app in its battery settings."],
  stopped: ["Force-stopped", "The system or the App info page stopped it completely. Allow background activity and auto-launch for the app in its battery settings."],
  usage: ["Used too much in the background", "Android closed it for using too much CPU or too many resources in the background."],
  freezer: ["Closed while frozen", "The phone froze the app and closed it when something tried to reach it. No Sleep thaws frozen apps at its next check."],
  trim: ["Trimmed background app", "Android keeps a limited number of background apps. Aggressive mode helps."],
  crash: ["Crashed", "The app itself failed. Check for an update of the app."],
  anr: ["Stopped responding", "The app itself hung. Check for an update of the app."],
  self: ["Closed by itself", "The app ended on its own. This is normal for some apps."],
  update: ["App update", "Normal: an app is closed while it is updated."],
  changed: ["Permission or state changed", "Normal: Android restarts an app when a permission or its state changes."],
  signal: ["Ended by a kill signal", "Often the system's memory killer, or another tool with root access."],
  system: ["Closed by the system", ""],
};
async function nsWhy() {
  const btn = $("#btnWhy"), box = $("#nsWhy");
  if (!S.ns?.apps.length) { box.innerHTML = `<p class="muted">Add an app above first.</p>`; return; }
  btn.disabled = true; btn.textContent = "Reading…";
  const r = await eng(["nosleep", "why"]);
  btn.disabled = false; btn.textContent = "Refresh";
  const by = new Map(S.ns.apps.map((a) => [a.pkg, []])), all = [];
  for (const l of (r.stdout || "").split("\n")) {
    const p = l.split("|"); if (p[0] !== "W" || !by.has(p[1])) continue;
    const x = { pkg: p[1], at: p[2], t: Date.parse(p[2].replace(" ", "T")), key: WHY[p[3]] ? p[3] : "system", raw: p.slice(4).join("|") };
    by.get(p[1]).push(x); all.push(x);
  }
  if (!all.length) { box.innerHTML = `<p class="muted">Android has no record of these apps being closed. (Needs Android 11 or newer.)</p>`; return; }
  // the most common reason of the last 7 days, and apps that were closed together
  const recent = all.filter((x) => Date.now() - x.t < 7 * 864e5), count = {};
  for (const x of recent) count[x.key] = (count[x.key] || 0) + 1;
  const [k, c] = Object.entries(count).sort((a, b) => b[1] - a[1])[0] || [];
  const groups = [];
  for (const x of [...recent].sort((a, b) => a.t - b.t)) {
    const g = groups[groups.length - 1];
    if (g && x.t - g.t <= 5000) g.set.add(x.pkg); else groups.push({ t: x.t, set: new Set([x.pkg]) });
  }
  const together = groups.filter((g) => g.set.size > 1).length;
  const when = (x) => (Number.isNaN(x.t) ? x.at : fmtAt(x.t / 1000));
  box.innerHTML = `${k ? `<div class="why-top"><b>${esc(WHY[k][0])}</b><small>${c} of ${recent.length} closes in the last 7 days${together ? ` · ${together === 1 ? "once" : together + " times"} several apps were closed together` : ""}</small><p>${esc(WHY[k][1])}</p></div>` : `<p class="muted">No closes in the last 7 days.</p>`}
    ${[...by].map(([pkg, L]) => `<details class="why"><summary><span>${esc(nsLabel(pkg))}</span><small>${L.length ? `${esc(WHY[L[0].key][0])} · ${when(L[0])}` : "no record"}</small></summary>
      ${L.map((x) => `<div><span>${esc(WHY[x.key][0])}<small>${esc(x.raw)}</small></span><small>${when(x)}</small></div>`).join("")}</details>`).join("")}`;
}

async function nsSet(key, val) {
  const r = await eng(["nosleep", "set", key, String(val)]);
  if (!r.stdout.includes("OK")) { toast((r.stdout || r.stderr).replace(/^E /, "").trim() || "Could not save"); return false; }
  await nsRefresh();
  return true;
}

function confirmAggressive(pkgs, then) {
  modal({
    title: "Aggressive mode",
    body: `<p>${pkgs.length === 1 ? esc(nsLabel(pkgs[0])) + " stays" : pkgs.length + " apps stay"} awake <b>24/7</b>, including overnight. The watcher also lowers its memory-kill priority.</p>
      <p class="muted">Uses more battery than Optimised. Best for a few apps that must never miss a message.</p>`,
    buttons: [{ label: "Cancel" }, { label: "Use Aggressive", cls: "danger", onClick: then }],
  });
}

function nsAddDialog(preselect = [], sl = false) {   // sl = pick apps for the Sleep list
  const taken = (p) => S.ns.set.has(p) || (sl && (S.ns.sleep.some((x) => x.pkg === p) || S.apps.get(p)?.prot));
  const chosen = new Set(preselect.filter((p) => S.apps.get(p)?.status === "active" && !taken(p)));
  const all = [...S.apps.values()].filter((a) => a.status === "active" && !taken(a.pkg));
  const sugg = sl ? [] : NS_SUGGEST.filter((p) => all.some((a) => a.pkg === p));
  let showSys = false, q = "";
  const body = document.createElement("div");
  body.innerHTML = `<div class="pick-tools">
      ${sugg.length ? `<div class="muted">Suggested on this phone</div><div class="pick-sugg" id="pkSugg"></div>` : ""}
      <div class="search"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="pkQ" type="search" placeholder="Search apps" autocomplete="off"/></div>
      <label class="toggle"><input type="checkbox" id="pkSys"/><span></span>Show system apps</label>
    </div>
    <div class="pick-list" id="pkList"></div>
    <div class="mode-pick"${sl ? " hidden" : ""}>
      <label><input type="radio" name="pkMode" value="opt" checked/><span><b>Optimised</b><small>Awake ${hhmm(S.ns.st.start || "0700")}–${hhmm(S.ns.st.end || "2200")}, sleeps at bedtime</small></span></label>
      <label><input type="radio" name="pkMode" value="agg"/><span><b>Aggressive</b><small>Awake 24/7, more battery</small></span></label>
    </div>`;
  const m = modal({
    title: sl ? "Add to the Sleep list" : "Keep apps awake", body,
    buttons: [{ label: "Cancel" }, { label: "Add", cls: "primary", id: "pkAdd", keepOpen: true, onClick: async () => {
      const pkgs = [...chosen];
      if (!pkgs.length) return toast("Pick at least one app");
      if (sl) {
        m.close();
        const r = await eng(["sleeplist", "add", ...pkgs]);
        const rows = r.stdout.split("\n").filter((l) => l.startsWith("R\t")).map((l) => l.split("\t")), bad = rows.filter((x) => x[2] !== "ok");
        await nsRefresh();
        if (S.view === "apps") renderList(true);
        if (bad.length) modal({ title: "Not added", body: `<ul>${bad.map((x) => `<li>${esc(nsLabel(x[1]))}: ${esc(x[3])}</li>`).join("")}</ul>` });
        else toast(`${rows.length} app(s) added`);
        return;
      }
      const mode = $("input[name=pkMode]:checked").value;
      const go2 = async () => {
        m.close();
        const r = await eng(["nosleep", "add", mode, ...pkgs]);
        const ok = r.stdout.split("\n").filter((l) => /\tok\t/.test(l)).length;
        await nsRefresh();
        if (S.view === "apps") renderList(true);
        toast(ok ? `${ok} app(s) kept awake` : "Nothing added");
      };
      if (mode === "agg") { m.close(); confirmAggressive(pkgs, go2); } else go2();
    } }],
  });
  const draw = () => {
    const qs = q.toLowerCase();
    const list = all.filter((a) => (showSys || !a.sys || chosen.has(a.pkg) || NS_SUGGEST.includes(a.pkg))
      && (!qs || a.pkg.toLowerCase().includes(qs) || label(a).toLowerCase().includes(qs)))
      .sort((x, y) => (chosen.has(y.pkg) - chosen.has(x.pkg)) || label(x).localeCompare(label(y)));
    $("#pkList").innerHTML = list.slice(0, 250).map((a) => `<div class="pick-row${chosen.has(a.pkg) ? " sel" : ""}" data-p="${esc(a.pkg)}">
      <div class="cbx"></div><div class="app-txt"><div class="app-name">${esc(label(a))}</div><div class="app-pkg">${esc(a.pkg)}</div></div></div>`).join("")
      || `<div class="ns-empty">No apps match.</div>`;
    if ($("#pkSugg")) $("#pkSugg").innerHTML = sugg.map((p) => `<button data-p="${esc(p)}" class="${chosen.has(p) ? "on" : ""}">${esc(nsLabel(p))}</button>`).join("");
    $("#pkAdd").textContent = chosen.size ? `Add ${chosen.size}` : "Add";
  };
  const toggle = (p) => { if (chosen.has(p)) chosen.delete(p); else chosen.add(p); draw(); };
  $("#pkList").onclick = (e) => { const r = e.target.closest(".pick-row"); if (r) toggle(r.dataset.p); };
  if ($("#pkSugg")) $("#pkSugg").onclick = (e) => { const b = e.target.closest("button"); if (b) toggle(b.dataset.p); };
  $("#pkQ").oninput = (e) => { q = e.target.value; draw(); };
  $("#pkSys").onchange = (e) => { showSys = e.target.checked; draw(); };
  draw();
}

function wireNoSleep() {
  $("#btnNsAdd").onclick = () => nsAddDialog();
  $("#btnSlAdd").onclick = () => nsAddDialog([], true);
  $("#slDelay").onchange = async (e) => { const r = await eng(["sleeplist", "delay", e.target.value]); toast(r.stdout.includes("OK") ? "Saved" : "Could not save"); nsRefresh(); };
  $("#slList").onclick = async (e) => { const b = e.target.closest("[data-sl-del]"); if (!b) return; b.disabled = true; await eng(["sleeplist", "remove", b.dataset.slDel]); nsRefresh(); };
  $("#nsOn").onchange = async (e) => {
    const on = e.target.checked;
    if (!(await nsSet("ns_on", on ? 1 : 0))) e.target.checked = !on;
    else toast(on ? "No Sleep on" : "No Sleep off · battery settings restored");
  };
  const timeSet = (id, key) => ($(id).onchange = async (e) => {
    const v = e.target.value.replace(":", "");
    if (/^\d{4}$/.test(v) && (await nsSet(key, v))) toast("Schedule saved");
  });
  timeSet("#nsStart", "ns_start");
  timeSet("#nsEnd", "ns_end");
  $("[data-ns=ns_charge]").onchange = (e) => nsSet("ns_charge", e.target.checked ? 1 : 0);
  $("#nsLowbat").onchange = (e) => nsSet("ns_lowbat", e.target.value);
  $("#nsLaunch").onchange = async (e) => {
    if (await nsSet("ns_launch", e.target.value)) toast({ 0: "Apps are never opened automatically", 1: "Apps open only while the screen is off", 2: "Apps may open briefly at any time" }[e.target.value]);
  };
  $("#nsList").onclick = async (e) => {
    const row = e.target.closest(".ns-row"); if (!row) return;
    const p = row.dataset.p;
    const mb = e.target.closest("button[data-m]");
    if (mb && !mb.classList.contains("on")) {
      const setMode = async () => { await eng(["nosleep", "add", mb.dataset.m, p]); await nsRefresh(); toast(mb.dataset.m === "agg" ? "Aggressive: awake 24/7" : "Optimised: sleeps at bedtime"); };
      if (mb.dataset.m === "agg") confirmAggressive([p], setMode); else setMode();
      return;
    }
    const ab = e.target.closest("button[data-a]");
    if (ab?.dataset.a === "start") {
      ab.disabled = true; ab.textContent = "Starting…";
      const r = await eng(["nosleep", "start-app", p]);
      if (/^OK/m.test(r.stdout)) { toast(`${nsLabel(p)} started`); await nsRefresh(); return; }
      ab.disabled = false; ab.textContent = "Start now";
      modal({
        title: `Open ${esc(nsLabel(p))}?`,
        body: `<p>This app can't be started in the background. It can only start by being opened.</p>
          <p class="muted">The watcher does this automatically ${S.ns.st.launch === "2" ? "within a minute" : S.ns.st.launch === "0" ? "only if you allow it in the schedule settings" : "the next time the screen is off"}. You can also open it now.</p>`,
        buttons: [{ label: "Later" }, { label: "Open now", cls: "primary", onClick: async () => {
          const a = await exec(`cmd package resolve-activity --brief --user 0 -a android.intent.action.MAIN -c android.intent.category.LAUNCHER ${q(p)} | tail -n 1`);
          const comp = a.stdout.trim();
          if (comp.startsWith(p + "/")) await exec(`am start --user 0 -n ${q(comp)}`); else toast("No launcher activity found");
        } }],
      });
      return;
    }
    if (ab?.dataset.a === "remove") {
      await eng(["nosleep", "remove", p]);
      await nsRefresh();
      toast("Removed · original battery settings restored");
    } else if (ab?.dataset.a === "settings") {
      const r = await exec(`am start --user 0 -a android.settings.APPLICATION_DETAILS_SETTINGS -d ${q("package:" + p)}`);
      if (r.code !== 0 && !/Starting/.test(r.stdout)) toast("Could not open settings");
    }
  };
}

boot();
