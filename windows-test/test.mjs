// The friend's window of the app on real Windows, against a real host (release from this repository) behind a stand-in link.
import { spawn, execFileSync, execSync } from "node:child_process"; import fs from "node:fs"; import path from "node:path"; import https from "node:https"; import { createHash } from "node:crypto";
const here = process.cwd(), root = "C:\\t", home = path.join(root, "friend"), sleep = (ms) => new Promise((r) => setTimeout(r, ms)), out = path.join(root, "out");
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(home, { recursive: true });
process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
const ask = (p) => new Promise((y, n) => https.get({ host: "127.0.0.1", port: 8443, path: p }, (r) => { let t = ""; r.on("data", (c) => (t += c)); r.on("end", () => y(t)); }).on("error", n));
let t0 = Date.now(); console.log(execFileSync(path.join(here, "try.exe"), ["https://github.com/K0C3AN/tag-team-ascension/releases", "J7F+i5bjqCWd4g97zOlkDvPydMFq7pWPiWBzo+qeGsA=", home]).toString().trim(), Math.round((Date.now() - t0) / 1000) + " s");
const game = path.join(home, "Game", JSON.parse(fs.readFileSync(path.join(home, "Game", "current.json"))).dir, "app");
let host = null, site = "";
async function open(app, name) {
  host = spawn(path.join(app, "node", "node.exe"), ["start.mjs"], { cwd: app, env: { ...process.env, ROOM_CODES: "", GAME_BROWSER: "C:\\Windows\\System32\\where.exe" }, stdio: ["pipe", fs.openSync(path.join(out, name + ".log"), "w"), fs.openSync(path.join(out, name + "-err.log"), "w")] }); site = path.join(app, "site");
  for (let i = 0; i < 120; i++) { if (await fetch("http://127.0.0.1:8787/live-version.json").then((r) => r.ok, () => false)) break; await sleep(1000); } console.log("\n#### host is up:", name);
}
async function shut() { host.stdin.end(); try { execSync(`taskkill /pid ${host.pid} /t /f`, { stdio: "ignore" }); } catch {} for (let i = 0; i < 30; i++) { if (!(await fetch("http://127.0.0.1:8787/live-version.json").then(() => true, () => false))) break; await sleep(500); } }
await open(game, "r13");
spawn(process.execPath, ["tunnel.mjs"], { cwd: here, stdio: "ignore", env: { ...process.env, RTT: "80", MBIT: "20" } }); await sleep(1500);
const spki = fs.readFileSync("spki", "utf8").trim(); let bad = 0;
async function visit(exe, link, folder, port, person) {
  await ask("/__reset"); const t = Date.now(), log = [];
  const app = spawn(path.join(here, exe), [`--app=https://${link}.trycloudflare.com/`, `--user-data-dir=${path.join(folder, "app window")}`], { env: { ...process.env, TTA_HOME: folder, TTA_TEST_HOST: "http://127.0.0.1:8787", TTA_TEST_ARGS: `--host-resolver-rules="MAP *.trycloudflare.com 127.0.0.1:8443" --ignore-certificate-errors-spki-list=${spki} --remote-debugging-port=${port}` } });
  let ws = null, n = 0; const wait = new Map(), errors = [];
  for (let i = 0; i < 100 && !ws; i++) { await sleep(200); const list = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json(), () => []); const page = list.find((x) => x.type === "page" && /trycloudflare/.test(x.url)); if (page) { ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((y) => (ws.onopen = y)); } }
  if (!ws) { console.log(exe, "NO WINDOW", app.exitCode, fs.existsSync(path.join(folder, "window.log")) && fs.readFileSync(path.join(folder, "window.log"), "utf8")); bad++; app.kill(); return; }
  ws.onmessage = ({ data }) => { const m = JSON.parse(data); if (m.id) wait.get(m.id)?.(m.result); else if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description?.slice(0, 200)); else if (m.method === "Log.entryAdded" && m.params.entry.level === "error") errors.push(m.params.entry.text.slice(0, 200) + " " + m.params.entry.url); };
  const send = (method, params = {}) => new Promise((y) => { wait.set(++n, y); ws.send(JSON.stringify({ id: n, method, params })); setTimeout(() => y(null), 30000); });
  const run = async (js) => (await send("Runtime.evaluate", { expression: js, awaitPromise: true, returnByValue: true, userGesture: true }).then((r) => { if (r?.exceptionDetails) console.log("  THROWN:", (r.exceptionDetails.exception?.description || r.exceptionDetails.text).slice(0, 300)); return r; }))?.result?.value;
  await send("Runtime.enable"); await send("Log.enable"); let last = "";
  for (;;) { const s = await run(`JSON.stringify([document.querySelector("#loading-status")?.textContent||"",!!document.querySelector(".title")])`).catch(() => null), [text, menu] = JSON.parse(s || '["",false]'); if (text && text !== last) log.push(((Date.now() - t) / 1000).toFixed(1) + " s " + (last = text)); if (menu) { log.push(((Date.now() - t) / 1000).toFixed(1) + " s MENU"); break; } if (Date.now() - t > 240000) { log.push("GAVE UP"); bad++; break; } await sleep(100); }
  // Who is this? The first link asks, every other one has to know.
  if (person) {
    await sleep(700); const asks = await run(`JSON.stringify([...document.querySelectorAll("dialog[open] button")].map(b=>b.textContent.trim()).slice(0,8))`), known = await run(`localStorage.getItem("ygo-friend-name")`);
    console.log("  before anything is typed: known as", known, "| buttons on top:", asks);
    if (person === "new") { await run(`(()=>{const i=document.querySelector("dialog[open] input");if(!i)return;i.value="Anna";i.dispatchEvent(new Event("input",{bubbles:true}));[...document.querySelectorAll("dialog[open] button")].find(b=>/Keep my progress/.test(b.textContent))?.click()})()`); for (let i = 0; i < 100; i++) { if (await run(`localStorage.getItem("ygo-friend-name")==="Anna"&&!!document.querySelector(".title")&&!!window.shadowTest`)) break; await sleep(200); } await sleep(6000); }
    else if (known !== "Anna") { console.log("  NOT KNOWN ANY MORE"); bad++; }
    console.log("  now:", await run(`(()=>{const p=window.shadowTest?.state()?.profile||{};return JSON.stringify([localStorage.getItem("ygo-friend-name"),localStorage.getItem("ygo-friend-rev"),p.unlocked?.length,p.level,p.xp,Object.keys(p).length])})()`), "| on this PC:", fs.readdirSync(folder).filter((x) => /^Co-op/.test(x)).join(", "));
  }
  await sleep(1500); const st = JSON.parse(await ask("/__stats"));
  console.log(`\n== ${exe} on ${link}\n  ` + log.join("\n  ") + `\n  over the link: ${st.requests} requests, ${(st.bytes / 1e6).toFixed(1)} MB; most: ` + Object.entries(st.by).sort((a, b) => b[1][1] - a[1][1]).slice(0, 8).map(([k, v]) => `${k || "/"} ${v[0]}x ${(v[1] / 1e6).toFixed(2)}`).join(", "));
  const more = await run(`(async()=>{const o={};
    const r=await fetch("assets/music/ygo-tf3-03.m4a",{headers:{Range:"bytes=100-199"}});o.range=[r.status,r.headers.get("content-range"),(await r.arrayBuffer()).byteLength,r.headers.get("x-tag-team-here")];
    const p=await fetch("assets/cards/10000000.jpg",{cache:"reload"});o.card=[p.status,p.headers.get("content-type"),(await p.blob()).size];
    const w=await fetch("pyodide/pyodide.asm.wasm",{cache:"reload"});o.wasm=[w.status,w.headers.get("content-type"),(await w.arrayBuffer()).byteLength];
    const sum=async(u)=>[...new Uint8Array(await crypto.subtle.digest("SHA-256",await(await fetch(u,{cache:"reload"})).arrayBuffer()))].map(x=>x.toString(16).padStart(2,"0")).join("");
    o.same={}; for(const u of ["mobile.js","assets/cards/10000000.jpg","campaign-files.json","sound/summon.wav","pyodide/python_stdlib.zip","content.json"]) o.same[u]=await sum(u);
    const a=new Audio("assets/music/ygo-tf3-04.m4a");a.muted=true;await new Promise((y,n)=>{a.onloadedmetadata=y;a.onerror=()=>n(Error("audio "+a.error?.message));a.load();setTimeout(()=>n(Error("audio slow")),15000)}).then(async()=>{a.currentTime=a.duration/2;await a.play();await new Promise(y=>setTimeout(y,1200));o.audio=[a.duration.toFixed(0),(a.currentTime-a.duration/2).toFixed(1)]},e=>o.audio=String(e));
    const v=document.createElement("video");v.muted=true;const vids=performance.getEntriesByType("resource").length;o.seen=vids;
    const x=await fetch("friends/names",{headers:{"X-Friend":"1"}});o.names=x.status;const c=await(await fetch("multiplayer-config.json")).json();o.config=c.friendSaves;
    const k=await fetch("assets/cards/not-there.jpg");o.missing=k.status;
    return JSON.stringify(o)})()`); console.log("  checks:", more);
  if (!more || more === "{}") bad++; else { const o = JSON.parse(more), wrong = Object.entries(o.same).filter(([u, h]) => createHash("sha256").update(fs.readFileSync(path.join(site, u))).digest("hex") !== h).map(([u]) => u); console.log("  files that differ from the host's:", wrong.length ? wrong : "none"); if (wrong.length || o.range[0] !== 206 || o.range[2] !== 100 || !Array.isArray(o.audio)) { console.log("  WRONG"); bad++; } }
  await sleep(4000); { const st = JSON.parse(await ask("/__stats")); console.log(`  a little later: ${st.requests} requests, ${(st.bytes / 1e6).toFixed(1)} MB`); }
  console.log("  on the screen:", await run(`JSON.stringify([[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src).slice(0,5),document.images.length,document.body.innerText.replace(/\\s+/g," ").slice(0,260)])`));
  const shot = await send("Page.captureScreenshot", { format: "png" }); if (shot?.data) fs.writeFileSync(path.join(out, link + ".png"), Buffer.from(shot.data, "base64"));
  console.log("  page errors:", JSON.stringify([...new Set(errors)].slice(0, 6)));
  try { execSync(`taskkill /pid ${app.pid}`, { stdio: "ignore" }); } catch {} const c0 = Date.now(); while (app.exitCode === null && Date.now() - c0 < 25000) await sleep(100);
  console.log("  closing the window:", app.exitCode === null ? "HUNG" : `code ${app.exitCode} after ${Date.now() - c0} ms`); if (app.exitCode !== 0) { bad++; app.kill(); }
  console.log("  window.log:", fs.readFileSync(path.join(folder, "window.log"), "utf8").trim().replaceAll("\n", " | "));
  const size = (d) => { let s = 0; try { for (const e of fs.readdirSync(d, { withFileTypes: true, recursive: true })) if (e.isFile()) s += fs.statSync(path.join(e.parentPath, e.name)).size; } catch {} return (s / 1e6).toFixed(0) + " MB"; }, prof = path.join(folder, "app window", "EBWebView", "Default"); console.log("  profile:", size(prof), "of it stored card pictures", size(path.join(prof, "Service Worker", "CacheStorage")), size(path.join(prof, "WebStorage")), fs.existsSync(path.join(prof, "Service Worker", "CacheStorage")) ? fs.readdirSync(path.join(prof, "Service Worker", "CacheStorage")).length + " links" : "");
}
await visit("new.exe", "first-link-one-a", home, 9222, "new");
await visit("new.exe", "second-link-one-a", home, 9223, "known");
await shut();
// Another host with the same release, who has never seen this friend.
const other = path.join(root, "other"); fs.cpSync(game, path.join(other, "app"), { recursive: true });
await open(path.join(other, "app"), "other");
await visit("new.exe", "third-link-one-a", home, 9224, "known");
await shut(); process.exit(bad ? 1 : 0);
