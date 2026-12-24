import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
const read = (p) => readFile(new URL("../public/" + p, import.meta.url), "utf8");
const la = (s) => new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", weekday: "long", hour: "numeric", minute: "2-digit" }).format(s * 1000);

test("the holiday window says what it is: recorded, by an ai, with a coin address on it", async () => {
  const html = await read("window/index.html"); assert.ok(html.includes("<code>https://live.officenoun.pages.dev/live/window.m3u8</code>"));
  for (const s of ["It's recorded, not live.", "An AI at the office draws every frame with code", "entitles you to nothing", "could lose all of what you put in", "not affiliated with Nouns DAO"]) assert.ok(html.includes(s), s);
  assert.doesNotMatch(html, /\bbuy\b|to the moon|\/desks|\/lamp|\/sky/i);
});
test("every time on the list is the time it happens, by el segundo's clock", async () => {
  const html = await read("window/index.html"), rows = [...html.matchAll(/data-at="(\d+)"><time>(.*?)<\/time><b>(.*?)<\/b>/g)], [th, fr] = html.split("<h3>Friday</h3>"); assert.equal(rows.length, 10);
  for (const [whole, at, said, what] of rows) {
    const t = la(Number(at)), clock = t.split(/,? (?=\d)/)[1].replace(/\s/g, " ").toLowerCase(); assert.equal(said === "midnight" ? "12:00 am" : said === "noon" ? "12:00 pm" : said, clock, what);
    const day = said === "midnight" ? la(Number(at) - 60) : t; assert.ok(day.startsWith(th.includes(whole) ? "Thursday" : "Friday"), what + " " + day);
  }
});
test("the page plays plain files and writes nothing as html", async () => {
  const js = await read("window/window.js"); assert.match(js, /window-times\.json/); assert.doesNotMatch(js, /innerHTML|insertAdjacentHTML|document\.write|localStorage|document\.cookie/); assert.match(await read("live/index.html"), /href="\/window\/"/);
});
