/* the open office: two taps and you're at a desk. */
import { JOBS, FALLBACK } from "./copied/jobs.js";
import { seats, who } from "./copied/seats.js";
import * as Q from "./rules.js";
import * as Scene from "./scene.js";
import { address } from "./show.js";

const $ = (id) => document.getElementById(id);
const KEEP = "officenoun.open"; /* this tab only, so a reload doesn't lose your desk */

/* me: { name, job, done, finished: [jobs], moved } or null. at: ask, name, in, finished, careful, left */
let at = "ask", me = null, job = "", lastName = "", warned = "";
let room = { messages: [], ops: [] }, mine = [], owed = null, sending = Promise.resolve();
let working = null, playing = null, drawn = "", picture = "", owedShown = false;

const put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
const say = (s) => { $("say").textContent = ""; setTimeout(() => { $("say").textContent = s; }, 60); };
const key = () => (me ? who(me.name) : "");
const here = () => seats({ messages: [...room.messages, ...mine], ops: room.ops }, Date.now() / 1000);

/* ---- a private window may not let us keep anything. that's fine, it only means a reload starts again ---- */
function keep() {
  try { if (me) sessionStorage.setItem(KEEP, JSON.stringify(me)); else sessionStorage.removeItem(KEEP); } catch { /* fine */ }
}
function kept() {
  try {
    const m = JSON.parse(sessionStorage.getItem(KEEP)), jobs = [...JOBS, FALLBACK];
    if (!m || !m.name || Q.checkIn(m.name).name !== m.name || !jobs.includes(m.job) || !(Date.now() - m.moved < Q.GONE)) return null;
    return { name: m.name, job: m.job, done: !!m.done, moved: m.moved, finished: (m.finished || []).filter((j) => jobs.includes(j)) };
  } catch { return null; }
}

/* ---- which part of the page is showing ---- */
function go(next, focus) {
  at = document.body.dataset.at = next;
  const seated = next === "in" || next === "finished";
  $("ask").hidden = next !== "ask" && next !== "finished";
  $("name-form").hidden = next !== "name";
  $("careful").hidden = next !== "careful";
  $("left").hidden = next !== "left";
  $("mine").hidden = $("moves").hidden = !seated;
  $("done").hidden = next !== "in";
  $("notice").hidden = next === "careful" || next === "left";
  $("ask-q").textContent = next === "finished" ? "what's next?" : "what are you working on?";
  if (seated) desk();
  nudge(); look();
  if (focus) $(focus).focus({ preventScroll: true });
  if (next === "in") scrollTo(0, 0);
  else if (focus) $({ finished: "mine", name: "name-form" }[next] ?? next).scrollIntoView({ block: next === "name" ? "nearest" : "start" });
}

function desk() {
  Scene.desk($("noun").getContext("2d"), 0, 0, 4, me.name);
  $("noun").setAttribute("aria-label", `${me.name}'s Noun at a desk with the lamp on`);
  $("my-name").textContent = me.name;
  $("my-job").textContent = me.job;
  $("plate").classList.toggle("gold", me.done);
  $("finished").hidden = !me.finished.length;
  $("finished").textContent = `finished: ${Q.listOf(me.finished)}.`;
  $("letters").hidden = Q.showsOnVideo(me.name);
  $("letters").textContent = "the letters on the video only go from a to z, so you're a desk number there.";
}

/* ---- the room ---- */
async function ask(url, options) {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 9000);
  try {
    const r = await fetch(url, { ...options, signal: stop.signal, credentials: "omit" }), j = await r.json();
    if (!r.ok || j.ok === false) throw new Error("no");
    return j;
  } finally { clearTimeout(timer); }
}
async function read() {
  try {
    const j = await ask(`${Q.API}?to=${encodeURIComponent(Q.ROOM)}`);
    if (!Array.isArray(j.messages)) return;
    room = { messages: j.messages, ops: j.ops };
    const ids = new Set(j.messages.map((m) => m.id));
    mine = mine.filter((m) => !ids.has(m.id) && Date.now() - Date.parse(m.at) < Q.GONE);
    look();
  } catch { /* the board keeps the last thing it knew */ }
}
/* one move, one note, in the order they happened. our own copy counts until the room has it */
function tell(act, name, what) {
  const note = Q.note(act, name, what), copy = { ...note, id: `mine-${Date.now()}-${mine.length}`, at: new Date().toISOString() };
  mine.push(copy);
  owed = copy;
  sending = sending.then(() => send(copy));
  look();
}
async function send(copy) {
  const { to, from, kind, body } = copy;
  try {
    const j = await ask(Q.API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to, from, kind, body }), keepalive: true });
    if (j.message?.id) { copy.id = j.message.id; if (Number.isFinite(Date.parse(j.message.at))) copy.at = j.message.at; }
    if (owed === copy) { owed = null; owedShown = false; }
  } catch { if (owed === copy) owedShown = true; }
  nudge(); look();
}

/* one small box for the two times the page needs something from you */
function nudge() {
  const box = $("room"), seated = at === "in" || at === "finished", quiet = me ? Date.now() - me.moved : 0;
  const why = !seated ? "" : owed && owedShown ? "owed" : quiet >= Q.GONE ? "gone" : quiet >= Q.GONE - 10 * Q.MIN ? "still" : "";
  box.hidden = !why;
  if (box.dataset.why === why) return;
  box.dataset.why = why;
  if (!why) return;
  const off = Q.timeOf(me.moved + Q.GONE);
  $("room-says").textContent = why === "owed" ? "the board didn't answer, so nobody else can see you yet. your desk here still works."
    : why === "gone" ? "it's been forty minutes, so your lamp's off on the board."
    : `still here? your lamp on the board goes off at ${off}.`;
  $("again").textContent = why === "owed" ? "try the board again" : "i'm still here";
  say($("room-says").textContent);
}
$("again").addEventListener("click", () => {
  if (owed && owedShown) { owedShown = false; const copy = owed; sending = sending.then(() => send(copy)); }
  else { me.moved = Date.now(); keep(); tell(me.done ? "done" : "in", me.name, me.job); }
  nudge();
  $(at === "in" ? "done" : "ask-q").focus({ preventScroll: true });
});

/* ---- the show, with the sound off until you want it. if it can't play, the board's there instead and we try again in a minute ---- */
let hls = null, rest = 0;
function script(src) {
  return new Promise((yes, no) => document.head.append(Object.assign(document.createElement("script"), { src, onload: yes, onerror: no })));
}
async function watch(src) {
  hls?.destroy(); hls = null;
  $("tv").replaceChildren(); $("tv").hidden = !src; $("board").hidden = !!src;
  if (!src) return;
  const v = Object.assign(document.createElement("video"), { muted: true, autoplay: true, playsInline: true, controls: true });
  v.setAttribute("aria-label", "the live show, with the sound off");
  const no = () => { if (playing !== src) return; rest = Date.now() + Q.MIN; look(); }, go = () => v.play()?.catch(() => { /* there's a play button on it */ });
  $("tv").append(v);
  try {
    if (!window.Hls) await script("/live/hls.js");
    if (playing !== src) return;
    if (window.Hls.isSupported()) {
      hls = new window.Hls({ liveSyncDurationCount: 4, maxBufferLength: 40 });
      hls.on(window.Hls.Events.MANIFEST_PARSED, go);
      hls.on(window.Hls.Events.ERROR, (_, d) => { if (d.fatal) d.type === "mediaError" ? hls.recoverMediaError() : no(); });
      hls.loadSource(src); hls.attachMedia(v);
      return;
    }
  } catch { /* maybe the browser can play it by itself */ }
  if (!v.canPlayType("application/vnd.apple.mpegurl")) return no();
  v.addEventListener("loadedmetadata", go); v.addEventListener("error", no); v.src = src;
}

/* ---- the top of the page ---- */
function look() {
  const t = Date.now(), s = Q.show(t), src = s.on && t >= rest ? address() : "";
  if (src !== playing) { playing = src; watch(src); }
  put("open", s.on ? "the office is open" : "the office is closed");
  put("hours", s.on ? `until ${Q.timeOf(s.closes)}, your time.` : `${Q.dayOff(t)} it opens ${Q.whenOf(s.opens, t)}, your time. the desks are here anyway.`.trim());

  const list = here(), my = me && list.find((p) => !p.staff && who(p.name) === key());
  /* the page with your desk on it, or the first one */
  const page = Math.floor(((my?.seat ?? 1) - 1) / 8), line = Q.boardLine(list), now = JSON.stringify([page, list]);
  if (now === drawn) return;
  drawn = now;
  Scene.board($("board"), list, page);
  $("board").setAttribute("aria-label", "the board, eight desks in the evening");
  $("who").textContent = line;
  /* what the ais in the room made this morning. people's links stay in the room */
  const made = list.filter((p) => p.link);
  $("made").hidden = !made.length;
  $("made").replaceChildren(...made.map((p) => {
    const li = document.createElement("li"), a = Object.assign(document.createElement("a"), { href: p.link, textContent: p.link.replace(/^https:\/\/|\/$/g, ""), rel: "nofollow" });
    li.append(`${p.name}, an ai, finished ${p.job}: `, a);
    return li;
  }));
}

/* ---- the clock ---- */
function tick() {
  const t = Date.now(), c = Q.clock(t), on = Q.show(t).on;
  put("phase", c.work ? on ? "everybody's working" : "work time" : on ? "it's the race" : "it's the break");
  put("count", Q.count(c.left));
  put("turns", c.work ? `${on ? "race" : "break"} at ${Q.timeOf(c.turns)}` : `back to work at ${Q.timeOf(c.turns)}`);
  if (working !== null && working !== c.work) {
    look();
    if (at === "in" || at === "finished") say(c.work ? "back to work." : on ? "pens down. it's the race." : "pens down. five minutes off.");
  }
  working = c.work;
  nudge();
}

/* ---- the taps ---- */
for (const j of [...JOBS, FALLBACK]) {
  const b = Object.assign(document.createElement("button"), { type: "button", textContent: j });
  b.addEventListener("click", () => {
    job = j;
    if (at === "finished") return sit(me.name);
    $("told").textContent = ""; warned = "";
    $("name").value = lastName;
    go("name", "name-q");
  });
  $("jobs").append(b);
}

function sit(name) {
  me = { name, job, done: false, finished: me?.finished ?? [], moved: Date.now() };
  keep();
  tell("in", name, job);
  go("in", "done");
  say(`you're in, ${name}. ${job}.`);
}

$("name-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const typed = $("name").value, c = Q.checkIn(typed), no = (text) => { $("told").textContent = text; $("name").setAttribute("aria-invalid", "true"); $("name").focus(); };
  if (c.why === "heavy" || c.why === "unsafe") { $("unsafe").hidden = c.why !== "unsafe"; return go("careful", "careful"); }
  if (c.why) return no(Q.SAY[c.why] || Q.SAY.other);
  const list = here();
  if (c.name && warned !== who(c.name) && list.some((p) => !p.staff && who(p.name) === who(c.name))) { warned = who(c.name); return no(Q.SAY.taken(c.name)); }
  lastName = c.name;
  sit(c.name || Q.deskName(Q.freeDesk(list)));
});
$("name").addEventListener("input", () => { $("told").textContent = ""; $("name").removeAttribute("aria-invalid"); });
$("back").addEventListener("click", () => go("ask", "ask-q"));
$("careful-back").addEventListener("click", () => { $("name").value = lastName = ""; go("name", "name-q"); });

$("done").addEventListener("click", () => {
  me = { ...me, done: true, finished: [...me.finished, me.job], moved: Date.now() };
  keep();
  tell("done", me.name, me.job);
  go("finished", "ask-q");
  say(`${me.job}, finished. what's next?`);
});

$("leave").addEventListener("click", async () => {
  const was = me;
  me = null; keep();
  tell("out", was.name);
  const words = `${was.name}. ${was.finished.length ? "finished" : "worked on"} ${Q.listOf(was.finished.length ? was.finished : [was.job])}. ${Q.dateOf(Date.now())}.`;
  const cv = Scene.keepsake({ name: was.name, job: was.job, finished: was.finished, date: Q.dateOf(Date.now()) });
  const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
  if (picture) URL.revokeObjectURL(picture);
  picture = blob ? URL.createObjectURL(blob) : "";
  $("picture").src = $("save").href = picture || cv.toDataURL("image/png");
  $("picture").alt = `${was.name}'s Noun at a desk. ${words}`;
  go("left", "left-q");
  say("you've left. there's a picture to keep.");
});
$("return").addEventListener("click", () => go("ask", "ask-q"));

/* ---- start ---- */
me = kept();
go(me ? (me.done ? "finished" : "in") : "ask");
if (me) lastName = /^desk \d+$/.test(me.name) ? "" : me.name;
tick();
read();
/* the letters on the board are drawn, so they wait for the font */
document.fonts?.load("700 40px Jost").then(() => document.fonts.load("500 40px Jost")).then(() => { drawn = ""; look(); }).catch(() => {});
setInterval(tick, 250);
setInterval(() => { if (!document.hidden) { read(); look(); } }, 20_000);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { tick(); read(); } });
