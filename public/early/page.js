import { GH, GW, S, draw, forget } from "./scene.js";
import { SPIN, TEN } from "./crew.js";
import { play, wake } from "./sound.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches, view = $("view"), c = view.getContext("2d"), BED = 11;
view.width = GW * S; view.height = GH * S;
let t0 = null, name = "", typed = "", told = false, lock = null;
const clean = (s) => s.replace(/[^\p{L}\p{M}\p{N} .’'&-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14);
function look() {
  const now = performance.now(), t = t0 === null ? null : (now - t0) / 1000, d = new Date(); draw(c, { t, T: now / 1000, from: d.getHours() * 60 + d.getMinutes(), name, still });
  if (t !== null && t >= SPIN + TEN && !told) { told = true; $("said").textContent = typed ? `Happy new year, ${typed}.` : "Happy new year."; view.setAttribute("aria-label", "It’s midnight. The sky outside’s lit up, and confetti’s coming down in the front room."); }
  if (t !== null && t >= SPIN + TEN + BED && $("start").disabled) { $("start").disabled = false; $("who").disabled = false; $("start").textContent = "Do it again. They’ll ask"; if (lock) { lock.release().catch(() => {}); lock = null; } }
  requestAnimationFrame(look);
}
$("form").addEventListener("submit", async (e) => {
  e.preventDefault(); wake(); play(SPIN, TEN); typed = clean($("who").value); name = typed.toLowerCase(); t0 = performance.now(); told = false; $("start").disabled = true; $("who").disabled = true; $("who").blur(); $("start").textContent = "Ten seconds"; $("said").textContent = "Count it with them."; view.setAttribute("aria-label", "The clock’s being moved on. Ten seconds to midnight."); view.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); try { lock = await navigator.wakeLock.request("screen"); } catch { /* it's only half a minute */ }
});
$("start").addEventListener("touchend", () => wake());
document.fonts.load("700 40px Jost").then(forget); look();
