import test from "node:test"; import assert from "node:assert/strict"; import { readFile } from "node:fs/promises";
import { Chess } from "../public/chess/rules.js"; import { think, look, HOW } from "../public/chess/office.js";
const at = (f) => new URL(`../public/chess/${f}`, import.meta.url), read = (f) => readFile(at(f), "utf8");
test("the office takes a mate when it's there, and a queen that's been left out", () => {
  for (const day of ["wednesday", "friday"]) { assert.equal(think("6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1", day, () => .99), "d1d8"); assert.equal(think("4k3/8/8/3q4/8/2N5/8/4K3 w - - 0 1", day, () => .99), "c3d5"); }
  assert.equal(think("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1"), null);
});
test("every move it makes is a legal one, on every day of its week", () => {
  let n = 7; const luck = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (const day of ["monday", "wednesday"]) { const g = new Chess(); for (let i = 0; i < 24 && !g.isGameOver(); i++) { const m = think(g.fen(), day, luck); assert.doesNotThrow(() => g.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }), `${day} ${m}`); } }
  assert.ok(HOW.friday.ms < 3000); assert.equal(look(new Chess()), 0);
});
test("the page keeps nothing, asks nobody and says whose rules they are", async () => {
  const [html, js, office, rules, licence] = await Promise.all(["index.html", "chess.js", "office.js", "rules.js", "LICENSE-chess.js.txt"].map(read));
  assert.doesNotMatch(js + office, /fetch\(|localStorage|XMLHttpRequest|innerHTML|cookie/); assert.match(licence, /Jeff Hlywa/); assert.match(rules.slice(0, 200), /BSD-2-Clause/); assert.match(html, /LICENSE-chess\.js\.txt/);
  assert.doesNotMatch(html.replace(/<[^>]+>/g, ""), /[1-9A-HJ-NP-Za-km-z]{43,44}|'/);
});
