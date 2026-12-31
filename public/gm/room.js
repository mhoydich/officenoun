/* the room, drawn to fit whatever shape the screen is. the window's always in the middle of it */
import { CAST } from "./cast.js";
import { THINGS } from "./things.js";
export const WX = 150, WY = 292, WW = 780, WH = 624, SILL = WY + WH + 20, FLOOR = 1120, W = 1080, H = 1350, PX = "abcdefghijklmnopqrstuvwxyz";
const sheet = (w, h = w) => { const o = document.createElement("canvas"); o.width = w; o.height = h; return o; }, cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), back = (k) => k <= 0 ? 0 : k >= 1 ? 1 : 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2, ease = (k) => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
export { cl, back, ease };
const nouns = {}, things = {};
function rooster(px, blink, look) {
  const id = `${px} ${blink} ${look}`; if (nouns[id]) return nouns[id]; const Z = CAST.cock, s = sheet(32 * px), g = s.getContext("2d"), col = (v) => "#" + Z.colors[PX.indexOf(v)];
  Z.rows.forEach((r, y) => [...r].forEach((v, x) => { if (v !== ".") { g.fillStyle = col(v); g.fillRect(x * px, y * px, px, px); } }));
  for (const e of [11, 18]) { if (blink) { g.fillStyle = col(Z.rows[11][12]); g.fillRect(e * px, 12 * px, 4 * px, blink === 2 ? 2 * px : 4 * px); if (blink === 2) { g.fillStyle = "#fff"; g.fillRect(e * px, 14 * px, 2 * px, 2 * px); g.fillStyle = "#000"; g.fillRect((e + 2) * px, 14 * px, 2 * px, 2 * px); } } else if (look) { g.fillStyle = "#fff"; g.fillRect(e * px, 12 * px, 4 * px, 4 * px); g.fillStyle = "#000"; g.fillRect((e + 2) * px, 12 * px, 2 * px, 2 * px); } }
  return nouns[id] = s;
}
export function thing(k, line = 5) {
  const id = k + line; if (things[id]) return things[id]; const t = THINGS[k], p = t.px, w = Math.max(...t.art.map((r) => r.length)), h = t.art.length, s = sheet((w + 2) * p, (h + 1) * p), g = s.getContext("2d"); g.translate(p, p);
  for (const pass of [0, 1]) t.art.forEach((r, y) => [...r].forEach((v, x) => { if (v === "." || (!pass && y < (t.bare || 0))) return; if (pass) { g.fillStyle = t.pal[v]; g.fillRect(x * p, y * p, p, p); } else { g.fillStyle = "rgba(38,20,10,.85)"; g.fillRect(x * p - line, y * p - line, p + line * 2, p + (y === h - 1 ? line : line * 2)); } }));
  return things[id] = s;
}
function folds(g, x, y, w, h, n) { for (let i = 0; i < n; i++) { const u = i / n, L = g.createLinearGradient(x + u * w, 0, x + (u + 1 / n) * w, 0); L.addColorStop(0, "#b9331f"); L.addColorStop(.45, "#ff7757"); L.addColorStop(1, "#a92c1a"); g.fillStyle = L; g.beginPath(); g.moveTo(x + u * w, y); g.lineTo(x + (u + 1 / n) * w + .6, y); g.lineTo(x + (u + 1 / n) * w + .6, y + h - 9 * Math.sin((i + 1) * 1.7)); g.quadraticCurveTo(x + (u + .5 / n) * w, y + h + 16, x + u * w, y + h - 9 * Math.sin(i * 1.7)); g.fill(); } }

/* how the room sits on this screen: s is the scale, x and y where its corner goes, vw and vh how much of it there is */
export function fit(w, h) { const s = Math.min(w / W, h / H), vw = w / s, vh = h / s; return { s, vw, vh, x: (vw - W) / 2, y: vh > H ? Math.min(215, (vh - H) * .42) : 0 }; }
let walls = null;
function wall(F, w, h) {
  const id = [w, h].join(); if (walls && walls.id === id) return walls.c; const c = sheet(w, h), g = c.getContext("2d"), fy = FLOOR + F.y, end = F.vh; g.scale(F.s, F.s); g.fillStyle = "#f7dca0"; g.fillRect(0, 0, F.vw, end);
  for (let x = (F.x + 10) % 96 - 96; x < F.vw; x += 96) { g.fillStyle = "rgba(255,255,255,.20)"; g.fillRect(x, 0, 48, fy); }
  g.fillStyle = "#fbf3df"; g.fillRect(0, fy - 34, F.vw, 34); g.fillStyle = "#d9c79d"; g.fillRect(0, fy - 6, F.vw, 6); g.fillStyle = "#b06a3c"; g.fillRect(0, fy, F.vw, end - fy); let s = 9; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  for (let y = fy; y < end; y += 52) { g.fillStyle = "rgba(60,24,4,.35)"; g.fillRect(0, y, F.vw, 3); for (let i = 0; i < 4 * F.vw / W; i++) g.fillRect(r() * F.vw, y, 3, 52); for (let i = 0; i < 40 * F.vw / W; i++) { g.fillStyle = `rgba(${r() < .5 ? "255,210,160" : "60,24,4"},.10)`; g.fillRect(r() * F.vw, y + 4 + r() * 46, 30 + r() * 130, 2); } }
  walls = { id, c }; return c;
}

/* s: { t, open 0-1, sway, light 0-1, moon, view, thing, hop, him: { x 0-1, step, tug, look, blink } or null, flash } */
export function draw(cv, s) {
  const c = cv.getContext("2d"), w = cv.width, h = cv.height, F = fit(w, h); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.imageSmoothingEnabled = true; c.drawImage(wall(F, w, h), 0, 0); const base = () => c.setTransform(F.s, 0, 0, F.s, F.x * F.s, F.y * F.s); base();
  const all = [-F.x, -F.y, F.vw, F.vh], o = s.open;
  c.fillStyle = "#fbf3df"; c.fillRect(WX - 30, WY - 30, WW + 60, WH + 60); c.fillStyle = "#d9c79d"; c.fillRect(WX - 8, WY - 8, WW + 16, WH + 16); c.fillStyle = s.moon ? "#1a2140" : "#cfd9dd"; c.fillRect(WX, WY, WW, WH); if (s.view) c.drawImage(s.view, WX, WY, WW, WH);
  c.fillStyle = "#fbf3df"; c.fillRect(WX, WY + WH * .36 - 6, WW, 12); c.fillStyle = "rgba(90,60,20,.25)"; c.fillRect(WX, WY + WH * .36 + 6, WW, 4);
  const cw = mix(WW / 2 + 34, 104, o), sw = s.sway || 0; c.save(); c.shadowColor = "rgba(40,20,0,.35)"; c.shadowBlur = 22 * F.s; c.shadowOffsetY = 8 * F.s; folds(c, WX - 32 + sw * .3, WY - 52, cw + sw, WH + 78, 7); folds(c, WX + WW + 32 - cw + sw * .3, WY - 52, cw - sw, WH + 78, 7); c.restore(); c.fillStyle = "#7a4a22"; c.fillRect(WX - 74, WY - 74, WW + 148, 20); c.beginPath(); c.arc(WX - 78, WY - 64, 19, 0, 7); c.arc(WX + WW + 78, WY - 64, 19, 0, 7); c.fill();
  c.fillStyle = "#fbf3df"; c.fillRect(WX - 62, SILL + 10, WW + 124, 30); c.fillStyle = "#d9c79d"; c.fillRect(WX - 62, SILL + 40, WW + 124, 9);
  if (s.thing) { const T = thing(s.thing), tx = WX + WW - 76 - T.width; c.save(); c.fillStyle = "rgba(40,20,0,.28)"; c.beginPath(); c.ellipse(tx + T.width / 2, SILL + 14, T.width * .42, 9, 0, 0, 7); c.fill(); c.imageSmoothingEnabled = false; c.drawImage(T, tx, SILL + 12 - T.height - 26 * (s.hop || 0)); c.restore(); }
  const day = s.light; if (day > 0) { c.save(); c.globalCompositeOperation = s.moon ? "source-over" : "soft-light"; c.globalAlpha = day; const L = c.createLinearGradient(0, SILL, 0, H); if (s.moon) { L.addColorStop(0, "rgba(190,206,255,0)"); L.addColorStop(.35, "rgba(190,206,255,.34)"); L.addColorStop(1, "rgba(190,206,255,.12)"); } else { L.addColorStop(0, "rgba(255,244,200,0)"); L.addColorStop(.35, "rgba(255,240,190,.95)"); L.addColorStop(1, "rgba(255,240,190,.55)"); } c.fillStyle = L; const b = Math.max(H, F.vh - F.y), k = (b - SILL) / (H - SILL); for (const [a, z] of [[WX + 10, WX + WW / 2 - 16], [WX + WW / 2 + 16, WX + WW - 10]]) { c.beginPath(); c.moveTo(a, SILL + 50); c.lineTo(z, SILL + 50); c.lineTo(z + 130 * k, b); c.lineTo(a + 40 * k, b); c.fill(); } c.restore(); }
  const him = s.him, tug = him ? him.tug || 0 : 0, cx = WX - 40, cy = mix(700, 760, tug); c.strokeStyle = "#fbf3df"; c.lineWidth = 6; c.beginPath(); c.moveTo(cx, WY - 56); c.lineTo(cx, cy); c.stroke(); c.fillStyle = "#ffc61a"; c.beginPath(); c.arc(cx, cy + 12, 15, 0, 7); c.fill();
  if (him) { const k = Math.max(1, Math.round(13 * F.s)), nx = mix(-F.x - 230, 262, him.x), feet = 1262, st = him.x > 0 && him.x < 1 ? Math.abs(Math.sin(him.x * Math.PI * 4)) : 0; c.save(); c.fillStyle = "rgba(40,20,0,.30)"; c.beginPath(); c.ellipse(nx, feet, 117, 20, 0, 0, 7); c.fill(); const tilt = -.09 * tug + (him.x < 1 ? .035 * Math.sin(him.x * Math.PI * 8) : 0), img = rooster(k, him.blink || 0, him.look || 0); c.setTransform(1, 0, 0, 1, Math.round((F.x + nx) * F.s), Math.round((F.y + feet - st * 20 + tug * 6) * F.s)); if (tilt) c.rotate(tilt); c.imageSmoothingEnabled = false; c.drawImage(img, -16 * k, -32 * k); c.restore(); base(); }
  const dark = 1 - (s.moon ? day * .34 : day); if (dark > 0) {
    c.save(); c.globalCompositeOperation = "multiply"; c.fillStyle = `rgba(20,26,74,${dark * .93})`; if (s.moon && o > .3) { c.beginPath(); c.rect(...all); c.rect(WX + cw - 34, WY, WW - 2 * cw + 68, WH); c.fill("evenodd"); } else c.fillRect(...all); c.restore();
    if (!s.moon && s.gap) { c.save(); c.globalAlpha = dark * s.gap; c.globalCompositeOperation = "screen"; c.shadowColor = "#ffcf6a"; c.shadowBlur = 40 * F.s; c.fillStyle = "rgba(255,205,110,.55)"; c.fillRect(WX + WW / 2 - 3, WY - 40, 6, WH + 50); c.fillStyle = "rgba(255,205,110,.35)"; c.fillRect(WX - 20, SILL + 2, WW + 40, 5); c.restore(); }
  }
  if (s.flash > 0) { c.fillStyle = `rgba(255,246,214,${.62 * s.flash})`; c.fillRect(...all); }
  if (day > .5 && !s.moon) for (let i = 0; i < 26; i++) { const a = i * 2.399, x = WX + 40 + (i * 137.5 % 760) + 16 * Math.sin(s.t * .6 + a), y = 760 + (i * 91.7 + s.t * (9 + i % 5)) % 470; c.fillStyle = `rgba(255,250,225,${.5 * (.5 + .5 * Math.sin(s.t * 1.3 + a)) * day})`; c.beginPath(); c.arc(x, y, 1.6 + i % 3, 0, 7); c.fill(); }
}
