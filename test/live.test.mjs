import test from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildDiscovery } from "../scripts/discovery.mjs";
import { buildFloorWatch } from "../scripts/streams/watch.mjs";
import { evaluateFloorWatch } from "../scripts/streams/check.mjs";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8");

test("watch-page editorial disclosures, channel address and safe DOM contract", async () => {
  const html = await read("live/index.html"), js = await read("live/live.js"), air = "https://live.officenoun.pages.dev/live/office.m3u8";
  assert.ok(html.includes(`<code>${air}</code>`)); assert.match(html, /finished show on a loop/); assert.match(html, /entitles you to nothing/); assert.match(html, /The office holds some/); assert.match(html, /we'll take you out/);
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write/); for (const id of ["title", "guide", "today", "day", "on", "next"]) assert.ok(html.includes(`id="${id}"`), id); assert.match(html, /belong to their artist/);
  assert.match(await read("live/hls-LICENSE.txt"), /Apache License/);
});

test("the Floor points at the configured mint only by an explicit link and always offers our own stream", async () => {
  const { desk } = JSON.parse(await readFile(new URL("../site.config.json", import.meta.url), "utf8"));
  const html = await read("live/index.html"), js = await read("live/live.js");
  const link = 'href="https://pump.fun/coin/' + desk.mint + '"';
  assert.ok(desk.mint && html.includes(link));
  assert.equal(html.match(/pump\.fun\/coin\//g)?.length, 1);
  assert.match(html, /<a id="pump-page" hidden href="https:\/\/pump\.fun\/coin\/\w+" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, /<div id="floor-note" hidden>[\s\S]*?off the air there/);
  assert.ok(html.includes('href="/live/floor/" id="watch-floor"'));
  const note = html.split('id="floor-note"')[1].split("</div>")[0];
  for (const fact of ["films take turns", "numbers can run late", "receive creator fees", "lose everything", "copy watch link"]) assert.ok(note.includes(fact), fact);
  assert.ok(html.includes("<code>https://live.officenoun.pages.dev/live/floor.m3u8</code>"));
  assert.doesNotMatch(js + await read("live/screens.js"), /pump\.fun|rtmps?:/i);
  assert.doesNotMatch(html, /(?:src|action)="[^"]*pump\.fun/);
});

test("the Floor has a shareable static card, one canonical watch page and the same player", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "office-watch-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const root = "https://officenoun.xyz";
  await mkdir(join(dir, "live"));
  await writeFile(join(dir, "live/index.html"), await read("live/index.html"));
  await buildFloorWatch(dir);
  await buildDiscovery(dir, root);
  const floor = await readFile(join(dir, "live/floor/index.html"), "utf8");
  const office = await readFile(join(dir, "live/index.html"), "utf8");
  const url = root + "/live/floor/", image = root + "/live/floor-card.png";
  for (const tag of [`rel="canonical" href="${url}"`, `property="og:url" content="${url}"`,
    `property="og:image" content="${image}"`, `name="twitter:image" content="${image}"`, 'property="og:image:alt"',
    'property="og:title" content="The trading floor', 'name="twitter:title" content="The trading floor',
    '<base href="/live/">', 'id="floor-note">', 'id="ch-floor" aria-pressed="true"', 'id="ch-office" aria-pressed="false"',
    'id="office-guide" hidden', 'id="pump-page" href="https://pump.fun/coin/', 'poster="floor-poster.png" aria-label="The trading floor"',
    'id="on">The trading floor', '<script src="live.js">']) assert.equal(floor.split(tag).length, 2, tag);
  assert.ok(office.includes('id="ch-office" aria-pressed="true"'));
  assert.ok(!office.includes('og:image" content="' + image));
  assert.ok((await readFile(join(dir, "sitemap.xml"), "utf8")).includes(url));
  const png = await readFile(new URL("../public/live/floor-card.png", import.meta.url));
  assert.equal(png.toString("ascii", 1, 4), "PNG");
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
  const poster = await readFile(new URL("../public/live/floor-poster.png", import.meta.url));
  assert.equal(poster.toString("ascii", 1, 4), "PNG");
  assert.deepEqual([poster.readUInt32BE(16), poster.readUInt32BE(20)], [1280, 720]);
  // Regenerating the Floor after the root was enriched must keep the Floor URL.
  await buildFloorWatch(dir);
  await buildDiscovery(dir, root);
  const bytes = await readFile(join(dir, "live/floor/index.html"));
  assert.equal(evaluateFloorWatch({ status: 200, bytes }, { status: 200, bytes: png }).status, "ok");
});
