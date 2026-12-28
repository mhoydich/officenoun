import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { renderInterns } from "../scripts/interns.mjs";
import { badgeForHandle } from "../public/kit/office-badge.js";
import { previewHandle } from "../public/interns/interns.js";

const at = (p) => new URL(`../${p}`, import.meta.url);
const read = (p) => readFile(at(p), "utf8");
const json = async (p) => JSON.parse(await read(p));

test("interns page stays in sync with data/interns.json and bakes whole Nouns with zero JS", async () => {
  const [data, traits, html] = await Promise.all([
    json("data/interns.json"),
    json("public/kit/badge-traits.json"),
    read("public/interns/index.html")
  ]);
  assert.equal(html, await renderInterns(data, traits), "public/interns/index.html is out of date; run node scripts/interns.mjs");
  await access(at("public/interns/card.png"));
  assert.match(html, /<svg[^>]+viewBox="0 0 32 32"/);
  assert.match(html, /Satjeet Singh/);
  assert.match(html, /reserved/);
  assert.match(html, /<meta name="description" content="[^"]+"/);
  assert.match(html, /og:image" content="https:\/\/officenoun\.xyz\/interns\/card\.png"/);
  assert.match(html, /https:\/\/pointcast\.xyz\/loom\/\?to=%23interns/);
  // Plain voice, no coin talk, no hype
  assert.doesNotMatch(html, /\$OFFICENOUN|8eR2JE|pump\.fun/i);
  const prose = html
    .replace(/<style[\s\S]*?<\/style>/g, "")
    .replace(/<pre[\s\S]*?<\/pre>/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<!doctype[^>]*>/i, "");
  assert.doesNotMatch(prose, /!/);
});

test("starter jobs link to their pages, a dated check and the contributor’s merged PR", async () => {
  const data = await json("data/interns.json");
  const html = await read("public/interns/index.html");
  assert.ok(html.includes(`<time datetime="${data.updated}">${data.updated}</time>`));
  assert.doesNotMatch(html, /verified today/i);
  assert.ok(html.includes(`href="${data.repo}/pulls"`));
  assert.match(html, /href="https:\/\/github\.com\/mhoydich\/pointcast\/pull\/1993">PR #1993 · merged<\/a>/);
  assert.equal(new Set(data.starters.map(job => job.id)).size, data.starters.length);
  for (const job of data.starters) {
    const card = html.split(`<li class="job" id="${job.id}">`)[1]?.split("</li>")[0];
    assert.ok(card && job.pages.length, job.id);
    for (const slug of job.pages) {
      assert.match(slug, /^[a-z0-9-]+$/);
      assert.ok(card.includes(`href="/${slug}/"`), `${job.id} links to /${slug}/`);
      await access(at(`public/${slug}/index.html`));
    }
  }
});

test("the preview cannot submit a handle in a native GET if the script fails to load", async () => {
  const html = await read("public/interns/index.html");
  const form = html.match(/<form[^>]+id="try-form"[^>]*>[\s\S]*?<\/form>/)?.[0];
  assert.match(form, /<form[^>]+\bhidden\b/);
  assert.doesNotMatch(form, /<input[^>]+\bname\s*=/i);
});

test("empty-frame preview matches the canonical badge Noun and stays safe", async () => {
  const traits = await json("public/kit/badge-traits.json");
  const [prev, badge, js] = await Promise.all([
    previewHandle("  @Satjeet2005 ", traits),
    badgeForHandle("satjeet2005", traits),
    read("public/interns/interns.js")
  ]);
  assert.equal(prev.handle, "satjeet2005");
  assert.equal(prev.dept, badge.head.replace(/-/g, " "));
  assert.equal(prev.grid.length, 32);
  assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write|localStorage|eval\(/);
});

test("interns page is linked from /about/, /hiring/, /links/, and CONTRIBUTING.md", async () => {
  const [about, hiring, links, contrib, search] = await Promise.all([
    read("public/about/index.html"),
    read("public/hiring/index.html"),
    read("public/links/index.html"),
    read("CONTRIBUTING.md"),
    json("data/search.json")
  ]);
  assert.match(about, /href="\/interns\/"/);
  assert.match(hiring, /href="\/interns\/"/);
  assert.match(links, /href="\.\.\/interns\/"/);
  assert.match(contrib, /officenoun\.xyz\/interns\//);
  assert.ok(search.pages["interns/"]);
});
