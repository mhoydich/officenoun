import { GH, S, draw, wide } from "./scene.js";
import { DOWN, MOST, OH, STEP, THANKS, US, hashOf, names, pick, read, thanks } from "./pick.js";
import { oh, on, step, wake } from "./sound.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches, view = $("view"), c = view.getContext("2d"); let all = US, gone = [], who = -1, at = null, was = "", did = "", yours = false;
const secs = () => at === null ? null : still ? THANKS + 1 : (performance.now() - at) / 1000, left = () => all.length - gone.length;
function tell() {
  const done = !left(), order = gone.map((i, k) => `${k + 1}. ${all[i]}`).join("  "); $("order").textContent = gone.length > 1 ? order : ""; $("ask").textContent = !gone.length ? "Can I get a volunteer?" : done ? "Line up again" : "And who’s next?"; $("head").textContent = at !== null && secs() < THANKS ? "…" : done && gone.length ? "That’s everybody." : gone.length ? thanks(all[gone.at(-1)]) : "Who’s going first?"; $("ask").disabled = at !== null && secs() < THANKS;
}
function load() { const l = read(location.hash); yours = Boolean(l); all = l ?? US; gone = []; who = -1; at = null; was = ""; $("who").value = l ? l.join(", ") : ""; $("link").hidden = !l; $("said").textContent = ""; tell(); }
function look() {
  const t = secs(); if (t !== null) { if (t > STEP && did === "ask") { did = "step"; step(left() - 1); } if (t > OH && did === "step") { did = "oh"; oh(); } if (t >= THANKS && did !== "done") { did = "done"; gone = [...gone, who]; tell(); } }
  const W = wide(all.length) * S; if (view.width !== W) { view.width = W; view.height = GH * S; view.style.aspectRatio = `${W}/${GH * S}`; was = ""; } const showing = did === "done" ? gone.slice(0, -1) : gone, key = JSON.stringify([all, showing, who, t === null ? null : t > DOWN + .1 && t < OH - .3 ? "held" : t > THANKS ? "end" : Math.floor(t * 30)]); if (key !== was) { was = key; draw(c, { all, gone: showing, who, t, still }); view.setAttribute("aria-label", t !== null && t > OH ? `Everybody’s taken a step back except ${all[who]}, who says: oh.` : `A line of whole Nouns: ${all.filter((_, i) => !showing.includes(i)).join(", ")}.`); } requestAnimationFrame(look);
}
$("ask").addEventListener("click", () => { if (at !== null && secs() < THANKS) return; if (!left()) { gone = []; who = -1; at = null; did = ""; tell(); return; } who = pick(all, gone); at = performance.now(); did = "ask"; $("said").textContent = ""; if (on) wake(true); tell(); view.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "nearest" }); });
$("form").addEventListener("submit", (e) => { e.preventDefault(); const l = names($("who").value); if (l.length < 2) { $("oops").textContent = "We need at least two names, or it isn’t volunteering."; return; } $("oops").textContent = ""; const h = hashOf(l); if (h === location.hash) load(); else location.hash = h; $("head").scrollIntoView({ behavior: still ? "auto" : "smooth", block: "nearest" }); });
$("who").addEventListener("input", () => { const n = $("who").value.split(/[,;\n]+/).filter((x) => x.trim()).length; $("oops").textContent = n > MOST ? `There’s room for ${MOST} in the line.` : ""; });
$("link").addEventListener("click", async () => { try { await navigator.clipboard.writeText(location.href); $("said").textContent = "Copied. Keep it, and your names are there every time."; } catch { $("said").textContent = location.href; } });
$("sound").addEventListener("click", () => { wake(!on); $("sound").textContent = on ? "Turn the sound off" : "Turn the sound on"; if (on) oh(); });
addEventListener("hashchange", load); document.fonts.load("700 40px Jost").finally(() => { load(); look(); });
