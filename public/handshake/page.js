import { GH, GW, S, draw } from "./scene.js";
import { clean, sayAt, verdict } from "./pair.js";
import { bells, clap, pump, talk, wake } from "./sound.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches, view = $("view"), c = view.getContext("2d"), BEAT = .55, near = (d) => { const n = new Date(d.getFullYear() + 1, 0, 1); return (n - d) / 1000; };
view.width = GW * S; view.height = GH * S;
let from = "", on = null, off = null, held = 0, beat = -1, line = "", latched = false, pressed = 0, zero = null, before = near(new Date());
const read = () => { try { from = clean(new URLSearchParams(location.hash.slice(1)).get("from")); } catch { from = ""; } if (from) { $("why").textContent = `${from}’s offering you a firm handshake. It’s been approved by HR.`; $("shake").textContent = `Shake ${from}’s hand`; } };
{ const d = new Date(), m = d.getMonth(), n = d.getDate(); if (!((m === 11 && n === 31) || (m === 0 && n === 1))) document.querySelector("h1").textContent = "A firm handshake, for any occasion"; }
const ease = (q) => 1 - (1 - Math.max(0, Math.min(1, q))) ** 3;
function look() {
  const now = performance.now() / 1000, d = new Date(), left = near(d), y = d.getFullYear(); if (left > before + 1000) { zero = now; bells(); $("said").textContent = `Happy new year. It’s ${y}.`; } before = left;
  const s = on === null ? 0 : now - on, arm = on !== null ? ease(s / .26) : off === null ? 0 : 1 - ease((now - off) / .3), going = on !== null && s > .26, p = going ? Math.sin((s - .26) / BEAT * 2 * Math.PI) * 3 : 0;
  if (going) { const n = Math.floor((s - .26) / BEAT + .25); if (beat < 0) { beat = 0; clap(); try { navigator.vibrate?.(30); } catch { /* fine */ } } else if (n > beat) { beat = n; pump(); try { navigator.vibrate?.(12); } catch { /* fine */ } } const w = sayAt(s); if (w !== line) { line = w; if (w) talk(w); } } else if (on === null) line = "";
  const fall = zero !== null && now - zero < 40 ? now - zero : on !== null && s > 60 ? s - 60 : null, dip = p < -1.6 && !still ? 1 : 0, mm = Math.floor(left / 60), ss = Math.floor(left % 60);
  draw(c, { T: now, clock: [d.getHours(), d.getMinutes(), d.getSeconds()], tv: left < 3600 ? `${mm}:${String(ss).padStart(2, "0")}` : String(y + (left < 86400 ? 1 : 0)), a: { x: 9, look: 1, arm: 1 - (on === null ? .12 + (still ? 0 : Math.sin(now * 3) * .04) : .12 * (1 - arm)), dip }, b: { x: 43, look: 1, arm, dip }, pump: still ? p / 3 : p, fall, say: line ? [["a", line]] : [], badge: from ? from.toLowerCase() : "", still });
  requestAnimationFrame(look);
}
function start() { wake(); on = performance.now() / 1000; off = null; beat = -1; line = ""; $("shake").classList.add("on"); $("shake").textContent = "Let go"; $("said").textContent = ""; }
function stop() { if (on === null) return; held = performance.now() / 1000 - on; on = null; off = performance.now() / 1000; latched = false; $("shake").classList.remove("on"); $("shake").textContent = "Shake it again"; $("said").textContent = verdict(held); }
const down = () => { if (on !== null) { stop(); pressed = 0; return; } pressed = performance.now(); start(); }, up = () => { if (!pressed || on === null || latched) return; if (performance.now() - pressed < 300) { latched = true; return; } stop(); }, b = $("shake");
b.addEventListener("pointerdown", (e) => { if (e.button) return; try { b.setPointerCapture(e.pointerId); } catch { /* fine */ } down(); }); b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("contextmenu", (e) => e.preventDefault()); b.addEventListener("touchend", () => wake());
b.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); down(); } }); b.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); up(); } });
b.addEventListener("click", (e) => { if (e.detail === 0 && !pressed) down(); }); addEventListener("blur", () => { if (on !== null && !latched) stop(); });
$("form").addEventListener("submit", async (e) => {
  e.preventDefault(); const who = clean($("from").value), url = `https://officenoun.xyz/handshake/${who ? `#from=${encodeURIComponent(who)}` : ""}`, text = "i’m offering you a firm handshake. it’s been approved by hr.";
  try { if (navigator.share && matchMedia("(pointer: coarse)").matches) { await navigator.share({ text, url }); $("sent").textContent = "Your hand’s out."; return; } } catch (x) { if (x.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $("sent").textContent = "Copied. Paste it to somebody."; } catch { $("sent").textContent = url; }
});
addEventListener("hashchange", read); read(); document.fonts.load("700 40px Jost").finally(look);
