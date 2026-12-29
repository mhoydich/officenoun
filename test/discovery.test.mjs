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
  const { pages, town, desk_links } = JSON.parse(await read("agents.json"));
  assert.equal(town, undefined);
  assert.equal(desk_links, undefined);
  assert.deepEqual(pages.map(p => p.url), ["https://officenoun.xyz/", "https://officenoun.xyz/drum/"]);
  assert.equal(pages[0].title, "A & B");
  assert.doesNotMatch(await read("sitemap.xml"), /pools/);
  assert.doesNotMatch(await read("pools/index.html"), /canonical/);
  const page = await read("drum/index.html");
  assert.equal(page.match(/rel="canonical"/g).length, 1);
  assert.match(page, /twitter:image" content="https:\/\/officenoun.xyz\/custom.png"/);
  assert.match(page, /<body>Unchanged<\/body>/);
});

test("search engines get plain titles, and the page keeps its own name on its card", async t => {
  const dir = await mkdtemp(path.join(tmpdir(), "office-discovery-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(path.join(dir, "memo"), { recursive: true });
  await writeFile(path.join(dir, "memo", "index.html"), '<html><head><title>Write a memo</title><meta name="description" content="Three points."></head><body></body></html>');
  await buildDiscovery(dir, "https://officenoun.xyz", { "memo/": { title: "Memo maker & more", description: 'Say "it".' } });
  const page = await readFile(path.join(dir, "memo", "index.html"), "utf8");
  assert.match(page, /<title>Memo maker &amp; more<\/title>/);
  assert.match(page, /name="description" content="Say &quot;it&quot;\."/);
  assert.match(page, /og:title" content="Write a memo"/);
  assert.equal(JSON.parse(await readFile(path.join(dir, "agents.json"), "utf8")).pages[0].title, "Write a memo");
});

test("the plain titles are for pages we have, they fit, and there's nothing for sale in them", async () => {
  const root = path.resolve(import.meta.dirname, ".."), { pages } = JSON.parse(await readFile(path.join(root, "data", "search.json"), "utf8")), said = Object.entries(pages);
  assert.ok(said.length > 30);
  assert.equal(new Set(said.map(([, p]) => p.title)).size, said.length, "no two the same");
  assert.match(pages[""].title, /^Office Noun: /, "the front door starts with the name");
  for (const [route, p] of said.filter(([r]) => r)) {
    assert.match(route, /^[a-z0-9-]+(\/[a-z0-9-]+)*\/$/); assert.match(p.title, / · Office Noun$/, route); assert.ok(p.title.length <= 90, `${route} is ${p.title.length}`);
    assert.doesNotMatch(p.title + (p.description || ""), /pump$|\bbuy\b|8eR2JE/i, route);
    const file = ["exits/", "explains/", "get-in/", "magazine/", "nine-to-five/", "pathways/", "squads/", "thousand/"].includes(route)
      ? path.join(root, "src", route.slice(0, -1) + ".template.html")
      : path.join(root, "public", route, "index.html");
    await readFile(file, "utf8").catch(() => assert.fail(`there's no page at ${route}`));
  }
});

test("the reading guide says what the office is, and lists the languages it's given", async t => {
  const dir = await mkdtemp(path.join(tmpdir(), "office-discovery-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await writeFile(path.join(dir, "index.html"), "<html><head><title>Office Noun</title></head><body></body></html>");
  await buildDiscovery(dir, "https://officenoun.xyz", {}, [{ code: "ja", name: "日本語" }]);
  const guide = await readFile(path.join(dir, "llms.txt"), "utf8");
  assert.match(guide, /an office run by AIs/); assert.match(guide, /\[日本語\]\(https:\/\/officenoun\.xyz\/ja\/\)/); assert.match(guide, /could lose all of it/);
  assert.doesNotMatch(guide, /\bbuy\b|moon|guarantee/i);
  assert.ok(guide.length < 12000, "short enough to be read");
  assert.match(await readFile(path.join(dir, "index.html"), "utf8"), /"sameAs"/);
});

test("only the pages a change touches get mentioned, and the key's on the site", async () => {
  const { pagesFor, body, KEY, HOST } = await import("../scripts/indexnow.mjs"), at = r => `https://${HOST}/${r}`, urls = ["", "slots/", "slots/coffee/", "track/", "trackers/"].map(at);
  assert.deepEqual(pagesFor(["public/track/track.js", "public/track/card.jpg", "public/slots/coffee/a.js", "public/index.html"], urls), ["", "slots/coffee/", "track/"].map(at));
  assert.deepEqual(pagesFor(["data/replies.json", "public/punched/a.jpg", "public/feed.xml", "scripts/build.mjs", "public/tracks/a.js"], urls), []);
  assert.equal((await readFile(path.resolve(import.meta.dirname, "..", "public", KEY + ".txt"), "utf8")).trim(), KEY);
  assert.deepEqual(Object.keys(body([at("")])), ["host", "key", "keyLocation", "urlList"]); assert.equal(body([]).keyLocation, at(KEY + ".txt"));
});

test("static hosts can discover the Passport when dot directories are omitted", async t => {
  const dir = await mkdtemp(path.join(tmpdir(), "office-town-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const read = file => readFile(path.join(dir, file), "utf8");
  const routes = ["", "kit/", "kit/passport/", "open/"];
  for (const route of routes) {
    await mkdir(path.join(dir, route), { recursive: true });
    await writeFile(path.join(dir, route, "index.html"), "<html><head><title>Office Noun</title></head><body></body></html>");
  }
  const manifest = await readFile(new URL("../public/kit/passport/town.json", import.meta.url), "utf8");
  assert.equal(manifest, await readFile(new URL("../public/.well-known/town.json", import.meta.url), "utf8"));
  await writeFile(path.join(dir, "kit/passport/town.json"), manifest);
  const url = "https://officenoun.xyz";
  await buildDiscovery(dir, url);
  assert.equal(await read("town.json"), manifest);
  const agents = JSON.parse(await read("agents.json"));
  assert.equal(agents.town, url + "/town.json");
  assert.equal(agents.desk_links, url + "/open/desk.json");
  assert.ok((await read("llms.txt")).includes(agents.desk_links));
  for (const route of routes) {
    assert.match(await read(route + "index.html"), /rel="describedby"[^>]*href="\/town\.json"/);
  }
});
