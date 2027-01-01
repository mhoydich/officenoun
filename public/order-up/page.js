import { draw, portrait } from "./scene.js";
import { MAX, MIN, SPARE, THINGS, clock, fit, gap, list, next, plan, state } from "./plan.js";
import { go, tap, up, wake } from "./sound.js";
const $ = (id) => document.getElementById(id), c = $("kitchen").getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)"), things = THINGS.map((t) => ({ ...t }));
const say = (s) => { if ($("said").textContent !== s) $("said").textContent = s; }, put = (n, s) => { if (n.textContent !== s) n.textContent = s; };
/* on: they've asked for the bell. ready: when it's all for. sim: a practice, made of steps */
let on = false, ready = next(new Date(), $("ready").value), rang = new Set(), sim = null, lock = null, last = "", finished = null;
const stay = async () => { try { if (on && !lock && navigator.wakeLock && document.visibilityState === "visible") { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => { lock = null; }); } } catch { /* some phones say no. the note already says to leave it open */ } };
/* one line for everything we know how to make, and it stays put when the time changes */
const rows = new Map();
function row(t) {
  const li = document.createElement("li"), pic = document.createElement("canvas"), label = document.createElement("label"), box = document.createElement("input"), name = document.createElement("span"), at = document.createElement("time"), foot = document.createElement("div"), took = document.createElement("div"), less = document.createElement("button"), n = document.createElement("b"), more = document.createElement("button"), soon = document.createElement("span");
  pic.width = pic.height = 128; pic.setAttribute("aria-hidden", "true"); portrait(pic.getContext("2d"), t); box.type = "checkbox"; box.checked = t.on; name.textContent = t.name; label.append(box, name); foot.className = "foot"; took.className = "took"; soon.className = "soon"; less.type = more.type = "button"; less.textContent = "\u2212"; more.textContent = "+"; less.setAttribute("aria-label", `one minute less for ${t.name}`); more.setAttribute("aria-label", `one minute more for ${t.name}`);
  const nudge = (b, d) => { let hold = null, k = 0; const step = () => { t.minutes = fit(t.minutes + d * (k > 12 ? 5 : 1)); k++; fresh(); }, off = () => { clearTimeout(hold); hold = null; k = 0; }; b.addEventListener("click", (e) => { if (e.detail === 0 || !k) step(); off(); }); b.addEventListener("pointerdown", () => { k = 0; const again = () => { step(); hold = setTimeout(again, 110); }; hold = setTimeout(again, 420); }); for (const w of ["pointerup", "pointerleave", "pointercancel"]) b.addEventListener(w, () => { clearTimeout(hold); hold = null; if (w !== "pointerup") k = 0; }); };
  nudge(less, -1); nudge(more, 1); took.append(less, n, more); foot.append(took, soon); li.append(pic, label, at, foot); box.addEventListener("change", () => { t.on = box.checked; fresh(); tap(); });
  rows.set(t.id, { li, at, n, soon, less, more }); return li;
}
/* something changed: the minutes, the time, or who's in */
function fresh() { const now = new Date(), due = plan(things, ready); for (const t of due) if (t.start > now) rang.delete(t.id); order(); last = ""; tick(); }
const order = () => { const want = [...plan(things, ready).map((t) => t.id), ...things.filter((t) => !t.on).map((t) => t.id)], have = [...$("list").children]; if (want.some((id, i) => have[i] !== rows.get(id).li)) { const f = document.activeElement; $("list").append(...want.map((id) => rows.get(id).li)); if (f && f !== document.body) f.focus({ preventScroll: true }); } };
const aim = (hm) => { if (!/^\d\d:\d\d$/.test(hm)) return; $("ready").value = hm; ready = next(new Date(), hm); rang = new Set(); finished = null; for (const b of [$("mid"), $("din")]) b.setAttribute("aria-pressed", String(b.dataset.at === hm)); fresh(); };
const hours = (d) => d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600, word = () => (ready.getHours() === 0 && ready.getMinutes() === 0 ? "midnight" : clock(ready));
/* a practice. one of them goes in every second and a half, and then everybody waits */
const rehearse = (ms) => { const due = plan(things, ready), t = ms / 1000, each = 1.5, k = Math.min(due.length - 1, Math.floor(t / each)), end = due.length * each + 2.4, now = t >= end ? ready : new Date(t >= due.length * each ? Math.max(+due.at(-1).start, ready - 30000) : +due[k].start); return { due, now, k, done: t >= end ? t - end : null, over: t > end + 5, waits: t >= due.length * each }; };
function tick() {
  const real = new Date(); let now = real, due = plan(things, ready), done = null, a, b;
  if (sim !== null && !due.length) stop("Tick something first.");
  if (sim !== null) {
    const r = rehearse(real - sim.from); ({ now, done } = r); due = r.due; if (r.over) { stop(on ? "That was practice. The real one’s still set." : "That’s how it goes."); return tick(); }
    if (sim.k !== r.k) { sim.k = r.k; go(); } if (done !== null && !sim.up) { sim.up = true; up(); }
    a = done !== null ? "order up" : r.waits ? "and now" : `at ${clock(now)}, ${due[r.k].verb}`; b = done !== null ? "it’s all ready" : r.waits ? "everybody waits" : due[r.k].name; say(done !== null ? "And that’s everything." : "This is practice.");
  } else {
    if (real - ready >= 60000) { ready = next(real, $("ready").value); rang = new Set(); finished = null; due = plan(things, ready); order(); }
    if (on) for (const t of due) if (real >= t.start && real < ready && !rang.has(t.id)) { rang.add(t.id); if (real - t.start < 90000) go(); }
    if (real >= ready) { if (finished === null) { finished = real; if (on && real - ready < 30000) up(); } done = (real - finished) / 1000; }
    const soon = due.find((t) => t.start > real), fresh1 = due.filter((t) => real >= t.start && real - t.start < 60000 && real < ready).at(-1);
    a = done !== null ? "order up" : fresh1 ? `now, ${fresh1.verb}` : soon ? `at ${clock(soon.start)}, ${soon.verb}` : due.length ? "everybody’s in" : `for ${word()}`; b = done !== null ? "it’s all ready" : fresh1 ? fresh1.name : soon ? soon.name : due.length ? `ready at ${word()}` : "tick something";
    if (on) say(done !== null ? "That’s all of it. Careful, it’s hot." : fresh1 ? `Now: ${fresh1.name}.` : soon ? `It’s set. First up is ${soon.name}, in ${gap(soon.start - real)}. Leave this open.`.replace("First up is", due.some((t) => t.start <= real) ? "Next up is" : "First up is") : due.length ? `Everything’s in. It’s ready in ${gap(ready - real)}.` : "It’s set, but there’s nothing going in.");
  }
  for (const t of things) { const r = rows.get(t.id), d = due.find((q) => q.id === t.id), s = d ? state(d, now, ready) : "off", start = new Date(ready - t.minutes * 60000), late = d && sim === null && !on && real > d.start && real < ready; r.li.className = s === "wait" ? "" : s; put(r.at, clock(start)); put(r.n, `${t.minutes} min`); r.less.disabled = t.minutes <= MIN; r.more.disabled = t.minutes >= MAX; put(r.soon, s === "off" ? "" : s === "ready" ? "ready" : s === "in" ? (late ? `${gap(real - d.start)} ago` : d.verb === "put in" ? "it’s in" : "it’s on") : sim !== null ? "" : `in ${gap(d.start - now)}`); }
  const still = calm.matches || (done === null && sim === null && !due.some((t) => state(t, now, ready) === "in")), key = still ? `${a}${b}${clock(now)}${due.map((t) => t.id + state(t, now, ready) + t.minutes).join()}${done === null}` : null;
  if (key && key === last) return; last = key;
  draw(c, { a, b, hours: hours(now), t: calm.matches ? 0 : real / 1000 % 1000, done: done === null ? null : calm.matches ? 9 : done, row: shown(due, now).map((t) => ({ thing: t, label: clock(t.start), state: state(t, now, ready) })) });
}
/* five fit on the counter. if there's more than that, it's the ones that matter next */ const shown = (due, now) => { const k = due.findIndex((t) => t.start > now), i = Math.max(0, Math.min((k < 0 ? due.length : k) - 2, due.length - 5)); return due.slice(i, i + 5); };
const stop = (s) => { sim = null; last = ""; $("try").textContent = "Practice"; if (s) say(s); };
$("set").addEventListener("click", () => { on = !on; wake(); if (on) { if (sim) stop(); const now = new Date(); rang = new Set(plan(things, ready).filter((t) => t.start <= now).map((t) => t.id)); tap(); stay(); } else { lock?.release().catch(() => {}); say("It’s off. Nobody’s going to ring."); } $("set").setAttribute("aria-pressed", String(on)); $("set").textContent = on ? "It’s set" : "Ring when it’s time"; last = ""; tick(); });
$("try").addEventListener("click", () => { if (sim) { stop("Stopped."); return tick(); } wake(); sim = { from: new Date(), k: -1, up: false }; $("try").textContent = "Stop"; $("kitchen").scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" }); tick(); });
$("ready").addEventListener("input", () => aim($("ready").value)); for (const b of [$("mid"), $("din")]) b.addEventListener("click", () => { aim(b.dataset.at); tap(); });
$("more").addEventListener("submit", (e) => { e.preventDefault(); const name = $("what").value.trim().replace(/\s+/g, " "); if (!name) { $("what").focus(); return; } const n = things.length - THINGS.length, [body, head] = SPARE[n % SPARE.length], t = { id: `own${n}`, name, minutes: 30, on: true, body, head, glasses: "square black", verb: "start" }; things.push(t); $("list").append(row(t)); $("what").value = ""; fresh(); say(`${name}: 30 minutes, until you say different.`); });
const words = () => list(plan(things, ready), ready);
$("copy").addEventListener("click", async () => { try { await navigator.clipboard.writeText(words()); say("Copied. They’re on your clipboard."); } catch { say("Your browser wouldn’t let us copy. The times are in the list."); } });
if (navigator.share) { $("send").hidden = false; $("send").addEventListener("click", () => navigator.share({ text: words() }).catch(() => {})); }
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && on) { wake(); stay(); } });
for (const t of things) $("list").append(row(t));
/* tonight it's midnight. from tomorrow it's dinner */ const d = new Date(), eve = (d.getMonth() === 11 && d.getDate() === 31) || (d.getMonth() === 0 && d.getDate() === 1 && d.getHours() < 1);
await Promise.allSettled([document.fonts.load("700 60px Jost")]); aim(eve ? "00:00" : "19:00");
const loop = () => { tick(); if (sim || finished || plan(things, ready).some((t) => state(t, new Date(), ready) === "in")) requestAnimationFrame(loop); else setTimeout(loop, 250); }; loop(); document.documentElement.dataset.ready = "1";
