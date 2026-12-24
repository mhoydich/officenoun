import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";

const read = (f) => readFile(new URL(`../public/desks/${f}`, import.meta.url), "utf8");
const [html, js, css, kept, hidden] = await Promise.all(["index.html", "desks.js", "desks.css", "kept.json", "hidden.json"].map(read));

test("a billion desks says everything in all five languages", () => {
  const words = js.slice(js.indexOf("const W = {"), js.indexOf("{ const w = [new URLSearchParams"));
  const W = new Function("day", "com", "and", `${words}; return W`)(() => "", (n) => String(n), (x, w) => x.join(` ${w} `)), others = ["es", "pt", "zh", "ja"];
  assert.deepEqual(Object.keys(W), ["en", ...others]);
  for (const l of others) for (const [k, v] of Object.entries(W.en)) { assert.equal(typeof W[l][k], typeof v, `${l} ${k}`); if (typeof v !== "object") assert.notEqual(String(W[l][k]), String(v), `${l} ${k}`); }
  for (const l of others) { assert.deepEqual(Object.keys(W[l]).sort(), Object.keys(W.en).sort()); assert.deepEqual(Object.keys(W[l].why).sort(), Object.keys(W.en.why).sort()); }
  for (const key of [...html.matchAll(/data-t="(\w+)"/g)].map((m) => m[1])) assert.ok(W.en[key], key);
  assert.equal(W.en.count(1), "1 light on. the rest are free.");
  assert.equal(W.es.count(2), "2 con luz. el resto está libre."); assert.equal(W.pt.count(1), "1 luz acesa. o resto está livre.");
  assert.equal(W.es.forme(["mo"], 0), "mo te saludó."); assert.equal(W.es.forme(["mo", "ines"], 0), "mo e ines te saludaron."); assert.equal(W.pt.forme(["mo", "jas"], 2), "mo, jas e mais 2 pessoas acenaram pra você.");
  assert.equal(W.en.said, "said a number, so we turned the lamp on.");      // what the server writes on a desk somebody asked for. the page says it in your language
  assert.deepEqual([...html.matchAll(/<option value="(\w+)">/g)].map((m) => m[1]), Object.keys(W));
});

test("what people write goes in as text, and nothing about money is on the page", () => {
  assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  assert.doesNotMatch(html + js, /8eR2JE36|officenoun coin|\$office/i);
  assert.match(js, /nothing to buy/);
});

test("a key never goes in a web address that gets sent anywhere", () => {
  assert.match(js, /#me=\$\{me\.n\}\.\$\{me\.key\}/);
  assert.doesNotMatch(js, /\?[^`"']*key=/);
});

test("the bots page says how to sit, the way the page itself does it", async () => {
  const at = (f) => readFile(new URL(`../public/bots/${f}`, import.meta.url), "utf8"), jobs = JSON.parse(await at("jobs.json")).jobs, job = jobs.at(-1);
  assert.equal(job.id, "desk"); assert.equal(job.url, "https://pointcast.xyz/api/desks"); assert.equal(job.things.length, 24);
  const things = {}; new Function("window", await read("things.js"))(things); assert.deepEqual(job.things, things.DeskThings.map((t) => t[0]));
  for (const f of ["index.html", "skill.md"]) { const body = JSON.parse(/-d '(\{"do":"sit".*?\})'/.exec(await at(f))[1]); assert.deepEqual(Object.keys(body), Object.keys(job.body)); assert.equal(body.kind, "bot"); }
});

test("the first 999 desks are names only", () => {
  const { kept: names } = JSON.parse(kept);
  assert.ok(Object.keys(names).length > 300);
  for (const [n, name] of Object.entries(names)) { assert.ok(+n >= 1 && +n <= 999); assert.doesNotMatch(name, /[@]|https?:|0x[0-9a-f]{40}|[1-9A-HJ-NP-Za-km-z]{32,}/); }
  assert.deepEqual(Object.keys(JSON.parse(hidden)), ["hidden"]);
});

test("a desk kept for somebody who said a number has a name and a time, and nothing else", () => {
  for (const [n, v] of Object.entries(JSON.parse(kept).held ?? {})) {
    assert.match(n, /^[1-9]\d{3,9}$/); assert.ok(+n <= 1e9, n); assert.equal(v.length, 2, n); assert.ok(Number.isInteger(v[1]) && v[1] > 1.79e9, n);
    assert.ok(v[0].trim() && [...v[0]].length <= 40, n); assert.doesNotMatch(v[0], /[@]|https?:|0x[0-9a-f]{40}|[1-9A-HJ-NP-Za-km-z]{32,}/, n);
  }
});

test("the page asks how many lamps are on now and then, not all the time", () => {
  assert.match(js, /120000 \? 30000 : 150000/); // the server behind it has a hundred thousand questions a day in it, for everything
});

test("it holds still for people who ask it to, and the picture is there", async () => {
  assert.match(css, /prefers-reduced-motion/); assert.match(js, /calm\.matches/);
  await access(new URL("../public/desks/card.jpg", import.meta.url));
});

test("the page's own code can be read by a browser", async () => {
  const { execFileSync } = await import("node:child_process"), { fileURLToPath } = await import("node:url");
  for (const f of ["desks.js", "things.js"]) execFileSync(process.execPath, ["--check", fileURLToPath(new URL(`../public/desks/${f}`, import.meta.url))], { stdio: "pipe" });
});

test("somebody with a desk can wave, in all five languages", () => {
  for (const k of ["wave", "waved", "waves", "forme"]) assert.equal(js.match(new RegExp(`\\b${k}: `, "g"))?.length, 5, k);
  assert.match(html, /id="waved"/); assert.match(js, /me && d\.state === "taken" && n > 999/); // you need a desk to wave from, and there's nobody at a kept one
});
