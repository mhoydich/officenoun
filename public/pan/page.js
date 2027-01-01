import { GH, GW, PAN, S, draw } from "./scene.js";
import { WINDOWS, sayAt, status, till } from "./street.js";
import { bells, clang, street, tup, wake } from "./sound.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches, view = $("view"), c = view.getContext("2d"), clock = () => performance.now() / 1000;
view.width = GW * S; view.height = GH * S;
let hits = [], n = 0, lit = 0, spoon = { x: 72, y: 61, at: -9 }, towel = false, join = null, zero = null, before = till(new Date()).s, shown = "", said = 0;
function hit(x, y) {
  wake(); const far = Math.hypot(x - PAN.x, y - PAN.y), at = clock(); if (far > PAN.r + 2.5) return false; const rim = far > PAN.r - 3; n++; hits.push({ x, y, at, rim, wx: x + [0, 12, -9, 6][n % 4], wy: y + [0, 4, -4, -8][n % 4] }); if (hits.length > 60) hits.shift(); spoon = { x, y, at }; if (towel) tup(); else clang(rim, far / PAN.r); try { navigator.vibrate?.(towel ? 8 : 22); } catch { /* fine */ }
  if (!towel && lit < WINDOWS) { lit++; if (lit === WINDOWS) { join = at; view.setAttribute("aria-label", "Every window in the street’s lit, and there’s somebody banging a pan in all of them."); } } $("said").textContent = towel ? "Nobody heard a thing." : status(lit); said = at; return true;
}
function look() {
  const T = clock(), now = till(new Date()); if (now.s > before + 1000) { zero = T; lit = WINDOWS; join = join ?? T; bells(); $("said").textContent = `Now. Happy new year. It’s ${new Date().getFullYear()}.`; } before = now.s;
  if (now.say !== shown) { shown = now.say; $("till").textContent = shown; } if (join !== null && !towel && T - Math.max(said, zero ?? 0) < 9) street(T);
  draw(c, { T, hits, lit, spoon, join, towel, fall: zero !== null && T - zero < 45 ? T - zero : null, sky: zero !== null && T - zero < 45 ? String(new Date().getFullYear()) : now.s <= 10 && zero === null ? String(now.s) : "", say: towel || T - said > 4 ? "" : sayAt(lit === WINDOWS ? Math.max(n, WINDOWS) : n), still }); requestAnimationFrame(look);
}
view.addEventListener("pointerdown", (e) => { const r = view.getBoundingClientRect(); if (hit((e.clientX - r.left) / r.width * GW, (e.clientY - r.top) / r.height * GH)) e.preventDefault(); }); view.addEventListener("touchend", () => wake());
$("bang").addEventListener("click", () => { const a = Math.random() * 6.283, d = Math.random() ** .5 * (PAN.r - 1); hit(PAN.x + Math.cos(a) * d, PAN.y + Math.sin(a) * d); }); $("bang").addEventListener("touchend", () => wake());
$("towel").addEventListener("click", () => { towel = !towel; $("towel").setAttribute("aria-pressed", String(towel)); $("towel").textContent = towel ? "Take the tea towel off" : "Put a tea towel on it"; });
document.fonts.load("700 40px Jost").finally(look);
