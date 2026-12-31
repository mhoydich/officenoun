import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const dir = new URL("../public/ten/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8");
const page = read("index.html"), given = read("for/index.html"), code = read("ten.js"), acts = read("acts.js"), film = read("movie.js"), street = read("street.js");
const png = (f) => { const b = readFileSync(new URL(f, dir)); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
const five = [...acts.matchAll(/\{ id: "(\w+)", say: "([^"]+)", wall: "(\w+)".*?tens: \[([\d.]+), ([\d.]+)\], drop: ([\d.]+), long: ([\d.]+)/g)].map((m) => ({ id: m[1], say: m[2], wall: m[3], a: +m[4], b: +m[5], drop: +m[6], long: +m[7] }));

test("there are five ways to turn up, and each one has its wall, its sound and its ten", () => {
  assert.deepEqual(five.map((a) => a.id), ["car", "knight", "burger", "paddle", "stage"]);
  for (const a of five) {
    assert.deepEqual(png(`wall-${a.wall}.png`).every((n) => n > 40), true, a.wall);
    assert.ok(a.a < a.b && a.b < a.drop && a.drop + 2 < a.long, `${a.id}: first card, second card, then the banner, with time to read it`);
    const size = statSync(new URL(`${a.id}.m4a`, dir)).size; assert.ok(size > 90000 && size < 180000, `${a.id}.m4a is ${size}`);
  }
});

/* an m4a says how long it is; the video needs it to be at least as long as the picture, with a bit over */
test("every sound outlasts its film", () => {
  for (const a of five) {
    const b = readFileSync(new URL(`${a.id}.m4a`, dir)), i = b.indexOf("mdhd"), scale = b.readUInt32BE(i + 16), long = b.readUInt32BE(i + 20) / scale;
    assert.equal(scale, 48000, a.id); assert.ok(long > a.long + .2, `${a.id}: ${long.toFixed(2)} for ${a.long}`);
  }
});

test("there are twenty-four people to be, two judges, and a word for each", () => {
  assert.deepEqual(png("nouns.png"), [832, 32]);
  const who = code.match(/export const WHO = (\[[^\]]+\])/)[1]; assert.equal(JSON.parse(who).length, 24); assert.equal(new Set(JSON.parse(who)).size, 24); assert.match(code, /NOUNS = 24/);
});

test("the ideas fit on the banner", () => {
  const ideas = JSON.parse(code.match(/IDEAS = (\[[^\]]+\])/)[1]); assert.ok(ideas.length >= 14); assert.equal(new Set(ideas).size, ideas.length);
  const most = +code.match(/what: (\d+) \}/)[1]; for (const s of ideas) { assert.ok(s.length <= most, s); assert.equal(s, s.toLowerCase()); assert.ok(!/[!?]$/.test(s), s); }
  assert.match(page, new RegExp(`id="what"[^>]+maxlength="${most}"`)); assert.match(page, new RegExp(`id="name"[^>]+maxlength="${code.match(/name: (\d+), what: \d+ \}/)[1]}"`));
});

test("what you type stays in the link", () => {
  for (const s of [code, acts, street, read("dust.js"), film]) assert.ok(!/XMLHttpRequest|sendBeacon|WebSocket|EventSource|localStorage|sessionStorage|document\.cookie|https?:\/\/(?!localhost)[^\s"')]+/.test(s.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, "")), "nothing goes anywhere");
  assert.equal((code.match(/fetch\(/g) || []).length, 1, "it fetches the sounds and nothing else"); assert.match(code, /fetch\(new URL\(`\$\{id\}\.m4a`, HERE\)\)/);
  assert.match(code, /new URL\("for\/", HERE\)\}#\$\{new URLSearchParams/, "after the #, so it never reaches a server");
  assert.match(page, /What you type stays in the link\. Nobody keeps a copy, and that includes us\./);
});

test("words go through the same check as everywhere else, on the way out and on the way in", () => {
  assert.match(code, /import \{ tidy, kind \} from "\.\.\/returns\/rules\.js"/);
  assert.match(code, /const no = wrong\(ten\.name\) \|\| wrong\(ten\.what\); if \(no\) \{ say\(no\); return false; \}/);
  assert.match(code, /bad: !!\(wrong\(name\) \|\| wrong\(what\)\)/); assert.match(code, /if \(!t \|\| t\.bad\)/);
  assert.ok(!/innerHTML|insertAdjacentHTML|document\.write/.test(code), "nobody's words are ever read as html");
});

test("the video maker keeps its credit, and says what was changed", () => {
  assert.match(film, /Claude added one thing: aac/); assert.match(film, /export async function film/); assert.match(film, /aac=null/);
  assert.match(code, /aac: \{ bytes, from: EARLY \}/);
});

test("both pages say what they are, with a picture to share, and no coin", () => {
  for (const [f, s] of [["card.jpg", page], ["for/card.jpg", given]]) { assert.deepEqual(jpg(f), [1200, 630], f); assert.ok(statSync(new URL(f, dir)).size < 300000, f); assert.match(s, new RegExp(`og:image" content="https://officenoun\\.xyz/ten/${f}"`)); assert.match(s, /og:image:alt" content="[^"]{60,}"/); assert.match(s, /run by AIs/); }
  for (const s of [page, given, code]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana|price\b/i.test(s), "no coin here");
  assert.match(given, /name="robots" content="noindex"/); assert.match(page, /CC0/); assert.match(page, /not part of Nouns DAO/);
  for (const s of [page, given]) assert.ok(!/—/.test(s));
});

test("nothing was left behind that isn't used", () => {
  const used = new Set(["index.html", "ten.css", "ten.js", "street.js", "acts.js", "dust.js", "movie.js", "nouns.png", "card.jpg", "for", ...five.map((a) => `${a.id}.m4a`), ...five.map((a) => `wall-${a.wall}.png`)]);
  assert.deepEqual(readdirSync(dir).filter((f) => !used.has(f)), []); assert.deepEqual(readdirSync(new URL("for/", dir)).sort(), ["card.jpg", "index.html"]);
});
