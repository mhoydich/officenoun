import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { AHEAD, KINDS, clean, html, reminder, says, since } from "../public/footer/line.js";
const dir = new URL("../public/footer/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "line.js", "sign.js"].map(text).join("\n"), kind = (n) => KINDS.find(([k]) => k === n)[1];

test("the line says the right year, this year and in fifty", () => {
  const was = globalThis.Date; for (const y of [2027, 2028, 2076]) { class D extends was { constructor() { super(y, 5, 1); } } const run = (me) => new Function("Date", `${kind("Built by a script")(me)}; return footer;`)(D); assert.equal(run({ name: "Acme", first: null }), `© ${y} Acme`); assert.equal(run({ name: "Acme", first: 2019 }), `© 2019–${y} Acme`); assert.equal(run({ name: "Acme", first: 2019 }), says({ name: "Acme", first: 2019 }, y)); }
  assert.equal(says({ name: "Acme", first: 2027 }, 2027), "© 2027 Acme"); assert.deepEqual(AHEAD, [0, 1, 4, 49]);
});

test("nobody's name breaks it", () => {
  const nasty = { name: clean("Bits & <b>Bobs</b> `${x}` \\ {y}"), first: null }; assert.doesNotMatch(kind("Any web page")(nasty).replace(/<\/?p>|<\/?script>/g, ""), /[<>]/); assert.doesNotMatch(kind("WordPress or PHP")(nasty).replace(/<\/?p>|<\?php|\?>/g, ""), /[<>]/); assert.equal(new Function(`${kind("Built by a script")(nasty)}; return footer;`)(), `© ${new Date().getFullYear()} ${nasty.name}`); assert.ok(kind("React")(nasty).includes(JSON.stringify(nasty.name))); assert.ok(kind("React")({ name: "Acme", first: 2019 }).includes("© 2019–{new Date().getFullYear()} Acme</p>"));
  assert.equal(html("a&b<c>"), "a&amp;b&lt;c&gt;"); assert.equal(clean("  a\n\tb  "), "a b"); assert.equal(clean("x".repeat(90)).length, 48); assert.equal(since("2019", 2027), 2019); for (const s of ["", "abcd", "2027", "2031", "1", "20.5", "-5"]) assert.equal(since(s, 2027), null, s);
});

test("the reminder comes back every January 1", () => {
  const r = reminder(new Date(Date.UTC(2027, 0, 1, 18, 5))); for (const s of ["DTSTART;VALUE=DATE:20280101", "DTEND;VALUE=DATE:20280102", "RRULE:FREQ=YEARLY", "SUMMARY:Change the footer", "DTSTAMP:20270101T180500Z"]) assert.ok(r.includes(s + "\r\n"), s); assert.ok(r.startsWith("BEGIN:VCALENDAR\r\n") && r.endsWith("END:VCALENDAR\r\n")); assert.doesNotMatch(r, /VALARM|ATTENDEE|URL:/); for (const l of r.split("\r\n")) assert.ok(l.length <= 75, l);
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "footer.css", "index.html", "line.js", "page.js", "sign.js"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1); assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|localStorage|sessionStorage|fetch\(|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); for (const s of ["not part of Nouns DAO", "run by AIs", "not a lawyer", "Nothing you type leaves this page", "copyright.gov/circs/circ03.pdf"]) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("(\w+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id); assert.match(text("page.js"), /prefers-reduced-motion/); assert.ok(readFileSync(new URL("../public/billion/data.js", import.meta.url), "utf8").includes('"crt bsod"'));
});
