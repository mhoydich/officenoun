/* the room on the screen: the fire going, people sitting, and whatever's being burnt. */
import { noun, grid } from "../returns/art.js";
import { makeFire, random } from "./flames.js";
import * as R from "./room.js";
import { sheet, burning, creased, BW, BH, RATIO } from "./paper.js";
import * as Q from "./rules.js";
import { makeSound } from "./sound.js";
import { picture } from "./share.js";

const $ = (id) => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = (k) => k * k * (3 - 2 * k);
const seg = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
const mix = (a, b, k) => a + (b - a) * k;
const canvas = $("room"), ctx = canvas.getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let fire, layers, L, V, S = 1, OXP = 0, OYP = 0, CSS = 1;
let now = 0, last = null, owed = 0, parts = [], job = null, linger = null, dirty = true;
let state = "idle", quiet = 0, next = 5, turn = 0, frame = 0, sound = null, sounding = false;
/* a slow phone gets a coarser fire and a coarser sheet before it loses frames */
let coarse = new URLSearchParams(location.search).has("coarse"), slow = 0;
/* the staff's, in case the file doesn't arrive */
let papers = [{ words: "rounding", name: "calculator" }, { words: "quick calls", name: "cordlessphone" }, { words: "low tide", name: "whale" }];

/* ---- the date on the calendar: today, where you are ---- */
export function today(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric" }).formatToParts(d).map((x) => [x.type, x.value]));
  return { month: p.month.toLowerCase(), day: p.day };
}

/* ---- who's sitting ---- */
const PEOPLE = [{ head: "frog", body: "red", glasses: "square black" }, { head: "cat", body: "gold", glasses: "square red" }, { head: "duck", body: "purple", glasses: "square blue" }];
/* where each one gets up to, to put a paper in */
const STEPS = { wide: [[64, -10]], tall: [[60, -38], [-60, -38], [0, -40]] };
/* a whole noun twice over: as it looks in the dark, and what the fire adds to it */
function twice(n, side, level) {
  const g = grid(n), make = () => { const c = document.createElement("canvas"); c.width = c.height = 32; return c; }, dark = make(), add = make(), d = dark.getContext("2d"), a = add.getContext("2d");
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  g.forEach((row, y) => row.forEach((h, x) => {
    if (!h) return;
    const [r, gr, b] = hex(h), rim = !(g[y][x + side]);
    d.fillStyle = `rgb(${r * .56},${gr * .53},${b * .66})`; d.fillRect(x, y, 1, 1);
    a.fillStyle = `rgb(${r * .52 * level + (rim ? 190 * level : 0)},${gr * .36 * level + (rim ? 95 * level : 0)},${b * .2 * level + (rim ? 20 * level : 0)})`; a.fillRect(x, y, 1, 1);
  }));
  return { dark, add };
}

/* ---- the room, drawn once for this size of screen ---- */
let day = "";
function build() {
  const date = today(); day = date.month + date.day;
  const room = R.lit(canvas.width, canvas.height, S, OXP, OYP, L, date);
  V = room.v;
  const tray = document.createElement("canvas"); tray.width = Math.ceil(344 * S); tray.height = Math.ceil(66 * S);
  const t = tray.getContext("2d"); t.scale(S, S); R.tray(t);
  t.globalCompositeOperation = "source-atop"; t.fillStyle = "rgba(20,6,4,.14)"; t.fillRect(0, 0, 344, 66);
  layers = { dark: room.dark, add: room.add, tray, people: L.nouns.map((n, i) => ({ ...n, walk: 0, ...twice(PEOPLE[i], n.side, n.level) })) };
  dirty = true;
}

export function fit() {
  const dpr = Math.min(coarse ? 2 : 3, window.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); CSS = dpr;
  L = w < h * 1.05 ? R.TALL : R.WIDE;
  document.body.classList.toggle("wide", L === R.WIDE);
  /* the room sits above the box you type in. held wide, nothing of it goes under */
  const panel = $("panel").offsetHeight, room = Math.max(h * .42, h - panel + (L === R.TALL ? 4 : -26));
  const [x0, y0, x1, y1] = L.bounds;
  const unit = Math.max(2, Math.floor(4 * Math.min(w / (x1 - x0), room / (y1 - y0)) * dpr)); S = unit / 4;
  OXP = Math.round(canvas.width / 2 - 640 * S);
  OYP = Math.round(Math.max(0, room * dpr - (y1 - y0) * S) * .6);
  build();
}

/* ---- little squares going up: flames off the paper, sparks, bits of ash ---- */
const rnd = random(1224);
function spawn(kind, x, y) {
  if (parts.length > (coarse ? 180 : 420) || calm.matches) return;
  if (kind === "flame") parts.push({ kind, x, y, vx: (rnd() - .5) * 26, vy: -50 - rnd() * 90, age: 0, life: .18 + rnd() * .3, z: rnd() < .4 ? 2 : 1, ph: rnd() * 7 });
  if (kind === "spark") parts.push({ kind, x, y, vx: (rnd() - .5) * 60, vy: -80 - rnd() * 170, age: 0, life: .7 + rnd() * 1.3, z: rnd() < .12 ? 2 : 1, ph: rnd() * 7 });
  if (kind === "ash") parts.push({ kind, x, y, vx: (rnd() - .5) * 50, vy: -40 - rnd() * 90, age: 0, life: 1.2 + rnd() * 1.4, z: rnd() < .3 ? 3 : 2, ph: rnd() * 7 });
}
function move(dt) {
  for (const p of parts) {
    p.age += dt;
    p.x += (p.vx + Math.sin(p.ph + p.age * 5) * (p.kind === "ash" ? 34 : 20)) * dt;
    p.y += p.vy * dt;
    if (p.kind !== "flame") { p.x += (640 - p.x) * Math.min(1, dt * .7); p.vy *= 1 - .25 * dt; } /* drawn in by the chimney */
  }
  parts = parts.filter((p) => p.age < p.life && p.y > V[1]);
}
function drawParts(c) {
  for (const p of parts) {
    const u = p.age / p.life, q = 4; let x = Math.floor(p.x / q) * q, y = Math.floor(p.y / q) * q, z = p.z * q;
    c.globalAlpha = p.y < R.OY ? clamp(1 - (R.OY - p.y) / 260, 0, 1) : 1;
    if (p.kind === "flame") { c.fillStyle = u < .25 ? "#fff1bd" : u < .45 ? "#ffc83c" : u < .7 ? "#ff861c" : "#bc2a10"; if (u > .6) z = q; c.fillRect(x, y, z, z + (u < .5 ? q : 0)); }
    else if (p.kind === "spark") { if (Math.sin(p.age * 17 + p.ph) < -.82) continue; c.fillStyle = u < .25 ? "#ffecaa" : u < .55 ? "#ffb432" : u < .8 ? "#f06c14" : "#aa3210"; c.fillRect(x, y, q, z); }
    else { c.fillStyle = "#2c1c18"; c.fillRect(x, y, z, z - q); c.fillStyle = u < .6 ? "#ff821e" : "#8a2a12"; c.fillRect(x, y + z - q, q * 1.5, q); }
  }
  c.globalAlpha = 1;
}

/* ---- one sheet, from flat to gone ----
   it's there, held, folded, dropped in, burnt, and the last of it. somebody else's is held long enough to read */
const BURN = 2.75, TAIL = .45;
/* how much of the sheet has gone, by how far through the burn: it takes, then it goes */
const GONE = [[0, 0], [.1, .015], [.3, .12], [.5, .34], [.7, .62], [.85, .84], [1, 1]];
const goneAt = (k) => { let i = 1; while (i < GONE.length - 1 && GONE[i][0] < k) i++; const [a, b] = [GONE[i - 1], GONE[i]]; return mix(a[1], b[1], clamp((k - a[0]) / (b[0] - a[0]), 0, 1)); };

function burn(words, name, { mine = true, done } = {}) {
  const paper = sheet(words, name), seed = [...words + name].reduce((a, c) => (a * 31 + c.codePointAt(0)) | 0, 7) >>> 0;
  const hold = mine ? .9 : 3.4, land = calm.matches ? 0 : hold + 1;
  job = {
    t: 0, mine, words, name, paper, hold, land, end: calm.matches ? (mine ? 3 : 6) : land + BURN + TAIL, done, emit: 0, fade: 1, leaving: false,
    fire: calm.matches ? null : burning(paper, coarse ? { seed, w: 320, h: 222 } : { seed })
  };
  dirty = true;
}
const vis = () => V[2] - V[0];
/* where the sheet is before it's folded. somebody else's is smaller, to one side, and clear of the buttons at the top */
function held() {
  const tall = L === R.TALL, mine = job.mine;
  const w = mine ? (tall ? Math.min(vis() * .9, 640) : 560) : (tall ? Math.min(vis() * .74, 480) : 400);
  const top = V[1] + (tall ? (mine ? 74 : 104) * CSS / S : 26);
  const x = mine ? 640 : 640 + (layers.people[job.who].x + 80 - 640) * .25;
  return { w, x, y: Math.max(top + w * RATIO / 2, tall ? 236 : 232) };
}
function pose(t) {
  const h = held(), fireW = 330, fireY = 448, H = job.hold, land = job.land;
  const come = seg(t, 0, .35), fold = seg(t, H, H + .45), drop = seg(t, H + .45, land);
  return {
    x: mix(h.x, 640, drop) + Math.sin(drop * Math.PI) * 34, y: mix(h.y + (1 - come) * 40, fireY, drop * drop) - Math.sin(drop * Math.PI) * 70, w: mix(h.w * mix(.86, 1, come), fireW, drop),
    fold: fold * (1 - .72 * seg(t, land - .35, land + .35)), turn: Math.sin(drop * Math.PI) * -.09, alpha: come
  };
}
function drawJob(c, dt) {
  const t = job.t;
  if (calm.matches) {
    /* still: the sheet's there, and then it fades */
    const h = held(); c.globalAlpha = 1 - seg(t, job.end - 1.6, job.end - .1);
    creased(c, job.paper, h.x, h.y, h.w, h.w * RATIO, 0); c.globalAlpha = 1; return;
  }
  const p = pose(t);
  if (t < job.land) {
    c.globalAlpha = p.alpha * job.fade;
    /* a soft shadow, so it sits off the wall */
    c.fillStyle = `rgba(6,8,24,${.34 * (1 - seg(t, job.hold + .45, job.land))})`; c.fillRect(p.x - p.w / 2 + 12, p.y - p.w * RATIO / 2 + 16, p.w * (1 - p.fold * .4), p.w * RATIO);
    creased(c, job.paper, p.x, p.y, p.w, p.w * RATIO, p.fold, p.turn);
    c.globalAlpha = 1;
    return;
  }
  const k = clamp((t - job.land) / BURN, 0, 1);
  if (k >= 1) return;
  const { image, edge } = job.fire.at(k, now * 14 | 0, goneAt(k));
  const iw = image.width - 64, ih = image.height - 64, w = p.w * image.width / iw, h = p.w * RATIO * image.height / ih, y = p.y + 20 * ease(k);
  /* the heat coming off it */
  const glow = c.createRadialGradient(p.x, y + 40, 20, p.x, y + 40, 270);
  glow.addColorStop(0, `rgba(255,140,40,${.34 * Math.sin(Math.PI * Math.min(1, k * 1.3))})`); glow.addColorStop(1, "rgba(255,90,20,0)");
  c.globalCompositeOperation = "lighter"; c.fillStyle = glow; c.fillRect(p.x - 290, y - 250, 580, 540); c.globalCompositeOperation = "source-over";
  creased(c, image, p.x, y, w, h, p.fold, 0);
  /* flames along the edge that's alight, and now and then a piece goes */
  job.emit += dt * (50 + 190 * Math.sin(Math.PI * k));
  const n = edge.length / 2, cos = Math.cos(p.fold * .95);
  while (job.emit >= 1 && n) {
    job.emit--; const i = (rnd() * n | 0) * 2, x = p.x + ((edge[i] + 32) / image.width - .5) * w * cos, ey = y + ((edge[i + 1] + 32) / image.height - .5) * h;
    const roll = rnd(); spawn(roll < .72 ? "flame" : roll < .93 ? "spark" : "ash", x, ey);
  }
}
/* the fire goes up when it gets something to eat, and stays up a while after */
function flare() {
  if (calm.matches) return 0;
  let f = 0;
  if (job) {
    const u = job.t - job.land - .15;
    /* a lick as it catches, the big one as the words go */
    if (u > 0) f = (.3 + .62 * seg(u, .7, 1.7)) * Math.min(1, u / .3) * (1 - .45 * seg(u, 2, 3));
  }
  if (linger) f = Math.max(f, linger.size * (1 - seg(linger.t, 9, 13)));
  return f;
}

/* ---- the whole picture ---- */
function draw(dt) {
  const c = ctx, t = calm.matches ? 0 : now, b = calm.matches ? 1 : fire.flick();
  c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  c.drawImage(layers.dark, 0, 0);
  c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, b); c.drawImage(layers.add, 0, 0); if (b > 1) { c.globalAlpha = Math.min(1, b - 1); c.drawImage(layers.add, 0, 0); }
  c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  c.setTransform(S, 0, 0, S, OXP, OYP);
  R.frame(c, L);
  /* the lights */
  const [vx0, vy0, vx1] = V;
  for (let i = Math.floor(vx0 / 38) - 1; i < vx1 / 38 + 1; i++) {
    const [x, hang, col] = R.bulb(i), y = hang + vy0, lv = calm.matches ? .9 : .62 + .38 * Math.sin(t * .6 * [1, .83, 1.1, 1.25, .9][((i % 5) + 5) % 5] + i * 2.1);
    const g = c.createRadialGradient(x, y + 4, 0, x, y + 4, 20); g.addColorStop(0, col + "99"); g.addColorStop(1, col + "00");
    c.globalCompositeOperation = "lighter"; c.globalAlpha = lv * .8; c.fillStyle = g; c.fillRect(x - 20, y - 16, 40, 40); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    c.fillStyle = "#242832"; c.fillRect(x - 2, y - 5, 5, 4); c.fillStyle = col; c.beginPath(); c.ellipse(x, y + 4, 5, 7, 0, 0, 7); c.fill();
    if (lv < .8) { c.fillStyle = `rgba(10,12,30,${(.8 - lv) * .8})`; c.fill(); }
  }
  /* steam off the mug */
  if (!calm.matches) for (let i = 0; i < 7; i++) {
    const u = (t / 4.5 + i / 7) % 1, x = Math.floor((469 + 7 * Math.sin(u * 5 + i * 2) * u) / 4) * 4, y = Math.floor((R.MANTEL - 46 - u * 62) / 4) * 4, z = u > .45 ? 8 : 4;
    c.fillStyle = `rgba(235,235,240,${.34 * Math.sin(Math.PI * u)})`; c.fillRect(x, y, z, z);
  }
  /* the fire, in whole squares */
  fire.paint(t);
  c.drawImage(fire.back, R.OX, R.OY, R.OW, R.OH);
  if (job && !calm.matches && job.t >= job.land - .1) { drawJob(c, dt); c.globalAlpha = .28 + .5 * seg(job.t, job.land + 1.4, job.land + BURN); c.drawImage(fire.front, R.OX, R.OY, R.OW, R.OH); c.globalAlpha = 1; }
  c.imageSmoothingEnabled = true;
  c.drawImage(layers.tray, 640 - 172, 540, 344, 66);
  c.imageSmoothingEnabled = false;
  drawParts(c);
  /* the people: whole, on the screen's own pixels */
  c.setTransform(1, 0, 0, 1, 0, 0);
  const k = Math.max(1, Math.round(5 * S)), steps = STEPS[L === R.TALL ? "tall" : "wide"];
  layers.people.forEach((p, i) => {
    const moving = p.walk > 0 && p.walk < 1, to = steps[i] || [0, 0], w = ease(p.walk);
    const bob = calm.matches ? 0 : moving ? (Math.sin(t * 22) > 0 ? -Math.round(6 * S) : 0) : Math.sin(t * (6.283 / [4.3, 5.4, 4.9][i]) + i * 2) > .45 ? Math.round(3 * S) : 0;
    const x = Math.round(OXP + (p.x + 80 + to[0] * w) * S - 16 * k), y = Math.round(OYP + (p.y + to[1] * w) * S) + bob;
    c.drawImage(p.dark, x, y, 32 * k, 32 * k);
    c.globalCompositeOperation = "lighter"; c.globalAlpha = Math.min(1, b); c.drawImage(p.add, x, y, 32 * k, 32 * k); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  });
  /* the sheet, while it's still in the hand */
  c.setTransform(S, 0, 0, S, OXP, OYP); c.imageSmoothingEnabled = true;
  if (job && (calm.matches || job.t < job.land - .1)) drawJob(c, dt);
}

/* ---- somebody gets up with one of the papers ---- */
const typing = () => document.activeElement?.tagName === "INPUT" || !!$("words").value.trim() && state === "idle";
function somebody() {
  const p = papers[turn % papers.length], who = L === R.TALL ? turn % 3 : 0;
  turn++;
  burn(p.words, p.name, { mine: false });
  job.who = who;
}

function tick(dt) {
  now += dt; owed += dt; frame++;
  if (!calm.matches) { const fl = flare(); while (owed >= 1 / 30) { fire.step(fl); owed -= 1 / 30; } } else owed = 0;
  if (linger && (linger.t += dt) > 13) linger = null;
  if (job) {
    job.t += dt;
    /* somebody started typing while theirs was still in the air: they put it back */
    if (!job.mine && typing() && job.t < job.hold) job.leaving = true;
    if (job.leaving) { job.fade -= dt * 4; if (job.fade <= 0) job = null; }
  }
  if (job) {
    if (!calm.matches && job.t > job.land - .02 && !job.landed) { job.landed = true; for (let i = 0; i < 26; i++) spawn("spark", 560 + rnd() * 160, 540 - rnd() * 30); sound?.catches(); }
    if (job.t >= job.end) {
      const done = job.done; linger = calm.matches ? null : { t: 0, size: job.mine ? .5 : .24 }; job = null; quiet = 0; next = (calm.matches ? 18 : 9) + rnd() * 2; dirty = true;
      if (done) done();
    }
  } else if (typing() || document.hidden) quiet = 0;
  else if ((quiet += dt) >= next) somebody();
  layers.people.forEach((p, i) => {
    const want = job && !job.mine && job.who === i && job.t < job.land + .5 && !job.leaving && !calm.matches ? 1 : 0;
    p.walk = clamp(p.walk + clamp(want - p.walk, -dt / .7, dt / .7), 0, 1);
  });
  if (!calm.matches) move(dt);
  if (!calm.matches || job || dirty) { draw(dt); dirty = false; }
}
function loop(ms) {
  if (state === "careful") return;
  requestAnimationFrame(loop);
  if (last === null) { last = ms; return; }
  const gap = ms - last;
  if (gap < 1000 / 32) return;
  last = ms;
  const from = performance.now();
  tick(Math.min(.1, gap / 1000));
  if (!coarse && !document.hidden && frame > 45) {
    slow = performance.now() - from > 24 || gap > 48 && gap < 400 ? slow + 1 : Math.max(0, slow - .5);
    if (slow > 20) { coarse = true; fire = makeFire(1.5); fit(); }
  }
}

/* ---- the box you type in, and what comes after ---- */
let spoken = null, sent = null;
function show(which) {
  state = which;
  document.body.dataset.state = which;
  $("told").textContent = "";
}
function refuse(why) {
  if (why === "heavy") return careful();
  $("told").textContent = Q.SAY[why] || "";
  fit(); /* the box just got taller: move the room up, so it covers nobody */
  const field = why === "name" ? $("name") : $("words");
  field.setAttribute("aria-invalid", "true"); field.focus();
}
/* nothing burns, nothing's sent, nothing moves */
function careful() {
  job = null; parts = []; linger = null; spoken = sent = null;
  sound?.off();
  layers.people.forEach((p) => p.walk = 0);
  draw(0);
  show("careful");
  $("careful").focus({ preventScroll: true });
}
async function post(paper) {
  const r = await fetch(Q.API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Q.line(paper)), keepalive: true });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ok === false) throw new Error("failed");
}
function send(air) {
  if (state !== "idle" || job?.mine) return;
  for (const id of ["words", "name"]) $(id).removeAttribute("aria-invalid");
  const c = Q.check($("words").value, $("name").value);
  if (c.why) return refuse(c.why);
  if (air && !Q.when(Date.now()).air) return dates();
  document.activeElement?.blur();
  show("burning");
  spoken = c; parts = []; linger = null;
  const outcome = sent = air ? post(c).then(() => "it's gone to the office. we read it first.", () => "it didn't reach the office. try again in a minute.") : null;
  burn(c.words, c.name, {
    done: () => {
      show("gone"); $("say").textContent = "gone.";
      if (outcome) outcome.then((text) => { if (sent !== outcome) return; $("told").textContent = text; if (!text.startsWith("it didn't")) $("words").value = ""; });
      else $("words").value = "";
      $("another").focus({ preventScroll: true });
    }
  });
  $("say").textContent = "burning.";
}
$("f").addEventListener("submit", (e) => { e.preventDefault(); send(false); });
$("air").addEventListener("click", () => send(true));
$("f").addEventListener("input", (e) => { $("told").textContent = ""; e.target.removeAttribute("aria-invalid"); });
$("another").addEventListener("click", () => { show("idle"); sent = null; $("say").textContent = ""; quiet = 0; $("words").focus({ preventScroll: true }); });
$("back").addEventListener("click", () => {
  show("idle"); $("words").value = ""; $("name").value = ""; quiet = 0; next = 12; last = null;
  if (sounding) sound?.on();
  requestAnimationFrame(loop);
  $("words").focus({ preventScroll: true });
});

/* the picture: made as soon as it's gone, so that sharing is one tap */
let ready = null;
function make() {
  if (!spoken) return Promise.resolve(null);
  const of = spoken;
  return new Promise((done) => picture(of.words, of.name, today()).toBlob((b) => done(b && new File([b], "the-fire.png", { type: "image/png" })), "image/png"));
}
$("tell").addEventListener("pointerenter", () => ready ||= make());
new MutationObserver(() => { ready = null; if (state === "gone") setTimeout(() => ready ||= make(), 60); }).observe(document.body, { attributeFilter: ["data-state"] });
$("tell").addEventListener("click", async () => {
  if (!spoken) return;
  const text = Q.shareText(spoken.words), file = await (ready ||= make());
  if (file && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  if (!file) return;
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  $("told").textContent = `saved the picture. send it with: ${text}`;
});

$("sound").addEventListener("click", () => {
  sound ||= makeSound();
  if (!sound) return;
  sounding = !sounding;
  if (sounding) sound.on(); else sound.off();
  $("sound").setAttribute("aria-pressed", String(sounding)); $("sound").textContent = sounding ? "sound on" : "sound off";
});
document.addEventListener("visibilitychange", () => { if (sounding && state !== "careful") document.hidden ? sound.off() : sound.on(); last = null; });

/* whether the air button's there, the line about the channel, and the day on the wall */
function dates() {
  const d = Q.when(Date.now());
  const changed = $("air-row").hidden === d.air || $("channel").textContent !== d.channel;
  $("air-row").hidden = !d.air; $("air-why").hidden = !d.air;
  $("channel").textContent = d.channel; $("channel").hidden = !d.channel;
  const t = today();
  if (fire && (changed || day !== t.month + t.day)) { fit(); if (state === "careful") draw(0); }
}

async function start() {
  try { await Promise.all([document.fonts.load("700 40px Jost"), document.fonts.load("500 20px Jost")]); } catch {}
  dates();
  fire = makeFire(coarse ? 1.5 : 1);
  fit();
  requestAnimationFrame(loop);
  setInterval(dates, 30000);
  let w = innerWidth, h = innerHeight;
  const again = () => { fit(); if (state === "careful") draw(0); };
  addEventListener("resize", () => { if (innerWidth === w && Math.abs(innerHeight - h) < 200 && document.activeElement?.tagName === "INPUT") return; w = innerWidth; h = innerHeight; again(); });
  calm.addEventListener("change", () => { job = null; parts = []; if (state === "burning") show("idle"); again(); });
  try {
    const r = await fetch("fire.json");
    if (!r.ok) return;
    const got = (await r.json()).papers.filter((p) => !Q.check(p.words, p.name).why);
    if (got.length) papers = got;
  } catch {}
}
start();
