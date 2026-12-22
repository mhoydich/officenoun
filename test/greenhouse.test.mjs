import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8");
for (const f of ["office-traits.js", "office-noun.js", "greenhouse/garden.js", "greenhouse/species/house.js", "greenhouse/certificate.js"]) vm.runInThisContext(await read(f));
const G = globalThis.OfficeGarden, S = globalThis.OfficeSpecies, C = globalThis.OfficeCertificate;
const days = ["2026-12-22", "2026-12-23", "2026-12-26", "2027-01-02", "2027-01-03", "2027-01-04", "2027-02-01"];
const grown = (over = {}) => days.reduce((p, d, i) => G.water(p, G.DEEDS[i].id, d), G.plant({ seed: 1234, species: "daisy", ...over }));

test("one stage a day, gaps are fine, seven days bloom", () => {
  const p = G.water(G.plant({ seed: 5, species: "fern" }), "kind", "2026-12-22");
  assert.equal(G.stage(p), 1);
  assert.throws(() => G.water(p, "ate", "2026-12-22"), /already-today/);
  assert.throws(() => G.water(p, "ate", "2026-12-21"), /already-today/);
  assert.throws(() => G.water(p, "mined bitcoin", "2026-12-23"), /unknown-deed/);
  assert.ok(G.inBloom(grown()));
  assert.throws(() => G.water(grown(), "ate", "2027-03-01"), /in-bloom/);
});

test("only a bloom gives seeds, and the child remembers its parent", () => {
  assert.deepEqual(G.seeds(G.plant({ seed: 5, species: "fern" })), []);
  const [a, b] = G.seeds(grown());
  assert.notEqual(a.seed, b.seed);
  assert.equal(b.parent, G.serial(grown()));
  assert.equal(b.gen, 2);
  assert.deepEqual(G.read(new URL(G.seedLink(b, "https://officenoun.xyz/greenhouse/")).hash).seed, b);
});

test("certificate links round trip, and bad ones are refused", () => {
  const c = { ...grown(), w: { n: "Dylan <b>" } };
  assert.deepEqual(G.read(new URL(G.certLink(c, "https://officenoun.xyz/greenhouse/")).hash).cert, c);
  const bad = (o) => G.read("#c=" + Buffer.from(JSON.stringify(o)).toString("base64url"));
  assert.equal(bad({ ...grown(), d: grown().d.slice(0, 6) }), null);
  assert.equal(bad({ ...grown(), k: "../../evil" }), null);
  assert.equal(bad({ ...grown(), s: -1 }), null);
  assert.equal(bad({ ...grown(), d: days.map((d) => [d, "nope"]) }), null);
  assert.equal(G.read("#c=%%%"), null);
  assert.equal(bad({ ...grown(), extra: "x" }).cert.extra, undefined);
});

test("names in a certificate are escaped, and the text a pocket signs is plain ascii", () => {
  const c = { ...grown(), w: { n: "<script>" } };
  assert.doesNotMatch(C.svg(c), /<script>/);
  for (const d of G.DEEDS) assert.match(d.say, /^[\x20-\x7e]+$/);
  assert.match(G.text(c), /^[\x0a\x20-\x7e]+$/);
  assert.match(G.text(c), /no cash value/);
});

test("every plant is the same picture twice, inside its frame, at every stage", () => {
  for (const k of Object.keys(S)) for (let st = 0; st <= 7; st++) {
    const a = S[k].draw(st, 42);
    assert.equal(a, S[k].draw(st, 42));
    assert.match(a, /viewBox="0 0 240 320"/);
    assert.doesNotMatch(a, /NaN|undefined|<script|href/);
  }
});

test("a ticket says free and names the chain, and nonsense gets no ticket", () => {
  const link = "https://officenoun.xyz/greenhouse/#c=x";
  assert.match(G.ticket(grown(), "tz1bNj15i76rA4U6fLXoV46C9kd8AcvfPef6", link), /chain: tezos[\s\S]*free, no cash value/);
  assert.match(G.ticket(grown(), "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu", link), /chain: solana/);
  assert.equal(G.ticket(grown(), "0x1234", link), null);
});

test("network.json lists the same deeds the page does", async () => {
  const n = JSON.parse(await read("greenhouse/network.json"));
  assert.deepEqual(n.deeds.map((d) => [d.id, d.says]), G.DEEDS.map((d) => [d.id, d.say]));
});

test("no inline script, no raw html, and no money words on the page", async () => {
  const page = await read("greenhouse/index.html"), js = await read("greenhouse/greenhouse.js");
  assert.doesNotMatch(page, /<script(?![^>]*\bsrc=)/);
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write|eval\(/);
  assert.doesNotMatch(js + page, /sendTransaction|signTransaction|\b(earn|yield \d|apy|airdrop)\b/i);
});
