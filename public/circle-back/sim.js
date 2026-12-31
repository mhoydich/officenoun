/* round things coming downstairs. position based, small steps, so a heap stays a heap. CC0 */
export const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const SUB = 10;
export class World {
  constructor({ floor, right, steps = [], left = 0, g = 2500 }) { Object.assign(this, { floor, right, steps, left, g, b: [], t: 0, touch: new Map() }); }
  add(o) { const m = o.r * o.r * (o.d || 1); const b = { x: 0, y: 0, vx: 0, vy: 0, a: 0, w: 0, e: .42, mu: .5, im: 1 / m, ...o }; this.b.push(b); return b; }
  /* the things that don't move: the floor, the wall on the right, every step */
  solid(b, f) {
    if (b.y + b.r > this.floor) f(0, 1, b.y + b.r - this.floor, 'floor');
    if (b.x + b.r > this.right) f(1, 0, b.x + b.r - this.right, 'wall');
    if (b.x > b.r + 4) b.in = 1; if (b.in && b.x - b.r < this.left) f(-1, 0, this.left - b.x + b.r, 'left');
    for (let k = 0; k < this.steps.length; k++) {
      const s = this.steps[k]; if (b.x - b.r > s.x || b.y + b.r < s.y) continue;
      const qx = Math.min(b.x, s.x), qy = Math.max(b.y, s.y);
      if (qx === b.x && qy === b.y) { if (b.y - s.y < s.x - b.x) f(0, 1, b.y - s.y + b.r, 's' + k); else f(-1, 0, s.x - b.x + b.r, 's' + k); continue; }
      const dx = qx - b.x, dy = qy - b.y, d = Math.hypot(dx, dy); if (d < b.r && d > 1e-6) f(dx / d, dy / d, b.r - d, 's' + k);
    }
  }
  step(dt) {
    const h = dt / SUB, B = this.b, n = B.length, ev = [], pairs = [];
    for (let i = 0; i < n; i++) { const p = B[i]; if (p.off) continue; for (let j = i + 1; j < n; j++) { const q = B[j]; if (q.off) continue; const R = p.r + q.r + 4 + (Math.abs(p.vx) + Math.abs(q.vx) + Math.abs(p.vy) + Math.abs(q.vy)) * dt, dx = q.x - p.x, dy = q.y - p.y; if (dx * dx + dy * dy < R * R) pairs.push(p, q); } }
    for (let k = 0; k < SUB; k++) {
      const C = []; this.t += h;
      for (const b of B) { if (b.off || b.held) { b.px = b.x; b.py = b.y; b.pa = b.a; continue; } b.vy += this.g * h; b.ux = b.vx; b.uy = b.vy; b.px = b.x; b.py = b.y; b.pa = b.a; b.x += b.vx * h; b.y += b.vy * h; b.a += b.w * h; }
      const fix = (p, q, nx, ny, pen, who) => {
        const wp = p.held ? 0 : p.im, wq = q && !q.held ? q.im : 0, W = wp + wq; if (!W) return;
        const pre = (p.held ? 0 : (p.ux || 0) * nx + (p.uy || 0) * ny) - (q && !q.held ? (q.ux || 0) * nx + (q.uy || 0) * ny : 0), s = Math.min(pen, Math.max(0, pre) * h + .35) / W, tx = -ny, ty = nx;
        p.x -= nx * s * wp; p.y -= ny * s * wp; if (q) { q.x += nx * s * wq; q.y += ny * s * wq; }
        const mu = q ? Math.sqrt(p.mu * q.mu) : p.mu; let D = (p.x - p.px) * tx + (p.y - p.py) * ty + (p.a - p.pa) * p.r; if (q) D -= (q.x - q.px) * tx + (q.y - q.py) * ty - (q.a - q.pa) * q.r;
        const l = -D / (3 * W); if (Math.abs(l) < mu * 1.15 * s) { p.x += l * wp * tx; p.y += l * wp * ty; p.a += l * 2 * wp / p.r; if (q) { q.x -= l * wq * tx; q.y -= l * wq * ty; q.a += l * 2 * wq / q.r; } }
        C.push({ p, q, nx, ny, s, wp, wq, W, mu, who, pre });
      };
      for (let c = 0; c < pairs.length; c += 2) { const p = pairs[c], q = pairs[c + 1], dx = q.x - p.x, dy = q.y - p.y, R = p.r + q.r, d2 = dx * dx + dy * dy; if (d2 >= R * R) continue; const d = Math.sqrt(d2) || 1e-6; fix(p, q, dx / d, dy / d, R - d, 'd'); }
      for (const b of B) if (!b.off && !b.held) this.solid(b, (nx, ny, pen, who) => fix(b, null, nx, ny, pen, who));
      for (const b of B) { if (b.off || b.held) continue; b.vx = (b.x - b.px) / h; b.vy = (b.y - b.py) / h; b.w = (b.a - b.pa) / h; }
      for (const c of C) {
        const { p, q, nx, ny, wp, wq, W } = c, tx = -ny, ty = nx; let vx = p.vx + p.w * p.r * tx, vy = p.vy + p.w * p.r * ty; if (q) { vx -= q.vx - q.w * q.r * tx; vy -= q.vy - q.w * q.r * ty; }
        const vt = vx * tx + vy * ty, vn = vx * nx + vy * ny; let f = -Math.sign(vt) * Math.min(c.mu * c.s / h, Math.abs(vt) / (3 * W)); p.vx += f * wp * tx; p.vy += f * wp * ty; p.w += f * 2 * wp / p.r; if (q) { q.vx -= f * wq * tx; q.vy -= f * wq * ty; q.w += f * 2 * wq / q.r; }
        const e = c.pre > 2.2 * this.g * h + 26 ? (q ? Math.min(p.e, q.e) : c.who[0] === 's' ? p.e * (this.soft ?? .7) : p.e) : 0, dv = (c.pre < 0 ? c.pre : -e * c.pre) - vn; { f = dv / W; p.vx += f * wp * nx; p.vy += f * wp * ny; if (q) { q.vx -= f * wq * nx; q.vy -= f * wq * ny; } }
        /* say when something lands, once */
        const key = p.id + ':' + (q ? q.id : c.who), last = this.touch.get(key) ?? -9; if (c.pre > 45 && this.t - last > .05) ev.push({ t: this.t, a: p.id, b: q ? q.id : c.who, v: c.pre, x: p.x + nx * p.r, y: p.y + ny * p.r }); this.touch.set(key, this.t);
        p.on = this.t; if (q) q.on = this.t;
      }
      for (const b of B) { if (b.off || b.held) continue; const k1 = this.t - (b.on ?? -9) < .02 ? Math.exp(-(b.drag ?? .55) * h) : 1; b.w *= k1; b.vx *= Math.exp(-.05 * h); }
    }
    return ev;
  }
  energy() { let e = 0; for (const b of this.b) if (!b.off) e = Math.max(e, Math.hypot(b.vx, b.vy)); return e; }
}
