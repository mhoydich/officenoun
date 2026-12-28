// The empty lot, and you drawing on it. It's up close while you draw. When you're done it pulls back, and you can see who's next door.
import { SIZE, PAINTS, block, blank, door, line, pane, sign, who } from "./draw.js";
export const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const SKY = "#91d5e4", PATH = "#e9e3d5", CRACK = "#cfc8b8", ROAD = "#434a61", INK = "#13204d", STEP = SIZE + 2, TALL = 38, WIDE = 40, BELOW = 4, SMALL = 1 / 3;
const sheet = new Image(); sheet.src = new URL("../track/nouns.png", import.meta.url).href;
export const ready = sheet.decode().catch(() => {});

export function picture(art, k = 1) {
  const c = document.createElement("canvas"), p = c.getContext("2d"); c.width = c.height = SIZE * k;
  for (let y = 0; y < SIZE; y++) for (let x = 0, n; x < SIZE; x += n) { const paint = art[y * SIZE + x]; n = 1; while (x + n < SIZE && art[y * SIZE + x + n] === paint) n++; if (paint) { p.fillStyle = PAINTS[paint][1]; p.fillRect(x * k, y * k, n * k, k); } }
  return c;
}

// The street from the road. places are { at, picture, noun, name }, where at is how many lots along. x and z are the camera: which square's in the middle, and how big a square is.
export function scene(c, W, H, { x, z, ground }, places, { names = 0, font = 16 } = {}) {
  const X = (n) => Math.round(W / 2 + (n - x) * z), Y = (n) => Math.round(ground + n * z), fill = (color, a, b, w, h) => { c.fillStyle = color; c.fillRect(a, b, w, h); };
  c.imageSmoothingEnabled = false;
  fill(SKY, 0, 0, W, H); fill(PATH, 0, Y(0), W, Y(3) - Y(0)); fill(ROAD, 0, Y(3), W, H - Y(3));
  for (let n = Math.floor((x - W / 2 / z) / 17) * 17 - 1; X(n) < W; n += 17) fill(CRACK, X(n), Y(0), Math.max(1, Math.round(z / 3)), Y(3) - Y(0));
  fill(CRACK, 0, Y(2.5), W, Y(3) - Y(2.5));
  const seen = places.filter((p) => X(p.at * STEP + SIZE + 8) > 0 && X(p.at * STEP - 4) < W);
  for (const p of seen) if (p.picture) c.drawImage(p.picture, X(p.at * STEP), Y(-SIZE), X(p.at * STEP + SIZE) - X(p.at * STEP), Y(0) - Y(-SIZE));
  if (names) { c.globalAlpha = names; c.fillStyle = INK; c.textAlign = "center"; for (const p of seen) if (p.name && X(p.at * STEP) >= 0 && X(p.at * STEP + SIZE) <= W) { let px = font; do c.font = `700 ${px}px Jost, Futura, sans-serif`; while (c.measureText(p.name).width > STEP * z - 4 && --px > 8); c.fillText(p.name, X(p.at * STEP + SIZE / 2), Y(-(p.tall ?? SIZE) - 1.6)); } c.globalAlpha = 1; }
  for (const p of seen) if (p.noun >= 0) { const s = Math.round(SIZE * SMALL * z); c.drawImage(sheet, p.noun % 16 * SIZE, Math.floor(p.noun / 16) * SIZE, SIZE, SIZE, X(p.at * STEP + (p.stands ?? 24)), Y(1.6 - (p.hop ?? 0)) - s, s, s); }
  return { X, Y };
}

export function board({ canvas, pad, changed, moved }) {
  const g = canvas.getContext("2d"), signs = { yours: picture(sign("YOURS")), free: picture(sign("FREE")) };
  let art = blank(), shown = null, next = [], was = [], from = null, spot = null, draft = null, W = 0, H = 0, dpr = 1, near = 10, asked = false;
  let out = 0, going = null, party = null, name = "", tall = 0, resident = -1; // out is how far back we're standing: 0 is right up close, 1 is across the road
  const tools = { paint: 5, tool: "block", both: false };

  function fit() {
    dpr = Math.min(3, devicePixelRatio || 1); W = Math.round(canvas.clientWidth * dpr); H = Math.round(canvas.clientHeight * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    near = Math.max(2, Math.floor(Math.min(H / TALL, W / WIDE))); const z = near / dpr; // a whole number of dots for every square, so they're all the same size
    Object.assign(pad.style, { width: z * (SIZE + 2) + "px", height: z * (SIZE + 2) + "px", left: canvas.clientWidth / 2 - z * (SIZE / 2 + 1) + "px", top: (H - BELOW * near) / dpr - z * (SIZE + 1) + "px" });
    ask();
  }
  const ask = () => { if (!asked) { asked = true; requestAnimationFrame(show); } };
  function show(now) {
    asked = false;
    if (going) { const t = Math.min(1, (now - going.start) / going.takes), e = t * t * (3 - 2 * t); out = going.from + (going.to - going.from) * e; if (t < 1) ask(); else { going = null; moved?.(out); } }
    const z = near * (1 - out * .36), x = SIZE / 2 - out * W / z * .1, places = next.map((p, i) => ({ ...p, at: i - next.length, noun: out > .02 ? p.noun : -1 }));
    const bare = !art.some(Boolean) && !draft, mine = { at: 0, picture: bare ? signs.yours : picture(draft ?? art), name, tall, noun: -1 };
    if (party) { const t = (now - party) / 1000, walk = Math.min(1, t / 1.7); mine.noun = resident; mine.stands = still ? 24 : 24 + (1 - walk) * 62; mine.hop = still ? 0 : walk < 1 ? Math.abs(Math.sin(t * 13)) * 1.1 : t < 3 ? Math.abs(Math.sin((t - 1.7) * 7)) * 3 * Math.max(0, 1 - (t - 1.7) / 1.3) : 0; if (t < 4.4 && !still) ask(); }
    const { X, Y } = scene(g, W, H, { x, z, ground: H - BELOW * near }, [...places, mine, { at: 1, picture: signs.free }], { names: Math.max(0, out * 2 - 1), font: 17 * dpr });
    if (!out) squares(X, Y, z, bare);
    if (party && !still) confetti((now - party) / 1000 - 1.6, X, Y, z);
  }
  function squares(X, Y, z, bare) {
    const a = X(0), b = Y(-SIZE), long = SIZE * z;
    for (let i = 0; i <= SIZE; i++) { g.fillStyle = i % 8 ? "rgba(19,32,77,.1)" : "rgba(19,32,77,.3)"; g.fillRect(a + i * z, b, 1, long); g.fillRect(a, b + i * z, long, 1); }
    if (tools.both) { g.fillStyle = "#c92c12"; for (let y = 0; y < SIZE; y += 2) g.fillRect(a + SIZE / 2 * z - dpr, b + y * z, 2 * dpr, z); }
    if (spot && document.activeElement === pad && pad.matches(":focus-visible")) { for (const [color, w] of [[INK, 6], ["#fff", 2.5]]) { g.strokeStyle = color; g.lineWidth = w * dpr; g.strokeRect(a + spot.x * z, b + spot.y * z, z, z); } }
  }
  function confetti(t, X, Y, z) {
    if (t < 0 || t > 2.8) return;
    for (let i = 0; i < 54; i++) { const r = (n) => { const s = Math.sin(i * 91.7 + n * 47.3) * 43758.5; return s - Math.floor(s); }, up = 26 + r(1) * 24, y = -10 - up * t + 24 * t * t; if (y > 0) continue; g.fillStyle = PAINTS[1 + i % 11][1]; const s = Math.max(2, Math.round(z)); g.fillRect(X(SIZE / 2 + (r(2) - .5) * 44 * Math.min(t, 1.6)), Y(y), s, s); }
  }

  // ---- doing something to it ----
  const other = (n) => SIZE - 1 - n;
  function use(on, a, b) {
    const { tool, paint, both } = tools;
    if (tool === "block") { block(on, a.x, a.y, b.x, b.y, paint); if (both) block(on, other(a.x), a.y, other(b.x), b.y, paint); }
    else if (tool === "pen") { line(on, a.x, a.y, b.x, b.y, paint); if (both) line(on, other(a.x), a.y, other(b.x), b.y, paint); }
    else { // two that would overlap in the middle are one in the middle
      const [put, half] = tool === "door" ? [door, 3] : [pane, 2], x = both && Math.abs(b.x - SIZE / 2) < half ? SIZE / 2 : b.x;
      put(on, x, b.y, paint); if (both) put(on, SIZE - x, b.y, paint);
    }
    return on;
  }
  const keep = () => { was.push(art.slice()); if (was.length > 200) was.shift(); };
  const done = () => { ask(); changed(art, was.length); };
  const cell = (e) => { const b = pad.getBoundingClientRect(), n = (v, long) => Math.max(0, Math.min(SIZE - 1, Math.floor(v / long * (SIZE + 2)) - 1)); return { x: n(e.clientX - b.left, b.width), y: n(e.clientY - b.top, b.height) }; };
  pad.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button || out) return;
    try { pad.setPointerCapture(e.pointerId); } catch { /* it's gone already */ }
    from = spot = cell(e);
    if (tools.tool === "pen") { keep(); use(art, from, from); done(); } else { draft = use(art.slice(), from, from); ask(); }
  });
  pad.addEventListener("pointermove", (e) => {
    if (!from || !e.isPrimary) return;
    if (tools.tool === "pen") for (const m of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) { const to = cell(m); use(art, from, to); from = to; }
    else draft = use(art.slice(), from, cell(e));
    spot = cell(e); ask();
  });
  const drop = (e) => {
    if (!from || !e.isPrimary) return;
    if (draft && e.type === "pointerup") { keep(); art = draft; }
    draft = from = null; done();
  };
  pad.addEventListener("pointerup", drop); pad.addEventListener("pointercancel", drop);

  // with the arrow keys it's the same, one square at a time
  let corner = null;
  pad.addEventListener("keydown", (e) => {
    const go = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (out || e.metaKey || e.ctrlKey || e.altKey) return;
    spot ??= { x: 15, y: 31 };
    if (go) { const far = e.shiftKey ? 4 : 1; spot = { x: Math.max(0, Math.min(31, spot.x + go[0] * far)), y: Math.max(0, Math.min(31, spot.y + go[1] * far)) }; if (corner) draft = use(art.slice(), corner, spot); }
    else if (e.key === " " || e.key === "Enter") { if (tools.tool === "block" && !corner) { corner = spot; draft = use(art.slice(), corner, spot); } else { keep(); art = use(art.slice(), corner ?? spot, spot); corner = draft = null; done(); } }
    else if (e.key === "Escape" && corner) corner = draft = null;
    else return;
    e.preventDefault(); ask();
    changed(art, was.length, `${spot.x + 1} across, ${SIZE - spot.y} up`);
  });
  pad.addEventListener("focus", ask); pad.addEventListener("blur", () => { corner = draft = null; ask(); });
  addEventListener("resize", fit); if (window.ResizeObserver) new ResizeObserver(fit).observe(canvas);
  sheet.addEventListener("load", ask); document.fonts?.ready.then(ask);
  fit();

  return {
    tools, ask,
    get art() { return art; }, get out() { return out > 0 || !!going; },
    put(a, remember = true) { if (remember) keep(); art = a.slice(); draft = null; done(); },
    undo() { if (was.length) { art = was.pop(); draft = null; done(); } },
    fresh() { was = []; art = blank(); draft = null; done(); },
    neighbors(list) { next = list; ask(); },
    // stand back across the road, and whoever's moving in comes along the sidewalk
    stand(on, { title = "", height = 0, guest = true } = {}) {
      name = title; tall = height; resident = who(art); party = on && guest ? performance.now() + (still ? 0 : 500) : null; pad.hidden = on;
      if (still) { out = on ? 1 : 0; going = null; ask(); moved?.(out); return; }
      going = { from: out, to: on ? 1 : 0, start: performance.now(), takes: 1000 }; ask();
    },
  };
}
