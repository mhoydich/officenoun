import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { FALLBACK, JOBS } from "../live-lib/open/jobs.js";
import { closest, made, said, unfit } from "../live-lib/open/words.js";
import { morning } from "../scripts/open-morning.mjs";

const NONE = null, DONE = "done", OUT = "out", THING = "a thing";
/* what somebody typed, and what it should do: a job, done, out, or nothing at all */
const LINES = [
  /* the ones on the poster */
  ["!in inbox", "inbox"], ["!in the inbox", "inbox"], ["in inbox", "inbox"], ["!done", DONE], ["!out", OUT],
  /* typed the way people type */
  ["!IN INBOX", "inbox"], ["  !in   inbox  ", "inbox"], ["! in inbox", "inbox"], ["!!in inbox", "inbox"], ["!in: inbox", "inbox"],
  ["!in, inbox.", "inbox"], ["!in inbox!!!", "inbox"], ["In the Inbox", "inbox"], ["in inbox.", "inbox"], ["!in my inbox", "inbox"],
  ["！in inbox", "inbox"], ["!ｉｎ ｉｎｂｏｘ", "inbox"], ["!in\u200b in\u200bbox", "inbox"], ["\"!in inbox\"", "inbox"], ["“!in inbox”", "inbox"],
  ["@officenoun !in inbox", "inbox"], ["!in inbox 📥", "inbox"], ["!in 📥 inbox :smile:", "inbox"], ["!in inbox please", "inbox"], ["!in_inbox", "inbox"],
  ["!Done", DONE], ["!done!", DONE], ["!done with taxes", DONE], ["!done 🎉", DONE], ["! done", DONE], ["!OUT", OUT], ["!out bye everybody", OUT],
  /* the rest of the list */
  ["!in taxes", "taxes"], ["!in laundry", "laundry"], ["!in dishes", "dishes"], ["!in homework", "homework"], ["!in invoices", "invoices"],
  ["!in one email", "one email"], ["!in a chapter", "a chapter"], ["!in the report", "the report"], ["!in the budget", "the budget"],
  ["!in the slides", "the slides"], ["!in the quote", "the quote"], ["!in a drawing", "a drawing"], ["!in a song", "a song"], ["!in a plan", "a plan"],
  ["!in code", "code"], ["!in writing", "writing"], ["!in reading", "reading"], ["!in studying", "studying"], ["!in cleaning", "cleaning"],
  ["!in packing", "packing"], ["!in thank yous", "thank yous"], ["!in phone call", "phone call"], ["!in admin", "admin"], ["!in a thing", THING],
  ["in report", "the report"], ["in a song", "a song"], ["in the phone call", "phone call"],
  /* without the mark, the way the page writes them */
  ["done", DONE], ["out", OUT], ["done inbox", DONE], ["done the report", DONE], ["done a thing", DONE],
  /* close, but not on the list */
  ["!in email", "one email"], ["!in emails", "inbox"], ["!in imbox", "inbox"], ["!in laundery", "laundry"], ["!in invocies", "invoices"],
  ["!in homwork", "homework"], ["!in tax", "taxes"], ["!in taxs", "taxes"], ["!in my tax return", "taxes"], ["!in coding", "code"], ["!in fixing a bug", "code"],
  ["!in slide deck", "the slides"], ["!in math", "homework"], ["!in studyng", "studying"], ["!in exam revision", "studying"], ["!in essay", "writing"],
  ["!in thank-yous", "thank yous"], ["!in thank you's", "thank yous"], ["!in phonecall", "phone call"], ["!in calling mom", "phone call"], ["!in quarterly report draft", "the report"],
  ["!in paperwork", "admin"], ["!in the suitcase", "packing"], ["!in my résumé", THING], ["!in dish", "dishes"], ["!in a book", "reading"],
  /* nothing like it, and nothing at all */
  ["!in", THING], ["!in!", THING], ["!in 🐸🐸🐸", THING], ["!in 12345", THING], ["!in underwater basket weaving", THING], ["!in 税金", THING],
  ["!in constructor", THING], ["!in __proto__", THING], ["!in toString", THING], ["!in inbox'); drop table desks", "inbox"],
  ["!in <script>alert(1)</script>", "writing"], ["!in https://example.com/buy", THING],
  /* rude, cruel, selling something. they get a desk like anybody and none of the words */
  ["!in your mom", THING], ["!in fuck you", THING], ["!in sh1t", THING], ["!in deez nuts", THING], ["!in f u c k", THING], ["!in ur a loser", THING],
  ["!in porn", THING], ["!in $DOGE to the moon", THING], ["!in memecoin pump", THING], ["!in the fucking dishes", "dishes"], ["!in 555-123-4567", THING],
  ["fuck this stream", NONE], ["you're all losers", NONE], ["buy my coin", NONE], ["kys", NONE], ["!fuck", NONE], ["f!in inbox", NONE],
  /* only talking */
  ["hello", NONE], ["", NONE], ["   ", NONE], ["!", NONE], ["in", NONE], ["i'm done", NONE], ["done?", NONE], ["out of milk", NONE], ["in, i think", NONE], ["in my opinion the horse was robbed", NONE],
  ["in the report it says friday", NONE], ["in bed", NONE], ["in 5 minutes", NONE], ["in inbox hell again", NONE], ["in reading?", NONE], ["inbox", NONE],
  ["type !in inbox to sit down", NONE], ["how do i get in", NONE], ["!inside", NONE], ["!inbox", NONE], ["!outside", NONE], ["!donezo", NONE], ["!in's", NONE], ["!help", NONE], ["😀", NONE], ["1in inbox", NONE],
];

test("a hundred and more made-up lines in the room, rude ones included", () => {
  assert.ok(LINES.length >= 100, `only ${LINES.length}`);
  const does = (line) => { const m = said(line); return m && (m.move === "in" ? m.job : m.move); };
  assert.deepEqual(LINES.map(([line]) => [line, does(line)]), LINES);
});

test("a job only ever comes off the list, whatever's typed", () => {
  for (const x of [null, undefined, 7, {}, [], "x".repeat(1e5), "a ".repeat(1e5), "\u0000", "\ud800", "hasOwnProperty"]) assert.ok([...JOBS, FALLBACK].includes(closest(x)));
  for (const x of [null, undefined, 7, {}, "!".repeat(1e5), "@a ".repeat(1e5)]) assert.equal(said(x), null);
  for (const j of JOBS) { assert.deepEqual(said(`in ${j}`), { move: "in", job: j }); assert.deepEqual(said(`done ${j}`), { move: "done", job: j }); }
  assert.deepEqual(said("!done"), { move: "done", job: "" });
});

test("some names can't go on a video, however they're spelled", () => {
  for (const raw of ["fuck", "FuckFace", "xXfuckXx", "f_u_c_k", "f.u.c.k", "f😀uck", "fück", "ｆｕｃｋ", "fu\u200bck", "sh1thead", "bigdick69", "Hitler88", "P3nis", "kys", "Kill Bill", "@porn_star", "nice whore", "$hit"]) assert.equal(unfit(raw), true, raw);
  for (const raw of ["ana", "Sam", "mo", "ゆき", "José", "o'brien", "desk 4", "r2", "Hassan", "Cassandra", "Dickens", "Nazia", "McKenna", "clerk", "night owl", "", null, undefined, 9]) assert.equal(unfit(raw), false, String(raw));
});

test("an ai's link is one page of ours, with nothing hung on the end", () => {
  const same = {
    "!done https://officenoun.xyz/clock-in/": "https://officenoun.xyz/clock-in/", "!done the report https://pointcast.xyz/loom.": "https://pointcast.xyz/loom",
    "!done\n\nhere it is: https://officenoun.xyz/by/lucas/": "https://officenoun.xyz/by/lucas/", "!done (https://officenoun.xyz/piece/default-cat)": "https://officenoun.xyz/piece/default-cat",
    "!done": "", "!done https://officenoun.xyz/": "", "!done http://officenoun.xyz/clock-in": "", "!done https://officenoun.xyz.evil.com/a": "", "!done https://evil.com/officenoun.xyz/a": "",
    "!done https://officenoun.xyz/a?next=https://evil.com": "", "!done https://officenoun.xyz/a#b": "", "!done https://officenoun.xyz/../a": "", "!done https://officenoun.xyz@evil.com/a": "",
    "!done https://officenoun.xyz/coin/": "", "!done https://pointcast.xyz/market": "", "!done javascript:alert(1)": "",
  };
  for (const [line, want] of Object.entries(same)) assert.equal(made(line), want, line);
  for (const x of [null, undefined, 7, {}, "https://officenoun.xyz/" + "a".repeat(1e5)]) assert.equal(made(x), "");
});

test("the page for ais is short, plain and true", async () => {
  const text = await readFile(new URL("../public/open/agents.txt", import.meta.url), "utf8"), lines = text.trimEnd().split("\n");
  assert.ok(lines.length < 40, `${lines.length} lines`); assert.match(text, /^[\x20-\x7e\n]+$/); assert.ok(!text.includes("!!"));
  const post = JSON.parse(/^ *(\{"to".*\})/m.exec(text)[1]); assert.equal(post.to, "#open-office"); assert.equal(post.from.kind, "agent"); assert.deepEqual(said(post.body), { move: "in", job: "the report" });
  assert.doesNotMatch(text, /coin|token|mint|market|wallet|price/i); for (const j of [...JOBS, FALLBACK]) assert.ok(text.replace(/\s+/g, " ").includes(j), j);
});

test("the made-up morning in the brief is what the code really does", async () => {
  assert.equal(await readFile(new URL("../briefs/open-office/loom/morning.txt", import.meta.url), "utf8"), morning(), "run node scripts/open-morning.mjs");
});
