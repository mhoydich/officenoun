/* the last meeting of 2026 */
import { START, END, ROOM, API, MOST, CREW, HEAVY, check, words, read, program, phase, current, said, until, google, ics, post } from "./agenda.js";
import { PRINTS, print } from "./desk.js";
import { ready, draw } from "./room.js";
import { connect } from "./line.js";
import { pools, nounFor } from "../returns/rules.js";
const $ = (id) => document.getElementById(id), HIDE = [], NOT = new Set(["mouse", "vent", "mirror", "hanger", "paperclip", "retainer"]), still = matchMedia("(prefers-reduced-motion:reduce)");
const sends = /(^|\.)officenoun\.xyz$/.test(location.hostname), KEEP = "last-meeting-2026", el = (t, text, cls) => { const e = document.createElement(t); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
const you = { seed: 1 + Math.floor(Math.random() * 99999999), name: "", mine: [] }; try { const k = JSON.parse(localStorage.getItem(KEEP) || "null"); if (k && Number.isInteger(k.seed)) Object.assign(you, { seed: k.seed, name: String(k.name || "").slice(0, 24), mine: Array.isArray(k.mine) ? k.mine.slice(0, 40) : [] }); } catch { /* it's only so your Noun comes back */ }
const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(you)); } catch { /* fine */ } };
let pool, got = { items: [], re: new Map(), floor: [] }, own = [], list = [], here = 0, said_ = "", showing = "", since = -9, sinceBack = -9, backFor = "", vote = null; const ayes = new Set(), good = new Map();
const nounOf = (seed) => nounFor(pool, "last meeting " + seed), clock = (t) => new Date(t).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).replace(/\s?([AP])M$/, (_, a) => " " + a.toLowerCase() + "m"), at = (x) => clock(START + x.from * 1000), cap = (s) => s[0].toUpperCase() + s.slice(1);

/* ---- what's been handed in ---- */
function settle() { const have = new Set(got.items.map((i) => i.id)); own = own.filter((i) => !have.has(i.id)); list = program([...got.items, ...own], got.re, got.floor); }
async function look() {
  try {
    const r = await fetch(`${API}?to=${encodeURIComponent(ROOM)}&limit=400`, { signal: AbortSignal.timeout(9000) }), j = await r.json(), all = j.messages || [];
    for (const m of all) { const w = (/^desk: (\S+)$/m.exec(String(m.body || "")) || [])[1]; if (w && !good.has(w)) good.set(w, PRINTS.includes(await print(w))); const n = (/^ayes (\d{1,5})$/m.exec(String(m.body || "")) || [])[1]; if (w && n && good.get(w)) vote = Number(n); }
    got = read(all, (w) => good.get(w) === true, HIDE); settle(); said_ = "";
  } catch { /* the meeting goes on. it'll look again */ }
}
let next = 0; function poll() { const now = Date.now(); if (now < next || document.hidden) return; const near = now > START - 120000 && now < END + 60000; next = now + (near ? 6000 : now < END ? 30000 : 90000); look(); }

/* ---- the minutes ---- */
function row(x) {
  const li = el("li"), t = el("time", x.late ? "after" : at(x)); li.append(t); const p = el("p");
  if (x.kind === "chair") p.append(x.note);
  else { p.append(el("b", x.kind === "ours" ? cap(CREW[x.who].name) : x.name || "Somebody"), (x.x ? ", on X" : "") + ": “" + x.say + "”"); if (x.by) { const plain = /^(seconded|i’ll second|it’s in the|got that)/.test(x.re); p.append(el("span", x.kind === "ours" ? `${cap(CREW[x.by].name)}: “${x.re}”` : `Seconded by ${CREW[x.by].name}${plain ? "." : `: “${x.re}”`}`, "re")); } }
  if (you.mine.includes(x.id)) li.classList.add("mine"); li.append(p); return li;
}
function minutes(now) {
  const ph = phase(now), done = ph === "before" ? [] : said(list, now).filter((x) => x.kind !== "chair" || x.note), all = [...got.items, ...own], cur = current(list, now), key = [ph, done.length, all.length, got.re.size, got.floor.length, ph === "on" && cur ? cur.from : 0].join(); if (key === said_) return; said_ = key;
  $("title").textContent = ph === "before" ? "Handed in so far" : ph === "on" ? "The minutes, so far" : "The minutes"; const ol = $("minutes");
  if (ph === "before") { ol.replaceChildren(...all.slice().reverse().map((x) => { const li = el("li"), p = el("p"); p.append(el("b", x.name || "Somebody"), (x.x ? ", on X" : "") + ": “" + x.say + "”"); if (you.mine.includes(x.id)) li.classList.add("mine"); li.append(p); return li; })); $("none").hidden = all.length > 0; $("none").textContent = "Nothing yet. Somebody has to go first."; }
  else { ol.replaceChildren(...(ph === "on" ? done.filter((x) => x !== cur).reverse() : done).map(row)); $("none").hidden = true; }
}

/* ---- the floor ---- */
function floor(now) {
  const ph = phase(now), x = ph === "on" ? current(list, now) : null, t = (now - START) / 1000, typing = $("what").value.trim(); let key = ph + (x ? x.from + (x.id || x.say) : "open"); $("top").dataset.phase = ph;
  $("before").hidden = ph !== "before"; $("saying").hidden = ph !== "on"; $("after").hidden = ph !== "after"; $("form").hidden = ph === "after" || (ph === "on" && t > 545);
  if (ph === "before") $("left").textContent = until(START - now);
  if (key !== showing) {
    showing = key; since = now; backFor = "";
    if (ph === "on") { $("who").textContent = x ? x.kind === "business" ? (x.name || "Somebody") + (x.x ? ", on X" : "") : CREW[x.who].name : "the couch"; if (!x || x.kind !== "business") $("who").append(" ", el("small", "ai")); $("say").textContent = x ? x.say : "the floor’s open. any other business?"; $("who").dataset.mine = x && you.mine.includes(x.id) ? "yes" : ""; $("re").textContent = ""; }
  }
  if (x && x.by && t > x.from + (x.to - x.from) * .52 && backFor !== key) { backFor = key; sinceBack = now; $("re").replaceChildren(el("b", CREW[x.by].name), " ", el("small", "ai"), " " + x.re); }
  const voting = !!(x && x.vote); $("aye").hidden = !voting; if (voting) { const n = Math.max(ayes.size, vote || 0); $("ayes").textContent = n ? `${n} ${n === 1 ? "aye" : "ayes"} so far` : ""; } $("ayes").hidden = !voting;
  if (voting && ayes.has("me") && now - lastAye > 3500) { lastAye = now; line?.aye(); }
  return { x, ph, typing };
}
let lastAye = 0, line = null, drawn = "", busy = 0;
function paint(now, f) {
  const cv = $("room"), dpr = Math.min(3, devicePixelRatio || 1), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr); if (!w || !h) return; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; drawn = ""; }
  const t = (now - START) / 1000, dark = f.ph === "after" ? 1 : f.ph === "on" ? Math.min(1, Math.max(0, (t - 578) / 6)) : 0, crew = f.x && f.x.kind !== "business" ? f.x.who : f.ph === "on" && !f.x ? "couch" : "", person = f.x && f.x.kind === "business" ? nounOf(f.x.seed) : f.ph === "before" && pool ? nounOf(you.seed) : null;
  const a = still.matches ? 9 : (now - since) / 1000, b = still.matches ? 9 : (now - sinceBack) / 1000, key = [w, h, Math.floor(now / 1000), showing, backFor, you.seed, dark.toFixed(2), a < .4 ? now : 0, b < .4 ? now : 0, dark === 1 && !still.matches ? Math.floor(now / 90) : 0].join(); if (key === drawn) return; drawn = key;
  draw(cv, { now, speaker: person, crew, back: backFor && f.x ? f.x.by : "", since: f.ph === "on" ? a : 9, sinceBack: b, dark, gone: f.ph === "after" });
}
function people() { const p = $("here"), n = here; p.hidden = n < 2; p.textContent = phase(Date.now()) === "before" ? `${n} people are here already` : `${n} people in the room`; }
function tick() { const now = Date.now(); poll(); const f = floor(now); minutes(now); paint(now, f); }
const loop = () => { const now = Date.now(); if (now - busy >= 60) { busy = now; if (!document.hidden && pool) tick(); } requestAnimationFrame(loop); };

/* ---- handing something in ---- */
function tell(text, html) { const p = $("said"); p.hidden = !text && !html; p.replaceChildren(); if (html) p.append(...html); else p.textContent = text || ""; }
function place(id) { const now = (Date.now() - START) / 1000, i = list.findIndex((x) => x.id === id); if (i < 0) return "It’s in."; if (list[i].late) return "It’s in. It was a bit late, so it goes at the end."; if (phase(Date.now()) === "before") return `It’s in. It gets read out just after ${clock(START)}, whether you’re here or not.`; const n = list.slice(0, i).filter((x) => x.from > now).length; return n ? `It’s in. ${n === 1 ? "One" : n} before you.` : "It’s in. You’re next."; }
$("form").addEventListener("submit", async (e) => {
  e.preventDefault(); document.activeElement?.blur?.(); const c = check($("what").value, $("name").value), b = $("hand");
  if (HEAVY.test(c.say + " " + c.name)) { const tel = el("a", "988"), help = el("a", "findahelpline.com"); tel.href = "tel:988"; help.href = "https://findahelpline.com"; help.rel = "noopener"; return tell("", ["If that one’s not a joke, please talk to somebody today. In the US you can call or text ", tel, ", any time. Anywhere else, ", help, " has a number near you."]); }
  if (c.why) { tell(c.why); $("what").focus(); return; }
  b.disabled = true; b.textContent = "Writing it down…";
  try {
    let m;
    if (sends) { const r = await fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "append", to: ROOM, from: { name: c.name || "somebody at the meeting " + (1000 + Math.floor(Math.random() * 9000)), kind: "human" }, kind: "note", body: words(c.say, c.name, you.seed) }), signal: AbortSignal.timeout(12000) }), j = await r.json().catch(() => ({})); if (r.status === 429) { tell("There’s a line for the pencil. Give it a minute and try again."); return; } if (!r.ok || j.ok === false) throw new Error(r.status); m = { id: j.message?.id || "m_here" + Date.now(), seq: j.message?.seq || 1e9, at: Date.now() }; }
    else m = { id: "m_here" + Date.now(), seq: 1e9, at: Date.now() };
    own.push({ ...m, say: c.say, name: c.name, seed: you.seed }); you.mine.push(m.id); you.name = c.name; keep(); settle(); said_ = ""; $("what").value = ""; tell(place(m.id)); $("share").hidden = false;
  } catch { tell("That didn’t go in. Give it a minute and try again."); } finally { b.disabled = false; b.textContent = "Put it in the minutes"; }
});
$("aye").addEventListener("click", () => { ayes.add("me"); lastAye = Date.now(); line?.aye(); $("aye").disabled = true; $("aye").textContent = "aye"; });
$("room").addEventListener("click", () => { if (phase(Date.now()) !== "before") return; you.seed = 1 + Math.floor(Math.random() * 99999999); keep(); drawn = ""; });

function start() {
  pool = pools(window.OfficeStaffData); pool.head = pool.head.filter((h) => !NOT.has(h)); if (you.name) $("name").value = you.name; $("what").maxLength = MOST;
  $("google").href = google(); $("ics").href = URL.createObjectURL(new Blob([ics()], { type: "text/calendar" })); $("ics").download = "last-meeting-of-2026.ics"; $("share").href = post();
  const s = new Date(START); $("day").textContent = `${s.toDateString() === new Date().toDateString() ? "Today" : s.toLocaleDateString([], { weekday: "long" })}, ${clock(START)} where you are`;
  if (sends && Date.now() < END + 6e5) line = connect({ here: (n) => { if (n !== here) { here = n; people(); } }, aye: (sid) => { if (line && sid === line.me) return; ayes.add(sid); } });
  settle(); Promise.all([ready, document.fonts.load("700 20px Jost")]).then(() => { drawn = ""; tick(); loop(); });
}
if (window.OfficeStaffData) start(); else addEventListener("DOMContentLoaded", start);
