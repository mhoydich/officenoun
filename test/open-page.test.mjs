import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { JOBS, FALLBACK } from "../public/open/copied/jobs.js";
import { seats } from "../public/open/copied/seats.js";
import { address, SHOW } from "../public/open/show.js";
import * as Q from "../public/open/rules.js";

const read = (f) => readFile(new URL(`../public/open/${f}`, import.meta.url), "utf8");
const [html, css, page, rules, scene, show, me] = await Promise.all(["index.html", "open.css", "page.js", "rules.js", "scene.js", "show.js", "me.js"].map(read));
const LA = "America/Los_Angeles", t = (s) => Date.parse(s);

test("open on weekdays from 9 to 11 pacific, from january 4", () => {
  const next = (s) => new Date(Q.show(t(s)).opens).toISOString();
  assert.equal(next("2026-12-27T12:00:00-08:00"), "2027-01-04T17:00:00.000Z");
  assert.equal(next("2027-01-04T08:59:59-08:00"), "2027-01-04T17:00:00.000Z");
  assert.equal(Q.show(t("2027-01-04T08:59:59-08:00")).on, false);
  assert.equal(Q.show(t("2027-01-04T09:00:00-08:00")).on, true);
  assert.equal(Q.show(t("2027-01-04T10:59:59-08:00")).on, true);
  assert.equal(Q.show(t("2027-01-04T11:00:00-08:00")).on, false);
  assert.equal(next("2027-01-04T11:00:00-08:00"), "2027-01-05T17:00:00.000Z");
  assert.equal(next("2027-01-08T11:00:00-08:00"), "2027-01-11T17:00:00.000Z");
  assert.equal(next("2027-03-12T12:00:00-08:00"), "2027-03-15T16:00:00.000Z"); /* the clocks change that weekend */
  assert.equal(next("2027-11-05T12:00:00-07:00"), "2027-11-08T17:00:00.000Z");
});

test("days off: closed all day, and the page says why", () => {
  const next = (s) => new Date(Q.show(t(s)).opens).toISOString();
  for (const day of Object.keys(Q.OFF)) {
    const week = new Date(`${day}T12:00:00Z`).getUTCDay();
    assert.ok(week > 0 && week < 6, `${day} is a weekend, so it's off already`);
    assert.ok(Date.parse(`${day}T12:00:00Z`) > Q.FIRST, day);
    assert.equal(Q.show(Date.parse(`${day}T18:00:00Z`)).on, false, day);
    assert.match(Q.OFF[day], /^[a-z][a-z' ,]+\.$/);
  }
  assert.equal(next("2027-01-15T11:00:00-08:00"), "2027-01-19T17:00:00.000Z"); /* friday, then a monday off */
  assert.equal(next("2027-11-24T11:00:00-08:00"), "2027-11-29T17:00:00.000Z"); /* wednesday, then two off and a weekend */
  assert.equal(next("2027-12-31T09:30:00-08:00"), "2028-01-03T17:00:00.000Z");
  assert.equal(Q.dayOff(t("2027-01-18T00:00:00-08:00")), "it's martin luther king day here.");
  assert.equal(Q.dayOff(t("2027-01-18T23:59:59-08:00")), "it's martin luther king day here.");
  assert.equal(Q.dayOff(t("2027-01-17T23:59:59-08:00")), ""); assert.equal(Q.dayOff(t("2027-01-19T00:00:00-08:00")), "");
});

test("when it opens is said in the visitor's own time", () => {
  const opens = t("2027-01-04T09:00:00-08:00"), now = t("2026-12-27T12:00:00-08:00");
  assert.equal(Q.whenOf(opens, now, LA), "monday, january 4 at 9:00 am");
  assert.equal(Q.whenOf(opens, now, "Europe/Paris"), "monday, january 4 at 6:00 pm");
  assert.equal(Q.whenOf(opens, now, "Asia/Tokyo"), "tuesday, january 5 at 2:00 am");
  assert.equal(Q.whenOf(opens, opens - 3600e3, LA), "today at 9:00 am");
  assert.equal(Q.whenOf(opens, opens - 20 * 3600e3, LA), "tomorrow at 9:00 am");
});

test("tomorrow follows the visitor's calendar across a short or long Sunday", () => {
  const spring = t("2027-03-13T23:30:00-08:00"), fall = t("2027-11-07T00:30:00-07:00");
  assert.equal(Q.whenOf(Q.show(spring).opens, spring, LA), "monday, march 15 at 9:00 am");
  assert.equal(Q.whenOf(Q.show(fall).opens, fall, LA), "tomorrow at 9:00 am");
  assert.equal(Q.whenOf(Q.show(spring).opens, spring, "Europe/Paris"), "tomorrow at 5:00 pm");
});

test("only the four open breaks lead to the track, and the last one ends at closing", () => {
  for (const [i, time] of ["09:25", "09:55", "10:25", "10:55"].entries()) {
    const start = t(`2027-01-04T${time}:00-08:00`), end = start + 5 * Q.MIN;
    assert.equal(Q.clock(start - 1).race, false);
    for (const tick of [start, end - 1]) {
      const c = Q.clock(tick);
      assert.equal(c.race, true);
      assert.equal(c.turns, end);
      assert.equal(c.closing, i === 3);
    }
    assert.equal(Q.clock(end).race, false);
  }
  for (const day of ["2027-01-01", "2027-01-10", "2027-01-18"]) {
    const c = Q.clock(t(day + "T09:25:00-08:00"));
    assert.equal(c.work, false);
    assert.equal(c.race, false);
  }
  assert.match(page, /href: "\/track\/"[^\n]+target: "_blank", rel: "noopener noreferrer"/);
});

test("one clock for everybody: work to :25 and :55, the race after each", () => {
  const c = (hms) => { const { work, left } = Q.clock(t(`2027-01-04T${hms}-08:00`)); return [work, Q.count(left)]; };
  assert.deepEqual(c("09:00:00"), [true, "25:00"]); assert.deepEqual(c("09:24:59"), [true, "0:01"]);
  assert.deepEqual(c("09:25:00"), [false, "5:00"]); assert.deepEqual(c("09:29:59"), [false, "0:01"]);
  assert.deepEqual(c("09:30:00"), [true, "25:00"]); assert.deepEqual(c("09:55:00"), [false, "5:00"]);
  assert.equal(Q.timeOf(Q.clock(t("2027-01-04T09:31:00-08:00")).turns, LA), "9:55 am");
});

test("names on the way in", () => {
  assert.deepEqual(Q.checkIn("ana"), { name: "ana", why: "" }); assert.deepEqual(Q.checkIn("  "), { name: "", why: "" });
  assert.deepEqual(Q.checkIn("bartholomew"), { name: "", why: "long" });
  for (const [name, why] of [["Jane Doe", "person"], ["$PEPE", "coin"], ["shit", "other"], ["a@b.com", "private"], ["officenoun", "ad"], ["kill me", "heavy"]]) { assert.equal(Q.checkIn(name).why, why, name); if (why !== "heavy") assert.ok(Q.SAY[why]); }
  assert.equal(Q.showsOnVideo("José"), true); assert.equal(Q.showsOnVideo("ゆき"), false);
});

test("no name gets an empty desk, and the note it sends lands there", () => {
  const list = [1, 2, 3, 5, 6, 7, 8].map((seat) => ({ seat })), n = Q.freeDesk(list);
  assert.equal(n, 4); assert.equal(Q.freeDesk([...list, { seat: 4 }], () => 0), 9);
  const note = { ...Q.note("in", Q.deskName(n), "inbox"), id: "m", at: "2027-01-04T17:00:00Z" };
  assert.deepEqual(note, { to: "#open-office", from: { name: "desk 4", kind: "human" }, kind: "note", body: "in inbox", id: "m", at: "2027-01-04T17:00:00Z" });
  assert.equal(seats([note], t(note.at) / 1000)[0].seat, 4);
  assert.equal(Q.note("done", "ana", "inbox").body, "done inbox"); assert.equal(Q.note("out", "ana").body, "out");
});

test("who's in can be heard as well as seen, and an ai says so", () => {
  assert.equal(Q.boardLine([]), "eight desks, and nobody's in yet.");
  assert.equal(Q.boardLine([{ name: "ana", job: "inbox", done: true }, { name: "clerk", job: "admin", staff: true }]), "2 are in. ana, inbox, finished. clerk, an ai, admin.");
  assert.match(html, /id="say"[^>]*role="status"/); assert.match(html, /role="timer" aria-live="off"/); assert.match(html, /<label for="name">/); assert.match(html, /id="told"[^>]*role="alert"/);
  for (const id of [...html.matchAll(/aria-(?:labelledby|describedby)="([^"]+)"/g)].flatMap((m) => m[1].split(" "))) assert.match(html, new RegExp(`id="${id}"`), id);
  for (const id of [...page.matchAll(/\$\("([\w-]+)"\)/g)].map((m) => m[1])) assert.match(html, new RegExp(`id="${id}"`), id);
});

test("the show's on our own channel and nowhere else, and it only plays while the office is open", () => {
  const ours = "https://live.officenoun.pages.dev/live/office.m3u8";
  assert.equal(address(SHOW), ours); assert.equal(address({}), ""); assert.match(page, /src = s\.on && t >= rest \? address\(\) : ""/);
  for (const hls of ["javascript:x", "https://evil.com/a.m3u8", "https://live.officenoun.pages.dev.evil.com/a.m3u8", "http://live.officenoun.pages.dev/live/office.m3u8", ours + "?x=1", null, undefined, 7]) assert.equal(address({ hls }), "", String(hls));
  assert.doesNotMatch(html + page + show, /youtube|iframe/i);
});

test("there's a film of what happens to a list, it waits to be asked, and it says what's in it", async () => {
  const film = /<video src="(to-do-list\.mp4)" poster="(to-do-list\.jpg)"([^>]*)>/.exec(html); assert.ok(film); assert.match(film[3], /controls/); assert.match(film[3], /preload="none"/); assert.doesNotMatch(film[3], /autoplay/);
  const { stat } = await import("node:fs/promises"), size = async (f) => (await stat(new URL("../public/open/" + f, import.meta.url))).size; assert.ok(await size(film[1]) < 5e6); assert.ok(await size(film[2]) < 2e5);
  assert.match(html, /id="film-say"[^>]*>it runs in a horse race\./);
});

test("it says the name is public, and there's no coin, no shouting and no promises", () => {
  assert.match(html, /your name and your job show up on a public video and a public board\./);
  const words = [html.replace(/<!doctype[^>]*>/i, "").replace(/<[^>]+>/g, " "), ...Object.values(Q.SAY).map((s) => typeof s === "function" ? s("ana") : s), ...[...page.matchAll(/(["`])((?:(?!\1).)*)\1/g)].map((m) => m[2]).filter((s) => / /.test(s) && !/[${}]/.test(s)), ...Object.values(Q.WHY).map((s) => typeof s === "function" ? s("ana", "mike") : s), ...JOBS.flatMap((j) => [Q.postWords({ jobs: [j] }), Q.postWords({ jobs: [j], done: true, on: true })])].join("\n");
  assert.doesNotMatch(words, /!/); assert.doesNotMatch(words, /productiv|get more done|focus better|faster/i);
  assert.doesNotMatch(html + page + show, /coin|wallet|ticker|\bmint\b|market|\$[A-Z]{3,}|[1-9A-HJ-NP-Za-km-z]{43,44}/);
  assert.doesNotMatch(html, /href="(\/|\.\.\/)"/); /* the front door has a coin on it */
});

test("what people type is only ever text, and the picture stays on the page", () => {
  assert.doesNotMatch(page + rules + scene, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|localStorage|cookie|sendBeacon/);
  /* what the phone remembers stays on the phone. other pages on the site can only read the name */
  assert.doesNotMatch(me, /innerHTML|cookie|sendBeacon|fetch\(|XMLHttp|https?:\/\/[a-z]/); assert.match(me, /localStorage\.setItem\(HINT, JSON\.stringify\(\{ name: p\.name \}\)\)/);
  assert.equal((page.match(/fetch\(/g) || []).length, 1); assert.match(page, /credentials: "omit"/);
  assert.deepEqual([...JOBS, FALLBACK].length, 25); assert.match(page, /\[\.\.\.JOBS, FALLBACK\]/);
  assert.match(css, /\[hidden\] \{ display: none !important; \}/);
});
