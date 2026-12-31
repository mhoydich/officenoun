/* the basement, in small squares. 200 by 150 of them. he's always whole, and he's always on the stool */
export const RW = 200, RH = 150, FLOOR = 118;
const TIN = ["#ff5f3f", "#79d3bd", "#ffb81f", "#8fb4ff", "#ff9fb0", "#ffeecb"];
const R = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5453; return x - Math.floor(x); };
export function room(c, him, { then = false, t = 0, sheet = -1, hop = 0, hour = 23, minute = 58, tins = then ? 99 : 2, left = 0, right = 0, lit = 1 } = {}) {
  const P = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };
  const wall = then ? ["#1a2a5e", "#22356f", "#14214d"] : ["#17353f", "#1f4450", "#122b34"];
  P(-left, 0, RW + left + right, FLOOR, wall[0]);
  for (let j = 0, y = 0; y < FLOOR; j++, y += 7) for (let i = -Math.ceil(left / 16) - 1; i * 16 < RW + right; i++) { const x = i * 16 + (j & 1 ? 8 : 0), k = R(i * 17 + j * 131 + (then ? 5 : 9)); if (k < .14) P(x, y, 15, 6, wall[1]); else if (k > .9) P(x, y, 15, 6, wall[2]); P(x + 15, y, 1, 6, wall[2]); if (i * 16 < RW + right) P(x, y + 6, 16, 1, wall[2]); }
  P(-left, FLOOR, RW + left + right, RH - FLOOR, "#0b1533"); P(-left, FLOOR, RW + left + right, 2, "#33488f"); for (let i = 0; i < 26; i++) P(-left + R(i + 70) * (RW + left + right), FLOOR + 6 + R(i + 20) * 24, 3 + R(i) * 7, 1, "#13204d");
  /* the pipe along the top */
  P(-left, 8, RW + left + right, 4, "#33488f"); P(-left, 8, RW + left + right, 1, "#5571bd"); for (const x of [28, 96, 164]) P(x, 6, 4, 8, "#5571bd");
  /* the lamp, and what it lights */
  const L = 142; P(L, 12, 1, 14, "#0b1533"); P(L - 6, 26, 13, 2, "#ffb81f"); P(L - 4, 24, 9, 2, "#ffb81f"); P(L - 2, 28, 5, 2, lit ? "#fff3cf" : "#33488f");
  if (lit) { c.save(); c.globalAlpha = .1 + (Math.sin(t * 13) > .985 ? -.04 : 0); c.fillStyle = "#ffe7ad"; for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(L - 5 + k, 30); c.lineTo(L + 6 - k, 30); c.lineTo(L + 60 - k * 12, FLOOR + 14 - k * 3); c.lineTo(L - 59 + k * 12, FLOOR + 14 - k * 3); c.fill(); } c.restore(); }
  /* the door, with somebody's evening on the other side of it */
  P(14, 46, 34, 72, "#0b1533"); P(17, 49, 28, 69, "#33488f"); P(20, 53, 22, 24, "#2a3c7c"); P(20, 83, 22, 27, "#2a3c7c"); P(39, 84, 3, 3, "#ffb81f"); P(17, 116, 28, 2, then ? "#ffb81f" : "#ffeecb");
  c.save(); c.globalAlpha = .35; P(15, 118, 32, 1, then ? "#ffb81f" : "#ffeecb"); c.globalAlpha = .18; P(12, 119, 38, 2, then ? "#ffb81f" : "#ffeecb"); c.globalAlpha = .08; P(8, 121, 46, 3, then ? "#ffb81f" : "#ffeecb"); c.restore();
  if (then) { const f = Math.floor(t * 3) % 4; P(20 + f * 5, 116, 4, 2, "#a8703a"); P(37 - f * 3, 116, 3, 2, "#a8703a"); /* feet, dancing */
    for (let i = 0; i < 3; i++) { const u = (t * .32 + i / 3) % 1, x = 22 + i * 10 + Math.sin(u * 7 + i) * 3, y = 44 - u * 26; c.globalAlpha = Math.min(1, (1 - u) * 1.6); P(x, y, 3, 2, "#ffeecb"); P(x + 2, y - 5, 1, 6, "#ffeecb"); P(x + 2, y - 5, 3, 1, "#ffeecb"); c.globalAlpha = 1; } }
  /* the shelves */
  for (const [k, y] of [[0, 46], [1, 64]]) { P(58, y, 62, 3, "#a8703a"); P(58, y + 2, 62, 1, "#7d4f25"); P(62, y + 3, 3, 4, "#7d4f25"); P(113, y + 3, 3, 4, "#7d4f25"); }
  let n = 0; for (const y of [64, 46]) for (let i = 0; i < 8; i++) for (const up of y === 64 ? [0] : [0, 1]) { if (n++ >= tins) continue; const x = 60 + i * 7.4 + (up ? 0 : 0), ty = y - 8 - up * 8, col = TIN[Math.floor(R(n * 7 + 2) * 6)]; P(x, ty, 6, 8, "#c9cfe0"); P(x, ty + 2, 6, 4, col); P(x + 1, ty + 3, 2, 2, "#ffffff55"); }
  if (!then) { P(100, 60, 1, 4, "#c9cfe0"); P(98, 57, 5, 3, "#79d3bd"); }
  /* the desk */
  P(56, 94, 66, 4, "#a8703a"); P(56, 97, 66, 1, "#7d4f25"); P(59, 98, 4, 20, "#7d4f25"); P(115, 98, 4, 20, "#7d4f25"); P(90, 98, 22, 13, "#a8703a"); P(90, 98, 22, 1, "#7d4f25"); P(99, 103, 5, 2, "#ffb81f");
  P(62, 85, 17, 9, "#c92c12"); P(63, 86, 6, 6, "#0b1533"); P(64, 87, 4, 4, "#33488f"); P(71, 87, 6, 2, then ? "#ffb81f" : "#7d1d10"); P(71, 90, 6, 1, "#7d1d10"); P(76, 76, 1, 9, "#c9cfe0"); /* the radio */
  P(84, 89, 5, 5, "#ffeecb"); P(89, 90, 2, 3, "#ffeecb"); if (then) { const s = Math.floor(t * 2) % 2; P(85 + s, 85, 1, 3, "#ffffff66"); P(87 - s, 83, 1, 3, "#ffffff44"); }
  if (then) { P(95, 84, 11, 10, "#ffeecb"); P(95, 84, 11, 3, "#c92c12"); P(97, 89, 3, 3, "#13204d"); P(101, 89, 1, 3, "#13204d"); } else { P(96, 90, 13, 4, "#c9cfe0"); for (let i = 0; i < 4; i++) P(98 + i * 3, 91, 2, 2, "#0b1533"); }
  /* the clock */
  P(52, 18, 17, 17, "#0b1533"); P(53, 19, 15, 15, "#fbf8f0"); { const a = (hour % 12 + minute / 60) / 12 * Math.PI * 2, b = minute / 60 * Math.PI * 2; for (let k = 0; k <= 4; k++) P(60 + Math.sin(a) * k, 26 - Math.cos(a) * k, 1, 1, "#13204d"); for (let k = 0; k <= 6; k++) P(60 + Math.sin(b) * k, 26 - Math.cos(b) * k, 1, 1, "#c92c12"); }
  /* doris */
  P(170, 58, 26, 60, "#0b1533"); P(171, 59, 24, 58, "#c8bfa6"); P(171, 59, 24, 1, "#e4dcc6"); P(194, 59, 1, 58, "#a59c83"); for (const y of [63, 71, 79]) { P(174, y, 18, 6, "#8f8770"); P(175, y + 1, 11, 1, "#0b1533"); P(175, y + 3, 11, 1, "#0b1533"); P(188, y + 2, 2, 2, Math.sin(t * (3 + y % 5) + y) > -.3 ? "#4bea69" : "#1d6b35"); } for (let i = 0; i < 6; i++) P(174, 90 + i * 4, 18, 1, "#a59c83");
  if (!then) { /* a hat somebody knitted, and her name */ P(173, 54, 20, 5, "#ff5f3f"); P(175, 50, 16, 4, "#ff5f3f"); P(178, 47, 10, 3, "#ff5f3f"); P(173, 56, 20, 2, "#ffb81f"); P(181, 44, 4, 4, "#ffeecb"); }
  /* the corner, and who lives in it */
  if (!then) { c.save(); c.globalAlpha = .5; c.strokeStyle = "#8d9bc9"; for (let k = 1; k < 4; k++) for (let i = 0; i <= k * 7; i++) P(RW - 1 - i, 12 + k * 7 - i, 1, 1, "#8d9bc9"); c.restore(); const y = 24 + Math.sin(t * .8) * 4; P(186, 12, 1, y - 12, "#8d9bc9"); P(184, y, 5, 4, "#0b1533"); P(182, y - 1, 1, 3, "#0b1533"); P(190, y - 1, 1, 3, "#0b1533"); P(182, y + 3, 1, 3, "#0b1533"); P(190, y + 3, 1, 3, "#0b1533"); P(185, y + 1, 1, 1, "#ffb81f"); P(187, y + 1, 1, 1, "#ffb81f");
    /* the window he drew */
    const q = "#ffeecb"; P(152, 38, 14, 1, q); P(152, 53, 14, 1, q); P(152, 38, 1, 16, q); P(165, 38, 1, 16, q); P(158, 38, 1, 16, q); P(152, 45, 14, 1, q); P(161, 41, 2, 2, "#ffb81f"); P(150, 55, 18, 1, q); }
  /* the stool, and him */
  const nx = 126, ny = FLOOR - 14 - 32 - Math.round(Math.abs(Math.sin(hop * Math.PI)) * 7); P(133, FLOOR - 14, 22, 3, "#a8703a"); P(133, FLOOR - 12, 22, 1, "#7d4f25"); P(136, FLOOR - 11, 2, 11, "#7d4f25"); P(150, FLOOR - 11, 2, 11, "#7d4f25"); P(138, FLOOR - 5, 12, 1, "#7d4f25");
  c.imageSmoothingEnabled = false; c.drawImage(him, nx, ny);
  /* a note coming under the door */
  if (sheet >= 0) { const u = Math.min(1, sheet), x = 24 + u * u * (3 - 2 * u) * 40; P(x, FLOOR + 5, 13, 8, "#fbf8f0"); P(x + 2, FLOOR + 7, 8, 1, "#8d9bc9"); P(x + 2, FLOOR + 9, 6, 1, "#8d9bc9"); P(x, FLOOR + 13, 13, 1, "#33488f"); }
}
