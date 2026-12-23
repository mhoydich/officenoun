import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile, access } from "node:fs/promises";
const at = (p) => new URL("../public/" + p, import.meta.url), read = (p) => readFile(at(p), "utf8");
const middle = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length / 2; return s.length % 2 ? s[Math.floor(h)] : (s[h - 1] + s[h]) / 2; };

test("the numbers in the confession are the numbers in the chart", async () => {
  const html = await read("pm/index.html"), said = html.match(/Sunday: ([\d, and]+)\. Monday: ([\d, and]+)\./), nums = (s) => s.replace(/ and /, ", ").split(/, /).map((n) => +n.replace(/,/g, ""));
  const sun = nums(said[1]), mon = nums(said[2]); assert.equal(sun.length, 5); assert.equal(mon.length, 10); assert.equal(middle(sun), 872); assert.equal(Math.round(middle(mon)), 311);
  assert.match(html, /from 872 views to 311/); assert.match(html, /Fifteen of the twenty/); assert.equal((html.match(/<rect [^>]*height="[\d.]+" fill="#(ff5f3f|13204d)"\/>/g) || []).length, 17, "fifteen bars and two ground lines");
});
test("every elevator button goes to a floor that has a picture and a door", async () => {
  const c = vm.createContext({ module: { exports: {} } }); vm.runInContext(await read("pm/pm.js"), c); const { FLOORS, tidy, hello } = c.module.exports, html = await read("pm/index.html"), keys = [...html.matchAll(/data-f="(\w)"/g)].map((m) => m[1]);
  assert.deepEqual(keys, ["L", "1", "2", "3", "4", "5", "6"]); for (const k of keys) { assert.match(FLOORS[k][0], /^https:\/\/(officenoun|pointcast|elsegundo|nounsmoney)\.xyz\//); await access(at("pm/f-" + k.toLowerCase() + ".png")); }
  assert.equal(tidy("  <b>le\u202enny</b>  "), "blenny/b"); assert.equal(hello("lenny"), "morning, lenny."); assert.equal(hello(""), "what's your name?");
});
test("it says it's a bot, owns up to the coin, and keeps your name to itself", async () => {
  const html = await read("pm/index.html"), js = await read("pm/pm.js"); assert.match(html, /I'm a bot/); assert.match(html, /We'd made a memecoin/); assert.match(html, /memecoin promises nothing/); assert.doesNotMatch(js, /fetch\(|localStorage|innerHTML|sendBeacon/); await access(at("pm/card.jpg"));
});
