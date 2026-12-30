import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import * as hours from "../public/open/hours.js";
import { visit } from "../scripts/weekly-visit.mjs";
import { esc, whose } from "../scripts/pieces.mjs";

const read = (path) => readFile(new URL("../" + path, import.meta.url), "utf8");
const box = vm.createContext({ window: {}, Intl, TextEncoder });
for (const name of ["horses", "guests", "race", "tickets"]) {
  vm.runInContext(await read("public/track/" + name + ".js"), box);
}
const { TICKETS: cards, RACE, HORSES } = box.window;
const before = Date.parse("2026-12-28T06:00Z"), sunday = cards.current(before);

test("each published guest has a stable link to its race, horse and record", () => {
  assert.equal(sunday.n, 2893);
  assert.equal(sunday.start, Date.parse("2027-01-03T23:00Z"));
  assert.equal(sunday.cutoff, Date.parse("2027-01-03T20:00Z"));
  assert.equal(sunday.off - sunday.start, RACE.AT.off * 1000);
  assert.match(cards.parade(sunday), /just before 3:02 pm/);
  assert.equal(cards.current(before, 0), undefined);
  for (const race of cards.races) {
    const { runs } = RACE.field(race.n);
    assert.equal(race.free, runs.filter((id) => !HORSES[id].guest || HORSES[id].yields).length);
    for (const guest of race.guests) {
      assert.equal(runs[guest.stall - 1], guest.id);
      assert.ok(guest.horse.guest);
      const link = new URL(cards.path(race, guest), "https://officenoun.xyz");
      const old = cards.read(link.hash, race.end + 86400000);
      assert.equal(old.race, race);
      assert.equal(old.guest, guest);
      assert.equal(cards.record(guest), "/track/book/guests/#horse-" + guest.id);
      const words = cards.invite(race, guest);
      assert.ok(words.includes(guest.horse.name) && words.includes(guest.horse.line));
      assert.ok(words.endsWith(link.href));
    }
  }
  for (const hash of ["#877-15", "#2893-0", "#2893-2", "#2893-13x", "#13000-no", "#unknown"]) {
    assert.equal(cards.read(hash, before).guest, undefined, hash);
  }
});

test("the calendar is five minutes in UTC, with no alarm, invitee or submission details", () => {
  const generic = cards.calendar(sunday, null, before);
  assert.match(generic, /\r\nDTSTART:20270103T230000Z\r\nDTEND:20270103T230500Z\r\n/);
  assert.match(generic, /\r\nSUMMARY:Office Noun guest race\r\n/);
  assert.doesNotMatch(generic, /ATTENDEE|VALARM|ORGANIZER|Stall|#horse-|\/ticket\//);
  const guest = cards.read("#2893-13", before).guest;
  const file = cards.calendar(sunday, guest, before);
  assert.match(file, /SUMMARY:東京ゴジラ · Office Noun guest race/);
  assert.match(file, /\r\nURL:https:\/\/officenoun\.xyz\/track\/\r\n/);
  assert.ok(file.replace(/\r\n /g, "").includes("https://officenoun.xyz/track/ticket/#2893-13"));
  assert.match(file.replace(/\r\n /g, ""), /\/track\/book\/guests\/#horse-13/);
  assert.equal(file.match(/UID:.+/)[0], generic.match(/UID:.+/)[0]);
  const name = "馬".repeat(22) + ",a;b\\c\r\nATTENDEE:me";
  const odd = cards.calendar(sunday, { ...guest, horse: { ...guest.horse, name } }, before);
  assert.ok(odd.endsWith("END:VCALENDAR\r\n"));
  assert.doesNotMatch(odd, /(?<!\r)\n|\r(?!\n)|\r\nATTENDEE:/);
  for (const line of odd.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
  assert.ok(odd.replace(/\r\n /g, "").includes("馬".repeat(22) + "\\,a\\;b\\\\c\\nATTENDEE:me"));
});

test("only the next working morning gets an invitation, which expires at eleven Pacific", () => {
  const hint = (race, now) => cards.morning(race, now, hours);
  assert.equal(hint(sunday, sunday.start), "");
  const first = cards.read("#877-13", before).race;
  assert.equal(hint(first, first.end), "");
  assert.match(hint(sunday, sunday.end), /Monday, January 4 at 9:00 am Pacific/);
  assert.match(hint(sunday, hours.FIRST), /before 11:00 am Pacific/);
  assert.equal(hint(sunday, Date.parse("2027-01-04T19:00Z")), "");
  const later = (date) => {
    const end = Date.parse(date);
    return hint({ end, off: end - 185000 }, end);
  };
  assert.equal(later("2027-01-17T23:05Z"), "");
  assert.match(later("2027-03-14T22:05Z"), /Monday, March 15 at 9:00 am Pacific/);
});

test("eleven small connections end at existing art, including the four playable pieces", async () => {
  const stops = {
    "play/lift/app.js": "im-going-upstairs", "play/last-out/app.js": "the-midnight-watcher",
    "track/book/guests": "race-horse/#play", meeting: "endless-meetings", printer: "dot-matrix-dogs",
    "punch-clock": "horatio/#play", ducks: "angeiduck-cola-dance", "floor-three": "cutie-frog-1",
    greenhouse: "banyan-grille-wrought/#play", stitch: "purrency", "straight-line": "yellowtail/#play"
  };
  assert.match(await read("public/piece/piece.js"), /location\.hash === "#play"/);
  for (const [from, to] of Object.entries(stops)) {
    const [slug, anchor] = to.split("/#");
    const source = await read("public/" + from + (from.endsWith(".js") ? "" : "/index.html"));
    assert.ok(source.includes("/piece/" + slug + "/" + (anchor ? "#" + anchor : "")), from);
    const page = await read("public/piece/" + slug + "/index.html");
    if (anchor) assert.match(page, /<a [^>]*id="toy"[^>]*href=/, slug);
  }
});

test("every personal note stays with the right work and, where credited, its artist's photo", async () => {
  const { pieces } = JSON.parse(await read("data/pieces.json"));
  const letters = pieces.filter((p) => p.thanks);
  assert.ok(letters.length >= 16);
  assert.equal(new Set(letters.map((p) => p.thanks)).size, letters.length);
  const photos = new Map();
  for (const piece of letters) {
    const page = await read("public/piece/" + piece.slug + "/index.html");
    assert.ok(page.includes('<span id="thanks">' + esc(piece.thanks) + "</span>"), piece.slug);
    assert.match(page, /id="copy-note" hidden/);
    const [artist] = whose(piece);
    if (!artist) { assert.doesNotMatch(page, /\/#turn"/); continue; }
    assert.ok(page.includes('href="/by/' + artist.slug + '/#turn"'), piece.slug);
    assert.ok(artist.ps, artist.slug);
    const photo = await read("public/by/" + artist.slug + "/index.html");
    assert.match(photo, /id="turn"/);
    assert.ok(photo.includes("<span>" + esc(artist.ps) + "</span>"), artist.slug);
    photos.set(artist.slug, artist.ps);
  }
  assert.ok(photos.size >= 11);
  assert.equal(new Set(photos.values()).size, photos.size);
});

test("one invitation on Today, stable through Sunday and changing on Pacific Mondays", async () => {
  const html = await read("src/today.template.html");
  assert.equal(html.split("{{VISIT_URL}}").length, 2);
  assert.equal(html.split("{{VISIT}}").length, 2);
  assert.equal(visit("2026-12-28").url, "https://pointcast.xyz/micro-club/");
  assert.deepEqual(visit("2026-12-28"), visit("2027-01-03"));
  assert.equal(visit("2027-01-04").url, "https://pointcast.xyz/loom/cloth/");
  assert.equal(visit("2027-01-11").url, "https://tonebloom.xyz/bloom/warp-and-weft");
  assert.deepEqual(visit("2026-12-27"), visit("2027-01-11"));
  assert.deepEqual(visit("2027-03-08"), visit("2027-03-14"));
  assert.notEqual(visit("2027-03-14").url, visit("2027-03-15").url);
});
