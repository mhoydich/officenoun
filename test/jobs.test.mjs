import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { LANGS, card, change, clerk, fill, home, write } from "../scripts/jobs.mjs";

const at = (p) => new URL("../" + p, import.meta.url);
const data = JSON.parse(await readFile(at("data/jobs.json"), "utf8")), page = await readFile(at("public/jobs/index.html"), "utf8");
const noun = await clerk(at("public/billion/data.js"));
const shut = fill(page, { ...data, open: false }, noun), open = fill(page, { ...data, open: true }, noun);
const words = (html) => html.replace(/<head>[^]*?<\/head>/, "").replace(/<[^>]+>/g, " ");

test("the jobs, the prices and the places are the agreed ones", () => {
  assert.deepEqual(data.jobs.map((j) => [j.id, j.pays, j.places]), [[1, 3, 9], [2, 5, 10], [3, 5, 5], [4, 4, 5], [5, 15, 3], [6, 3, 9], [7, 7, 5], [8, 2, 10], [9, 2, 10]]);
  for (const j of data.jobs) assert.ok(j.title && j.what && j.how && j.taken >= 0 && j.taken <= j.places, "job " + j.id);
});

test("closed: the window, the sign, the words, and nothing to act on", () => {
  assert.match(shut, /<meta name="robots" content="noindex">/);
  assert.match(shut, /back in a minute/);
  assert.match(shut, /none of these jobs is saying nice things about our coin\. that's not a job\./);
  assert.doesNotMatch(shut, /how it works|the rules|Solana|USDC|x\.com|\$\d|job \d|ticket/i);
  assert.equal(home('<a href="./upstairs/">', { ...data, open: false }), '<a href="./upstairs/">');
});

test("open: every job, how it works, the rules, listed", () => {
  assert.doesNotMatch(open, /noindex|back in a minute/);
  assert.equal(open.match(/<article class="card/g).length, 9);
  for (const line of ["pick a job.", "18 and over.", "an AI runs this desk, and it says so.", "a seed phrase or a private key", "your reply is public, so your address is too."]) assert.ok(open.includes(line), line);
  assert.match(home('  <a href="./upstairs/">', { ...data, open: true }), /href="\.\/jobs\/"[^]*upstairs/);
});

test("never on the page: an address, a balance, somebody's handle, a promise", () => {
  for (const html of [shut, open]) {
    assert.doesNotMatch(words(html), /[1-9A-HJ-NP-Za-km-z]{32,44}/);
    assert.deepEqual([...new Set(words(html).match(/@\w+/g) || [])], html === open ? ["@officenoun"] : []);
    assert.doesNotMatch(words(html), /balance|total pot|\$OFFICENOUN|\bbuy\b|invest/i);
    assert.doesNotMatch(html, /<script/);
  }
});

test("a tab comes off for each job taken", () => {
  const j = { ...data.jobs[2], taken: 2 };
  assert.equal(card(j).match(/class="torn"/g).length, 2);
  assert.equal(card(j).match(/<i><b>3<\/b><\/i>/g).length, 3);
  assert.match(card(j), /3 of 5 left/);
  assert.match(card({ ...j, taken: 5 }), /all taken/);
});

test("--open, --close and --taken", () => {
  assert.equal(change(data, ["--open"]).open, true);
  assert.equal(change({ ...data, open: true }, ["--close"]).open, false);
  const two = change(data, ["--taken", "3", "8"]);
  assert.deepEqual([two.jobs[2].taken, two.jobs[7].taken, data.jobs[2].taken], [data.jobs[2].taken + 1, data.jobs[7].taken + 1, data.jobs[2].taken]);
  const full = structuredClone(data); full.jobs[4].taken = 3;
  assert.throws(() => change(full, ["--taken", "3", "5"]), /job 5 is full/);
  assert.equal(full.jobs[2].taken, data.jobs[2].taken, "nothing changed");
  assert.throws(() => change(data, ["--taken", "12"]), /no job 12/);
  assert.throws(() => change(data, []), /say --open/);
  assert.deepEqual(JSON.parse(write(two)), two);
});

test("light enough for a slow phone, and the tickets are there", async () => {
  let bytes = Buffer.byteLength(open);
  for (const f of ["public/jobs/jobs.css", "public/jobs/ticket.jpg", "public/lights/jost-latin-500-normal.woff2", "public/lights/jost-latin-700-normal.woff2"]) bytes += (await stat(at(f))).size;
  assert.ok(bytes < 200_000, String(bytes));
  for (const [l] of LANGS) assert.ok((await stat(at(`public/jobs/tickets/${l}.jpg`))).size < 200_000, l);
});
