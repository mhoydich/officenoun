import * as R from "./rules.js";
import { drawWall, nearest, INK } from "./wall.js";
import { picture, label } from "./picture.js";

const $ = (id) => document.getElementById(id), pen = $("pen"), wall = $("wall");
const early = /[?&]early=1(&|$)/.test(location.search) && Date.now() < R.OPENS;
let W = 0, H = 0, dpr = 1, A = null, B = null;       /* the sheet, and the two dots */
let points = [], stroke = null, line = "";           /* the hand's points [x 0..1, height], and what was kept */
let lines = [], madeUp = false, mine = -1, hot = -1;

/* ---- the sheet ---- */
function size(canvas) {
  dpr = Math.min(3, window.devicePixelRatio || 1);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const c = canvas.getContext("2d"); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  return [c, w, h];
}
const at = (p) => [A.x + p[0] * (B.x - A.x), A.y - p[1] * (B.x - A.x)];
function draw() {
  const [c, w, h] = size(pen);
  W = w; H = h;
  const inset = Math.max(30, w * .09);
  A = { x: inset, y: h * .5 }; B = { x: w - inset, y: h * .5 };
  c.fillStyle = INK;
  for (const d of [A, B]) { c.beginPath(); c.arc(d.x, d.y, 5.5, 0, 7); c.fill(); }
  if (points.length > 1) {
    c.strokeStyle = INK; c.lineWidth = 2.4; c.lineJoin = c.lineCap = "round"; c.beginPath();
    points.forEach((p, i) => { const [x, y] = at(p); i ? c.lineTo(x, y) : c.moveTo(x, y); });
    c.stroke();
  }
}
const say = (text) => { $("told").textContent = text; };
function clear(why = "") {
  stroke = null; points = []; line = "";
  stopKeys();
  document.body.dataset.state = "draw"; $("after").hidden = true;
  say(why); draw();
}
const BACK = "one line, left to right.";

/* one more bit of line. false if it was thrown out */
function add(x, y) {
  const width = B.x - A.x, u = (x - A.x) / width, v = (A.y - y) / width, last = points[points.length - 1];
  if (u < last[0] - .03) { clear(BACK); return false; }
  if (u > last[0]) points.push([u, v]);
  if (u >= 1) finish(); else draw();
  return true;
}
function finish() {
  const last = points[points.length - 1];
  if (last[0] < 1 - R.NEAR / 2) return clear(BACK);
  const heights = R.sample(points), packed = R.pack(heights), why = R.wrong(R.unpack(packed));
  if (why === "ruler") return clear("that came out ruler straight. we can do that. try by hand.");
  if (why === "end") return clear("finish on the right dot.");
  if (why) return clear("too big a jump. one line, left to right.");
  stroke = null; stopKeys(); line = packed;
  if (points[points.length - 1][0] > 1) points[points.length - 1] = [1, heights[R.N - 1]];
  draw();
  const s = R.score(R.unpack(line));
  document.body.dataset.state = "scored"; say("");
  $("score").textContent = `yours is ${R.shown(s)}% straight.`; $("verdict").textContent = R.verdict(s);
  $("after").hidden = false; $("hang").focus({ preventScroll: true });
}
const spot = (e) => { const r = pen.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
let finger = "finger on glass";
pen.addEventListener("pointerdown", (e) => {
  if (document.body.dataset.state !== "draw" || stroke !== null || !e.isPrimary) return;
  e.preventDefault();
  const [x, y] = spot(e);
  if (Math.hypot(x - A.x, y - A.y) > 34) return clear("start on the left dot.");
  finger = e.pointerType === "mouse" ? "mouse on desk" : e.pointerType === "pen" ? "pen on glass" : "finger on glass";
  clear(); stroke = e.pointerId; points = [[(x - A.x) / (B.x - A.x), (A.y - y) / (B.x - A.x)]];
  try { pen.setPointerCapture(e.pointerId); } catch {}
});
pen.addEventListener("pointermove", (e) => {
  if (e.pointerId !== stroke) return;
  for (const one of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) if (!add(...spot(one)) || stroke === null) break;
});
const lift = (e) => { if (e.pointerId === stroke) { stroke = null; finish(); } };
pen.addEventListener("pointerup", lift);
pen.addEventListener("pointercancel", (e) => { if (e.pointerId === stroke) clear(BACK); });

/* ---- the arrows: the pen goes along by itself, up and down are yours ---- */
let timer = 0; const held = new Set();
function stopKeys() { clearInterval(timer); timer = 0; held.clear(); }
pen.addEventListener("keydown", (e) => {
  if (document.body.dataset.state !== "draw") return;
  if ((e.key === "Enter" || e.key === " ") && !timer) {
    e.preventDefault(); clear(); finger = "arrow keys";
    points = [[0, 0]]; let u = 0, v = 0, then = performance.now();
    say("off it goes.");
    timer = setInterval(() => {
      const now = performance.now(), dt = Math.min(.1, (now - then) / 1000); then = now;
      u += dt / 9; v += ((held.has("ArrowUp") ? 1 : 0) - (held.has("ArrowDown") ? 1 : 0)) * dt * .06;
      add(...at([u, v]));
    }, 33);
  }
  if (e.key === "ArrowUp" || e.key === "ArrowDown") { e.preventDefault(); held.add(e.key); }
  if (e.key === "Escape" && timer) clear();
});
pen.addEventListener("keyup", (e) => held.delete(e.key));
pen.addEventListener("blur", () => { if (timer) clear(BACK); });
$("again").addEventListener("click", () => { clear(); pen.focus({ preventScroll: true }); });

/* ---- the wall ---- */
async function fetched() {
  let kept = [], fresh = [];
  try { const r = await fetch("straight-line.json"); if (r.ok) kept = (await r.json()).lines; } catch {}
  try { const r = await fetch(`${R.API}?to=${encodeURIComponent(R.ROOM)}&since=0`, { signal: AbortSignal.timeout(7000) }); if (r.ok) fresh = R.read(await r.json()); } catch {}
  const all = R.merge(kept, fresh);
  madeUp = early && !all.length;
  return madeUp ? R.madeUp(213) : all;
}
function paint() {
  const [c, w, h] = size(wall);
  drawWall(c, lines, w, h, { red: mine, hot });
}
const tell = (i) => `number ${i + 1}. ${R.shown(R.score(R.unpack(lines[i])))}% straight.`;
function point(i) {
  if (i === hot) return;
  hot = i; paint();
  $("which").textContent = i < 0 ? "touch a line." : tell(i);
}
const under = (e) => { const r = wall.getBoundingClientRect(); return nearest(lines, r.width, r.height, e.clientX - r.left, e.clientY - r.top); };
for (const type of ["pointermove", "pointerdown"]) wall.addEventListener(type, (e) => point(under(e)));
wall.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") point(-1); });
wall.addEventListener("keydown", (e) => {
  const by = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
  if (!by) return;
  e.preventDefault(); point(Math.max(0, Math.min(lines.length - 1, (hot < 0 ? Math.max(mine, 0) : hot) + by)));
});

async function hang() {
  if (!line) return;
  let last = 0;
  try { last = +localStorage.getItem("straight-line-hung") || 0; } catch {}
  if (Date.now() - last < 60000) { $("verdict").textContent = "one a minute. it'll keep."; return; }
  $("hang").disabled = true;
  lines = await fetched();
  let note = "";
  if (!early) {
    try {
      const r = await fetch(R.API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(R.note(line)) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.ok === false) throw new Error("no");
      try { localStorage.setItem("straight-line-hung", Date.now()); } catch {}
    } catch { note = "the wall didn't take it. try again in a minute. this is how it'd look."; }
  } else note = "it isn't january yet, so this one stays on your screen.";
  lines = R.merge(lines, [line]); mine = lines.indexOf(line); hot = -1;
  $("hang").disabled = false;
  $("desk").hidden = true; $("gallery").hidden = false; document.body.dataset.state = "hung";
  $("yours").textContent = `number ${mine + 1}`;
  $("count").textContent = `yours is the red one.${madeUp ? " the others are made up, until somebody draws." : ""}`;
  $("said").textContent = note;
  $("tally").textContent = R.tally(lines.length);
  ready = null; make().then((f) => { ready = f; });
  paint(); window.scrollTo(0, 0); $("yours").focus({ preventScroll: true });
}
$("hang").addEventListener("click", hang);

/* the picture: made as soon as it's hung, so that saving is one tap */
let ready = null;
async function make() {
  try { await document.fonts.load("500 30px Jost"); } catch {}
  const canvas = picture(lines[mine], label(mine + 1, finger, new Date()));
  return new Promise((done) => canvas.toBlob((b) => done(b && new File([b], `straight-line-${mine + 1}.png`, { type: "image/png" })), "image/png"));
}
$("save").addEventListener("click", async () => {
  const file = ready || (ready = await make());
  if (!file) { $("said").textContent = "the picture didn't come out. try again."; return; }
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(file); a.download = file.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  $("said").textContent = "saved.";
});
$("back").addEventListener("click", () => { $("gallery").hidden = true; $("desk").hidden = false; mine = hot = -1; clear(); pen.focus(); });

let wide = 0, tall = 0;
addEventListener("resize", () => {
  if (document.body.dataset.state === "hung") return paint();
  const r = pen.getBoundingClientRect();
  /* a line half drawn on one size of sheet isn't the same line on another */
  if (stroke !== null || timer) { if (r.width !== wide) clear(BACK); return; }
  draw(); wide = r.width; tall = r.height;
});
addEventListener("keydown", () => document.documentElement.classList.add("keys"), { once: true });
/* Someone may leave this tab open for more than one night. */
(function openSheet() {
  const d = document.documentElement;
  if (d.classList.contains("early")) {
    const left = R.OPENS - Date.now();
    if (left > 0) return setTimeout(openSheet, Math.min(left, 86400000));
    d.classList.remove("early");
  }
  draw(); wide = pen.clientWidth; tall = pen.clientHeight;
})();
