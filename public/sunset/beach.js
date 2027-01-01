/* six of them on the sand, watching it go. everything's squares, and the light goes by where the sun is */
import { grid } from "/returns/art.js";
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, cl = (k) => Math.min(1, Math.max(0, k));
export const SIX = [["pencil", "blue sky", "pencil tip", "square red"], ["couch", "blue sky", "couch", "square red"], ["owl", "slimegreen", "owl", "square yellow saturated"], ["mug", "orange", "mug", "square black"], ["gavel", "redpinkish", "gavel", "square blue"], ["watch", "teal", "watch", "square black"]];
const MEN = SIX.map(([id, body, head, glasses]) => [id, grid({ body, head, glasses }).map((r) => r.map((c) => c && hex(c.length === 4 ? "#" + [...c.slice(1)].map((q) => q + q).join("") : c)))]);
export const AT = [17, 46, 75, 104, 133, 163]; /* where they stand, across */
/* the sky from the top down, by how high the sun is, in degrees. and what the light does to everybody */
const SKY = [[-18, "#0b1533", "#0f1b42", "#13204d", "#1b2a60"], [-9, "#121c49", "#22285f", "#43366f", "#8c4568"], [-4, "#1f2a66", "#55407f", "#b3567a", "#f58a5c"], [-.8, "#35468f", "#8a5a9e", "#ef7a62", "#ffb54d"], [3, "#4a68b4", "#b07fae", "#ff9f6b", "#ffcf63"], [8, "#4f8bd0", "#8fbfe0", "#ffd9a0", "#ffe29a"], [16, "#4a98dc", "#7fc0ea", "#b9e0f0", "#dff2ef"]].map(([a, ...c]) => [a, c.map(hex)]);
const LIGHT = [[-18, [.5, .55, .8]], [-7, [.7, .66, .88]], [-2, [.9, .8, .87]], [1, [1, .9, .82]], [8, [1, .97, .93]], [16, [1, 1, 1]]];
/* the sea, far off and close to. and the sun itself */
const SEA = [[-18, "#16224f", "#0c1538"], [-7, "#4f3d78", "#1c245c"], [-.8, "#c0667c", "#30407f"], [3, "#d9937c", "#37589c"], [8, "#8fbcc8", "#2f72b0"], [16, "#6fbedc", "#2176ba"]].map(([a, ...c]) => [a, c.map(hex)]), SUN = [[-.8, "#ff4a2c"], [-.2, "#ff6a30"], [2, "#ff9438"], [5, "#ffc24a"], [10, "#fff0b4"]].map(([a, c]) => [a, hex(c)]);
/* how far the middle of it is above the water, in squares. it comes down slowly, and then the last bit takes three minutes, like the real one */
export const height = (alt, r = 13) => alt >= -.3 ? r + (alt + .3) * 3.1 : r - Math.min(1.2, (-.3 - alt) / .533) * 2 * r;
const between = (T, a, f) => { if (a <= T[0][0]) return T[0][1]; for (let i = 1; i < T.length; i++) if (a <= T[i][0]) return f(T[i - 1][1], T[i][1], (a - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return T[T.length - 1][1]; };
/* c is the big canvas. alt: how high the sun is. lean: 1 if it comes down from the left, as it does north of the equator. who: who's there */
export function beach(c, { W = 180, H = 160, S = 6, horizon = 88, shore = 112, feet = 153, alt = 4, t = 0, lean = 1, cx = 112, who = SIX.map((s) => s[0]), flash = 0, hop = {}, sun = true, plane = null } = {}) {
  const px = new Uint8ClampedArray(W * H * 4), put = (x, y, q, a = 1) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = (y * W + x) * 4; for (let k = 0; k < 3; k++) px[i + k] = a === 1 ? q[k] : px[i + k] * (1 - a) + q[k] * a; px[i + 3] = 255; }, box = (x, y, w, h, q, a) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(x + i, y + j, q, a); };
  const sky = between(SKY, alt, (a, b, k) => a.map((q, i) => mix(q, b[i], k))), at = (f) => { const v = cl(f) * 3, i = Math.min(2, Math.floor(v)); return mix(sky[i], sky[i + 1], v - i); }, N = 13;
  for (let y = 0; y < horizon; y++) for (let x = 0; x < W; x++) { const f = y / horizon * N; put(x, y, at(Math.floor(f + (sd(x * 1.7 + y * 91.3) - .5) * .9) / (N - 1))); }
  /* stars, once it's dark enough */ if (alt < -5) for (let i = 0; i < W * .5; i++) { const y = sd(i * 8.1) * horizon * .82, on = cl((-5 - alt - sd(i * 5.3) * 6) / 4) * (.6 + .4 * Math.sin(t * 2 + i)); if (on > 0) put(sd(i * 3.3) * W, y, [255, 238, 203], on * (1 - y / horizon * .5)); }
  /* the sun. twelve squares across and then some */
  const r = 13, k = 3.1, sx = cx - lean * Math.min(70, Math.max(-20, alt * k * .67)), sy = Math.round(horizon - height(alt, r)), disc = between(SUN, alt, mix), glow = sky[3];
  if (sun && alt > -.833) { for (let y = -30; y <= 30; y++) for (let x = -30; x <= 30; x++) { const d = Math.hypot(x, y); if (d > r && d < 30 && sy + y < horizon) put(sx + x, sy + y, mix(disc, glow, .5), Math.round((1 - (d - r) / 17) * 4) / 4 * .42); } for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + 4 && sy + y < horizon) put(sx + x, sy + y, disc); }
  if (flash) { box(sx - 6, horizon - 1, 12, 1, [126, 255, 150]); box(sx - 3, horizon - 2, 6, 1, [126, 255, 150]); }
  /* a tanker, and a plane that's just left */
  const dark = mix(sky[2], [20, 24, 60], .72); box(20, horizon - 2, 21, 2, dark); box(35, horizon - 6, 4, 4, dark); box(37, horizon - 8, 1, 2, dark); box(24, horizon - 3, 1, 1, dark); box(29, horizon - 3, 1, 1, dark);
  const [fx, fy] = plane || [(t * 2.2 + 30) % 260 - 20, horizon * .42 - ((t * 2.2 + 30) % 260 - 20) * .13]; box(fx, fy, 5, 1, mix(sky[0], [255, 255, 255], .75)); put(fx, fy - 1, mix(sky[0], [255, 255, 255], .75)); put(fx + 2, fy + 1, mix(sky[0], [255, 255, 255], .6)); if (alt < 2 && Math.floor(t * 1.4) % 2) put(fx + 5, fy, [255, 95, 63]);
  /* the sea, and the sun on it */
  const [near, deep] = between(SEA, alt, (a, b, q) => a.map((v, i) => mix(v, b[i], q))); for (let y = horizon; y < shore; y++) for (let x = 0; x < W; x++) { const f = (y - horizon) / (shore - horizon), w = Math.sin(x * .35 + y * 2.1 + t * 1.6 + sd(y * 3.1) * 9) + Math.sin(x * .11 - t * .9 + y); put(x, y, mix(near, deep, cl(f * .9 + (w > 1.1 ? -.22 : w < -1.2 ? .14 : 0)))); }
  if (sun && alt > -1.6) { const a = cl((alt + 1.6) / 1.4); for (let y = horizon; y < shore; y++) { const f = (y - horizon) / (shore - horizon), half = 5 + f * 13; for (let x = -half; x <= half; x++) if (sd(x * 2.3 + y * 17.7 + Math.floor(t * 5 + y) * 3.9) < .62 - Math.abs(x) / half * .45) put(sx + x, y, mix(disc, hex("#ffe39a"), .5), a * .9); } }
  box(0, horizon, W, 1, mix(sky[3], deep, .45));
  /* the sand, with the last wave on it */
  const sand = hex("#e9c68e"), wet = mix(hex("#b98f66"), sky[3], .25); for (let y = shore; y < H; y++) for (let x = 0; x < W; x++) { const g = sd(x * 3.1 + y * 57.7); put(x, y, g < .05 ? hex("#d9b27a") : g > .965 ? hex("#f6dbab") : sand); } for (let x = 0; x < W; x++) { const e = Math.round(2.5 + Math.sin(x * .09 + t * .5) * 1.4 + Math.sin(t * .8) * 1.8); box(x, shore, 1, e + 3, wet); box(x, shore, 1, e, mix(near, deep, .35)); put(x, shore + e, [255, 250, 240]); if (sd(x * 7.7) < .4) put(x, shore + e + 1, [255, 250, 240]); }
  /* them, and how long they are on the sand */
  const long = alt > -.833 && sun ? Math.min(40, 5 / Math.tan(Math.max(1.5, alt) * .0349)) : 0;
  MEN.forEach(([id, g], i) => { if (!who.includes(id)) return; const x = AT[i] - 16, y = feet - 32 - (hop[id] || 0); for (let q = 0; q < Math.min(long, H - feet); q++) box(AT[i] - 6 - q * .55 * lean, feet + q, 12, 1, [120, 78, 70], .5); box(AT[i] - 8, feet, 15, 1, [120, 78, 70], .6); g.forEach((row, j) => row.forEach((col, n) => { if (col) put(x + n, y + j, col); })); });
  /* the light */ const L = between(LIGHT, alt, (a, b, q) => mix(a, b, q)); for (let y = shore; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; for (let q = 0; q < 3; q++) px[i + q] *= L[q]; } 
  const small = beach.small ||= document.createElement("canvas"); small.width = W; small.height = H; small.getContext("2d").putImageData(new ImageData(px, W, H), 0, 0); c.imageSmoothingEnabled = false; c.drawImage(small, 0, 0, W * S, H * S); return { sx, sy, top: sky[0] };
}
/* somebody says something. it points at whoever said it */
export function says(c, words, who, { S = 6, feet = 153, z = 54, W = 180, up = 0 } = {}) {
  const i = SIX.findIndex((s) => s[0] === who); c.font = `700 ${z}px Jost`; const w = Math.ceil(c.measureText(words).width) + 48, h = z + 40, mid = AT[i] * S, x = Math.max(18, Math.min(W * S - w - 18, mid - w / 2)), y = (feet - 38) * S - h - 20 - up;
  c.fillStyle = "#13204d"; c.fillRect(x - 6, y - 6, w + 12, h + 12); c.fillRect(mid - 18, y + h, 36, 24); c.fillStyle = "#fffaf0"; c.fillRect(x, y, w, h); c.fillRect(mid - 12, y + h - 2, 24, 20); c.fillStyle = "#13204d"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText(words, x + w / 2, y + h / 2 + z * .345);
}
