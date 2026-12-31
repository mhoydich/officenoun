/* you throw it. he sweeps it */
import { load, street } from "./street.js";
import { connect } from "./line.js";
import { wake, toss as puff, brush, boom } from "./sound.js";
import { show } from "./coin.js";
import { hat } from "./hat.js";
import { ROOM, API, DAWN, LINES, n, words, total, wave, across, next, wait, post } from "./tally.js";
const $ = (id) => document.getElementById(id), cv = $("street"), c = cv.getContext("2d"), still = matchMedia("(prefers-reduced-motion:reduce)"), KEEP = "confetti-2026", sends = /(^|\.)officenoun\.xyz$/.test(location.hostname);
let W = 0, H = 0, s = null, mine = 0, left = 0, seen = true, was = 0, hand = 0, held = null, zone = null, said = 0, lastSay = "", old = { sum: 0, who: 0 }, broom = 0, sent = 0;
try { const k = JSON.parse(localStorage.getItem(KEEP) || "null"); if (k) { mine = Math.max(0, Math.min(1e6, Math.floor(Number(k.mine) || 0))); left = Math.max(0, Math.min(mine, Math.floor(Number(k.left) || 0))); } } catch { /* start again, then */ }
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify({ mine, left })); } catch { /* it's only a count */ } }, el = (t, x) => { const e = document.createElement(t); e.textContent = x; return e; };
function size() { const b = cv.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = cv.width = Math.round(b.width * d); H = cv.height = Math.round(b.height * d); s = street(W, H); s.lay(Math.min(520, 60 + old.sum / 40)); }
const speak = (t) => { if (!t || t === lastSay) return; lastSay = t; said = performance.now(); s.say(t); $("says").textContent = t; };
function count() { $("mine").textContent = mine ? `You’ve thrown ${n(mine)} ${mine === 1 ? "bit" : "bits"}.` : "Nobody’s looking. Go on."; $("x").href = post(Math.max(1, mine)); const k = Math.min(5000, mine - left); $("leave").disabled = k < 1; $("leave").textContent = k >= 1 ? `Leave him my ${n(k)}` : left ? "He’s got yours" : "Leave him mine"; }
function throwAt(x, y, many = 26) { wake(); s.toss(x * W, y * H, many); mine += many; puff(Math.min(1, many / 26)); $("hint").hidden = true; count(); keep(); const now = performance.now(); if (now - sent > 220) { sent = now; line.toss(wave(x)); } if (now - said > 5200 && Math.random() < .42) speak(LINES[Math.floor(Math.random() * LINES.length)]); }
const at = (e) => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
/* a tap throws a handful, and so does every bit of a drag. scrolling the page still scrolls it */
cv.addEventListener("pointerdown", (e) => { held = { id: e.pointerId, p: at(e), n: 0 }; if (e.pointerType !== "touch") { throwAt(...held.p); held.n = 1; } }); cv.addEventListener("pointermove", (e) => { if (!held || e.pointerType === "touch" && e.pointerId !== held.id) return; const p = at(e); if (Math.hypot((p[0] - held.p[0]) * W, (p[1] - held.p[1]) * H) > 46 * s.S) { held.p = p; held.n++; throwAt(...p, 9); } }); addEventListener("pointerup", (e) => { if (held && e.pointerId === held.id) { if (!held.n) throwAt(...held.p); held = null; } }); addEventListener("pointercancel", () => { held = null; });
$("throw").addEventListener("click", () => throwAt(.18 + Math.random() * .64, .62, 40));

/* the big one, whenever somewhere gets to midnight */
let world = null; async function clock() { try { world ||= await (await fetch("/2027/world.json")).json(); } catch { return; } tick(); setInterval(tick, 1000); }
function tick() { const t = Date.now(), z = next(world, t); if (zone && (!z || z.at !== zone.at) && t - zone.at < 60000) midnight(zone); zone = z; $("next").textContent = z ? `Next midnight: ${z.place}, ${wait(z.at - t)}. There’s a big one when it gets there.` : "Every midnight’s been. He’s nearly done."; }
function midnight(z) { boom(); for (let i = 0; i < 5; i++) setTimeout(() => s.cannon(still.matches ? 60 : 260), i * 420); speak(`happy new year, ${z.place.toLowerCase().slice(0, 22)}.`); }

/* ---- everybody's ---- */
async function look() { try { const j = await (await fetch(`${API}?to=${encodeURIComponent(ROOM)}&limit=400`, { signal: AbortSignal.timeout(9000) })).json(); old = total(j.messages); told(); } catch { /* he'll count it later */ } }
function told() { $("all").textContent = old.who ? `${old.who === 1 ? "One person has" : n(old.who) + " people have"} left him ${n(old.sum)} so far.` : ""; $("all").hidden = !old.who; }
$("leave").addEventListener("click", async () => {
  const k = Math.min(5000, mine - left), b = $("leave"); if (k < 1) return; b.disabled = true;
  try { if (sends) { const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "append", to: ROOM, from: { name: "somebody on the street " + (1000 + Math.floor(Math.random() * 9000)), kind: "human" }, kind: "note", body: words(k) }), signal: AbortSignal.timeout(12000) }); if (!r.ok) throw new Error(r.status); } left += k; old = { sum: old.sum + k, who: old.who + 1 }; keep(); told(); count(); speak("got it. thanks, i think."); } catch { b.disabled = false; $("all").textContent = "That blew away. Try it again in a minute."; $("all").hidden = false; }
});
$("pic").addEventListener("click", async () => {
  const p = document.createElement("canvas"); p.width = 1080; p.height = 1350; const g = p.getContext("2d"), q = street(1080, 1350, { seed: 7 + mine, many: 2 }); q.lay(Math.min(1500, 240 + mine)); q.cannon(300); q.toss(300, 700, 70); q.toss(780, 620, 70); for (let i = 0; i < 80; i++) q.step(1 / 60); for (let i = 0; i < 5; i++) { q.toss(200 + 170 * i, 520, 26); q.step(1 / 30); } q.draw(g); g.fillStyle = "#13204d"; g.font = "700 46px Jost"; const t = `I threw ${n(Math.max(1, mine))}. He’s still sweeping.`, w = g.measureText(t).width; g.fillStyle = "rgba(19,32,77,.94)"; g.fillRect(0, 1262, 1080, 88); g.fillStyle = "#fff1d2"; g.textBaseline = "middle"; g.fillText(t, 30, 1307); g.font = "700 27px Jost"; g.textAlign = "right"; g.fillText(w < 640 ? "officenoun.xyz/confetti" : "@officenoun", 1052, 1308);
  p.toBlob(async (b) => { const f = new File([b], "confetti.png", { type: "image/png" }); if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } } const a = el("a", ""); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, "image/png");
});

/* ---- */
function loop(t) { requestAnimationFrame(loop); if (!seen) { was = t; return; } const dt = Math.min(.05, (t - was) / 1000); was = t; hand -= dt; if (hand <= 0 && !still.matches) { s.drop(Math.floor(Math.random() * 3), 7); hand = 1.1 + Math.random() * 2.4; } const k = still.matches ? .35 : 1; s.step(dt * k); broom -= dt * k; if (broom <= 0) { broom = Math.PI * 2 / 5.2; brush(); } s.draw(c, { dawn: Date.now() > DAWN ? 1 : 0 }); }
let line = { toss() {} }; show($);
function start() { hat($); load().then(async () => { size(); line = connect({ here: (k) => { $("here").textContent = k > 1 ? `There are ${n(k)} of you out here.` : ""; $("here").hidden = k < 2; }, toss: (e) => { const x = across(e); if (x !== null) s.toss(x * W, H * (.45 + Math.random() * .2), 18); } }); count(); was = performance.now(); requestAnimationFrame(loop); new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(cv); clock(); await look(); s.lay(Math.min(420, old.sum / 40)); }); let z = 0; addEventListener("resize", () => { clearTimeout(z); z = setTimeout(() => { if (Math.abs(cv.getBoundingClientRect().width * Math.min(2, devicePixelRatio || 1) - W) > 2) size(); }, 180); }); }
if (window.OfficeStaffData) start(); else addEventListener("DOMContentLoaded", start);
