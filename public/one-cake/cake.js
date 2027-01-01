/* a sheet cake from the store, seen from just above. 150 squares wide, 62 deep and 18 high, with room round it for the board */
export const CW = 150, CD = 62, CHT = 17;
const sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const shade = (h, k) => "#" + [1, 3, 5].map((i) => Math.round(Math.min(255, Math.max(0, k < 0 ? parseInt(h.slice(i, i + 2), 16) * (1 + k) : parseInt(h.slice(i, i + 2), 16) + (255 - parseInt(h.slice(i, i + 2), 16)) * k))).toString(16).padStart(2, "0")).join("");
export function cake(c, S, ox, oy, col) {
  const R = (x, y, w, h, q) => { c.fillStyle = q; c.fillRect(Math.round((ox + x) * S), Math.round((oy + y) * S), Math.round(w * S), Math.round(h * S)); };
  R(-9, 4, CW + 18, CD + CHT + 2, "#c3a46a"); R(-10, 3, CW + 20, CD + CHT + 1, "#f0d69a"); R(-10, 3, CW + 20, 1, "#fbe9bd"); R(-10, CD + CHT + 4, CW + 20, 3, "#c3a46a"); R(-10, CD + CHT + 7, CW + 20, 1, "rgba(19,32,77,.25)");
  R(0, 0, CW, CD, "#fffaf0"); R(0, CD, CW, CHT, "#f1e3c6"); R(0, CD, CW, 1, "#dcc79c"); for (let i = 0; i < 60; i++) R(4 + sd(i * 3.1) * (CW - 10), 5 + sd(i * 7.3) * (CD - 10), 2 + (i % 3), 1, "#f8efdc");
  /* little shells, all the way round */
  const shell = (x, y) => { R(x, y + 1, 5, 3, col); R(x + 1, y, 3, 5, col); R(x + 1, y + 1, 2, 1, shade(col, .55)); R(x + 1, y + 4, 3, 1, shade(col, -.25)); };
  for (let x = -1; x < CW - 2; x += 5) { shell(x, -2); shell(x, CD - 3); shell(x, CD + CHT - 3); } for (let y = 3; y < CD - 4; y += 5) { shell(-2, y); shell(CW - 3, y); } for (let y = CD + 2; y < CD + CHT - 4; y += 5) { shell(-2, y); shell(CW - 3, y); }
  const rose = (x, y) => { R(x - 5, y - 3, 11, 7, col); R(x - 3, y - 5, 7, 11, col); R(x - 3, y - 2, 5, 1, shade(col, .5)); R(x - 1, y - 1, 1, 3, shade(col, .5)); R(x, y + 1, 3, 1, shade(col, .5)); R(x + 2, y - 1, 1, 2, shade(col, -.25)); R(x - 9, y + 2, 5, 3, "#3f9b4f"); R(x + 6, y - 3, 4, 3, "#3f9b4f"); }; rose(9, 9); rose(CW - 10, 9);
}
/* icing, out of a bag */
function squeeze(c, s, z, col, w) { c.font = `700 ${z}px Jost, Futura, sans-serif`; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.lineJoin = c.lineCap = "round"; const go = (q, x, y) => { c.strokeStyle = c.fillStyle = q; c.lineWidth = w; c.strokeText(s, x, y); c.fillText(s, x, y); }; go(shade(col, -.38), 0, w * .42); go(shade(col, .5), -w * .12, -w * .3); go(col, 0, 0); }
export function neat(c, S, ox, oy, lines, col) {
  const wide = (CW - 30) * S, room = (s, z) => { c.font = `700 ${z}px Jost, Futura, sans-serif`; return [...s].map((ch) => c.measureText(ch).width + z * (ch === " " ? 0 : .10)); }, z = lines.map((s, i) => Math.min(S * 17, (i ? wide : (CW - 48) * S) / room(s, 100).reduce((a, b) => a + b, 0) * 100)); let y = oy * S + S * 3.5;
  lines.forEach((s, i) => { y += z[i] * .86; const w = room(s, z[i]); let x = (ox + CW / 2) * S - w.reduce((a, b) => a + b, 0) / 2; [...s].forEach((ch, j) => { c.save(); c.translate(x + w[j] / 2, y); if (ch !== " ") squeeze(c, ch, z[i], col, z[i] * .085); c.restore(); x += w[j]; }); y += S * 2.2; });
}
/* then somebody squeezes you in. it starts at the left, and when there's no room left it goes down the side */
export function path(S, ox, oy) { const x0 = (ox + 11) * S, x1 = (ox + CW - 15) * S, y = (oy + 54) * S, r = 8 * S, a = x1 - x0, b = Math.PI / 2 * r, d = 26 * S; return { len: a + b + d, at(q) { if (q <= a) return [x0 + q, y, 0]; if (q <= a + b) { const t = (q - a) / r; return [x1 + Math.sin(t) * r, y + r - Math.cos(t) * r, t]; } return [x1 + r, y + r + (q - a - b), Math.PI / 2]; } }; }
export function plan(c, S, ox, oy, s) {
  const P = path(S, ox, oy), L = [...s]; let z = S * 13.5, out = []; for (let go = 0; go < 60; go++) { out = []; let q = 0; L.forEach((ch, i) => { const k = z * (1 - .22 * i / Math.max(14, L.length)); c.font = `700 ${k}px Jost, Futura, sans-serif`; const w = ch === " " ? k * .27 : c.measureText(ch).width + k * .055; const [x, y, a] = P.at(q + w / 2); out.push({ ch, x, y: y + (sd(i * 5.7) - .5) * k * .10, a: a + (sd(i * 3.3) - .5) * .13, z: k, end: q + w }); q += w; }); if (q <= P.len) break; z *= .955; } return out;
}
export function scrawl(c, L, n, col) { L.slice(0, n).forEach((g) => { if (g.ch === " ") return; c.save(); c.translate(g.x, g.y); c.rotate(g.a); squeeze(c, g.ch, g.z, col, g.z * .07); c.restore(); }); }
/* the bag it comes out of. x, y is the tip */
export function bag(c, S, x, y, col) { const u = S, R = (a, b, w, h, q) => { c.fillStyle = q; c.fillRect(Math.round(x / u + a) * u, Math.round(y / u + b) * u, w * u, h * u); }; R(0, -2, 1, 2, "#9aa3b8"); R(-1, -4, 3, 2, "#cfd6ea"); for (let j = 0; j < 12; j++) R(-1 - Math.floor(j * .42), -5 - j, 3 + 2 * Math.floor(j * .42), 1, j % 4 === 3 ? shade(col, .25) : shade(col, .45)); R(-4, -19, 9, 3, "#fffaf0"); R(-2, -22, 5, 3, "#fffaf0"); }
