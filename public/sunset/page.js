import { altitude, afternoon, sunsets } from "./sun.js"; import { ZONES } from "./zones.js"; import { beach, says } from "./beach.js"; import { answer, fromLink, match, scene, tell, toLink, towns } from "./say.js"; import { surf } from "./surf.js";
const $ = (id) => document.getElementById(id), c = $("view").getContext("2d"), calm = matchMedia("(prefers-reduced-motion:reduce)").matches, tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
const home = ZONES.get(tz) || { name: "El Segundo", lat: 33.919, lon: -118.416 }, sent = fromLink(location.hash);
let place = sent || home, s, list = null, play = 0, started = performance.now();
const lean = () => place.lat < 0 ? -1 : 1, cx = () => lean() > 0 ? 112 : 68;
/* close enough to share a clock */ const near = (p) => Math.abs(p.lon - home.lon) < 5;
function tellAll() { place.near = near(place); s = sunsets(place.lat, place.lon, Date.now()); const [a, b, d] = tell(place, s, Date.now(), tz); $("one").textContent = a; $("two").textContent = b; $("three").textContent = d; $("show").hidden = s.none; $("where").querySelector("label").textContent = place.guess ? `Not in ${place.name}? What town are you in?` : "Somewhere else?"; }
/* the sun where they are, right now. mornings it's behind them, so it isn't in the picture */
function live(t) {
  const now = Date.now(), alt = altitude(place.lat, place.lon, now), past = s.none ? 0 : now - s.ms, pm = afternoon(place.lon, now), q = scene(s, alt, Math.floor(t / 6), past);
  beach(c, { alt, t, lean: lean(), cx: cx(), who: q.who, sun: pm, flash: past > 0 && past < 2500 ? 1 : 0 }); if (q.say) says(c, q.say, q.by);
}
/* the whole thing in eighteen seconds */
const T = { go: 1.2, touch: 5, gone: 9, blink: 10.3, same: 12.1, later: 14.4, end: 18.2 }, sm = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); }, hop = (t, a) => { const q = (t - a) / .26; return q > 0 && q < 1 ? Math.round(Math.sin(Math.PI * q) * 4) : 0; };
function shown(t) {
  const alt = t < T.touch ? -.3 + 7 * (1 - t / T.touch) : t < T.gone ? -.3 - .534 * (t - T.touch) / (T.gone - T.touch) : -.834 - 5.6 * sm((t - T.gone) / (T.end - T.gone + 1));
  beach(c, { alt, t: t + 9, lean: lean(), cx: cx(), flash: t >= T.gone && t < T.gone + .34 ? 1 : 0, hop: { pencil: hop(t, T.go), mug: hop(t, T.blink), couch: hop(t, T.same), watch: hop(t, T.later) } });
  if (t > T.go && t < T.go + 2) says(c, "here it goes.", "pencil"); if (t > T.blink && t < T.blink + 1.5) says(c, "i blinked.", "mug"); if (t > T.same && t < T.later - .3) says(c, "same time tomorrow?", "couch"); if (t > T.later) says(c, answer(s.later), "watch");
}
let last = 0; function frame(now) { requestAnimationFrame(frame); if (document.hidden || now - last < (play ? 40 : calm ? 5000 : 90)) return; last = now; if (play) { const t = (now - play) / 1000; if (t > T.end + 1.5) { play = 0; $("show").textContent = "Again"; last = 0; } else return shown(t); } live((now - started) / 1000); }
$("show").addEventListener("click", () => { play = performance.now(); last = 0; $("show").textContent = "From the top"; const r = $("view").getBoundingClientRect(); if (r.top < -40 || r.bottom > innerHeight + 200) $("view").scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" }); });
$("sound").addEventListener("click", async () => { $("sound").textContent = await surf() ? "Turn the sound off" : "Turn the sound on"; });
/* somewhere else. the list only comes down if you ask */
async function look() { const q = $("town").value, o = $("towns"); if (!list) { const { TOWNS } = await import("../end-of-the-world/towns.js"); list = towns(TOWNS); } if (q !== $("town").value) return; o.replaceChildren(); if (q.trim().length < 2) return; const M = match(q, list); for (const t of M) { const b = document.createElement("button"), i = document.createElement("i"); b.type = "button"; i.textContent = `, ${t.land}`; b.append(t.name, i); b.addEventListener("click", () => go(t)); o.append(b); } if (!M.length) { const p = document.createElement("p"); p.textContent = "We haven’t got that one. Try the nearest big town."; o.append(p); } }
function go(t) { place = { name: t.name, lat: t.lat, lon: t.lon }; play = 0; last = 0; $("town").value = ""; $("towns").replaceChildren(); history.replaceState(null, "", toLink(place)); tellAll(); $("one").scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); }
$("town").addEventListener("input", look); $("town").addEventListener("focus", look);
$("send").addEventListener("click", async () => { const url = location.origin + location.pathname + toLink(place), text = `The sunset in ${place.name}, and how much later it’ll be tomorrow.`; $("told").textContent = ""; if (navigator.share) { try { await navigator.share({ text, url }); return; } catch (x) { if (x?.name === "AbortError") return; } } try { await navigator.clipboard.writeText(url); $("told").textContent = `Copied. It opens on the sunset in ${place.name}.`; } catch { $("linkbox").hidden = false; $("link").value = url; $("link").select(); } });
addEventListener("hashchange", () => { const p = fromLink(location.hash); if (p) { place = p; tellAll(); } });
tellAll(); setInterval(tellAll, 20000); await Promise.allSettled([document.fonts.load("700 54px Jost")]); requestAnimationFrame(frame); document.documentElement.dataset.ready = "1";
