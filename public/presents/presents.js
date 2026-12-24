import { address, checkName, composeUrl, fromHash, hash, hashOf, hoursToGo, isOpen, keyOf, looks, match, random, SHAKES, spare, today, toGo, who } from "./rules.js";
import { canvas, firelight, FONT, flakes, floorAt, globeBack, globeFront, KEY, light, musicKey, picture, present, room, scatter, sizeOf, sleeper, tag, tagPoint } from "./art.js";
import { playTune, rattle, rustle, stopTune } from "./sound.js";

const $ = (id) => document.getElementById(id);
const scene = $("scene"), heapEl = $("heap"), stage = $("stage"), obj = $("obj"), q = $("q"), hits = $("hits");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const day = today(location.search);
const open = isOpen(day.shown), reallyOpen = isOpen(day.real);
const dpr = () => Math.min(2, window.devicePixelRatio || 1);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const ease = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

$("sub").textContent = open ? "go on, then." : "no peeking. you can shake yours.";
if (day.pretending) {
  $("pretend").textContent = day.shown === "2026-12-25" ? "pretending it's the 25th" : `pretending it's ${day.shown}`;
  $("pretend").hidden = false;
}

/* ---- the sheets of Nouns ---- */
const image = (src) => new Promise((yes) => { const i = new Image(); i.onload = () => yes(i); i.onerror = () => yes(null); i.src = src; });
const nouns = image("nouns.png"), spares = image("spares.png"), sleepers = image("sleepers.png");
const sheets = { nouns: null, spares: null, sleepers: null };
let people = [], cols = 20;
const sheetOf = (p) => (p.spare ? [sheets.spares, 16] : [sheets.nouns, cols]);

/* ---------------- the room and the heap ---------------- */
let W = 0, H = 0, unit = 80, items = [], lights = [], scroll = 0, minScroll = 0, maxScroll = 0, part = 0, partX = 0, gone = null;
const roomEl = $("room"), lightsEl = $("lights");

function size(c, w, h) { const d = dpr(); c.width = Math.round(w * d); c.height = Math.round(h * d); const g = c.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); return g; }

function layout() {
  const w = scene.clientWidth, h = scene.clientHeight, wide = w >= 900;
  W = w; H = h;
  unit = Math.round(clamp(wide ? w * 0.074 : w * 0.21, 70, 112));
  const head = $("find").hidden ? 200 : $("find").offsetTop + $("find").offsetHeight;
  const ceil = wide ? 54 : Math.min(Math.round(head + 10), h - 260);
  const heapTop = Math.round(wide ? h * 0.57 : Math.max(h * 0.64, ceil + 150));
  const at = {
    W: w, H: h, ceil, floor: heapTop + unit * 0.45,
    window: wide && w >= 1100 ? [Math.round(w * 0.43), Math.round(h * 0.2), 130, 170] : null,
    tree: wide ? { x: w * 0.72, base: heapTop + unit * 1.3, ceil, width: Math.min(w * 0.53, 860), note: clamp(w * 0.036, 34, 58) } : { x: w * 0.47, base: heapTop + unit * 1.3, ceil, width: w * 1.04, note: clamp(w * 0.092, 30, 56) }
  };
  const g = size(roomEl, w, h);
  lights = room(g, at);
  const shelf = heapTop - unit * (wide ? 0.4 : 0.5) - 6;
  const s = wide ? clamp(Math.floor((shelf - head - 6) / 32), 2, 4) : 2;
  const beds = wide ? [[w * 0.1, shelf, false], [w * 0.36, shelf, false]] : [[s * 16 + 14, shelf, false], [w - s * 16 - 14, shelf, true]];
  if (sheets.sleepers) beds.forEach(([x, y, left], i) => sleeper(g, sheets.sleepers, i, Math.round(x), Math.round(y), s, left));
  lights = lights.filter((l) => l.y < heapTop + unit && !beds.some(([x, y]) => Math.abs(l.x - x) < s * 34 && l.y > y - s * 52 && l.y < y + 30));
  drawLights(performance.now());
  pile(heapTop, wide);
  drawHeap();
}

let lastLights = 0;
const lg = () => lightsEl.getContext("2d");
function drawLights(t) {
  if (lightsEl.width !== roomEl.width || lightsEl.height !== roomEl.height) size(lightsEl, W, H);
  const g = lg();
  g.clearRect(0, 0, W, H);
  for (const l of lights) light(g, l, 4.2, calm.matches ? 0.8 : 0.5 + 0.5 * Math.sin((t / 1000) * l.s * 1.6 + l.p));
}
function breathe(t) {
  if (!calm.matches && stage.hidden && t - lastLights > 90 && scrollY < H) { lastLights = t; drawLights(t); }
  requestAnimationFrame(breathe);
}

/* everybody's present, piled in rows from the back. the order is shuffled, but the same every time. */
function pile(heapTop, wide) {
  const rows = wide ? 5 : 6;
  const order = people.map((p) => ({ p, k: hash(`pile:${keyOf(p)}`) })).sort((a, b) => a.k - b.k).map((o) => o.p);
  const xs = new Array(rows).fill(0).map((_, r) => (r % 2) * unit * 0.45);
  items = [];
  const bottom = H + unit * 0.16, top = heapTop + unit * 0.95;
  order.forEach((p) => {
    let r = 0;
    for (let i = 1; i < rows; i++) if (xs[i] < xs[r]) r = i;
    const l = looks(p), rnd = random(hash(`lie:${keyOf(p)}`));
    const u = unit * (0.84 + (0.3 * r) / (rows - 1));
    const d = sizeOf(l, u), step = d.w * 0.86;
    items.push({ p, l, u, r, d, x: xs[r] + d.w / 2, y: top + ((bottom - top) * r) / (rows - 1) + (rnd() - 0.5) * unit * 0.22, a: l.tilt, k: hash(keyOf(p)) });
    xs[r] += step;
  });
  items.sort((a, b) => a.r - b.r || a.y - b.y);
  const world = Math.max(W + unit * 2, Math.min(...xs));
  minScroll = unit * 0.5; maxScroll = Math.max(minScroll, world - W - unit * 0.2);
  scroll = clamp(scroll || (maxScroll + minScroll) * 0.42, minScroll, maxScroll);
  tags();
}

/* a tag only goes where nothing in front of it would cut it in half */
function tags() {
  const g = heapEl.getContext("2d");
  const taken = [{ x0: W - 200, y0: H - 46, x1: W, y1: H }]; // the hint
  const hit = (a) => taken.some((b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0);
  for (let i = items.length - 1; i >= 0; i--) {
    const it = items[i], t = tagPoint(it.l, it.u), max = clamp(unit * 1.15, 82, 128);
    g.font = `700 16px ${FONT}`;
    const w = Math.min(max, g.measureText(it.p.name).width) + 31;
    it.tag = null;
    for (const [dx, dy] of [[0, 0], [-w * 0.6, 0], [0, it.d.h * 0.3], [-w * 0.6, it.d.h * 0.3]]) {
      const x = it.x + t.x + dx + 6, y = it.y + t.y + dy + 6;
      const box = { x0: x - 8, y0: y - 16, x1: x + w + 3, y1: y + 17 };
      if (y + 13 < H && !hit(box)) { it.tag = { x, y, w, max, box }; taken.push(box); break; }
    }
    taken.push({ x0: it.x - it.d.w * 0.46, y0: it.y - it.d.h * 0.92, x1: it.x + it.d.w * 0.46, y1: it.y });
  }
}

function sprite(it) {
  if (it.img) return it.img;
  const d = dpr(), pad = 26 * it.d.k + 6, w = it.d.w + pad * 2, h = it.d.h + pad * 2;
  const c = canvas(w * d, h * d), g = c.getContext("2d");
  g.scale(d, d); g.translate(w / 2, h - pad); g.rotate(it.a);
  g.fillStyle = "rgba(5,9,30,.45)"; g.beginPath(); g.ellipse(0, 0, it.d.w * 0.54, it.d.h * 0.09 + 3, 0, 0, Math.PI * 2); g.fill();
  present(g, it.l, 0, 0, it.u);
  return (it.img = { c, w, h, pad });
}
const offset = (it) => it.x - scroll + (part ? Math.sign(it.x - partX || 1) * part * W * 0.3 : 0);
function drawHeap() {
  if (heapEl.width !== roomEl.width || heapEl.height !== roomEl.height) size(heapEl, W, H);
  const g = heapEl.getContext("2d");
  g.clearRect(0, 0, W, H);
  const seen = items.filter((it) => { const x = offset(it); return it !== gone && x > -unit * 3 && x < W + unit * 3; });
  for (const it of seen) {
    const s = sprite(it);
    g.drawImage(s.c, offset(it) - s.w / 2, it.y - s.h + s.pad, s.w, s.h);
  }
  for (const it of seen) {
    const x = it.tag && it.tag.x + offset(it) - it.x;
    if (it.tag && x > 6 && x + it.tag.w < W - 4) tag(g, x, it.tag.y, it.p.name, { max: it.tag.max, angle: ((it.k % 9) - 4) * 0.012 }); // no name cut off by the edge
  }
  firelight(g, W, H, H * 0.66, true);
}

let raf = 0;
const move = (by) => { scroll = clamp(scroll + by, minScroll, maxScroll); if (!raf) raf = requestAnimationFrame(() => { raf = 0; drawHeap(); }); };
let drag = null;
heapEl.addEventListener("pointerdown", (e) => {
  if (e.button > 0) return;
  drag = { x: e.clientX, y: e.clientY, last: e.clientX, v: 0, moved: false, id: e.pointerId };
  try { heapEl.setPointerCapture(e.pointerId); } catch { /* fine */ }
});
heapEl.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) { drag.moved = true; heapEl.classList.add("drag"); }
  if (drag.moved) { drag.v = e.clientX - drag.last; move(-drag.v); }
  drag.last = e.clientX;
});
const lift = (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const was = drag; drag = null; heapEl.classList.remove("drag");
  if (e.type !== "pointerup") return;
  if (!was.moved) {
    const r = heapEl.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i], ix = it.x - scroll, t = it.tag?.box, dx = ix - it.x;
      if ((Math.abs(x - ix) < it.d.w * 0.48 && y < it.y && y > it.y - it.d.h) || (t && x > t.x0 + dx && x < t.x1 + dx && y > t.y0 && y < t.y1)) return find(it.p);
    }
  } else if (!calm.matches) {
    let v = was.v;
    const glide = () => { if (drag || Math.abs(v) < 0.6 || !stage.hidden) return; move(-v); v *= 0.92; requestAnimationFrame(glide); };
    requestAnimationFrame(glide);
  }
};
heapEl.addEventListener("pointerup", lift);
heapEl.addEventListener("pointercancel", lift);
heapEl.addEventListener("wheel", (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) { e.preventDefault(); move(e.deltaX || e.deltaY); } }, { passive: false });
heapEl.addEventListener("keydown", (e) => {
  const by = { ArrowLeft: -0.3, ArrowRight: 0.3, Home: -99, End: 99 }[e.key];
  if (by) { e.preventDefault(); move(by * W); }
});

/* ---------------- yours ---------------- */
/* step: 0 wrapped, 1 ribbon off, 2 paper off, 3 open */
let cur = null, step = 0, shakes = 0, anim = null, loop = 0, last = 0, returnTo = null, back = null, file = null;
let sw = 0, sh = 0, R = 100, cx = 0, cy = 0, u = 200, baseY = 0, px = 0;
let wobble = -1, front = null, under = null, flock = [], swirl = 0, energy = 0, pos = { x: 0, y: 0, vx: 0, vy: 0 }, winding = false, keyTurn = 0.5;

const STORE = "officenoun.presents";
const opened = () => { try { const a = JSON.parse(localStorage.getItem(STORE)); return Array.isArray(a) ? a : []; } catch { return []; } };
const remember = (p) => { if (day.pretending) return; try { localStorage.setItem(STORE, JSON.stringify([...new Set([...opened(), keyOf(p)])].slice(-200))); } catch { /* it'll be wrapped again next time */ } };

/* the heap shuffles aside, then yours comes to the front */
function find(p, { instant = false, push = true } = {}) {
  closeList();
  $("spare").hidden = true;
  returnTo = returnTo || document.activeElement;
  const it = items.find((i) => !p.spare && keyOf(i.p) === keyOf(p));
  if (push && location.hash !== hashOf(p)) history.replaceState(null, "", hashOf(p));
  if (instant || calm.matches) { if (it) scroll = clamp(it.x - W / 2, minScroll, maxScroll); gone = it || null; drawHeap(); return show(p, null); }
  window.scrollTo(0, 0);
  const from = scroll, to = it ? clamp(it.x - W / 2, minScroll, maxScroll) : scroll, t0 = performance.now();
  partX = it ? it.x : scroll + W / 2;
  const shuffle = (now) => {
    const t = clamp((now - t0) / 560, 0, 1);
    scroll = from + (to - from) * ease(t); part = ease(t); gone = t > 0.95 ? it || null : null;
    drawHeap();
    if (t < 1) return requestAnimationFrame(shuffle);
    const r = heapEl.getBoundingClientRect();
    show(p, it ? { x: r.left + it.x - scroll, y: r.top + it.y, w: it.d.w } : { x: r.left + W / 2, y: r.bottom + 60, w: unit });
  };
  requestAnimationFrame(shuffle);
}

function show(p, from) {
  cur = p; shakes = 0; wobble = -1; anim = null; swirl = energy = 0; pos = { x: 0, y: 0, vx: 0, vy: 0 };
  stopTune(); winding = false;
  step = open && opened().includes(keyOf(p)) ? 3 : 0;
  stage.hidden = false; document.body.classList.add("opened");
  $("scene").inert = true; document.querySelector("footer").inert = true;
  $("whose").textContent = p.name;
  $("send").hidden = !p.spare;
  sizeStage();
  words(open ? "" : "shake it. tap it, or drag it about.");
  stage.scrollTop = 0;
  if (from && step < 3) {
    const r = obj.getBoundingClientRect();
    anim = { kind: "slide", t: 0, long: 620, from: { x: from.x - r.left, y: from.y - r.top, s: from.w / sizeOf(looks(p), u).w } };
  }
  $("whose").focus({ preventScroll: true });
  run();
}

function close() {
  if (stage.hidden) return;
  stage.hidden = true; document.body.classList.remove("opened");
  $("scene").inert = false; document.querySelector("footer").inert = false;
  stopTune(); winding = false; cancelAnimationFrame(loop); loop = 0; cur = null; gone = null;
  history.replaceState(null, "", location.pathname + location.search);
  if (returnTo?.isConnected) returnTo.focus({ preventScroll: true });
  returnTo = null;
  if (calm.matches) { part = 0; return drawHeap(); }
  const t0 = performance.now();
  const settle = (now) => { const t = clamp((now - t0) / 450, 0, 1); part = 1 - ease(t); drawHeap(); if (t < 1 && stage.hidden) requestAnimationFrame(settle); };
  part = 1; requestAnimationFrame(settle);
}

function sizeStage() {
  const d = dpr(), wide = matchMedia("(min-width: 980px) and (min-height: 600px)").matches;
  obj.style.height = "";
  if (!wide) obj.style.height = `${Math.round(clamp(innerHeight - (step === 3 ? 300 : 280), 330, Math.max(330, Math.min(720, obj.clientWidth * (step === 3 ? 1.22 : 1.14)))))}px`;
  sw = obj.clientWidth; sh = obj.clientHeight;
  obj.width = Math.round(sw * d); obj.height = Math.round(sh * d);
  R = Math.min(sw / 2.36, sh / 2.68);
  cx = sw / 2; cy = (sh - 2.66 * R) / 2 + 1.07 * R;
  const l = looks(cur), { w, h } = sizeOf(l, 100);
  u = 100 * Math.min((sw * 0.8) / w, (sh * 0.62) / h, 4.2);
  baseY = sh * 0.5 + sizeOf(l, u).h / 2;
  px = l.shape === "tube" ? sw * 0.4 : sw / 2;
  if (step === 3) globe();
}

/* the glass and everything that doesn't move, drawn once */
function globe() {
  const d = dpr(), [sheet, n] = sheetOf(cur);
  under = canvas(obj.width, obj.height); front = canvas(obj.width, obj.height);
  for (const [c, f] of [[under, (g) => globeBack(g, cur, cx, cy, R)], [front, (g) => globeFront(g, cur, sheet, n, cx, cy, R)]]) {
    const g = c.getContext("2d");
    g.setTransform(d, 0, 0, d, 0, 0);
    if (sheet) f(g);
  }
  if (!flock.length || flock.who !== keyOf(cur)) { flock = scatter(380, hash(keyOf(cur)), 0.25); flock.who = keyOf(cur); }
}

function words(line) {
  const h = hoursToGo();
  $("line").textContent = line;
  $("when").textContent = !open && line === SHAKES[5] ? toGo(h) : "";
  const done = step === 3;
  $("act").textContent = !open || done ? "shake it" : ["take the ribbon off", "tear the paper", "take the lid off"][step];
  $("act").className = done ? "main b2" : "main";
  $("wind").hidden = !done;
  $("wind").textContent = winding ? "stop the music" : "wind the music box";
  $("phone").hidden = !(done && window.DeviceMotionEvent && matchMedia("(pointer: coarse)").matches) || listening;
  $("take").hidden = open && !done;
  $("save").className = done ? "" : "b2";
  if (!$("take").hidden) ready();
  obj.setAttribute("aria-label", done ? `a snow globe. inside it, ${who(cur)}, as a Noun, standing in the snow. the name is on a brass plate.`
    : `a wrapped present, ${looks(cur).shape === "bicycle" ? "suspiciously bicycle shaped" : `${looks(cur).shape === "box" ? "a box" : looks(cur).shape === "flat" ? "a flat box" : looks(cur).shape === "tube" ? "a tube" : "a round one"}`}, with a tag that says ${who(cur)}.`);
}

/* the picture is made ahead of time, so the share sheet can open straight from the tap */
let making = 0;
async function ready() {
  const p = cur, openPicture = reallyOpen && step === 3, ticket = ++making;
  file = null;
  $("tell").href = composeUrl(p, openPicture);
  await document.fonts?.load(`700 40px Jost`, "a").catch(() => {});
  await document.fonts?.load(`500 40px Jost`, "a").catch(() => {});
  if (ticket !== making) return;
  const [sheet, n] = sheetOf(p);
  if (!sheet) return;
  const c = canvas(1080, 1350);
  picture(c, p, sheet, n, openPicture);
  c.toBlob((blob) => { if (blob && ticket === making) file = new File([blob], "there-was-one-for-me.png", { type: "image/png" }); }, "image/png");
}
$("save").addEventListener("click", async () => {
  if (!file) return words("still drawing it. give it a second.");
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text: `${$("tell").href.includes("not%20allowed") ? "there's one for me. i'm not allowed to open it." : "there was one for me."} ${address(cur)}` }); return; } catch (e) { if (e?.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
});

/* ---- shaking and unwrapping ---- */
function rattleIt() {
  rattle();
  if (!calm.matches) wobble = performance.now();
  words(SHAKES[shakes % SHAKES.length]);
  shakes++;
  run();
}
function advance() {
  if (anim || step >= 3) return;
  wobble = -1;
  const kind = ["ribbon", "tear", "lid"][step];
  if (kind === "lid") rattle(); else rustle(kind === "tear" ? 0.5 : 0.25);
  step++;
  if (step === 3) { remember(cur); flock = []; sizeStage(); if (!calm.matches) stir(0.6, -0.3, 0.7); }
  words(["it's a ribbon. it was.", "brown cardboard. it gets better.", "there you are."][step - 1]);
  if (!calm.matches) anim = { kind, t: 0, long: kind === "lid" ? 1100 : 750 };
  run();
}

/* send it all up. dx and dy are which way you shook. */
function stir(dx, dy, hard = 1) {
  if (step < 3 || !flock.length) return;
  if (calm.matches) { // no swirling: it just snows again, gently
    for (const f of flock) if (Math.random() < 0.6) { do { f.x = Math.random() * 1.8 - 0.9; f.y = -Math.random() * 0.9; } while (f.x * f.x + f.y * f.y > 0.88); f.vx = f.vy = 0; f.rest = false; }
    energy = 0; swirl = 0;
    return run();
  }
  swirl = clamp(swirl + (dx >= 0 ? 1 : -1) * (1.2 + Math.abs(dx) * 2.4) * hard, -7, 7);
  energy = Math.min(1.6, energy + 0.5 * hard);
  for (const f of flock) {
    if (f.rest && Math.random() > 0.55 + 0.45 * hard) continue;
    const k = (f.rest ? 1 : 0.35) * hard;
    f.vy += (-(0.25 + Math.random() * 1.7) + dy * 0.5) * k;
    f.vx += ((Math.random() - 0.5) * 1.8 + dx * 0.8) * k;
    if (f.rest) { f.y -= 0.02; f.rest = false; }
  }
  run();
}
function snow(dt, t) {
  let moving = 0;
  swirl *= Math.exp(-dt * 0.62); energy *= Math.exp(-dt * 0.9);
  const still = calm.matches;
  for (const f of flock) {
    if (f.rest) continue;
    moving++;
    const fall = 0.085 + 0.115 * f.w;
    const flutter = still ? 0 : Math.sin(t * 1.7 + f.p) * (0.035 + energy * 0.25);
    const follow = 1 - Math.exp((-dt * 2.6) / f.w);
    const turn = swirl * (0.35 + 0.6 * ((f.p * 7.3) % 1)), pull = Math.abs(swirl) * (f.x * f.x + f.y * f.y) * 0.42; // they don't all go round together, or all to the edge
    const ux = -turn * (f.y + 0.05) - f.x * pull + flutter;
    const uy = turn * f.x - f.y * pull + fall + (still ? 0 : Math.cos(t * 1.3 + f.p * 2) * energy * 0.22);
    f.vx += (ux - f.vx) * follow; f.vy += (uy - f.vy) * follow;
    f.x += f.vx * dt; f.y += f.vy * dt;
    const r = Math.hypot(f.x, f.y);
    if (r > 0.945) { // the glass
      const nx = f.x / r, ny = f.y / r, out = f.vx * nx + f.vy * ny;
      f.x = nx * 0.945; f.y = ny * 0.945;
      if (out > 0) { f.vx -= 1.2 * out * nx; f.vy -= 1.2 * out * ny; }
    }
    const ground = floorAt(f.x) - 0.02 + f.depth;
    if (f.y > ground) {
      f.y = ground;
      if (Math.abs(swirl) < 1.6) { f.rest = true; f.vx = f.vy = 0; } else f.vy = -Math.abs(f.vy) * 0.4;
    }
  }
  return moving;
}

/* ---- one loop, only while something's moving ---- */
function run() { if (!loop && cur) { last = performance.now(); loop = requestAnimationFrame(frame); } }
function frame(now) {
  loop = 0;
  if (!cur) return;
  const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
  last = now;
  let busy = false;
  if (anim) { anim.t = Math.min(1, anim.t + (dt * 1000) / anim.long); busy = true; }
  if (wobble >= 0) { if (now - wobble > 900) wobble = -1; busy = true; }
  if (step === 3) {
    if (!drag2) { // the globe springs back
      pos.vx += (-pos.x * 190 - pos.vx * 13) * dt; pos.vy += (-pos.y * 190 - pos.vy * 13) * dt;
      pos.x += pos.vx * dt; pos.y += pos.vy * dt;
    }
    if (Math.abs(pos.x) + Math.abs(pos.y) > 0.3 || Math.abs(pos.vx) > 3) busy = true;
    if (snow(dt, now / 1000)) busy = true;
    if (winding && !calm.matches) keyTurn += dt * 3.4;
    if (winding) busy = true;
  }
  draw(now);
  if (anim && anim.t >= 1) anim = null;
  if (busy) loop = requestAnimationFrame(frame);
}

function drawGlobe(g, d) {
  const ox = Math.round(pos.x * d), oy = Math.round(pos.y * d);
  g.setTransform(1, 0, 0, 1, ox, oy);
  g.drawImage(under, 0, 0);
  g.setTransform(d, 0, 0, d, ox, oy);
  flakes(g, flock, cx, cy, R);
  g.setTransform(1, 0, 0, 1, ox, oy);
  g.drawImage(front, 0, 0);
  g.setTransform(d, 0, 0, d, ox, oy);
  musicKey(g, cx, cy, R, keyTurn);
}

function bigTag(g, l, x, y) {
  const t = tagPoint(l, u), { h } = sizeOf(l, u);
  let size = clamp(sw * 0.075, 24, 40);
  g.font = `700 ${size}px ${FONT}`;
  const max = sw * 0.82;
  while (g.measureText(cur.name).width > max && size > 16) g.font = `700 ${(size -= 1)}px ${FONT}`;
  const w = Math.min(max, g.measureText(cur.name).width) + size * 1.9;
  const hx = x + t.x, hy = y + t.y;
  const tx = clamp(hx + 8, 10, sw - w - 10), ty = clamp(hy + h * 0.45, 30, sh - 30);
  g.strokeStyle = "#fbf8f0"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(hx - 18, (hy + ty) / 2, tx + size * 0.55, ty); g.stroke();
  tag(g, tx, ty, cur.name, { size, max, angle: 0.03 });
}

function draw(now) {
  const d = dpr(), g = obj.getContext("2d"), l = looks(cur);
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, obj.width, obj.height);
  g.setTransform(d, 0, 0, d, 0, 0);
  const t = anim ? anim.t : 1;
  const shadow = () => { g.fillStyle = "rgba(2,5,20,.6)"; g.beginPath(); g.ellipse(px, baseY, sizeOf(l, u).w * 0.6, sizeOf(l, u).h * 0.07 + 6, 0, 0, Math.PI * 2); g.fill(); };
  const at = (x, y, a, s, f) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); f(); g.restore(); };

  if (step === 3) {
    if (anim?.kind === "lid" && t < 1) {
      const e = ease(t);
      g.globalAlpha = 1 - clamp((t - 0.45) * 2.2, 0, 1);
      present(g, l, px, baseY + e * sh * 0.34, u, { bare: true, plain: true, lidless: true });
      lid(g, l, t);
      g.globalAlpha = 1;
      const s = 0.3 + 0.7 * ease(clamp((t - 0.1) / 0.9, 0, 1)), from = baseY - sizeOf(l, u).h * 0.55;
      g.save();
      g.translate(px + (cx - px) * e, from + (cy - from) * e); g.scale(s, s); g.translate(-cx, -cy);
      g.globalAlpha = clamp(t * 4, 0, 1);
      g.drawImage(under, 0, 0, sw, sh); flakes(g, flock, cx, cy, R); g.drawImage(front, 0, 0, sw, sh); musicKey(g, cx, cy, R, keyTurn);
      g.restore();
      return;
    }
    return drawGlobe(g, d);
  }

  if (anim?.kind === "slide") {
    const e = ease(t), f = anim.from, x = f.x + (px - f.x) * e, y = f.y + (baseY - f.y) * e, s = f.s + (1 - f.s) * e;
    at(x, y, (1 - e) * l.tilt * 3, s, () => present(g, l, 0, 0, u));
    if (t > 0.8) { g.globalAlpha = (t - 0.8) * 5; bigTag(g, l, px, baseY); g.globalAlpha = 1; }
    return;
  }
  shadow();
  let a = 0, dx = 0, hop = 0;
  if (wobble >= 0) { const w = (now - wobble) / 900, k = (1 - w) ** 2; a = Math.sin(w * 34) * 0.085 * k; dx = Math.sin(w * 34 + 1) * 10 * k; hop = -Math.abs(Math.sin(w * 17)) * 14 * k; }
  dx += px2;
  if (step === 0) {
    at(px + dx, baseY + hop, a, 1, () => present(g, l, 0, 0, u));
    bigTag(g, l, px + dx * 0.6, baseY + hop * 0.5);
  } else if (step === 1) {
    present(g, l, px, baseY, u, { bare: true });
    if (anim?.kind === "ribbon") ribbons(g, l, t);
    bigTag(g, l, px, baseY);
  } else {
    present(g, l, px, baseY, u, { bare: true, plain: true });
    if (anim?.kind === "tear") paper(g, l, t);
    bigTag(g, l, px, baseY);
  }
}

/* the ribbon comes off in pieces */
function ribbons(g, l, t) {
  const { w, h } = sizeOf(l, u), r = random(7);
  g.strokeStyle = l.ribbon; g.lineCap = "round"; g.globalAlpha = 1 - t * t;
  for (let i = 0; i < 9; i++) {
    const d = i % 2 ? 1 : -1, x = px + d * (r() * w * 0.2 + t * w * (0.3 + r() * 0.5)), y = baseY - h * (0.3 + r() * 0.7) - Math.sin(t * Math.PI * 0.75) * h * (0.2 + r() * 0.5) + t * t * h * 0.9;
    const s = 24 + r() * 36, a = r() * 6 + t * 7 * d;
    g.lineWidth = 11 + r() * 8;
    g.save(); g.translate(x, y); g.rotate(a); g.lineCap = "butt"; g.beginPath(); g.moveTo(-s, 0); g.bezierCurveTo(-s * 0.4, -s * 0.55, s * 0.4, s * 0.55, s, 0); g.stroke();
    g.strokeStyle = "rgba(11,18,54,.22)"; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(s * 0.3, s * 0.3, s * 0.6, s * 0.35, s, 0); g.stroke(); g.strokeStyle = l.ribbon; g.restore();
  }
  g.globalAlpha = 1;
}
/* the paper tears down the middle and both halves fall away */
function paper(g, l, t) {
  const { w, h, k } = sizeOf(l, u), e = t * t;
  const jag = [];
  for (let i = 0; i <= 12; i++) jag.push([px + ((i % 2 ? 1 : -1) * w) / 22 + Math.sin(i * 2.1) * w * 0.03, baseY - h - 30 * k + (i / 12) * (h + 60 * k)]);
  for (const side of [-1, 1]) {
    g.save();
    g.globalAlpha = 1 - clamp((t - 0.55) * 2.2, 0, 1);
    g.translate(px + side * (w * 0.5 + e * w * 0.45 + t * w * 0.12), baseY + e * h * 0.5); g.rotate(side * e * 1.1); g.translate(-(px + side * w * 0.5), -baseY);
    g.beginPath();
    g.moveTo(px + side * w * 1.4, jag[0][1]);
    for (const [x, y] of jag) g.lineTo(x, y);
    g.lineTo(px + side * w * 1.4, jag[12][1]); g.closePath(); g.clip();
    present(g, l, px, baseY, u, { bare: true });
    g.beginPath(); g.rect(px - w / 2, baseY - h, w, h); g.clip();
    g.beginPath(); jag.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.strokeStyle = "#fbf8f0"; g.lineWidth = 7; g.stroke();
    g.restore();
  }
}
function lid(g, l, t) {
  const { w, h, k } = sizeOf(l, u), e = ease(t);
  if (l.shape === "bicycle") return;
  g.save(); g.translate(px - e * w * 0.7, baseY - h - e * h * 0.9 - 6); g.rotate(-e * 1.5);
  g.fillStyle = "#a87a48";
  if (l.shape === "box" || l.shape === "flat") {
    const f = w - 12 * k, s = 16 * k, t = 17 * k, x = -w / 2;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + s, -t); g.lineTo(x + w, -t); g.lineTo(x + f, 0); g.fillStyle = "#c99a5f"; g.fill();
    g.fillStyle = "#a87a48"; g.fillRect(x, 0, f, 12 * k);
    g.beginPath(); g.moveTo(x + f, 0); g.lineTo(x + w, -t); g.lineTo(x + w, -t + 12 * k); g.lineTo(x + f, 12 * k); g.fillStyle = "#8a6137"; g.fill();
    g.fillStyle = "rgba(255,238,203,.55)"; g.beginPath(); g.moveTo(x + f * 0.4, 0); g.lineTo(x + f * 0.4 + s, -t); g.lineTo(x + f * 0.58 + s, -t); g.lineTo(x + f * 0.58, 0); g.fill();
  }
  else { g.beginPath(); g.ellipse(0, 8 * k, w / 2 + 4 * k, (l.shape === "tube" ? 9 : 15) * k, 0, 0, Math.PI * 2); g.fill(); }
  g.restore();
}

/* ---- hands ---- */
let drag2 = null, px2 = 0;
obj.addEventListener("pointerdown", (e) => {
  if (e.button > 0 || !cur) return;
  drag2 = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, far: 0, since: 0, id: e.pointerId };
  try { obj.setPointerCapture(e.pointerId); } catch { /* fine */ }
});
obj.addEventListener("pointermove", (e) => {
  if (!drag2 || e.pointerId !== drag2.id) return;
  const dx = e.clientX - drag2.lx, dy = e.clientY - drag2.ly;
  drag2.lx = e.clientX; drag2.ly = e.clientY;
  drag2.far = Math.max(drag2.far, Math.hypot(e.clientX - drag2.x, e.clientY - drag2.y));
  drag2.since += Math.hypot(dx, dy);
  if (step === 3) {
    if (!calm.matches) { pos.x = clamp(e.clientX - drag2.x, -R * 0.3, R * 0.3); pos.y = clamp(e.clientY - drag2.y, -R * 0.22, R * 0.22); pos.vx = pos.vy = 0; }
    if (drag2.since > (calm.matches ? 160 : 34)) { stir(clamp(dx / 14, -1.6, 1.6), clamp(dy / 14, -1.6, 1.6), clamp(drag2.since / 90, 0.3, 0.7)); drag2.since = 0; }
    run();
  } else if (!open) {
    if (!calm.matches) px2 = clamp((e.clientX - drag2.x) * 0.35, -36, 36);
    if (drag2.since > 150) { drag2.since = 0; rattleIt(); } else run();
  }
});
const let_go = (e) => {
  if (!drag2 || e.pointerId !== drag2.id) return;
  const was = drag2; drag2 = null;
  if (px2) { px2 = 0; run(); }
  if (step === 3) { run(); if (e.type === "pointerup" && was.far < 10) { pos.vx = (Math.random() - 0.5) * R * 6; stir(Math.random() - 0.5, -0.4, 0.8); } return; }
  if (e.type !== "pointerup" || was.far >= 10) return;
  if (open) advance(); else rattleIt();
};
obj.addEventListener("pointerup", let_go);
obj.addEventListener("pointercancel", let_go);
function press(dx = Math.random() < 0.5 ? -1 : 1) {
  if (step === 3) { if (!calm.matches) pos.vx = dx * R * 5; stir(dx * 0.8, -0.3, 1); words("there you are."); }
  else if (open) advance();
  else rattleIt();
}
obj.addEventListener("keydown", (e) => {
  const dx = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 0.3, ArrowDown: -0.3, Enter: 1, " ": -1 }[e.key];
  if (dx) { e.preventDefault(); press(dx); }
});
$("act").addEventListener("click", () => press());
$("wind").addEventListener("click", () => {
  if (winding) { stopTune(); winding = false; }
  else winding = playTune(() => { winding = false; if (cur) words($("line").textContent); }) > 0;
  words($("line").textContent);
  run();
});

let listening = false, lastG = null, lastShake = 0;
function motion(e) {
  const a = e.accelerationIncludingGravity;
  if (!a || a.x == null) return;
  if (lastG && step === 3 && cur) {
    const dx = a.x - lastG.x, dy = a.y - lastG.y, dz = a.z - lastG.z, hard = Math.hypot(dx, dy, dz);
    if (hard > 6 && performance.now() - lastShake > 110) { lastShake = performance.now(); stir(clamp(dx / 9, -1.6, 1.6), clamp(-dy / 9, -1.6, 1.6), clamp(hard / 24, 0.3, 1)); }
  }
  lastG = { x: a.x, y: a.y, z: a.z };
}
$("phone").addEventListener("click", async () => {
  try {
    const ask = window.DeviceMotionEvent?.requestPermission;
    if (ask && (await ask.call(window.DeviceMotionEvent)) !== "granted") return words("the phone said no. your finger still works.");
  } catch { return words("the phone said no. your finger still works."); }
  addEventListener("devicemotion", motion);
  listening = true;
  words("go on. shake the phone.");
});

$("back").addEventListener("click", close);
addEventListener("keydown", (e) => { if (e.key === "Escape" && !stage.hidden) close(); });

/* ---------------- find yours ---------------- */
let shown = [], on = -1;
function closeList() { hits.hidden = true; q.setAttribute("aria-expanded", "false"); q.removeAttribute("aria-activedescendant"); on = -1; }
function options() {
  const rows = shown.map((p, i) => {
    const li = document.createElement("li"), a = document.createElement("span"), b = document.createElement("span");
    li.id = `hit${i}`; li.role = "option"; li.setAttribute("aria-selected", i === on);
    a.textContent = p.name; b.textContent = p.n ? `no. ${p.n}` : "";
    li.append(a, b);
    li.addEventListener("pointerdown", (e) => e.preventDefault());
    li.addEventListener("click", () => find(p));
    return li;
  });
  const none = document.createElement("li");
  none.id = `hit${shown.length}`; none.role = "option"; none.className = "none"; none.setAttribute("aria-selected", on === shown.length);
  none.textContent = shown.length ? "none of these. a spare, please." : "not on the list? there's a spare.";
  none.addEventListener("pointerdown", (e) => e.preventDefault());
  none.addEventListener("click", askSpare);
  hits.replaceChildren(...rows, none);
  hits.hidden = false; q.setAttribute("aria-expanded", "true");
  if (on >= 0) { q.setAttribute("aria-activedescendant", `hit${on}`); hits.children[on]?.scrollIntoView({ block: "nearest" }); } else q.removeAttribute("aria-activedescendant");
}
function look() {
  $("spare").hidden = true;
  if (!q.value.trim()) { closeList(); $("said").textContent = ""; return; }
  shown = match(q.value, people); on = shown.length ? 0 : -1;
  options();
  $("said").textContent = shown.length ? `${shown.length === 1 ? "1 name" : `${shown.length} names`}. arrows to choose, enter to pick.` : "we haven't got that name down. press enter for a spare.";
}
function askSpare() {
  const typed = q.value.trim();
  closeList();
  $("spare").hidden = false;
  $("tagname").value = checkName(typed.replace(/^#?\d+$/, "")).name;
  $("sparemsg").textContent = "";
  $("tagname").focus();
}
q.addEventListener("input", (e) => { if (!e.isComposing) look(); });
q.addEventListener("compositionend", look);
q.addEventListener("focus", () => { if (q.value.trim()) look(); });
q.addEventListener("blur", closeList);
q.addEventListener("keydown", (e) => {
  if (e.isComposing || e.keyCode === 229) return;
  if ((e.key === "ArrowDown" || e.key === "ArrowUp") && !hits.hidden) {
    e.preventDefault();
    const n = shown.length + 1;
    on = (on + (e.key === "ArrowDown" ? 1 : -1) + n) % n;
    options();
  } else if (e.key === "Escape") { closeList(); e.stopPropagation(); }
});
$("find").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!q.value.trim()) return q.focus();
  if (hits.hidden) { shown = match(q.value, people); on = shown.length ? 0 : -1; }
  if (on >= 0 && on < shown.length) find(shown[on]);
  else askSpare();
});
$("spareform").addEventListener("submit", (e) => {
  e.preventDefault();
  const { name, why } = checkName($("tagname").value);
  $("sparemsg").textContent = why;
  $("tagname").setAttribute("aria-invalid", Boolean(why));
  if (why) return $("tagname").focus();
  returnTo = q;
  find(spare(name));
});

/* ---------------- start ---------------- */
function fromAddress(instant) {
  const p = fromHash(location.hash, people);
  if (p) find(p, { instant, push: false }); else close();
}
let again = 0;
addEventListener("resize", () => {
  clearTimeout(again);
  again = setTimeout(() => {
    const w = scene.clientWidth, h = scene.clientHeight;
    if (w !== W || h !== H) layout();
    if (cur && (obj.clientWidth !== sw || (matchMedia("(min-width: 980px)").matches && obj.clientHeight !== sh))) { sizeStage(); run(); }
  }, 150);
});
calm.addEventListener?.("change", () => drawLights(performance.now()));

(async () => {
  try {
    const r = await fetch("people.json");
    if (!r.ok) throw new Error(r.status);
    const data = await r.json();
    people = data.people.filter((p) => p && typeof p.name === "string" && Number.isInteger(p.i));
    cols = data.cols || 20;
  } catch { $("sub").textContent = "the list didn't load. there's still a spare."; }
  $("find").hidden = false;
  [sheets.nouns, sheets.spares, sheets.sleepers] = await Promise.all([nouns, spares, sleepers]);
  await Promise.race([Promise.all([document.fonts?.load("700 16px Jost"), document.fonts?.load("500 16px Jost")]), new Promise((r) => setTimeout(r, 1500))]).catch(() => {});
  layout();
  $("hint").hidden = !items.length;
  requestAnimationFrame(breathe);
  addEventListener("hashchange", () => fromAddress(false));
  if (location.hash) fromAddress(true);
})();
