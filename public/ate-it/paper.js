/* the front page. the same one on your screen and in the picture you send */
import { R, noun } from "../chairs/room.js";
import { face, says } from "./words.js";
export const W = 1080, H = 1350; const INK = "#1f1d29", GREY = "#a9a493";
export const load = () => Promise.all(["700 60px Jost", "500 30px Jost"].map((f) => document.fonts.load(f))).catch(() => {});
const SYS = 'Jost, "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Apple SD Gothic Neo", "PingFang SC", "Noto Sans CJK JP", "Noto Sans JP", "Noto Sans Thai", sans-serif', font = (s, z, w) => /[^\u0000-\u024f\u1e00-\u1eff\u2000-\u206f]/.test(s) ? `${w === 700 ? 900 : 500} ${Math.round(z * .88)}px ${SYS}` : `${w} ${z}px ${SYS}`;
function fit(c, s, z, room, w = 700) { do c.font = font(s, z, w); while (c.measureText(s).width > room && z-- > 15); return z; }
const photos = new Map(); function photo(seed) { if (photos.has(seed)) return photos.get(seed); const Z = 12, a = document.createElement("canvas"); a.width = a.height = 32 * Z; const k = a.getContext("2d"); k.fillStyle = "#d9d4c6"; k.fillRect(0, 0, 384, 384); noun(k, face(seed), 16 * Z, 32 * Z, Z, false); const d = k.getImageData(0, 0, 384, 384), p = d.data; for (let i = 0; i < p.length; i += 4) { const v = Math.max(0, Math.min(255, (p[i] * .299 + p[i + 1] * .587 + p[i + 2] * .114 - 128) * 1.12 + 128)); p[i] = v; p[i + 1] = v * .985; p[i + 2] = v * .95; } k.putImageData(d, 0, 0); if (photos.size > 24) photos.clear(); photos.set(seed, a); return a; }
export function front(c, m, { k = 1, turn = 0, day = "", foot = "" } = {}) {
  const t = says(m); c.setTransform(1, 0, 0, 1, 0, 0); R(c, 0, 0, W, H, "#26387a"); c.fillStyle = "#2c4189"; for (let i = 1; i < 24; i += 2) { const a = i / 24 * Math.PI * 2; c.beginPath(); c.moveTo(540, 675); c.lineTo(540 + Math.cos(a) * 1400, 675 + Math.sin(a) * 1400); c.lineTo(540 + Math.cos(a + .262) * 1400, 675 + Math.sin(a + .262) * 1400); c.fill(); }
  c.save(); c.translate(540, 662); c.rotate(-.035 + turn); c.scale(k, k); R(c, -428, -572, 880, 1172, "#00000033"); R(c, -440, -586, 880, 1172, "#f4efdf"); c.fillStyle = INK; c.textAlign = "center"; c.textBaseline = "alphabetic";
  fit(c, t.paper, 84, 800); c.fillText(t.paper, 0, -500); R(c, -404, -472, 808, 5, INK); if (day) { fit(c, day, 32, 780, 500); c.fillText(day, 0, -434); } R(c, -404, -420, 808, 3, INK);
  /* a tail on a letter needs room */ const z = fit(c, t.head, /[gjpqy]/.test(t.head) ? 138 : 190, 800); c.fillText(t.head, 0, -322 + z * .5); if (t.sub) { fit(c, t.sub, 48, 800, 500); c.fillText(t.sub, 0, -178); }
  c.imageSmoothingEnabled = false; c.drawImage(photo(m.seed), -404, -138, 490, 490); R(c, -404, 352, 490, 4, INK); for (let i = 0; i < 17; i++) R(c, 114, -134 + i * 29, i % 6 === 5 ? 160 : 290, 11, GREY); for (let i = 0; i < 7; i++) { R(c, -404, 384 + i * 26, i === 6 ? 150 : 388, 10, GREY); R(c, 16, 384 + i * 26, i === 6 ? 260 : 388, 10, GREY); } c.restore();
  if (foot) { c.font = "500 30px Jost"; c.fillStyle = "#fffaf0"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText(foot, 540, 1332); }
}
