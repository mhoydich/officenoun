/* directions, the way somebody who lives here gives them. every line knows what it means, so a test can follow it and see where it ends up */
import { way, rng } from "./town.js";
const right = (d) => (d + 1) % 4, left = (d) => (d + 3) % 4, NTH = ["", "first", "second", "third", "fourth", "fifth"];
const ORDER = (o) => o.at + (o.do === "far" ? 1e6 : o.do === "miss" ? 2e6 : 0);
const word = (from, to) => to === right(from) ? "right" : to === left(from) ? "left" : "";
export function say(t, to) {
  const w = way(t, to), r = rng(t.seed * 101 + to), { nodes, spots } = t, A = spots[0], B = spots[to], out = [], one = (a) => a[Math.floor(r() * a.length)];
  const add = (o) => out.push(o), done = new Set([0, to]); let passed = 0, at = 0, kinds = [];
  const near = (n) => spots.find((s) => s.node === n && !done.has(s.k));
  /* out of the door you face the street. which hand is the way we want? */
  const face = [A.door[0] - A.x, A.door[1] - A.y], v = [[1, 0], [0, 1], [-1, 0], [0, -1]][w.d0], hand = face[0] * v[1] - face[1] * v[0] > 0 ? "right" : "left";
  add({ do: "out", dir: hand, text: one([`out the door, ${hand}`, `${hand} out the door`]), at: 0, spot: 0 });
  const legs = []; let leg = { d: w.d0, nodes: [] };
  w.path.forEach((q, i) => { leg.nodes.push(q.n); const next = i + 1 < w.path.length ? w.path[i + 1].d : w.d1; if (next !== q.d) { legs.push({ ...leg, turn: q.n, to: next }); leg = { d: next, nodes: [] }; } });
  legs.push({ ...leg, last: true });
  const far = (n) => { let l = 0; for (let i = 0; i < w.path.length; i++) { const a = w.pts[i], b = w.pts[i + 1]; l += Math.hypot(b[0] - a[0], b[1] - a[1]); if (w.path[i].n === n) return l; } return w.long; };
  let start = null; // the corner this street began at
  for (const L of legs) {
    const { d } = L, seen = L.last ? L.nodes : L.nodes.slice(0, -1);
    /* what goes by before anything happens */
    const steps = [start, ...L.nodes].filter((x) => x !== null); let rail = -1; steps.forEach((n, i) => { if (i < steps.length - 1 && t.rail.over(n, d)) rail = i + (start === null ? 1 : 0); });
    const by = seen.map(near).filter(Boolean).filter((s) => s.what[3]); if (by.length && passed < 2 && (legs.length < 4 || r() < .75)) { const s = by[Math.floor(r() * by.length)]; done.add(s.k); passed++; add({ do: "pass", spot: s.k, n: s.node, text: s.what[3], at: far(s.node) - 40 }); }
    const slow = seen.find((n) => nodes[n].is === "round"); if (slow !== undefined) add({ do: "round", n: slow, text: one(["straight through the roundabout. good luck", "around the roundabout and out the other side"]), at: far(slow) });
    const wait = seen.find((n) => nodes[n].is === "slow"); if (wait !== undefined) add({ do: "light", node: wait, how: "slow", text: one(["there’s a light. it takes forever", "wait at the light. it takes forever"]), at: far(wait) });
    if (L.last) break;
    const n = L.turn, X = nodes[n], hand2 = word(d, L.to), s = near(n), can = [];
    if (X.is === "slow") can.push({ how: "slow", text: `${hand2} at the light that takes forever` });
    if (X.is === "round") can.push({ how: "round", text: `at the roundabout, ${hand2}. good luck` });
    if (X.go[d] === null) can.push({ how: "end", text: one([`go till you can’t, then ${hand2}`, `when it runs out, go ${hand2}`]) });
    if (s) can.push({ how: "spot", spot: s.k, text: `${hand2} at ${s.name}` });
    if (rail >= 0) { const after = L.nodes.slice(rail).filter((q) => nodes[q].go[L.to] !== null && nodes[q].go[L.to] !== undefined); if (after.indexOf(n) === 0) can.push({ how: "rail", text: `over the tracks, then ${hand2}` }); }
    let count = 0; for (const q of L.nodes) { const side = nodes[q].go[hand2 === "right" ? right(d) : left(d)]; if (side !== null) count++; if (q === n) break; }
    can.push({ how: "count", n: count, text: count === 1 ? one([`first ${hand2}`, `first ${hand2}, not the driveway`, `${hand2} as soon as they let you`]) : count === 2 ? one([`second ${hand2}`, `not that ${hand2}, the next one`]) : `${NTH[count]} ${hand2}` });
    const fresh = can.filter((c) => !kinds.includes(c.how) || c.how === "slow"), c = (fresh.length ? fresh : can)[0]; kinds.push(c.how); if (c.how === "spot") done.add(c.spot);
    add({ do: "turn", dir: hand2, node: n, ...c, count, at: far(n) }); start = n;
  }
  /* which side it's on, and how you'd know you'd missed it */
  const e = [[1, 0], [0, 1], [-1, 0], [0, -1]][w.d1], side = e[0] * (B.y - B.door[1]) - e[1] * (B.x - B.door[0]) > 0 ? "right" : "left";
  add({ do: "there", dir: side, text: one([`it’s on the ${side}`, `it’ll be on your ${side}`]), at: w.long, spot: to });
  const miss = beyond(t, B, w.d1); add({ do: "far", ...miss, text: `if you ${miss.verb} ${miss.what}, too far`, at: w.long });
  add({ do: "miss", text: "you can’t miss it", at: w.long });
  out.sort((a, b) => ORDER(a) - ORDER(b));
  const slow = w.path.some((q) => nodes[q.n].is === "slow"), min = Math.max(2, Math.round(w.long / 135));
  return { ...w, to, out, min, slow, miss, legs };
}
/* keep going the way you were going. what's the first thing anybody would notice? */
export function beyond(t, B, d) {
  const { nodes, spots } = t; let n = nodes[B.node].go[B.d] !== null && d === B.d ? nodes[B.node].go[B.d] : B.node;
  const pts = [B.door]; let hop = d === B.d ? B.len - B.along : B.along, railed = d === B.d ? t.rail.over(B.node, d) : false; // the railroad's halfway along a block, and doors are before halfway
  let len = 0; const go = (a) => { const p = pts[pts.length - 1], q = [nodes[a].x, nodes[a].y]; len += Math.hypot(q[0] - p[0], q[1] - p[1]); pts.push(q); };
  if (railed) { const m = nodes[n], mid = [(nodes[B.node].x + m.x) / 2, (nodes[B.node].y + m.y) / 2]; return { what: "the tracks", verb: "cross", kind: "rail", pts: [...pts, mid], len: Math.hypot(mid[0] - B.door[0], mid[1] - B.door[1]) }; }
  for (let i = 0; i < 6; i++) {
    go(n); const X = nodes[n];
    const s = spots.find((q) => q.node === n && q.k !== B.k && q.k !== 0); if (X.is === "slow") return { what: "the light that takes forever", verb: "get to", kind: "slow", n, pts, len };
    if (X.is === "round") return { what: "the roundabout", verb: "get to", kind: "round", n, pts, len };
    if (s) return { what: s.name, verb: "get to", kind: "spot", spot: s.k, n, pts, len };
    const next = X.go[d], v = [[1, 0], [0, 1], [-1, 0], [0, -1]][d];
    if (next === null) { const c = t.cells.find((q) => { const [a, b] = [X.i + (d === 0 ? 0 : d === 2 ? -1 : 0), X.j + (d === 1 ? 0 : d === 3 ? -1 : 0)]; return q.park && ((d % 2 === 0 && q.i === a && (q.j === X.j || q.j === X.j - 1)) || (d % 2 === 1 && q.j === b && (q.i === X.i || q.i === X.i - 1))); }); const p = pts[pts.length - 1]; pts.push([p[0] + v[0] * 60, p[1] + v[1] * 60]); return c ? { what: "the park", verb: "end up in", kind: "park", n, pts, len: len + 60 } : { what: "somebody’s yard", verb: "end up in", kind: "yard", n, pts, len: len + 60 }; }
    if (next === "water") { const p = pts[pts.length - 1]; pts.push([p[0] + v[0] * 105, p[1] + v[1] * 105]); return { what: "the water", verb: "get to", kind: "water", n, pts, len: len + 105 }; }
    if (next === "out") { const p = pts[pts.length - 1], q = [p[0] + v[0] * 54, p[1] + v[1] * 54]; pts.push(q); return { what: "the sign that says come back soon", verb: "see", kind: "out", n, pts, len: len + 54 }; }
    if (t.rail.over(n, d)) { const m = nodes[next], p = pts[pts.length - 1], mid = [(X.x + m.x) / 2, (X.y + m.y) / 2]; pts.push(mid); return { what: "the tracks", verb: "cross", kind: "rail", pts, len: len + Math.hypot(mid[0] - p[0], mid[1] - p[1]) }; }
    n = next;
  }
  return { what: "the county line", verb: "see", kind: "out", pts, len };
}
