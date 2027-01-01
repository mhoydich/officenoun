/* a live carpet. tap it and the coffee goes there */
import { DESKS, H, COFFEE, W, floor } from "./floor.js";
import { PEOPLE, S, desk, man, paint } from "./draw.js";
import { NAMES, PLACES, WEEK, line, pack, share, unpack } from "./link.js";
const $ = (id) => document.getElementById(id), cv = $("view"), c = cv.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, EVERY = 30;
let f, stops, moved = false, fast = 0, rate = 4, queue = [], slide = null, held = null, last = 0, acc = 0, place = 0, work = 0, note = 0, sent = "";
const stagger = (k = 1) => f.who.forEach((p, i) => { p.wait = ((i * 37) % 170) * k; });
function open({ desks = DESKS, coffee = COFFEE } = {}) { f = floor({ desks, coffee, every: EVERY }); stops = [[...f.coffee, 0]]; moved = false; work = 0; slide = null; stagger(); tell(true); }
const lost = () => f.who.filter((p) => p.habit).length;
function tell(now) { const t = performance.now(); if (!now && t < note) return; const s = line({ cups: f.cups, moved, lost: lost(), all: f.who.length }); if ($("said").textContent !== s) $("said").textContent = s; $("cups").textContent = f.cups ? `Cup ${f.cups}` : ""; }
const say = (s, ms = 3800) => { $("said").textContent = s; note = performance.now() + ms; };
/* how much walking's been done since the coffee got here, for the link */
const count = (n) => { work += n; stops[stops.length - 1][2] = work / WEEK; };
function go(x, y, quiet) { const was = f.coffee; stops[stops.length - 1][2] = Math.max(1, work / WEEK); f.move([x, y]); if (f.coffee[0] === was[0] && f.coffee[1] === was[1]) return; work = 0; stops.push([...f.coffee, 0]); moved = true; if (!quiet) { slide = { from: was, t: 0 }; f.who.forEach((p, i) => { if (p.go === "home") p.wait = Math.max(p.wait, 34 + (i * 11) % 60); }); } tell(true); }
const run = (n) => { for (let i = 0; i < n; i++) f.step(1.6, 16, 12, .06); count(n); };
const slow = (n) => { for (let i = 0; i < n; i++) f.step(.44, 16, 110, .055); count(n * .28); };
function look(t) {
  let at = null, up = 0; if (slide) { const k = slide.t, e = k * k * (3 - 2 * k), [a, b] = slide.from, [x, y] = f.coffee; at = [a + (x - a) * e, b + (y - b) * e]; up = Math.sin(Math.PI * k) * 90 + 1; }
  paint(c, f, { t, at, up, bob: !fast, skip: held && held.far > 2.5 ? held.i : -1, ask: (c, p) => { if (p.go !== "there" || p.to !== "old") return; c.font = "700 50px Jost, sans-serif"; c.textAlign = "center"; const X = p.x * S, Y = p.y * S - 98; c.fillStyle = "#0b1533"; for (const [a, b] of [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3]]) c.fillText("?", X + a, Y + b); c.fillStyle = "#ffb81f"; c.fillText("?", X, Y); } });
  if (held && held.far > 2.5) { c.fillStyle = "rgba(11,21,51,.5)"; c.fillRect(held.x * S - 64, held.y * S - 2, 128, 12); desk(c, held.x, held.y - 1.5, held.i); man(c, PEOPLE[held.i], held.x * S, held.y * S + 6, false); }
}
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000 || 0); last = now;
  if (slide) { slide.t += dt / .7; if (slide.t >= 1) slide = null; }
  if (fast > 0) { const t0 = performance.now(); let n = 0; while (fast > 0 && n < rate && performance.now() - t0 < 14) { run(1); fast--; n++; } if (fast <= 0) done(); }
  else if (!held) { acc = Math.min(4, acc + dt * 60); const n = Math.floor(acc); acc -= n; slow(n); }
  look(now / 1000); tell(); requestAnimationFrame(frame);
}
function done() { fast = 0; if (queue.length) { const q = queue.shift(); go(q[0], q[1], true); fast = q[2] * WEEK; if (calm) skip(); return; } $("year").disabled = false; if (sent) { say(sent, 5200); sent = ""; } }
/* nobody who's asked for less movement gets sixteen people running about: it's just done */
function skip() { while (fast > 0) { run(Math.min(fast, WEEK)); fast -= Math.min(fast, WEEK); } done(); look(0); tell(); }
const year = (weeks = 8) => { fast = weeks * WEEK; rate = 4; $("year").disabled = true; if (calm) skip(); };
const spot = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }, hit = ([x, y]) => f.desks.findIndex(([a, b]) => Math.abs(x - a) < 6 && y > b - 8 && y < b + 2.5);
let skipClick = false, touched = false; for (const k of ["pointerdown", "keydown"]) addEventListener(k, () => { touched = true; }, { once: true });
cv.addEventListener("touchstart", (e) => { if (e.touches.length === 1 && hit(spot(e.touches[0])) >= 0) e.preventDefault(); }, { passive: false });
cv.addEventListener("pointerdown", (e) => { const p = spot(e), i = hit(p); if (i < 0 || fast) return; held = { i, x: f.desks[i][0], y: f.desks[i][1], dx: f.desks[i][0] - p[0], dy: f.desks[i][1] - p[1], far: 0, p }; try { cv.setPointerCapture(e.pointerId); } catch { /* it's fine without */ } });
cv.addEventListener("pointermove", (e) => { const p = spot(e); if (!held) { cv.style.cursor = hit(p) >= 0 ? "grab" : "pointer"; return; } held.far = Math.max(held.far, Math.hypot(p[0] - held.p[0], p[1] - held.p[1])); held.x = Math.min(W - 7, Math.max(7, p[0] + held.dx)); held.y = Math.min(H - 4, Math.max(11, p[1] + held.dy)); });
const drop = (e) => { if (!held) return; const h = held; held = null; skipClick = true; setTimeout(() => { skipClick = false; }, 60); if (e.type === "pointercancel") return; if (h.far > 2.5) { f.shift(h.i, [h.x, h.y]); say(`The ${NAMES[h.i]}’s over there now. It’ll take a while to show.`); } else say(`That’s where the ${NAMES[h.i]} sits. You can pick the desk up and move it.`); if (calm) look(0); };
cv.addEventListener("pointerup", drop); cv.addEventListener("pointercancel", drop);
cv.addEventListener("click", (e) => { if (skipClick || fast) return; const p = spot(e); if (hit(p) >= 0) return; go(p[0], p[1] + 2, calm); if (calm) { year(4); } });
$("move").onclick = () => { if (fast) return; const n = PLACES[place++ % PLACES.length]; go(n[0], n[1], calm); if (calm) year(4); };
$("year").onclick = () => year();
$("fresh").onclick = () => { fast = 0; queue = []; $("year").disabled = false; const d = f.desks; place = 0; open({ desks: d }); history.replaceState(null, "", location.pathname); if (calm) look(0); };
$("send").onclick = async () => { const url = `https://officenoun.xyz/roads/#o=${pack({ stops: stops.map(([x, y, w]) => [x, y, w]), desks: f.desks })}`, text = share(f.cups, moved); if (navigator.share && matchMedia("(pointer: coarse)").matches) { try { await navigator.share({ text, url }); } catch { /* they changed their mind */ } return; } try { await navigator.clipboard.writeText(`${text} ${url}`); say("Copied. They’ll get the same desks, and watch it wear in."); } catch { location.hash = url.split("#")[1]; say("The link’s in the address bar. Copy it from there."); } };
$("save").onclick = async () => { await document.fonts.load("700 60px Jost"); const o = document.createElement("canvas"); o.width = 1080; o.height = 1400; const x = o.getContext("2d"); x.fillStyle = "#ffeecb"; x.fillRect(0, 0, 1080, 1400); paint(x, f, { y0: 130, t: 1 }); x.fillStyle = "#ffeecb"; x.fillRect(0, 0, 1080, 130); x.fillRect(0, 1330, 1080, 70); x.fillStyle = "#13204d"; x.textAlign = "left"; x.font = "700 62px Jost"; x.fillText("nobody planned these roads.", 40, 88); x.font = "700 32px Jost"; x.fillText(f.cups === 1 ? "one cup" : `${f.cups} cups`, 40, 1378); x.textAlign = "right"; x.fillText("officenoun.xyz/roads", 1040, 1378); o.toBlob((b) => { const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "nobody-planned-these-roads.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }); };
await document.fonts.load("700 50px Jost").catch(() => {});
const got = unpack(location.hash); if (got) { const [first, ...rest] = got.stops; open({ desks: got.desks, coffee: first }); queue = rest; fast = first[2] * WEEK; rate = Math.max(4, Math.ceil(got.stops.reduce((a, s) => a + s[2], 0) * WEEK / 260)); $("year").disabled = true; sent = "Somebody sent you their office. Move the coffee, if you like."; say("Somebody sent you their office. It’s wearing in.", 9000); if (calm) skip(); } else { open(); if (calm) year(8); else setTimeout(() => { if (!touched && !fast) year(8); }, 1700); }
window.office = { get f() { return f; }, get fast() { return fast; }, get stops() { return stops; } };
if (calm) { look(0); } else requestAnimationFrame((t) => { last = t; frame(t); });
