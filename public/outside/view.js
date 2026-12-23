/* The window. Everything outside it is drawn on one small canvas, in square pixels, a dozen times a second. */
import { noun, moonAge, part, caller, called } from "./outside.js";
const SKY = { night: ["#0b1533", "#101b45", "#182760", "#22356f"], dawn: ["#33488f", "#7d6fc0", "#ff9fb0", "#ffd9a8"], day: ["#8fb4ff", "#a6c4ff", "#c0d6ff", "#dce8ff"], dusk: ["#22356f", "#6a57ab", "#ff7f63", "#ffb81f"] };
/* far hill, near hill, ground */
const LAND = { snow: ["#c9d8ff", "#e6eeff", "#ffffff"], clear: ["#5fae8c", "#46a06b", "#5ed06a"], rain: ["#5b8f8a", "#3f7f62", "#4fa866"], leaves: ["#d98f4a", "#c9762f", "#e0a13c"], blossom: ["#9fd6a6", "#6fc583", "#8fe08a"] };
const BITS = { snow: ["#ffffff"], clear: [], rain: ["#dce8ff"], leaves: ["#ff5f3f", "#ffb81f", "#c92c12", "#8b4a1f"], blossom: ["#ff9fb0", "#ffd0da", "#ffffff"] };
const BIRDS = ["#ff5f3f", "#ffb81f", "#8fb4ff", "#ff9fb0", "#b79bff", "#ffffff"];
const rnd = (i) => { let h = Math.imul(i + 0x6d2b79f5 | 0, 0x9e3779b1); h = Math.imul(h ^ h >>> 15, 0x85ebca77); h = Math.imul(h ^ h >>> 13, 0xc2b2ae3d); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const mix = (a, b, k) => { const f = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), x = f(a), y = f(b); return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, "0")).join(""); };
function sprite(g) { const c = document.createElement("canvas"); c.width = c.height = 32; const x = c.getContext("2d"); g.forEach((r, j) => r.forEach((v, i) => { if (v) { x.fillStyle = "#" + v; x.fillRect(i, j, 1, 1); } })); return c; }
/* where a bird can sit: the first solid square you'd meet, coming down from the sky */
function perches(g) { const o = []; for (const x of [15, 11, 20, 8, 23, 13, 18, 6, 25, 10, 21, 16]) { const y = g.findIndex((r) => r[x]); if (y >= 0) o.push([x, y]); } return o; }

export function view(canvas, staff, opt) {
  const cx = canvas.getContext("2d"), still = matchMedia("(prefers-reduced-motion:reduce)"), treeG = noun(staff, "fir", "darkbrown"), tree = sprite(treeG), seats = perches(treeG), cache = new Map(); let W = 300, H = 150, last = "", timer = 0, seen = true;
  const who = (h, c) => { const k = h + "." + c; if (!cache.has(k)) cache.set(k, sprite(noun(staff, h, c))); return cache.get(k); };
  function size() { const r = canvas.getBoundingClientRect(), d = Math.min(3, devicePixelRatio || 1), k = Math.max(2, Math.round(r.width * d / (r.width < 560 ? 190 : 300))); W = Math.max(120, Math.ceil(r.width * d / k)); H = Math.max(100, Math.ceil(r.height * d / k)); canvas.width = W; canvas.height = H; cx.imageSmoothingEnabled = false; }
  const box = (x, y, w, h, c) => { cx.fillStyle = c; cx.fillRect(Math.round(x), Math.round(y), w, h); };
  const hill = (base, a, f, p, c) => { cx.fillStyle = c; for (let x = 0; x < W; x++) { const y = Math.round(base + Math.sin(x * f + p) * a + Math.sin(x * f * 2.3 + p * 2) * a * .4); cx.fillRect(x, y, 1, H - y); } };
  function draw(t) {
    const d = opt.now(), h = d.getHours() + d.getMinutes() / 60, p = part(h), w = opt.weather(), sky = SKY[p], dim = p === "night" ? .5 : p === "day" ? 0 : .2, land = LAND[w].map((c) => dim ? mix(c, "#22356f", dim) : c), floor = H - 12, T = still.matches ? 9000 : t;
    const skyH = Math.round(H * .74); sky.forEach((c, i) => box(0, Math.floor(skyH * i / 4), W, Math.ceil(skyH / 4) + 1, w === "rain" && p !== "night" ? mix(c, "#8d8f98", .45) : c));
    if (p === "night" || p === "dawn") for (let i = 0; i < 46; i++) if (p === "night" || i % 3 === 0) box(rnd(i) * W, rnd(i + 99) * skyH * .8, 1, 1, (Math.floor(T / 700) + i) % 9 ? "#dce8ff" : "#8fb4ff");
    const mx = Math.round(W * .84), my = Math.round(H * .2), R = Math.max(8, Math.round(H * .075));
    if (p !== "day") { const a = moonAge(d), c = Math.cos(a * 2 * Math.PI); for (let y = -R; y <= R; y++) { const s = Math.sqrt(R * R - y * y); if (s < 1) continue; for (let x = -Math.round(s); x <= Math.round(s); x++) if (a < .5 ? x >= c * s : x <= -c * s) box(mx + x, my + y, 1, 1, "#fff3d6"); } if (a > .3 && a < .7) for (const [x, y, z] of [[-3, -2, 2], [2, 1, 3], [-1, 4, 2]]) box(mx + x, my + y, z, z, "#e6d3a4"); }
    else { const sx = Math.round(W * (.1 + .8 * (h - 8) / 8)), sy = Math.round(H * (.3 - .16 * Math.sin(Math.PI * (h - 8) / 8))); if (w !== "rain") for (let y = -R; y <= R; y++) { const s = Math.round(Math.sqrt(R * R - y * y)); box(sx - s, sy + y, s * 2 + 1, 1, "#ffb81f"); } }
    hill(H * .62, H * .05, .026, 1.2, land[0]); hill(H * .75, H * .035, .034, 4.1, land[1]);
    const c = caller(still.matches ? 9000 : opt.clock(), Math.floor(h)), Z = Math.max(2, Math.min(4, Math.round(H * .66 / 32))), tx = Math.round(W * .62 - 16 * Z), stop = Math.max(4, Math.round(W * .62 - 16 * Z - 40)), k = c.at, walk = k < .3 ? k / .3 : k > .72 ? 1 - (k - .72) / .28 : 1, step = k < .3 || k > .72;
    box(0, floor, W, H - floor, land[2]); for (let x = 0; x < W; x += 7) box(x + (rnd(x) * 5), floor - 1, 2 + rnd(x + 7) * 4, 1, land[2]);
    cx.drawImage(tree, tx, floor + 3 - 32 * Z, 32 * Z, 32 * Z);
    const n = Math.min(seats.length, opt.birds()); for (let i = 0; i < n; i++) { const [px, py] = seats[i], hop = !still.matches && (Math.floor(T / 260) + i * 7) % 23 === 0 ? 1 : 0, bx = tx + px * Z, by = floor + 3 - 32 * Z + py * Z - 4 - hop, b = BIRDS[i % BIRDS.length], L = i % 2; box(bx, by + 1, 5, 2, b); box(L ? bx : bx + 3, by, 2, 2, b); box(L ? bx - 1 : bx + 5, by + 1, 1, 1, "#ffb81f"); box(L ? bx + 5 : bx - 1, by + 1, 1, 1, b); box(L ? bx : bx + 4, by, 1, 1, "#0b1533"); box(bx + 2, by + 3, 1, 1, "#0b1533"); }
    const x = Math.round(-34 + (stop + 34) * walk), bob = step && !still.matches && Math.floor(T / 170) % 2 ? 1 : 0; cx.drawImage(who(c.head, c.coat), x, floor + 5 - 32 - bob);
    const m = w === "clear" ? 0 : Math.round(W * H / (w === "rain" ? 330 : 480)), v = { snow: .011, rain: .16, leaves: .014, blossom: .009 }[w] || 0; for (let i = 0; i < m; i++) { const s = .6 + rnd(i + 5) * .9, y = (rnd(i) * (H + 9) + T * v * s) % (H + 9) - 5, xx = ((rnd(i + 31) * W + (w === "rain" ? T * .02 : Math.sin(T / 900 + i) * 5 + T * (w === "leaves" ? .012 : .003))) % W + W) % W, col = BITS[w][i % BITS[w].length]; if (w === "rain") box(xx, y, 1, 4, col); else box(xx, y, w === "snow" ? (i % 5 ? 1 : 2) : 2, w === "snow" ? (i % 5 ? 1 : 2) : 1, col); }
    const say = c.head + p; if (say !== last) { last = say; opt.saw(called(c.head), d); }
  }
  const loop = () => { clearTimeout(timer); if (!seen || document.hidden) return; draw(performance.now()); timer = setTimeout(loop, still.matches ? 4000 : 80); };
  new ResizeObserver(() => { size(); draw(performance.now()); }).observe(canvas); new IntersectionObserver(([e]) => { seen = e.isIntersecting; loop(); }).observe(canvas); document.addEventListener("visibilitychange", loop); still.addEventListener("change", loop); size(); loop(); return { redraw: () => draw(performance.now()) };
}
