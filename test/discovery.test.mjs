import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildDiscovery } from "../scripts/discovery.mjs";

test("discovery follows public pages and preserves existing metadata and exclusions", async t => {
  const dir = await mkdtemp(path.join(tmpdir(), "office-discovery-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const read = file => readFile(path.join(dir, file), "utf8");
  const make = async (route, meta = "") => {
    await mkdir(path.join(dir, route), { recursive: true });
    await writeFile(path.join(dir, route, "index.html"),
      `<html><head><title>A &amp; B</title>${meta}</head><body>Unchanged</body></html>`);
  };
  await make("");
  await make("drum", '<link rel="canonical" href="https://officenoun.xyz/drum/"><meta property="og:image" content="https://officenoun.xyz/custom.png">');
  await make("pools", '<meta content="noindex" name="robots">');
  await buildDiscovery(dir, "https://officenoun.xyz");
  const { pages } = JSON.parse(await read("agents.json"));
  assert.deepEqual(pages.map(p => p.url), ["https://officenoun.xyz/", "https://officenoun.xyz/drum/"]);
  assert.equal(pages[0].title, "A & B");
  assert.doesNotMatch(await read("sitemap.xml"), /pools/);
  assert.doesNotMatch(await read("pools/index.html"), /canonical/);
  const page = await read("drum/index.html");
  assert.equal(page.match(/rel="canonical"/g).length, 1);
  assert.match(page, /twitter:image" content="https:\/\/officenoun.xyz\/custom.png"/);
  assert.match(page, /<body>Unchanged<\/body>/);
});
