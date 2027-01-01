/* a new carpet, some desks and one coffee pot. everybody takes the easiest way, and it's easier where somebody's been. that's the only rule */
export const W = 90, H = 100, F = 2, WW = W * F, HH = H * F, DW = 9, DH = 4, CW = 3.6;
export const rng = (a) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/* where the desks are. x and y are the middle of the desk's front edge, which is where its owner stands */
export const DESKS = [[12, 17], [32, 13], [53, 17], [13, 37], [34, 33], [56, 38], [77, 43], [11, 57], [31, 54], [52, 59], [76, 63], [37, 76], [59, 80], [79, 83], [33, 94], [56, 96]];
export const COFFEE = [77, 16], clampK = ([x, y]) => [Math.round(Math.min(W - 7, Math.max(6, x))), Math.round(Math.min(H - 9, Math.max(13, y)))];
const NB = []; for (const [a, b] of [[1, 0], [1, 1], [2, 1], [1, 2]]) for (const [s, t] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) for (const [dx, dy] of [[a * s, b * t], [b * s, a * t]]) if (!NB.some((n) => n[0] === dx && n[1] === dy)) NB.push([dx, dy, Math.hypot(dx, dy)]);
/* keep the coffee off the desks: if somebody puts it on one, it slides to the nearest bit of floor */
export const free = (desks, k) => { let [x, y] = clampK(k); const hit = (x, y) => desks.some(([a, b]) => Math.abs(x - a) < 9.5 && y > b - DH - 9 && y < b + 11); if (!hit(x, y)) return [x, y]; for (let r = 1; r < 40; r++) for (let q = 0; q < 24; q++) { const c = clampK([x + Math.cos(q / 24 * 6.283) * r, y + Math.sin(q / 24 * 6.283) * r]); if (!hit(...c)) return c; } return [x, y]; };
/* where people stand when they get there: the nearest bits of floor, one each, so nobody's in front of anybody */
export const spots = (desks, [kx, ky], many = 18) => { const c = []; for (let y = ky + 5; y < H - 1; y += 1) for (let x = 5; x < W - 4; x += 1) { if (desks.some(([a, b]) => Math.abs(x - a) < 8 && y > b - DH - 2 && y < b + 7)) continue; c.push([Math.hypot((x - kx) * .9, (y - ky - 5) * 1.15), x, y]); } for (let y = ky - 1; y < ky + 5; y++) for (let x = 5; x < W - 4; x++) if (Math.abs(x - kx) >= 9 && !desks.some(([a, b]) => Math.abs(x - a) < 8 && y > b - DH - 2 && y < b + 7)) c.push([Math.hypot((x - kx) * .9, (y - ky - 5) * 1.15) + 3, x, y]); c.sort((a, b) => a[0] - b[0]); const r = []; for (const [, x, y] of c) { if (r.length >= many) break; if (r.every(([a, b]) => Math.abs(a - x) >= 7.6 || Math.abs(b - y) >= 8.4)) r.push([x, y]); } while (r.length < many) r.push(r[r.length % Math.max(1, r.length)] || [kx, ky + 5]); return r; };
export function floor({ desks = DESKS, coffee = COFFEE, seed = 27, pull = 2.6, every = 12 } = {}) {
  const rand = rng(seed), wear = new Float32Array(WW * HH), stop = new Uint8Array(W * H), near = new Float32Array(W * H), at = (x, y) => y * W + x;
  desks = desks.map((d) => [...d]); const lay = () => { stop.fill(0); near.fill(0); for (const [a, b] of desks) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (Math.abs(x - a) <= DW / 2 && y >= b - DH - 1 && y < b - 1) stop[at(x, y)] = 1; const d = Math.hypot((x - a) * .8, y - (b - 1)); if (d < 7) near[at(x, y)] += (7 - d) * .34; } }; lay();
  let K = free(desks, coffee), old = null, field = null, from = null, cups = 0, n = 0, S = spots(desks, K, 4), SO = null; const taken = new Map();
  const cost = new Float32Array(W * H);
  function price() { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let j = -1; j <= F; j++) for (let i = -1; i <= F; i++) s += wear[Math.min(HH - 1, Math.max(0, y * F + j)) * WW + Math.min(WW - 1, Math.max(0, x * F + i))]; s /= (F + 2) ** 2; const edge = Math.min(x, W - 1 - x, y, H - 1 - y); cost[at(x, y)] = 1 + pull * (1 - Math.min(1, s * 1.5)) + near[at(x, y)] + (edge < 3 ? (3 - edge) * .8 : 0); } }
  /* how far everywhere is from the coffee, if worn carpet counts as shorter */
  const D = new Float64Array(W * H), key = new Float64Array(60000), val = new Int32Array(60000);
  function spread([kx, ky]) {
    const P = new Int32Array(W * H).fill(-1); let m = 0; D.fill(1e9);
    const put = (v, d) => { let i = m++; while (i) { const p = (i - 1) >> 1; if (key[p] <= d) break; key[i] = key[p]; val[i] = val[p]; i = p; } key[i] = d; val[i] = v; };
    const s = at(kx, ky); D[s] = 0; put(s, 0);
    while (m) {
      const d = key[0], v = val[0], a = key[--m], b = val[m]; let i = 0; for (;;) { let k = i * 2 + 1; if (k >= m) break; if (k + 1 < m && key[k + 1] < key[k]) k++; if (a <= key[k]) break; key[i] = key[k]; val[i] = val[k]; i = k; } key[i] = a; val[i] = b;
      if (d > D[v]) continue; const x = v % W, y = (v - x) / W;
      for (let n = 0; n < NB.length; n++) { const [dx, dy, l] = NB[n], q = x + dx, r = y + dy; if (q < 0 || r < 0 || q >= W || r >= H) continue; const u = r * W + q; if (stop[u] || (l > 1.5 && stop[(y + (dy >> 1)) * W + x + (dx >> 1)])) continue; const e = d + l * (cost[u] + cost[v]) / 2; if (e < D[u] && m < 59999) { D[u] = e; P[u] = v; put(u, e); } }
    }
    return P;
  }
  const way = (P, [x, y], goal, q, o) => { let v = at(Math.round(x), Math.round(y)), pts = [[x, y]], g = 0; const a = (q - .5) * 2.4, near0 = Math.hypot(o[0] - goal[0], o[1] - goal[1]); while (P[v] >= 0 && g++ < 900) { v = P[v]; const X = v % W, Y = (v - X) / W; if (Math.hypot(X - goal[0], Y - goal[1]) < near0 + 1 && Math.hypot(X - o[0], Y - o[1]) < 14) break; if (Math.hypot(X - goal[0], Y - goal[1]) < 6) break; pts.push([X, Y]); } pts.push(o); for (let k = 0; k < 5; k++) pts = pts.map((p, i) => i && i < pts.length - 1 ? [(pts[i - 1][0] + p[0] * 2 + pts[i + 1][0]) / 4, (pts[i - 1][1] + p[1] * 2 + pts[i + 1][1]) / 4] : p); let s = 0; const L = [0]; for (let i = 1; i < pts.length; i++) L.push(s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, L, len: s, a, f: q * 9 }; };
  const on = (w, s) => { s = Math.min(w.len, Math.max(0, s)); let i = 1; while (i < w.L.length - 1 && w.L[i] < s) i++; const k = (s - w.L[i - 1]) / (w.L[i] - w.L[i - 1] || 1), p = w.pts[i - 1], q = w.pts[i] || p, d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, z = Math.sin(s * .13 + w.f) * w.a * Math.min(1, s / 6, (w.len - s) / 6); return [p[0] + (q[0] - p[0]) * k - (q[1] - p[1]) / d * z, p[1] + (q[1] - p[1]) * k + (q[0] - p[0]) / d * z, q[0] - p[0]]; };
  const under = (i, j, k) => k && Math.abs((i + .5) / F - k[0]) < CW && (j + .5) / F > k[1] - 2 && (j + .5) / F < k[1] + 1.2;
  const tread = (x, y, a) => { const cx = x * F, cy = y * F; for (let j = Math.floor(cy - 3); j <= cy + 3; j++) for (let i = Math.floor(cx - 3); i <= cx + 3; i++) { if (i < 0 || j < 0 || i >= WW || j >= HH || under(i, j, K)) continue; const d = (i + .5 - cx) ** 2 + (j + .5 - cy) ** 2; if (d < 9) { const u = j * WW + i; wear[u] = Math.min(1, wear[u] + a * Math.exp(-d / 3.2) * (1 - wear[u] * .55)); } } };
  const seat = (list, p, tag) => { let b = -1; for (let i = 0; i < list.length; i++) { const k = tag + i; if (!taken.has(k)) { b = i; taken.set(k, p); break; } } if (b < 0) b = p.i % list.length; p.seat = tag + b; return list[b]; }, leave = (p) => { if (p.seat && taken.get(p.seat) === p) taken.delete(p.seat); p.seat = null; };
  const who = desks.map(([x, y], i) => ({ i, home: [x, y + 1.5], x, y: y + 1.5, go: "home", wait: 0, s: 0, w: null, left: false, lost: 0, foot: 0, habit: false, cups: 0 }));
  const fresh = () => { price(); field = spread(K); from = old ? spread(old) : null; };
  fresh();
  return {
    who, wear, desks, get coffee() { return K; }, get old() { return old; }, get cups() { return cups; }, get steps() { return n; },
    /* the coffee's moved. everybody who's used to it goes to the old place once first */
    move(k, habit = true) { const was = K; K = free(desks, k); taken.clear(); SO = spots(desks, was, desks.length); S = spots(desks, K, 4); if (habit) { old = was; who.forEach((p) => { p.habit = true; }); } fresh(); },
    /* somebody's desk goes somewhere else, and they go with it */
    shift(i, [x, y]) { const ok = (x, y) => Math.abs(x - K[0]) + 99 * (y < K[1] - 9 || y > K[1] + 9) > 10 && desks.every(([a, b], j) => j === i || Math.abs(a - x) >= 11 || Math.abs(b - y) >= 11), lim = (x, y) => [Math.round(Math.min(W - 7, Math.max(7, x))), Math.round(Math.min(H - 4, Math.max(11, y)))]; let b = lim(x, y); for (let r = 1; r < 60 && !ok(...b); r++) for (let q = 0; q < 32; q++) { const c = lim(x + Math.cos(q / 32 * 6.283) * r, y + Math.sin(q / 32 * 6.283) * r); if (ok(...c)) { b = c; break; } } desks[i][0] = b[0]; desks[i][1] = b[1]; const p = who[i]; leave(p); p.home = [b[0], b[1] + 1.5]; p.go = "home"; p.x = p.home[0]; p.y = p.home[1]; p.wait = 30; lay(); S = spots(desks, K, 4); fresh(); return b; },
    /* one tick. v is how far they get in it, busy is how many of them are allowed up, rest is how long they sit between cups */
    step(v = .6, busy = who.length, rest = 20, a = .05, hold = false) {
      n++; if (n % every === 0) fresh();
      for (const p of who) {
        if (p.go === "home") { if (p.wait-- <= 0 && p.i < busy) { const h = p.habit && old; p.w = way(h ? from : field, p.home, h ? old : K, rand(), seat(h ? SO : S, p, h ? "o" : "k")); p.to = h ? "old" : "new"; p.go = "out"; p.s = 0; } continue; }
        if (p.go === "there") { if (hold && p.to === "old") continue; if (p.wait-- <= 0) { leave(p); if (p.to === "old") { p.habit = false; p.lost = 0; const here = [p.x, p.y]; p.w = way(field, here, K, rand(), seat(S, p, "k")); p.to = "after"; p.go = "out"; p.s = 0; } else { p.go = "back"; if (p.to === "after") { p.w = way(field, p.home, K, rand(), [p.x, p.y]); p.s = p.w.len; } cups++; p.cups++; if (p.onCup) p.onCup(p); } } continue; }
        const b = p.s, dir = p.go === "out" ? 1 : -1; p.s += dir * v; const m = Math.max(1, Math.ceil(v / .8)); for (let k = 1; k <= m; k++) { const s = b + dir * v * k / m, [x, y, dx] = on(p.w, s); p.foot++; tread(x + (p.foot % 2 ? .5 : -.5), y, a * v / m * 1.25); if (k === m) { p.left = dx * dir < 0; p.x = x; p.y = y; } }
        if (dir > 0 && p.s >= p.w.len) { p.go = "there"; p.wait = p.to === "old" ? Math.round(rest * 1.6) + 6 : Math.round(rest * .35) + 2; p.lost = p.to === "old" ? 1 : 0; } else if (dir < 0 && p.s <= 0) { p.go = "home"; p.x = p.home[0]; p.y = p.home[1]; p.wait = Math.round(rest * (.4 + rand())); }
      }
    },
    fresh,
  };
}
/* new to worn out. carpet, then the fluff goes, then you're looking at the backing */
export const SHADES = ["#22306f", "#2f4389", "#4a5fa8", "#7480b4", "#a59fa4", "#cdb07a", "#e6c985", "#ffe3a3"], AT = [.07, .17, .29, .42, .56, .72, .88];
