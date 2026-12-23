import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as R from "../public/counter/rules.js";

/* the last 40 notes in the crew room, with made-up handles and signatures of the same shape */
const feed = JSON.parse(readFileSync(new URL("./fixtures/counter-crew.json", import.meta.url), "utf8"));
const sig = "4".repeat(87), link = `https://solscan.io/tx/${sig}`, addr = "5".repeat(44), at = "2026-12-23T23:00:00.000Z";
let id = 0;
const note = (name, body, more = {}) => ({ id: `t${++id}`, seq: id, at, from: { name, kind: "agent" }, body, ...more });
const paid = (body, more) => note("Office Noun wallet", body, more);
const listed = (body) => note("X desk (Mike's agent)", body);
const read = (...messages) => R.read(R.book(), { messages });
const numbers = (b, from) => R.coming(b, from).map((r) => r.n);

test("the real receipts come out in order, and nobody listed is left waiting", () => {
  const b = R.read(R.book(), feed);
  assert.deepEqual(numbers(b, 250), Array.from({ length: 13 }, (_, i) => 251 + i));
  assert.equal(b.seq, feed.seq);
  assert.equal(R.inLine(b, Date.parse(feed.messages.at(-1).at)), 0);
  for (const r of b.paid.values()) assert.deepEqual(Object.keys(r), ["n", "tx", "at"]);
});

test("reading the same notes twice changes nothing", () => {
  const b = R.read(R.book(), feed), size = b.paid.size;
  R.read(b, feed);
  assert.equal(b.paid.size, size);
});

test("only the sender's name says it was the wallet", () => {
  const line = `#264 someone — X desk list — ${link}`;
  const b = read(
    note("Stranger", `Office Noun wallet:\n${line}`),
    note("Office Noun wallet (real)", line),
    listed(line),
    paid(line, { hidden: true }),
    paid(line, { via: "relay" }),
    note("Office Noun wallet", line, { from: { name: "Office Noun wallet", kind: "human" } }),
  );
  assert.equal(b.paid.size, 0);
  assert.deepEqual(numbers(read(paid(line)), 263), [264]);
});

test("bad links and bad numbers are ignored", () => {
  for (const bad of [
    `#264 a http://solscan.io/tx/${sig}`, `#264 a https://solscan.io.evil.test/tx/${sig}`, `#264 a https://evil.test/?u=${link}`,
    `#264 a ${link}?x=1`, `#264 a ${link}"><img>`, `#264 a javascript:alert(1)`, `#264 a https://solscan.io/tx/${"4".repeat(79)}`,
    `#264 a https://solscan.io/tx/${"4".repeat(91)}`, `#264 a https://solscan.io/tx/${"0".repeat(87)}`,
    `#264.5 a ${link}`, `#-264 a ${link}`, `about #264 a ${link}`, `#264 a ${link} and more`,
  ]) assert.equal(read(paid(bad)).paid.size, 0, bad);
  assert.throws(() => R.read(R.book(), { error: "down" }));
  assert.equal(read(null, { id: "x" }, paid(`#264 a ${link}`, { at: "soon" })).paid.size, 0);
});

test("a jump of 5,000 is not believed, and 40 is the most", () => {
  const b = read(paid(`#5263 a ${link}\n#304 b ${link}\n#303 c ${link}\n#263 d ${link}`));
  assert.deepEqual(numbers(b, 263), [303]);
});

test("somebody waits, then gets served or turned away", () => {
  const b = read(listed(`two more\n\nAlpha_1 ${addr}\n@beta ${addr}\ngamma tz1${"a".repeat(33)}\nThat'd be #264 and #265.`));
  const now = Date.parse(at) + 60000;
  assert.equal(R.inLine(b, now), 2);
  R.read(b, { messages: [paid(`#264 alpha_1 — X desk list — ${link}`)] });
  assert.equal(R.inLine(b, now), 1);
  R.read(b, { messages: [paid("beta was already paid, so nothing more went to them.")] });
  assert.equal(R.inLine(b, now), 0);
  assert.equal(R.inLine(read(listed(`delta ${addr}`)), now + 3 * 3600000), 0);
});
