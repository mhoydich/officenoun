import { MAX_FROM, MAX_SAY, UNIT_MS, bump, clean, dayOf, dots, due, ics, lampText, line, link, morse, unpack } from "./core.js";
import { frame, paper } from "./draw.js";
import { deskNoun, officeDay } from "./noun.js";
import { sound } from "./sound.js";

const $ = (id) => document.getElementById(id);
const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const KEY = "ping.v1", tone = sound();
const clock = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

/* What this browser remembers: today's count, what's been asked for later, and the name you last used. */
const saved = (() => { try { const v = JSON.parse(window.localStorage.getItem(KEY)); return v && typeof v === "object" ? v : {}; } catch { return {}; } })();
const state = {
  tally: saved.tally && typeof saved.tally === "object" ? saved.tally : null,
  later: Array.isArray(saved.later) ? saved.later.filter((l) => l && Number.isFinite(l.at)).map((l) => ({ at: l.at, say: clean(l.say, MAX_SAY) })).slice(0, 12) : [],
  from: clean(saved.from, MAX_FROM), pulse: -1, ink: 0, lit: false, said: "",
};
const keep = () => { try { window.localStorage.setItem(KEY, JSON.stringify({ tally: state.tally, later: state.later, from: state.from })); } catch { /* a private window. it still works, it just forgets */ } };
const today = () => (state.tally && state.tally.day === dayOf(new Date()) ? state.tally.n : 0);

// --- the poster ---

const view = $("view"), ctx = view.getContext("2d");
const base = paper((w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; });

/* Who's at the desk. It's a different Noun each office day, so it's looked up again when the day has turned. */
const print = view.getAttribute("aria-label");
let sitter = { day: 0, rows: null }, looked = 0;
function who() {
  const now = Date.now();
  if (now - looked < 20000) return sitter.rows;
  looked = now;
  const day = officeDay(new Date(now));
  if (day !== sitter.day) {
    const noun = deskNoun(day);
    sitter = { day, rows: noun ? noun.rows : null };
    view.setAttribute("aria-label", noun ? `${print} At its foot, small, is today's Office Noun: ${noun.says}.` : print);
  }
  return sitter.rows;
}
const draw = () => frame(ctx, base, { pulse: state.pulse, ink: state.ink, lit: state.lit, n: today(), said: state.said, noun: who() });

/* A ring goes out, and the Noun at the desk is inked for as long as it travels. Then it fades back to pale.
   With motion reduced nothing travels: the circle thickens for a moment and the Noun stays inked a little longer. */
let spin = 0, still = [];
function ring(times = 1) {
  window.cancelAnimationFrame(spin); still.forEach((t) => window.clearTimeout(t));
  if (calm.matches) {
    state.pulse = 0.01; state.ink = 1; draw();
    still = [window.setTimeout(() => { state.pulse = -1; draw(); }, 220), window.setTimeout(() => { state.ink = 0; draw(); }, 900)];
    return;
  }
  const each = 720, settle = 480, start = window.performance.now();
  const step = (now) => {
    const t = (now - start) / each;
    if (t < times) { state.pulse = t % 1; state.ink = 1; } else { state.pulse = -1; state.ink = Math.max(0, 1 - (now - start - times * each) / settle); }
    draw(); if (state.ink > 0) spin = window.requestAnimationFrame(step);
  };
  spin = window.requestAnimationFrame(step);
}

function say(words) { state.said = words; $("said").textContent = words; draw(); }

// --- pressing it ---

function ping(long) {
  state.tally = bump(state.tally, new Date()); keep();
  say(long ? `a long one. ${line(state.tally.n)}` : line(state.tally.n));
  ring(long ? 2 : 1);
  if (long) tone.long(); else tone.ping();
  if (navigator.vibrate) navigator.vibrate(long ? [60, 40, 180] : 40);
}

let held = 0, wasLong = false;
$("ping").addEventListener("pointerdown", () => { wasLong = false; window.clearTimeout(held); held = window.setTimeout(() => { wasLong = true; ping(true); }, 520); });
for (const up of ["pointerup", "pointerleave", "pointercancel"]) $("ping").addEventListener(up, () => window.clearTimeout(held));
$("ping").addEventListener("click", () => { if (wasLong) { wasLong = false; return; } ping(false); });
$("ping").addEventListener("contextmenu", (e) => e.preventDefault());

// --- later ---

const timers = new Map();
function when(at) { const d = new Date(at), same = d.toDateString() === new Date().toDateString(); return `${same ? "" : "tomorrow, "}${clock.format(d)}`; }

function file(at, words) {
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([ics(at, words, Date.now())], { type: "text/calendar" }));
  a.href = url; a.download = "ping.ics"; document.body.append(a); a.click(); a.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/* A ping asked for later is a ticket: the time, huge, with a tear line, then the words and what you can do with it. */
function list() {
  const ul = $("list"); ul.replaceChildren();
  const make = (tag, cls, words) => { const el = document.createElement(tag); if (cls) el.className = cls; if (words) el.textContent = words; return el; };
  for (const item of state.later) {
    const d = new Date(item.at), parts = clock.formatToParts(d), small = parts.filter((p) => p.type === "dayPeriod").map((p) => p.value).join("");
    const big = parts.filter((p) => p.type !== "dayPeriod").map((p) => p.value).join("").trim();
    const li = make("li", "ticket"), at = make("b", "at", big), rest = make("div"), cal = make("button", "plain", "Calendar file"), off = make("button", "plain", "Take it off");
    if (small) at.append(" ", make("small", "", small));
    if (d.toDateString() !== new Date().toDateString()) rest.append(make("span", "day", "tomorrow"));
    rest.append(make("span", "what", item.say || "a ping"), cal, off);
    cal.type = off.type = "button";
    cal.addEventListener("click", () => file(item.at, item.say));
    off.addEventListener("click", () => { state.later = state.later.filter((l) => l !== item); keep(); list(); arm(); $("later-said").textContent = "Taken off."; });
    li.append(at, rest); ul.append(li);
  }
}

function rang(item) {
  state.later = state.later.filter((l) => l !== item); keep(); list();
  say(item.say ? `ping: ${item.say}` : "ping. the one you asked for.");
  ring(3); tone.ping(0); tone.ping(0.5); tone.ping(1);
  if (navigator.vibrate) navigator.vibrate([80, 60, 80, 60, 80]);
  if (document.hidden && "Notification" in window && Notification.permission === "granted") { try { new Notification("Ping", { body: item.say || "The one you asked for.", tag: `ping-${item.at}` }); } catch { /* some phones only allow these from an installed app */ } }
  if (document.hidden) document.title = "(ping) Ping · Office Noun";
}

function arm() {
  for (const t of timers.values()) window.clearTimeout(t);
  timers.clear();
  for (const item of state.later) timers.set(item, window.setTimeout(() => rang(item), Math.max(0, Math.min(item.at - Date.now(), 2e9))));
}

function catchUp(first) {
  const now = Date.now(), late = state.later.filter((l) => l.at <= now - (first ? 0 : 1500));
  if (!late.length) return;
  if (first) {
    state.later = state.later.filter((l) => l.at > now); keep(); list(); arm();
    const last = late[late.length - 1];
    $("later-said").textContent = `One was due at ${clock.format(new Date(last.at))}, while this page was shut${last.say ? `: ${last.say}` : ""}.`;
  } else for (const item of late) { window.clearTimeout(timers.get(item)); timers.delete(item); rang(item); }
}

for (const b of document.querySelectorAll("[data-in]")) b.addEventListener("click", () => {
  const at = due(b.dataset.in, new Date()); if (!at) return;
  if (state.later.length >= 12) { $("later-said").textContent = "That's twelve. Take one off first."; return; }
  state.later = [...state.later, { at: at.getTime(), say: clean($("say").value, MAX_SAY) }].sort((x, y) => x.at - y.at);
  keep(); list(); arm(); $("say").value = "";
  $("later-said").textContent = `It's set for ${when(at.getTime())}. It rings if this page is open, and the calendar file works with it shut.`;
  if ("Notification" in window && Notification.permission === "default") { try { Notification.requestPermission(); } catch { /* older browsers */ } }
});
document.addEventListener("visibilitychange", () => { if (!document.hidden) { document.title = "Ping · Office Noun"; catchUp(false); draw(); } });

// --- the lamp ---

let lamp = 0, running = false;
function light(on) { state.lit = on; document.body.classList.toggle("lit", on && $("whole").checked && !calm.matches); draw(); }
function dark() { running = false; window.clearTimeout(lamp); light(false); $("stop").hidden = true; for (const el of $("tape").querySelectorAll(".now")) el.classList.replace("now", "sent"); }
$("stop").addEventListener("click", dark);
$("flash").addEventListener("click", () => {
  const text = lampText($("word").value);
  if (!text) { $("tape").replaceChildren(); $("code").textContent = "Letters and numbers only. Try SOS."; return; }
  const run = morse(text); let i = 0, now = null;
  dark(); running = true; $("stop").hidden = false; $("code").textContent = `${text}   ${dots(text)}`;
  /* The tape: every mark the lamp is about to send. What's gone is black, the one sounding is pink, the rest wait. */
  const letters = [document.createElement("span")];
  const marks = run.map(([on, n]) => {
    if (!on) { if (n >= 3) { const gap = document.createElement("i"); gap.className = n > 3 ? "gap wide" : "gap"; letters.push(gap, document.createElement("span")); } return null; }
    const el = document.createElement("i"); el.className = n > 1 ? "dash" : "dot"; letters[letters.length - 1].append(el); return el;
  });
  $("tape").replaceChildren(...letters);
  if (!$("whole").checked) view.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" });
  const step = () => {
    if (!running) return;
    if (now) { now.classList.replace("now", "sent"); now = null; }
    if (i >= run.length) { dark(); return; }
    const [on, n] = run[i];
    if (on && marks[i]) { now = marks[i]; now.classList.add("now"); }
    i++;
    light(on === 1); if (on) tone.beep((n * UNIT_MS) / 1000);
    lamp = window.setTimeout(step, n * UNIT_MS);
  };
  step();
});

// --- somebody else ---

$("from").value = state.from;
$("send").addEventListener("submit", async (e) => {
  e.preventDefault();
  const from = clean($("from").value, MAX_FROM), words = clean($("note").value, MAX_SAY), url = link(from, words);
  state.from = from; keep();
  $("url").value = url; $("url").hidden = false;
  if (navigator.share) { try { await navigator.share({ title: "Ping", text: from ? `${from} pinged you` : "ping", url }); $("sent").textContent = "Sent on its way."; return; } catch { /* they closed the sheet. the link's still there */ } }
  try { await navigator.clipboard.writeText(url); $("sent").textContent = "Copied. Send it to them however you like."; } catch { $("sent").textContent = "Here's the link. Copy it and send it to them."; $("url").select(); }
});

function arrived() {
  const got = unpack(window.location.hash);
  $("got").hidden = !got; if (!got) return;
  $("who").textContent = got.from ? `A ping from ${got.from}` : "Somebody pinged you";
  $("what").textContent = got.say ? `They say: ${got.say}` : "No words. Only the ping.";
  $("who").focus({ preventScroll: true });
}
$("hear").addEventListener("click", () => { ring(2); tone.ping(0); tone.ping(0.45); if (navigator.vibrate) navigator.vibrate([60, 50, 60]); say("it's for you."); });
window.addEventListener("hashchange", arrived);

// --- opening the page ---

list(); arm(); catchUp(true); arrived(); draw();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
calm.addEventListener("change", () => { if (calm.matches) document.body.classList.remove("lit"); });
