import { draw } from "./scene.js";
import { END, FIRST, bell, left, when } from "./times.js";
import { hush, play, tap, wake } from "./sound.js";
const $ = (id) => document.getElementById(id), c = $("table").getContext("2d"), say = (s) => { if ($("said").textContent !== s) $("said").textContent = s; };
const calm = matchMedia("(prefers-reduced-motion: reduce)");
/* set: they've asked for the real one. from: when a practice started. bus: whatever's ringing */
let set = false, from = null, bus = null, rung = null, lock = null, last = "";
const stay = async () => { try { if (set && !lock && navigator.wakeLock && document.visibilityState === "visible") { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } } catch { /* some phones say no. the note already says to leave it open */ } };
const SMALL = [["one each?", 54, "l", 170], ["twelve each.", 1026, "r", 900], ["is it soon?", 540, "c", 520], ["biscuits.", 54, "l", 170]];
/* what the picture says while there's still time */
const waiting = (now, t) => { const h = now.getHours() % 12 || 12, big = `${h}:${String(now.getMinutes()).padStart(2, "0")}`; return { now, top: set ? "it’s set. nothing else to do" : "twelve grapes, twelve bells", big, say: t > -60 ? null : SMALL[Math.floor(now.getTime() / 7000) % SMALL.length] }; };
const paint = (t, wait, now) => { const key = wait ? `${wait.top}${wait.big}${wait.say?.[0]}${now.getSeconds()}` : calm.matches ? `${bell(t)}${Math.floor(t)}` : null; if (key && key === last) return; last = key; draw(c, wait ? Math.floor(now.getTime() / 1000) % 2 * .0001 : t, wait); };
const stop = () => { hush(bus); bus = null; rung = null; from = null; $("try").textContent = "Practice"; };
function tick() {
  const now = new Date(), real = when(now);
  if (from !== null) { const t = (now - from) / 1000; if (t > END) { stop(); say(set ? "That’s how it goes. It’s still set for midnight." : "That’s how it goes. Now set it for midnight."); } else { paint(t, null, now); return; } }
  if (real >= 0 && real < END && (set || real < FIRST)) {
    if (set && rung !== "real") { const C = wake(); if (C) { bus = play(real, C.currentTime); } rung = "real"; }
    if (set) { say(real < FIRST ? "Wait for the first bell." : real < 46 ? "One grape a bell." : "Happy new year."); paint(real, null, now); return; }
  } else if (rung === "real") { rung = null; bus = null; set = false; $("set").setAttribute("aria-pressed", "false"); $("set").textContent = "Ring it at midnight"; lock?.release().catch(() => {}); say("Happy new year. We hope it works."); }
  if (set) say(`It’s set. It starts by itself in ${left(real)}. Leave this open.`);
  paint(0, waiting(now, real), now);
}
$("set").addEventListener("click", () => { set = !set; wake(); if (set) { if (from !== null) stop(); tap(); stay(); } else { if (rung === "real") { hush(bus); bus = null; rung = null; } lock?.release().catch(() => {}); say("It’s off."); } $("set").setAttribute("aria-pressed", String(set)); $("set").textContent = set ? "It’s set for midnight" : "Ring it at midnight"; tick(); });
$("try").addEventListener("click", () => { if (from !== null) { stop(); say("Stopped."); return; } if (rung === "real") return; const C = wake(); from = new Date(); if (C) bus = play(0, C.currentTime); $("try").textContent = "Stop"; say("Ten seconds, then the first bell."); $("table").scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" }); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") { if (set) { wake(); stay(); } } });
const share = { title: "12 grapes under the table", text: "it does the counting", url: "https://officenoun.xyz/grapes/" }; if (navigator.share) { $("send").hidden = false; $("send").addEventListener("click", () => navigator.share(share).catch(() => {})); }
$("set").setAttribute("aria-pressed", "false");
await Promise.allSettled([document.fonts.load("700 60px Jost")]);
const loop = () => { tick(); if (from !== null || rung === "real") requestAnimationFrame(loop); else setTimeout(loop, 200); }; loop(); document.documentElement.dataset.ready = "1";
