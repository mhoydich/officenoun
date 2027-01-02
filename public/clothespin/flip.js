/* a bottle that's a third full, a box and a floor. nothing's decided beforehand: its corners hit things, and it stands up or it doesn't */
export const BOX = { l: 458, r: 766, top: 948 }, FLOOR = 1148, SIDES = [34, 1046], CX = 612, LOW = 70, TALL = 226;
const G = 2700, DT = 1 / 240, HULL = [[-38, 0], [38, 0], [42, 66], [40, 146], [16, TALL], [-16, TALL], [-40, 146], [-42, 66]].map(([x, y]) => [x, LOW - y]), NEAR = 3300, SPREAD = 5400, TAU = Math.PI * 2;
/* hold: 0 is a tap, 1 is as long as you like. luck: -1 to 1, because nobody's hand does the same thing twice */
export const stand = () => ({ x: CX, y: BOX.top - LOW, a: 0, vx: 0, vy: 0, w: 0, k: NEAR, t: 0, hit: -1, still: 0, done: "", knocks: [] });
export function launch(hold, luck = 0, side = 1, drift = 0) { const s = stand(), p = Math.max(0, Math.min(1, hold)); s.vy = -(960 + 720 * p) * (1 + luck * .006); s.w = side * (7.6 + 5.4 * p) * (1 + luck * .012); s.vx = drift * 46; return s; }
const corners = (s) => { const c = Math.cos(s.a), n = Math.sin(s.a); return HULL.map(([x, y]) => [s.x + x * c - y * n, s.y + x * n + y * c]); };
const cross = (ax, ay, bx, by) => ax * by - ay * bx;
/* what's touching what: [where, which way it pushes, how deep] */
function touching(s, V) {
  const out = []; for (const [x, y] of V) { if (y > FLOOR) out.push([x, y, 0, -1, y - FLOOR]); if (x < SIDES[0]) out.push([x, y, 1, 0, SIDES[0] - x]); if (x > SIDES[1]) out.push([x, y, -1, 0, x - SIDES[1]]); if (x > BOX.l && x < BOX.r && y > BOX.top && y < FLOOR + 40) { const d = [y - BOX.top, x - BOX.l, BOX.r - x], m = Math.min(...d); out.push(m === d[0] ? [x, y, 0, -1, m] : m === d[1] ? [x, y, -1, 0, m] : [x, y, 1, 0, m]); } }
  for (const X of [BOX.l, BOX.r]) { let deep = 1e9, nx = 0, ny = 0; for (let i = 0; i < V.length; i++) { const a = V[i], b = V[(i + 1) % V.length], ex = b[0] - a[0], ey = b[1] - a[1], L = Math.hypot(ex, ey), q = -cross(ex, ey, X - a[0], BOX.top - a[1]) / L; if (q < deep) { deep = q; nx = ey / L; ny = -ex / L; } } if (deep > 0) out.push([X, BOX.top, nx, ny, deep]); }
  return out;
}
function tick(s) {
  s.t += DT; s.vy += G * DT; const clear = s.t > .1; s.x += s.vx * DT; s.y += s.vy * DT; s.a += s.w * DT; const C = clear ? touching(s, corners(s)) : [];
  if (!C.length) { /* the water climbs the sides, and that slows it down, like a skater putting her arms out */ if (s.hit < 0) { const k = s.k + (SPREAD - s.k) * (1 - Math.exp(-DT * 4.5)); s.w *= s.k / k; s.k = k; } return; }
  let hard = 0; for (let n = 0; n < 8; n++) for (const [x, y, nx, ny] of C) { const rx = x - s.x, ry = y - s.y, vx = s.vx - s.w * ry, vy = s.vy + s.w * rx, vn = vx * nx + vy * ny; if (vn >= 0) continue; const rn = cross(rx, ry, nx, ny), j = -(1 + (vn < -260 && n === 0 ? .12 : 0)) * vn / (1 + rn * rn / s.k); hard = Math.max(hard, -vn); const tx = -ny, ty = nx, rt = cross(rx, ry, tx, ty); let f = -(vx * tx + vy * ty) / (1 + rt * rt / s.k); f = Math.max(-.55 * j, Math.min(.55 * j, f)); s.vx += nx * j + tx * f; s.vy += ny * j + ty * f; s.w += (rn * j + rt * f) / s.k; }
  const deep = C.reduce((a, q) => q[4] > a[4] ? q : a); s.x += deep[2] * Math.max(0, deep[4] - .4) * .5; s.y += deep[3] * Math.max(0, deep[4] - .4) * .5;
  s.w *= Math.exp(-DT * 9); s.vx *= Math.exp(-DT * 1.2); if (hard > 90) { const last = s.knocks.at(-1); if (!last || s.t - last.t > .05) s.knocks.push({ t: s.t, hard, box: C.some((q) => q[1] < FLOOR - 4) }); } if (s.hit < 0) s.hit = s.t;
}
const lean = (a) => { const q = ((a % TAU) + TAU) % TAU; return q > Math.PI ? q - TAU : q; };
/* run it on by so many seconds. done says how it came to rest: "stood", "floor" (the right way up, on the floor), "head" (on its head) or "missed" */
export function run(s, secs, on = false) { for (let n = Math.round(secs / DT); n > 0 && (on || !s.done); n--) { tick(s); if (s.done) continue; const calm = Math.abs(s.vx) + Math.abs(s.vy) < 26 && Math.abs(s.w) < .22; s.still = s.hit > 0 && calm ? s.still + DT : 0; const l = Math.abs(lean(s.a)), high = s.y < BOX.top, up = l < .12, over = l > Math.PI - .12; /* once it's gone over, it's gone over */ if (s.hit > 0 && s.t - s.hit > .3 && l > 1.25 && l < 2 && Math.abs(s.w) < 2.4 && Math.abs(s.vy) < 130 && (high ? s.x > BOX.l + 24 && s.x < BOX.r - 24 && BOX.top - s.y < 56 : FLOOR - s.y < 56)) s.done = "missed"; else if (s.still > .28 || (s.hit > 0 && s.t - s.hit > 2.4)) s.done = up && high ? "stood" : up ? "floor" : over ? "head" : "missed"; } return s; }
