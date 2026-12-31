import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile, readdir, stat } from "node:fs/promises";
import { NAILS, BLANKETS, blanket, address, write, read, piece, source, ASK, only } from "../public/stall/rules.js";

const at = (p) => new URL("../public/" + p, import.meta.url), text = (p) => readFile(at(p), "utf8");
const html = await text("stall/index.html"), css = await text("stall/stall.css"), js = await text("stall/stall.js"), rules = await text("stall/rules.js");
const box = vm.createContext({ window: {} }); for (const f of ["horses", "guests"]) vm.runInContext(await text(`track/${f}.js`), box);
const { HORSES, HORSE_MAPS } = box.window, names = Array.from(HORSES, (h) => h.name);
const FA = "KT1XaCf6gkjFnKg3QmPfn6gep53moMvjkj1E", A = "tz1NxEjghX2ATrTeKTDGKS1pUfde7vJA3Und";

test("every horse and every blanket gets there and back in a link", () => {
  const walls = [{ fa: FA, id: "51838" }, { fa: FA, id: "51085" }, { fa: FA, id: "0" }];
  names.forEach((_, horse) => { for (const b of BLANKETS) { const hash = write({ horse, blanket: b, walls }, names); assert.match(hash, /^#[\w%.:~-]+$/); assert.deepEqual(read(hash, names), { horse, blanket: b, walls }, names[horse] + " " + b); } });
  assert.equal(read("#floga~greek-key", names).horse, names.indexOf("floga"));
  for (const bad of ["", "#", "#nobody~stripes", "#%", "#~~"]) assert.equal(read(bad, names), null, bad);
});

test("a link can't put anything on the wall but three real tokens", () => {
  const got = read(`#floga~nonsense~${FA}:1~${FA}:1~javascript:alert(1)~KT1short:2~${FA}:x~${FA}:2:3~${FA}:4~${FA}:5~${FA}:6`, names);
  assert.equal(got.blanket, "none"); assert.deepEqual(got.walls, [1, 4, 5].map((n) => ({ fa: FA, id: String(n) }))); assert.equal(NAILS, 3);
  assert.deepEqual(only(got.walls)._or[0], { fa_contract: { _eq: FA }, token_id: { _eq: "1" } });
});

test("an address is an address, however it's pasted", () => {
  assert.equal(address(` ${A} `), A); assert.equal(address("https://objkt.com/users/" + A), A); assert.equal(address("Side-Effects.TEZ"), "side-effects.tez"); assert.equal(address("https://objkt.com/@side-effects.tez/created"), "side-effects.tez");
  for (const no of ["", "bob", ".tez", "tz1", A + "x", "0x" + "a".repeat(40), "<b>.tez", "a b.tez"]) assert.equal(address(no), "", no);
});

test("a blanket covers the horse's coat and nothing else, on every horse, standing or not", () => {
  for (const pose of Object.values(HORSE_MAPS).flat()) for (const b of BLANKETS) {
    const [bx, by] = pose.back, on = pose.map.split("\n").slice(1).flatMap((r, y) => Array.from(r, (k, x) => [k, x, blanket(b, x - bx, y - by, k)])).filter(([, , f]) => f);
    assert.ok(b === "none" ? !on.length : on.length > 100, b); assert.ok(on.every(([k, x, f]) => "bs".includes(k) && x < 34 && /^#[0-9a-f]{6}$/.test(f)), b);
  }
});

test("only pieces we can show, from places we know, with whoever made them", () => {
  const t = (more = {}) => ({ fa_contract: FA, token_id: "7", name: "  a   cat ", display_uri: "ipfs://bafybeib4vh3dvaqto4xi6icpakbhyh35v4ua5bn2mgj7eiefbphjnw44fa", flag: "none", content_rating: null, creators: [{ holder: { address: A, alias: "somebody good", tzdomain: null } }], ...more });
  const p = piece(t()); assert.equal(p.name, "a cat"); assert.equal(p.by, "somebody good"); assert.equal(p.url, `https://objkt.com/tokens/${FA}/7`); assert.ok(p.src.length === 2 && p.src.every((s) => /^https:\/\/ipfs\.(filebase\.)?io\/ipfs\/baf/.test(s)));
  assert.equal(piece(t({ creators: [{ holder: { address: A, alias: null, tzdomain: null } }] })).by, "tz1Nx…3Und"); assert.equal(piece(t({ name: "x".repeat(300) })).name.length, 90);
  for (const no of [{ flag: "banned" }, { flag: "removed" }, { content_rating: "mature" }, { display_uri: null }, { display_uri: "https://example.com/a.png" }, { display_uri: "data:image/svg+xml,<svg/>" }, { fa_contract: "KT1" }, { token_id: "1e3" }, { creators: [{ holder: { address: "tz1TKYzCdNUf8msgg1VzgDZq3q9GTYgo5TWi" } }] }]) assert.equal(piece(t(no)), null, JSON.stringify(no));
  assert.deepEqual(source("javascript:alert(1)"), []); assert.deepEqual(source("ipfs://nope"), []); assert.doesNotMatch(rules + js, /assets\.objkt|no-referrer/);
  for (const q of Object.values(ASK)) assert.ok(q.includes("content_rating") && q.includes("flag") && q.includes("alias"));
});

test("the page says who made what, sends nothing to us and asks for nothing", () => {
  for (const id of js.matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(html.includes(`id="${id[1]}"`), id[1]);
  assert.match(html, /nothing to connect or sign/); assert.match(html, /belongs to whoever made it/); assert.match(html, /<noscript>/); assert.match(html, /<label for="who">/); assert.match(html, /<label for="horse">/); assert.equal((html.match(/role="status"/g) || []).length, 2);
  assert.doesNotMatch(html + js + css + rules, /—|innerHTML|insertAdjacentHTML|\$OFFICENOUN|confetti|\bbuy\b|\bprice/i); assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)|style=|\son\w+=/);
  assert.deepEqual([...js.matchAll(/https:\/\/([\w.]+)/g)].map((m) => m[1]).filter((h) => !["data.objkt.com", "officenoun.xyz"].includes(h)), []);
  const first = read(js.match(/const FIRST = "([^"]+)"/)[1], names); assert.equal(names[first.horse], "floga"); assert.equal(first.walls.length, 3);
});

test("it's a small page, with its card and nothing left lying about", async () => {
  assert.deepEqual((await readdir(at("stall/"))).sort(), ["card.jpg", "index.html", "rules.js", "stall.css", "stall.js"]);
  let n = 0; for (const f of ["stall/index.html", "stall/stall.css", "stall/stall.js", "stall/rules.js", "track/horses.js", "track/guests.js", "track/nouns.png"]) n += (await stat(at(f))).size; assert.ok(n < 200000, String(n)); assert.ok((await stat(at("stall/card.jpg"))).size < 200000);
});
