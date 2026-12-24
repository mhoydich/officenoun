/* the fire itself: the office's little heat buffer (renderer/fire/sim.c), 105 by 60 squares. heat rises and cools
   and leans in a little wind. the logs sit in it. everything here is in whole squares. */
const N = 10800; /* frames before the noise comes round again: six minutes at 30 */

export function random(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/* 256 by 256 noise that tiles, smoothed up from a few cells */
function noise(cells, r) {
  const a = Float32Array.from({ length: cells * cells }, r), out = new Float32Array(65536), k = cells / 256;
  const at = (x, y) => a[((y + cells) % cells) * cells + ((x + cells) % cells)];
  const cubic = (p, q, s, t, f) => q + .5 * f * (s - p + f * (2 * p - 5 * q + 4 * s - t + f * (3 * (q - s) + t - p)));
  let lo = 9, hi = -9;
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const gx = x * k, gy = y * k, xi = Math.floor(gx), yi = Math.floor(gy), fx = gx - xi, row = [];
    for (let j = -1; j < 3; j++) row.push(cubic(at(xi - 1, yi + j), at(xi, yi + j), at(xi + 1, yi + j), at(xi + 2, yi + j), fx));
    const v = cubic(row[0], row[1], row[2], row[3], gy - yi);
    out[y * 256 + x] = v; if (v < lo) lo = v; if (v > hi) hi = v;
  }
  for (let i = 0; i < 65536; i++) out[i] = (out[i] - lo) / (hi - lo);
  return out;
}
function nz(n, x, y) {
  let xi = Math.floor(x), yi = Math.floor(y); const fx = x - xi, fy = y - yi;
  xi &= 255; yi &= 255; const x1 = (xi + 1) & 255, y1 = (yi + 1) & 255;
  return (n[yi * 256 + xi] * (1 - fx) + n[yi * 256 + x1] * fx) * (1 - fy) + (n[y1 * 256 + xi] * (1 - fx) + n[y1 * 256 + x1] * fx) * fy;
}

const STOPS = [[0, "000000", 0], [.07, "3d0b0b", 120], [.13, "64100c", 215], [.2, "8f1a0d", 255], [.29, "bc2a10", 255], [.39, "de4414", 255], [.5, "f56218", 255],
  [.61, "ff861c", 255], [.73, "ffa822", 255], [.86, "ffc83c", 255], [.99, "ffe16c", 255], [1.13, "fff1bd", 255]];
const PAL = new Float32Array(256 * 4);
for (let i = 0; i < 256; i++) for (const [t, c, a] of STOPS) if (i / 180 >= t) {
  PAL.set([parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4), 16), a / 255], i * 4);
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* a log in fire-sized squares: dark bark in streaks, a pale end, glowing underneath and in a few cracks */
function log(w, h, seed) {
  const r = random(seed * 977), c = new Float32Array(w * h * 3), m = new Uint8Array(w * h), g = new Float32Array(w * h);
  const set = (x, y, v) => c.set(v, (y * w + x) * 3);
  for (let y = 0; y < h; y++) {
    const cut = y === 0 || y === h - 1 ? 1 : 0;
    for (let x = cut; x < w - cut;) {
      const n = 4 + Math.floor(r() * 8), col = [[50, 26, 16], [64, 35, 21], [36, 19, 11]][Math.floor(r() * 3)];
      for (let i = x; i < Math.min(w - cut, x + n); i++) { set(i, y, col); m[y * w + i] = 1; }
      x += n;
    }
  }
  for (let x = 1; x < w - 1; x++) { set(x, 0, [100, 56, 30]); g[(h - 1) * w + x] = .72; }
  const cracks = Math.max(2, Math.floor(w / 13));
  for (let k = 0; k < cracks; k++) {
    let x = Math.floor(5 + k * (w - 8) / cracks), y = 2 + Math.floor(r() * (h - 4));
    for (let i = 0, len = 5 + Math.floor(r() * 5); i < len; i++) if (x + i < w - 1) {
      g[y * w + x + i] = i > 0 && i < 4 ? .9 : .6;
      if (i === 3) y = clamp(y + (r() < .5 ? 1 : -1), 1, h - 2);
    }
  }
  for (let y = 1; y < h - 1; y++) for (let x = 0; x < 4; x++) {
    m[y * w + x] = 1; g[y * w + x] = .12;
    set(x, y, x > 0 && x < 3 && y > 1 && y < h - 2 ? [196, 138, 76] : [142, 88, 44]);
  }
  return { c, m, g };
}

/* `k`: how much coarser than the channel's 105 by 60. 1 is the channel's; a slow phone gets 1.5, which is bigger squares and under half the work */
export function makeFire(k = 1) {
  const GW = Math.round(105 / k), GH = Math.round(60 / k), BASE = Math.round(52 / k), TOP = Math.round(14 / k);
  const r = random(2412), n1 = noise(32, r), n2 = noise(24, r);
  const env = new Float32Array(GW);
  for (let x = 0; x < GW; x++) {
    const X = x * k; let e = 0; for (const [c, w, a] of [[32, 8.5, 1.12], [52, 11, 1.35], [72, 9, 1.18]]) e += a * Math.exp(-(((X - c) / w) ** 2));
    env[x] = e * clamp((X - 13) / 8, 0, 1) * clamp((92 - X) / 8, 0, 1);
  }
  const heat = new Float32Array(GW * GH), old = new Float32Array(GW * GH);
  let f = 0, mean = null, flare = 0;

  function step(fl) {
    old.set(heat); flare = fl;
    const i = f % N, s1 = i * (256 * 24 / N), s2 = i * (256 * 41 / N), s3 = i * (256 * 9 / N), ph = 6.2831853 * i / N;
    const wind = .16 * Math.sin(ph * 23) + .11 * Math.sin(ph * 61 + 1.3) + .07 * Math.sin(ph * 149 + .4);
    for (let y = BASE; y < GH; y++) for (let x = 0; x < GW; x++) {
      const a = nz(n1, x * k * 2.3, s2 + y * k * 3), b = nz(n2, x * k * 1.1 + 77, s1 * .7);
      const v = env[x] * (.15 + 1.9 * a * a + .9 * (b - .5)) * (1 + .35 * fl) + (env[x] > .15 ? .18 * fl : 0);
      heat[y * GW + x] = clamp(v, 0, 1.35);
    }
    for (let y = 0; y < BASE; y++) {
      const up = (BASE - y) / BASE;
      for (let x = 0; x < GW; x++) {
        const X = x * k, Y = y * k, tx = (nz(n2, X * 3.1, Y * 3.1 + s1) - .5) * 2.6 / k, ty = (.82 + .55 * nz(n1, X * 1.7 + 31, Y * 1.7 + s3) + .25 * fl) / k;
        const sx = clamp(x - wind / k * (.3 + up) - tx + (x - GW / 2) * .016, 0, GW - 1.001), sy = clamp(y + ty, 0, GH - 1.001);
        const xi = sx | 0, yi = sy | 0, fx = sx - xi, fy = sy - yi, p = yi * GW + xi;
        let v = (old[p] * (1 - fx) + old[p + 1] * fx) * (1 - fy) + (old[p + GW] * (1 - fx) + old[p + GW + 1] * fx) * fy;
        const l = nz(n1, X * 9, Y * 4.2 + s1 * 1.55), m = nz(n2, X * 17 + 9, Y * 9 + s2 * 1.4);
        let c = l * l * .05 + m * m * .03 - .006;
        c *= 1 - .5 * fl; if (c < 0) c = 0;
        v -= c + .0012 * (1 - .6 * fl);
        heat[y * GW + x] = v < 0 ? 0 : v;
      }
    }
    let sum = 0; for (let i = TOP * GW; i < BASE * GW; i++) sum += heat[i];
    const m = sum / ((BASE - TOP) * GW);
    mean = mean === null ? m : mean + .22 * (m - mean);
    f++;
  }
  /* how bright the room is this frame */
  const flick = () => { const ph = 6.2831853 * f / N; return 1 + clamp((mean / .15 - 1) * .35, -.09, .09) + .025 * Math.sin(ph * 57) + .018 * Math.sin(ph * 131 + 2) + .38 * flare; };

  /* the logs that are always there */
  const logc = new Float32Array(GW * GH * 3), logm = new Uint8Array(GW * GH), logg = new Float32Array(GW * GH), logp = new Float32Array(GW * GH), lr = random(5);
  for (const [x, y, w, h, seed] of [[20, 49, 40, 8, 1], [47, 51, 39, 8, 2], [31, 43, 40, 7, 3]]) {
    const lw = Math.round(w / k), lh = Math.round(h / k), ox = Math.round(x / k), oy = Math.round(y / k), l = log(lw, lh, seed), off = lr() * 6.3;
    for (let j = 0; j < lh; j++) for (let i = 0; i < lw; i++) if (l.m[j * lw + i] && oy + j < GH) {
      const at = (oy + j) * GW + ox + i;
      logc.set(l.c.subarray((j * lw + i) * 3, (j * lw + i) * 3 + 3), at * 3); logm[at] = 1; logg[at] = l.g[j * lw + i]; logp[at] = off + i * .4;
    }
  }
  /* the back of the firebox */
  const boxDark = new Float32Array(GW * GH * 3), boxAdd = new Float32Array(GW * GH * 3);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const X = Math.round(x * k), Y = Math.round(y * k), row = Y - Y % 6, bk = Y - row < k || (X - (row / 6 % 2) * 6 + 12) % 12 < k ? .55 : 1;
    const near = Math.exp(-(((X - 52) / 40) ** 2 + ((Y - 50) / 34) ** 2)), side = X < 5 || X >= 100;
    const d = bk * (side ? .6 : 1), a = bk * near * (side ? .45 : 1);
    boxDark.set([16 * d, 9 * d, 10 * d], (y * GW + x) * 3); boxAdd.set([66 * a, 24 * a, 10 * a], (y * GW + x) * 3);
  }
  const small = () => { const c = document.createElement("canvas"); c.width = GW; c.height = GH; return c; };
  const back = small(), front = small(), bx = back.getContext("2d"), fx = front.getContext("2d"), bi = bx.createImageData(GW, GH), fi = fx.createImageData(GW, GH);

  /* two little pictures of this frame: the firebox, and the flames that lick over whatever's in it */
  function paint(t) {
    const b = flick(), ph = 6.2831853 * t / 360, B = bi.data, F = fi.data;
    for (let y = 0; y < GH; y++) {
      const Y = y * k, low = clamp((Y - 30) / 10, 0, 1) * clamp((48 - Y) / 7, 0, 1) * .5, lick = clamp((Y - 34) / 12, 0, 1) * .55;
      for (let x = 0; x < GW; x++) {
        const i = y * GW + x, h = heat[i], p = Math.min(255, h * 180 | 0) * 4, a = PAL[p + 3];
        let R = boxDark[i * 3] + boxAdd[i * 3] * b, G = boxDark[i * 3 + 1] + boxAdd[i * 3 + 1] * b, U = boxDark[i * 3 + 2] + boxAdd[i * 3 + 2] * b;
        R += (PAL[p] - R) * a; G += (PAL[p + 1] - G) * a; U += (PAL[p + 2] - U) * a;
        if (logm[i]) {
          const glow = clamp(logg[i] * (.78 + .26 * Math.sin(ph * 80 + logp[i] * .3) + .08 * Math.sin(ph * 217 + logp[i] * 3)) * Math.min(1.25, b), 0, 1);
          const hot = clamp((glow - .7) * 2.5, 0, 1), k = .8 + .5 * b;
          R = logc[i * 3] * k; G = logc[i * 3 + 1] * k; U = logc[i * 3 + 2] * k;
          R += (252 - R) * glow; G += (108 - G) * glow; U += (24 - U) * glow;
          R += (255 - R) * hot; G += (215 - G) * hot; U += (90 - U) * hot;
        }
        const fr = a * clamp((h - .3) * 2.2, 0, 1) * low;
        R += (PAL[p] - R) * fr; G += (PAL[p + 1] - G) * fr; U += (PAL[p + 2] - U) * fr;
        B[i * 4] = R; B[i * 4 + 1] = G; B[i * 4 + 2] = U; B[i * 4 + 3] = 255;
        F[i * 4] = PAL[p]; F[i * 4 + 1] = PAL[p + 1]; F[i * 4 + 2] = PAL[p + 2]; F[i * 4 + 3] = 255 * a * clamp((h - .34) * 1.8, 0, 1) * lick;
      }
    }
    bx.putImageData(bi, 0, 0); fx.putImageData(fi, 0, 0);
  }
  for (let i = 0; i < 600; i++) step(0); /* it's been on a while */
  return { step, paint, flick, back, front };
}
