/* somebody holds a thing up, and you decide who to believe. there are eleven, and then there's a new one every day */
import { N, SITE, THINGS, WHO, came, score, tell, verdict, welcome } from "./rules.js";
import { dateOf, dayOf, fromHash, reminder, thingOn, toHash } from "./days.js";
import { INK, card, person, stick } from "./card.js";
import * as s from "./sound.js";
const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, nap = (ms) => new Promise((ok) => setTimeout(ok, ms)), KEEP = "officenoun-whats-this", pics = new Map();
/* which ones you've done is kept in your own browser. day is null while you're on the eleven */
let at = 0, picks = [], run = 0, day = null, kept = { eleven: false, days: {}, came: [] }, took = "";
try { const k = JSON.parse(localStorage.getItem(KEEP)); if (k && typeof k === "object") kept = { eleven: k.eleven === true, days: k.days && typeof k.days === "object" ? k.days : {}, came: came(k.came) }; } catch { /* nobody's been yet */ }
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(kept)); } catch { /* then it lasts as long as the page does */ } }, now = () => (day === null ? THINGS[at] : thingOn(day));
/* the date sits next to the question, so on a small phone it's a short one */
const when = (n) => { const d = dateOf(n); return innerWidth < 400 || d.length > 10 ? d.replace(/^(\w{3})\w+/, "$1") : d; };
const load = (id) => { if (!pics.has(id)) { const i = new Image(); i.src = `art/${id}.webp`; pics.set(id, i); } return pics.get(id).decode().catch(() => {}); };
const buttons = new Map(WHO.map((w) => { const b = document.createElement("button"), c = document.createElement("canvas"), t = document.createElement("span"); b.type = "button"; c.width = c.height = 128; c.setAttribute("aria-hidden", "true"); b.append(c, t); b.onclick = () => pick(w); $("say").append(b); return [w, { b, t, c }]; }));
function show() {
  const t = now(), today = dayOf(); run++; took = ""; document.body.style.backgroundColor = t.color; $("n").textContent = day === null ? `${at + 1} of ${N}` : when(day); $("label").hidden = true; $("thing").classList.remove("told"); $("next").hidden = true; $("by").textContent = ""; $("told").textContent = ""; const i = $("pic"); i.src = `art/${t.id}.webp`; i.alt = day === null ? `A painting of a strange old thing. It’s number ${at + 1}.` : `A painting of a strange old thing. It’s the one for ${dateOf(day)}.`; if (!calm) { i.classList.remove("in"); void i.offsetWidth; i.classList.add("in"); }
  for (const w of WHO) { const { b, t: line } = buttons.get(w); b.className = ""; b.disabled = false; line.textContent = t.lines[w]; b.setAttribute("aria-label", `The ${w} says: ${t.lines[w]}`); } if (day === null && THINGS[at + 1]) load(THINGS[at + 1].id);
  $("todays").hidden = today < 0 || day === today; $("prev").hidden = !(day > 0); $("eleven").hidden = day === null; $("ask").hidden = day === null || day !== today || !reminder(); $("soon").hidden = today < 0 ? false : day === null; $("soon").textContent = today < 0 ? "There’s a new one every day, starting tomorrow." : welcome(kept.came.length);
}
async function pick(w) {
  const t = now(), me = run, win = t.right || w, ok = w === win; if (took) return; took = w; if (day === null) picks[at] = w; else { kept.days[day] = w; keep(); } for (const k of WHO) { const { b } = buttons.get(k); b.disabled = true; b.classList.add(k === win ? "right" : k === w ? "wrong" : "quiet"); }
  $("name").textContent = `${t.name}. `; $("what").textContent = t.what; $("label").hidden = false; $("thing").classList.add("told"); $("by").textContent = `Painted by ${t.artist}, ${t.year}.`; $("next").textContent = day === null ? (at < N - 1 ? "Next one" : "How did I do?") : day > 0 && !kept.days[day - 1] ? (day === dayOf() ? "Yesterday’s as well" : "The day before that") : "Send it to somebody"; $("next").hidden = false; $("next").focus({ preventScroll: true }); ok ? s.yes() : s.no(); navigator.vibrate?.(ok ? 18 : [10, 60, 10]);
  seen(); /* and then the couch has a think about it */ await nap(calm ? 0 : 900); if (me !== run) return; const c = buttons.get("couch"); c.t.textContent = t.after; c.b.classList.add("speaks"); c.b.setAttribute("aria-label", `The couch says: ${t.after}`); s.couch(t.right === "couch");
}
/* the first guess of a day is a day you came. it says so when you come back */
function seen() { const d = new Date(), t = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, "0")).join("-"); if (kept.came.includes(t)) return; kept.came = came([...kept.came, t]); keep(); if (dayOf() >= 0) $("soon").textContent = welcome(kept.came.length); }
const first = () => { buttons.get("owl").b.focus({ preventScroll: true }); if (scrollY > 40) scrollTo(0, 0); };
function one(n) { day = n; $("end").hidden = true; $("game").hidden = false; $("h").textContent = "What’s this for?"; $("h").classList.remove("long"); show(); }
function start() { day = null; at = 0; picks = []; $("end").hidden = true; $("game").hidden = false; $("linkbox").hidden = true; $("h").textContent = "What’s this for?"; $("h").classList.remove("long"); show(); }
$("next").onclick = () => { if (day === null) { if (at < N - 1) { at++; show(); first(); } else done(); } else if (day > 0 && !kept.days[day - 1]) { one(day - 1); first(); } else give(); };
$("prev").onclick = () => { one(day - 1); first(); }; for (const b of [$("todays"), $("new")]) b.onclick = () => { one(dayOf()); first(); scrollTo(0, 0); }; for (const b of [$("eleven"), $("again")]) b.onclick = () => { if (location.hash) history.replaceState(null, "", location.pathname); start(); scrollTo(0, 0); first(); };
/* everything that came past, green if you got it, pink if you didn't, and one square for the couch */
function sheet(c, n) {
  const W = 1080, H = 1350; c.fillStyle = "#ffeecb"; c.fillRect(0, 0, W, H); c.fillStyle = INK; c.textAlign = "left"; c.textBaseline = "alphabetic"; c.font = "700 150px Jost"; c.fillText(`${n} of ${N}`, 44, 168); c.font = "700 46px Jost"; c.textAlign = "right"; c.fillText("what’s this for?", 1036, 166);
  const w = 320, h = 256, g = 16; for (let i = 0; i < 12; i++) {
    const x = 44 + (i % 3) * (w + g), y = 212 + Math.floor(i / 3) * (h + g), t = THINGS[i]; c.fillStyle = t ? (picks[i] === t.right ? "#79d3bd" : "#ff9fb0") : "#ffb81f"; c.fillRect(x, y, w, h);
    if (t) stick(c, pics.get(t.id), x + 22, y + 20, w - 44, h - 40, { blur: 10, dx: 3, dy: 6 }); else { person(c, "couch", x + 14, y + 32, 7); c.fillStyle = INK; c.font = "700 64px Jost"; c.textAlign = "center"; c.fillText("1", x + 272, y + 122); c.font = "700 30px Jost"; c.fillText(`of ${N}`, x + 272, y + 162); }
  }
  c.fillStyle = INK; c.font = "500 28px Jost"; c.textAlign = "left"; c.fillText("officenoun.xyz/whats-this-for", 44, 1326);
}
async function done() {
  const n = score(picks), last = picks[N - 1] === "couch"; run++; kept.eleven = true; keep(); $("game").hidden = true; $("end").hidden = false; $("h").textContent = verdict(n, last); $("h").classList.add("long"); $("n").textContent = ""; document.body.style.backgroundColor = "#ffeecb"; $("by").textContent = ""; $("verdict").textContent = `${n} of ${N}. ${verdict(n, last)}`; $("new").hidden = dayOf() < 0; $("later").textContent = dayOf() < 0 ? "There’s a new one every day, starting tomorrow." : "There’s a new one every day.";
  await Promise.all(THINGS.map((t) => load(t.id))); sheet($("sheet").getContext("2d"), n); $("sheet").setAttribute("aria-label", `${n} of ${N}. All eleven things in squares. ${THINGS.filter((t, i) => picks[i] === t.right).map((t) => t.name.toLowerCase()).join(", ") || "None of them"} in green.`); scrollTo(0, 0); $("send").focus({ preventScroll: true }); s.end(n);
}
const phone = () => navigator.share && !matchMedia("(pointer: fine)").matches, file = async (c) => new File([await new Promise((ok) => c.toBlob(ok, "image/jpeg", .92))], "whats-this-for.jpg", { type: "image/jpeg" });
/* a phone asks who. a laptop copies it */
async function pass(c, text, url) {
  if (phone()) { try { const o = { files: [await file(c)], text: `${text} ${url}` }; await navigator.share(navigator.canShare?.(o) ? o : { text, url }); return; } catch (e) { if (e.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(`${text} ${url}`); $("told").textContent = "Copied. Paste it wherever they’ll see it."; } catch { $("linkbox").hidden = false; $("url").value = url; $("url").focus(); $("url").select(); }
}
async function give() { const t = thingOn(day), c = document.createElement("canvas"); c.width = 1080; c.height = 1350; await load(t.id); card(c.getContext("2d"), t, pics.get(t.id)); pass(c, "what’s this for? the couch says you sit on it.", SITE + toHash(day)); }
$("send").onclick = () => pass($("sheet"), tell(score(picks)), SITE);
$("save").onclick = async () => { const f = await file($("sheet")); if (phone() && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === "AbortError") return; } } const a = document.createElement("a"), u = URL.createObjectURL(f); a.href = u; a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); $("told").textContent = "Saved."; };
$("ask").onclick = () => { const r = reminder(); if (!r) return; const a = document.createElement("a"), u = URL.createObjectURL(new Blob([r], { type: "text/calendar" })); a.href = u; a.download = "whats-this-for.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); $("told").textContent = "That’s for your calendar. Open it, and it’ll ask you at this time every day till January 31."; };
$("sound").onclick = () => { s.sound(!s.on); $("sound").textContent = s.on ? "Turn the sound off" : "Turn the sound on"; if (s.on) s.yes(); };
for (const w of WHO) person(buttons.get(w).c.getContext("2d"), w, 0, 0, 4);
/* a link goes to its own day. if you've done the eleven, you get today's */
const go = () => { const n = fromHash(location.hash, dayOf()); if (n !== null) one(n); else if (kept.eleven && dayOf() >= 0) one(dayOf()); else start(); }; go(); addEventListener("hashchange", go); load(now().id);
await Promise.all([document.fonts.load("700 60px Jost"), document.fonts.load("500 24px Jost")]).catch(() => {});
