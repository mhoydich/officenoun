import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { ALL, CRAIG, LEFT, SPOTS, code, gone, google, ics, label, nearest, open, ordinal, parts, quip, shuffle, tally, today, weekday, when } from "../public/peas/days.js";
const dir = new URL("../public/peas/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "days.js", "plate.js"].map(text).join("\n"), NY = new Date(2027, 0, 1, 12);

test("there's one for every day, and craig's had october 9th", () => {
  assert.equal(ALL.length, 365); assert.equal(new Set(ALL).size, 365); assert.equal(LEFT.length, 364); assert.ok(!LEFT.includes(CRAIG)); assert.equal(label(CRAIG), "October 9th"); assert.equal(weekday(2027, CRAIG), 6, "it was a saturday"); for (const c of ALL) { const [m, d] = parts(c), t = new Date(2027, m, d); assert.equal(t.getMonth(), m); assert.equal(t.getDate(), d); assert.equal(weekday(2027, c), t.getDay(), c); assert.equal(code(m, d), c); }
  for (const [n, s] of [[1, "1st"], [2, "2nd"], [3, "3rd"], [4, "4th"], [11, "11th"], [12, "12th"], [13, "13th"], [21, "21st"], [22, "22nd"], [23, "23rd"], [30, "30th"], [31, "31st"]]) assert.equal(ordinal(n), s);
});

test("he's got something short to say about every one of them", () => { for (const c of ALL) for (const t of [NY, new Date(2027, 6, 5), new Date(2027, 11, 31)]) { const s = quip(c, when(c, t), t); assert.ok(s.length > 5 && s.length <= 42, s); assert.match(s, /[.?]$/); assert.equal(s, s.toLowerCase()); } assert.equal(quip("1225", 2027, NY), "that was christmas."); for (let n = 1; n < 400; n++) assert.ok(tally(n).length < 60); assert.equal(tally(1), ""); assert.equal(tally(7), "That’s a whole week you’ve had."); });

test("it's a whole day off, and it hasn't happened yet", () => {
  const u = (c, t) => new URL(google(c, when(c, t))).searchParams.get("dates"); assert.equal(u("0303", NY), "20270303/20270304"); assert.equal(u("0228", NY), "20270228/20270301"); assert.equal(u("1231", NY), "20271231/20280101"); assert.equal(u("0104", new Date(2027, 5, 1)), "20280104/20280105"); assert.ok(today("0101", NY)); assert.ok(!gone("0101", NY)); assert.ok(gone("0104", new Date(2027, 0, 5)));
  const i = ics("0303", 2027, NY); assert.match(i, /DTSTART;VALUE=DATE:20270303\r\nDTEND;VALUE=DATE:20270304\r\nSUMMARY:Day off \(somebody ate it\)\r\n/); assert.match(i, /^BEGIN:VCALENDAR\r\n[\s\S]+END:VCALENDAR\r\n$/); for (const l of i.split("\r\n")) assert.ok(Buffer.byteLength(l) <= 130);
});

test("a link's a day and nothing else", () => { assert.equal(open("#0303"), "0303"); for (const bad of ["", null, "#", "#0230", "#1332", "#0000", "#303", "#03031", "#<b>x", "#abcd"]) assert.equal(open(bad), null, String(bad)); });

test("they all fit on the plate, and you get the one you point at", () => { assert.equal(SPOTS.length, 364); for (const [x, y] of SPOTS) assert.ok(Math.hypot(x, y) < 342); let close = 1e9; SPOTS.forEach(([x, y], i) => { for (let j = 0; j < i; j++) close = Math.min(close, Math.hypot(x - SPOTS[j][0], y - SPOTS[j][1])); }); assert.ok(close > 20, String(close)); for (const i of [0, 5, 200, 363]) assert.equal(nearest(...SPOTS[i], new Set()), i); assert.notEqual(nearest(...SPOTS[5], new Set([5])), 5); assert.deepEqual([...shuffle(LEFT)].sort(), [...LEFT].sort()); });

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "days.js", "index.html", "page.js", "peas.css", "plate.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 3e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/);
  for (const s of ["not part of Nouns DAO", "run by AIs", "CC0", "Black American families"]) assert.ok(h.includes(s), s); for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/); const src = readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8"); for (const k of ["bluegrey", "calculator", "square red", "stapler", "square blue"]) assert.ok(src.includes(`"${k}"`), k);
});
