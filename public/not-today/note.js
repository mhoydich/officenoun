/* the couch on the page, and the note he writes you */
import { C6, FLOOR, ORDER, PILE, SEAT, W, cord, couch, kit, room, say } from "./scene.js";
import { OFF, good, line, long } from "./off.js";
export const CW = 1080, CH = 672, NW = 1080, NH = 1350, TOPY = 156;
const one = (k) => OFF.find((o) => o.k === k) || OFF[2];
/* who = which one's been tapped. lift is how high he's hopping. off says who's got the day off */
export function row(c, { who = "", lift = 0, off = () => true, breath = () => 0 } = {}) {
  const K = kit(c, CW / W, TOPY); room(K, { from: TOPY, to: TOPY + CH / (CW / W), wall: -200 }); couch(K);
  ORDER.forEach((k, i) => { const up = k === who ? lift : breath(i); K.man(k, C6[i], SEAT - up); if (k === "laundry") cord(K, C6[i], SEAT - up); });
  ORDER.forEach((k, i) => { if (!off(k)) PILE[k](K, C6[i], FLOOR + 29, 1); });
  if (who) say(K, off(who) ? one(who).say : one(who).busy, C6[ORDER.indexOf(who)], SEAT - 37, 9.6);
}
export const seat = (x) => ORDER[C6.reduce((b, v, i) => Math.abs(v - x * W) < Math.abs(C6[b] - x * W) ? i : b, 0)];
function wrap(c, s, w) { const o = []; let a = ""; for (const q of s.split(" ")) { const t = a ? a + " " + q : q; if (a && c.measureText(t).width > w) { o.push(a); a = q; } else a = t; } o.push(a); return o; }
export function letter(c, { k, name, now }) {
  const o = one(k), S = 12, K = kit(c, S, 168), F = (w, z) => { c.font = `${w} ${z}px Jost, Futura, sans-serif`; }, t = (s, x, y, col = "#13204d", al = "left") => { c.textAlign = al; c.textBaseline = "alphabetic"; c.fillStyle = col; c.fillText(s, x, y); }, d = good(k, now);
  /* him, twice the size, on his own end of the couch */
  c.save(); c.beginPath(); c.rect(0, 0, NW, 588); c.clip(); const { R, man } = K; R(0, 168, 90, 60, "#ffb3bd"); for (let x = 3; x < 90; x += 10) R(x, 168, 5, 60, "#ffa7b3"); R(0, 197, 90, 20, "#26387a"); R(0, 197, 90, 1, "#3d55a3"); for (const x of [15, 45, 75]) R(x, 198, 1, 15, "#1a2859"); R(0, 212, 90, 6, "#2f4590"); R(0, 212, 90, 1, "#4a63b6"); man(k, 24, 212); if (k === "laundry") { R(24 - 16 + 5, 212, 1, 6, "#000"); }
  const x = 52, y = 174; R(x + 1, y + 1, 28, 32, "#e98b9a"); R(x, y, 28, 32, "#fffaf0"); R(x, y, 28, 9, "#c92c12"); K.text(["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"][d.getMonth()], x + 14, y + 7, 7, "#fffaf0"); K.text(String(d.getDate()), x + 14, y + 28, 23, "#13204d"); c.restore();
  c.fillStyle = "#fffaf0"; c.fillRect(0, 588, NW, NH - 588); c.fillStyle = "#c92c12"; c.fillRect(0, 588, NW, 12);
  F(500, 42); t("To whoever’s asking,", 64, 690, "#5a5f86");
  /* the biggest it can be and still leave room for him to sign it */
  const first = `${d.getMonth() ? "It’s Lunar New Year." : "It’s New Year’s Day."} ${o.why}`; let f = 1.04, L, B, P, z, q, end; do { f -= .04; z = 96 * f; q = 44 * Math.max(.82, f); F(700, z); L = wrap(c, line(k, name), 952); const wide = L.some((v) => c.measureText(v).width > 952); F(500, q); B = wrap(c, first, 945); P = wrap(c, o.plea, 945); end = 690 + 18 + L.length * z * 1.03 + 26 + (B.length + P.length) * q * 1.2 + 8; if (!wide && end <= 1128) break; } while (f > .5);
  let b = 690 + 18 + z * .96; F(700, z); for (const v of L) { t(v, 62, b); b += z * 1.03; } b += 26 - z * .96 + q; F(500, q); for (const v of B) { t(v, 64, b); b += q * 1.2; } b += 8; for (const v of P) { t(v, 64, b); b += q * 1.2; }
  const today = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate(); F(700, 46); t("yours, " + o.who, 64, 1206); F(500, 32); t(today ? `good until midnight, ${long(d)}` : `good on ${long(d)}, and not before`, 64, 1290, "#5a5f86"); t("officenoun.xyz/not-today", 1016, 1290, "#5a5f86", "right");
  c.save(); c.translate(848, 1176); c.rotate(-.09); F(700, 44); const s = o.stamp.toUpperCase(); let e = 44; while (c.measureText(s).width > 300) F(700, --e); const w = c.measureText(s).width + 44; c.strokeStyle = "#c92c12"; c.lineWidth = 7; c.strokeRect(-w / 2, -42, w, 78); c.fillStyle = "#c92c12"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText(s, 0, 13); c.restore();
}
