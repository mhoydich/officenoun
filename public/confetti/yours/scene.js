/* this bit's yours. he's got you a broom */
import { clock, him, head, street, neon, kit, sd, COL, GW } from "../../one-night/scene.js";
export const LAST = 10;
/* what: ask, yours, none, ours. big is what it says on the sign */
export function scene(c, what = "ask", big = "", T = 5, hm = [12, 0]) {
  const k = kit(c), { R, disc, line, text, say, tag } = k, some = what === "yours"; street(k, 1, T, LAST); neon(k, 1, T, LAST); clock(k, 148, 88, 19, hm[0], hm[1], null, 1);
  /* what came down */ for (let i = 0; i < 200; i++) R(sd(i * 2.9) * GW, 188 + sd(i * 7.3) * 36, 2, 1, COL[i % 7]);
  if (some || what === "ask") {
    /* the bit he's marked out, in chalk */ const x0 = (y) => 104 - (y - 194) * .55, x1 = (y) => 172 + (y - 194) * .22; for (let y = 194; y <= 221; y++) { for (let i = 0; i < 26; i++) { const q = sd(i * 5.7 + y * 3.1); R(x0(y) + 2 + q * (x1(y) - x0(y) - 4), y, 2, 1, COL[Math.floor(sd(i + y * 9.7) * 7)]); } R(x0(y), y, 1, 1, "#fffaf0"); R(x1(y), y, 1, 1, "#fffaf0"); } for (const y of [194, 221]) for (let x = x0(y); x < x1(y); x++) if (sd(x * 3.3 + y) > .12) R(x, y, 1, 1, "#fffaf0");
    for (const [x, y] of [[104, 195], [170, 195], [89, 222], [173, 222]]) { R(x - 5, y - 1, 11, 2, "#c9471f"); for (let i = 0; i < 11; i++) R(x - 4 + Math.floor(i * .36), y - 2 - i, 9 - Math.floor(i * .36) * 2, 1, i > 3 && i < 7 ? "#fffaf0" : "#ff6a2f"); }
  }
  if (some) { /* the sign in it */ R(131, 178, 2, 32, "#8a5a34"); R(108, 160, 48, 22, "#fffaf0"); R(108, 160, 48, 1, "#c92c12"); R(108, 181, 48, 1, "#c92c12"); let z = 84; do { z -= 2; c.font = `700 ${z}px Jost`; } while (c.measureText(big).width > 264); text(big, 132 * 6, 171 * 6 + z * .36, z, "#13204d", "center"); }
  /* him, and his own broom */ disc(38, 220, 30, 3, "#3b3f6e"); if (what === "none" || what === "ours") him(k, 10, 221, { swing: Math.sin(T / LAST * 6.283 * 6) }); else { him(k, 10, 221, { broom: false }); if (some) { /* yours has a bow on */ line(82, 142, 82, 211, 2, "#c98a4a", "#a86d38"); head(k, 70, 211, 0); for (const s of [-1, 1]) { disc(83 + s * 6, 152, 5, 3, "#ffb81f"); disc(83 + s * 6, 152, 2, 1, "#d99512"); line(83, 154, 83 + s * 6, 161, 1, "#ffb81f"); } disc(83, 152, 2, 2, "#ffd46b"); } else { line(80, 150, 76, 210, 2, "#c98a4a", "#a86d38"); head(k, 64, 209, 0); } }
  for (let i = 0; i < 90; i++) { const n = 1 + (i % 3), y = (sd(i * 5.3) * 235 + n * 235 * T / LAST) % 235 - 8, x = (sd(i * 9.1) * GW + Math.sin(T / LAST * 6.283 * (2 + i % 3) + i) * 6 + GW) % GW; if (y < 150) R(x, y, 2, sd(i + Math.floor(T * 8) % 80) > .5 ? 1 : 2, COL[i % 7]); }
  say({ ask: "which bit’s yours?", yours: "here’s your broom.", none: "go home.", ours: "i know." }[what], 420, 872, "l", 1, 64); tag(60, "#d9ccff");
}
