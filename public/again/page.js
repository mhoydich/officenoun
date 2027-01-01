import { GH, GW, S, draw } from "./wall.js";
import { NO, began, clean, clock, day, early, going, split } from "./rules.js";
import { back, cover, talk, tick, wake } from "./sound.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches, view = $("view"), c = view.getContext("2d"), T = () => performance.now() / 1000, KEY = "on-again";
view.width = GW * S; view.height = GH * S;
/* it's kept on this phone so the clock's still going when you come back. if the phone says no, it just lasts till you leave */
let kept = null; try { kept = localStorage.getItem(KEY); } catch { /* fine */ } const keep = (v) => { kept = v; try { localStorage.setItem(KEY, v); } catch { /* fine */ } };
let open = null, pressed = null, asked = 0, line = "one each.", lineAt = 0, was = "", sec = -1, note = "";
const had = (d = new Date()) => began(kept, d).getTime() !== new Date(d.getFullYear(), 0, 1).getTime(), say = (s) => { line = s; lineAt = T(); talk(s); };
function words() {
  const d = new Date(), y = d.getFullYear(), b = began(kept, d); if (early(d)) { $("top").textContent = `You haven’t started ${y + 1} yet`; $("why").textContent = "It’s kept under a cover until you’ve made a mistake in it. Come back tomorrow."; $("go").textContent = "Not yet"; $("go").disabled = true; $("form").hidden = true; return; }
  if (pressed === null) $("go").disabled = false; if (!had(d)) { $("top").textContent = `Would you like to start ${y} again?`; $("why").textContent = "Everybody gets one."; $("go").textContent = open === null ? `Start ${y} again` : "Yes, from the top"; $("form").hidden = false; $("tell").hidden = true; return; }
  const today = b.toDateString() === d.toDateString(); $("top").textContent = `Your ${y} started at ${clock(b)}${today ? "" : ` on ${day(b)}`}`; $("why").textContent = "Everything before that was practice."; $("go").textContent = "Start it again"; $("form").hidden = true; $("tell").hidden = false;
}
function look() {
  const t = T(), d = new Date(), no = early(d), b = began(kept, d), s = no ? 0 : (d - b) / 1000, run = pressed !== null ? t - pressed : null, turning = run !== null && run < 2.05; let tiles = split(s), o = { year: no ? d.getFullYear() + 1 : d.getFullYear(), lid: open === null ? 0 : still ? 1 : Math.min(1, (t - open) / .25), say: line, note: clean($("what").value).toLowerCase() };
  if (run !== null) { o.note = note; o.shred = note ? run - .1 : null; o.press = run < .35 ? 1 : 0; if (turning) { const k = still ? 1 : 1 - (1 - Math.min(1, run / 1.9)) ** 2, from = pressedFrom; tiles = split(from * (1 - k)); o.shake = still ? 0 : run < 1.9 ? 1 : 0; o.flash = !still && run < .12 ? 1 : 0; o.say = ""; o.lid = 1; } else { o.lid = Math.max(0, 1 - (run - 2.05) / .25); if (run > 4) { pressed = null; open = null; } } }
  if (pressed === null && had(d) && t - lineAt > 3.4) { const w = going(s); if (w !== line) { line = w; lineAt = t; o.say = w; } } if (no) o.say = "you haven’t had it yet."; o.hop = t - lineAt < .12 && !still ? 1 : 0; o.tiles = tiles; o.T = t; const now = tiles[3]; if (now !== sec) { if (sec >= 0 && !turning && had(d)) tick(); sec = now; }
  const key = JSON.stringify({ ...o, T: o.shake ? Math.floor(t * 30) : 0, shred: o.shred == null ? null : Math.round(o.shred * 40), lid: Math.round(o.lid * 8) }); if (key !== was) { was = key; draw(c, o); } requestAnimationFrame(look);
}
let pressedFrom = 0;
function restart() { const d = new Date(); pressedFrom = Math.max(4000, (d - began(kept, d)) / 1000); note = clean($("what").value).toLowerCase(); pressed = T(); back(); try { navigator.vibrate?.([40, 60, 120]); } catch { /* fine */ } keep(String(Date.now() + 2050)); $("go").disabled = true; $("said").textContent = ""; setTimeout(() => { keep(String(Date.now())); $("go").disabled = false; $("what").value = ""; asked = 0; words(); say(going(0)); $("said").textContent = note ? "It’s been struck from the record." : ""; view.setAttribute("aria-label", "The clock on the wall’s gone back to nothing, and it’s counting again."); }, 2050); }
$("go").addEventListener("click", () => {
  wake(); if (pressed !== null) return; if (had() && asked < NO.length) { const w = NO[asked++]; say(w); if (asked < NO.length) { $("said").textContent = w.charAt(0).toUpperCase() + w.slice(1); return; } open = T(); cover(); setTimeout(restart, 900); return; }
  if (open === null) { open = T(); cover(); say("you’re sure?"); words(); return; } restart();
});
$("go").addEventListener("touchend", () => wake()); $("form").addEventListener("submit", (e) => { e.preventDefault(); $("what").blur(); });
$("tell").addEventListener("click", async () => {
  const d = new Date(), b = began(kept, d), y = d.getFullYear(), url = "https://officenoun.xyz/again/", text = `my ${y} started at ${clock(b).toLowerCase()}${b.toDateString() === d.toDateString() ? "" : ` on ${day(b)}`}. everything before that was practice.`;
  try { if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ text, url }); $("said").textContent = "Good. It’s official."; return; } } catch (x) { if (x.name === "AbortError") return; } try { await navigator.clipboard.writeText(`${text} ${url}`); $("said").textContent = "Copied. Paste it to somebody."; } catch { $("said").textContent = `${text} ${url}`; }
});
if (had()) line = going((Date.now() - began(kept, new Date())) / 1000); words(); setInterval(() => { if (pressed === null) words(); }, 30000); document.fonts.load("700 40px Jost").finally(look);
