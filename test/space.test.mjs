import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { Parts } from "../public/no-peeking/noun.js";
import * as S from "../public/space/suite.js";
import { LIGHT, office, phase, spot, tall } from "../public/space/paint.js";

const at = (p) => new URL("../public/space/" + p, import.meta.url), file = (p) => readFileSync(at(p), "utf8");
const parts = new Parts(JSON.parse(readFileSync(new URL("../public/bots/build/traits.json", import.meta.url), "utf8"))), book = JSON.parse(file("suites.json"));
const soup = { suite: 803, picks: { body: "gold", accessory: "none", head: "shower", glasses: "hip-rose" }, wall: 3, thing: 7, sign: "soup news", back: "it’s tomato again", door: "https://soup.example.com/today" };
const says = (o, seq, id = "m_" + seq, kind = "human") => ({ id, seq, from: { kind }, body: S.note(o) });

test("an office travels in its link and comes out the same", () => {
  assert.deepEqual(S.read("#" + S.write(soup), parts), soup);
  const odd = { ...soup, sign: "Ana ~ B's (one) 🐈", back: "", door: "" }; assert.deepEqual(S.read(S.write(odd), parts), odd); assert.match(S.write(odd), /^[\w.~%-]+$/);
  assert.ok(S.write({ ...soup, sign: "🐈".repeat(40), back: "ü".repeat(90), door: "https://example.com/" + "a".repeat(100) }).length < 900);
  assert.equal(Array.from(S.read(S.write({ ...soup, sign: "x".repeat(80) }), parts).sign).length, S.SIGN);
});

test("a cut-off or made-up link isn't an office", () => {
  const good = S.write(soup);
  for (const bad of ["", "#", "803", good.slice(0, 20), good.replace("1.803", "2.803"), good.replace("803", "805"), good.replace("803", "1301"), good.replace("803", "101"), good.replace(/\.37~/, ".97~"), good.replace(/\.37~/, ".3~"), "x".repeat(1000)]) assert.equal(S.read(bad, parts), null, bad);
  assert.equal(S.read(good.split("~")[0] + "~%E0%A4%A", parts).sign, "", "half a letter is no letter");
});

test("a door is an ordinary https address, and nothing cleverer", () => {
  for (const [typed, to] of [["yoursite.com", "https://yoursite.com/"], [" http://yoursite.com/a?b=1 ", "https://yoursite.com/a?b=1"], ["@officenoun", "https://x.com/officenoun"], ["https://sub.a-b.co.uk/x#y", "https://sub.a-b.co.uk/x#y"]]) assert.equal(S.door(typed), to);
  for (const bad of ["", "soup", "javascript:alert(1)", "data:text/html,hi", "ftp://a.com", "https://user:pass@a.com", "https://a.com:8443/", "https://127.0.0.1/", "https://localhost/", "https://[::1]/", "https://a.com/ b", "https://a.com/\"onload=", "https://" + "a".repeat(200) + ".com", "//", "https://a"]) assert.equal(S.door(bad), "", bad);
  assert.equal(S.read(S.write(soup).replace(/~[^~]*$/, "~javascript%3Aalert(1)"), parts).door, "", "not from a link either");
});

test("it asks for a sign, and says so when an address looks wrong", () => {
  assert.equal(S.wrong(soup), ""); assert.match(S.wrong({ ...soup, sign: "  " }), /needs a sign/); assert.match(S.wrong({ ...soup, door: "not a site" }), /address/); assert.equal(S.wrong({ ...soup, door: "" }), "");
});

test("the building has no thirteenth floor, and it gets taller before it's full", () => {
  assert.equal(S.floorsFor(0), 10); assert.equal(S.suitesOn(10).length, 40); assert.equal(S.floorsFor(30), 10); assert.equal(S.floorsFor(31), 11);
  const many = S.suitesOn(S.floorsFor(60)); assert.ok(many.length >= 70); assert.ok(many.every(S.real)); assert.ok(!many.some((n) => Math.floor(n / 100) === 13)); assert.ok(many.includes(1204) && many.includes(1401)); assert.equal(new Set(many).size, many.length);
  assert.ok(tall(10) > 700); assert.ok(spot(10, 0)[1] > spot(10, 39)[1], "the second floor's at the bottom");
});

test("everybody gets the room they asked for, or the next one along if somebody beat them to it", () => {
  const all = S.tenants({ in: [{ look: S.write({ ...soup, suite: 301 }), from: "m_9" }], gone: ["m_5"] }, [
    says({ ...soup, suite: 301, sign: "late" }, 1), says({ ...soup, suite: 302 }, 2), says({ ...soup, suite: 302, sign: "later" }, 3), says({ ...soup, suite: 301 }, 9), says({ ...soup, suite: 204, sign: "moved out" }, 5), { id: "m_6", seq: 6, body: "hello, is this the front desk?" }, says({ ...soup, suite: 302 }, 7, "m_7"),
  ], parts);
  assert.equal(all.size, 4); assert.ok(all.get(301).open); assert.equal(all.get(302).sign, "late"); assert.equal(all.get(303).sign, "soup news"); assert.equal(all.get(304).sign, "later"); assert.equal(all.get(303).wanted, 302); assert.ok(!all.get(302).open && !all.get(303).open, "nobody's door opens until we've looked"); assert.ok(!all.has(204));
});

test("next door is somebody else's place, and only ever one we've opened", () => {
  const all = S.tenants(book, [says({ ...soup, suite: 205 }, 1), says({ ...soup, suite: 203 }, 2)], parts); assert.ok(!all.get(203).open);
  const stops = new Set(); let n = 204; for (let i = 0; i < 20; i += 1) { const o = S.beside(all, n); assert.ok(o.open && o.door); assert.notEqual(o.suite, n); n = o.suite; stops.add(n); } assert.equal(stops.size, book.in.length, "you can walk all the way round");
  assert.equal(S.beside(all, S.beside(all, 503).suite, -1).suite, 503); assert.ok(S.beside(all, 1104)); assert.equal(S.beside(new Map(), 204), null);
});

test("the ones already in are ours, they say so, and their doors go to our own sites", () => {
  const ours = ["pointcast.xyz", "elsegundo.xyz", "nounsmoney.xyz", "tonebloom.xyz", "passportz.xyz", "stampz.xyz", "industrynext.xyz", "thasher.xyz"], rooms = new Set();
  for (const t of book.in) { const o = S.read(t.look, parts); assert.ok(o, t.look); assert.equal(S.write(o), t.look, "written the way the page writes it"); assert.ok(o.sign && o.door, t.look); assert.ok(!rooms.has(o.suite)); rooms.add(o.suite); assert.match(t.since, /^\d{4}-\d\d-\d\d$/); if (t.ours) assert.ok(ours.includes(S.host(o.door)), o.door); else assert.match(t.from, /^m_\w+$/, "somebody else's comes with the message they moved in with"); }
  assert.equal(book.in.filter((t) => t.ours).length, ours.length);
});

test("whoever's in the window is whole: nothing's drawn over them", () => {
  for (const t of book.in) {
    const o = S.read(t.look, parts), grid = Array.from({ length: 42 }, () => new Array(44).fill("")), c = { fillStyle: "", fillRect(x, y, w, h) { for (let j = y; j < y + h; j += 1) for (let i = x; i < x + w; i += 1) if (grid[j]?.[i] !== undefined) grid[j][i] = this.fillStyle; } };
    office(c, 0, 0, o, parts, LIGHT.night); const { color, from } = parts.grid(o.picks); let seen = 0;
    for (let r = 0; r < 32; r += 1) for (let x = 0; x < 32; x += 1) if (from[r][x] >= 0) { assert.equal(grid[r + 4][x + 5], `rgb(${parts.palette[color[r][x]]})`, `${o.sign} at ${x},${r}`); seen += 1; }
    assert.ok(seen > 200);
  }
  assert.deepEqual([3, 6, 12, 17, 19, 23].map(phase), ["night", "dawn", "day", "golden", "dusk", "night"]);
});

test("the window can go on other people's websites, and it's the only page of ours that can", () => {
  const h = readFileSync(new URL("../public/_headers", import.meta.url), "utf8"), rule = h.split(/\n(?=\/)/).find((r) => r.startsWith("/space/window/*")); assert.ok(rule);
  assert.match(rule, /\n {2}! X-Frame-Options\n/); assert.match(rule, /frame-ancestors \*/); assert.match(rule, /default-src 'none'/); assert.equal((h.match(/! X-Frame-Options/g) || []).length, 1); assert.match(h, /^\/\*\n(?: {2}.*\n)* {2}X-Frame-Options: DENY/);
});

test("what the page promises is what it does", () => {
  const html = file("index.html"), js = ["space.js", "glass.js", "paint.js", "suite.js"].map(file).join("\n"), win = file("window/window.js") + file("window/index.html") + file("glass.js") + file("suite.js") + file("paint.js");
  assert.ok(!/innerHTML|document\.cookie|sendBeacon|XMLHttpRequest|WebSocket|eval\(/.test(js + win)); assert.ok(!/localStorage|sessionStorage|https:\/\/pointcast\.xyz\/api|visits\.js/.test(win), "the window keeps nothing and tells nobody");
  assert.match(html, /doesn’t set cookies or keep track of anybody/); assert.match(js, /rel: 'noopener nofollow ugc'/); assert.ok(!/\$[A-Z]{3,}|coin|pump/i.test(html + js + win)); assert.ok(existsSync(at("card.jpg"))); assert.match(html, /<link rel="canonical" href="https:\/\/officenoun\.xyz\/space\/">/); assert.match(html, /We’re not part of Nouns DAO/);
  const build = readFileSync(new URL("../scripts/build.mjs", import.meta.url), "utf8"); assert.match(build.match(/const UNSEEN = new Set\(\[[^;]*\);/)[0], /"space"/, "no counter gets added to the window");
});
