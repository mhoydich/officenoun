/* a ballpoint. it writes the directions on a guest check and draws them on the placemat at the same time */
import { words, wide, wrap } from "../y2k/hand.js";
import { rng } from "./town.js";
import { at, MAP, PEN, signs } from "./mat.js";
export const CW = 380, ROW = 35, TOP = 118, SIZE = 21;
const len = (p) => { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return l; };
const loop = (x, y, rx, ry, turns, r, from = -2.2) => { const o = [], n = Math.round(turns * 26), a = r() * 5; for (let i = 0; i <= n; i++) { const u = i / 26 * Math.PI * 2, g = 1 + .05 * Math.sin(u * 1.3 + a) + i / n * .06; o.push([x + Math.cos(from + u) * rx * g, y + Math.sin(from + u) * ry * g]); } return o; };
/* the way there as one line, a bit to the right of the middle of the street, with the corners cut the way a pen does it */
export function route(q, r) {
  const p = q.pts, o = []; const a = r() * 9, side = 5;
  for (let i = 0; i < p.length - 1; i++) { const [x0, y0] = p[i], [x1, y1] = p[i + 1], l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, n = Math.max(2, Math.round(l / 7)); for (let k = 0; k < n; k++) { const u = k / n; o.push([x0 + (x1 - x0) * u - uy * side, y0 + (y1 - y0) * u + ux * side]); } }
  o.push(p[p.length - 1].slice()); const S = o.map((_, i) => { let x = 0, y = 0, w = 0; for (let j = -3; j <= 3; j++) { const e = o[Math.max(0, Math.min(o.length - 1, i + j))]; x += e[0]; y += e[1]; w++; } return [x / w + 1.6 * Math.sin(i * .31 + a) + .9 * Math.sin(i * .83 + a * 2), y / w + 1.6 * Math.sin(i * .27 + a * 3) + .9 * Math.sin(i * .71 + a)]; }); S[0] = o[0]; return S;
}
const arrow = (p, i, k = 15) => { const a = p[Math.max(0, i - 4)], b = p[i], t = Math.atan2(b[1] - a[1], b[0] - a[0]); return [[b[0] - Math.cos(t - .55) * k, b[1] - Math.sin(t - .55) * k], b, b, [b[0] - Math.cos(t + .55) * k, b[1] - Math.sin(t + .55) * k]]; };
export function plan(t, q) {
  const r = rng(t.seed * 17 + q.to * 5), S = [], says = [], { star, compass } = signs(t), boxes = [...t.spots.map((s) => [s.x - 50, s.y - 50, 100, 100]), [star.x - 52, star.y - 40, 104, 80], [compass.x - 46, compass.y - 42, 92, 108]], line = route(q, r), cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const scale = cum[cum.length - 1] / (q.long || 1);
  let now = .35, row = 0, drawn = 0; const to = (d) => { let i = cum.findIndex((c) => c >= d * scale); return i < 0 ? line.length - 1 : i; };
  const mat = (pts, t0, dur, w = 3.4) => S.push({ on: "mat", pts: pts.map(([x, y]) => at(x, y)), t0, dur, w: w * MAP.s });
  const text = (str, x, y, size, t0, on, w) => { let c = t0; for (const st of words(str, x, y, size, r, .8)) { const d = len(st) / (size * 44) + .008; if (on === "mat") mat(st, c, d, w); else S.push({ on, pts: st, t0: c, dur: d, w }); c += d + .007; } return c; };
  const hits = (b) => { let bad = 0; for (const o of boxes) { const w = Math.min(b[0] + b[2], o[0] + o[2]) - Math.max(b[0], o[0]), h = Math.min(b[1] + b[3], o[1] + o[3]) - Math.max(b[1], o[1]); if (w > 0 && h > 0) bad += w * h; } for (const p of line) if (p[0] > b[0] && p[0] < b[0] + b[2] && p[1] > b[1] && p[1] < b[1] + b[3]) bad += 130; const out = Math.max(12 - b[0], 12 - b[1], b[0] + b[2] - 988, b[1] + b[3] - 988); return bad + (out > 0 ? 2e4 + out * 400 : 0); };
  /* a note by something, wherever there's room */
  const note = (str, x, y, rx, ry, t0, size = 29) => { let best = null; for (const max of [150, 230]) { const ls = wrap(str, size, max), w = Math.max(...ls.map((l) => wide(l) * size / 9)), h = ls.length * size * 1.22; for (const [bx, by] of [[x - w / 2, y + ry + 6], [x - w / 2, y - ry - h - 2], [x + rx + 10, y - h / 2], [x - rx - w - 10, y - h / 2], [x - rx, y + ry + 6], [x + rx - w, y + ry + 6], [x - rx, y - ry - h - 2], [x + rx - w, y - ry - h - 2], [x + rx + 6, y + ry - 10], [x - rx - w - 6, y + ry - 10], [x + rx + 6, y - ry - h + 14], [x - rx - w - 6, y - ry - h + 14]]) { const b = [bx - 4, by, w + 8, h + 4], c = hits(b) + ls.length * 12; if (!best || c < best.c) best = { c, b, ls, w, bx, by }; } } boxes.push(best.b); let c = t0; best.ls.forEach((l, i) => { c = text(l, best.bx, best.by + size * (1.0 + i * 1.22), size, c, "mat", 3.1); }); return c; };
  const slip = (str, t0) => { let c = t0; for (const l of wrap(str, SIZE, CW - 66)) { c = text(l, 40, TOP + ROW * row + ROW - 9, SIZE, c, "check", 2.1); row++; } return c; };
  const draw = (d, t0) => { const a = to(drawn), b = to(d); if (b <= a) return t0; const p = line.slice(a, b + 1), dur = Math.max(.22, len(p) / 780); mat(p, t0, dur, 4.6); drawn = d; return t0 + dur; };
  const seen = new Set();
  for (const o of q.out) {
    if (o.do === "miss") continue; const t0 = now; const at0 = row; let end = slip(o.text, t0), m = t0; says.push({ t0, text: o.text, o, row: at0, rows: row - at0 });
    if (o.do === "out") m = draw(Math.min(56, q.long * .3), t0);
    if (o.do === "turn" || o.do === "pass" || o.do === "round" || o.do === "light") { m = draw(o.do === "turn" ? o.at + 34 : Math.max(drawn, o.at), t0); if (o.do === "turn") { const i = to(Math.min(q.long, o.at + 34)); mat(arrow(line, i), m, .12, 4.4); m += .14; }
      const s = o.spot !== undefined ? t.spots[o.spot] : null; if (s && !seen.has(s.k)) { seen.add(s.k); mat(loop(s.x, s.y, 58, 57, 1.1, r), m, .34); m = note(s.what[2], s.x, s.y, 60, 60, m + .36); }
      const n = o.node !== undefined ? t.nodes[o.node] : o.n !== undefined ? t.nodes[o.n] : null; if (n && n.is === "slow" && o.how === "slow") { mat(loop(n.x + 20, n.y - 30, 25, 31, 1.15, r), m, .3); m = note("forever", n.x + 20, n.y - 30, 28, 34, m + .32); } if (n && n.is === "round" && (o.how === "round" || o.do === "round")) m = note("good luck", n.x, n.y, 42, 42, m + .05); }
    if (o.do === "there") { m = draw(q.long, t0); const s = t.spots[q.to]; mat(arrow(line, line.length - 1, 18), m, .12, 4.6); mat(loop(s.x, s.y, 61, 60, 2.15, r), m + .14, .62, 4.2); m = note(s.what[2], s.x, s.y, 66, 64, m + .8, 31); }
    if (o.do === "far") { const p = q.miss.pts[q.miss.pts.length - 1].map((v) => Math.max(24, Math.min(976, v))), k = 17; mat([[p[0] - k, p[1] - k], [p[0] + k, p[1] + k]], m + .1, .12, 4.6); mat([[p[0] + k, p[1] - k], [p[0] - k, p[1] + k]], m + .26, .12, 4.6); m = note("too far", p[0], p[1], 24, 24, m + .42, 31); }
    now = Math.max(end, m) + .16;
  }
  /* what it comes to */
  const total = row; const y = TOP + ROW * (total + 1); let c = text(`${q.min} min`, CW - 36 - wide(`${q.min} min`) * 24 / 9, y + 27, 24, now, "check", 2.3); if (q.slow) c = text(`${q.min + 4} with the light`, CW - 36 - wide(`${q.min + 4} with the light`) * 17 / 9, y + 56, 17, c + .1, "check", 1.9);
  says.push({ t0: c + .15, text: "you can’t miss it.", o: q.out[q.out.length - 1] }); const w = wide("you can’t miss it") * 29 / 9; c = text("you can’t miss it", (CW - w) / 2, y + 104, 29, c + .15, "check", 2.6); S.push({ on: "check", pts: [[(CW - w) / 2 - 4, y + 116], [CW / 2, y + 119], [(CW + w) / 2 + 6, y + 114]], t0: c + .05, dur: .16, w: 2.6 }, { on: "check", pts: [[(CW + w) / 2 + 2, y + 122], [CW / 2 + 10, y + 126], [(CW - w) / 2 + 8, y + 123]], t0: c + .23, dur: .16, w: 2.6 });
  return { strokes: S.sort((a, b) => a.t0 - b.t0), says, end: c + .5, rows: total, high: y + 160, line, cum };
}
/* draw whatever's been written by now */
export function ink(g, strokes, on, now) {
  g.strokeStyle = PEN; g.lineCap = "round"; g.lineJoin = "round";
  for (const s of strokes) { if (s.on !== on || s.t0 > now) continue; const u = Math.min(1, (now - s.t0) / s.dur), all = len(s.pts); let left = all * u; g.lineWidth = s.w; g.globalAlpha = .9; g.beginPath(); g.moveTo(...s.pts[0]); if (s.pts.length === 1 || all < .5) g.lineTo(s.pts[0][0] + .6, s.pts[0][1] + .3); for (let i = 1; i < s.pts.length && left > 0; i++) { const [x0, y0] = s.pts[i - 1], [x1, y1] = s.pts[i], l = Math.hypot(x1 - x0, y1 - y0); if (l <= left) g.lineTo(x1, y1); else { const v = left / l; g.lineTo(x0 + (x1 - x0) * v, y0 + (y1 - y0) * v); } left -= l; } g.stroke(); }
  g.globalAlpha = 1;
}
/* the check itself, before anybody's written on it */
export function slip(g, rows, high, t) {
  const G = "#5d9a72", J = "Jost, sans-serif"; g.save(); g.shadowColor = "rgba(20,10,0,.35)"; g.shadowBlur = 14; g.shadowOffsetY = 5; g.fillStyle = "#eff6e4"; g.beginPath(); g.moveTo(10, 10); g.lineTo(CW - 10, 10); g.lineTo(CW - 10, high - 12); for (let x = CW - 10, i = 0; x > 10; x -= 10, i++) g.lineTo(x - 5, high - (i % 2 ? 12 : 5)); g.lineTo(10, high - 12); g.closePath(); g.fill(); g.restore();
  g.save(); g.fillStyle = G; g.strokeStyle = G; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.font = `700 29px ${J}`; g.fillText("Guest Check", 28, 52); g.textAlign = "right"; g.fillStyle = "#cc3a2b"; g.font = `700 20px ${J}`; g.fillText(String(100000 + t.seed * 37 % 899999), CW - 28, 50); g.fillStyle = G; g.textAlign = "left"; g.font = `500 14px ${J}`; g.lineWidth = 1.4;
  g.strokeRect(28, 66, CW - 56, 40); for (const [x, a, b] of [[28, "TABLE", "4"], [108, "GUESTS", "1"], [200, "SERVER", "Dot"]]) { if (x > 28) { g.beginPath(); g.moveTo(x, 66); g.lineTo(x, 106); g.stroke(); } g.font = `500 11px ${J}`; g.fillStyle = G; g.fillText(a, x + 7, 80); g.fillStyle = PEN; g.font = `700 17px ${J}`; g.fillText(b, x + 7, 99); }
  for (let i = 0; i <= rows + 1; i++) { const y = TOP + ROW * i; g.lineWidth = i === rows + 1 || i === 0 ? 2 : 1; g.beginPath(); g.moveTo(28, y); g.lineTo(CW - 28, y); g.stroke(); } const y = TOP + ROW * (rows + 1); g.fillStyle = G; g.font = `700 17px ${J}`; g.fillText("TOTAL", 34, y + 27); g.restore();
}
