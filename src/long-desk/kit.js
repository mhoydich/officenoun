/* Small tools for the long desk: elements, pixel pictures, a chunky canvas, and sounds. CC0. */
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const store = {
  get(k, where = "localStorage") { try { return window[where].getItem(k); } catch { return null; } },
  set(k, v, where = "localStorage") { try { window[where].setItem(k, v); } catch { /* storage is off, so nothing's remembered */ } },
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* the same numbers on everybody's screen, so everybody sees the same mess */
const dice = (hit, salt = 0) => { let s = (Math.round(hit.x * 1e4) * 73856093 ^ Math.round(hit.y * 1e4) * 19349663 ^ (hit.hue + 1) * 83492791 ^ salt) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const go = (node, frames, o) => node.animate(frames, { fill: "both", ...o }).finished.then(() => true, () => false);

/* ---- pictures drawn from letters ---- */
const INK = { k: "#17171b", w: "#fffaf0", p: "#f7f3e9", g: "#c9cbd6", G: "#8f93a3", y: "#ffc110", o: "#d98a00", r: "#e9265c", R: "#a8123d", b: "#5648ed", B: "#3a2fb0", t: "#34ac80", T: "#1f7a59", n: "#7e3e29", c: "#ffe7a0", m: "#e8d8b4" };
function pixels(rows, ctx, ox = 0, oy = 0) { rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = INK[row[x]]; if (c) { ctx.fillStyle = c; ctx.fillRect(ox + x, oy + y, 1, 1); } } }); }
function picture(rows, cls = "px") { const c = el("canvas", cls); c.width = Math.max(...rows.map((r) => r.length)); c.height = rows.length; pixels(rows, c.getContext("2d")); return c; }

const ART = {
  lamp: [
    "....kkkkkkk.....", "...kyyccyyyk....", "..kyyccyyyyyk...", "..kyyyyyyyook...", ".kkkkkkkkkkkkk..", "....cckkcc.k....",
    "......kk...k....", "......kk...y....", "......kk........", "......kk........", "....kkkkkk......", "...koooooook....", "..kkkkkkkkkk...."
  ],
  coffee: [
    "....G....G......","...G....G.......","....G....G......","................","..kkkkkkkkkk....","..knnnnnnnnk....",
    "..kwwwwwwwgkkkk.","..kwwwwwwwgk..k.","..kwwwwwwwgk..k.","..kwwwwwwwgkkk..","..kgggggggkk....","...kkkkkkkk.....",".kkkkkkkkkkkkk.."
  ],
  bell: [
    "................",
    ".......kk.......",
    "......kyyk......",
    ".......kk.......",
    ".....kkkkkk.....",
    "...kkyyyyyykk...",
    "..kyywwyyyyyok..",
    ".kyywyyyyyyyook.",
    ".kywyyyyyyyyook.",
    "kyywyyyyyyyyyook",
    "kyyyyyyyyyyyyook",
    "kkkkkkkkkkkkkkkk",
    ".kGGGGGGGGGGGGk.",
    "kkkkkkkkkkkkkkkk",
    "................",
  ],
  plane: [
    "................",
    "..............kk",
    "...........kkkwk",
    "........kkkwwwk.",
    ".....kkkwwwwgwk.",
    "..kkkwwwwwgGwk..",
    "kkwwwwwwggGwwk..",
    "kkwwwwggGGwwk...",
    "..kkwgGGkwwwk...",
    "....kGGkwwwk....",
    "....kGkkkwwk....",
    "....kGk..kk.....",
    "....kk..........",
    "................",
  ],
  punch: [
    "..........kkkk..",
    "......kkkkrrrk..",
    "..kkkkrrrrrrrk..",
    ".krrrrwwrrrkkk..",
    ".kRRRRRRkkkGk...",
    ".kkkkkkk.kGk....",
    "...kGk..kGk.....",
    "...kGk..kGk.....",
    ".kkkkkkkkkkkkkk.",
    ".krrwrrrrwrrrrk.",
    ".kRRRRRRRRRRRRk.",
    ".kkkkkkkkkkkkkk.",
    "..y..w..b..y....",
    "....r..w...t..w.",
  ],
  copier: [
    "..kkkkkkkkkkk...",
    "..kwwwwwwwwwwk..",
    "..kwkkkwkkwwwk..",
    ".kkkkkkkkkkkkkk.",
    ".kggggggggggggk.",
    ".kgttttttttgrgk.",
    ".kgkkkkkkkkgygk.",
    ".kggggggggggggk.",
    ".kGGGGGGGGGGGGk.",
    ".kGkkkkkkkkkkGk.",
    ".kGkwwwwwwwwkGk.",
    ".kkkwkkwkkkwkkk.",
    "...kwwwwwwwwk...",
    "...kkkkkkkkkk...",
  ],
  stamp: [
    "......kkkk......",
    ".....kbbbbk.....",
    ".....kbwbBk.....",
    ".....kbbbBk.....",
    "......kbBk......",
    "......kbBk......",
    ".....kbbbBk.....",
    "...kkbbbbbBkk...",
    "..kbbbbbbbbbBk..",
    "..kkkkkkkkkkkk..",
    "..kmmmmmmmmmmk..",
    "..krrrrrrrrrrk..",
    "..kkkkkkkkkkkk..",
    "................",
  ],
  lights: [
    "....kkkkkkkk....",
    "....kwwwwwwk....",
    "....kwwGGwwk....",
    "....kwkkkkwk....",
    "....kwkyykwk....",
    "....kwkyykwk....",
    "....kwkyykwk....",
    "....kwkookwk....",
    "....kwkppkwk....",
    "....kwkggkwk....",
    "....kwkkkkwk....",
    "....kwwGGwwk....",
    "....kwwwwwwk....",
    "....kkkkkkkk....",
  ],
  soundOn: [
    ".....k....k...",
    "....kk.....k..",
    "...kwk..k..k..",
    "kkkwwk...k..k.",
    "kwwwwk...k..k.",
    "kwwwwk...k..k.",
    "kkkwwk...k..k.",
    "...kwk..k..k..",
    "....kk.....k..",
    ".....k....k...",
  ],
  stampsOn: [
    "....kkkk......",
    "....kwwk......",
    "....kwwk......",
    "...kkwwkk.....",
    "..kwwwwwwk....",
    "..kkkkkkkk....",
    "..krrrrrrk....",
    "..kkkkkkkk....",
    "..............",
    ".yyyyyyyyyyyy.",
  ],
  stampsOff: [
    "....kkkk......",
    "....kwwk......",
    "....kwwk......",
    "...kkwwkkk...k",
    "..kwwwwwwkk.k.",
    "..kkkkkkkk.k..",
    "..krrrrrrkk.k.",
    "..kkkkkkkk...k",
    "..............",
    "..............",
  ],
  away: [
    "..............",
    "...kkkkkkkk...",
    "...kwwwwwwk...",
    "...kwwwwwwk...",
    "kkkkwwwwwwkkkk",
    ".kwwwwwwwwwwk.",
    "..kwwwwwwwwk..",
    "...kwwwwwwk...",
    "....kwwwwk....",
    ".....kkkk.....",
  ],
  back: [
    ".....kkkk.....",
    "....kwwwwk....",
    "...kwwwwwwk...",
    "..kwwwwwwwwk..",
    ".kwwwwwwwwwwk.",
    "kkkkwwwwwwkkkk",
    "...kwwwwwwk...",
    "...kwwwwwwk...",
    "...kkkkkkkk...",
    "..............",
  ],
  undo: [
    "................",
    ".....kk.........",
    "....kwk.........",
    "...kwwkkkkkk....",
    "..kwwwwwwwwwk...",
    "...kwwkkkkwwwk..",
    "....kwk...kwwk..",
    ".....kk...kwwk..",
    "..........kwwk..",
    "....kkkkkkwwwk..",
    "....kwwwwwwwk...",
    "....kkkkkkkk....",
    "................",
    "................",
  ],
  soundOff: [
    ".....k........",
    "....kk........",
    "...kwk........",
    "kkkwwk..k...k.",
    "kwwwwk...k.k..",
    "kwwwwk....k...",
    "kkkwwk...k.k..",
    "...kwk..k...k.",
    "....kk........",
    ".....k........",
  ],
};

/* the point on the speech bubble. one side of it sits on the bubble's edge and opens it up */
const TAILS = { side: ["...kw", "..kww", ".kwww", "kkkkw"], down: ["kwwwk", ".kwwk", "..kwk", "...kk"] };

/* ---- one canvas with fat pixels. it only runs while something's moving ---- */
class Chunky {
  constructor(layer, fat = 4) { this.fat = fat; this.jobs = new Set(); this.c = el("canvas", "chunky"); this.g = this.c.getContext("2d"); layer.append(this.c); this.raf = 0; }
  size(w, h) { this.w = Math.ceil(w / this.fat); this.h = Math.ceil(h / this.fat); this.c.width = this.w; this.c.height = this.h; this.c.style.width = this.w * this.fat + "px"; this.c.style.height = this.h * this.fat + "px"; }
  clear() {
    if (this.raf) cancelAnimationFrame(this.raf);
    for (const j of this.jobs) j.done();
    this.jobs.clear();
    this.raf = 0;
    this.g.clearRect(0, 0, this.w, this.h);
  }
  /* draw(g, seconds) says true while it wants more */
  add(draw) { return new Promise((done) => { this.jobs.add({ draw, t0: performance.now(), done }); if (!this.raf) this.raf = requestAnimationFrame(this.tick); }); }
  tick = (now) => {
    this.g.clearRect(0, 0, this.w, this.h);
    for (const j of this.jobs) { this.g.save(); const more = j.draw(this.g, (now - j.t0) / 1000); this.g.restore(); if (!more) { this.jobs.delete(j); j.done(); } }
    this.raf = this.jobs.size ? requestAnimationFrame(this.tick) : 0;
    if (!this.raf) this.g.clearRect(0, 0, this.w, this.h);
  };
}

/* ---- sound. nothing's loaded, it's all made here ---- */
const hiss = (() => { let b; return (ctx) => { if (!b || b.sampleRate !== ctx.sampleRate) { b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return b; }; })();
function tone(a, { f, to, at = 0, dur = 0.2, gain = 0.2, type = "sine", attack = 0.003 }) {
  if (!a) return; const { ctx, out } = a, t = ctx.currentTime + 0.02 + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function noise(a, { from = 1000, to, q = 1, type = "bandpass", at = 0, dur = 0.1, gain = 0.2, attack = 0.002 }) {
  if (!a) return; const { ctx, out } = a, t = ctx.currentTime + 0.02 + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = hiss(ctx); s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + dur + 0.02);
}
class Sound {
  constructor() {
    this.want = false;
    this.on = false;
    this.ctx = null;
    document.addEventListener("visibilitychange", () => this.audible());
  }
  // The scene never starts audio on its own. Muted notes keep their original schedule.
  audible() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.on && !this.quiet && !document.hidden ? 1 : 0, t, .01);
  }
  start() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!this.want || !AC) return;
    try {
      if (!this.ctx) {
        const ctx = this.ctx = new AC();
        const lid = ctx.createDynamicsCompressor();
        lid.threshold.value = -18; lid.ratio.value = 8;
        this.master = ctx.createGain(); this.master.gain.value = 0;
        lid.connect(this.master).connect(ctx.destination);
        this.mine = ctx.createGain(); this.mine.gain.value = .55; this.mine.connect(lid);
        this.theirs = ctx.createGain(); this.theirs.gain.value = .26; this.theirs.connect(lid);
        const room = ctx.createBufferSource(), soft = ctx.createBiquadFilter(), air = ctx.createGain();
        room.buffer = hiss(ctx); room.loop = true; soft.type = "lowpass"; soft.frequency.value = 510;
        air.gain.value = .012; room.connect(soft).connect(air).connect(this.mine); room.start();
      }
      if (this.ctx.state !== "running") this.ctx.resume().catch(() => { this.stop(); this.unavailable?.(); });
      this.on = true;
      this.audible();
    } catch { this.on = false; }
  }
  stop() { this.on = false; this.audible(); }
  flip() {
    this.want = !this.on;
    if (this.want) this.start(); else this.stop();
    return this.on;
  }
  /* side runs from -1 on the left to 1 on the right. you hear people from where they're sitting, which is Neon's idea */
  for(mine, side = 0) {
    if (!this.on || !this.ctx || this.quiet || document.hidden) return null;
    const bus = mine ? this.mine : this.theirs, step = clamp(Math.round(side * 4), -4, 4), key = `${mine} ${step}`;
    this.sides ||= new Map();
    if (step && !this.sides.has(key) && this.ctx.createStereoPanner) { const p = this.ctx.createStereoPanner(); p.pan.value = step * 0.2; p.connect(bus); this.sides.set(key, p); }
    return { ctx: this.ctx, out: this.sides.get(key) || bus };
  }
}
