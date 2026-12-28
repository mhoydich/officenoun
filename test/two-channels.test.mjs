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
  const m3u = await text("public/tv.m3u"), list = Array.from({ length: 6 }, (_, i) => ({ at: new Date(NOW - 90000 + i * 360000).toISOString(), title: i < 2 ? "the trains" : `show ${i}`, lang: "en" })), xml = guide(list, PARTS, NOW), T = times(xml);
  for (const c of ["office", "walls"]) { assert.ok(m3u.includes(`tvg-id="${c}.officenoun"`)); assert.ok(xml.includes(`<channel id="${c}.officenoun">`)); const mine = T.filter((r) => r[0] === c); assert.ok(mine.length > 3); mine.forEach((r, i) => { assert.ok(r[1] < r[2]); if (i) assert.equal(r[1], mine[i - 1][2]); }); }
  assert.equal(office(list, NOW).length, 5); // the same show twice is one long one
  const w = walls(PARTS); assert.equal(w.length, 250); assert.match(w[0], /start="20261227205400 \+0000"/); assert.match(w[8], /part 3 of 3/); assert.match(w[9], /part 1 of 4/); assert.match(w[12], /part 4 of 4/);
  assert.deepEqual(walls({ sorry: true }), []); assert.deepEqual(walls([{ at: "never" }, { at: PARTS[0].at, part: 5, of: 3 }]), []);
  assert.ok(xml.includes("Tom &amp; &lt;Jerry&gt;")); assert.doesNotMatch(xml, /<Jerry>/); assert.equal((xml.match(/<programme /g) ?? []).length, (xml.match(/<\/programme>/g) ?? []).length);
});

test("the office guide covers the whole day even when the last change is hours before the horizon", () => {
  const at = Date.parse("2026-12-28T08:46:22Z");
  const night = { at: "2026-12-28T08:00:00Z", title: "the art hour" };
  const day = [
    night,
    { at: "2026-12-28T14:00:00Z", title: "a day at the office" },
    { at: "2026-12-29T04:00:00Z", title: "the art hour" },
  ];
  const rows = times(guide(day, [], at));
  assert.deepEqual(rows, [
    ["office", "20261228080000", "20261228140000"],
    ["office", "20261228140000", "20261229040000"],
    ["office", "20261229040000", "20261229084622"],
  ]);
  assert.deepEqual(times(guide([night], [], at)), [["office", "20261228080000", "20261229084622"]]);
  assert.deepEqual(times(guide([night, null, ...day, { at: "2026-12-29T08:46:22Z", title: "tomorrow" }], [], at)), rows);
  assert.deepEqual(times(guide([], [], at)), []);
});

test("the guide endpoint caches both stations together and lets a missing station recover immediately", async (t) => {
  t.mock.method(Date, "now", () => NOW);
  const list = [{ at: PARTS[0].at, title: "the art hour" }];
  const officeUrl = "https://live.officenoun.pages.dev/live/now";
  const wallsUrl = "https://walls-tv.officenoun.pages.dev/guide.json";
  const inputs = new Map([[officeUrl, list], [wallsUrl, PARTS]]);
  const get = t.mock.method(globalThis, "fetch", async (url) => {
    return inputs.has(url) ? Response.json({ guide: inputs.get(url) }) : new Response("no", { status: 503 });
  });
  const full = await onRequestGet();
  assert.equal(full.status, 200);
  assert.equal(full.headers.get("cache-control"), "public, max-age=600");
  assert.match(full.headers.get("content-type"), /xml/);
  assert.equal(await full.text(), guide(list, PARTS, NOW));
  assert.deepEqual(get.mock.calls.map(({ arguments: [url, options] }) => [url, options.redirect]), [
    [officeUrl, "manual"], [wallsUrl, "manual"],
  ]);
  for (const url of [officeUrl, wallsUrl]) {
    const saved = inputs.get(url);
    inputs.delete(url);
    const r = await onRequestGet();
    assert.equal(r.status, 200);
    assert.equal(r.headers.get("cache-control"), "no-store");
    assert.equal(await r.text(), guide(inputs.get(officeUrl), inputs.get(wallsUrl), NOW));
    inputs.set(url, saved);
  }
  for (const unavailable of [
    async () => Response.json({ guide: [null] }),
    async () => Response.redirect("https://outside.example/guide.json", 302),
    async () => { throw new Error("no"); },
  ]) {
    get.mock.mockImplementation(unavailable);
    const r = await onRequestGet();
    assert.equal(r.status, 503);
    assert.equal(r.headers.get("cache-control"), "no-store");
    assert.equal(await r.text(), guide([], [], NOW));
  }
});

test("on the walls it says whose picture it is, and there's no coin in the picture's own words", async () => {
  const js = await text("public/live/live.js"); assert.match(js, /"by " \+ p\.by/); assert.match(js, /"\/piece\/" \+ p\.slug/); assert.match(js, /webkitShowPlaybackTargetPicker/);
  const page = await text("public/live/index.html"); assert.match(page, /id="ch-office" aria-pressed="true"/); assert.match(page, /id="ch-walls" aria-pressed="false"/); assert.match(page, /belong to the artists/);
});
