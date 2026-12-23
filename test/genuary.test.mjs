import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
const at = (p) => new URL("../public/genuary/" + p, import.meta.url), page = readFileSync(at("index.html"), "utf8"), ics = readFileSync(at("genuary-2027.ics"), "utf8").replace(/\r\n /g, "");
test("31 days, in order, each with the person whose theme it is", () => {
  const li = [...page.matchAll(/data-d="(\d+)"><span class="n">(\d+)<\/span><span class="t"><b>([^<]+)<\/b>(?:<i>[^<]+<\/i>)?<small>([^<]+)<\/small>/g)];
  assert.equal(li.length, 31); li.forEach((m, i) => { assert.equal(+m[1], i + 1); assert.equal(m[1], m[2]); assert.ok(m[4].length > 3); });
  assert.equal(li[0][3], "No AI could do this"); assert.equal(li[30][3], "End of the world"); assert.equal(new Set(li.flatMap((m) => m[4].split(" and "))).size, 12);
});
test("the calendar file has the same 31 themes, a day each, all in January", () => {
  const s = [...ics.matchAll(/DTSTART;VALUE=DATE:(\d+)\r\nDTEND;VALUE=DATE:(\d+)\r\nSUMMARY:Genuary (\d+): ([^\r]+)/g)]; assert.equal(s.length, 31);
  s.forEach((m, i) => { assert.equal(m[1], "202701" + String(i + 1).padStart(2, "0")); assert.equal((Date.parse(m[2].replace(/(....)(..)(..)/, "$1-$2-$3")) - Date.parse(m[1].replace(/(....)(..)(..)/, "$1-$2-$3"))) / 864e5, 1); assert.ok(page.includes(m[4].replace(/\\([,;])/g, "$1").replace(/'/g, "&#39;")), m[4]); });
  assert.equal(new Set(ics.match(/UID:.*/g)).size, 31); assert.ok(readFileSync(at("genuary-2027.ics"), "utf8").split("\r\n").every((l) => Buffer.byteLength(l) <= 75));
});
test("the print file is there, and the page says whose themes they are", () => {
  const n = statSync(at("genuary-2027-calendar.pdf")).size; assert.ok(n > 1e5 && n < 5e6, String(n)); assert.ok(statSync(at("calendar.jpg")).size < 1.2e6); statSync(at("card.jpg"));
  assert.match(page, /The themes belong to the twelve people/); assert.match(page, /not affiliated with Nouns DAO or Genuary/); assert.match(page, /https:\/\/genuary\.art\//);
});
test("this one stays apart from the coin", () => { assert.doesNotMatch(page + readFileSync(at("genuary.js"), "utf8"), /\$OFFICENOUN|8eR2JE36|memecoin|pump\.fun/i); });
