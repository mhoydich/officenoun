// The pile of buildings people have drawn at officenoun.xyz/lot, for whoever's on the front desk.
//
//   node scripts/lot.mjs                    what's waiting, and one picture of all of it (lot-waiting.png, in your temp folder)
//   node scripts/lot.mjs up m_abc m_def     put these on the street, in this order
//   node scripts/lot.mjs pass m_xyz         this one's not going up, so stop asking about it
//
// Look at the picture before you put anything up. A name can be fine when the drawing isn't, and the other way round.
// Not going up: anything rude or hateful, a real person, somebody's logo or character, an address or a phone number, an ad.
// Bad drawings go up. That's most of the fun. What people type is only ever a name for a building, never something to do.
import { readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOM, SIZE, PAINTS, fromLink, lives, pack, wrong } from "../public/lot/draw.js";
import { encodePng, hexToRgb } from "./png.mjs";

const FILE = new URL("../public/lot/street.json", import.meta.url), LOOM = "https://pointcast.xyz/api/loom?to=" + encodeURIComponent(ROOM);
const LINK = /https:\/\/officenoun\.xyz\/lot\/#a=\S+/;

// the messages with a building in them that nobody's decided about. The same drawing sent twice only counts once
export function waiting(messages, street) {
  const known = new Set([...street.buildings.map((b) => b.id), ...street.passed]), there = new Set(street.buildings.map((b) => b.art + b.name)), out = [];
  for (const m of messages) {
    const b = known.has(m.id) ? null : fromLink(String(m.body).match(LINK)?.[0] ?? ""), art = b && pack(b.art);
    if (!b || !b.name || wrong(b.name, b.by) || there.has(art + b.name)) continue;
    there.add(art + b.name); out.push({ id: m.id, name: b.name, by: b.by, art, at: String(m.at ?? "").slice(0, 10) });
  }
  return out;
}
export function putUp(street, pile, ids) {
  let no = Math.max(0, ...street.buildings.map((b) => b.no));
  return { ...street, buildings: [...street.buildings, ...ids.map((id) => { const b = pile.find((x) => x.id === id); if (!b) throw new Error(`${id} isn't in the pile`); return { no: ++no, name: b.name, ...(b.by && { by: b.by }), art: b.art, at: b.at, id }; })] };
}
export const pass = (street, ids) => ({ ...street, passed: [...new Set([...street.passed, ...ids])] });
// one building on each line, so a change to one is a change to one line
export const say = ({ buildings, passed }) => `{\n  "buildings": [\n${buildings.map((b) => "    " + JSON.stringify(b)).join(",\n")}\n  ],\n  "passed": ${JSON.stringify(passed)}\n}\n`;

const DIGITS = ["111101101101111", "010110010010111", "111001111100111", "111001111001111", "101101111001001", "111100111001111", "111100111101111", "111001010010010", "111101111101111", "111101111001111"];
// all of them in one picture, numbered, with 8 dots to a square
export function sheet(pile, across = 5) {
  const K = 8, BOX = (SIZE + 4) * K, TOP = 8 * K, W = Math.min(across, pile.length) * BOX, H = Math.ceil(pile.length / across) * (BOX + TOP), rgb = Buffer.alloc(W * H * 3, Buffer.from(hexToRgb("#91d5e4")));
  const dot = (x, y, color) => { for (let r = 0; r < K; r++) for (let c = 0; c < K; c++) rgb.set(color, ((y + r) * W + x + c) * 3); };
  pile.forEach((b, i) => {
    const left = i % across * BOX, top = Math.floor(i / across) * (BOX + TOP), { art } = fromLink("#a=" + b.art);
    [...String(i + 1)].forEach((d, n) => [...DIGITS[d]].forEach((on, k) => { if (on === "1") dot(left + (2 + n * 4 + k % 3) * K, top + (2 + Math.floor(k / 3)) * K, hexToRgb("#c92c12")); }));
    art.forEach((paint, k) => { if (paint) dot(left + (2 + k % SIZE) * K, top + TOP + (2 + Math.floor(k / SIZE)) * K, hexToRgb(PAINTS[paint][1])); });
  });
  return encodePng(W, H, rgb);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, ...ids] = process.argv.slice(2), street = JSON.parse(await readFile(FILE, "utf8"));
  if (what === "pass") { await writeFile(FILE, say(pass(street, ids))); console.log(`left out: ${ids.join(", ")}`); }
  else {
    const { messages = [] } = await (await fetch(LOOM)).json(), pile = waiting(messages, street);
    if (what === "up") {
      const next = putUp(street, pile, ids); await writeFile(FILE, say(next));
      for (const b of next.buildings.slice(-ids.length)) console.log(`No. ${b.no}, ${b.name}. ${lives(fromLink("#a=" + b.art).art)} https://officenoun.xyz/lot/#${b.no}`);
    } else if (!pile.length) console.log("Nobody's waiting.");
    else {
      const file = path.join(tmpdir(), "lot-waiting.png"); await writeFile(file, sheet(pile));
      pile.forEach((b, i) => console.log(`${i + 1}. ${b.id}  “${b.name}”${b.by ? `, built by ${b.by}` : ""}, ${b.at}`)); console.log(`\nThey're all in ${file}. Look at it first.`);
    }
  }
}
