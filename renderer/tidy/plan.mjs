// where every picture goes, in each scene. the sums are the wall page's own (public/ways/layouts.js)
import { readFileSync, writeFileSync } from "node:fs";
import { blocks, fold, rings } from "/tmp/oo2/public/ways/layouts.js";
const rd = (f) => JSON.parse(readFileSync("/tmp/oo2/" + f, "utf8")), W = rd("public/wall/pieces.json").pieces.slice().reverse(), w = rd("public/wall/ways.json").pieces;
const all = W.map((p) => ({ ...p, like: w[p.c + "/" + p.t] })), n = all.length, sizes = all.map((p) => [p.w / p.h * 100, 100]), every = [...all.keys()], last = n - 1, most = every.slice(0, last);
const [AW, AH] = process.argv.slice(2).map(Number); // the room there is
const gray = (i) => all[i].like.hue === null, hue = (i) => (all[i].like.hue + 345) % 360;
const colors = [...every].sort((a, b) => gray(a) - gray(b) || (gray(a) ? all[b].like.light - all[a].like.light : hue(a) - hue(b))), rank = []; colors.forEach((i, j) => { rank[i] = j; });
const by = (l) => [...l].sort((a, b) => rank[a] - rank[b]), sum = (l) => l.reduce((a, b) => a + b, 0), tallest = (l) => Math.max(...l.map((s) => s[1]));
const line = (p, order) => { const s = {}; order.forEach((i, j) => { s[i] = p.spots[j]; }); return { spots: s, height: p.height }; };
// the way the first ones went up: one, two, three, and then faster and faster
const grow = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, last].map((k) => ({ k, ...line(fold(every.slice(0, k).map((i) => sizes[i]), AW, AH), every.slice(0, k)) }));
const color = line(fold(colors.filter((i) => i !== last).map((i) => sizes[i]), AW, AH), colors.filter((i) => i !== last)), end = line(fold(colors.map((i) => sizes[i]), AW, AH), colors);
// a shelf each, with room for a name
const cut = (s, longest) => { const rows = [[]]; let x = 0; for (const q of s) { if (x + q[0] > longest + .01 && rows.at(-1).length) { rows.push([]); x = 0; } rows.at(-1).push(q); x += q[0]; } return rows; };
const groups = new Map(); for (const i of most) { const k = all[i].like.who || ""; groups.set(k, [...(groups.get(k) ?? []), i]); }
const many = [...groups].filter(([k, g]) => k && g.length > 1).sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])), once = by([...groups].filter(([k, g]) => !k || g.length === 1).flatMap(([, g]) => g));
const shelf = (() => {
  const G = [...many.map(([k, g]) => [k, by(g)]), ["one each", once]], wide = 268, GAP = 9, room = AW - wide; let lo = 0, hi = 3;
  const tall = (k) => sum(G.map(([, g]) => cut(g.map((i) => sizes[i]), room / k).length * 100 * k)) + GAP * (G.length - 1);
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; tall(m) <= AH ? lo = m : hi = m; }
  const k = lo, spots = {}, labels = []; let y = 0;
  for (const [name, g] of G) { let j = 0; labels.push({ name, n: g.length, y: y + 50 * k }); for (const row of cut(g.map((i) => sizes[i]), room / k)) { let x = wide; for (const [a, b] of row) { spots[g[j++]] = { x: x + a * k / 2, y: y + 100 * k - b * k / 2, k, r: 0 }; x += a * k; } y += 100 * k; } y += GAP; }
  return { spots, labels, height: y - GAP };
})();
const moves = by(most.filter((i) => all[i].like.moves)), play = by(most.filter((i) => all[i].like.play && !all[i].like.moves)), quiet = by(most.filter((i) => !all[i].like.moves && !all[i].like.play));
const mv = (() => { const g = [["these move.", moves], ["you can play with these.", play], ["these hold still.", quiet]], p = blocks(g.map((x) => x[1].map((i) => sizes[i])), [60, 13, 27], AW, AH, 62), o = line(p, g.flatMap((x) => x[1])); return { ...o, labels: p.labels.map((l, i) => ({ y: l.y, name: g[i][0], n: g[i][1].length })) }; })();
// the wheel, the way the page does it
const wheel = (() => {
  const p = rings(last, AW, AW), dull = [...most].sort((a, b) => all[a].like.vivid - all[b].like.vivid), grays = dull.filter(gray).length; let inner = 0, holds = 0;
  while (inner < p.many.length - 1 && Math.abs(holds + p.many[inner] - grays) < Math.abs(holds - grays)) holds += p.many[inner++];
  const middle = new Set(dull.slice(0, holds)), round = (ok) => p.places.map((q, i) => ({ ...q, i })).filter(ok).sort((a, b) => a.angle - b.angle || a.ring - b.ring), put = {};
  const light = [...middle].sort((a, b) => all[b].like.light - all[a].like.light), there = light.filter((_, j) => j % 2 === 0), back = light.filter((_, j) => j % 2).reverse();
  round((q) => q.ring < inner).forEach((q, j) => { put[[...there, ...back][j]] = q; });
  const rest = colors.filter((i) => i !== last && !middle.has(i)).sort((a, b) => ((all[a].like.hue ?? 0) + 345) % 360 - ((all[b].like.hue ?? 0) + 345) % 360), out = round((q) => q.ring >= inner), wide = p.many.length - inner;
  for (let j = 0; j < rest.length; j += wide) { const q = out.slice(j, j + wide).sort((a, b) => a.ring - b.ring), some = rest.slice(j, j + wide).sort((a, b) => all[b].like.light - all[a].like.light); q.forEach((s, m) => { put[some[m]] = s; }); }
  return { R: p.R, size: p.size, out: AW / 2, put: Object.fromEntries(most.map((i) => [i, { angle: put[i].angle, far: put[i].far, k: p.size * .95 / Math.max(...sizes[i]), ring: put[i].ring }])) };
})();
writeFileSync(process.argv[4], JSON.stringify({ AW, AH, last, sizes, rank, grow, color, end, shelf, mv, wheel, people: new Set(all.map((p) => p.like.who).filter(Boolean)).size, pieces: all.map((p) => ({ c: p.c, t: p.t, name: p.name, by: p.like.who || "", pic: p.pic, moves: !!p.like.moves })) }));
console.log("pictures", n, "people", new Set(all.map((p) => p.like.who).filter(Boolean)).size, "move", moves.length, "play", play.length, "still", quiet.length, "shelves", shelf.labels.length, "rows of", (all.length, shelf.spots[0].k * 100).toFixed(0), "px. rainbow", color.height.toFixed(0), "first k", grow.map((g) => g.k + ":" + (g.spots[0].k * 100).toFixed(0)).join(" "), "wheel tile", wheel.size.toFixed(0), "hub", wheel.R.toFixed(0));
