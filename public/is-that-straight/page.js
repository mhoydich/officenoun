/* you stand back and say, and the other two have got the hammer */
import { ART, MINE, PUSHES, TAPS, ending, keep, leaning, message, nudge } from "./hang.js";
import { H, W, at, draw, ready } from "./scene.js";
import { bang, coo, creak, groan, mute, pluck, wake } from "./sound.js";
const $ = (id) => document.getElementById(id), view = $("view"), c = view.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, wait = (ms) => new Promise((ok) => setTimeout(ok, calm ? Math.min(ms, 350) : ms)), io = (k) => k * k * (3 - 2 * k);
let s, go = 0, step = "one", touched = false, mine = 0, pushed = 0, busy = false, until = 0, running = false;
const now = () => performance.now() / 1000, paint = () => draw(c, s, now());
function kick(sec) { until = Math.max(until, now() + sec); if (!running) { running = true; requestAnimationFrame(frame); } } function frame() { paint(); if (now() < until) requestAnimationFrame(frame); else { running = false; paint(); } }
function tween(sec, f) { if (calm) { f(1); paint(); return Promise.resolve(); } kick(sec + .1); const t0 = now(); return new Promise((ok) => { const tick = () => { const k = Math.min(1, (now() - t0) / sec); f(k); if (k < 1) requestAnimationFrame(tick); else ok(); }; tick(); }); }
/* it swings past, comes back, and settles */
const swing = (p, to, sec = .9) => { const from = s.a[p]; return tween(sec, (k) => { const t = k * sec; s.a[p] = k >= 1 ? to : to + (from - to) * Math.exp(-t * 6.5) * Math.cos(t * 13); }); };
const say = (t, who, what) => { $("now").textContent = t; if (who === undefined) s.say = null; else { s.who = who; s.say = what; } paint(); };
function buttons() { for (const id of ["left", "right", "there"]) $(id).hidden = step !== "one"; const label = { nail: "Put a second nail in it", wall: "Do the next one", back: "Stand back and have a look", out: "Push the building", send: "Send it to whoever hangs things at your place" }[step]; $("go").hidden = !label; $("go").textContent = label || ""; $("again").hidden = step !== "send"; view.classList.toggle("tap", step === "wall"); }
const to = (st, focus = true) => { step = st; const had = document.activeElement && document.activeElement.matches("button.act") || document.activeElement === document.body; buttons(); if (focus && had && !$("go").hidden) $("go").focus({ preventScroll: true }); };
const LIKE = ["like that?", "how’s that?", "more?", "now?", "is that it?"]; let said = 0;
async function push(side) {
  if (busy || step !== "one") return; busy = true; wake(); touched = true; const d = nudge() * (side ? -1 : 1), a = s.a[MINE]; s.say = null; pluck(side ? -5 : -8, side ? .5 : -.5); const up = tween(.3, (k) => { s.hop[side] = Math.sin(Math.PI * k); if (k >= 1) s.hop[side] = 0; }); await wait(140); const sw = swing(MINE, keep(a + d)); await up; const like = LIKE[said++ % LIKE.length]; say("", side, like); $("now").textContent = `“${like[0].toUpperCase()}${like.slice(1)}”`; await sw; busy = false;
}
async function there() {
  if (busy || step !== "one") return; busy = true; wake();
  if (!touched) { bang(0); say("You’re right. It was fine.", 1, "is it?"); await wait(1700); say(""); await back(); busy = false; return; }
  mine = s.a[MINE]; say("There.", 1, "there."); pluck(7, .5); await wait(1150); say("Hang on."); creak(); const g = -s.lean; await tween(1.45, (k) => { const st = io(Math.floor(k * 7) / 7 * .75 + k * .25); s.a[MINE] = mine + (g - mine) * st; }); s.a[MINE] = g; say("It’s gone back.", 0, "maybe it’s|the picture."); to("nail"); busy = false;
}
async function nail() { busy = true; s.say = null; pluck(-8, -.5); await Promise.all([tween(.3, (k) => { s.hop[0] = k < 1 ? Math.sin(Math.PI * k) : 0; }), swing(MINE, mine, .6)]); s.nailed[MINE] = true; bang(0); paint(); say("That’s not going anywhere."); await wait(1300); s.big = false; say("There are eight more, and none of them are straight.", 1, "none of these|are straight."); pluck(-12, 0); to("wall"); count(); busy = false; await wait(2400); if (step === "wall" && s.say) { s.say = null; paint(); } }
const count = () => { const n = TAPS.filter((p) => !s.nailed[p]).length; $("go").textContent = n === 8 ? "Straighten one" : n ? `Do the next one (${n} to go)` : ""; return n; };
function fix(p) {
  if (step !== "wall" || p < 0 || s.nailed[p]) return; wake(); s.say = null; s.nailed[p] = true; const i = TAPS.filter((q) => s.nailed[q]).length; bang(i, [-.6, 0, .6][p % 3]); swing(p, 0, .7); s.look = [1, 0, 2][p % 3]; const n = count(); if (n) say(n === 1 ? "One to go." : `${n} to go.`); else done();
}
async function done() { to("none"); say("That’s all nine.", 1, "there."); await wait(900); to("back"); }
async function back() {
  busy = true; s.say = null; $("go").hidden = true; for (const id of ["left", "right", "there"]) $(id).hidden = true; if (!touched) { s.big = false; paint(); await wait(600); } say("Oh."); groan(0); const l = s.lean; await tween(1.7, (k) => { s.cam = l * io(k); }); await wait(800); s.cam = 0; s.out = true; paint(); say(touched ? "It’s the building. They were straight when you started. So was the lamp." : "It’s the building. They’ve been straight the whole time. So’s the lamp."); await wait(900); tween(1.1, (k) => { s.bird = k; }).then(() => { coo(); paint(); }); await wait(700); pushed = 0; to("out"); busy = false;
}
async function shove() {
  if (busy) return; busy = true; wake(); const from = s.lean, aim = leaning(go) * PUSHES[pushed]; groan(pushed); const loose = !touched; $("now").textContent = ["Go on.", "It’s moving.", "Nearly.", "There."][pushed]; await tween(1.05, (k) => { const t = k * 1.05; s.lean = k >= 1 ? aim : aim + (from - aim) * Math.exp(-t * 5) * Math.cos(t * 9); s.flap = k < 1 ? Math.max(0, Math.sin(k * Math.PI)) * .9 : 0; if (loose) s.a.fill(-s.lean); }); pushed++;
  if (pushed < PUSHES.length) { $("go").textContent = ["", "And again", "Nearly", "One more"][pushed]; busy = false; return; } s.lean = 0; $("go").hidden = true; coo(); await wait(1200); s.out = false; s.big = false; s.cam = 0; s.look = 0; for (let p = 0; p < 9; p++) s.a[p] = touched && p === MINE ? mine : 0; bang(8); say(ending(mine, touched)); to("send"); busy = false;
}
async function send() { const text = message(mine, touched), url = "https://officenoun.xyz/is-that-straight/"; if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ text, url }); } catch { /* they changed their mind */ } return; } try { await navigator.clipboard.writeText(`${text} ${url}`); $("go").textContent = "Copied. Paste it to them."; } catch { $("now").textContent = `${text} ${url}`; } }
function start() { const l = leaning(go); s = { lean: l, cam: 0, a: Array(9).fill(-l), nailed: Array(9).fill(false), big: true, hop: [0, 0], say: "is that straight?", who: 0, look: 0, out: false, bird: 0, flap: 0 }; touched = false; mine = 0; pushed = 0; said = 0; $("now").textContent = go ? "New wall. Same two." : "“Is that straight?”"; step = "one"; buttons(); paint(); }
$("left").onclick = () => push(0); $("right").onclick = () => push(1); $("there").onclick = there; $("go").onclick = () => { wake(); if (busy) return; if (step === "nail") nail(); else if (step === "wall") fix(TAPS.find((p) => !s.nailed[p])); else if (step === "back") back(); else if (step === "out") shove(); else if (step === "send") send(); };
$("again").onclick = () => { go++; start(); $("left").focus({ preventScroll: true }); }; $("sound").onclick = () => { const on = mute(); $("sound").textContent = on ? "Turn the sound off" : "Turn the sound on"; };
view.onpointerdown = (e) => { if (step !== "wall" || busy) return; const r = view.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H); fix(at((e.clientX - r.left - (r.width - W * k) / 2) / k, (e.clientY - r.top - (r.height - H * k) / 2) / k)); };
$("art").replaceChildren(...ART.map((a) => { const li = document.createElement("li"), t = document.createElement("a"); t.href = a.url; t.textContent = a.title; li.append(t, `, ${a.by}, ${a.when}`); return li; }));
start(); await Promise.all([ready, document.fonts.load("700 46px Jost").catch(() => {})]); paint(); window.straight = { get s() { return s; }, get step() { return step; }, get busy() { return busy; }, get mine() { return mine; } };
