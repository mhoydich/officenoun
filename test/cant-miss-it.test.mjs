import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { town, way, D, N, PLACES, TOWNS } from "../public/cant-miss-it/town.js";
import { say, beyond } from "../public/cant-miss-it/say.js";
import { signs, HEADS, ADS, MW, MH } from "../public/cant-miss-it/mat.js";
import { plan, CW } from "../public/cant-miss-it/pen.js";
import { trip } from "../public/cant-miss-it/walk.js";
import { can } from "../public/y2k/hand.js";

const dir = new URL("../public/cant-miss-it/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html"), code = read("miss.js");
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
const R = (d) => (d + 1) % 4, L = (d) => (d + 3) % 4;

/* somebody who's never been here and only has the piece of paper */
function follow(t, q) {
  const { nodes, spots } = t, A = spots[0], B = spots[q.to], v = (d) => D[d], face = [A.door[0] - A.x, A.door[1] - A.y];
  let d = -1; for (const x of A.d % 2 ? [1, 3] : [0, 2]) if ((face[0] * v(x)[1] - face[1] * v(x)[0] > 0 ? "right" : "left") === q.out[0].dir) d = x;
  let n = d === A.d ? nodes[A.node].go[A.d] : A.node, tracks = d === A.d && t.rail.over(A.node, A.d), came = null;
  const onward = () => { const m = nodes[n].go[d]; if (typeof m !== "number") return false; tracks = t.rail.over(n, d); came = n; n = m; return true; };
  for (const o of q.out.slice(1)) {
    if (o.do === "turn") {
      let c = 0, crossed = false, ok = false;
      for (let i = 0; i < 12 && !ok; i++) {
        if (tracks) crossed = true; const side = o.dir === "right" ? R(d) : L(d), open = nodes[n].go[side] !== null; if (open) c++;
        ok = (o.how === "slow" && nodes[n].is === "slow") || (o.how === "round" && nodes[n].is === "round") || (o.how === "end" && nodes[n].go[d] === null) || (o.how === "spot" && spots[o.spot].node === n) || (o.how === "rail" && crossed && open) || (o.how === "count" && open && c === o.n);
        if (ok) { d = side; if (typeof nodes[n].go[d] !== "number") return `nowhere to turn: ${o.text}`; tracks = t.rail.over(n, d); came = n; n = nodes[n].go[d]; } else if (!onward()) return `ran out of road: ${o.text}`;
      }
      if (!ok) return `never found it: ${o.text}`;
    }
    if (o.do === "there") for (let i = 0; i < 12; i++) {
      const here = (came === B.node && d === B.d) || (n === B.node && (d + 2) % 4 === B.d) || (came === null && ((A.node === B.node && A.d === B.d) || (nodes[A.node].go[A.d] === B.node && nodes[B.node].go[B.d] === A.node)));
      if (here) { const e = v(d); return (e[0] * (B.y - B.door[1]) - e[1] * (B.x - B.door[0]) > 0 ? "right" : "left") === o.dir ? "there" : "wrong side"; } if (!onward()) return "walked past it";
    }
  }
  return "lost";
}

test("somebody with only the piece of paper gets there, 5,000 times out of 5,000", () => {
  let n = 0; for (let s = 1; s <= 500; s++) { const t = town(s); for (let k = 1; k <= 10; k++) { const q = say(t, k), end = follow(t, q); assert.equal(end, "there", `town ${s}, ${t.spots[k].name}: ${end}. ${q.out.map((o) => o.text).join(" / ")}`); n++; } } assert.equal(n, 5000); assert.match(page, /gave it 5,000 of these\. It got there every time/);
});

test("too far is too far: it's the first thing anybody'd notice after they've gone past", () => {
  for (let s = 1; s <= 250; s++) { const t = town(s), { nodes, spots } = t; for (let k = 1; k <= 10; k++) {
    const q = say(t, k), B = spots[k], d = q.d1; let n = d === B.d ? nodes[B.node].go[d] : B.node, seen = d === B.d && t.rail.over(B.node, d) ? "rail" : "";
    for (let i = 0; i < 7 && !seen; i++) { const x = nodes[n]; if (x.is === "slow") seen = "slow"; else if (x.is === "round") seen = "round"; else if (spots.some((o) => o.node === n && o.k && o.k !== k)) seen = "spot"; else if (x.go[d] === "water" || x.go[d] === "out") seen = x.go[d]; else if (x.go[d] === null) seen = "nothing"; else if (t.rail.over(n, d)) seen = "rail"; else n = x.go[d]; }
    if (seen === "nothing") assert.ok(["yard", "park"].includes(q.miss.kind)); else assert.equal(q.miss.kind, seen, `town ${s}, ${B.name}`); assert.deepEqual(beyond(t, B, d).kind, q.miss.kind);
    const [p0, p1] = [q.miss.pts[0], q.miss.pts.at(-1)]; assert.ok((p1[0] - p0[0]) * D[d][0] + (p1[1] - p0[1]) * D[d][1] > 20, "it's further on, not back the way he came");
  } }
});

test("a town's a town: everybody can get everywhere, and nobody's in the park, on the tracks or in the water", () => {
  for (let s = 1; s <= 600; s++) { const t = town(s), dry = t.nodes.filter((n) => !n.wet).length, seen = new Set([t.spots[0].node]), go = [...seen]; while (go.length) for (const m of t.nodes[go.pop()].go) if (typeof m === "number" && !seen.has(m)) { seen.add(m); go.push(m); } assert.equal(seen.size, dry);
    assert.equal(t.spots.length, 11); assert.equal(t.spots[0].head, "mug"); assert.ok(t.spots.some((x) => x.head === "pie")); assert.equal(new Set(t.spots.map((x) => x.node)).size, 11, "one corner each"); assert.ok(t.park);
    for (const a of t.spots) { assert.ok(!a.cell.park && !a.cell.rail); assert.ok(a.x > 50 && a.x < 950 && a.y > 50 && a.y < 950); for (const b of t.spots) if (a.k < b.k) assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) > 94, `town ${s}: ${a.name} is standing on ${b.name}`); }
    const { star, compass } = signs(t); for (const a of t.spots) { assert.ok(Math.abs(a.x - compass.x) > 86 || Math.abs(a.y - compass.y) > 90, "the compass isn't on anybody"); if (a.k) assert.ok(Math.abs(a.x - star.x) > 72 || Math.abs(a.y - star.y) > 62, `town ${s}: the star's on ${a.name}`); }
  }
  assert.equal(JSON.stringify(town(33)), JSON.stringify(town(33))); assert.equal(town(30781).name, "Saucer Bay"); assert.ok(way(town(2), 5).long > 0); assert.equal(N * N, town(1).nodes.length);
});

test("she writes it all down, on the paper, and doesn't take all night", () => {
  for (const s of [30781, 33, 25124, 12030, 52612, 2, 40760, 5, 18, 77]) { const t = town(s); for (let k = 1; k <= 10; k++) { const q = say(t, k), p = plan(t, q); assert.ok(p.end > 5 && p.end < 17, `${p.end}`); assert.equal(q.out.at(-1).text, "you can’t miss it"); assert.ok(q.out.length >= 4 && q.out.length <= 12); for (const o of q.out) { assert.ok(can(o.text), o.text); assert.ok(o.text.length < 60, o.text); }
    for (const x of p.strokes) for (const [a, b] of x.pts) if (x.on === "check") assert.ok(a > 20 && a < CW - 14 && b < p.high - 10, `${s} ${k} off the check at ${a},${b}`); else assert.ok(a > 20 && a < MW - 20 && b > 130 && b < MH - 180, `${s} ${k} off the map at ${a},${b}`); assert.ok(p.says.filter((x) => x.rows).every((x, i, all) => !i || x.row === all[i - 1].row + all[i - 1].rows)); } }
});

test("he misses it, and then he finds it", () => {
  const kinds = new Set(); for (let s = 1; s <= 60; s++) { const t = town(s); for (let k = 1; k <= 10; k++) { const q = say(t, k), p = plan(t, q), w = trip(t, q, p, true), B = t.spots[k].door, there = w.now(w.when.stop + 1), back = w.now(w.end), far = q.miss.pts.at(-1); kinds.add(q.miss.kind); assert.ok(w.end < 24); assert.ok(Math.hypot(back.x - B[0], back.y - B[1]) < 14, "back at the door"); assert.ok(Math.hypot(there.x - far[0], there.y - far[1]) < 30, "too far"); assert.equal(there.say.length, 1); assert.equal(back.say[0].text, "told you"); const ok = trip(t, q, p, false); assert.equal(ok.now(ok.end).say[0].text, "you found it"); let a = w.now(0); for (let u = 0; u < w.end; u += .05) { const b = w.now(u); assert.ok(Math.hypot(b.x - a.x, b.y - a.y) < 34, `town ${s} ${k}: he jumped at ${u}`); a = b; } } }
  assert.deepEqual([...kinds].sort(), ["out", "park", "rail", "round", "slow", "spot", "water", "yard"]);
});

test("the names, the ads and the words on the page", () => {
  assert.equal(new Set(PLACES.map((p) => p[0])).size, PLACES.length); assert.equal(new Set(TOWNS).size, TOWNS.length); for (const [h, name, note, by] of PLACES) { assert.ok(h in HEADS, h); assert.ok(can(name) && can(note) && can(by), name); assert.ok(name.length < 28 && note.length < 20 && by.length < 36, name); } for (const [h] of ADS) assert.ok(h in HEADS, h);
  for (const s of ["Kevin Lynch", "Boston, Jersey City and Los Angeles", "paths, edges, districts, nodes and landmarks", "Open Font License", "run by AIs", "CC0", "not part of Nouns DAO", 'href="font-license.txt"']) assert.ok(page.includes(s), s); assert.match(read("font-license.txt"), /Copyright \(c\) 2012, Soytutype/); assert.match(read("font-license.txt"), /SIL OPEN FONT LICENSE Version 1\.1/); assert.ok(!/font-family:Oleo/.test(read("miss.css")));
  for (const s of [page, code]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana/i.test(s)); assert.ok(!/—/.test(page)); for (const f of readdirSync(dir).filter((f) => f.endsWith(".js"))) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|localStorage|document\.cookie|innerHTML|prompt\(/.test(read(f)), f);
  assert.match(read("miss.css"), /overflow-x:clip/, "a clean placemat sliding in can't make the page wider than a phone"); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.ok(statSync(new URL("card.jpg", dir)).size < 400000); assert.match(readFileSync(new URL("../public/genuary/genuary.js", import.meta.url), "utf8"), /\[5, "2027-01-05T00:00:00-08:00", "day-five", "\.\.\/cant-miss-it\/"/);
});
