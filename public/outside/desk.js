import { THINGS, HELP, WEATHER, ROOM, HOME, today, byKey, after, words, noun, season, read, open, tooPrivate, clean } from "./outside.js";
import { art } from "../pets/pets.js";
import { view } from "./view.js";
const $ = (i) => document.getElementById(i), D = window.OfficeStaffData, API = "https://pointcast.xyz/api/loom", el = (t, s, c) => { const e = document.createElement(t); if (s != null) e.textContent = s; if (c) e.className = c; return e; }, out = (t, u) => { const a = el("a", t); a.href = u; return a; };
const box = { get(k, d) { try { return JSON.parse(localStorage.getItem("outside." + k)) || d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("outside." + k, JSON.stringify(v)); } catch { /* private window */ } } };
const pic = (t) => `<svg viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${art(noun(D, t.head, t.body))}</svg>`;
/* the window can be asked for a particular evening: ?at=2026-12-24T21:00 */
const asked = new URLSearchParams(location.search), fixed = asked.get("at") ? new Date(asked.get("at")) : null, now = () => fixed && !isNaN(fixed) ? fixed : new Date(), zone = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ""; } })();
let weather = WEATHER.includes(asked.get("weather")) ? asked.get("weather") : season(now(), zone), done = box.get("done", []), thing = byKey(location.hash) || today(now()), wall = [], busy = false;
const time = (d) => d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const win = view($("view"), D, { now, clock: () => fixed ? 11000 : Date.now(), weather: () => weather, birds: () => done.length + (asked.get("birds") | 0), saw: (who, d) => { $("saw").textContent = `At the window: ${who}. It's ${time(d)}.`; $("view").setAttribute("aria-label", `The view from the office window. A fir tree in glasses, and ${who} stopping by.`); } });
$("sky").onclick = () => { weather = WEATHER[(WEATHER.indexOf(weather) + 1) % WEATHER.length]; win.redraw(); $("skyis").textContent = { snow: "It's snowing.", clear: "It's cleared up.", rain: "It's raining.", leaves: "It's autumn.", blossom: "It's spring." }[weather]; };

function show(move) {
  const t = thing, first = t === today(now()); $("when").textContent = first ? "Today's small thing" : "A small thing"; $("say").textContent = t.say; $("why").textContent = t.why; $("noun").innerHTML = pic(t); $("noun").style.background = t.wall;
  $("src").replaceChildren(document.createTextNode("We read it at "), out(t.src[0], t.src[1]), ...(t.go ? [document.createTextNode(". Here's "), out(t.go[0], t.go[1])] : []), document.createTextNode(".")); const mine = done.includes(t.key); $("did").textContent = mine ? "you've done this one" : "I did it"; $("did").setAttribute("aria-pressed", mine); $("said").textContent = "";
  document.querySelectorAll("#all a").forEach((a) => a.toggleAttribute("aria-current", a.dataset.key === t.key)); if (move) $("today").scrollIntoView({ block: "nearest", behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
}
const birds = () => { const n = done.length; $("birds").textContent = n ? `${n === 1 ? "There's a bird" : `There are ${n} birds`} in the tree. ${n === 1 ? "It's" : "They're"} yours.` : "Do one, and a bird moves into the tree."; };
$("next").onclick = () => { thing = after(thing, now()); history.replaceState(null, "", "#" + thing.key); show(); };
$("did").onclick = () => { const i = done.indexOf(thing.key); if (i >= 0) done.splice(i, 1); else done.push(thing.key); box.set("done", done); show(); birds(); win.redraw(); $("said").textContent = i >= 0 ? "It's flown off." : "Look at the tree."; };
$("x").onclick = () => window.open("https://x.com/intent/post?text=" + encodeURIComponent(words(thing)), "_blank", "noopener");
$("link").onclick = async () => { const u = HOME + "#" + thing.key; try { await navigator.clipboard.writeText(u); $("said").textContent = "Copied."; } catch { $("said").textContent = u; } };
addEventListener("hashchange", () => { const t = byKey(location.hash); if (t) { thing = t; show(true); } });

$("all").replaceChildren(...THINGS.map((t) => { const a = el("a"), away = !open(t, now()); a.href = "#" + t.key; a.dataset.key = t.key; a.innerHTML = `<span class="pic" style="background:${t.wall}">${pic(t)}</span>`; a.append(el("b", t.say)); if (away) a.append(el("small", "back in December")); return a; }));
$("help").replaceChildren(...HELP.map((h) => { const a = el("article"); a.id = h.key; a.append(el("h3", h.title), el("p", h.say)); const u = el("ul"); u.append(...h.links.map(([t, l]) => { const i = el("li"); i.append(out(t, l)); return i; })); a.append(u); return a; }));

/* ---- the fourteenth is yours ---- */
async function post(b) { const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }), j = await r.json().catch(() => ({})); if (!r.ok || j.ok === false) throw new Error(j.error === "rate_limited" ? `That's a lot at once. Try again in ${j.retryAfterSec || 60} seconds.` : "It didn't go up. Try again in a minute."); return j; }
function pin() { const mine = box.get("mine", []); $("wall").replaceChildren(...wall.slice(0, 60).map((w) => { const l = el("li"); l.append(el("b", w.say), el("span", w.who)); const m = mine.find((x) => x.id === w.id); if (m) { const b = el("button", "take it down", "b2"); b.type = "button"; b.onclick = async () => { b.disabled = true; try { await post({ action: "withdraw", to: m.addr, token: m.token }); box.set("mine", box.get("mine", []).filter((x) => x.id !== m.id)); wall = wall.filter((x) => x.id !== m.id); pin(); $("told").textContent = "It's down."; } catch (e) { $("told").textContent = e.message; b.disabled = false; } }; l.append(b); } return l; })); $("none").hidden = wall.length > 0; }
$("f").addEventListener("submit", async (e) => {
  e.preventDefault(); if (busy) return; const say = clean($("yours").value, 140), who = clean($("name").value, 24); if (say.length < 2) { $("told").textContent = "What's the small thing?"; $("yours").focus(); return; } if (!who) { $("told").textContent = "Who should we say it's from?"; $("name").focus(); return; }
  for (const i of ["yours", "name"]) { const bad = tooPrivate($(i).value); if (bad) { $("told").textContent = `That looks like ${bad === "email address" ? "an" : "a"} ${bad}, and anybody can read this wall.`; $(i).focus(); return; } } if (/https?:|www\.|\.(com|xyz|io|net|org)\b/i.test(say)) { $("told").textContent = "No links, please. Just the thing."; $("yours").focus(); return; } if (wall.some((w) => w.say.toLowerCase() === say.toLowerCase())) { $("told").textContent = "Somebody's already said that one. You're in good company."; return; }
  busy = true; $("send").disabled = true; try { const j = await post({ to: ROOM, from: { name: who, kind: "human" }, kind: "note", body: `a small thing: ${say}\n${HOME}` }); box.set("mine", [...box.get("mine", []), { id: j.message.id, addr: j.address, token: j.editToken }].slice(-20)); wall.unshift({ id: j.message.id, say, who }); $("yours").value = ""; pin(); $("told").textContent = "It's on the wall."; } catch (x) { $("told").textContent = x.message; } busy = false; $("send").disabled = false;
});
async function pull() { try { const r = await fetch(API + "?to=" + encodeURIComponent(ROOM) + "&since=0"); if (r.ok) { wall = read((await r.json()).messages); pin(); } } catch { /* the wall can wait */ } }
show(); birds(); pull(); setInterval(() => { if (!document.hidden) pull(); }, 60000);
if (byKey(location.hash)) $("today").scrollIntoView({ block: "start" });
