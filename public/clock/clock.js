import * as R from "./rules.js";
import { nounFor } from "../printer/cards.js";

const $ = (i) => document.getElementById(i), still = matchMedia("(prefers-reduced-motion:reduce)"), D = window.OfficeStaffData;
const KINDS = D && [D.images.bodies, D.images.accessories, D.images.heads, D.images.glasses], SVG = "http://www.w3.org/2000/svg";
const store = (() => { try { return window.localStorage; } catch { return null; } })();
let book = R.load(store), today = R.dayOf(Date.now()), mine = null, posted = null, desks = [], heard = new Map(), list = null, dropped = 0, down = false, busy = false, tried = "", sound = false, ac = null, art = "";
try { sound = store.getItem("officenoun.clock.sound") === "on"; } catch { /* off */ }

/* ---- nouns: drawn from our own art and our own sums, never from what anybody typed ---- */
const drawn = new Map();
const noun = (name) => { if (!drawn.has(name)) drawn.set(name, nounFor(KINDS, D.palette, name)); return drawn.get(name); };
function picture(name) {
  const s = document.createElementNS(SVG, "svg");
  s.setAttribute("viewBox", "0 0 32 32"); s.setAttribute("shape-rendering", "crispEdges"); s.setAttribute("aria-hidden", "true");
  if (name) noun(name).then((paths) => { s.innerHTML = paths; });
  return s;
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* ---- the clock ---- */
for (let i = 0; i < 60; i++) { const l = document.createElementNS(SVG, "line"), big = i % 5 === 0; l.setAttribute("x1", 200); l.setAttribute("x2", 200); l.setAttribute("y1", 32); l.setAttribute("y2", big ? 56 : 42); l.setAttribute("stroke-width", big ? 8 : 3); l.setAttribute("transform", `rotate(${i * 6} 200 200)`); $("ticks").append(l); }
let shown = "";
function tick() {
  const t = R.now(), turn = (id, deg) => $(id).setAttribute("transform", `rotate(${deg} 200 200)`);
  turn("hh", (t.h % 12) * 30 + t.m / 2); turn("mh", t.m * 6 + t.s / 10); turn("sh", t.s * 6);
  const s = R.stamp(Date.now());
  if (s !== shown) { shown = s; $("now").textContent = `${s}, pacific time`; $("face").setAttribute("aria-label", `a wall clock showing ${s} pacific time`); }
  if (t.day !== today) { today = t.day; mine = null; posted = null; list = null; card(); rack(); refresh(); }
}

/* ---- your card ---- */
const typed = () => $("name").value.replace(/\s+/g, " ").trim();
function card() {
  const name = mine ? mine.name : typed(), ok = name && !R.checkName(name).why, days = ok ? R.daysFor(book, name) : {};
  $("tname").textContent = name || "your name";
  if (art !== (ok ? name : "")) { art = ok ? name : ""; $("tnoun").replaceChildren(picture(art)); }
  $("tweek").replaceChildren(...R.week(today).map(({ label, day }) => {
    const li = el("li", day === today ? "today" : ""), at = days[day];
    li.append(el("span", "d", label), el("span", at ? "in" : "none", at ? `IN ${R.stamp(at)}` : ""));
    if (!at) li.lastChild.append(el("span", "sr", "not punched"));
    return li;
  }));
  $("after").hidden = !mine;
  $("go").textContent = busy ? "punching" : mine ? "you're in" : "punch in";
  $("go").disabled = busy || !!mine;
}
function punched(name, at, visit) {
  mine = { name, at, visit }; posted = visit || posted; book = R.punch(book, name, at); R.save(store, book);
  card(); rack();
}

/* ---- the machine's noise ---- */
function kachunk() {
  if (!sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume();
    const t0 = ac.currentTime + .02;
    for (const [dt, freq, len, loud] of [[0, 1800, .05, .5], [.13, 420, .11, .9]]) {
      const n = (ac.sampleRate * len) | 0, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = buf; f.type = "bandpass"; f.frequency.value = freq; f.Q.value = .9; g.gain.value = loud; s.connect(f).connect(g).connect(ac.destination); s.start(t0 + dt);
    }
    const o = ac.createOscillator(), g = ac.createGain(), t = t0 + .13;
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(55, t + .12); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.001, t + .16); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .18);
  } catch { /* no sound is fine */ }
}
function toggle() { $("sound").setAttribute("aria-pressed", String(sound)); $("sound").textContent = sound ? "sound: on" : "sound: off"; }
$("sound").onclick = () => { sound = !sound; try { store.setItem("officenoun.clock.sound", sound ? "on" : "off"); } catch { /* fine */ } toggle(); kachunk(); };

/* the card goes up into the slot, the machine thumps, it comes back stamped */
async function feed(stampIt) {
  const t = $("ticket"), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  $("machine").scrollIntoView({ block: "nearest", behavior: still.matches ? "auto" : "smooth" });
  if (still.matches) { kachunk(); stampIt(); return; }
  t.classList.add("in"); await wait(520); kachunk(); $("machine").classList.add("thump"); stampIt(); await wait(380); $("machine").classList.remove("thump"); t.classList.remove("in"); await wait(520);
}

/* ---- punching in ---- */
const say = (text) => { $("msg").textContent = text; };
const ask = (url, opts = {}) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 9000); return fetch(url, { ...opts, signal: c.signal }).then(async (r) => ({ status: r.status, ok: r.ok, body: await r.json() })).finally(() => clearTimeout(t)); };
async function sendIn(e) {
  e.preventDefault();
  if (busy || mine) return;
  const { name, why } = R.checkName($("name").value); $("thatsme").hidden = true;
  if (why) { say(why); $("name").setAttribute("aria-invalid", "true"); $("name").focus(); return; }
  $("name").removeAttribute("aria-invalid"); busy = true; say(""); card();
  let r;
  try { r = await ask(R.DESK, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ handle: name, kind: "human", company: $("trap").value }) }); }
  catch { r = { status: 0 }; }
  const v = r.ok && r.body?.ok ? r.body.visit : null, at = v ? Date.parse(v.created_at) : NaN;
  if (!Number.isFinite(at)) { tried = R.key(name); busy = false; card(); say(R.refusal(r.status, r.body)); return; }
  /* one punch per name per day. if the name's taken and this browser didn't take it, ask */
  if (r.body.repeat && tried !== R.key(name) && !R.daysFor(book, name)[today]) {
    busy = false; card(); say(`somebody called ${name} already punched in today, at ${R.stamp(at)}. add a letter, or say it was you.`);
    $("thatsme").hidden = false; $("thatsme").onclick = () => { $("thatsme").hidden = true; say("there's your card."); punched(name, at, v); }; return;
  }
  await feed(() => { busy = false; punched(name, at, v); });
  say(r.body.repeat ? `you were already in, since ${R.stamp(at)}.` : `you're in. ${R.stamp(at)}.`);
  refresh();
}
$("f").addEventListener("submit", sendIn);
$("name").addEventListener("input", () => {
  $("thatsme").hidden = true; say("");
  if (mine && R.key(typed()) !== R.key(mine.name)) mine = null;
  const t = typed(); if (!mine && t && R.daysFor(book, t)[today]) mine = { name: t, at: R.daysFor(book, t)[today] };
  card();
});
$("tell").onclick = () => { if (mine) open("https://x.com/intent/post?text=" + encodeURIComponent(R.tweet(mine.at)), "_blank", "noopener"); };

/* ---- the picture to keep, 1600 x 2000 ---- */
export async function draw(name, at, days, day) {
  const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = 1600; c.height = 2000;
  await Promise.all(["700 90px Jost", "500 60px Jost"].map((f) => document.fonts.load(f).catch(() => 0)));
  const box = (a, b, w, h, fill) => { x.fillStyle = fill; x.fillRect(a, b, w, h); };
  const text = (s, a, b, size, fill = "#13204d", align = "center", weight = 700) => { x.fillStyle = fill; x.textAlign = align; x.font = `${weight} ${size}px Jost, Futura, sans-serif`; x.fillText(s, a, b, 1240); };
  box(0, 0, 1600, 2000, "#79d3bd"); box(170, 110, 1300, 1640, "rgba(19,32,77,.22)"); box(150, 90, 1300, 1640, "#fbf8f0"); box(150, 90, 1300, 150, "#ffb81f");
  text("time card", 800, 195, 90);
  x.save(); x.translate(480, 260); x.scale(20, 20); const paths = new DOMParser().parseFromString(`<svg xmlns="${SVG}">${await noun(name)}</svg>`, "image/svg+xml").querySelectorAll("path");
  for (const p of paths) { x.fillStyle = p.getAttribute("fill"); x.fill(new Path2D(p.getAttribute("d"))); } x.restore();
  box(230, 900, 1140, 8, "#13204d"); text(name, 800, 1020, 110);
  R.week(day).forEach(({ label, day: d }, i, all) => {
    const h = 540 / all.length, y = 1070 + i * h; box(230, y, 1140, 4, "#8fb4ff"); text(label, 250, y + h * .7, 54, "#13204d", "left", 500);
    if (days[d] && d !== day) text(`IN ${R.stamp(days[d])}`, 1350, y + h * .7, 54, "#c92c12", "right");
  });
  x.save(); const rows = R.week(day), i = Math.max(0, rows.findIndex((r) => r.day === day)); x.translate(1090, 1070 + (i + .5) * (540 / rows.length)); x.rotate(-.07);
  x.strokeStyle = "#c92c12"; x.lineWidth = 9; x.fillStyle = "#fbf8f0"; x.fillRect(-270, -70, 540, 140); x.strokeRect(-270, -70, 540, 140); text(`IN ${R.stamp(at)}`, 0, 30, 88, "#c92c12"); x.restore();
  text("another day at the office", 800, 1690, 64);
  text("@officenoun", 150, 1880, 62, "#13204d", "left"); text("officenoun.xyz/clock", 1450, 1880, 62, "#13204d", "right", 500);
  return c;
}
$("keep").onclick = async () => {
  if (!mine) return; say("one second.");
  try {
    const c = await draw(mine.name, mine.at, R.daysFor(book, mine.name), today), blob = await new Promise((r) => c.toBlob(r, "image/png")), a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = `time card ${mine.name}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); say("saved.");
  } catch { say("that didn't work. a screenshot will do."); }
};

/* ---- the rack ---- */
function slot(c, isOut) {
  const li = el("li", "slot" + (isOut ? " out" : c.bot ? " bot" : " person")), t = el("div", "tc"), last = c.bot && heard.get(R.key(c.full));
  const top = el("div", "top"); top.append(el("span", "kind", c.bot ? "bot" : "person"), el("span", "at", isOut ? "out" : `in ${R.stamp(c.at)}`));
  t.append(top, picture(c.full), el("h3", "", c.name));
  if (c.purpose) t.append(el("p", "why", c.purpose));
  if (c.size) t.append(el("p", "why", `one card for ${c.size}, it says.`));
  if (last) t.append(el("p", "heard", `last heard ${R.when(last)}`));
  li.append(t); return li;
}
function rack() {
  const known = list !== null, all = known ? [...list] : [];
  /* the book can take a minute to show a new line, so ours goes up straight away */
  if (posted && !all.some((c) => c.id === posted.id)) all.unshift(...R.cards([posted]).list);
  all.sort((a, b) => b.at - a.at);
  $("count").textContent = all.length || (known && !down) ? R.heading(all) : down ? "can't reach the front desk." : "looking at the rack.";
  $("note").textContent = [down ? "the front desk isn't answering, so this may be behind. the clock still runs." : "", dropped ? `${dropped} not put up.` : ""].join(" ").trim();
  $("in").replaceChildren(...all.map((c) => slot(c)));
  const gone = known ? R.out(desks, all) : desks;
  $("outwrap").hidden = !gone.length || !known;
  $("out").replaceChildren(...gone.map((d) => slot({ bot: true, name: d.name, full: d.name, purpose: d.does }, true)));
}
async function refresh() {
  try {
    const r = await ask(R.DESK); if (!r.ok || !Array.isArray(r.body?.visitors)) throw 0;
    ({ list, dropped } = R.cards(r.body.visitors)); down = false;
  } catch { down = true; }
  rack();
}
let heardAt = 0;
async function listen() {
  if (Date.now() - heardAt < 3e5) return; heardAt = Date.now();
  try {
    /* the room is long. asking for nothing new still says who was last heard, and when */
    const r = await ask(R.ROOM + "&since=999999999&only=new");
    heard = R.heard(r.body); rack();
  } catch { /* nobody's said anything we can hear */ }
}

/* ---- send your bot ---- */
for (const b of document.querySelectorAll("[data-copy]")) b.onclick = async () => {
  const f = $(b.dataset.copy); try { await navigator.clipboard.writeText(f.value); b.textContent = "copied"; } catch { f.focus(); f.select(); b.textContent = "press copy"; }
  setTimeout(() => { b.textContent = "copy"; }, 2500);
};

if (book.last && !R.checkName(book.last).why) { $("name").value = book.last; const at = R.daysFor(book, book.last)[today]; if (at) mine = { name: book.last, at }; }
$("go").disabled = false; toggle(); tick(); setInterval(tick, 1000); card(); rack();
ask("desks.json").then((r) => { desks = r.body.desks || []; rack(); }).catch(() => {});
refresh(); listen();
setInterval(() => { if (!document.hidden) { refresh(); listen(); } }, 60000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { tick(); refresh(); listen(); } });
