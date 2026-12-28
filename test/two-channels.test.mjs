// officenoun.xyz/live/ has two channels, officenoun.xyz/tv.m3u puts them on a television, and officenoun.pages.dev/guide.xml says what's on
import test from "node:test";
import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import { guide, office, onRequestGet, walls } from "../functions/guide.xml.js";
const at = (p) => new URL("../" + p, import.meta.url), text = (p) => readFile(at(p), "utf8");
/* a day of the walls, and an hour in, a longer film with another part in it takes over */
const NOW = Date.parse("2026-12-27T20:55:30Z"), PARTS = Array.from({ length: 250 }, (_, i) => ({ at: new Date(Date.parse("2026-12-27T20:54:00Z") + i * 360000).toISOString(), part: i < 9 ? 1 + (i % 3) : 1 + ((i - 9) % 4), of: i < 9 ? 3 : 4, by: i % 3 ? ["person 1", "person 2"] : ["Tom & <Jerry>"] }));
const times = (xml) => [...xml.matchAll(/start="(\d{14}) \+0000" stop="(\d{14}) \+0000" channel="(\w+)\.officenoun"/g)].map((m) => [m[3], m[1], m[2]]);

test("the channel list is one short file, with a name, a picture and an address for each", async () => {
  const L = (await text("public/tv.m3u")).trim().split("\n"); assert.match(L[0], /^#EXTM3U .*https:\/\/officenoun\.pages\.dev\/guide\.xml/); assert.equal(L.length, 5);
  for (const i of [1, 3]) { assert.match(L[i], /^#EXTINF:-1 tvg-id="\w+\.officenoun" tvg-chno="\d"/); await access(at("public" + /tvg-logo="https:\/\/officenoun\.xyz([^"]+)"/.exec(L[i])[1])); assert.match(L[i + 1], /^https:\/\/[\w./-]+\.m3u8$/); }
  const page = await text("public/live/index.html"), js = await text("public/live/live.js"); assert.ok(page.includes("https://officenoun.xyz/tv.m3u")); for (const u of [L[2], L[4]]) assert.ok(page.includes(u), u); assert.ok(js.includes("https://officenoun.xyz/tv.m3u"));
});

test("the guide joins up with no gaps, a day ahead, and calls the channels what the list calls them", async () => {
  const m3u = await text("public/tv.m3u"), list = Array.from({ length: 6 }, (_, i) => ({ at: new Date(NOW - 90000 + i * 360000).toISOString(), title: i < 2 ? "the trains" : `show ${i}`, lang: "en" })), xml = guide(list, PARTS), T = times(xml);
  for (const c of ["office", "walls"]) { assert.ok(m3u.includes(`tvg-id="${c}.officenoun"`)); assert.ok(xml.includes(`<channel id="${c}.officenoun">`)); const mine = T.filter((r) => r[0] === c); assert.ok(mine.length > 3); mine.forEach((r, i) => { assert.ok(r[1] < r[2]); if (i) assert.equal(r[1], mine[i - 1][2]); }); }
  assert.equal(office(list).length, 5); // the same show twice is one long one
  const w = walls(PARTS); assert.equal(w.length, 250); assert.match(w[0], /start="20261227205400 \+0000"/); assert.match(w[8], /part 3 of 3/); assert.match(w[9], /part 1 of 4/); assert.match(w[12], /part 4 of 4/);
  assert.deepEqual(walls({ sorry: true }), []); assert.deepEqual(walls([{ at: "never" }, { at: PARTS[0].at, part: 5, of: 3 }]), []);
  assert.ok(xml.includes("Tom &amp; &lt;Jerry&gt;")); assert.doesNotMatch(xml, /<Jerry>/); assert.equal((xml.match(/<programme /g) ?? []).length, (xml.match(/<\/programme>/g) ?? []).length);
});

test("if one channel won't say what's on, the other still does", async () => {
  const was = globalThis.fetch; try {
    globalThis.fetch = async (u) => (String(u).includes("walls-tv") ? new Response(JSON.stringify({ guide: PARTS })) : new Response("no", { status: 500 })); let r = await onRequestGet(); assert.equal(r.status, 200); assert.match(r.headers.get("content-type"), /xml/); assert.ok(times(await r.text()).length > 200);
    globalThis.fetch = async () => { throw new Error("no"); }; r = await onRequestGet(); assert.equal(r.status, 503); assert.match(await r.text(), /<\/tv>/);
  } finally { globalThis.fetch = was; }
});

test("on the walls it says whose picture it is, and there's no coin in the picture's own words", async () => {
  const js = await text("public/live/live.js"); assert.match(js, /"by " \+ p\.by/); assert.match(js, /"\/piece\/" \+ p\.slug/); assert.match(js, /webkitShowPlaybackTargetPicker/);
  const page = await text("public/live/index.html"); assert.match(page, /id="ch-office" aria-pressed="true"/); assert.match(page, /id="ch-walls" aria-pressed="false"/); assert.match(page, /belong to the artists/);
});
