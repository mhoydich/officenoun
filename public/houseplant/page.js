import { W, H, FEET, LONG, ALL, STEPS, CANS, PEOPLE, load, garden, who as noun } from "./garden.js";
import { some } from "../chairs/rules.js";
import { PLACE, API, FULL, words, tally, says, count, today, when } from "./rota.js";
const $ = (id) => document.getElementById(id), view = $("view"), c = view.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, t0 = performance.now(), now = () => (performance.now() - t0) / 1000, MUG = PEOPLE.mug;
const as = (w) => ({ ...w, accessory: "none" }), pick = (l) => l[Math.floor(Math.random() * l.length)], keep = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch { /* a private window */ } return null; };
let me = some(), n = 0, list = [], known = false, busy = false, done = keep("office-plant") === today(), shown = 0, grow, night = false, caller = null, say = [], here = [{ who: MUG, x: 150 }], raf = 0, until = 0, hops = {};
const nod = (k, t) => { const q = (t - (hops[k] ?? -9)) / .26; return calm || q <= 0 || q >= 1 ? 0 : Math.sin(q * Math.PI); };
function draw() { const t = now(); garden(c, { t, calm, n: shown, grow, night, caller, say, here: here.map((p, i) => ({ ...p, hop: nod(i, t) })) }); }
function tick() { draw(); raf = now() < until && !document.hidden ? requestAnimationFrame(tick) : 0; } const go = (s = .5) => { until = Math.max(until, now() + s); if (calm) draw(); if (!raf) raf = requestAnimationFrame(tick); }, wait = (s) => new Promise((ok) => setTimeout(ok, calm ? Math.min(s, .4) * 1000 : s * 1000));
/* a switch, some drips, and something growing in the dark */
let ac = null; function wake() { try { if (!ac) { if (navigator.audioSession) navigator.audioSession.type = "playback"; ac = new (window.AudioContext || window.webkitAudioContext)(); } if (ac.state === "suspended") ac.resume(); } catch { ac = null; } }
function tone(f, g, d, at = 0, type = "sine", to = f) { if (!ac) return; try { const a = ac.currentTime + .01 + at, o = ac.createOscillator(), e = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, a); if (to !== f) o.frequency.exponentialRampToValueAtTime(to, a + d); e.gain.setValueAtTime(0, a); e.gain.linearRampToValueAtTime(g, a + .004); e.gain.exponentialRampToValueAtTime(.0001, a + d); o.connect(e).connect(ac.destination); o.start(a); o.stop(a + d + .05); } catch { /* it's quiet, that's all */ } }
const hz = (m) => 440 * 2 ** ((m - 69) / 12), click = () => { tone(900, .22, .05, 0, "triangle"); tone(120, .3, .09); }, creep = () => [40, 43, 47, 46, 40, 43, 47, 46, 45, 43, 40].forEach((m, i) => tone(hz(m + 12), .11, .16, i * .2, "triangle")), drip = () => { for (let i = 0; i < 8; i++) tone(700 + Math.random() * 500, .07, .08, i * .08, "sine", 1900); }, rise = (k) => [43, 47, 50, 55, 59, 62, 67, 71, 74, 79, 83, 86].slice(0, Math.min(12, 4 + k)).forEach((m, i) => tone(hz(m + 12), .09, .4, i * .04, "triangle")), tune = (ns, g = .09) => ns.forEach((m, i) => tone(hz(m), g, .3, i * .16, "triangle"));
function speak(x, lines, secs, mid, z) { const t = now(); say = [{ x, lines, at: t, till: t + secs, mid, z }]; hops[x < 300 ? 0 : 1] = t; go(secs + .1); }
/* how it's doing, everywhere */
const size = () => Math.min(n, STEPS.length);
async function look() { try { const r = await fetch(`${API}?to=${encodeURIComponent(PLACE)}&since=0`, { signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error("no"); const d = tally(await r.json()); if (d.n >= n) { n = d.n; list = d.list; } known = true; } catch { /* the tap's stuck */ } return known; }
function line() { if (!known) return "We can’t see it from here just now. Try again in a minute."; return n ? `${count(n)} ${says(n)}` : `${count(0)} ${says(0)}`; }
function tell() {
  $("so").textContent = line(); $("water").disabled = busy || !known || done; $("water").textContent = done ? "You’ve done it today" : "Water it when nobody’s looking"; $("other").hidden = done; $("suspects").hidden = !list.length; $("many").textContent = count(n);
  $("faces").replaceChildren(...list.slice(-12).reverse().map((p) => { const li = document.createElement("li"), k = document.createElement("canvas"), b = document.createElement("b"); k.width = k.height = 176; k.setAttribute("role", "img"); k.setAttribute("aria-label", `Somebody seen near the plant (${p.who.head})`); noun(k.getContext("2d"), as(p.who), 88, 176, { S: 5 }); b.textContent = "“Not me.”"; li.append(k, b, when(p.at)); return li; }));
  view.setAttribute("aria-label", `An office with a plant in a pot. ${line()}`);
}
async function water() {
  if (busy || done || !known) return; busy = true; wake(); tell(); $("so").textContent = "Shh."; say = []; click(); night = true; here = []; const can = pick(CANS); go(5); const t = now(); caller = { at: t + .25, who: as(me), can }; creep(); load(size() + 1, [can]).then(() => go(.1));
  const sent = fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: PLACE, from: { name: "somebody near the plant", kind: "human" }, kind: "note", body: words(me) }) }).then(async (r) => { const j = await r.json().catch(() => ({})); return r.ok && j.ok !== false; }).catch(() => false);
  await wait(.25 + LONG * .4); drip(); await wait(LONG * .34); const ok = await sent;
  if (ok) { n++; list = [...list, { at: Date.now(), who: me }]; done = true; keep("office-plant", today()); if (size() > shown) { shown = size(); grow = now(); rise(shown); } go(4); } await wait(LONG * .26 + .5);
  click(); night = false; caller = null; here = [{ who: MUG, x: 150 }, { who: as(me), x: 400, flip: true }]; busy = false; if (!ok) { tell(); $("so").textContent = "The tap’s stuck. Try again in a minute."; go(.3); return; }
  tell(); go(.4); await wait(.7); speak(150, ["who’s been watering it?"], 1.9, 420); tune([74, 74, 76, 74, 72, 79]); await wait(1.95); speak(400, ["not me."], 2.4, 430, 86); tune([67, 64], .12);
}
$("water").onclick = water; view.onclick = water; $("other").onclick = () => { const was = me.head; while (me.head === was) me = some(); here = [{ who: MUG, x: 150 }, { who: as(me), x: 400, flip: true }]; hops[1] = now(); go(.4); };
$("friend").onclick = async () => { const d = { title: "Somebody should water the plant", text: "somebody should water the plant.", url: `${PLACE}/` }; if (matchMedia("(pointer: coarse)").matches && navigator.share) { try { await navigator.share(d); } catch { /* they changed their mind */ } return; } try { await navigator.clipboard.writeText(d.url); $("friend").textContent = "Copied. Send it to somebody"; setTimeout(() => { $("friend").textContent = "Ask somebody else to do it"; }, 2600); } catch { prompt("Here’s the link", d.url); } };
await load(0); draw(); await look(); shown = size(); await load(shown); tell(); draw(); if (!n) speak(150, ["somebody should", "water that."], 4, 260); document.addEventListener("visibilitychange", () => { if (!document.hidden) go(.2); });
/* somebody else might be at it */
let looks = 0; setInterval(async () => { if (document.hidden || busy || looks++ > 40) return; const was = n; await look(); if (busy) return; if (n > was) { await load(size()); if (size() > shown) { shown = size(); grow = now(); } go(1); } tell(); }, 30000);
export { ALL, FULL, W, H, FEET };
