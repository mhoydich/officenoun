import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { sep } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { officeBuysArchive } from "../scripts/office-buys.mjs";
import { weigh } from "../scripts/page-weight.mjs";

const base = new URL("../public/market/buys/", import.meta.url);
const read = name => readFileSync(new URL(name, base), "utf8");
const source = edition => {
  const body = /<template id="stock">([\s\S]*?)<\/template>/.exec(read(edition + "/index.html"))[1];
  return JSON.parse(body.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&"));
};
const machine = source("02");
const { SNAPSHOT: { items }, CATALOG: groups } = source("03");
const records = [...machine.items, ...groups.flatMap(g => g.ids.map(id => items[id]))];

test("Market links to both issues, with local assets and private shortlists", () => {
  assert.match(read("../index.html"), /href="\.\/buys\/"/);
  for (const dir of ["", "02/", "03/"]) {
    const html = read(dir + "index.html");
    assert.match(html, /No tracking/i);
    assert.match(html, /connect-src 'none'/);
    assert.match(html, /name="referrer" content="no-referrer"/);
    assert.doesNotMatch(html, /script[^>]+src="https?:|office-presence\.js|visits\.js|noindex/i);
    if (dir) {
      assert.ok(read("index.html").includes('href="./' + dir + '"'));
      assert.match(html, /href="\.\.\/"/);
      assert.doesNotMatch(read(dir + "app.js"), /\b(?:fetch|XMLHttpRequest|WebSocket|sendBeacon|eval)\b/);
    }
    const resources = weigh("market/buys/" + dir + "index.html");
    assert.deepEqual(resources.missing, []);
    assert.deepEqual(resources.external, []);
  }
});

test("the five collected works remain inspectable and stay out of starter sets", () => {
  assert.equal(machine.items.length, 26);
  assert.deepEqual(machine.items.filter(x => x.collected).map(x => x.code), ["A1", "A2", "B1", "B2", "B3"]);
  const byCode = new Map(machine.items.map(i => [i.code, i]));
  for (const { codes, budget } of machine.sets) {
    assert.ok(codes.length && codes.length === new Set(codes).size);
    assert.ok(codes.every(code => !byCode.get(code).collected));
    assert.ok(codes.reduce((cost, c) => cost + byCode.get(c).micros, 0) <= budget * 1e6);
  }
  const app = read("02/app.js");
  assert.doesNotMatch(app.slice(app.indexOf("function view("), app.indexOf("function step(")), /\.collected/);
  assert.match(app, /function toggle\(c\)\s*\{\s*if\([^\n]+\.collected\)return/);
  assert.match(app, /function valid\(a\)[^\n]+!stock\.get\(c\)\.collected/);
});

test("the table and the catalog agree on 80 distinct item sources", () => {
  assert.equal(groups.length, 31);
  assert.deepEqual(groups.flatMap(g => g.ids).sort(), Object.keys(items).sort());
  assert.equal(new Set(records.map(i => i.url)).size, 80);
  const [header, ...rows] = read("research.csv").trim().split("\n");
  assert.match(header, /^Issue,Code,Edition date \(Pacific\),Office status,/);
  assert.equal(rows.length, records.length);
  for (const [j, x] of records.entries()) {
    const edition = x.code ? "02" : "03";
    const status = x.collected ? "Collected" : "Research";
    assert.ok(rows[j].startsWith('No. ' + edition + ',' + (x.code || x.id) + ',2026-12-28,' + status + ','));
    assert.ok(rows[j].includes(x.url));
    assert.ok(rows[j].includes(',' + (x.amount || x.price) + ',' + x.coin + ','));
    for (const url of [x.url, x.source, x.also, x.extraUrl, x.rightsUrl].filter(Boolean)) {
      const link = new URL(url);
      assert.equal(link.protocol, "https:");
      assert.equal(link.username + link.password, "");
    }
    assert.ok(read(edition + "/index.html").split("</noscript>")[0].includes(x.url.replaceAll("&", "&amp;")));
    if (edition === "03") assert.ok(Date.parse(x.rechecked) >= Date.parse(x.checked));
  }
});

test("the offline edition includes all public previews and resolves navigation on disk", async () => {
  const root = fileURLToPath(base);
  const bytes = await officeBuysArchive(root);
  const paths = new Set();
  let cursor = 0;
  while (bytes.readUInt32LE(cursor) === 0x04034b50) {
    const size = bytes.readUInt32LE(cursor + 18);
    const start = cursor + 30;
    const data = start + bytes.readUInt16LE(cursor + 26);
    const name = bytes.toString("utf8", start, data);
    assert.match(name, /^office-buys\/(?:0[23]\/(?:media\/)?)?[\w-]+\.[a-z0-9]+$/);
    const file = name.slice("office-buys/".length);
    paths.add(file);
    const content = bytes.subarray(data, data + size);
    if (name.endsWith(".html")) {
      const html = content.toString();
      assert.match(html, /href="\.\.?\/(?:03\/)?index\.html"/);
      assert.doesNotMatch(html, /office-buys-source\.zip|href="\.\.?\/(?:0[23]\/)?"/);
    } else {
      assert.deepEqual(content, readFileSync(new URL(file, base)));
    }
    cursor = data + size;
  }
  const files = readdirSync(root, { recursive: true })
    .map(f => f.split(sep).join("/"))
    .filter(f => /(?:^|\/)[^./][^/]*\.[a-z0-9]+$/.test(f));
  assert.deepEqual(paths, new Set(files));
  assert.equal(bytes.readUInt32LE(cursor), 0x02014b50);
  assert.equal(bytes.readUInt32LE(bytes.length - 22), 0x06054b50);
  assert.equal(bytes.readUInt16LE(bytes.length - 12), paths.size);
  assert.equal(bytes.readUInt32LE(bytes.length - 6), cursor);
  for (const x of records) {
    for (const asset of [x.pic || x.art, x.motion].filter(Boolean)) {
      assert.ok(paths.has((x.code ? "02" : "03") + asset.slice(1)), asset);
    }
  }
});
