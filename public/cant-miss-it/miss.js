import { town } from "./town.js";
import { say as ask } from "./say.js";
import { print, MW, MH, MAP, loaded } from "./mat.js";
import { plan, ink, slip, CW, TOP, ROW } from "./pen.js";
import { trip, bubble, him } from "./walk.js";
import { words } from "../y2k/hand.js";
import * as hear from "./sound.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion:reduce)").matches, dpr = () => Math.min(3, window.devicePixelRatio || 1);
const FIRST = [30781, 33, 25124, 12030, 52612, 2, 40760]; // towns we've looked at, one a day from January 5
let t = null, q = null, p = null, sheet = null, table = null, t0 = 0, mode = "", go = null, gone = 0, K = 1, CK = 1, heard = 0, spoke = 0, trips = 0, going = false, flash = null;
const say = (s) => { $("said").textContent = s; }, the = (k) => t.spots[k].name;
/* before anybody's asked for anything */
const ASK = { rows: 5, high: TOP + ROW * 6 + 160, strokes: [] };
function blank() { let c = 0; ASK.strokes = []; for (const st of words("where to?", 40, TOP + ROW * 2 + 6, 36, () => .5, .6)) { ASK.strokes.push({ on: "check", pts: st, t0: c, dur: .08, w: 3 }); c += .09; } }
function size() {
  const w = $("mat").clientWidth, k = Math.min(2.3, Math.max(.5, w * dpr() / MW)); if (!w) return; K = k; for (const id of ["print", "ink"]) { $(id).width = Math.round(MW * K); $(id).height = Math.round(MH * K); }
  const g = $("print").getContext("2d"); g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, MW, MH); print(g, t, sheet, K); check(); paint(performance.now());
}
function check() { const s = p || ASK, w = $("slip").clientWidth || 340, c = $("check"); CK = Math.min(3, w * dpr() / CW); c.width = Math.round(CW * CK); c.height = Math.round(s.high * CK); }
function paint(now) {
  const s = (now - t0) / 1000, g = $("ink").getContext("2d"), W = go ? go.now((now - gone) / 1000) : null; g.setTransform(K, 0, 0, K, 0, 0); g.clearRect(0, 0, MW, MH);
  if (p) ink(g, p.strokes, "mat", mode === "write" ? s : 1e9);
  const css = $("mat").clientWidth / MW, big = Math.max(27, 15.5 / css);
  if (W) { him(g, sheet, W, (now - gone) / 1000); for (const x of W.say) bubble(g, t, x, big, W); }
  if (flash && now < flash.until) bubble(g, t, flash, big); else flash = null;
  const h = $("check").getContext("2d"), P = p || ASK; h.setTransform(CK, 0, 0, CK, 0, 0); h.clearRect(0, 0, CW, P.high); slip(h, P.rows, P.high, t);
  if (W && p) { let on = null; for (const x of p.says) if (x.rows && x.o.do !== "far" && x.o.at <= W.d + 6) on = x; if (W.d > q.long + 6 || W.m === "stop") on = p.says.find((x) => x.o.do === "far"); if (W.m === "home") on = p.says.find((x) => x.o.do === "there"); if (on) { h.fillStyle = "rgba(255,206,66,.62)"; h.fillRect(30, TOP + ROW * on.row + 3, CW - 60, ROW * on.rows - 5); } }
  ink(h, P.strokes, "check", p ? (mode === "write" ? s : 1e9) : mode === "ask" ? s : 1e9);
}
function loop(now) {
  const s = (now - t0) / 1000;
  if (mode === "write") { for (; heard < p.strokes.length && p.strokes[heard].t0 <= s; heard++) hear.scratch(p.strokes[heard].dur); if (s >= p.end) done(); }
  if (mode === "ask" && s > 1.4) mode = "";
  if (go) { const u = (now - gone) / 1000, W = go.now(u), n = Math.floor(u * 11 / Math.PI); if (W.m === "walk" && n !== spoke) { spoke = n; hear.step(n); } for (const [k, f] of [["hail", hear.hey], ["stop", () => { hear.at(go.kind); say(W.say[0]?.text || "Too far."); }], ["home", () => { hear.found(); say("He found it."); }]]) if (!go["did" + k] && u >= go.when[k] && (k !== "stop" || go.kind)) { go["did" + k] = 1; f(); } if (u > go.end) { go = null; $("go").hidden = false; $("go").textContent = "Send him again"; } }
  paint(now); if (mode || go || flash) requestAnimationFrame(loop); else going = false;
}
const run = () => { if (!going) { going = true; requestAnimationFrame(loop); } };
function done() { if (mode !== "write") return; mode = ""; heard = 1e9; hear.ding(); $("go").hidden = $("send").hidden = false; $("go").textContent = "Okay, go"; }
function pick(k, quiet) {
  if (!t.spots[k]) return; if (k === 0) { flash = { x: t.spots[0].x, y: t.spots[0].y, text: "you’re already here", who: "there", until: performance.now() + 1500 }; hear.hey(); run(); return; }
  go = null; flash = null; q = ask(t, k); p = plan(t, q); mode = "write"; heard = 0; t0 = performance.now(); $("go").hidden = $("send").hidden = true; check();
  $("lines").replaceChildren(...q.out.map((o) => Object.assign(document.createElement("li"), { textContent: o.text }))); say(`Directions to ${the(k)}: ${q.out.map((o) => o.text).join(". ")}. ${q.min} minutes.`);
  for (const b of $("names").children) b.setAttribute("aria-pressed", String(+b.value === k)); history.replaceState(null, "", `#t=${t.seed}&to=${k}`); if (still) { t0 -= 1e6; } if (!quiet) { hear.paper(); if (innerWidth < 900 && $("mat").getBoundingClientRect().top > 60) $("mat").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); } run();
}
function open(seed, k) {
  t = town(seed); q = p = go = null; mode = still ? "" : "ask"; t0 = performance.now(); blank(); $("go").hidden = $("send").hidden = true; $("lines").replaceChildren();
  $("print").setAttribute("aria-label", `A paper placemat from a diner, with a map of ${t.name} on it. The places are ${t.spots.slice(1).map((s) => s.name).join(", ")}.`);
  $("names").replaceChildren(...t.spots.slice(1).map((s) => { const b = document.createElement("button"); b.type = "button"; b.value = s.k; b.textContent = s.what[2]; b.setAttribute("aria-pressed", "false"); return b; })); size(); if (k) pick(k, true); else { history.replaceState(null, "", location.pathname); run(); }
}
const link = () => { const h = new URLSearchParams(location.hash.slice(1)), a = Math.floor(+h.get("t")), b = Math.floor(+h.get("to")); return a >= 1 && a <= 99999 ? [a, b >= 1 && b <= 14 ? b : 0] : null; };
$("mat").addEventListener("click", (e) => {
  hear.wake(); const b = $("ink").getBoundingClientRect(), x = ((e.clientX - b.left) / b.width * MW - MAP.x) / MAP.s, y = ((e.clientY - b.top) / b.height * MH - MAP.y) / MAP.s; let best = null; for (const s of t.spots) { const d = Math.max(Math.abs(s.x - x), Math.abs(s.y - y)); if (!best || d < best.d) best = { d, k: s.k }; }
  if (best.d < 64) { if (mode === "write" && best.k === q.to) { t0 -= 1e6; return; } pick(best.k); return; }
  if (mode === "write") { t0 -= 1e6; return; } if (go || x < 0 || y < 0 || x > 1000 || y > 1000) return; flash = { x: t.spots[0].x, y: t.spots[0].y, text: "there’s nothing there", who: "there", until: performance.now() + 1500 }; hear.hey(); run();
});
$("names").addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; hear.wake(); pick(+b.value); $("mat").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); });
$("go").addEventListener("click", () => { hear.wake(); if (!q) return; go = trip(t, q, p, trips % 3 !== 2); trips++; gone = performance.now(); spoke = -1; $("go").hidden = true; const r = $("mat").getBoundingClientRect(); if (r.top < -60 || r.top > innerHeight * .5) $("mat").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); run(); });
$("next").addEventListener("click", () => { hear.wake(); hear.paper(); const m = $("mat"), swap = () => { open(1 + Math.floor(Math.random() * 9998)); say(`Welcome to ${t.name}.`); m.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); }; if (still) return swap(); m.className = "off"; setTimeout(() => { m.className = "new"; swap(); m.getBoundingClientRect(); m.className = "in"; }, 310); });
const told = (b, s) => { const was = b.dataset.was || (b.dataset.was = b.textContent); b.textContent = s; setTimeout(() => { b.textContent = was; }, 2200); };
$("send").addEventListener("click", async () => { const url = `${location.origin}${location.pathname}#t=${t.seed}&to=${q.to}`, text = `How to get to ${the(q.to)} in ${t.name}. You can’t miss it.`; if (matchMedia("(pointer:coarse)").matches && navigator.share) { try { await navigator.share({ title: "You can’t miss it", text, url }); return; } catch (e) { if (e.name === "AbortError") return; } } try { await navigator.clipboard.writeText(url); told($("send"), "Link copied"); say("The link’s copied."); } catch { told($("send"), "It’s in the address bar"); } });
/* the placemat and the check, on the table, in one picture */
export function still2(W = 1640, H = 1372) { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"); g.save(); g.scale(.5, .5); g.fillStyle = g.createPattern(table, "repeat"); g.fillRect(0, 0, W * 2, H * 2); g.restore(); g.save(); g.translate(34, 41); print(g, t, sheet, 1); if (p) ink(g, p.strokes, "mat", 1e9); g.restore(); const P = p || ASK, s = 1.46; g.save(); g.translate(1046, 66); g.rotate(.018); g.scale(s, s); slip(g, P.rows, P.high, t); ink(g, P.strokes, "check", 1e9); g.restore(); g.fillStyle = "#13204d"; g.beginPath(); g.roundRect(1130, H - 96, 420, 58, 29); g.fill(); g.fillStyle = "#ffeecb"; g.font = "700 28px Jost, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("officenoun.xyz/cant-miss-it", 1340, H - 66); return c; }
$("keep").addEventListener("click", async () => { hear.wake(); const file = new File([await new Promise((y) => still2().toBlob(y, "image/jpeg", .9))], "you-cant-miss-it.jpg", { type: "image/jpeg" }); if (matchMedia("(pointer:coarse)").matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; } } const l = document.createElement("a"); l.href = URL.createObjectURL(file); l.download = file.name; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 9000); told($("keep"), "Saved"); });
addEventListener("hashchange", () => { const a = link(); if (a) { open(a[0], a[1]); greet(a); } });
const greet = (a) => { if (a[1] && t.spots[a[1]]) $("lead").textContent = `Somebody’s sent you directions to ${the(a[1])} in ${t.name}. Tap anything else on the map and she’ll tell you how to get there too.`; };
let rs = 0, wide = 0; addEventListener("resize", () => { if (innerWidth === wide) return; wide = innerWidth; clearTimeout(rs); rs = setTimeout(() => { if (t) size(); }, 160); });
(async () => { [sheet, table] = await Promise.all([loaded("people.png"), loaded("table.png")]); await Promise.race([Promise.all([document.fonts.load("40px Placemat"), document.fonts.load("700 20px Jost"), document.fonts.load("500 20px Jost")]), new Promise((y) => setTimeout(y, 2500))]); wide = innerWidth; const a = link(); open(a ? a[0] : FIRST[Math.max(0, Math.floor((Date.now() - Date.UTC(2027, 0, 5, 8)) / 864e5)) % FIRST.length], a ? a[1] : 0); if (a) greet(a); document.documentElement.dataset.ready = "1"; })();
