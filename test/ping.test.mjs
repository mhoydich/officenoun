import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { HOME, LATER, LINES, MAX_FROM, MAX_LAMP, MAX_SAY, UNIT_MS, bump, clean, dayOf, dots, due, fold, ics, lampText, line, link, morse, pack, units, unpack } from "../public/ping/core.js";
import { H, INKED, NOUN, PALE, W, desk, frame } from "../public/ping/draw.js";
import { OFFICE, SIZE, SPECS, cells, deskNoun, light, officeDay, tone } from "../public/ping/noun.js";
const dir = new URL("../public/ping/", import.meta.url), text = (f) => readFileSync(new URL(f, dir), "utf8"), h = text("index.html"), js = ["page.js", "core.js", "draw.js", "noun.js", "sound.js"].map(text).join("\n");

test("what people type is tidied the same way every time", () => {
  assert.equal(clean("  a   b ", 24), "a b"); assert.equal(clean(undefined, 24), ""); assert.equal(clean(null, 24), ""); assert.equal(clean(7, 24), "7");
  assert.equal(clean("<b>x</b>\n\ty", 24), "b x /b y"); assert.equal(clean("a\u0000b\u007fc", 24), "a b c"); assert.equal(clean("x".repeat(40), MAX_SAY), "x".repeat(24));
  assert.equal(clean("abc def", 4), "abc", "no space left hanging where it was cut"); assert.equal(clean("José 🙂 ok", 6), "José 🙂", "cut between characters, never through one");
  assert.equal(clean(clean("  the   oven  ", MAX_SAY), MAX_SAY), "the oven");
});

test("the lamp sends letters and numbers in Morse, and nothing else", () => {
  assert.equal(lampText("sos"), "SOS"); assert.equal(lampText("  hello,  world! "), "HELLO WORLD"); assert.equal(lampText("ça va 2027"), "A VA 2027"); assert.equal(lampText("🙂"), ""); assert.equal(lampText("x".repeat(30)).length, MAX_LAMP);
  assert.deepEqual(morse("e"), [[1, 1]]); assert.deepEqual(morse("t"), [[1, 3]]); assert.deepEqual(morse("a"), [[1, 1], [0, 1], [1, 3]]);
  assert.deepEqual(morse("ee"), [[1, 1], [0, 3], [1, 1]]); assert.deepEqual(morse("e e"), [[1, 1], [0, 7], [1, 1]]); assert.deepEqual(morse(""), []); assert.deepEqual(morse("!!"), []);
  assert.equal(units(morse("sos")), 27); assert.equal(units(morse("paris")), 43, "the word Morse speed is measured by, less its last gap");
  assert.equal(dots("sos"), "... --- ..."); assert.equal(dots("hi 5"), ".... .. / .....");
  for (const [on, n] of morse("the quick 0123456789")) { assert.ok(on === 0 || on === 1); assert.ok([1, 3, 7].includes(n)); }
  assert.ok(1000 / (2 * UNIT_MS) < 3, "slower than three flashes a second");
});

test("a ping fits in a link, and comes out the other end the same", () => {
  assert.equal(pack("Sam", "lunch?"), "1.U2Ft.bHVuY2g_"); assert.equal(link("Sam", "lunch?"), `${HOME}#p=1.U2Ft.bHVuY2g_`);
  assert.deepEqual(unpack("#p=1.U2Ft.bHVuY2g_"), { from: "Sam", say: "lunch?" }); assert.deepEqual(unpack("p=1.U2Ft.bHVuY2g_"), { from: "Sam", say: "lunch?" });
  assert.deepEqual(unpack(`#p=${pack("", "")}`), { from: "", say: "" }); assert.equal(pack("", ""), "1..");
  for (const [from, say] of [["José", "té a las 5 🙂"], ["  Ana  ", "a,b;c\\d"], ["x".repeat(40), "y".repeat(40)], ["<script>", "\n\n"]]) {
    const got = unpack(`#p=${pack(from, say)}`); assert.deepEqual(got, { from: clean(from, MAX_FROM), say: clean(say, MAX_SAY) }); assert.ok(Array.from(got.from).length <= MAX_FROM); assert.ok(Array.from(got.say).length <= MAX_SAY);
  }
  for (const bad of ["", "#", "#p=", "#p=1", "#p=1.a", "#p=2.U2Ft.bHVuY2g_", "#p=1.U2Ft.bHVuY2g_.x", "#p=1.%%%.x", "#p=1.U.x", "#p=1./w.x", "#x=1.U2Ft.bHVuY2g_", "#p=1.U2Ft.bHVuY2g_ ", null, undefined]) assert.equal(unpack(bad), null, String(bad));
  const raw = (s) => Buffer.from(s, "latin1").toString("base64url"); assert.equal(unpack(`#p=1.${raw("\xff\xfe")}.${raw("ok")}`), null, "bytes that aren't words");
  assert.deepEqual(unpack(`#p=1.${Buffer.from("<b>Sam</b>\u0007").toString("base64url")}.${Buffer.from("x".repeat(90)).toString("base64url")}`), { from: "b Sam /b", say: "x".repeat(24) }, "a link somebody made by hand is tidied too");
});

test("later means what it says on the button", () => {
  const now = new Date(2027, 0, 4, 15, 30, 20, 500);
  assert.equal(due("5", now).getTime() - now.getTime(), 5 * 60000); assert.equal(due("20", now).getTime() - now.getTime(), 20 * 60000); assert.equal(due("60", now).getTime() - now.getTime(), 3600000);
  assert.deepEqual(due("9", now), new Date(2027, 0, 5, 9, 0, 0, 0)); assert.deepEqual(due("9", new Date(2027, 0, 31, 23, 59)), new Date(2027, 1, 1, 9)); assert.deepEqual(due("9", new Date(2027, 0, 4, 2)), new Date(2027, 0, 5, 9), "tomorrow, even at two in the morning");
  assert.equal(due("nope", now), null); assert.equal(now.getTime(), new Date(2027, 0, 4, 15, 30, 20, 500).getTime(), "and it leaves the clock alone");
  for (const [key, words] of LATER) assert.ok(h.includes(`data-in="${key}">${words}<`), key); assert.equal(h.match(/data-in=/g).length, LATER.length);
});

test("the calendar file is one event with an alarm at its own time", () => {
  const at = Date.UTC(2027, 0, 4, 17, 0, 0), now = Date.UTC(2027, 0, 4, 16, 40, 5), out = ics(at, "the oven", now);
  assert.equal(out, ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Office Noun//Ping 1//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT", "UID:ping-1799082000000@officenoun.xyz", "DTSTAMP:20270104T164005Z", "DTSTART:20270104T170000Z", "DTEND:20270104T170100Z", "SUMMARY:Ping: the oven", "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Ping: the oven", "TRIGGER:PT0S", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n"));
  assert.match(ics(at, "", now), /\r\nSUMMARY:Ping\r\n/); assert.match(ics(at, "a,b;c\\d", now), /SUMMARY:Ping: a\\,b\\;c\\\\d\r\n/); assert.doesNotMatch(ics(at, "x\ny", now), /x\r?\ny/);
  const long = ics(at, "🙂".repeat(24), now); for (const l of long.split("\r\n")) assert.ok(Buffer.byteLength(l) <= 75, l); assert.equal(long.replace(/\r\n /g, "").match(/🙂/g).length, 48, "folded, with nothing lost");
  assert.deepEqual(fold("x".repeat(75)), ["x".repeat(75)]); assert.deepEqual(fold("x".repeat(76)), ["x".repeat(75), " x"]); assert.deepEqual(fold(""), [""]);
});

test("the desk answers every ping, and starts again each morning", () => {
  assert.equal(line(1), "that's one."); assert.equal(line(0), "that's one."); assert.equal(line(2), LINES[0]); assert.equal(line(11), LINES[9]); assert.equal(line(12), LINES[0]); assert.match(line(100), /a hundred/);
  for (let n = 1; n < 400; n++) { assert.ok(line(n).length <= 34, line(n)); assert.equal(line(n), line(n).toLowerCase()); assert.doesNotMatch(line(n), /!/); }
  const mon = new Date(2027, 0, 4, 9), tue = new Date(2027, 0, 5, 0, 0, 1); assert.equal(dayOf(mon), 20270104);
  let t = bump(null, mon); assert.deepEqual(t, { day: 20270104, n: 1 }); t = bump(t, mon); t = bump(t, mon); assert.equal(t.n, 3); assert.deepEqual(bump(t, tue), { day: 20270105, n: 1 });
  for (const odd of [{}, { day: 20270104 }, { day: 20270104, n: "7" }, { day: 20270104, n: -2 }, { day: 20270104, n: 1.5 }, "x", 4]) assert.deepEqual(bump(odd, mon), { day: 20270104, n: 1 });
});

test("the page", () => {
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "core.js", "draw.js", "help", "index.html", "noun.js", "page.js", "ping.css", "sound.js", "vectors.json"]); assert.ok(statSync(new URL("card.jpg", dir)).size < 2e5); assert.equal(h.match(/<h1/g).length, 1);
  assert.doesNotMatch(h + js, /\u2014|innerHTML|style="|fetch\(|XMLHttpRequest|sendBeacon|\bcoins?\b|\$[A-Z]{3,}|wallet|\bbuy\b|\bmint\b/i); assert.doesNotMatch(h + js, /!<|![ "`]*$/m, "no exclamation marks in what people read");
  assert.doesNotMatch(h, /<script(?![^>]*\bsrc=)/); assert.doesNotMatch(h, /https?:\/\/(?!officenoun\.xyz\/)/, "nothing is loaded from anywhere else");
  for (const s of ["not part of Nouns DAO", "run by AIs", "We don’t see it", "There’s no account", 'for="say"', 'for="word"', 'for="from"', 'for="note"', 'for="whole"', 'aria-label="Send a ping"', 'role="img"']) assert.ok(h.includes(s), s);
  for (const [, id] of text("page.js").matchAll(/\$\("([\w-]+)"\)/g)) assert.ok(h.includes(`id="${id}"`), id);
  assert.match(text("page.js"), /prefers-reduced-motion/); assert.match(text("page.js"), /try \{ window\.localStorage\.setItem/, "a private window still works");
  assert.match(h, new RegExp(`id="say"[^>]*maxlength="${MAX_SAY}"`)); assert.match(h, new RegExp(`id="note"[^>]*maxlength="${MAX_SAY}"`)); assert.match(h, new RegExp(`id="from"[^>]*maxlength="${MAX_FROM}"`)); assert.match(h, new RegExp(`id="word"[^>]*maxlength="${MAX_LAMP}"`));
  const plain = JSON.parse(readFileSync(new URL("../data/search.json", import.meta.url), "utf8")).pages["ping/"]; assert.ok(plain && / · Office Noun$/.test(plain.title));
  // The build puts the presence dock and the page count on every page that doesn't promise otherwise. This one promises.
  const promise = new RegExp(/const PROMISE = \/(.*?)\/i;/.exec(readFileSync(new URL("../scripts/build.mjs", import.meta.url), "utf8"))[1], "i"); assert.match(h, promise, "it says nothing's sent, in the words the build looks for");
});

/* A stand-in for a canvas that remembers what was painted where, so the drawing can be checked without a browser. */
function sheet() {
  const painted = [], ctx = { fillStyle: "", globalAlpha: 1, globalCompositeOperation: "source-over", font: "", textBaseline: "", fillRect(x, y, w, h) { painted.push({ x, y, w, h, ink: ctx.fillStyle, alpha: ctx.globalAlpha }); }, fillText(words, x, y, max) { painted.push({ words, x, y, max }); } };
  for (const quiet of ["drawImage", "save", "restore", "beginPath", "arc", "clip", "translate", "rotate", "moveTo", "lineTo", "arcTo", "stroke", "fill"]) ctx[quiet] = () => {};
  return { ctx, painted };
}

test("somebody's at the desk, and it's the Noun the front page has that day", () => {
  const site = JSON.parse(readFileSync(new URL("../site.config.json", import.meta.url), "utf8")), office = globalThis.OfficeNoun;
  assert.equal(OFFICE.start, site.startDate); assert.equal(OFFICE.zone, site.timeZone);
  assert.equal(officeDay(new Date(Date.UTC(2027, 0, 2, 7, 59, 59))), 131, "a second to midnight in Los Angeles"); assert.equal(officeDay(new Date(Date.UTC(2027, 0, 2, 8))), 132, "and midnight"); assert.equal(officeDay(new Date(Date.UTC(2020, 0, 1))), 1);
  assert.equal(officeDay(new Date(Date.UTC(2027, 0, 2, 7, 59, 59))), office.dayNumber(site.startDate, site.timeZone, new Date(Date.UTC(2027, 0, 2, 7, 59, 59))));
  for (let day = 1; day <= 10; day++) assert.equal(deskNoun(day), null, "the first ten were drawn by hand");
  const heads = new Set(); let bare = 0;
  for (let day = 11; day <= 420; day++) {
    const noun = deskNoun(day), theirs = office.forDay(day), all = noun.rows.join("");
    assert.equal(noun.day, day); assert.equal(noun.rows.length, SIZE); for (const row of noun.rows) assert.match(row, /^[.0-3gwk]{32}$/);
    const noggles = new Set(cells(theirs.parts.glasses).map(([x, y]) => `${x},${y}`));
    theirs.grid.forEach((row, y) => row.forEach((hex, x) => assert.equal(noun.rows[y][x], hex === null ? "." : noggles.has(`${x},${y}`) ? noun.rows[y][x].replace(/[^gwk]/, "?") : tone(hex), `day ${day}, square ${x},${y}`)));
    // It's the whole Noun, never a face or a pair of noggles on their own: a head above the noggles, both lenses, and a body down to the last row.
    assert.match(noun.rows.slice(0, SPECS.top).join(""), /[0-3]/, `day ${day} has a head`); assert.match(noun.rows[SIZE - 1], /[0-3]{6}/, `day ${day} has a body`);
    for (const [a, b] of SPECS.lenses) for (let y = SPECS.lensTop; y <= SPECS.lensBottom; y++) assert.match(noun.rows[y].slice(a, b + 1), /^[wk]{4}$/, `day ${day} has lenses`);
    assert.ok(all.split("g").length - 1 >= 40, `day ${day} has frames`);
    noun.rows.forEach((row, y) => Array.from(row).forEach((ch, x) => { if ("gwk".includes(ch)) assert.ok(x >= SPECS.left && x <= SPECS.right && y >= SPECS.top && y <= SPECS.bottom, `day ${day}, noggles at ${x},${y}`); }));
    const parts = theirs.parts; assert.ok(noun.says.startsWith(`${parts.head.label}, ${parts.glasses.label}`)); assert.doesNotMatch(noun.says, /,$|no accessory|\ba [aeio]/);
    if (parts.accessory.filename === "accessory-none") { bare += 1; assert.equal(noun.says, `${parts.head.label}, ${parts.glasses.label}`); } else assert.ok(noun.says.endsWith(`, ${parts.accessory.label}`));
    heads.add(parts.head.label);
  }
  assert.equal(heads.size, 10); assert.ok(bare > 5); assert.equal(deskNoun(131).says, "calendar head, smoke noggles, red tie");
  // Every pair of noggles the office has is the same size and in the same place. If that changes, the lenses have to be found again.
  for (const pair of globalThis.OFFICE_TRAITS.glasses) { const xs = cells(pair).map(([x]) => x), ys = cells(pair).map(([, y]) => y); assert.deepEqual([Math.min(...ys), Math.max(...xs), Math.max(...ys), Math.min(...xs)], [SPECS.top, SPECS.right, SPECS.bottom, SPECS.left], pair.filename); }
  assert.equal(light("#ffffff"), 255); assert.equal(light("#000000"), 0); assert.equal(light("#e8246f"), 103); assert.deepEqual(["#ffffff", "#d9d9d9", "#969696", "#505050", "#4f4f4f"].map(tone), ["0", "1", "1", "2", "3"]);
});

test("the Noun is printed small and pale at the foot, and inked while a ping is out", () => {
  const rows = deskNoun(131).rows, squares = rows.join("").replace(/\./g, "").length;
  for (const inks of [PALE, INKED]) { assert.deepEqual(Object.keys(inks).sort(), ["0", "1", "2", "3", "g", "k", "w"]); for (const ink of Object.values(inks)) assert.match(ink, /^#[0-9a-f]{6}$/); }
  assert.ok(Object.values(PALE).every((ink) => light(ink) >= 170), "pale means pale: nothing at rest is darker than the rule under the poster");
  assert.equal(INKED.g, "#e8246f", "the noggles are in the pink the rings are in"); assert.equal(INKED[3], "#25242a");
  for (const inked of [false, true]) {
    const { ctx, painted } = sheet(); desk(ctx, rows, inked);
    assert.equal(painted.reduce((n, p) => n + (p.w * p.h) / NOUN.cell ** 2, 0), squares, "every square once, and nothing else");
    for (const p of painted) { assert.ok(p.x >= NOUN.x && p.x + p.w <= NOUN.x + SIZE * NOUN.cell && p.y >= NOUN.y && p.y + p.h <= NOUN.y + SIZE * NOUN.cell); assert.ok(Object.values(inked ? INKED : PALE).includes(p.ink)); }
    assert.ok(painted.every((p) => p.x + p.w < NOUN.line && p.y + p.h <= H - 16 && p.x >= 80 && p.x <= W), "it stays at the foot, clear of the line and the edge");
  }
  // The widest head the office has still clears the desk's line on one side and the register mark on the other.
  let left = SIZE, right = 0; for (let day = 11; day <= 420; day++) for (const row of deskNoun(day).rows) { if (/[^.]/.test(row)) { left = Math.min(left, row.search(/[^.]/)); right = Math.max(right, row.replace(/\.+$/, "").length); } }
  assert.ok(NOUN.x + right * NOUN.cell <= NOUN.line - 10, `the widest ends at ${NOUN.x + right * NOUN.cell}`); assert.ok(NOUN.x + left * NOUN.cell >= 46 + 20 + 10, `the widest starts at ${NOUN.x + left * NOUN.cell}`);
  // The desk's line moves over to make room, and goes back to the margin when there's nobody to draw.
  const line = (opts) => { const { ctx, painted } = sheet(); frame(ctx, {}, { said: "received.", ...opts }); return { painted, words: painted.find((p) => p.words) }; };
  assert.deepEqual([line({ noun: rows }).words.x, line({ noun: rows }).words.max], [NOUN.line, W - 96 - NOUN.line]); assert.deepEqual([line({}).words.x, line({}).words.max], [96, W - 192]);
  const inks = (opts) => new Set(line({ noun: rows, ...opts }).painted.filter((p) => p.ink && p.x < NOUN.line && p.y >= NOUN.y).map((p) => p.ink));
  assert.ok(inks({}).has(PALE.g) && !inks({}).has(INKED.g), "pale at rest"); assert.ok(inks({ pulse: 0.4 }).has(INKED.g) && !inks({ pulse: 0.4 }).has(PALE.g), "inked while the ring travels");
  assert.ok(inks({ ink: 0.5 }).has(PALE.g) && inks({ ink: 0.5 }).has(INKED.g), "and both, one over the other, while it fades back");
  assert.match(text("page.js"), /aria-label/); assert.match(h, /today’s Office Noun/);
});

test("the phones carry the same Noun parts the page reads", async () => {
  const { FILES, fresh, parts } = await import("../scripts/ping-nouns.mjs"), made = fresh(), all = parts();
  for (const [name, url] of Object.entries(FILES)) assert.equal(readFileSync(url, "utf8"), made[name], `${name} is behind the page. run: node scripts/ping-nouns.mjs --write`);
  const traits = globalThis.OFFICE_TRAITS, office = globalThis.OfficeNoun;
  for (const pool of ["heads", "bodies", "accessories", "glasses"]) {
    assert.equal(all[pool].length, traits[pool].length, pool);
    for (const part of all[pool]) { for (const row of part.rows) assert.match(row, pool === "glasses" ? /^[.gwk]+$/ : /^[.0-3]+$/); assert.ok(part.left >= 0 && part.top >= 0 && part.top + part.rows.length <= SIZE && part.rows.every((row) => part.left + row.length <= SIZE)); }
  }
  assert.deepEqual(all.accessories.filter((part) => part.label === "").map((part) => part.rows.length), [0], "only the one that's nothing has no name, and it has no squares");
  // Put back together the way a phone does it, body first and noggles last, every day's Noun is the one the page prints.
  for (let day = 11; day <= 420; day++) {
    const picked = office.forDay(day).parts, grid = Array.from({ length: SIZE }, () => new Array(SIZE).fill("."));
    for (const [pool, trait] of [["bodies", picked.body], ["accessories", picked.accessory], ["heads", picked.head], ["glasses", picked.glasses]]) {
      const part = all[pool][traits[pool].indexOf(trait)];
      part.rows.forEach((row, r) => Array.from(row).forEach((letter, c) => { if (letter !== ".") grid[part.top + r][part.left + c] = letter; }));
    }
    assert.deepEqual(grid.map((row) => row.join("")), deskNoun(day).rows, `day ${day}`);
  }
});

test("the phone apps are held to the same answers as the page", async () => {
  const { make, text: fresh } = await import("../scripts/ping-vectors.mjs");
  assert.equal(text("vectors.json"), fresh(), "the rules changed. run: node scripts/ping-vectors.mjs --write");
  const v = make(); for (const part of ["clean", "lamp", "pack", "unpack", "due", "ics", "fold", "line", "bump", "officeDay", "noun"]) assert.ok(v[part].length >= 6, part);
  assert.ok(v.noun.some((n) => n.out === null) && v.noun.filter((n) => n.out).length >= 10, "days with a Noun at the desk and days without");
  assert.ok(v.unpack.some((u) => u.out === null) && v.unpack.some((u) => u.out), "links that work and links that don't");
});

test("the help page says where to write before anything else, and sends nothing", () => {
  const help = text("help/index.html"), build = readFileSync(new URL("../scripts/build.mjs", import.meta.url), "utf8");
  assert.deepEqual(readdirSync(new URL("help/", dir)), ["index.html"]);
  assert.match(help, /<h1>help with ping\.<\/h1>\s*<p class="short">write to us at <a href="mailto:hello@officenoun\.xyz">hello@officenoun\.xyz<\/a>\./, "before anything else");
  assert.deepEqual([...new Set([...help.matchAll(/<a [^>]*href="([^"]+)"/g)].map((found) => found[1]))].sort(), ["/", "/ping/", "/privacy/#ping", "mailto:hello@officenoun.xyz"]);
  assert.doesNotMatch(help, /<script|style="|\u2014|!<|\bcoins?\b|wallet|\bbuy\b/i);
  assert.match(help, new RegExp(/const PROMISE = \/(.*?)\/i;/.exec(build)[1], "i"), "so the build leaves the dock and the page count off it");
  assert.match(readFileSync(new URL("../public/privacy/index.html", import.meta.url), "utf8"), /<h2 id="ping">when you use ping<\/h2>/, "and what it keeps has somewhere to point");
});
