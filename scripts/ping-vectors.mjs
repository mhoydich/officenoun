// Ping's rules as worked examples, so the iPhone and Android apps can be held to the same answers as the page.
//
//   node scripts/ping-vectors.mjs          prints them
//   node scripts/ping-vectors.mjs --write  writes public/ping/vectors.json
//
// test/ping.test.mjs fails if the file and the page ever disagree. Times are given as a wall clock
// (year, month, day, hour, minute, second), so they mean the same thing in any time zone.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  HOME, LATER, LINES, MAX_FROM, MAX_LAMP, MAX_SAY, UNIT_MS, VERSION,
  bump, clean, dots, due, fold, ics, lampText, line, link, morse, pack, units, unpack,
} from "../public/ping/core.js";
import { INKED, NOUN, PALE } from "../public/ping/draw.js";
import { OFFICE, SPECS, deskNoun, officeDay } from "../public/ping/noun.js";

const wall = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()];
const at = ([y, m, d, h = 0, min = 0, s = 0]) => new Date(y, m - 1, d, h, min, s, 0);
const b64 = (bytes) => Buffer.from(bytes).toString("base64url");

export function make() {
  const cleaned = [
    ["  a   b ", 24], ["", 24], ["<b>x</b>\n\ty", 24], ["a\u0000b\u007fc", 24], ["x".repeat(40), MAX_SAY], ["abc def", 4],
    ["José 🙂 ok", 6], ["  the   oven  ", MAX_SAY], ["a,b;c\\d", 24], ["\n\n", 24], ["<script>", MAX_FROM], ["👩‍👩‍👧 family", 4],
    ["e\u0301 accent", 2], ["   ", 5], ["tab\there", 24], ["x".repeat(13) + " y", MAX_FROM], ["\ufeffbom", 24],
  ].map(([text, max]) => ({ in: text, max, out: clean(text, max) }));

  const lamp = ["sos", "  hello,  world! ", "ça va 2027", "🙂", "x".repeat(30), "Hi 5", "", "a-b_c", "the quick 01", "  e  e  ", "ÉCOLE"]
    .map((text) => ({ in: text, text: lampText(text), run: morse(text), units: units(morse(text)), dots: dots(text) }));

  const packed = [["Sam", "lunch?"], ["", ""], ["José", "té a las 5 🙂"], ["  Ana  ", "a,b;c\\d"], ["x".repeat(40), "y".repeat(40)], ["<script>", "\n\n"], ["Mike", ""], ["", "kettle's on"]]
    .map(([from, say]) => ({ from, say, packed: pack(from, say), link: link(from, say) }));

  const unpacked = [
    "#p=1.U2Ft.bHVuY2g_", "p=1.U2Ft.bHVuY2g_", "#p=1..", "", "#", "#p=", "#p=1", "#p=1.a", "#p=2.U2Ft.bHVuY2g_", "#p=1.U2Ft.bHVuY2g_.x",
    "#p=1.%%%.x", "#p=1.U.x", "#p=1./w.x", "#x=1.U2Ft.bHVuY2g_", "#p=1.U2Ft.bHVuY2g_ ", "#p=1.U2Ft.", "#p=1..bHVuY2g_",
    `#p=1.${b64([0xff, 0xfe])}.${b64(Buffer.from("ok"))}`,
    `#p=1.${b64(Buffer.from("<b>Sam</b>\u0007"))}.${b64(Buffer.from("x".repeat(90)))}`,
    `#p=1.${b64(Buffer.from("José"))}.${b64(Buffer.from("té a las 5 🙂"))}`,
    `#p=1.${b64([0xc0, 0xaf])}.${b64(Buffer.from("overlong"))}`,
    `#p=1.${b64([0xed, 0xa0, 0x80])}.${b64(Buffer.from("half a pair"))}`,
    `#p=1.${b64([0xe2, 0x82])}.${b64(Buffer.from("cut short"))}`,
    "#p=1.U2F.bHVuY2g", "#p=1.U2.bHVuY2g_", "#p=1.U2Ft.bHVuY2h",
    `#p=1.${b64([0xef, 0xbb, 0xbf, 0x53, 0x61, 0x6d])}.${b64(Buffer.from("bom"))}`,
  ].map((hash) => ({ in: hash, out: unpack(hash) }));

  const dues = [
    ["5", [2027, 1, 4, 15, 30, 20]], ["20", [2027, 1, 4, 15, 30, 20]], ["60", [2027, 1, 4, 23, 30, 0]], ["9", [2027, 1, 4, 15, 30, 20]],
    ["9", [2027, 1, 31, 23, 59, 0]], ["9", [2027, 1, 4, 2, 0, 0]], ["9", [2027, 12, 31, 8, 0, 0]], ["9", [2028, 2, 28, 12, 0, 0]], ["nope", [2027, 1, 4, 15, 30, 20]],
  ].map(([key, now]) => { const out = due(key, at(now)); return { key, now, out: out ? wall(out) : null }; });

  const files = [
    [Date.UTC(2027, 0, 4, 17, 0, 0), "call Sam", Date.UTC(2027, 0, 4, 16, 40, 0)],
    [Date.UTC(2027, 0, 5, 9, 0, 0), "", Date.UTC(2027, 0, 4, 16, 40, 0)],
    [Date.UTC(2027, 5, 30, 23, 59, 0), "a,b;c\\d", Date.UTC(2027, 5, 30, 23, 0, 0)],
    [Date.UTC(2027, 0, 4, 17, 0, 0), "é".repeat(24), Date.UTC(2027, 0, 4, 16, 40, 0)],
    [Date.UTC(2027, 0, 4, 17, 0, 0), "🙂".repeat(24), Date.UTC(2027, 0, 4, 16, 40, 0)],
    [Date.UTC(2027, 0, 4, 17, 0, 0), "  the   oven  ", Date.UTC(2027, 0, 4, 16, 40, 0)],
  ].map(([atMs, say, nowMs]) => ({ atMs, say, nowMs, out: ics(atMs, say, nowMs) }));

  const folded = ["short", "x".repeat(75), "x".repeat(76), "x".repeat(160), "é".repeat(40), "SUMMARY:" + "🙂".repeat(20)].map((text) => ({ in: text, out: fold(text) }));

  const said = [0, 1, 2, 3, 11, 12, 13, 99, 100, 101, 1000].map((n) => ({ n, out: line(n) }));

  const counted = [
    [null, [2027, 1, 4]], [{ day: 20270104, n: 3 }, [2027, 1, 4]], [{ day: 20270103, n: 9 }, [2027, 1, 4]], [{ day: 20270104, n: 0 }, [2027, 1, 4]],
    [{ day: 20270104, n: -2 }, [2027, 1, 4]], [{ day: 20261231, n: 40 }, [2027, 1, 1]], [{ day: 20271231, n: 999 }, [2027, 12, 31]],
  ].map(([tally, now]) => ({ tally, now, out: bump(tally, at(now)) }));

  /* The office's day turns over at midnight in Los Angeles, whatever clock the phone keeps. These are instants, in milliseconds. */
  const officeDays = [
    Date.UTC(2020, 0, 1, 12), Date.UTC(2026, 7, 24, 6, 59, 59), Date.UTC(2026, 7, 24, 7), Date.UTC(2026, 7, 25, 6, 59, 59), Date.UTC(2026, 7, 25, 7),
    Date.UTC(2026, 10, 1, 6, 59, 59), Date.UTC(2026, 10, 1, 7), Date.UTC(2026, 10, 2, 7, 59, 59), Date.UTC(2026, 10, 2, 8),
    Date.UTC(2027, 0, 2, 7, 59, 59), Date.UTC(2027, 0, 2, 8), Date.UTC(2027, 2, 14, 7, 59, 59), Date.UTC(2027, 2, 14, 8), Date.UTC(2027, 2, 15, 6, 59, 59), Date.UTC(2027, 2, 15, 7),
    Date.UTC(2028, 1, 29, 20), Date.UTC(2036, 7, 24, 7),
  ].map((ms) => ({ ms, day: officeDay(new Date(ms)) }));

  /* Who's at the desk: days 1 and 10 were drawn by hand, 11 to 20 have each of the ten heads once, 29 has nothing on its shirt, and the rest are far apart. */
  const nouns = [1, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 29, 131, 132, 365, 1000, 4242, 100000].map((day) => { const noun = deskNoun(day); return { day, out: noun && { says: noun.says, rows: noun.rows } }; });

  return {
    about: "Ping's rules as worked examples. The page (public/ping/core.js), the iPhone app and the Android app all have to give these answers. Made by scripts/ping-vectors.mjs.",
    version: VERSION, home: HOME, limits: { from: MAX_FROM, say: MAX_SAY, lamp: MAX_LAMP, unitMs: UNIT_MS },
    later: LATER.map(([key, label, minutes]) => ({ key, label, minutes })), lines: LINES,
    clean: cleaned, lamp, pack: packed, unpack: unpacked, due: dues, ics: files, fold: folded, line: said, bump: counted,
    desk: { office: OFFICE, specs: SPECS, at: NOUN, pale: PALE, inked: INKED }, officeDay: officeDays, noun: nouns,
  };
}

export const text = () => `${JSON.stringify(make(), null, 1)}\n`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--write")) { writeFileSync(new URL("../public/ping/vectors.json", import.meta.url), text()); console.log("wrote public/ping/vectors.json"); }
  else process.stdout.write(text());
}
