/* a dark room, a screen with names going up it, and people who stay to read them.
   the audience and the gaslights are Georges Seurat's, from Circus Sideshow, 1887 to 1888. */
export const INK = "#fff1d2", AMBER = "#ffb81f";
const art = {}, pic = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => i); }, cl = (v) => Math.min(1, Math.max(0, v));
export async function load(at = "/credits/") {
  [art.front, art.gas] = await Promise.all([pic(at + "front.webp"), pic(at + "gas.webp")]);
  await Promise.all(["400 90px Marquee", "700 60px Jost", "500 40px Jost"].map((f) => document.fonts.load(f)));
}
const SANS = "Jost,Futura,'Avenir Next',sans-serif", SHOW = "Marquee,Georgia,serif";
function fit(c, t, w, z, min, face) { do c.font = face.replace("#", z.toFixed(1)); while (c.measureText(t).width > w && (z *= .96) > min); return z; }
/* works out where everything sits. u is one hundredth of the screen's width. */
export function layout(c, items, W) {
  const u = W / 100, w = W * .86, out = []; let y = 0; const put = (o) => out.push(o);
  for (const i of items) {
    if (i.k === "gap") y += i.h * u;
    else if (i.k === "title") { const z = fit(c, i.t, w, (i.z || 27) * u, 3 * u, `400 #px ${SHOW}`); y += z * 1.02; put({ y: y - z * .16, z, t: i.t, face: `400 ${z}px ${SHOW}`, fill: i.fill || INK }); if (i.s) { const s = fit(c, i.s, w, 4.6 * u, 2 * u, `700 #px ${SANS}`); y += s * 1.35; put({ y: y - s * .2, z: s, t: i.s, face: `700 ${s}px ${SANS}`, fill: AMBER }); } }
    else if (i.k === "line") { const j = fit(c, i.job, w, 4.1 * u, 2 * u, `500 #px ${SANS}`); y += j * 1.25; put({ y: y - j * .22, z: j, t: i.job, face: `500 ${j}px ${SANS}`, fill: AMBER }); const z = fit(c, i.who, w, 8.8 * u, 2.6 * u, `700 #px ${SANS}`); y += z * 1.06; put({ y: y - z * .2, z, t: i.who, face: `700 ${z}px ${SANS}`, fill: INK, who: i.who }); y += 4.6 * u; }
    else if (i.k === "note") { const z = fit(c, i.t, w, 4.5 * u, 2 * u, `500 #px ${SANS}`); y += z * 1.3; put({ y: y - z * .2, z, t: i.t, face: `500 ${z}px ${SANS}`, fill: i.fill || "#cdbfa6" }); }
    else if (i.k === "cols") { const n = i.n || 2, z = (i.z || 3.5) * u, step = w / n; i.list.forEach((t, k) => { const col = k % n; if (!col) y += z * 1.42; const q = fit(c, t, step * .96, z, z * .45, `700 #px ${SANS}`); put({ y: y - z * .2, z: q, t, x: (W - w) / 2 + step * (col + .5), face: `700 ${q}px ${SANS}`, fill: INK }); }); y += 3 * u; }
  }
  return { out, h: y, W };
}
/* the wall, dot by dot */
const walls = new Map();
function wall(W, H, s) {
  const key = `${W}x${H}`; if (walls.has(key)) return walls.get(key); const e = document.createElement("canvas"); e.width = W; e.height = H; const c = e.getContext("2d"); c.fillStyle = "#171433"; c.fillRect(0, 0, W, H); let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, pal = ["#2a2f6b", "#35264f", "#6b3547", "#a5583a", "#31507a", "#1f2350", "#77602f"], n = Math.min(26000, W * H / (15 * s * s));
  for (let i = 0; i < n; i++) { c.globalAlpha = .28 + .5 * rnd(); c.fillStyle = pal[Math.floor(rnd() ** 1.5 * pal.length)]; c.beginPath(); c.ellipse(rnd() * W, rnd() * H, (1 + rnd() * 1.4) * s, (.8 + rnd()) * s, rnd() * 3, 0, 7); c.fill(); }
  walls.clear(); walls.set(key, e); return e;
}
/* where the ten of them sit, across the strip */
const SEATS = [.045, .135, .235, .315, .445, .565, .635, .715, .815, .945];
/* o: { roll, y how far it's gone, t seconds, lights 0 to 1, clap 0 to 1, beam 0 to 1 } */
export function draw(c, W, H, o) {
  const s = W / 1080 * (W > H ? .72 : 1), t = o.t || 0, L = o.lights || 0, beam = o.beam ?? 1; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  c.drawImage(wall(W, H, Math.max(1, s)), 0, 0); c.fillStyle = `rgba(6,6,22,${.62 - .38 * L})`; c.fillRect(0, 0, W, H);
  const gh = Math.max(W * art.gas.height / art.gas.width, H * .042), gw = gh * art.gas.width / art.gas.height; c.globalAlpha = .2 + .8 * L * (.94 + .06 * Math.sin(t * 13)); for (let x = -(gw - W) / 2; x < W; x += gw) c.drawImage(art.gas, x, 0, gw, gh); c.globalAlpha = 1;
  /* the front row */ const fs = Math.max(W / art.front.width, H * .215 / art.front.height), fw = art.front.width * fs, fh = art.front.height * fs, fx = Math.min(0, Math.max(W - fw, W * .5 - fw * .445)), fy = H - fh + 5 * s;
  /* the screen */ const pad = W > H ? W * .14 : W * .037, x = pad, y = gh + H * .018, w = W - pad * 2, h = fy + fh * .5 - y, f = 1 - .035 * (.5 + .5 * Math.sin(t * 61)) * (.6 + .4 * Math.sin(t * 7.3)), wx = Math.sin(t * 5.1) * .8 * s, wy = Math.sin(t * 6.7 + 1) * .9 * s;
  c.save(); c.shadowColor = `rgba(255,214,150,${.32 * beam})`; c.shadowBlur = 46 * s; c.fillStyle = "#0b0a10"; c.fillRect(x, y, w, h); c.restore(); c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
  const g = c.createRadialGradient(x + w / 2, y + h * .45, 0, x + w / 2, y + h * .45, Math.max(w, h) * .72); g.addColorStop(0, `rgba(104,80,58,${.62 * f * Math.max(.45, beam)})`); g.addColorStop(1, "rgba(16,12,16,0)"); c.fillStyle = g; c.fillRect(x, y, w, h);
  if (o.roll) { const R = o.roll, off = y - o.y + wy, rx = x + (w - R.W) / 2 + wx; c.textAlign = "center"; c.textBaseline = "alphabetic"; for (const i of R.out) { const q = i.y + off; if (q < y - 10 || q - i.z > y + h + 10) continue; const e = Math.min(cl((q - y) / (h * .09)), cl((y + h - fh * .5 - q + i.z * .9) / (h * .05))); if (e <= 0) continue; c.globalAlpha = e * f * beam; c.font = i.face; c.fillStyle = i.fill; c.fillText(i.t, rx + (i.x ?? R.W / 2), q); } c.globalAlpha = 1; }
  if (o.over) { c.save(); c.globalAlpha = f; o.over(c, x, y, w, h - fh * .5, s); c.restore(); }
  /* dust, and a scratch now and then */ let r = Math.floor(t * 18) * 9301 + 49297; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280; for (let i = 0; i < 5; i++) if (rnd() < .5) { c.globalAlpha = .35 * rnd() * beam; c.fillStyle = "#ffeccb"; c.fillRect(x + rnd() * w, y + rnd() * h, (1 + rnd() * 3) * s, (1 + rnd() * 5) * s); } if (Math.sin(t * .9) > .72) { c.globalAlpha = .10 * beam; c.fillRect(x + w * (.31 + .01 * Math.sin(t * 3)), y, 1.4 * s, h); } c.restore(); c.globalAlpha = 1;
  /* people, who bounce a bit when they clap */ const n = Math.ceil(fw / Math.max(3, 4 * s)), sw = art.front.width / n, dw = fw / n, k = o.clap || 0;
  for (let i = 0; i < n; i++) { const p = (i + .5) / n, px = fx + i * dw; if (px > W || px + dw < 0) continue; let dy = 0; SEATS.forEach((q, j) => { const d = (p - q) / .042; if (Math.abs(d) < 3) dy += Math.exp(-d * d) * (Math.sin(t * .8 + j * 1.9) * 1.1 + (k ? -Math.abs(Math.sin(t * (8.5 + j * .37) + j)) * 9 * k : 0)); }); c.drawImage(art.front, i * sw, 0, sw, art.front.height, px, fy + (dy + (k ? 2 : 0)) * s, dw + .6, fh); }
  /* it's dark down there */ const d = c.createLinearGradient(0, fy, 0, H); d.addColorStop(0, "rgba(6,6,24,0)"); d.addColorStop(1, `rgba(6,6,24,${.42 - .3 * L})`); c.fillStyle = d; c.fillRect(0, fy, W, H - fy);
  return { x, y, w, h: h - fh * .5, top: y, seats: fy };
}
