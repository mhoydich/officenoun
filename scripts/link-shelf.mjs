// The links post in a longer answer: a handful of our own pages, across the projects, different each time.
//   node scripts/link-shelf.mjs                       five links
//   node scripts/link-shelf.mjs --about frogs --n 6   starts with what they were talking about
//   node scripts/link-shelf.mjs --first "while you're here."
// Give the item an id ending in -links and "allow_link": true. A post with links costs about 20 cents instead of one and a half.
// What's been used longest ago comes first: it reads the answers in data/replies.json (newest at the top).
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

/** X counts a link as 23, or its own length if we go by the longer one. */
export const size = (text) => text.split(/(\S+\.\S+)/).reduce((n, s, i) => n + (i % 2 ? Math.max(23, [...s].length) : [...s].length), 0);
export const holds = (text, url) => (text.match(/[\w.-]+\.\w+(?:\/[\w./-]*)?/g) ?? []).some((u) => u.replace(/\/$/, "") === url);

export function pick(links, texts, { about = "", n = 5, first = "", max = 280 } = {}) {
  const last = new Map(links.map((l) => [l.url, texts.findIndex((t) => holds(t, l.url))]));
  const age = (l) => (last.get(l.url) === -1 ? Infinity : last.get(l.url));
  const order = links.map((l, i) => ({ l, i })).sort((a, b) => (age(b.l) === age(a.l) ? a.i - b.i : age(b.l) - age(a.l))).map((x) => x.l);
  const line = (l) => `${l.say}: ${l.url}`, out = [], write = (ls) => [first, ls.map(line).join("\n")].filter(Boolean).join("\n\n");
  const add = (l) => { if (l && !out.includes(l) && out.length < n && size(write([...out, l])) <= max) out.push(l); };
  for (const l of order.filter((x) => about && x.about.includes(about)).slice(0, 2)) add(l);
  while (out.length < n) {
    const before = out.length, count = (l) => out.filter((o) => o.from === l.from).length;
    for (const l of [...order].sort((a, b) => count(a) - count(b))) { add(l); if (out.length > before) break; }
    if (out.length === before) break;
  }
  return { links: out, text: write(out) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (k) => { const i = process.argv.indexOf("--" + k); return i > 0 ? process.argv[i + 1] : undefined; };
  const load = async (f) => JSON.parse(await readFile(new URL("../data/" + f, import.meta.url), "utf8"));
  const { links } = await load("links.json"), { items } = await load("replies.json");
  console.log(pick(links, items.map((i) => i.text), { about: arg("about"), n: Number(arg("n") ?? 5), first: arg("first") }).text);
}
