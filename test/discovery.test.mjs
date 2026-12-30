import assert from "node:assert/strict";
import { test } from "node:test";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildDiscovery, oneAddress } from "../scripts/discovery.mjs";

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
    const file = ["desk/", "exits/", "explains/", "get-in/", "magazine/", "nine-to-five/", "pathways/", "squads/", "thousand/"].includes(route)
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

test("the sitemap gives a day only where one's known, and a page that just sends people on isn't on the lists", async t => {
  const dir = await mkdtemp(path.join(tmpdir(), "office-discovery-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const make = async (route, html) => { await mkdir(path.join(dir, route), { recursive: true }); await writeFile(path.join(dir, route, "index.html"), html); };
  await make("", "<html><head><title>Office Noun</title></head><body></body></html>");
  await make("exits", '<html><head><title>Exits</title></head><body><a href="../charter/index.html#rules">rules</a> <a href="index.html">here</a> <a href="https://example.com/index.html">elsewhere</a></body></html>');
  await make("lamp", '<html><head><title>Lamp</title><meta http-equiv="refresh" content="1;url=/desks/"></head><body></body></html>');
  await buildDiscovery(dir, "https://officenoun.xyz", { "exits/": { title: "Fees", description: "What you keep." } }, [], routes => new Map(routes.filter(r => r === "exits/").map(r => [r, "2026-12-28T12:00:00-08:00"])));
  const read = file => readFile(path.join(dir, file), "utf8"), map = await read("sitemap.xml"), exits = await read("exits/index.html");
  assert.match(map, /exits\/<\/loc><lastmod>2026-12-28T12:00:00-08:00<\/lastmod>/); assert.match(map, /<loc>https:\/\/officenoun\.xyz\/<\/loc><\/url>/); assert.doesNotMatch(map, /lamp/);
  assert.match(exits, /<meta name="description" content="What you keep\.">/); assert.match(exits, /rel="describedby"[^>]*href="\/llms\.txt"/);
  assert.match(exits, /href="\.\.\/charter\/#rules"/); assert.match(exits, /href="\.\/">here/); assert.match(exits, /href="https:\/\/example\.com\/index\.html"/);
  const agents = JSON.parse(await read("agents.json")), all = JSON.parse(await read("pages.json"));
  assert.equal(all.pages[1].title, "Fees");
  assert.deepEqual(agents.pages.map(p => p.title), ["Exits"]); assert.deepEqual(all.pages.map(p => p.changed), [undefined, "2026-12-28T12:00:00-08:00"]); assert.equal(agents.all_pages, "https://officenoun.xyz/pages.json");
  assert.ok(agents.actions.length >= 4 && agents.actions.every(a => a.name && a.what && typeof a.public === "boolean" && a.guide));
});

test("a page's template and data count as the page, and nobody makes a date up", async () => {
  const { routesOf } = await import("../scripts/indexnow.mjs"), { changed } = await import("../scripts/changed.mjs"), routes = ["", "exits/", "ja/", "today/", "track/", "track/horse/one/", "wire/"];
  assert.deepEqual(["data/exits.json", "src/exits.template.html", "data/words/ja.json", "readouts/2026-11-11.md", "scripts/horse-pages.mjs", "scripts/build.mjs", "data/replies.json"].map(f => routesOf(f, routes)), [["exits/"], ["exits/"], ["ja/"], [""], ["track/horse/one/"], [], []]);
  const dates = new Map([["public/track/index.html", "2026-12-27T09:00:00-08:00"], ["public/track/track.js", "2026-12-28T09:00:00-08:00"], ["data/exits.json", "2026-12-20T09:00:00-08:00"]]), when = changed(dates, routes, ["", "today/"], "2026-12-30");
  assert.deepEqual([...when].sort(), [["", "2026-12-30"], ["exits/", "2026-12-20T09:00:00-08:00"], ["today/", "2026-12-30"], ["track/", "2026-12-28T09:00:00-08:00"]]);
  assert.equal(changed(new Map(), routes, [""], "2026-12-30").size, 0);
});

test("only links to local index files lose the filename", () => {
  const link = href => "<a href='" + href + "'>go</a>";
  const site = "https://officenoun.xyz";
  for (const [before, after] of [["/index.html?x=1#two", "/?x=1#two"], [site + "/desk/index.html", site + "/desk/"]]) {
    assert.equal(oneAddress(link(before), site), link(after));
  }
  for (const html of [link("//example.com/index.html"), link("other-index.html"), link("?next=/index.html"), "<script>" + link("index.html") + "</script>"]) {
    assert.equal(oneAddress(html, site), html);
  }
});

test("the full guide fits with all languages and public pages", async t => {
  const dir = await mkdtemp(path.join(tmpdir(), "office-guide-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const source = file => readFile(new URL("../" + file, import.meta.url), "utf8");
  const { pages } = JSON.parse(await source("data/search.json"));
  const { languages } = JSON.parse(await source("data/languages.json"));
  const routes = new Set([...Object.keys(pages), "kit/passport/", "open/", "today/", "org/", "wire/", "bench/study/", "links/"]);
  for (const route of routes) {
    await mkdir(path.join(dir, route), { recursive: true });
    await writeFile(path.join(dir, route, "index.html"), "<html><head><title>Office Noun</title></head><body></body></html>");
  }
  await writeFile(path.join(dir, "kit/passport/town.json"), await source("public/kit/passport/town.json"));
  await buildDiscovery(dir, "https://officenoun.xyz", pages, languages);
  const guide = await readFile(path.join(dir, "llms.txt"), "utf8");
  assert.ok(guide.length < 12000, guide.length);
  assert.doesNotMatch(guide, /\bbuy\b|moon|guarantee|officenoun\.fun|: undefined/i);
  for (const line of guide.split("\n").filter(s => s.startsWith("- "))) assert.match(line, /^- \[.+?\]\(https:\/\/.+?\): .+/);
  const { actions } = JSON.parse(await readFile(path.join(dir, "agents.json"), "utf8"));
  assert.equal(actions.length, 6);
  assert.equal(actions.find(a => a.name === "clock_in").public, true);
  assert.equal(actions.find(a => a.name === "look_up_a_coin").method, "GET");
});
