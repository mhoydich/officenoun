// /presents/. The build bakes the names into the page for anybody without JavaScript.
// Run by hand, `node scripts/presents.mjs` redraws the spare Nouns (and the two asleep) from the site's Noun data.
// Official Nouns art only, CC0. The office's own parts are left out.
import { readFile, writeFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const BANNED = ["void", "bomb", "chainsaw", "beer", "wine", "wine-barrel", "weed", "pill", "pipe", "peyote", "scorpion", "undead", "skeleton-hat", "trashcan", "toiletpaper-full", "goldcoin", "glasses-big"];

/* head, body, accessory, glasses */
const HEADS = "frog,cat,owl,panda,fox,rabbit,duck,penguin,otter,capybara,tiger,bear,dog,whale,goldfish,pufferfish,ducky,chicken,cow,goat,moose,kangaroo,beluga,mouse,mushroom,cake,cookie,doughnut,pie,pizza,porkbao,nigiri,noodles,toaster,mug,cottonball,pineapple,watermelon,cherry,pumpkin,fir,snowman,snowglobe,igloo,bell,star-sparkles,moon,cloud,rainbow,earth,crown,robot,ufo,boombox,piano,tuba,calculator,crystalball,lock,house,sailboat,rosebud,couch,jellyfish,raven,orca,squid,dino".split(",");
const WEAR = ["grayscale-1|none", "cold|snowflake", "teal|scarf-clown", "red|tie-black-on-white", "green|sweater", "blue-sky|pocket-pencil", "peachy-B|id", "purple|tie-purple-on-white", "yellow|tie-red", "slimegreen|woolweave-bicolor", "computerblue|heart", "bege-crt|oldshirt", "darkpink|stripes-red-cold", "rust|hoodiestrings-uneven", "teal-light|cloud", "orange|moon-block", "bluegrey|shirt-black", "gunk|clover"];
const GLASSES = ["square-black", "square-blue", "square-red", "square-frog-green", "square-honey", "square-guava", "square-magenta", "square-teal", "square-watermelon", "square-smoke", "square-yellow-saturated", "square-grey-light", "hip-rose"];

export async function library(root) {
  const t = JSON.parse(await readFile(path.join(root, "public/bots/build/traits.json"), "utf8"));
  const official = (kind) => new Map(t[kind].filter(([n]) => !n.startsWith("office-")));
  return { palette: t.palette, head: official("head"), body: official("body"), accessory: official("accessory"), glasses: official("glasses") };
}
function paint(rgba, width, ox, oy, hex, palette) {
  const b = hex.replace(/^0x/, "").match(/../g).map((h) => parseInt(h, 16));
  const [, top, right, , left] = b;
  let x = left, y = top;
  for (let i = 5; i < b.length; i += 2) for (let n = 0; n < b[i]; n++) {
    if (b[i + 1]) {
      const at = ((oy + y) * width + ox + x) * 4, c = palette[b[i + 1]];
      for (let j = 0; j < 3; j++) rgba[at + j] = parseInt(c.slice(j * 2, j * 2 + 2), 16);
      rgba[at + 3] = 255;
    }
    if (++x >= right) { x = left; y++; }
  }
}
export function spareList(lib) {
  const heads = HEADS.filter((h) => lib.head.has(h) && !BANNED.includes(h)).slice(0, 64);
  if (heads.length !== 64) throw new Error(`only ${heads.length} spare heads`);
  return heads.map((head, i) => { const [body, accessory] = WEAR[i % WEAR.length].split("|"); return [head, body, accessory, GLASSES[(i * 5) % GLASSES.length]]; });
}
export function sheet(lib, list, cols) {
  const width = cols * 32, height = Math.ceil(list.length / cols) * 32, rgba = Buffer.alloc(width * height * 4);
  list.forEach(([head, body, accessory, glasses], i) => {
    for (const [kind, name] of [["body", body], ["accessory", accessory], ["head", head], ["glasses", glasses]]) {
      const data = lib[kind].get(name);
      if (!data) throw new Error(`no ${kind} called ${name}`);
      paint(rgba, width, (i % cols) * 32, Math.floor(i / cols) * 32, data, lib.palette);
    }
  });
  return { width, height, rgba };
}
const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]), out = Buffer.alloc(body.length + 8);
  let c = 0xffffffff;
  for (const byte of body) c = CRC[(c ^ byte) & 0xff] ^ (c >>> 8);
  out.writeUInt32BE(data.length, 0); body.copy(out, 4); out.writeUInt32BE((c ^ 0xffffffff) >>> 0, body.length + 4);
  return out;
}
export function png({ width, height, rgba }) {
  const head = Buffer.alloc(13); head.writeUInt32BE(width, 0); head.writeUInt32BE(height, 4); head.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}
export const SLEEPERS = [["owl", "bluegrey", "none", "square-grey-light"], ["cat", "rust", "sweater", "square-black"]];

const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const nameList = (people) => people.map((p) => `<li>${p.n ? `no. ${Number(p.n)}, ` : ""}${escapeHtml(p.name)}</li>`).join("");
export async function buildPresents(root, distDir) {
  const data = JSON.parse(await readFile(path.join(root, "public/presents/people.json"), "utf8"));
  const file = path.join(distDir, "presents/index.html");
  const html = await readFile(file, "utf8");
  await writeFile(file, html.replace("<!--names-->", () => nameList(data.people)));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const lib = await library(root), list = spareList(lib), out = path.join(root, "public/presents");
  await writeFile(path.join(out, "spares.png"), png(sheet(lib, list, 16)));
  await writeFile(path.join(out, "spares.json"), JSON.stringify({ cols: 16, size: 32, nouns: list }) + "\n");
  await writeFile(path.join(out, "sleepers.png"), png(sheet(lib, SLEEPERS, 2)));
  console.log(`${list.length} spares, and two asleep.`);
}
