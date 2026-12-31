/* good morning */
import { THINGS, VIEWS, MOONS, credit, time, clock, viewFor, moonFor, clean, link, open, google, ics, post } from "./things.js";
import { fit, draw, thing, cl, back, ease, WY, W } from "./room.js";
import * as hear from "./sound.js";
const $ = (id) => document.getElementById(id), stage = $("stage"), cv = $("scene"), still = matchMedia("(prefers-reduced-motion:reduce)"), el = (t, text, at = {}) => { const e = document.createElement(t); if (text) e.textContent = text; for (const [k, v] of Object.entries(at)) e.setAttribute(k, v); return e; };
let who = open(location.hash) || { name: "", thing: "coffee", from: "" }, kind = "lit", t0 = 0, marks = [], hopAt = -9, last = "", at = "07:00", days = "week"; const pics = new Map(), PULL = 1.12, LINE = PULL + 1.6;

/* ---- pictures ---- */
function pic(v) { if (!pics.has(v.id)) { const i = new Image(); i.src = `views/${v.id}.webp`; const p = { i, ok: false }; p.done = i.decode().then(() => { p.ok = true; last = ""; }).catch(() => {}); pics.set(v.id, p); } return pics.get(v.id); }
const today = () => viewFor(new Date(), who.name), tonight = () => moonFor(new Date());

/* ---- the scene, at any moment ---- */
function shot(t) {
  const now = new Date(), tm = time(now), th = who.thing, hop = cl((t - hopAt) / .3), h = hop > 0 && hop < 1 ? Math.sin(Math.PI * hop) : 0, s = { t, open: 0, sway: 0, light: 0, moon: false, view: null, thing: th, hop: h, him: null, flash: 0, gap: 0 }, day = pic(today());
  const sway = (p) => t > p ? 7 * Math.sin((t - p) * 9) * Math.exp(-(t - p) * 1.7) : 0, tug = (p) => t > p - .12 && t < p + .3 ? Math.sin(Math.PI * cl((t - p + .12) / .42)) : 0, blink = (t % 4.3) > 4.16 ? 1 : 0;
  const pull = (p) => { const l = ease(cl((t - p - .06) / .75)); s.open = back(cl((t - p) / .66)); s.sway = sway(p); s.light = l; s.flash = l > 0 && l < 1 && !s.moon ? Math.sin(Math.PI * l) : 0; };
  if (kind === "lit") { s.open = 1; s.light = 1; s.view = day; s.him = { x: 1, look: 0, blink }; }
  else if (kind === "dark") s.gap = tm === "night" ? 0 : 1;
  else if (kind === "late") { s.open = 1; s.light = 1; s.view = day; }
  else if (kind === "morning") { s.view = day; pull(PULL); s.gap = 1 - cl((t - PULL) / .16); s.him = { x: cl((t - .1) / .85), tug: tug(PULL), look: t < LINE + .2 ? 1 : 0, blink: t > LINE + .6 ? blink : 0 }; }
  else if (kind === "again") { const k = ease(cl(t / .45)); s.view = day; if (t < 1.1 + PULL) { s.open = 1 - k; s.light = 1 - k; s.gap = k; s.him = { x: cl((t - 1.1) / .85), tug: tug(1.1 + PULL), look: 1 }; } else { pull(1.1 + PULL); s.him = { x: 1, tug: tug(1.1 + PULL), look: t < 1.3 + LINE ? 1 : 0, blink }; } }
  else if (kind === "asleep") s.him = { x: cl((t - .1) / 1.3), blink: (t % 3.1) > 2.6 ? 1 : 2 };
  else if (kind === "moon") { s.moon = true; s.view = pic(tonight()); pull(.25); s.him = { x: 1, tug: tug(.25), blink: (t % 3.1) > 2.6 ? 1 : 2 }; }
  s.view = s.view && s.view.ok ? s.view.i : null; return s;
}

/* ---- fitting it to the screen ---- */
let size = "";
function measure() {
  const w = stage.clientWidth, h = stage.clientHeight, dpr = Math.min(3, devicePixelRatio || 1), k = [w, h, dpr].join(); if (k === size || !w) return; size = k; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); last = "";
  const F = fit(w, h); stage.style.setProperty("--rod", `${Math.round((WY - 78 + F.y) * F.s)}px`); stage.style.setProperty("--feet", `${Math.round((1292 + F.y) * F.s)}px`); stage.style.setProperty("--side", `${Math.round((F.x + W - 60) * F.s)}px`); stage.dataset.wide = w / h > 1.05 ? "yes" : "";
}
function frame() {
  measure(); const now = performance.now(), t = still.matches && kind !== "lit" ? 60 : (now - t0) / 1000; while (marks.length && marks[0][0] <= t) marks.shift()[1]();
  if (!document.hidden) { const s = shot(t), key = still.matches ? [kind, size, who.thing, !!s.view, Math.floor(now / 1000)].join() : ""; if (!key || key !== last) { last = key; draw(cv, s); } } requestAnimationFrame(frame);
}
function run(k, list = []) { kind = k; t0 = performance.now(); hopAt = -9; marks = list.slice().sort((a, b) => a[0] - b[0]); last = ""; }

/* ---- words and buttons ---- */
const name = (a, b = "") => who.name ? `${a}, ${who.name}${b}` : a + b;
function say(text) { $("say").textContent = text; $("say").style.animation = "none"; void $("say").offsetWidth; $("say").style.animation = ""; }
const lit = (y) => { stage.dataset.lit = y ? "yes" : ""; };
const btn = (text, f, cls) => { const b = el("button", text, { type: "button", ...(cls ? { class: cls } : {}) }); b.addEventListener("click", f); return b; };
function card(...bits) { $("card").replaceChildren(...bits.filter(Boolean)); $("card").hidden = false; }
const row = (...b) => { const p = el("p", "", { class: "acts" }); p.append(...b.filter(Boolean)); return p; };
function out(v) { const p = el("p", "Out the window: ", { class: "small" }), a = el("a", credit(v), { href: v.url, rel: "noopener" }); p.append(a); return p; }
const more = () => row(btn("Send one to somebody", make), btn("Get one every morning", every, "plain"));

/* somebody's opened a link */
function door() {
  const now = new Date(), tm = time(now); $("make").hidden = true;
  if (tm === "late") { run("late"); lit(true); say("sorry we missed you."); const d = el("dl", "", { class: "slip" }); for (const [k, v] of [["We tried to deliver", "one good morning"], who.name && ["For", who.name], who.from && ["From", who.from], ["Left with", "the couch"], ["We’ll try again", "first thing tomorrow"]].filter(Boolean)) d.append(el("dt", k), el("dd", v)); card(d, row(btn("Have it now", again), btn("Get one every morning", every, "plain"))); return; }
  run("dark"); lit(false);
  if (tm === "night") { say("shh."); card(el("p", `It’s ${clock(now)}.`, { class: "line" }), row(btn("Is it morning?", asleep))); return; }
  say("knock knock."); card(el("p", who.name ? `There’s somebody here for ${who.name}.` : "There’s somebody at the door.", { class: "line" }), row(btn("Come in", morning)));
}
const hello = (extra) => [[LINE, () => { hopAt = LINE; hear.pop(); card(el("p", extra || THINGS[who.thing].say, { class: "line" }), who.from && el("p", `That’s from ${who.from}.`), out(today()), more()); }]];
function morning() { hear.wake(); hear.knock(); $("card").hidden = true; say(""); run("morning", [[.1, () => hear.steps(.85)], [PULL, () => { hear.curtain(); hear.birds(); }], [PULL + .45, () => { lit(true); say(name("good morning", ".")); hear.tune(); }], ...hello()]); }
function again() { hear.wake(); $("card").hidden = true; say(""); lit(false); hear.curtain(); run("again", [[.8, hear.knock], [1.2, () => hear.steps(.85)], [1.1 + PULL, () => { hear.curtain(); hear.birds(); }], [1.55 + PULL, () => { lit(true); say(name("good morning", ".")); hear.tune(); }], [1.1 + LINE, () => { hopAt = 1.1 + LINE; hear.pop(); card(el("p", `It’s ${clock(new Date())}. We won’t tell anybody.`, { class: "line" }), out(today()), more()); }]]); }
function asleep() { hear.wake(); $("card").hidden = true; say(""); run("asleep", [[.1, () => hear.steps(1.3)], [1.7, () => { say("no."); hear.nope(); }], [2.9, () => card(el("p", name("Go back to sleep", "."), { class: "line" }), el("p", "He’ll come when it’s light."), row(btn("Open them anyway", moon)))]]); }
function moon() { $("card").hidden = true; say(""); run("moon", [[.25, hear.curtain], [1.1, () => { say("see?"); hear.night(); }], [2.7, () => { say(name("good night", ".")); card(el("p", "That’s the moon.", { class: "line" }), out(tonight()), more()); }]]); }

/* every morning, in their own calendar */
function every() {
  const f = el("div", "", { id: "cal" }), t = el("input", "", { type: "time", id: "at", value: at }), d = el("select", "", { id: "days" }); for (const [v, x] of [["week", "Weekdays"], ["every", "Every day"]]) d.append(el("option", x, { value: v })); d.value = days;
  const g = el("a", "Google Calendar", { target: "_blank", rel: "noopener", class: "button" }), i = el("a", "Apple or Outlook", { class: "button plain", download: "good-morning.ics" }); let was = "";
  const set = () => { at = t.value || "07:00"; days = d.value; const now = new Date(); g.href = google(who, now, at, days, Intl.DateTimeFormat().resolvedOptions().timeZone); if (was) URL.revokeObjectURL(was); was = i.href = URL.createObjectURL(new Blob([ics(who, now, at, days)], { type: "text/calendar" })); }; t.addEventListener("input", set); d.addEventListener("input", set);
  const a = el("p", "", { class: "two" }), l1 = el("label", "What time?", { for: "at" }), l2 = el("label", "Which days?", { for: "days" }), x = el("span"), y = el("span"); x.append(l1, t); y.append(l2, d); a.append(x, y); f.append(el("p", "He goes in your own calendar.", { class: "line" }), a, row(g, i), el("p", "There’s nothing to sign up for. Delete it and he stops coming.", { class: "small" })); card(f); set();
}

/* making one */
function make() { hear.hush(); if (location.hash) history.replaceState(null, "", location.pathname); who = { name: "", thing: who.thing, from: who.name || "" }; $("name").value = ""; $("from").value = who.from; $("card").hidden = true; $("make").hidden = false; run("lit"); lit(true); say("send somebody a good morning."); picked(); told(""); scrollTo(0, 0); }
const told = (x) => { $("told").textContent = x; $("told").hidden = !x; };
function picked() { for (const b of $("things").children) b.setAttribute("aria-pressed", String(b.dataset.k === who.thing)); $("line").textContent = `“${THINGS[who.thing].say}”`; }
function read() { const n = clean($("name").value), f = clean($("from").value); who = { ...who, name: n, from: f }; if ($("name").value.trim() && !n) { told("He’d rather not say that one. Just a name’s fine."); return false; } return true; }
for (const k of Object.keys(THINGS)) { const b = el("button", "", { type: "button", "aria-label": THINGS[k].name, "aria-pressed": "false", "data-k": k }), t = thing(k), c = el("canvas"), z = 104 / Math.max(t.width, t.height); c.width = c.height = 112; const g = c.getContext("2d"); g.imageSmoothingEnabled = true; g.drawImage(t, 56 - t.width * z / 2, 108 - t.height * z, t.width * z, t.height * z); b.append(c); b.addEventListener("click", () => { who.thing = k; hopAt = (performance.now() - t0) / 1000; picked(); told(""); }); $("things").append(b); }
$("name").addEventListener("input", () => told(""));
$("make").addEventListener("submit", async (e) => { e.preventDefault(); document.activeElement?.blur?.(); if (!read()) return; const u = link(who), text = who.name ? `good morning, ${who.name}` : "good morning";
  if (matchMedia("(pointer:coarse)").matches && navigator.share) { try { await navigator.share({ text, url: u }); told("Sent. He won’t go in till it’s morning there."); return; } catch (x) { if (x.name === "AbortError") return; } }
  try { await navigator.clipboard.writeText(u); told("Copied. Send it any time. He won’t go in till it’s morning there."); } catch { told(u); } });
$("x").addEventListener("click", () => { if (read()) $("x").href = post(who); });
$("try").addEventListener("click", () => { if (!read()) return; $("make").hidden = true; lit(false); morning(); });
$("mine").addEventListener("click", () => { if (!read()) return; $("make").hidden = true; every(); });

$("list").replaceChildren(...[...VIEWS, ...MOONS].map((v) => { const li = el("li"), a = el("a", v.title, { href: v.url, rel: "noopener" }); li.append(a, `, ${[v.by, v.year].filter(Boolean).join(", ")}, at ${v.at}`); return li; }));
addEventListener("hashchange", () => { const q = open(location.hash); if (q) { who = q; door(); scrollTo(0, 0); } });
document.addEventListener("visibilitychange", () => { if (document.hidden) hear.hush(); });
$("from").value = ""; picked(); measure(); if (location.hash && open(location.hash)) door(); else { run("lit"); lit(true); $("make").hidden = false; } pic(today()); if (time(new Date()) === "night") pic(tonight()); requestAnimationFrame(frame);
