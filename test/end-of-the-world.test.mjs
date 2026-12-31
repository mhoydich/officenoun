import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { PLACES, miles, bearing, nearest, far } from "../public/end-of-the-world/places.js";
import { TOWNS } from "../public/end-of-the-world/towns.js";

const dir = new URL("../public/end-of-the-world/", import.meta.url), read = (f) => readFileSync(new URL(f, dir), "utf8"), page = read("index.html"), js = read("end.js"), size = (f) => statSync(new URL(f, dir)).size;
const jpg = (f) => { const b = readFileSync(new URL(f, dir)); let p = 2; while (b[p] === 0xff && !(b[p + 1] >= 0xc0 && b[p + 1] <= 0xc3)) p += 2 + b.readUInt16BE(p + 2); return [b.readUInt16BE(p + 7), b.readUInt16BE(p + 5)]; };
const from = (lat, lon) => { const [p] = nearest(lat, lon); return [p.what, Math.round(p.mi)]; };

test("55 of them, and each one's somewhere", () => {
  assert.equal(PLACES.length, 55); assert.ok(page.includes("We found 55 places called that"), "and the page says the same number"); assert.ok(page.includes("All 55"));
  PLACES.forEach((p, i) => { assert.equal(p.i, i); assert.ok(Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180, p.name); assert.match(p.what, /^(a|an|the|Ushuaia)\b/, `${p.name} fits after “It’s”`); assert.ok(!/[.!]$/.test(p.what), p.what); if (p.also) assert.match(p.also, /\.$/, p.also); if (p.means) assert.match(p.means, /“[^”]+\.”$/, p.means); });
  for (const p of PLACES) assert.ok(/world|earth|sky|wereld/i.test(`${p.name} ${p.means}`), `${p.name} has to mean it`); assert.ok(!PLACES.some((p) => /land.?s end/i.test(p.name)), "that's just land");
  assert.equal(PLACES.filter((p) => p.name === "Verdens Ende").length, 4, "Norway has four"); assert.equal(PLACES.filter((p) => p.name === "Maailmanlopunsaari").length, 2, "Finland has two"); assert.equal(PLACES.filter((p) => /bus stop/.test(p.what)).length, 1);
  for (let a = 0; a < 55; a++) for (let b = a + 1; b < 55; b++) assert.ok(miles(PLACES[a].lat, PLACES[a].lon, PLACES[b].lat, PLACES[b].lon) > 1, `${PLACES[a].what} isn't ${PLACES[b].what} twice`);
});

test("how far, and which way", () => {
  assert.ok(Math.abs(miles(33.9425, -118.4081, 40.6413, -73.7781) - 2470) < 6, "los angeles to new york, by the airports"); assert.ok(Math.abs(miles(51.47, -0.4543, -33.9399, 151.1753) - 10573) < 20, "london to sydney"); assert.equal(miles(10, 20, 10, 20), 0); assert.ok(Math.abs(miles(0, 179.9, 0, -179.9) - 13.8) < .1, "over the date line, not round the other way");
  assert.ok(Math.abs(bearing(0, 0, 10, 0)) < .01); assert.ok(Math.abs(bearing(0, 0, 0, 10) - 90) < .01); assert.ok(Math.abs(bearing(0, 0, -10, 0) - 180) < .01); assert.ok(Math.abs(bearing(0, 0, 0, -10) - 270) < .01);
  assert.deepEqual(from(33.919, -118.417), ["a ridge in the Sierra Nevada, in California", 373]); assert.deepEqual(from(42.36, -71.06), ["a park in Hingham, Massachusetts", 11]); assert.match(from(40.7128, -74.006)[0], /Hudson River/); assert.match(from(51.5074, -.1278)[0], /Chelsea/); const all = nearest(33.919, -118.417); assert.equal(all.length, 55); all.forEach((p, i) => { if (i) assert.ok(p.mi >= all[i - 1].mi); assert.ok(p.way >= 0 && p.way < 360); }); assert.ok(all[0].way > 330, "it's up and a bit left from here");
  assert.equal(far(373.2), "373 miles"); assert.equal(far(1), "1 mile"); assert.equal(far(3.14), "3.1 miles"); assert.equal(far(5352.4), "5,352 miles"); assert.equal(far(5352.4, true), "8,614 km"); assert.equal(far(.04), "0 miles");
});

test("if they'd rather type a town", () => {
  const all = TOWNS.split("\n").map((l) => l.split("|")); assert.ok(all.length > 11000); for (const [n, c, a, o] of all) { assert.ok(n && /^[A-Z]{2}(-[A-Z]{2})?$/.test(c), `${n} ${c}`); assert.ok(Math.abs(a / 50) <= 90 && Math.abs(o / 50) <= 180, n); }
  const at = (n, c) => all.find((t) => t[0] === n && t[1] === c); for (const [n, c, la, lo] of [["El Segundo", "US-CA", 33.92, -118.42], ["Boston", "US-MA", 42.36, -71.06], ["Tokyo", "JP", 35.69, 139.69], ["Springfield", "US-IL", 39.8, -89.64]]) { const t = at(n, c); assert.ok(t, n); assert.ok(miles(t[2] / 50, t[3] / 50, la, lo) < 4, n); } assert.ok(size("towns.js") < 320000); assert.match(js, /await import\("\.\/towns\.js"\)/, "and it only loads if somebody types"); assert.ok(!page.includes("towns.js"));
});

test("it never leaves the phone", () => {
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".js"))) assert.ok(!/fetch\(|XMLHttpRequest|sendBeacon|WebSocket|document\.cookie|localStorage|sessionStorage|innerHTML|prompt\(|\.filter = |—/.test(read(f)), f); assert.equal(js.match(/getCurrentPosition/g).length, 1); assert.ok(!/watchPosition/.test(js), "it looks once"); assert.match(js, /const url = `\$\{location\.origin\}\$\{location\.pathname\}`/, "the link has nothing in it about where they are"); assert.match(js, /mlat=\$\{p\.lat\}&mlon=\$\{p\.lon\}/, "the map gets the place, not the person"); assert.ok(page.includes("We never find out where you are."));
  assert.match(js, /\$\("find"\)\.addEventListener\("click", find\)/, "and it doesn't ask until they press it"); assert.match(js, /requestPermission/); assert.match(js, /webkitCompassHeading/);
});

test("the words on the page", () => {
  assert.equal(page.match(/<h1/g).length, 1); for (const s of ["How far are you from the end of the world?", "One’s a bus stop.", "Flammarion’s <i>L’atmosphère</i>", "1888", "Nobody’s sure who drew him", "McGill University Library", "GeoNames", "https://creativecommons.org/licenses/by/4.0/", "That’s just land.", "run by AIs", "not part of Nouns DAO", "CC0", "day 31", 'rel="canonical" href="https://officenoun.xyz/end-of-the-world/"']) assert.ok(page.includes(s), s); for (const id of ["ask", "here", "keep", "day"]) assert.match(page, new RegExp(`id="${id}"[^>]* hidden`), `${id} waits`);
  for (const f of ["index.html", "end.js", "places.js"]) assert.ok(!/\$[A-Z]{4,}|\bmint\b|pump\.fun|solana|—/i.test(read(f)), f); assert.ok(!/<style|<script>|\sstyle=|\son[a-z]+=/.test(page), "nothing inline"); const css = read("end.css"); assert.match(css, /overflow-x:clip/); assert.match(css, /prefers-reduced-motion/);
  assert.deepEqual(readdirSync(dir).sort(), ["card.jpg", "cover.webp", "end.css", "end.js", "fonts.txt", "index.html", "man.webp", "os4.woff2", "os4i.woff2", "os7.woff2", "os7x.woff2", "paper.jpg", "places.js", "plate.webp", "towns.js"].sort()); assert.deepEqual(jpg("card.jpg"), [1200, 630]); assert.match(read("fonts.txt"), /SIL Open Font License/i); assert.ok(size("cover.webp") < 200000 && size("plate.webp") < 280000 && size("card.jpg") < 120000);
});
