import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { KT1 } from "../public/annual-report/appendix/keep/address.js";
import { CLOSES, CONTRACT, ask, no, rows } from "../public/annual-report/appendix/keep/rules.js";
import { file } from "../public/annual-report/appendix/words.js";

const at = (p) => new URL("../public/annual-report/appendix/" + p, import.meta.url), read = (p) => readFileSync(at(p), "utf8");
const T = CLOSES - 1, ME = "tz1iyDzW5oQPwMfACg7gRZjRtJkbGCoYfgbq", KT = "KT1JQ3AjzFvMnjZ9mGqrM13aj8LQBx9JpoXt";
const states = (o) => rows({ now: T, ...o }).map((r) => r.state).join(" ");

test("a row only offers what the contract would say yes to", () => {
  assert.equal(states({}), "ready find find waits");
  assert.equal(states({ me: ME, found: { b: true } }), "claim claim find waits");
  assert.equal(states({ me: ME, found: { b: true, c: true }, held: [1, 1, 0, 0], had: [true, true, false, false] }), "yours yours claim waits");
  assert.equal(states({ me: ME, held: [1, 1, 1, 1], had: [true, true, true, true] }), "yours yours yours yours");
  // one page came from a friend, so nothing brought the last one
  assert.equal(states({ me: ME, held: [1, 1, 1, 0], had: [true, true, false, false] }), "yours yours yours finish");
  assert.equal(states({ me: ME, held: [0, 1, 1, 0], had: [true, true, true, false] }), "gone yours yours waits");
  assert.equal(states({ me: ME, now: CLOSES, held: [1, 0, 0, 0], had: [true, false, false, false] }), "yours closed closed waits");
  assert.equal(states({ open: false, found: { b: true, c: true } }), "soon soon soon waits");
  assert.equal(new Date(CLOSES).toISOString(), "2027-02-01T08:00:00.000Z");
});

test("it asks the wallet for two things, and neither one moves any money", () => {
  assert.deepEqual(ask(KT, "b"), { destination: KT, amount: "0", parameters: { entrypoint: "claim", value: { int: "1" } } });
  assert.deepEqual(ask(KT, "d", ME), { destination: KT, amount: "0", parameters: { entrypoint: "finish", value: { string: ME } } });
  assert.throws(() => ask("", "a")); assert.throws(() => ask(KT, "e")); assert.throws(() => ask(KT, "d", "nobody"));
  assert.match(no('{"with":"ONE_EACH"}'), /one each/); assert.match(no("x"), /nothing was taken/);
});

test("nothing points at it until it's on the chain, and it says what it costs", () => {
  const html = read("keep/index.html"), js = read("keep/keep.js"), front = read("index.html");
  assert.ok(KT1 === "" || CONTRACT.test(KT1));
  if (!KT1) { assert.match(html, /content="noindex"/); assert.ok(!/href="keep\//.test(front)); }
  assert.match(html, /charges a few cents/); assert.match(html, /none of that comes to us/); assert.match(html, /don’t promise anything/);
  assert.ok(!/innerHTML|\$[A-Z]{3,}|\bbuy\b/.test(html + js)); assert.match(js, /integrity: SRI/);
  assert.ok(!/\byield\b|\bdetour\b/i.test(html + js + read("keep/rules.js")));
});

test("the four pictures are there at full size for minting, and the last one's name isn't written down anywhere", async () => {
  const d = await file("d merge yield detour");
  for (const f of ["a", await file("b yield"), await file("c detour"), d]) { assert.ok(existsSync(at(`mint/${f}.png`)), f); assert.ok(statSync(at(`mint/${f}.png`)).size < 400_000); }
  for (const p of ["keep/index.html", "keep/keep.js", "keep/rules.js", "keep/address.js"]) assert.ok(!read(p).includes(d), p);
});
