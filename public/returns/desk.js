/* the desk: the counter, the shelf, the string and your circle. strangers' words only ever go in as text. */
import * as R from "./rules.js";
import { STAFF, CLERK, everybody } from "./staff.js";
import { nounSvg, parcel, ringCanvas, picture } from "./art.js";

const $ = (i) => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)"), SVG = "http://www.w3.org/2000/svg";
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const query = new URLSearchParams(location.search), pretend = query.get("pretend") === "1", asked = /^\d{4}-\d{2}-\d{2}$/.test(query.get("today") || "") ? query.get("today") : "";
const now = () => asked ? Date.parse(asked + "T12:00:00-08:00") : Date.now();
/* pretend mode is always open. looking at another day never sends anything */
const open = () => pretend && !asked ? true : now() >= R.OPENS;
const sends = !pretend && !asked;
const POOL = R.pools(window.OfficeStaffData), NOT_YET = "the desk opens on boxing day, saturday the 26th, 8 in the morning pacific.";
const KEY = "officenoun.returns";
const box = {
  get() { if (!sends) return null; try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  set(v) { if (!sends) return; try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* private window */ } }
};

let settled = false, visitors = [], kept = [], days = [], mine = box.get(), choices = mine?.points || [], fussy = !!mine?.anyone, sizes = {}, busy = false, quiet = false;
if (mine && !(mine.id && mine.thing && mine.name)) mine = null;

/* ---- who's on the shelf ---- */
const me = () => mine && { id: mine.id, at: mine.at, name: mine.name, thing: mine.thing, points: choices, anyone: fussy };
function all() {
  const gone = R.swapped(days), rest = visitors.filter((v) => v.id !== mine?.id && !gone.has(v.id));
  return everybody(mine && !gone.has(mine.id) ? [...rest, me()] : rest);
}
const nounOf = (r) => r.noun || R.nounFor(POOL, r.id);
/* yours, then the ones that would close a circle, smallest first, then the newest. worked out when you hand yours in,
   not on every tap, so nothing moves under your finger. anybody new goes in with the newest */
const OURS = ["printer", "owl", "calculator", "mug", "cactus", "laptop", "mouse", "gavel", "stapler", "toaster", "mailbox", "fan"].map((k) => "s_" + k);
let close = new Map(), arranged = null;
function arrange() {
  arranged = mine?.id || null;
  close = new Map(Object.entries(sizes).filter(([, n]) => n > 0));
}
function order(list) {
  const key = (r) => r.id === mine?.id ? [0, 0] : close.has(r.id) ? [1, close.get(r.id)] : r.staff ? [3, OURS.indexOf(r.id)] : [2, -r.at];
  return list.map((r) => [key(r), r]).sort(([a, x], [b, y]) => a[0] - b[0] || a[1] - b[1] || y.at - x.at).map(([, r]) => r);
}
/* what's showing before "the rest of the shelf": the first few, and anything you've pointed at or are swapping with */
const wide = matchMedia("(min-width:900px)");
let whole = false, circled = false;
function showing(list) {
  const sorted = order(list);
  if (whole) return sorted;
  const few = wide.matches ? 24 : 12, need = new Set(mine ? choices : []);
  if (mine) for (const id of R.circles(list).circles.find((c) => c.includes(mine.id)) || []) need.add(id);
  /* before yours is in, its empty hole takes one of the places */
  return sorted.filter((r, i) => i < (mine ? few : few - 1) || need.has(r.id));
}

/* ---- the shelf ---- */
const cells = new Map();
function cell(r) {
  const own = r.id === mine?.id, li = el("li"), c = el(own ? "div" : "button", "cell" + (own ? " yourhole" : "")), art = parcel(r.id), p = el("span", "parcel"), tag = el("span", "tag");
  p.innerHTML = art.svg; tag.append(el("span", "what", r.thing), el("span", "who", own ? `${r.name}. that's yours.` : r.name));
  c.append(p, tag); li.append(c);
  if (!own) { c.type = "button"; c.onclick = () => point(r.id); c.onpointerenter = c.onfocus = () => peek(r.id); c.onpointerleave = c.onblur = () => peek(null); }
  cells.set(r.id, { li, c, tag, art, p });
  return li;
}
function hole() {
  const li = el("li"), c = el("div", "cell empty"); c.id = "hole"; c.append(el("span", "", "yours goes here")); li.append(c); return li;
}
let drawn = "";
function shelf() {
  const list = all(), part = showing(list), sig = part.map((r) => r.id + r.thing + r.name).join("\n") + (mine ? "" : "+");
  if (sig !== drawn) {
    drawn = sig; const had = document.activeElement?.closest?.("#shelf li")?.dataset.id; cells.clear();
    $("shelf").replaceChildren(...(mine ? [] : [hole()]), ...part.map((r) => { const li = cell(r); li.dataset.id = r.id; return li; }));
    if (had) cells.get(had)?.c.focus({ preventScroll: true });
  }
  $("more").hidden = part.length >= list.length;
  fill(); marks();
}
/* empty holes to the end of the row */
function fill() {
  const ul = $("shelf"); ul.querySelectorAll(".spare").forEach((x) => x.remove());
  const cols = getComputedStyle(ul).gridTemplateColumns.split(" ").length, over = ul.children.length % cols;
  for (let i = over; over && i < cols; i++) { const li = el("li", "spare"); li.setAttribute("aria-hidden", "true"); ul.append(li); }
}
/* the numbers and the "right now"s */
function marks() {
  const live = choices.filter((id) => cells.has(id));
  for (const [id, x] of cells) {
    if (id === mine?.id) continue;
    const n = live.indexOf(id), size = sizes[id] || 0;
    x.tag.querySelector(".no")?.remove(); x.c.querySelector(".hint")?.remove();
    x.c.classList.toggle("picked", n >= 0); x.c.classList.toggle("hot", size > 0); x.c.setAttribute("aria-pressed", String(n >= 0));
    if (n >= 0) { const b = el("span", "no", String(n + 1)); b.setAttribute("aria-hidden", "true"); x.tag.append(b); }
    if (size) {
      /* it only ever breaks after the comma */
      const h = el("span", "hint"); h.append(el("span", size <= 12 ? "nb" : "", `circle of ${R.num(size)},`), " ", el("span", "nb", "right now")); x.c.append(h);
    }
  }
}

/* ---- the string ---- */
let peeking = null;
const pinOf = (id, base) => {
  const x = cells.get(id); if (!x) return null;
  const s = x.p.firstElementChild.getBoundingClientRect(), k = s.width / 120;
  return [s.left - base.left + x.art.pin[0] * k, s.top - base.top + x.art.pin[1] * k];
};
function thread(pts, closed) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  const n = closed ? pts.length : pts.length - 1;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], sag = Math.min(26, Math.hypot(b[0] - a[0], b[1] - a[1]) * .06) * (i % 2 && pts.length === 2 ? -1 : 1); d += `Q${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2 + sag).toFixed(1)} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`; }
  return d;
}
function strings() {
  const svg = $("strings"), base = $("wall").getBoundingClientRect(), list = all(), done = R.circles(list), out = [], pins = new Map();
  const add = (ids, closed, width, dash) => {
    const pts = ids.map((id) => pinOf(id, base));
    if (pts.length < 2 || pts.some((p) => !p)) return;
    pts.forEach((p, i) => pins.set(ids[i], p));
    if (!closed) { const [x, y] = pts[pts.length - 1]; pts.push([x + 16, y + 44]); }
    const d = thread(pts, closed);
    for (const [stroke, w] of [["#fbf3df", width + 3], ["#c4301c", width]]) { const p = document.createElementNS(SVG, "path"); p.setAttribute("d", d); p.setAttribute("fill", "none"); p.setAttribute("stroke", stroke); p.setAttribute("stroke-width", w); p.setAttribute("stroke-linejoin", "round"); p.setAttribute("stroke-linecap", "round"); if (dash) p.setAttribute("stroke-dasharray", dash); out.push(p); }
  };
  for (const c of done.circles) if (!c.includes(mine?.id)) add(c, true, 2);
  add(R.loose(list), false, 2, "9 8");
  const ring = done.circles.find((c) => c.includes(mine?.id)); if (ring) add(ring, true, 5);
  if (peeking && sizes[peeking]) {
    const would = R.circles(list.map((r) => r.id === mine.id ? { ...r, points: [peeking, ...choices.filter((x) => x !== peeking)] } : r)).circles.find((c) => c.includes(mine.id));
    if (would) add(would, true, 4, "3 9");
  }
  for (const [x, y] of pins.values()) { const c = document.createElementNS(SVG, "circle"); c.setAttribute("cx", x); c.setAttribute("cy", y); c.setAttribute("r", 6); c.setAttribute("fill", "#e0a83a"); c.setAttribute("stroke", "#1c2744"); c.setAttribute("stroke-width", 2.5); out.push(c); }
  svg.replaceChildren(...out);
}
function peek(id) { if (id === peeking || !mine) return; peeking = id; strings(); }

/* ---- the hints, off the first paint ---- */
let thinking = 0;
function think() {
  clearTimeout(thinking);
  if (!mine) { sizes = {}; if (arranged) { arrange(); shelf(); } marks(); strings(); return; }
  thinking = setTimeout(() => {
    sizes = mine ? R.hints(all(), mine.id) : {};
    /* the first time for this parcel, the shelf is put in order */
    if (mine && arranged !== mine.id && settled) { arrange(); shelf(); }
    marks(); strings();
  }, 30);
}

/* ---- where you stand ---- */
const bare = (thing) => thing.replace(/^(a|an|the|some)\s+/i, "").replace(/[.!?。]+$/, "");
const trim = (s) => s.replace(/[.!?。]+$/, "");
function standing() {
  const list = all(), by = new Map(list.map((r) => [r.id, r]));
  if (!mine) return open() ? "tap the thing you'd like more than yours. hand yours in first." : `here's what's on the shelf already. ${NOT_YET}`;
  if (R.swapped(days).has(mine.id)) return "yours has swapped. it's in the circles below.";
  const s = R.story(list, mine.id);
  if (s.state === "circle") return `you're in ${R.circleOf(s.circle.length)}. it swaps when the desk closes at 6.`;
  if (s.state === "waiting") return "you're not fussy. the first person to point at your thing swaps with you.";
  if (s.state === "taken") return "everything you pointed at is going round in somebody else's circle. point at something else.";
  if (s.state !== "open") return "the ones with red string would go round right now.";
  const [, first, second] = s.chain, a = by.get(first), last = by.get(s.chain.at(-1)), mineWord = bare(mine.thing);
  const theirs = second ? `${a.name}'s pointing at ${trim(by.get(second).thing)}` : `${a.name} isn't pointing at anything on the shelf`;
  const closer = last === a ? `if ${a.name} pointed at your ${mineWord}, that'd be ${R.circleOf(2)}.` : `it closes if ${last.name} points at your ${mineWord}. that'd be ${R.circleOf(s.chain.length)}.`;
  return `you're pointing at ${trim(a.thing)}. ${theirs}. it hasn't come round yet. ${closer}`;
}

/* ---- your list ---- */
function picks() {
  const by = new Map(all().map((r) => [r.id, r])), live = choices.filter((id) => by.has(id));
  $("picks").replaceChildren(...(mine ? live : []).map((id, i) => {
    const li = el("li"), thing = by.get(id).thing; li.append(el("span", "n", String(i + 1)), el("span", "t", thing));
    if (i) { const up = el("button", "b2", "move up"); up.type = "button"; up.setAttribute("aria-label", `move ${thing} up`); up.onclick = () => { const a = choices.indexOf(id), b = choices.indexOf(live[i - 1]); [choices[a], choices[b]] = [choices[b], choices[a]]; changed(); ($("picks").children[i - 1]?.querySelector("button") || $("picks").children[i - 1])?.focus(); }; li.append(up); }
    const off = el("button", "b2", "off"); off.type = "button"; off.setAttribute("aria-label", `stop pointing at ${thing}`); off.onclick = () => point(id); li.append(off);
    return li;
  }));
}
function point(id) {
  if (!mine) { $("told").textContent = open() ? "hand something in first. then point." : NOT_YET; const calm = still.matches ? "auto" : "smooth"; $("thing").scrollIntoView({ block: "center", behavior: calm }); $("thing").focus({ preventScroll: true }); return; }
  if (R.swapped(days).has(mine.id)) return;
  const here = new Set(all().map((r) => r.id)); choices = choices.filter((x) => here.has(x));
  if (choices.includes(id)) choices = choices.filter((x) => x !== id);
  else if (choices.length >= R.MAX.points) { $("told").textContent = "five is plenty. take one off first."; $("where").textContent = "five is plenty. take one off first."; return; }
  else choices.push(id);
  changed();
}

/* ---- your circle ---- */
let ringSig = "", ringMembers = [], ringSize = 0, width = 0;
function myCircle() {
  const list = all(), by = new Map(list.map((r) => [r.id, r]));
  let members = null, when = "if the desk closed now. it closes at 6 in the evening, pacific time.";
  if (mine) {
    const past = days.find((d) => d.circles.some((c) => c.some((x) => x.id === mine.id)));
    if (past) { const c = past.circles.find((x) => x.some((y) => y.id === mine.id)), i = c.findIndex((x) => x.id === mine.id); members = c.slice(i).concat(c.slice(0, i)); when = `swapped on ${day(past.day)}.`; }
    else { const s = R.story(list, mine.id); if (s.state === "circle") members = s.circle.map((id) => by.get(id)); }
  }
  $("mycircle").hidden = !members; $("dock").hidden = !members || seen;
  if (!members) { ringSig = ""; return; }
  ringMembers = members.map((r) => ({ id: r.id, name: r.name, thing: r.thing, noun: nounOf(r) })); ringSize = members.length;
  const n = ringSize, got = (i) => trim(ringMembers[(i + 1) % n].thing);
  $("ring-h").textContent = `${R.circleOf(n)}.`; $("ring-when").textContent = when;
  $("docklink").textContent = `you're in ${R.circleOf(n)}. see it.`;
  $("ring-words").textContent = ringMembers.map((m, i) => i ? `${m.name} gets ${got(i)}.` : `you get ${got(0)}.`).join(" ");
  $("tell").href = R.composeUrl(n, got(0));
  const sig = JSON.stringify(ringMembers) + width; if (sig === ringSig) return; ringSig = sig;
  drawRing();
}
function drawRing() {
  if ($("mycircle").hidden) return;
  const w = Math.min(820, $("mycircle").clientWidth - 2 * parseFloat(getComputedStyle($("mycircle")).paddingLeft));
  /* past eight the words underneath do the talking */
  ringCanvas($("ring"), ringMembers, Math.floor(w), { words: ringSize <= (w < 560 ? 6 : 8) });
  $("ring").setAttribute("aria-label", `${R.circleOf(ringSize)} of Nouns, each with an arrow to the next one's parcel. the words underneath say who gets what.`);
}
let seen = false;
new IntersectionObserver((e) => { seen = e[0].isIntersecting || e[0].boundingClientRect.top < 0; $("dock").hidden = $("mycircle").hidden || seen; }).observe($("mycircle"));
$("save").onclick = async () => {
  await document.fonts.ready; picture($("print"), ringMembers, ringSize);
  $("print").toBlob((blob) => { if (!blob) return; const a = el("a"); a.href = URL.createObjectURL(blob); a.download = `${R.circleOf(ringSize).replace(/ /g, "-")}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, "image/png");
};

/* ---- the circles so far ---- */
const day = (d) => new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }).format(new Date(d + "T12:00:00Z")).toLowerCase();
let daysSig = "";
function rings(groups) {
  const ul = el("ul", "rings");
  for (const members of groups) {
    const li = el("li"), c = el("canvas"), n = members.length;
    li.dataset.key = members.map((m) => `${m.name}:${m.thing}`).join("|"); li.tabIndex = -1;
    c.setAttribute("aria-hidden", "true"); ringCanvas(c, members.slice(0, 12), 210, { words: false });
    li.append(c, el("b", "", R.circleOf(n)), el("p", "", members.map((m, i) => `${m.name} gets ${trim(members[(i + 1) % n].thing)}.`).join(" "))); ul.append(li);
  }
  return ul;
}
function soFar() {
  const list = all(), by = new Map(list.map((r) => [r.id, r]));
  const current = R.circles(list).circles.map((c) => c.map((id) => ({ name: by.get(id).name, thing: by.get(id).thing, noun: nounOf(by.get(id)) })));
  const few = wide.matches ? 6 : 4, sig = JSON.stringify([current, days.map((d) => d.day), few, circled]); if (sig === daysSig) return; daysSig = sig;
  const sections = [["if we closed now", current], ...days.slice().reverse().map((d) => [`swapped on ${day(d.day)}`, d.circles])];
  const biggest = sections.flatMap(([, groups]) => groups).sort((a, b) => b.length - a.length), picked = new Set(circled ? biggest : biggest.slice(0, few));
  const out = [];
  for (const [i, [head, groups]] of sections.entries()) {
    const some = groups.filter((g) => picked.has(g)).sort((a, b) => b.length - a.length);
    if (some.length) out.push(el("h3", "", head), rings(some));
    else if (!i && !groups.length) out.push(el("h3", "", head), el("p", "", "nothing's come round yet. somebody has to go first."));
  }
  $("days").replaceChildren(...out);
  $("every").hidden = picked.size >= biggest.length;
}

/* ---- all of it ---- */
function counter() {
  const gone = mine && R.swapped(days).has(mine.id);
  $("f").hidden = !!mine; $("mine").hidden = !mine;
  if (mine) { $("mything").textContent = mine.thing; $("back").textContent = gone ? "hand in something else" : "take it back"; }
  $("send").textContent = !open() ? "opens on the 26th" : busy ? "wrapping" : "hand it over";
  $("quiet").hidden = !quiet; $("quiet").textContent = visitors.length ? "the room isn't answering, so the shelf might be a bit behind." : "the room isn't answering, so it's our own things on the shelf for now.";
  $("anyone").checked = fussy;
}
function draw() { counter(); shelf(); picks(); $("where").textContent = standing(); myCircle(); soFar(); strings(); }
function changed() { $("told").textContent = ""; if (mine) { mine.points = choices; mine.anyone = fussy; box.set(mine); later(); } draw(); think(); }

/* ---- the loom ---- */
/* every change of mind is one more line in the room, so wait until the tapping stops */
async function post(b) {
  const r = await fetch(R.API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b), keepalive: true }), j = await r.json().catch(() => ({}));
  if (!r.ok || j.ok === false) throw new Error(j.error === "rate_limited" ? `that's a lot at once. try again in ${Number(j.retryAfterSec) || 60} seconds.` : "it didn't go. try again in a minute.");
  return j;
}
let waiting = 0, edits = Promise.resolve();
function later() {
  if (!sends) return;
  clearTimeout(waiting);
  waiting = setTimeout(() => { waiting = 0; flush(); }, 5000);
}
function flush() {
  if (!mine?.token) return;
  const note = { action: "edit", to: mine.addr, token: mine.token, body: R.words({ ...mine, points: choices, anyone: fussy }) };
  edits = edits.then(() => post(note)).then(() => {}, () => { $("told").textContent = "your pointing didn't save. tap it again in a minute."; });
}
addEventListener("pagehide", () => { if (waiting) { clearTimeout(waiting); waiting = 0; flush(); } });

/* ---- the bell ---- */
let ac = null;
function ding() {
  $("bell").classList.remove("ding"); void $("bell").offsetWidth; $("bell").classList.add("ding");
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    const t = ac.currentTime + .02;
    for (const [f, loud, len] of [[1568, .22, 1.2], [3920, .07, .5], [2349, .09, .8]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + len); }
  } catch { /* no sound is fine */ }
}
$("bell").onclick = ding;

/* the parcel wraps itself on the counter and goes up into its hole */
async function fly(id) {
  const x = cells.get(id); if (!x || still.matches || !document.body.animate) { x?.c.scrollIntoView({ block: "nearest" }); return; }
  const start = $("clerk").getBoundingClientRect(), f = el("div", "flying"); f.innerHTML = x.art.svg; document.body.append(f);
  x.p.style.visibility = x.tag.style.visibility = "hidden";
  const sx = start.right + 6, sy = start.bottom - 96;
  try {
    for (const [i, t] of [...f.querySelectorAll(".twine")].entries()) { const l = t.getTotalLength(); t.style.strokeDasharray = l; t.animate([{ strokeDashoffset: l }, { strokeDashoffset: 0 }], { duration: 500, delay: 150 + i * 80, fill: "both" }); }
    await f.animate([{ transform: `translate(${sx}px,${sy}px) scale(.3)` }, { transform: `translate(${sx - 8}px,${sy - 14}px) scale(1.12)`, offset: .7 }, { transform: `translate(${sx}px,${sy}px) scale(1)` }], { duration: 320, fill: "forwards" }).finished;
    await new Promise((r) => setTimeout(r, 420));
    const r = x.c.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight) { window.scrollBy({ top: r.top - innerHeight * .3, behavior: "auto" }); }
    const to = x.p.firstElementChild.getBoundingClientRect(), from = f.getBoundingClientRect();
    await f.animate([{ transform: `translate(${from.left}px,${from.top}px) scale(1)` }, { transform: `translate(${to.left}px,${to.top}px) scale(${to.width / 150})` }], { duration: 650, easing: "cubic-bezier(.6,-.2,.3,1.15)", fill: "forwards" }).finished;
  } finally { f.remove(); x.p.style.visibility = x.tag.style.visibility = ""; }
}

/* ---- handing in ---- */
const say = (t) => { $("told").textContent = t; };
$("f").addEventListener("input", () => { say(""); for (const i of ["thing", "name"]) $(i).removeAttribute("aria-invalid"); });
$("f").addEventListener("submit", async (e) => {
  e.preventDefault(); if (busy) return;
  if (!open()) return say(NOT_YET);
  const c = R.check($("thing").value, $("name").value);
  if (c.why) { say(c.why); $(c.field).setAttribute("aria-invalid", "true"); $(c.field).focus(); return; }
  busy = true; $("send").disabled = true; counter(); say("");
  const note = { thing: c.thing, name: c.name, points: [], anyone: fussy };
  try {
    if (sends) {
      const j = await post({ to: R.ROOM, from: { name: c.name, kind: "human" }, kind: "note", body: R.words(note) });
      mine = { ...note, id: j.message.id, addr: j.address, token: j.editToken, at: Date.parse(j.message.at) || Date.now() };
      box.set(mine);
    } else mine = { ...note, id: "m_pretend" + Date.now().toString(36), at: Math.max(now(), ...visitors.map((v) => v.at + 1000)) };
    choices = []; sizes = R.hints(all(), mine.id); arrange(); draw();
    await fly(mine.id); ding(); strings(); think();
    say("it's on the shelf. now point at something.");
    cells.get(mine.id) && $("shelf-h").scrollIntoView({ block: "start", behavior: still.matches ? "auto" : "smooth" });
  } catch (x) { say(x.message === "Failed to fetch" ? "it didn't go. try again in a minute." : x.message); }
  busy = false; $("send").disabled = false; counter();
});
$("back").onclick = async () => {
  if (!mine) return;
  const gone = R.swapped(days).has(mine.id);
  $("back").disabled = true;
  try {
    clearTimeout(waiting); waiting = 0;
    if (sends && !gone) { await edits; await post({ action: "withdraw", to: mine.addr, token: mine.token }); }
    visitors = visitors.filter((v) => v.id !== mine.id); mine = null; choices = []; sizes = {}; box.set(null); draw(); think();
    say(gone ? "what's the next one?" : "it's yours again. sorry about that.");
  } catch (x) { say(x.message); }
  $("back").disabled = false;
};
$("anyone").onchange = () => { fussy = $("anyone").checked; changed(); };
$("more").onclick = () => {
  const before = new Set(cells.keys());
  whole = true; draw(); think();
  [...$("shelf").children].find((li) => li.dataset.id && !before.has(li.dataset.id))?.querySelector("button")?.focus();
};
$("every").onclick = () => {
  const before = new Set([...$("days").querySelectorAll("li")].map((li) => li.dataset.key));
  circled = true; soFar();
  [...$("days").querySelectorAll("li")].find((li) => !before.has(li.dataset.key))?.focus();
};
wide.addEventListener("change", () => draw());

async function pull() {
  try {
    if (pretend) { const r = await fetch("pretend.json"); visitors = (await r.json()).map((v) => ({ ...v, at: Date.parse(v.at) })); }
    else { const r = await fetch(`${R.API}?to=${encodeURIComponent(R.ROOM)}&since=0`, { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error("quiet"); visitors = R.merge(kept, await r.json()); }
    quiet = false;
  } catch { quiet = true; if (!visitors.length) visitors = R.merge(kept); }
  settled = true;
  draw(); think();
}
async function history() {
  if (pretend) return;
  try { const r = await fetch("returns.json"); if (r.ok) { const j = await r.json(); days = j.days || []; kept = j.kept || []; draw(); think(); } } catch { /* the circles can wait */ }
}

$("clerk").innerHTML = nounSvg(CLERK);
$("cubbies").innerHTML = ["b1", "b2", "c7", "d3", "e5", "f9"].map((id) => `<span>${parcel(id).svg}</span>`).join("");
$("pretend").hidden = sends;
if (!pretend) $("pretend").textContent = "just looking. nothing you do here is sent anywhere.";
draw();
new ResizeObserver(() => { const w = document.body.clientWidth; if (w !== width) { width = w; ringSig = ""; myCircle(); } fill(); strings(); }).observe($("wall"));
document.fonts.ready.then(() => { ringSig = ""; daysSig = ""; myCircle(); soFar(); strings(); });
await history(); await pull();
if (!pretend) setInterval(() => { if (!document.hidden && !busy) { history(); pull(); } }, 60000);
