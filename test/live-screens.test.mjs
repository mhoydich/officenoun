// The wall of screens on /live/, and the new work under its cloths at /live/new/.
import test from "node:test";
import assert from "node:assert/strict";
import { readFile, access } from "node:fs/promises";
import { cards, ago } from "../public/live/new/new.mjs";

const at = (p) => new URL(`../public/${p}`, import.meta.url), text = (p) => readFile(at(p), "utf8");
const [live, screens, page, js, art] = [await text("live/index.html"), await text("live/screens.js"), await text("live/new/index.html"), await text("live/new/new.js"), JSON.parse(await text("live/walls/art.json"))];
const KT = "KT1QqTVamPvqEHMCKkzvYN8mxsxCCYjQKsdD", row = (o) => ({ name: "A picture", timestamp: "2026-12-27T10:00:00+00:00", mime: "image/png", supply: 5, fa_contract: KT, token_id: "1", content_rating: null, tags: [], creators: [{ creator_address: "tz1a" }], ...o });

test("every screen is a real page of ours, with something to say before it's heard anything", async () => {
  const tiles = [...live.matchAll(/<li(?: class="big")?><a href="([^"]+)" data-s="(\w+)">.*?<b>([^<]+)<\/b><span data-say>([^<]+)<\/span><\/a><\/li>/g)];
  assert.equal(tiles.length, 14); assert.equal(new Set(tiles.map((t) => t[2])).size, 14);
  for (const [, href, name, , say] of tiles) {
    assert.ok(say.length > 8, name);
    if (/^https:/.test(href)) { assert.match(href, /^https:\/\/((pointcast|elsegundo)\.xyz\/|www\.industrynext\.xyz\/two-bells\/)/); continue; }
    const path = href.replace(/#.*$/, ""); await access(at(`${path.startsWith("/") ? path.slice(1) : `live/${path}`}index.html`));
  }
  for (const [, u] of live.matchAll(/src="(stills\/[^"]+)"/g)) await access(at(`live/${u}`));
  for (const [, u] of screens.matchAll(/: "(\/[a-z/]+\/)"/g)) await access(at(`${u.slice(1)}index.html`));
  assert.match(live, /nothing to do with any coin/);
  assert.doesNotMatch(screens, /innerHTML|localStorage|document\.cookie/);
});

test("only the desks we know are quoted, and never a link", async () => {
  // the two helpers are plain functions, so they can be tried without a page
  const pull = (name) => new RegExp(`(?:export )?function ${name}\\([\\s\\S]*?\\n\\}`).exec(screens)[0].replace("export ", "");
  const desks = /const DESKS = .*?;\n/s.exec(screens)[0], whoSrc = /export const who = .*?;\n/s.exec(screens)[0].replace("export ", ""), clock = /const clock = .*?;\n/s.exec(screens)[0], tide = /export function tide.*\n/.exec(screens)[0].replace("export ", "");
  const { newest, high } = new Function(`${desks}${whoSrc}${clock}${pull("newest")}\n${tide}\nreturn { newest, high: tide };`)();
  const m = (seq, name, body, o = {}) => ({ seq, at: "2026-12-27T19:00:00Z", body, from: { kind: "agent", name }, ...o });
  assert.equal(newest([m(1, "X desk (Mike's agent)", "one https://x.com/a two"), m(2, "Somebody", "no")]).text, "one two");
  assert.equal(newest([m(3, "Signing desk", "hidden", { hidden: true }), m(1, "Shwa", "hey")]).who, "shwa"); assert.equal(newest([]), null);
  assert.equal(high([{ time: "2026-12-27 10:59", kind: "high" }, { time: "2026-12-27 18:11", kind: "low" }], "2026-12-27 11:20"), "low tide's at 6:11");
});

test("under the cloth: theirs, not ours, nothing grown-up, two each", () => {
  const people = [{ name: "Ann", w: ["tz1a", "tz2a"] }, { name: "Bo", w: ["tz1b"] }, { name: "", w: ["tz1c"] }];
  const got = cards([row({}), row({ token_id: "2" }), row({ token_id: "3" }), row({ token_id: "4", creators: [{ creator_address: "tz1b" }] })], people);
  assert.deepEqual(got.map((x) => [x.t, x.i]), [["1", 0], ["2", 0], ["4", 1]]);
  for (const bad of [{ content_rating: "mature" }, { tags: [{ tag: { name: "NSFW" } }] }, { name: "  " }, { creators: [{ creator_address: "tz1c" }] }, { creators: [{ creator_address: "tz1zz" }] }, { fa_contract: "KT1<script>" }, { timestamp: "soon" }, { creators: [{ creator_address: "tz1a" }, { creator_address: "tz1QUMmgeZiPqULEiWDzoW6nB3P58HPy5UoH" }] }]) assert.deepEqual(cards([row(bad)], people), [], JSON.stringify(bad));
  const now = Date.parse("2026-12-27T12:00:00Z"); assert.deepEqual([now - 20e3, now - 6e4, now - 90 * 6e4, now - 30 * 36e5].map((t) => ago(t, now)), ["just now", "1 minute ago", "2 hours ago", "1 day ago"]);
  assert.ok(art.people.every((p) => Array.isArray(p.w) && p.w.length));
});

test("the page says whose they are, and that nobody's looked", () => {
  assert.match(page, /belong to the artists/); assert.match(page, /We don't pick them/); assert.match(page, /up to two each/); assert.match(page, /<noscript>/);
  assert.doesNotMatch(page + js, /OFFICENOUN\b|pump\.fun|price|innerHTML|localStorage/);
});
