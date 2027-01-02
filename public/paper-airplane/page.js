import { tidy, face, faceOf } from "../ate-it/words.js";
import { pose, view, paper, LETTER, A4 } from "./fold.js";
import { sheet } from "./letter.js";
import { W, H, at, FAR, IN, OUT } from "./way.js";
import { fly, person, YELLOW } from "./hall.js";
import * as Q from "./rules.js";
const $ = (i) => document.getElementById(i), C = $("c"), c = C.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches, ez = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;
const MAILBOX = { head: "mailbox", body: "darkbrown", glasses: "square yellow saturated" }, BAR = document.body.dataset;
let got = Q.fromHash(location.hash), now = got ? "far" : "write", began = 0, tex, hall, raf = 0, hop = -9, ac;
/* the sound of paper */
function sound(kind, when = 0, g = 1) {
  try { if (!ac) { if (navigator.audioSession) navigator.audioSession.type = "ambient"; ac = new (window.AudioContext || window.webkitAudioContext)(); } if (ac.state === "suspended") ac.resume(); } catch { return; } const l = kind === "crease" ? .2 : kind === "air" ? .5 : .12, n = Math.floor(ac.sampleRate * l), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let k = 0;
  for (let i = 0; i < n; i++) { const u = i / n; if (kind === "crease") { k = k * .7 + (Math.random() < .02 ? Math.random() * 2 - 1 : 0); d[i] = (k * 1.5 + (Math.random() * 2 - 1) * .14) * Math.sin(Math.PI * u) ** .6; } else if (kind === "air") d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * u) ** 2 * .5; else d[i] = (Math.sin(i / ac.sampleRate * 2 * Math.PI * 190) + (Math.random() * 2 - 1) * .4) * Math.exp(-u * 7); }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = b; f.type = "bandpass"; f.Q.value = .5; f.frequency.value = kind === "crease" ? 3600 : kind === "air" ? 1100 : 420; v.gain.value = .7 * g; s.connect(f).connect(v).connect(ac.destination); s.start(ac.currentTime + when);
}
/* what you've written, or what they have */
const typed = () => ({ note: Q.say($("note").value).trim() || Q.ONES[0], to: tidy($("to").value).trim(), from: tidy($("from").value).trim() }), words = () => got || typed();
const write = () => { tex = sheet(words(), 120, { legal: true }); }, them = () => { const n = got ? got.from : typed().to; return n ? face(faceOf(n)) : MAILBOX; };
/* where the paper is in each of these, and how long it takes */
const LAST = { fold: 2.9, throw: 2.15, in: 3.55, open: 2.1 }, FLAT = { spin: -2, tip: 7, k: 97, x: 556, y: 128 }, HAND = { spin: 7, tip: 57, k: 66, x: 566, y: 560 }, FLOOR = { spin: 158, tip: 54, k: 66, x: 470, y: 1030 };
const hold = (a, b, u, f, been = f) => paper(c, tex, { p: pose(f, been), V: view({ spin: lerp(a.spin, b.spin, u), tip: lerp(a.tip, b.tip, u) }), x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), k: lerp(a.k, b.k, u), ...YELLOW });
function draw(ms) {
  const t = (ms - began) / 1000; c.setTransform(C.width / W, 0, 0, C.width / W, 0, 0); c.imageSmoothingQuality = "high"; c.drawImage(hall, 0, 0, W, H); const j = (ms - hop) / 1000, up = j > 0 && j < .34 ? Math.sin(Math.PI * j / .34) * 7 : 0; const show = now !== "write" && now !== "read" && now !== "open"; if (show || now === "fold") person(c, them(), ...FAR, { hop: up, left: true, big: 1.15 });
  if (now === "write") hold(FLAT, FLAT, 0, 0); else if (now === "fold") { const f = 5 * Math.min(1, t / LAST.fold); hold(FLAT, HAND, ez((f - 2.6) / 2.4), f); } else if (now === "ready") { const q = { ...HAND, y: HAND.y + Math.sin(t * 2.4) * 9, spin: HAND.spin + Math.sin(t * 1.7) * 1.2 }; hold(q, q, 0, 5); }
  else if (now === "throw") { if (t < 1.95) { const u = ez(t / .5); fly(c, OUT, t, tex, lerp(1.55, .95, u)); } else there(); } else if (now === "gone") there();
  else if (now === "in") { if (t < 3.3) fly(c, IN, t, tex, lerp(.95, 1.25, ez((t - 2.2) / 1.1))); else { const u = Math.min(1, (t - 3.3) / .25); hold({ ...FLOOR, k: 56, y: 905 }, FLOOR, ez(u), 5); } } else if (now === "here") hold(FLOOR, FLOOR, 0, 5);
  else if (now === "open") { const u = Math.min(1, t / LAST.open), w = 190 * Math.sin(Math.PI * Math.min(1, u * 1.15)); hold({ ...FLOOR, x: FLOOR.x + w }, { ...FLAT, x: FLAT.x + w * .4 }, ez(u * 1.25), 5 * (1 - ez(u)), 5); } else if (now === "read") hold(FLAT, FLAT, 0, 0, 5);
}
/* it got there. it's on the floor next to them */
function there() { const [x, y, s] = at(FAR[0] + 1.5, 0, FAR[1]), k = s * 1.3 / 11; paper(c, tex, { p: pose(5), V: view({ spin: 90, tip: 64, lean: 4 }), x: x + 40, y: y - 4, k, ...YELLOW }); }
function go(next) { now = next; began = performance.now(); BAR.now = now; label(); if (!raf) raf = requestAnimationFrame(tick); }
function tick(ms) { raf = 0; const t = (ms - began) / 1000, l = LAST[now]; if (l && (still || t >= l)) { if (now === "fold") go("ready"); else if (now === "throw") { hop = ms; sound("thup", 0, .25); go("gone"); } else if (now === "in") go("here"); else if (now === "open") go("read"); } draw(ms); if (LAST[now] || (now === "ready" && !still) || ms - hop < 400) raf = raf || requestAnimationFrame(tick); }
const redraw = () => { if (!raf) raf = requestAnimationFrame(tick); };
/* the button, and what it says */
function label() {
  const w = words(), A = { write: "Fold it", fold: "Folding…", ready: "Throw it", throw: "There it goes", gone: "Send it to them", far: "Hold on", in: "Here it comes", here: "Open it", open: "Opening it", read: "Throw one back" }; $("go").textContent = A[now]; $("go").disabled = Boolean(LAST[now]) || now === "far"; $("again").hidden = now !== "gone" && now !== "read" && now !== "ready"; $("again").textContent = now === "read" ? "Write my own" : "Start again"; $("print").hidden = now === "far" || now === "in" || now === "here" || now === "open"; C.style.touchAction = now === "ready" ? "none" : "pan-y"; $("form").hidden = Boolean(got);
  $("told").textContent = now === "ready" ? "Or flick it." : now === "gone" ? `It got there. ${w.to || "They"}${w.to ? " doesn’t" : " don’t"} know yet.` : got ? now === "read" ? `It says: ${w.note}${w.from ? ` From ${w.from}.` : ""}` : Q.thrown(got) : ""; C.setAttribute("aria-label", now === "write" || now === "read" ? `A yellow sheet of paper in an old post office hall. It says: ${w.note}` : now === "gone" ? "The paper airplane’s at the far end of the hall, on the floor next to somebody." : "A yellow paper airplane in a long, empty, old post office hall.");
}
function fold() { write(); for (let i = 0; i < 5; i++) sound("crease", .08 + i * .57, .8); go("fold"); }
function toss() { if (now !== "ready") return; sound("air"); go("throw"); }
async function send() { const url = Q.PLACE + Q.toHash(words()), text = "i threw this at you."; if (matchMedia("(pointer: coarse)").matches && navigator.share) { try { await navigator.share({ title: "A paper airplane", text, url }); } catch { /* they changed their mind */ } return; } try { await navigator.clipboard.writeText(url); $("go").textContent = "Copied. Paste it to them"; setTimeout(label, 2600); } catch { prompt("Here’s the link", url); } }
$("go").onclick = () => { if (now === "write") fold(); else if (now === "ready") toss(); else if (now === "gone") send(); else if (now === "here") { for (let i = 0; i < 4; i++) sound("crease", .05 + i * .4, .8); go("open"); } else if (now === "read") back(); };
function clear(to = "", from = "") { got = null; history.replaceState(null, "", location.pathname); $("to").value = to; $("from").value = from; write(); go("write"); }
function back() { const w = got; clear(w ? w.from : "", w ? w.to : ""); $("note").value = ""; write(); redraw(); $("note").focus(); }
$("again").onclick = () => { if (got) { clear(); return; } write(); go("write"); };
$("one").onclick = () => { $("note").value = Q.next(typed().note); change(); };
const change = () => { if (got) return; write(); if (now !== "write") go("write"); else { label(); redraw(); } };
for (const i of ["note", "to", "from"]) $(i).addEventListener("input", change);
$("form").addEventListener("submit", (e) => { e.preventDefault(); document.activeElement?.blur(); C.scrollIntoView({ block: "nearest" }); });
/* flick it */
let down = null; C.addEventListener("pointerdown", (e) => { down = { y: e.clientY, x: e.clientX, t: e.timeStamp }; if (now === "ready") C.setPointerCapture(e.pointerId); }); C.addEventListener("pointerup", (e) => { if (!down) return; const dy = e.clientY - down.y, dx = e.clientX - down.x, dt = e.timeStamp - down.t; down = null; if (now === "ready" && (dy < -36 || Math.hypot(dx, dy) < 8) && dt < 900) toss(); else if ((now === "write" || now === "here") && Math.hypot(dx, dy) < 8) $("go").click(); }); C.addEventListener("pointercancel", () => { down = null; });
/* on real paper. half the world's letter and the rest's a4, so you can say */
$("size").value = Q.letterPaper(navigator.language) ? "letter" : "a4";
$("print").onclick = async () => { const a4 = $("size").value === "a4", k = sheet(words(), 200, { H: a4 ? A4 : LETTER }), i = $("paper"); i.src = k.toDataURL("image/png"); try { await i.decode(); } catch { /* it'll still print */ } window.print(); };
addEventListener("hashchange", () => { const g = Q.fromHash(location.hash); if (g) { got = g; write(); go("in"); } });
/* start */
const im = new Image(); im.src = "hall.webp"; await Promise.all([im.decode(), ...["700 60px Jost", "500 30px Jost"].map((f) => document.fonts.load(f))]); hall = im; write(); label(); C.width = Math.min(1080, Math.round(C.clientWidth * Math.min(3, devicePixelRatio || 1))); C.height = Math.round(C.width * 1.25); document.body.classList.add("up"); if (got) setTimeout(() => { hop = performance.now(); go("in"); }, still ? 0 : 500); go(got ? "far" : "write"); window.plane = { get now() { return now; }, go };
