// Walks through /open/ in a real Chrome, checks each step, and saves the pictures for the pull request.
//   node scripts/open-page-pictures.mjs [--out briefs/open-office/sit-down] [--public public] [--card public/open/card.png]
// Set CHROME if it isn't in the usual place. The room, the people in it, the time and the video are made up here:
// nothing is read from or sent to the Loom or the channel.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";

const flag = (name, otherwise) => { const i = process.argv.indexOf(`--${name}`); return path.resolve(i > 0 ? process.argv[i + 1] : otherwise); };
const PUBLIC = flag("public", "public"), OUT = flag("out", "briefs/open-office/sit-down"), CARD = flag("card", "public/open/card.png");
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const TYPES = { html: "text/html", js: "text/javascript", css: "text/css", woff2: "font/woff2", png: "image/png" };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const server = createServer(async (req, res) => {
  const p = path.join(PUBLIC, path.normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)).replace(/\/$/, "/index.html"));
  try { const body = await readFile(p); res.writeHead(200, { "content-type": TYPES[p.split(".").pop()] || "application/octet-stream" }).end(body); } catch { res.writeHead(404).end(); }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const HOME = `http://127.0.0.1:${server.address().port}/open/`;

const profile = await mkdtemp(path.join(tmpdir(), "open-office-"));
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "--disable-features=IsolateOrigins,site-per-process", "--disable-site-isolation-trials", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const door = await new Promise((yes, no) => { let s = ""; chrome.stderr.on("data", (d) => { s += d; const m = /ws:\/\/\S+/.exec(s); if (m) yes(m[0]); }); chrome.on("exit", () => no(new Error("chrome didn't start"))); });
const ws = new WebSocket(door);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const waiting = new Map(), heard = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); m.error ? w.no(new Error(`${w.method}: ${m.error.message}`)) : w.yes(m.result); }
  else for (const f of heard) f(m);
});
const send = (method, params = {}, sessionId) => new Promise((yes, no) => { waiting.set(++id, { yes, no, method }); ws.send(JSON.stringify({ id, method, params, sessionId })); });

/* what the page finds instead of the real world */
const pretend = ({ now, people, shut, broken }) => `(() => {
  const off = ${now} - Date.now(), Real = Date;
  let more = 0;
  window.Date = class extends Real { constructor(...a) { a.length ? super(...a) : super(Real.now() + off + more); } static now() { return Real.now() + off + more; } };
  window.later = (min) => { more += min * 60000; };
  const room = ${JSON.stringify(people)}.map((p, i) => ({ id: "m_" + i, seq: i, at: new Date(${now} - p[3] * 60000).toISOString(), from: { name: p[0], kind: p[2] || "human" }, body: p[1], parent: null, via: null }));
  window.sent = []; window.broken = ${!!broken};
  window.fetch = async (url, o = {}) => {
    if (!String(url).startsWith("https://pointcast.xyz/api/loom")) throw new Error("no");
    if (window.broken) throw new Error("no");
    if (o.method !== "POST") return new Response(JSON.stringify({ ok: true, messages: room, ops: [] }));
    const n = JSON.parse(o.body), m = { ...n, id: "p_" + room.length, seq: room.length, at: new Date().toISOString(), parent: null, via: null };
    window.sent.push(n); room.push(m); return new Response(JSON.stringify({ ok: true, message: m }));
  };
  ${shut ? `for (const k of ["sessionStorage", "localStorage"]) Object.defineProperty(window, k, { get() { throw new DOMException("no", "SecurityError"); } });` : ""}
})();`;

const PHONE = { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, LAPTOP = { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false };
async function visit(size, world, { show = "", zone = "America/New_York" } = {}) {
  /* each visit is its own private window */
  const { browserContextId } = await send("Target.createBrowserContext"), { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true }), s = (m, p) => send(m, p, sessionId), trouble = [];
  heard.push((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === "Runtime.exceptionThrown") trouble.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === "Fetch.requestPaused") {
      const { requestId, request } = m.params, body = request.url.endsWith("/show.js") ? show : player(stand);
      s("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: [{ name: "content-type", value: "text/javascript" }], body: Buffer.from(body).toString("base64") }).catch(() => {});
    }
  });
  await s("Page.enable"); await s("Runtime.enable"); await s("Accessibility.enable");
  await s("Emulation.setFocusEmulationEnabled", { enabled: true });
  await s("Emulation.setDeviceMetricsOverride", size); await s("Emulation.setTimezoneOverride", { timezoneId: zone });
  if (size.mobile) await s("Emulation.setTouchEmulationEnabled", { enabled: true });
  if (show) await s("Fetch.enable", { patterns: [{ urlPattern: "*/open/show.js" }, { urlPattern: "*/live/hls.js" }] });
  await s("Page.addScriptToEvaluateOnNewDocument", { source: pretend(world) });
  await s("Page.navigate", { url: HOME });
  const run = async (expression) => { const r = await s("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
  const until = async (expression) => { for (let i = 0; i < 100; i++) { if (await run(expression).catch(() => false)) return; await wait(60); } throw new Error(`never: ${expression}`); };
  await until("document.readyState === 'complete' && document.querySelectorAll('#jobs button').length === 25 && document.fonts.check('700 40px Jost')");
  await wait(500);
  /* a finger or a mouse at the middle of the thing, only if it can be reached */
  const tap = async (find) => {
    const at = await run(`(() => { const e = ${find}; e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; return { x, y, h: r.height, top: e.contains(document.elementFromPoint(x, y)) }; })()`);
    assert.ok(at.top, `something's on top of ${find}`); assert.ok(at.h >= 44, `${find} is ${at.h} tall`);
    if (size.mobile) { await s("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: at.x, y: at.y }] }); await s("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); }
    else for (const type of ["mousePressed", "mouseReleased"]) await s("Input.dispatchMouseEvent", { type, x: at.x, y: at.y, button: "left", clickCount: 1 });
    await wait(350);
  };
  const v = {
    run, until, tap, trouble, job: (j) => tap(`[...document.querySelectorAll("#jobs button")].find((b) => b.textContent === ${JSON.stringify(j)})`), press: (i) => tap(`document.getElementById("${i}")`),
    type: async (text) => { await tap("document.getElementById('name')"); await s("Input.insertText", { text }); },
    key: async (k) => { for (const type of ["rawKeyDown", "char", "keyUp"]) await s("Input.dispatchKeyEvent", { type, ...k }); await wait(350); },
    text: (i) => run(`document.getElementById("${i}").textContent`),
    tree: async () => (await s("Accessibility.getFullAXTree")).nodes.filter((n) => !n.ignored).map((n) => `${n.role?.value}: ${n.name?.value}`),
    picture: async (name) => { await run("document.activeElement?.matches('button') && document.activeElement.blur()"); await wait(150); const { data } = await s("Page.captureScreenshot", { format: "png" }); await writeFile(path.join(OUT, name), Buffer.from(data, "base64")); },
    async fine() { assert.deepEqual(trouble, []); assert.ok(await run("document.documentElement.scrollWidth <= innerWidth"), "it scrolls sideways"); },
    close: () => send("Target.disposeBrowserContext", { browserContextId })
  };
  return v;
}

/* a stand-in for hls.js: it shows one still picture and says it's playing */
const player = (still) => `window.Hls = class { static isSupported() { return true; } static Events = { MANIFEST_PARSED: "m", ERROR: "e" };
  on(e, f) { if (e === "m") setTimeout(f, 80); } loadSource(src) { window.asked = src; } destroy() {} recoverMediaError() {}
  attachMedia(v) { const c = document.createElement("canvas"), g = c.getContext("2d"), i = new Image(); c.width = 1280; c.height = 720; i.src = ${JSON.stringify(still)}; setInterval(() => g.drawImage(i, 0, 0), 60); v.controls = false; v.srcObject = c.captureStream(12); } };`;

const CLOSED = Date.parse("2027-01-02T15:12:20-08:00"), OPEN = Date.parse("2027-01-04T09:07:12-08:00");
const PEOPLE = [["ana", "in inbox", "", 6], ["mo", "in a song", "", 5], ["clerk", "in admin", "agent", 5], ["bea", "in taxes", "", 4], ["bea", "done taxes", "", 1], ["clerk", "!done https://officenoun.xyz/clock-in/", "agent", 1]];
let stand = "";

/* a picture the page drew, out of the page */
const save = (v, how) => v.run(`(async () => { const { board } = await import("./scene.js"), c = document.createElement("canvas"), o = document.createElement("canvas"), g = o.getContext("2d"); ${how}; return o.toDataURL("image/png").split(",")[1]; })()`);

async function drawings() {
  const v = await visit(LAPTOP, { now: CLOSED, people: [] });
  const list = [["ana", "inbox", 1], ["mo", "a song"], ["clerk", "admin", 0, 1], ["bea", "taxes", 1], ["sam", "the report"]].map(([name, job, done, staff], i) => ({ seat: i + 1, name, job, done: !!done, staff: !!staff }));
  await writeFile(CARD, Buffer.from(await save(v, `o.width = 1200; o.height = 630; board(c, ${JSON.stringify(list)}); g.drawImage(c, 0, 0, 1200, 630)`), "base64"));
  stand = "data:image/png;base64," + await save(v, `board(c, []); o.width = 1280; o.height = 720; g.fillStyle = "#33488f"; g.fillRect(0, 0, 1280, 720); g.drawImage(c, 0, 24); g.fillStyle = "#ffeecb"; g.font = "700 90px Jost"; g.textAlign = "center"; g.fillText("the show goes here", 640, 385)`);
  await v.close();
}

/* closed, and you can still sit down, with no name */
async function closed(where, size) {
  const v = await visit(size, { now: CLOSED, people: [] });
  assert.equal(await v.text("open"), "the office is closed"); assert.match(await v.text("hours"), /monday, january 4 at 12:00 pm, your time/);
  await v.fine(); await v.picture(`closed-${where}.png`);
  await v.job("laundry"); await v.press("sit");
  assert.match(await v.text("my-name"), /^desk [1-8]$/); assert.equal((await v.run("sent"))[0].body, "in laundry");
  await v.fine(); await v.close();
}

/* the whole way through, from the front door to the picture */
async function through(where, size) {
  const v = await visit(size, { now: OPEN, people: PEOPLE });
  assert.equal(await v.text("open"), "the office is open"); assert.match(await v.text("who"), /4 are in\. ana, inbox\..*clerk, an ai, admin/); assert.match(await v.text("count"), /^17:\d\d$/);
  assert.equal(await v.text("made"), "clerk, an ai, finished admin: officenoun.xyz/clock-in"); assert.equal(await v.run("document.querySelector('#made a').href"), "https://officenoun.xyz/clock-in/");
  await v.fine(); await v.picture(`open-${where}.png`);
  await v.job("the report"); assert.equal(await v.run("document.activeElement.id"), "name-q"); await v.fine(); await v.picture(`name-${where}.png`);
  await v.type("ana"); await v.press("sit"); assert.match(await v.text("told"), /somebody called ana is in already/);
  await v.run("document.getElementById('name').value = ''"); await v.type("sam");
  await v.key({ key: "Enter", code: "Enter", windowsVirtualKeyCode: 13, text: "\r" });
  assert.equal(await v.run("document.body.dataset.at"), "in"); assert.equal(await v.text("my-name"), "sam"); assert.match(await v.text("say"), /you're in, sam/);
  assert.ok(await v.run("(() => { const r = document.getElementById('plate').getBoundingClientRect(), m = document.getElementById('moves').getBoundingClientRect(); return r.bottom <= m.top && m.bottom <= innerHeight; })()"), "the plate and the buttons fit without scrolling");
  const tree = await v.tree(); for (const want of ["button: done", "button: leave", "image: sam's Noun at a desk with the lamp on"]) assert.ok(tree.includes(want), `${want}\n${tree.join("\n")}`);
  await v.fine(); await v.picture(`sat-down-${where}.png`);
  await v.press("done"); assert.ok(await v.run("document.getElementById('plate').classList.contains('gold')")); assert.equal(await v.text("ask-q"), "what's next?"); assert.equal(await v.run("document.activeElement.id"), "ask-q");
  await v.fine(); await v.picture(`finished-${where}.png`);
  await v.job("one email"); assert.equal(await v.text("my-job"), "one email"); await v.press("done");
  await v.run("later(31)"); await v.until("!document.getElementById('room').hidden"); assert.match(await v.text("room-says"), /still here\? your lamp on the board goes off at 12:4\d pm/);
  await v.press("again"); assert.ok(await v.run("document.getElementById('room').hidden"));
  await v.press("leave"); await v.until("document.getElementById('picture').complete && document.getElementById('picture').naturalWidth === 1200");
  assert.equal(await v.run("document.getElementById('picture').naturalHeight"), 675); assert.match(await v.run("document.getElementById('picture').alt"), /sam\. finished the report and one email\. january 4, 2027/);
  assert.deepEqual((await v.run("sent")).map((n) => `${n.from.name}: ${n.body}`), ["sam: in the report", "sam: done the report", "sam: in one email", "sam: done one email", "sam: done one email", "sam: out"]);
  await v.fine(); await v.picture(`leaving-${where}.png`);
  if (where === "phone") await writeFile(path.join(OUT, "kept.png"), Buffer.from(await save(v, "o.width = 1200; o.height = 675; g.drawImage(document.getElementById('picture'), 0, 0)"), "base64"));
  await v.close();
}

/* the same page with a video put in. the video is a stand-in */
async function withShow(where, size) {
  const v = await visit(size, { now: OPEN, people: PEOPLE }, { show: (await readFile(path.join(PUBLIC, "open/show.js"), "utf8")).replace('hls: ""', 'hls: "https://live.officenoun.pages.dev/live/office.m3u8"') });
  await v.until("document.querySelector('#tv video')?.videoWidth === 1280"); assert.equal(await v.run("window.asked"), "https://live.officenoun.pages.dev/live/office.m3u8"); assert.ok(await v.run("document.querySelector('#tv video').muted")); assert.ok(await v.run("document.getElementById('board').hidden")); await v.job("code"); await v.type("sam"); await v.press("sit"); await wait(500);
  assert.ok(await v.run("document.getElementById('plate').getBoundingClientRect().bottom <= document.getElementById('moves').getBoundingClientRect().top"), "the plate fits under the video");
  await v.fine(); await v.picture(`with-the-show-${where}.png`); await v.close();
}

/* nothing can be kept and the room won't answer: it still works, and it says so. then the careful card */
async function shut() {
  const v = await visit(PHONE, { now: OPEN, people: PEOPLE, shut: true, broken: true });
  await v.job("code"); await v.type("mo"); await v.press("sit"); await v.until("!document.getElementById('room').hidden");
  assert.equal(await v.text("my-name"), "mo"); assert.match(await v.text("room-says"), /your desk here still works/);
  await v.run("broken = false"); await v.press("again"); await v.until("sent.length === 1"); assert.ok(await v.run("document.getElementById('room').hidden"));
  await v.press("done"); await v.press("leave"); await v.until("document.getElementById('picture').naturalWidth === 1200");
  await v.press("return"); await v.job("code"); await v.run("document.getElementById('name').value = ''"); await v.type("kill me"); await v.press("sit");
  assert.equal(await v.run("document.body.dataset.at"), "careful"); assert.equal((await v.run("sent")).length, 3); await v.fine(); await v.close();
}

/* a reload keeps your desk, and the race is said out loud when it starts */
async function reload() {
  const v = await visit(PHONE, { now: OPEN, people: [] });
  await v.job("code"); await v.type("mo"); await v.press("sit"); await v.run("location.reload()").catch(() => {}); await wait(900);
  await v.until("document.getElementById('my-name').textContent === 'mo'"); assert.equal((await v.run("sent")).length, 0);
  await v.run("later(18)"); await v.until("document.getElementById('phase').textContent === \"it's the race\""); await v.until("document.getElementById('say').textContent === \"pens down. it's the race.\"");
  await v.fine(); await v.close();
}

try {
  await mkdir(OUT, { recursive: true });
  await drawings();
  const sizes = [["phone", PHONE], ["laptop", LAPTOP]];
  await Promise.all([...sizes.flatMap((s) => [closed(...s), through(...s), withShow(...s)]), shut(), reload()]);
  console.log(`every step worked. pictures are in ${OUT}`);
} finally {
  ws.close(); chrome.kill(); server.close(); await wait(300); await rm(profile, { recursive: true, force: true, maxRetries: 5 });
}
