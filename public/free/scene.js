/* the box is free. he works here */
import { grid } from "../returns/art.js"; import { kit, sd, GW } from "../one-night/scene.js";
const G = (body, head, glasses) => grid({ body, head, glasses });
export const COUCH = G("purple", "couch", "square yellow saturated");
export function scene(c, { line: words = "i work here.", at = 1, handle = true } = {}) {
  const k = kit(c), { R, line, disc, text, sky, tag } = k;
  const big = (g, x, y, flip, z = 2) => g.forEach((r, j) => r.forEach((col, i) => { if (col) R(x + (flip ? 31 - i : i) * z, y + j * z, z, z, col); }));
  sky(["#4d4f94", "#7a66ab", "#b57aa8", "#f0967f", "#ffb982"], [22, 48, 74, 100], 160);
  for (let i = 0; i < 9; i++) R(sd(i * 3.3) * GW, sd(i * 8.1) * 30, 1, 1, "#ffeecb");
  /* a palm tree, a long way up */ for (let y = 52; y < 158; y++) { const x = 24 + Math.sin(y / 38) * 3; R(x, y, 4, 1, y % 5 < 2 ? "#4b3150" : "#5d3e5e"); } for (const [t, L] of [[-3.05, 25], [-2.7, 25], [-2.25, 22], [-1.75, 17], [-1.3, 17], [-.85, 22], [-.42, 25], [-.08, 25]]) for (let q = 0; q < L; q++) { const x = 26 + Math.cos(t) * q, y = 52 + Math.sin(t) * q * .8 + q * q * .03; R(x, y, 2, 1, "#2f3f5e"); if (q > 3 && q % 2) R(x, y + 1, 1, 2 + (q % 3), "#38496b"); } R(24, 50, 6, 4, "#2f3f5e");
  /* the house */ R(74, 84, 106, 74, "#e8d2b0"); for (let y = 88; y < 158; y += 6) R(74, y, 106, 1, "#d3b993"); for (let i = 0; i < 20; i++) R(66 + i * 1.1, 84 - i, 180, 1, i % 4 < 2 ? "#5b3a56" : "#6a4664"); R(66, 84, 114, 3, "#fff3dc"); R(66, 86, 114, 1, "#c9ad88");
  /* its lights */ for (let i = 0; i < 19; i++) { const x = 68 + i * 6; R(x, 88, 1, 1, "#4b3150"); R(x, 89, 2, 2, ["#ffb81f", "#ff5f3f", "#79d3bd", "#8fb4ff", "#ff9fb0"][i % 5]); }
  /* window and door */ R(84, 98, 32, 28, "#fff3dc"); R(87, 101, 26, 22, "#ffd98c"); R(99, 101, 2, 22, "#fff3dc"); R(87, 111, 26, 2, "#fff3dc"); for (let i = 0; i < 22; i++) R(87 + sd(i * 3) * 24, 101 + sd(i * 5) * 20, 2, 1, "#ffe6ad");
  R(136, 98, 26, 60, "#fff3dc"); R(139, 101, 20, 57, "#c92c12"); R(141, 104, 7, 18, "#a8220c"); R(150, 104, 7, 18, "#a8220c"); R(141, 127, 7, 24, "#a8220c"); R(150, 127, 7, 24, "#a8220c"); R(155, 128, 2, 3, "#ffb81f"); for (let a = 0; a < 26; a++) { const t = a / 26 * 6.283; R(148.5 + Math.cos(t) * 5, 112 + Math.sin(t) * 5, 2, 2, a % 3 ? "#2e7d57" : "#3f9a6d"); } R(147, 116, 5, 3, "#ffb81f");
  /* the grass, the sidewalk, the curb */ R(0, 156, GW, 12, "#5c8f5a"); for (let i = 0; i < 260; i++) R(sd(i * 2.7) * GW, 156 + sd(i * 6.1) * 11, 1, 2, i % 2 ? "#6da268" : "#4a7a4b"); R(0, 168, GW, 38, "#cdbfb8"); for (let i = 0; i < 190; i++) R(sd(i * 4.7) * GW, 169 + sd(i * 9.3) * 36, 2, 1, i % 2 ? "#c2b3ad" : "#d8ccc5"); for (const x of [-6, 58, 122]) line(x + 14, 168, x, 205, 1, "#b0a19c"); R(0, 168, GW, 1, "#e2d8d1"); R(0, 206, GW, 4, "#e6dcd5"); R(0, 210, GW, 3, "#a3948f"); R(0, 213, GW, 12, "#4a4660"); for (let i = 0; i < 60; i++) R(sd(i * 3.7) * GW, 214 + sd(i * 5.5) * 11, 2, 1, "#55516d");
  /* the box */ const X = 97, Y = 146, W = 70, H = 50; R(X - 4, Y + H - 1, W + 12, 4, "#a4938e");
  /* what's in it: a lamp, a ten, a bingo card, a tea towel, a rolled-up something */
  R(X + 13, Y - 22, 2, 24, "#8b969e"); for (let i = 0; i < 12; i++) R(X + 9 - i * .45, Y - 36 + i, 10 + i * .9, 1, i > 9 ? "#e39a12" : "#ffc94d"); R(X + 10, Y - 35, 2, 8, "#ffe08f");
  R(X + 28, Y - 27, 19, 22, "#fffaf0"); R(X + 28, Y - 27, 19, 1, "#d8ccb3"); R(X + 36, Y - 5, 3, 8, "#a8693a"); text("10", (X + 37.5) * 6, (Y - 11.6) * 6, 78, "#c92c12", "center", 700);
  R(X + 49, Y - 17, 17, 19, "#13204d"); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) R(X + 50 + i * 4, Y - 16 + j * 4, 3, 3, i === j ? "#ffb81f" : "#fffaf0");
  for (let i = 0; i < 15; i++) R(X + 2 + i * .15, Y - 12 + i, 8, 1, i % 4 < 2 ? "#fffaf0" : "#79b7d6");
  /* the box itself */ R(X, Y, W, H, "#c08a52"); R(X, Y, W, 2, "#8f6238"); for (let i = 0; i < 80; i++) R(X + 1 + sd(i * 3.9) * (W - 4), Y + 3 + sd(i * 7.9) * (H - 5), 3, 1, i % 2 ? "#b98249" : "#c8935c"); R(X, Y + H - 2, W, 2, "#a37243"); R(X + W - 2, Y, 2, H, "#a87746");
  for (let i = 0; i < 13; i++) { R(X - 1 - i * .7, Y + i * .8, 1.6, 9, i % 2 ? "#d29d66" : "#cb955d"); R(X + W + i * .7, Y + i * .8, 1.6, 9, i % 2 ? "#a87746" : "#b07e4b"); }
  c.save(); c.translate((X + W / 2) * 6, (Y + 34) * 6); c.rotate(-.035); text("FREE", 0, 0, 158, "#13204d", "center", 700); c.restore();
  /* him */ if (handle !== null) { disc(46, 203, 31, 3, "#a4938e"); big(COUCH, 14, 140, false, 2); }
  if (words) { c.font = "700 66px Jost"; const w = Math.ceil(c.measureText(words).width / 6) + 9, h = 19, x = 14, y = 118; R(x, y, w, h, "#fffaf0"); R(x - 2, y + 2, w + 4, h - 4, "#fffaf0"); R(38, y + h, 6, 3, "#fffaf0"); R(39, y + h + 3, 4, 3, "#fffaf0"); R(40, y + h + 6, 2, 2, "#fffaf0"); text(words, (x + w / 2) * 6, (y + 13.1) * 6, 66, "#13204d", "center", 700); }
  if (handle) tag(56, "#ffeecb");
}
