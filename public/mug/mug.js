/* draw with a mug. what you draw stays on your phone, or in the link you send */
import { Sheet } from "./sheet.js"; import { closer, setArt, make } from "./crowd.js"; import { SEAT } from "./wet.js"; import { cup, hold } from "./cups.js"; import { DRAWN } from "./drawings.js"; import { pack, unpack, MOST } from "./link.js"; import { wake, clunk, lift, splat, feet } from "./sound.js";
const W = 900, H = 1125, $ = (id) => document.getElementById(id), { min, max, abs, round, floor, hypot, atan2, sin, PI } = Math, HERE = new URL("./", import.meta.url), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const img = (u) => new Promise((y, n) => { const i = new Image(); i.onload = () => y(i); i.onerror = n; i.src = new URL(u, HERE); });
const paper = $("paper"), pg = paper.getContext("2d", { willReadFrequently: true }), top = $("top"), g = top.getContext("2d");
let sheet = null, blank = null, tool = 105, looking = false, list = [], mug = { x: 450, y: 600, up: 1, fade: 1, lean: null, touched: false }, glass = { x: 450, y: 600 }, press = null, falling = null, queue = [], said = "", told = 0, K = 1, dpr = 1, T = 0;

/* ---- what's printed on it ---- */
async function letterhead() {
  const c = make(W, H), h = c.getContext("2d", { willReadFrequently: true }), him = await img("him.png"); h.imageSmoothingEnabled = false; h.drawImage(him, 48, 40, 112, 112); h.fillStyle = "#13204d"; h.font = "700 54px Jost,sans-serif"; h.fillText("important", 184, 98); h.font = "500 34px Jost,sans-serif"; h.fillText("please keep dry", 186, 142); return h.getImageData(0, 0, W, H).data;
}
function clear() { queue = []; list = []; falling = null; told = 0; sheet.D.fill(0); sheet.S.fill(0); sheet.L.fill(0); sheet.px.set(blank); sheet.wet = []; sheet.dried = []; sheet.dirty = [0, 0, W, H]; sheet.paint(pg); }

/* ---- putting it down ---- */
const say = (t) => { if (t !== said) { said = t; $("said").textContent = t; } };
function land(s) { list.push(s); sheet.land(s); if (s.kind === "spill") splat(s.r); else clunk(s.r); $("keep").disabled = $("send").disabled = false; }
function put(s) { if (list.length + queue.length >= MOST) { say("The sheet’s full. It’s mostly coffee now."); return; } if (falling) finish(); falling = { s, t: 0, done: false }; }
const finish = () => { if (falling && !falling.done) land(falling.s); falling = null; };
const spare = () => floor(Math.random() * 1024);
const AFTER = { 3: "It did say to keep it dry.", 6: "Somebody needs this by Friday.", 10: "This is going very well.", 15: "They’re going to ask who did this.", 22: "It’s all right. It was mostly blank anyway.", 30: "You’ve had enough coffee." };
function talk() {
  if (looking && !list.length) return say("There’s nobody here yet. Put the mug down first."); const q = sheet.wet.reduce((b, p) => (!b || p.n > b.n ? p : b), null); if (!q) { if (list.length && !falling && !queue.length) say(AFTER[list.length] || (list.length < 3 ? "And that’s where they stay." : said)); return; }
  if (list.length > 2) { if (AFTER[list.length]) say(AFTER[list.length]); return; } const u = min(1, q.t / q.long); say(u < .1 ? "That’s going to leave a mark." : u < .86 ? "The edge dries fastest, so everybody in the middle’s going over to help." : "Rush hour.");
}

/* ---- your finger ---- */
const at = (e) => { const b = top.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * W, (e.clientY - b.top) / b.height * H]; };
top.addEventListener("pointerdown", (e) => {
  if (press || (e.button && e.pointerType === "mouse")) return; e.preventDefault(); wake(); top.setPointerCapture(e.pointerId); const [x, y] = at(e), touch = e.pointerType !== "mouse"; press = { id: e.pointerId, x, y, t: e.timeStamp, path: [[x, y, e.timeStamp]], touch, moved: 0, gx: glass.x, gy: glass.y };
  if (looking) return; if (falling) finish(); mug = { x, y, up: 1, fade: 1, lean: null, touched: true };
});
top.addEventListener("pointermove", (e) => {
  const [x, y] = at(e); if (!press) { if (e.pointerType === "mouse" && !looking && !falling) { mug.x = x; mug.y = y; mug.fade = 1; mug.touched = true; } return; } if (e.pointerId !== press.id) return;
  press.moved += hypot(x - press.path.at(-1)[0], y - press.path.at(-1)[1]); for (const c of e.getCoalescedEvents?.() || [e]) press.path.push([...at(c), c.timeStamp]); if (press.path.length > 40) press.path.splice(0, press.path.length - 40); if (looking) { glass.x = min(W, max(0, press.gx + x - press.x)); glass.y = min(H, max(0, press.gy + y - press.y)); } else { mug.x = x; mug.y = y; }
});
const up = (e) => {
  if (!press || e.pointerId !== press.id) return; const p = press, now = e.timeStamp; press = null; if (e.type === "pointercancel") return; const [x, y] = at(e);
  if (looking) { if (p.moved < 14) { glass.x = x; glass.y = y; } return; }
  if (tool === 0) { put({ kind: "spill", x: round(x), y: round(y), r: 14 + 46 * min(1, (now - p.t) / 1100), tilt: null, seed: spare() }); return; }
  /* let go while it's moving and it leans, so you only get part of a ring */
  const last = p.path.at(-1), a = p.path.findLast((q) => last[2] - q[2] >= 40) || p.path[0], ms = max(8, last[2] - a[2]), vx = (last[0] - a[0]) / ms, vy = (last[1] - a[1]) / ms, fast = now - last[2] < 110 && ms < 400 && hypot(vx, vy) * K * 1000 > 190; put({ kind: "ring", x: round(x), y: round(y), r: tool, tilt: fast ? atan2(vy, vx) : null, seed: spare() });
};
top.addEventListener("pointerup", up); top.addEventListener("pointercancel", up); top.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !press) mug.fade = 0; });
top.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], k = e.shiftKey ? 8 : 32, o = looking ? glass : mug; if (d) { e.preventDefault(); o.x = min(W, max(0, o.x + d[0] * k * (looking ? .3 : 1))); o.y = min(H, max(0, o.y + d[1] * k * (looking ? .3 : 1))); mug.fade = 1; mug.touched = true; } else if ((e.key === "Enter" || e.key === " ") && !looking) { e.preventDefault(); wake(); put({ kind: tool ? "ring" : "spill", x: round(mug.x), y: round(mug.y), r: tool || 40, tilt: null, seed: spare() }); } });

/* ---- the tools ---- */
function choose(v) { looking = v === "look"; if (!looking) tool = +v; else best(); for (const b of document.querySelectorAll("#tools button")) b.setAttribute("aria-pressed", String(b.value === v)); top.style.cursor = looking ? "grab" : "none"; top.setAttribute("aria-label", looking ? "The magnifying glass. Arrow keys move it." : "A sheet of paper. Arrow keys move the mug, and Enter puts it down."); mug.fade = looking ? 0 : 1; said = ""; talk(); }
/* look where the most is going on */
function best() {
  let most = 0; const all = sheet.wet.some((q) => q.us > 40) ? sheet.wet : sheet.dried; for (const q of all) { let mx = 0, my = 0; for (let i = 0; i < q.us; i++) { mx += q.X[i] / q.us; my += q.Y[i] / q.us; }
    for (let i = 0; i < q.us; i += 5) { const x = q.X[i], y = q.Y[i]; let n = 0; for (let j = 0; j < q.us; j++) if (abs(q.X[j] - x) < 13 && abs(q.Y[j] - y) < 13) n++; const d = hypot(x - mx, y - my) || 1; n *= .6 + min(1, d / 60); if (n > most) { most = n; glass.x = q.ox + x + (x - mx) / d * 4; glass.y = q.oy + y + (y - my) / d * 4; } } }
}
for (const b of document.querySelectorAll("#tools button")) { const c = b.querySelector("canvas"), h = c.getContext("2d"), v = b.value; c.width = c.height = 45; if (+v) { const u = cup(+v); h.imageSmoothingEnabled = false; h.drawImage(u.art, round(22 - u.pad - (v === "62" ? 1 : 3)), 22 - u.pad); } else if (v === "0") { h.fillStyle = "#3d1b0a"; for (const [x, y, r] of [[21, 22, 11], [29, 17, 6], [13, 28, 6], [36, 31, 2], [9, 12, 2]]) for (let a = -r; a <= r; a++) for (let d = -r; d <= r; d++) if (hypot(a, d) <= r + .3) h.fillRect(x + a, y + d, 1, 1); h.fillStyle = "#f6e7cf"; h.fillRect(16, 16, 2, 2); h.fillRect(19, 16, 2, 2); h.fillRect(16, 19, 2, 2); h.fillRect(19, 19, 2, 2); } else { for (let a = -15; a <= 15; a++) for (let d = -15; d <= 15; d++) { const r = hypot(a, d); if (r <= 14.4) { h.fillStyle = r > 11.4 ? (a + d < 0 ? "#ffd772" : "#c78408") : a + d < -11 ? "#ffffff" : "#d9ecf2"; h.fillRect(18 + a, 18 + d, 1, 1); } } h.fillStyle = "#7a3b18"; for (let i = 0; i < 13; i++) h.fillRect(28 + i, 28 + i, 4, 4); } b.addEventListener("click", () => { wake(); choose(v); }); }
$("fresh").addEventListener("click", () => { clear(); say(""); mug.touched = false; $("keep").disabled = $("send").disabled = true; if (location.hash) history.replaceState(null, "", location.pathname); top.focus({ preventScroll: true }); });

/* ---- watching somebody else's ---- */
function replay(d) { clear(); if (looking) choose("105"); queue = d.map((s, i) => ({ s, at: T + .5 + i * .62 })); $("sheet").scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" }); }
for (const b of document.querySelectorAll("#drawn button")) b.addEventListener("click", () => { wake(); say(""); replay(DRAWN[b.value]); });

/* ---- keeping it and sending it ---- */
$("keep").addEventListener("click", async () => {
  const c = make(1080, 1350), h = c.getContext("2d"); h.imageSmoothingQuality = "high"; h.drawImage(paper, 0, 0, 1080, 1350); h.fillStyle = "#13204d"; h.globalAlpha = .62; h.font = "500 25px Jost,sans-serif"; h.textAlign = "right"; h.fillText("drawn with a mug · officenoun.xyz/mug", 1028, 1306);
  const file = new File([await new Promise((y) => c.toBlob(y, "image/jpeg", .93))], "drawn-with-a-mug.jpg", { type: "image/jpeg" }); if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); say(`Saved. It’s called ${file.name}.`);
});
$("send").addEventListener("click", async () => { const url = `${new URL("./", location.href.split("#")[0])}#${pack(list)}`; if (matchMedia("(pointer:coarse)").matches && navigator.share) { try { await navigator.share({ text: "I drew this with a mug.", url }); return; } catch (e) { if (e.name === "AbortError") return; } } try { await navigator.clipboard.writeText(url); say("The link’s copied. They’ll see it dry."); } catch { say(url); } });

/* ---- every frame ---- */
function size() { const b = top.getBoundingClientRect(); dpr = min(3, window.devicePixelRatio || 1); K = b.width / W; const w = round(b.width * dpr), h = round(b.height * dpr); if (top.width !== w || top.height !== h) { top.width = w; top.height = h; } }
let lens = null, before = 0;
function draw(ms) {
  requestAnimationFrame(draw); const dt = min(.05, (ms - before) / 1000 || .016); before = ms; T += dt;
  while (queue.length && queue[0].at <= T && !falling) put2(queue.shift().s);
  if (falling) { const f = falling; f.t += dt; if (!f.done && f.t > .1) { land(f.s); f.done = true; } if (f.t > .5) { if (f.s.kind === "ring") lift(); falling = null; if (matchMedia("(pointer:coarse)").matches || f.auto) mug.fade = 0; } }
  if (sheet.step(dt)) sheet.paint(pg); talk(); const k = K * dpr; g.clearRect(0, 0, top.width, top.height);
  if (looking) { const R = round(min(132 * dpr, top.width * .36)), z = 31 * dpr / SEAT / 1.24; if (!lens || lens.width !== R * 2) lens = make(R * 2, R * 2); const n = closer(lens.getContext("2d"), sheet, paper, glass.x, glass.y, R * 2, R * 2, z, T); feet(n.walking, dt); const cx = min(top.width - R * .7, max(R * .7, glass.x * k)), cy = min(top.height - R * .7, max(R * .7, glass.y * k)); looked(cx, cy, R); }
  else if (falling && falling.s.kind === "ring") { const f = falling, u = f.t < .1 ? 1 - f.t / .1 : f.t < .3 ? 0 : (f.t - .3) / .2; hold(g, f.s.r, f.s.x * k, f.s.y * k, u, k, { lean: f.s.tilt, fade: f.t > .4 && f.auto ? 1 - (f.t - .4) / .1 : 1 }); }
  else if (press && tool === 0) { const r = (14 + 46 * min(1, (performance.now() - press.t) / 1100)) * k; g.fillStyle = "rgba(61,27,10,.42)"; g.beginPath(); g.ellipse(mug.x * k, mug.y * k, r, r, 0, 0, 7); g.fill(); }
  else if (tool && mug.fade > 0 && !queue.length) hold(g, tool, mug.x * k, mug.y * k + (mug.touched || still ? 0 : sin(T * 2.4) * 5 * k), 1, k, { fade: mug.fade });
}
function put2(s) { put(s); if (falling) falling.auto = true; }
function looked(x, y, R) {
  g.save(); g.translate(x, y); g.lineCap = "round"; g.strokeStyle = "rgba(40,20,8,.25)"; g.lineWidth = R * .2; g.beginPath(); g.moveTo(R * .78 + R * .05, R * .78 + R * .09); g.lineTo(R * 1.4, R * 1.46); g.stroke(); g.strokeStyle = "#7a3b18"; g.lineWidth = R * .17; g.beginPath(); g.moveTo(R * .76, R * .76); g.lineTo(R * 1.36, R * 1.36); g.stroke();
  g.fillStyle = "rgba(40,20,8,.2)"; g.beginPath(); g.arc(R * .04, R * .07, R * 1.05, 0, 7); g.fill(); g.save(); g.beginPath(); g.arc(0, 0, R, 0, 7); g.clip(); g.drawImage(lens, -R, -R); const v = g.createRadialGradient(0, 0, R * .72, 0, 0, R); v.addColorStop(0, "rgba(60,30,10,0)"); v.addColorStop(1, "rgba(60,30,10,.34)"); g.fillStyle = v; g.fillRect(-R, -R, R * 2, R * 2); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = R * .035; g.beginPath(); g.arc(0, 0, R * .88, PI * 1.08, PI * 1.36); g.stroke(); g.restore();
  g.lineWidth = R * .085; g.strokeStyle = "#c78408"; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); g.lineWidth = R * .045; g.strokeStyle = "#ffcf5c"; g.beginPath(); g.arc(-R * .012, -R * .016, R, PI * .8, PI * 1.72); g.stroke(); g.restore();
}
(async () => {
  await Promise.all([document.fonts.load("700 54px Jost"), document.fonts.load("500 34px Jost")]).catch(() => {}); const [art, ink] = await Promise.all([img("grounds.png"), letterhead()]); setArt(art); sheet = new Sheet(W, H, { print: ink }); blank = sheet.px.slice(); sheet.paint(pg); size(); addEventListener("resize", size); top.style.cursor = "none"; const sent = unpack(location.hash.slice(1));
  if (sent) { $("t").textContent = "Somebody drew this with a mug."; $("lead").textContent = "Nothing else, just a mug. Watch it dry, then draw them one back."; mug.fade = 0; replay(sent); } else if (location.hash.length > 1) say("That link’s been spilled on. Here’s a clean sheet."); $("sheet").classList.add("on"); requestAnimationFrame(draw);
})();
addEventListener("hashchange", () => location.reload());
