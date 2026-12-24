// /directory/: the office phone book. The listings come from data/directory.json and are printed at build time,
// so the page reads without JavaScript. People are listed only when they ask: one line in the file, taken out when they say.
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function base58(text) {
  if (!/^[1-9A-HJ-NP-Za-km-z]+$/.test(text)) return null;
  let n = 0n;
  for (const c of text) n = n * 58n + BigInt(B58.indexOf(c));
  const hex = n === 0n ? "" : n.toString(16);
  return Buffer.from("00".repeat(text.match(/^1*/)[0].length) + (hex.length % 2 ? "0" : "") + hex, "hex");
}
export const isSolana = (a) => typeof a === "string" && a.length >= 32 && a.length <= 44 && base58(a)?.length === 32;
const sha = (bytes) => createHash("sha256").update(bytes).digest();
const TEZOS = { tz1: "06a19f", tz2: "06a1a1", tz3: "06a1a4", KT1: "025a79" }; // the bytes each prefix stands for
export function isTezos(a) {
  if (typeof a !== "string" || a.length !== 36 || !Object.hasOwn(TEZOS, a.slice(0, 3))) return false;
  const bytes = base58(a);
  return bytes?.length === 27 && bytes.subarray(0, 3).toString("hex") === TEZOS[a.slice(0, 3)]
    && sha(sha(bytes.subarray(0, 23))).subarray(0, 4).equals(bytes.subarray(23));
}

const KEYS = ["name", "does", "link", "solana", "tezos", "since"];
// Control, line-break and invisible direction characters. A name could use them to pass for another.
const HIDDEN = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;
const line = (v, max) => typeof v === "string" && v.trim() === v && v.length > 0 && v.length <= max && !HIDDEN.test(v);

export function check(data) {
  if (!Array.isArray(data?.listings)) throw new Error("directory: no listings");
  const seen = new Set();
  for (const l of data.listings) {
    const bad = (why) => { throw new Error(`directory: ${JSON.stringify(l?.name)}: ${why}`); };
    for (const k of Object.keys(l)) if (!KEYS.includes(k)) bad(`unknown field ${k}`);
    if (!line(l.name, 40)) bad("name is one line, 40 at most");
    if (l.name.includes("@")) bad("no handles in names");
    if (seen.has(l.name.toLowerCase())) bad("listed twice");
    seen.add(l.name.toLowerCase());
    if (!line(l.does, 80)) bad("does is one line, 80 at most");
    if (l.link !== undefined && !(line(l.link, 200) && /^https:\/\/[^\s"'<>\\@]+$/.test(l.link))) bad("links are https only");
    if (l.solana !== undefined && !isSolana(l.solana)) bad("that isn't a solana address");
    if (l.tezos !== undefined && !isTezos(l.tezos)) bad("that isn't a tezos address");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(l.since ?? "")) bad("since is YYYY-MM-DD");
  }
  return data.listings;
}

const esc = (v) => v.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const letterOf = (name) => (/^[a-z]/i.test(name) ? name[0].toLowerCase() : "#");
export const copyButton = (id, what) => `<button type="button" data-copy="${id}" hidden><span class="word">copy</span><span class="sr"> ${esc(what)}</span></button>`;

// Little boxed ads, set between the letters. The Nouns are the office's own, whole.
const ADS = [
  ["phone", "a noun with a phone for a head", "we’ll take your call", "eventually."],
  ["stapler", "a noun with a stapler for a head", "papers apart?", "we can fix that. two sizes of staple."],
  ["coffee", "a noun with a coffee bean for a head", "coffee", "it’s on. it’s been on."],
  ["mailbox", "a noun with a mailbox for a head", "nothing in the post?", "come and look at ours."]
];
const ad = ([noun, alt, head, small]) => `<aside class="ad"><img src="noun-${noun}.svg" width="96" height="96" alt="${alt}"><p><b>${head}</b> ${small}</p></aside>`;

function entry(l, i) {
  const name = esc(l.name);
  const href = l.link?.replace(/^https:\/\/officenoun\.xyz(?=\/)/, "");
  const wallets = ["solana", "tezos"].filter((c) => l[c]).map((c) =>
    `<p class="theirs">${c} <code id="l${i}-${c}">${l[c]}</code> ${copyButton(`l${i}-${c}`, `${l.name}, ${c} address`)}</p>`).join("");
  const who = href ? `<a href="${esc(href)}">${name}</a>` : name;
  return `<li><p class="who"><b>${who}</b> <span class="does">${esc(l.does)}</span></p>${wallets}</li>`;
}

export function renderDirectory(template, data) {
  const listings = [...check(data)].sort((a, b) => a.name.localeCompare(b.name, "en"));
  const groups = Map.groupBy ? Map.groupBy(listings, (l) => letterOf(l.name))
    : listings.reduce((m, l) => m.set(letterOf(l.name), [...(m.get(letterOf(l.name)) ?? []), l]), new Map());
  let n = 0, shown = 0;
  const step = Math.max(1, Math.floor(groups.size / ADS.length));
  const book = [...groups].map(([letter, list], g) => {
    const id = letter === "#" ? "l-num" : `l-${letter}`;
    const block = `<section class="letter" aria-labelledby="${id}"><h3 id="${id}">${letter}</h3><ul>${list.map((l) => entry(l, n++)).join("\n")}</ul></section>`;
    return g % step === step - 1 && shown < ADS.length ? `${block}\n${ad(ADS[shown++])}` : block;
  });
  const thumbs = [..."abcdefghijklmnopqrstuvwxyz", ...(groups.has("#") ? ["#"] : [])].map((c) => groups.has(c)
    ? `<a href="#${c === "#" ? "l-num" : `l-${c}`}">${c}</a>` : `<span aria-hidden="true">${c}</span>`).join("");
  return template.replace("{{LISTINGS}}", () => [...book, ...ADS.slice(shown).map(ad)].join("\n")).replace("{{THUMBS}}", () => thumbs);
}

export async function buildDirectory(root, dist) {
  const template = await readFile(path.join(root, "src/directory.template.html"), "utf8");
  const data = JSON.parse(await readFile(path.join(root, "data/directory.json"), "utf8"));
  await mkdir(path.join(dist, "directory"), { recursive: true });
  await writeFile(path.join(dist, "directory/index.html"), renderDirectory(template, data));
}
