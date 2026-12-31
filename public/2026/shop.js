// What you leave here stays in this browser. It never comes to us.
import { mode, words, crowd, thing } from "./rules.js";
import { CAST, SAYS, paint } from "./scene.js";
import { connect } from "./line.js";
const $ = (id) => document.getElementById(id), canvas = $("shop"), c = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)"), KEY = "2026-left";
// a clock you can set by hand, for having a look at midnight before it's midnight: ?at=2027-01-01T00:07
const set = new URLSearchParams(location.search).get("at"), off = set && !Number.isNaN(Date.parse(set)) ? new Date(set) - Date.now() : 0, now = () => new Date(Date.now() + off);
let left = []; try { const a = JSON.parse(localStorage.getItem(KEY) || "[]"); if (Array.isArray(a)) left = a.map(thing).filter(Boolean).slice(0, 12); } catch { /* it's only for this visit, then */ }
let cast = null, last = "", here = 0, seen = true, before = -1e9;
function tell() {
  const d = now(), m = mode(d), w = words(d); if ($("title").textContent !== w.title) $("title").textContent = w.title; if ($("say").textContent !== w.say) $("say").textContent = w.say;
  $("crowd").textContent = m === "shut" ? "" : crowd(here); $("leave").hidden = m === "shut"; $("next").hidden = m !== "shut";
  if (m !== last) { last = m; document.body.dataset.mode = m; canvas.setAttribute("aria-label", m === "shut" ? "A small shop called 2026, with the lights off and the red door shut. The sign says closed. A Noun with a padlock for a head is outside with the keys. He says: goodnight." : `A small shop called 2026 at night, with the lights on and the red door open. The board on the sidewalk says open till 12:00, with that crossed out, and 12:15 under it. A Noun with a padlock for a head is holding the door. He says: ${SAYS[m]}${m === "still" ? " There are fireworks a long way off." : ""}`); shelf(); }
}
function shelf() {
  const shut = mode(now()) === "shut"; $("left").hidden = !left.length; $("lefth").textContent = shut ? "What you left here" : "On the shelf"; $("list").replaceChildren(...left.map((t) => { const li = document.createElement("li"); li.textContent = t; return li; }));
  $("keep").textContent = shut ? "It’s staying here. You can go on without it." : "It’ll still be here when we lock up, and you won’t have to carry it.";
}
function frame(ms) { requestAnimationFrame(frame); if (!cast || !seen || document.hidden || ms - before < (calm.matches ? 1000 : 120)) return; before = ms; paint(c, { mode: mode(now()), T: calm.matches ? 3 : ms / 1000, cast, here, left: left.length, calm: calm.matches }); }
$("leave").addEventListener("submit", (e) => {
  e.preventDefault(); const t = thing($("what").value); if (!t) { $("done").textContent = "Write something on the label first."; $("what").focus(); return; }
  left = [...left, t].slice(-12); try { localStorage.setItem(KEY, JSON.stringify(left)); } catch { /* it's only for this visit, then */ } $("what").value = ""; $("done").textContent = "It’s on the shelf."; shelf();
});
new IntersectionObserver((a) => { seen = a[0].isIntersecting; }).observe(canvas);
await Promise.allSettled([document.fonts.load("700 60px Jost"), document.fonts.load("500 30px Jost")]); cast = CAST(); tell(); setInterval(tell, 1000); requestAnimationFrame(frame);
connect({ here: (n) => { here = n; tell(); } }); document.documentElement.dataset.ready = "1";
