/* a small town, from a number: streets, water, a railroad, a park, and the things people actually steer by.
   In 1960 Kevin Lynch wrote down what's in the map people carry in their heads: paths, edges, districts, nodes and landmarks. That's all this makes. */
export const rng = (s) => { let a = s >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const N = 6, SIZE = 1000, D = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // east, south, west, north
/* [head, what you'd call it, what gets written by it, what she says when you go past] */
export const PLACES = [
  ["pie", "the pie place", "pie", "past the pie. be strong"],
  ["duck", "the duck", "duck", "there’s a duck. don’t engage"],
  ["doughnut", "the doughnut place", "doughnuts", "past the doughnuts. i know"],
  ["goldfish", "the dentist with the fish", "dentist (fish)", "wave at the dentist’s fish"],
  ["washingmachine", "the laundromat", "laundromat", "past the laundromat. it’s on"],
  ["bank", "the bank that’s a gym now", "bank (it’s a gym)", "the bank’s a gym now. keep going"],
  ["cassettetape", "where the video store was", "video store (gone)", "past where the video store was"],
  ["taco-classic", "the good taco truck", "good tacos", "past the good tacos. i’m sorry"],
  ["pizza", "the other pizza place", "the other pizza", "not that pizza place. keep going"],
  ["couch", "the couch on the corner", "free couch", "there’s a couch. it’s free"],
  ["moose", "the moose", "moose (statue)", "the moose is a statue. it’s fine"],
  ["car", "the car that never moves", "hasn’t moved", "past the car that never moves"],
  ["cone", "the cone nobody’s moved", "cone (years)", "that cone’s been there for years"],
  ["icepop-b", "the ice pop guy", "ice pops", "ice pops. on the way back"],
  ["crown", "the mattress king", "mattress king", "the mattress king. always a sale"],
  ["boombox", "the guy with the radio", "radio guy", "you’ll hear the radio guy first"],
  ["owl", "the library", "library", "past the library. shh"],
  ["vending-machine", "the vending machine", "vending (why)", "a vending machine. outside. why"],
  ["whale", "the car wash with the whale", "car wash", "past the whale. it’s a car wash"],
  ["dino", "the mini golf", "mini golf", "past the dinosaur. it’s mini golf"],
  ["piano", "the piano teacher", "piano lady", "you’ll hear scales. keep going"],
  ["mailbox", "the mailbox", "mailbox", "past the mailbox. it’s just tall"],
  ["house", "the house with the lights", "lights up all year", "those lights are up all year"],
  ["ufo", "the ufo", "ufo", "don’t ask about the ufo"],
  ["flower", "the flower lady", "flowers", "say hi to the flower lady"],
  ["film-35mm", "the movie theater", "movies", "past the movies. both screens"],
  ["rock", "the big rock", "big rock", "a big rock. the kids paint it"],
  ["saguaro", "the cactus", "cactus", "there’s a cactus. nobody knows"],
  ["weight", "the gym that’s a bank now", "gym (it’s a bank)", "the gym’s a bank now. long story"]
];
export const TOWNS = ["Lower Pudding", "East Ketchup", "Little Big Falls", "Upper Spoon", "Butter Falls", "Fort Nap", "Mount Pretty Good", "New Old Bridge", "Dry Lake", "Biscuit Landing", "Three Forks and a Knife", "Lake Behind It", "Gravy Point", "Almost Springs", "West Toast", "Pancake Flats", "Mild Rapids", "North Elbow", "Saucer Bay", "Left Turn", "Point Taken", "Old New Haven Road", "Crouton Heights", "Soup Harbor"];
const TREES = ["Sycamore", "Maple", "Walnut", "Cedar", "Holly", "Elm", "Pine", "Laurel", "Birch"], DOWN = ["Main", "Grand", "Center", "Mill", "Depot", "Bell", "School", "Penny"];
const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const id = (i, j) => i + j * N, inside = (i, j) => i >= 0 && j >= 0 && i < N && j < N;

export function town(seed) {
  const r = rng(seed * 7919 + 13), nodes = [], water = [0, 1, 2, 2, 0, 1, 3][Math.floor(r() * 7)]; // which side the water's on: left, right, bottom, top
  const cuts = () => { const w = Array.from({ length: N - 1 }, () => .84 + r() * .34), s = w.reduce((a, b) => a + b); let at = 78; return [at, ...w.map((x) => at += x / s * (SIZE - 156))]; };
  const xs = cuts(), ys = cuts(), p = [r() * 6, r() * 6, r() * 6, r() * 6], turn = (r() - .5) * .1, c = Math.cos(turn), s = Math.sin(turn);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let x = xs[i] + 15 * Math.sin(ys[j] / 170 + p[0]) + 7 * Math.sin(xs[i] / 90 + p[1]) - 500, y = ys[j] + 15 * Math.sin(xs[i] / 180 + p[2]) + 7 * Math.sin(ys[j] / 95 + p[3]) - 500;
    nodes.push({ i, j, x: 500 + x * c - y * s, y: 500 + x * s + y * c, wet: water === 0 ? i === 0 : water === 1 ? i === N - 1 : water === 2 ? j === N - 1 : j === 0, go: [null, null, null, null] });
  }
  // go[d]: what's down the street that way. a node's number, "water" where it runs out at the shore, or "out" where it leaves the map
  for (const n of nodes) if (!n.wet) D.forEach(([dx, dy], d) => { const a = n.i + dx, b = n.j + dy; n.go[d] = !inside(a, b) ? "out" : nodes[id(a, b)].wet ? "water" : id(a, b); });
  const dry = nodes.map((n, k) => k).filter((k) => !nodes[k].wet), cells = [];
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < N - 1; i++) { const k = [id(i, j), id(i + 1, j), id(i + 1, j + 1), id(i, j + 1)]; if (k.every((q) => !nodes[q].wet)) cells.push({ i, j, k }); }
  // the railroad goes straight through the middle of some blocks, the long way along the water
  const up = water < 2, lines = [1, 2, 3].filter((q) => up ? (water === 0 ? q > 1 : q < 3) : (water === 3 ? q > 1 : q < 3)), rail = { up, at: lines[Math.floor(r() * lines.length)] };
  rail.over = (a, d) => { const n = nodes[a]; return up ? (d === 0 && n.i === rail.at) || (d === 2 && n.i === rail.at + 1) : (d === 1 && n.j === rail.at) || (d === 3 && n.j === rail.at + 1); };
  for (const q of cells) q.rail = up ? q.i === rail.at : q.j === rail.at;
  // cut a street, if everybody can still get everywhere
  const whole = () => { const seen = new Set([dry[0]]), go = [dry[0]]; while (go.length) for (const m of nodes[go.pop()].go) if (typeof m === "number" && !seen.has(m)) { seen.add(m); go.push(m); } return seen.size === dry.length; };
  const cut = (a, d) => { const b = nodes[a].go[d]; if (typeof b !== "number") return false; if (nodes[a].go.filter((x) => x !== null).length < 4 || nodes[b].go.filter((x) => x !== null).length < 4) return false; nodes[a].go[d] = null; nodes[b].go[(d + 2) % 4] = null; if (whole()) return true; nodes[a].go[d] = b; nodes[b].go[(d + 2) % 4] = a; return false; };
  // the park's two blocks with the street taken out
  let park = null;
  for (const q of shuffle(cells.filter((x) => !x.rail), r)) { const e = cells.find((x) => !x.rail && ((x.i === q.i + 1 && x.j === q.j) || (x.j === q.j + 1 && x.i === q.i))); if (!e) continue; if (e.i > q.i ? cut(q.k[1], 1) : cut(q.k[3], 0)) { park = [q, e]; q.park = e.park = true; break; } }
  let gone = 0; const want = 3 + Math.floor(r() * 3);
  for (const a of shuffle(dry, r)) { if (gone >= want) break; const d = Math.floor(r() * 2); if (!rail.over(a, d) && cut(a, d)) gone++; }
  // lights, and one roundabout
  const four = shuffle(dry.filter((k) => nodes[k].go.every((x) => x !== null)), r); if (four[0] !== undefined) nodes[four[0]].is = "slow"; if (four[1] !== undefined) nodes[four[1]].is = "round"; if (four[2] !== undefined) nodes[four[2]].is = "light";
  // corners: every place is on one, and its door's on one of the two streets there
  const free = shuffle(cells.filter((q) => !q.rail && !q.park), r), pick = [PLACES[0], ...shuffle(PLACES.slice(1), r)], spots = [], used = new Set();
  const put = (q, what) => {
    for (const w of shuffle([0, 1, 2, 3], r)) {
      const k = q.k[w], n = nodes[k]; if (used.has(k) || n.is === "round") continue;
      const sx = w === 0 || w === 3 ? 1 : -1, sy = w < 2 ? 1 : -1, ways = shuffle([sx > 0 ? 0 : 2, sy > 0 ? 1 : 3], r).filter((d) => typeof n.go[d] === "number"); if (!ways.length) continue;
      const d = ways[0], m = nodes[n.go[d]], along = 72, len = Math.hypot(m.x - n.x, m.y - n.y), ux = (m.x - n.x) / len, uy = (m.y - n.y) / len, nx = d % 2 ? sx : 0, ny = d % 2 ? 0 : sy;
      const fx = n.x + ux * along, fy = n.y + uy * along, off = 64; let vx = -uy, vy = ux; if (vx * nx + vy * ny < 0) { vx = -vx; vy = -vy; }
      used.add(k); spots.push({ k: spots.length, what, name: what[1], head: what[0], node: k, d, along, len, door: [fx, fy], x: fx + vx * off, y: fy + vy * off, cell: q }); q.spot = spots.length - 1; return true;
    }
    return false;
  };
  // the diner first, as far from the middle as it likes, then everybody else
  put(free.shift(), ["mug", "the diner", "you are here", ""]);
  for (const what of pick) { if (spots.length > 10 || !free.length) break; if (!put(free[0], what)) { free.push(free.shift()); if (!put(free[0], what)) continue; } free.shift(); }
  const v = shuffle(TREES, r), h = shuffle(DOWN, r);
  return { seed, name: TOWNS[Math.floor(rng(seed * 31 + 5)() * TOWNS.length)], people: 900 + Math.floor(r() * 8200), nodes, water, rail, cells, park, spots, street: { v, h }, xs, ys };
}
const right = (d) => (d + 1) % 4, left = (d) => (d + 3) % 4;
/* the way there with the fewest turns, because that's how people tell you */
export function way(t, to) {
  const A = t.spots[0], B = t.spots[to], { nodes } = t, best = new Map(), open = [];
  const push = (cost, n, d, from) => { const k = n * 4 + d; if (!best.has(k) || best.get(k).cost > cost) { best.set(k, { cost, n, d, from }); open.push(k); } };
  const ends = (S) => [[S.node, (S.d + 2) % 4, S.along], [nodes[S.node].go[S.d], S.d, S.len - S.along]]; // out of the door: to the corner, or the other way
  // same street, same block: just go
  const same = (A.node === B.node && A.d === B.d) || (nodes[A.node].go[A.d] === B.node && nodes[B.node].go[B.d] === A.node);
  if (same) { const a = A.along, b = A.node === B.node ? B.along : A.len - B.along; return { path: [], d0: b > a ? A.d : (A.d + 2) % 4, d1: b > a ? A.d : (A.d + 2) % 4, long: Math.abs(b - a), pts: [A.door, B.door] }; }
  for (const [n, d, l] of ends(A)) push(l, n, d, null);
  while (open.length) {
    open.sort((a, b) => best.get(b).cost - best.get(a).cost); const k = open.pop(), at = best.get(k), n = nodes[at.n];
    for (const d of [at.d, right(at.d), left(at.d)]) { const m = n.go[d]; if (typeof m !== "number") continue; push(at.cost + Math.hypot(nodes[m].x - n.x, nodes[m].y - n.y) + (d === at.d ? 0 : 190), m, d, k); }
  }
  let end = null;
  for (const [n, away, l] of ends(B)) { const into = (away + 2) % 4; for (let d = 0; d < 4; d++) { if ((d + 2) % 4 === into) continue; const at = best.get(n * 4 + d); if (!at) continue; const cost = at.cost + l + (d === into ? 0 : 190); if (!end || cost < end.cost) end = { cost, k: n * 4 + d, d: into }; } }
  const path = []; for (let k = end.k; k !== null; k = best.get(k).from) path.unshift({ n: best.get(k).n, d: best.get(k).d });
  // path: every corner you get to, and which way you were going when you got there. then d1 is the last street
  let long = 0; const pts = [A.door, ...path.map((q) => [nodes[q.n].x, nodes[q.n].y]), B.door]; for (let i = 1; i < pts.length; i++) long += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return { path, d0: path[0].d, d1: end.d, long, pts };
}
