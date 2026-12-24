import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, mkdir, cp, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import path from "node:path";
import { BEADS, COUNTS, FIRST, NEAR, both, beadInches, inches, choose, deltaE, knit, lab, link, order, pattern, phrase, step, thread, words } from "../public/stitch/pattern.js";
import { SYMBOLS, chart, slots } from "../public/stitch/render.js";
import { fill, staffFrom } from "../scripts/stitch.mjs";

const staff = await staffFrom(new URL("../public/billion/data.js", import.meta.url));

/* Tallied by eye from a lettered grid, one row at a time: [rows, stitches of that color in each of those rows]. */
const HAND = [
  { who: { head: "duck", glasses: "square red", body: "blue sky" }, total: 430, colors: {
    "#ffffff": [[[5], 6], [[6], 5], [[7], 16], [[8, 9, 10, 11], 17], [[12, 17], 5], [[13], 9], [[14], 5], [[15, 16], 8], [[18, 19, 20, 21], 5]],
    "#f3322c": [[[12, 17], 12], [[13], 4], [[14], 8], [[15, 16], 5]],
    "#000000": [[[13, 14, 15, 16], 4]],
    "#ffc925": [[[18], 16], [[19], 15], [[20], 17], [[21], 16]],
    "#f78a18": [[[19], 2]],
    "#63a0f9": [[[22, 23, 24, 25], 14], [[26, 27, 28, 29, 30, 31, 32], 13]] } },
  { who: { head: "index card", glasses: "square black", body: "gold" }, total: 455, colors: {
    "#fffdf2": [[[8, 9, 11, 18, 20, 21], 22], [[12, 17], 10], [[14], 6], [[15], 9]],
    "#f38b7c": [[[10], 22]],
    "#000000": [[[12, 17], 12], [[13], 8], [[14], 12], [[15, 16], 9]],
    "#a3baed": [[[13], 10], [[16], 9], [[19], 22]],
    "#ffffff": [[[13, 14, 15, 16], 4]],
    "#b87b11": [[[22, 23, 24, 25], 14], [[26, 27, 28, 29, 30, 31, 32], 13]] } },
  { who: { head: "rosebud", glasses: "square black", body: "slimegreen" }, total: 415, colors: {
    "#962236": [[[3, 18, 19], 1], [[4, 12, 13, 14], 2], [[5], 4], [[6], 6], [[7], 8], [[8], 9], [[9], 10], [[10, 11], 11]],
    "#e9265c": [[[4, 15, 18, 19], 1], [[5], 2], [[6, 7], 4], [[8, 10], 5], [[9, 11], 6], [[12, 13], 3]],
    "#34ac80": [[[11, 12], 1], [[13], 3], [[14], 2], [[15], 8], [[16], 7], [[17], 6], [[18], 12], [[19], 10], [[20, 21], 12]],
    "#000000": [[[12, 17], 12], [[13], 8], [[14], 12], [[15, 16], 9], [[18, 19], 2]],
    "#ffffff": [[[13, 14, 15, 16], 4]],
    "#80a72d": [[[22, 23, 24, 25], 14], [[26, 27, 28, 29, 30, 31, 32], 13]] } }
];

test("three Nouns, stitch for stitch, as counted by hand", () => {
  for (const hand of HAND) {
    const p = pattern(staff, choose(staff, hand.who));
    assert.deepEqual(p.colors.map((c) => c.c).sort(), Object.keys(hand.colors).sort(), hand.who.head);
    for (const [hex, groups] of Object.entries(hand.colors)) {
      const i = p.colors.findIndex((c) => c.c === hex), want = new Array(32).fill(0);
      for (const [rows, n] of groups) for (const r of rows) want[r - 1] = n;
      assert.deepEqual(p.cells.map((row) => row.filter((v) => v === i).length), want, hand.who.head + " " + hex);
      assert.equal(p.colors[i].n, want.reduce((a, b) => a + b));
    }
    assert.equal(p.total, hand.total);
    assert.equal(p.whites, 16);
    assert.equal(p.part.body + p.part.head + p.part.glasses + p.whites, hand.total);
  }
});

test("the words, the chart and the order all say the same stitches", () => {
  const p = pattern(staff, FIRST);
  assert.equal(words(p, 0), "row 1: nothing to stitch.");
  assert.equal(words(p, 4), "row 5: 14 bare; 6 white; 12 bare.");
  p.cells.forEach((_, y) => { const n = words(p, y).match(/\d+(?= )/g); if (n) assert.equal(n.reduce((a, b) => a + +b, 0), 32); });
  const svg = chart(p);
  assert.equal(svg.match(/<use /g).length, 430);
  assert.equal(svg.match(/<rect class="c"/g).length, 430);
  const sewn = order(p);
  assert.equal(sewn.length, 430);
  assert.equal(new Set(sewn.map(([x, y]) => x + "," + y)).size, 430);
  const layers = sewn.map(([x, y]) => { const s = p.grid[y][x]; return s.eye ? "whites" : s.part; });
  assert.deepEqual(layers.filter((v, i) => v !== layers[i - 1]), ["body", "head", "glasses", "whites"]);
  assert.equal(layers.filter((v) => v === "whites").length, 16);
});

test("thread: two diagonals in front, two straight runs behind, a quarter to spare, two tails, rounded up", () => {
  const cross = (2 * Math.SQRT2 + 2) * 25.4 / 14; // mm
  assert.ok(Math.abs(cross - 8.76) < .01);
  assert.equal(thread(155), 1.9); // 155 x 8.76 x 1.25 + 200 = 1897 mm
  assert.equal(thread(147), 1.9); // 1810 mm
  assert.equal(thread(64), 1); // 901 mm
  assert.equal(thread(2), .3); // 222 mm
  assert.ok(thread(1024) < 24, "even a solid square is under one skein");
});

test("the noun comes straight after the first word of a part's name", () => {
  const p = pattern(staff, choose(staff, { head: "noodles", glasses: "square-black-rgb", body: "bege-bsod" }));
  assert.equal(slots(p).title, "noodles head, black glasses with three colors in the lens, beige body with a crashed screen");
  for (const [part, list] of [["head", "heads"], ["glasses", "glasses"], ["body", "bodies"]]) for (const [name] of staff.images[list]) assert.doesNotMatch(phrase(part, name), /,/, name);
});

test("sizes", () => {
  assert.deepEqual(COUNTS.map(([, c]) => both(inches(32, c))), ["2.9 in (7.4 cm)", "2.3 in (5.8 cm)", "2.0 in (5.1 cm)", "1.8 in (4.5 cm)", "2.3 in (5.8 cm)"]);
  assert.deepEqual(BEADS.map(([, mm]) => both(beadInches(32, mm))), ["6.3 in (16.0 cm)", "3.3 in (8.3 cm)"]);
  const k = knit(22, 30);
  assert.equal(both(k.wide), "5.8 in (14.8 cm)");
  assert.equal(both(k.high), "4.3 in (10.8 cm)");
  assert.equal(k.stretch, 30 / 22);
  assert.equal(knit(0, 30), null);
});

test("the link carries the choice and survives nonsense", () => {
  const who = choose(staff, { head: "index-card", glasses: "square-black", body: "gold" });
  assert.deepEqual(who, { head: "index card", glasses: "square black", body: "gold" });
  assert.equal(link(who), "https://officenoun.xyz/stitch/?head=index-card&glasses=square-black&body=gold");
  assert.deepEqual(choose(staff, Object.fromEntries(new URL(link(who)).searchParams)), who);
  assert.deepEqual(choose(staff, { head: "<img>", body: "nope" }), FIRST);
  assert.equal(step(staff, step(staff, who, "head", 1), "head", -1).head, "index card");
  for (const [part, list] of [["head", "heads"], ["glasses", "glasses"], ["body", "bodies"]]) for (const [name] of staff.images[list]) assert.equal(choose(staff, Object.fromEntries(new URL(link({ ...FIRST, [part]: name })).searchParams))[part], name);
});

test("nearly the same is judged by eye, and joining recounts", () => {
  /* Sharma, Wu and Dalal's first test pair for CIEDE2000 */
  assert.ok(Math.abs(deltaE([50, 2.6772, -79.7751], [50, 0, -82.7485]) - 2.0425) < .0001);
  const who = choose(staff, { head: "index card", glasses: "square black", body: "gold" }), p = pattern(staff, who), j = pattern(staff, who, { join: true });
  assert.deepEqual(p.near, [["#fffdf2", "#ffffff"]]);
  assert.ok(deltaE(lab("#fffdf2"), lab("#ffffff")) < NEAR);
  assert.equal(j.colors.length, p.colors.length - 1);
  assert.equal(j.colors.find((c) => c.c === "#fffdf2").n, 167 + 16);
  assert.equal(j.total, p.total);
  assert.equal(j.whites, 16, "still the whites of his eyes");
});

test("every Noun has enough symbols, and every color its own name", () => {
  let most = 0;
  for (const [head] of staff.images.heads) for (const [glasses] of staff.images.glasses) {
    const p = pattern(staff, { head, glasses, body: "bege bsod" });
    most = Math.max(most, p.colors.length);
    assert.equal(new Set(p.colors.map((c) => c.name)).size, p.colors.length, head + " " + glasses);
  }
  assert.ok(most <= SYMBOLS.length, String(most));
});

test("without script there is one finished pattern, and no thread numbers", async () => {
  const html = fill(await readFile(new URL("../public/stitch/index.html", import.meta.url), "utf8"), staff);
  assert.doesNotMatch(html, /<!--\w+-->/);
  assert.equal(html.match(/<li>row \d+:/g).length, 32);
  assert.match(html, /match it by eye/);
  assert.doesNotMatch(html, /DMC|nearest thread/i);
  assert.match(html, /CC0\. it's yours\. sell the cushion if you like\./);
});

const chrome = ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find(existsSync);
test("the printed page is one page, Letter and A4", { skip: !chrome && "no Chrome here" }, async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "stitch-"));
  try {
    const page = fill(await readFile(new URL("../public/stitch/index.html", import.meta.url), "utf8"), staff);
    await mkdir(path.join(dir, "stitch"));
    await cp(new URL("../public/stitch/stitch.css", import.meta.url), path.join(dir, "stitch/stitch.css"));
    await cp(new URL("../public/lights", import.meta.url), path.join(dir, "lights"), { recursive: true, filter: (f) => !/\.\w+$/.test(f) || f.endsWith(".woff2") });
    /* the worst case: the most colors and the longest name */
    const busy = slots(pattern(staff, choose(staff, { head: "noodles", glasses: "square-black-rgb", body: "bege-bsod" })));
    let worst = await readFile(new URL("../public/stitch/index.html", import.meta.url), "utf8");
    worst = worst.replace(/<!--(\w+)-->/g, (all, id) => busy[id] ?? all);
    for (const [name, html] of [["first", page], ["worst", worst]]) for (const size of ["letter", "A4"]) {
      const file = path.join(dir, "stitch", `${name}-${size}.html`), pdf = file.replace("html", "pdf");
      await writeFile(file, html.replace(/<script[^]*?<\/script>/g, "").replace("</head>", `<style>@page{size:${size}}</style></head>`));
      await promisify(execFile)(chrome, ["--headless", "--no-sandbox", "--disable-gpu", "--no-pdf-header-footer", "--print-to-pdf=" + pdf, "file://" + file], { timeout: 60000 });
      assert.equal((await readFile(pdf, "latin1")).match(/\/Type\s*\/Page\b/g).length, 1, name + " " + size);
    }
  } finally { await rm(dir, { recursive: true, force: true }); }
});
