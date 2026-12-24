import { N, LABELS, KEYS, COLS, OPENS } from "./rules.js";
import { start, advance, slide } from "./motion.js";
import { hit, camera, bounds } from "./draw.js";
import { scene, layout, said } from "./scene.js";
import { instrument, player, wav } from "./sound.js";
import { noun, HELPER, MOVERS } from "./noun.js";
import { gymnopedie, endOfTheQuarter } from "./songs.js";
import { pack, unpack } from "./link.js";

const $ = (id) => document.getElementById(id), canvas = $("c"), root = document.documentElement;
const film = root.classList.contains("film"), calm = matchMedia("(prefers-reduced-motion: reduce)");
const staff = window.OfficeStaffData;
const people = staff && { helper: noun(staff, HELPER), movers: MOVERS.map((m) => noun(staff, m)) };

let g, W = 0, H = 0, dpr = 1;
let events = [], sim = start(), base = performance.now() / 1000, driven = false, wanted = 0;
let audio = null, play = null, offset = 0, told = null, last = "";

function size() {
  dpr = film ? 1 : Math.min(3, window.devicePixelRatio || 1);
  W = canvas.clientWidth; H = canvas.clientHeight;
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  g = canvas.getContext("2d");
  /* the buttons sit where the shut drawers are */
  const { view } = layout(W, H, dpr), P = camera(view.cx, view.floor, view.s, 0);
  [...$("drawers").children].forEach((b, d) => {
    const r = bounds(d), [x0, y0] = P(r.x0, r.y1, 0), [x1, y1] = P(r.x1, r.y0, 0);
    Object.assign(b.style, { left: x0 + "px", top: y0 + "px", width: x1 - x0 + "px", height: y1 - y0 + "px" });
  });
  last = "";
}
function draw(s = sim) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  scene(g, W, H, s, people, { dpr, keys: root.classList.contains("keys") && !film && !driven, still: calm.matches && !driven });
}

/* ---- live ---- */
const now = () => performance.now() / 1000 - base;
function loop() {
  requestAnimationFrame(loop);
  if (driven) return;
  let t = now();
  if (t - sim.t > 1) { base += t - sim.t - .02; t = now(); }        /* away a while: don't run it all at once */
  advance(sim, events, t);
  if (audio && play) play.feed(sim, (at) => Math.max(audio.currentTime, at + offset));
  /* nothing moving, nothing to draw */
  const busy = sim.fall || Math.abs(sim.speed) > 1e-4 || sim.anim.some((a) => sim.t - a.t0 < 1);
  const mark = busy ? "" : sim.anim.map((a) => a.to).join("") + sim.lean.toFixed(4);
  if (busy || mark !== last) { draw(); last = mark; }
  [...$("drawers").children].forEach((b, d) => { const on = String(sim.anim[d].to > 0); if (b.getAttribute("aria-pressed") !== on) b.setAttribute("aria-pressed", on); });
  if (sim.fall !== told) { told = sim.fall; $("status").textContent = told ? "it's going over. " + said(told.count) : ""; }
}
/* sound can only start from a touch or a key */
function wake() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!audio && Ctx) { audio = new Ctx(); play = player(instrument(audio)); offset = audio.currentTime - sim.t + .01; }
  if (audio?.state === "suspended") audio.resume().then(() => { offset = audio.currentTime - sim.t + .01; });
  else if (audio) offset = audio.currentTime - sim.t + .01;
}
/* the list stays in order: a tune may have moves waiting further on */
function add(e) {
  let i = events.length;
  while (i > sim.i && events[i - 1].t > e.t) i--;
  events.splice(i, 0, e);
}
const soon = () => Math.max(now(), sim.t) + .001;
function move(d, on) { wake(); add({ t: soon(), d, on }); }
const toggle = (d) => move(d, sim.anim[d].to > 0 ? 0 : 1);

/* shut the lot, and whatever was still coming doesn't */
function closeAll() { wake(); const t = soon(); events = events.filter((e) => e.t <= t); add({ t, all: 0 }); }
function playList(list) {
  closeAll();
  const from = soon() + .5;
  for (const e of list) add({ ...e, t: e.t + from });
}
const say = (text) => { $("note").textContent = text; };

$("satie").addEventListener("click", () => { playList(gymnopedie()); say("satie, gymnopédie no. 1. about eight bars."); });
$("quarter").addEventListener("click", () => { playList(endOfTheQuarter()); say("end of the quarter."); });
$("close").addEventListener("click", () => { closeAll(); say(""); });
$("send").addEventListener("click", async () => {
  const code = pack(events, now());
  if (!code) return say("play something first.");
  const url = location.origin + location.pathname + location.search + "#" + code;
  $("link").hidden = true;
  if (navigator.share && matchMedia("(pointer: coarse)").matches) {
    try { await navigator.share({ url }); return say("it's all in the link. nothing's kept."); }
    catch (e) { if (e.name === "AbortError") return; }
  }
  try { await navigator.clipboard.writeText(url); say("link copied. it's all in there. nothing's kept."); }
  catch { say("here's the link. it's all in there."); $("link").value = url; $("link").hidden = false; $("link").select(); }
});

/* a link with a playing on the end of it */
let gift = null;
function arrived() {
  gift = unpack(location.hash.slice(1));
  $("gift").hidden = !gift;
}
$("hear").addEventListener("click", () => { if (gift) { playList(gift); $("gift").hidden = true; say("this is what they played."); } });
addEventListener("hashchange", arrived);

canvas.addEventListener("pointerdown", (e) => {
  if (driven) return;
  e.preventDefault();
  const r = canvas.getBoundingClientRect(), d = hit(layout(W, H, dpr).view, sim, e.clientX - r.left, e.clientY - r.top);
  if (d >= 0) toggle(d);
});
canvas.addEventListener("contextmenu", (e) => e.preventDefault());

LABELS.forEach((label, d) => {
  const b = document.createElement("button");
  b.type = "button"; b.textContent = label; b.setAttribute("aria-pressed", "false"); b.setAttribute("aria-label", `drawer: ${label}`);
  b.tabIndex = d ? -1 : 0;
  b.addEventListener("click", () => toggle(d));
  b.addEventListener("keydown", (e) => {
    const by = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLS, ArrowDown: COLS }[e.key];
    if (!by) return;
    e.preventDefault();
    const to = $("drawers").children[(d + by + N) % N];
    b.tabIndex = -1; to.tabIndex = 0; to.focus();
  });
  $("drawers").append(b);
});
addEventListener("keydown", (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || root.classList.contains("early") || driven) return;
  if (!root.classList.contains("keys")) { root.classList.add("keys"); last = ""; }
  const d = KEYS.indexOf(e.key.toLowerCase());
  if (d >= 0) { e.preventDefault(); toggle(d); }
});

/* ---- for filming: the page at time t for a list of events, with no clock running ---- */
let reel = null;
const sorted = (list) => [...list].sort((a, b) => a.t - b.t);
window.cabinet = {
  at(t, list = []) {
    driven = true;
    const key = JSON.stringify(list);
    if (!reel || reel.key !== key || reel.sim.t > t) reel = { key, list: sorted(list), sim: start() };
    advance(reel.sim, reel.list, t);
    draw(reel.sim);
  },
  async audio(list = [], seconds = 10) {
    const rate = 44100, ctx = new OfflineAudioContext(1, Math.ceil(seconds * rate), rate), p = player(instrument(ctx)), s = start(), ordered = sorted(list);
    for (let t = 1 / 60; t <= seconds; t += 1 / 60) { advance(s, ordered, t); p.feed(s, (at) => Math.max(0, at)); }
    return wav(await ctx.startRendering());
  }
};

async function open() {
  try { await Promise.all([document.fonts.load("500 16px Jost"), document.fonts.load("700 20px Jost")]); } catch {}
  size(); arrived(); draw(); base = performance.now() / 1000; loop();
  addEventListener("resize", () => { size(); if (!driven) draw(); });
}
if (!root.classList.contains("early")) open();
else if (OPENS - Date.now() < 864e5) setTimeout(() => { root.classList.remove("early"); open(); }, OPENS - Date.now());
