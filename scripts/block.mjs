// /block/, new on the block. Every place we run is a block on the 1917 map of El Segundo, with what's opening there and who's next door.
//   node scripts/block.mjs     says what's in it, and what's getting old
// The words are in data/block.json and the page is public/block/index.html. This fills one in from the other at build time.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { paths, staffData } from "./new-starters.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const MONTHS = "january february march april may june july august september october november december".split(" ");

/* the day it is in El Segundo, yyyy-mm-dd */
export const day = (ms) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
const between = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const opened = (t) => t.opens ? day(Date.parse(t.opens)) : t.date;
export const soon = (t, now) => Boolean(t.opens) && now < Date.parse(t.opens);

/* the map colors its buildings by what they're made of. ours go by how new they are */
export function wash(t, now) {
  if (soon(t, now)) return "soon";
  const ago = between(opened(t), day(now));
  return ago < 7 ? "new" : ago < 31 ? "month" : "here";
}
export function when(t, now) {
  const on = opened(t), today = day(now), [y, m, d] = on.split("-").map(Number), date = `${MONTHS[m - 1]} ${d}`;
  if (soon(t, now)) {
    const h = Number(new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", hourCycle: "h23" }).format(Date.parse(t.opens)));
    return `opens ${date}${h === 0 ? "" : h === 12 ? ", noon" : `, ${h % 12}${h < 12 ? "am" : "pm"}`}`;
  }
  const ago = between(on, today);
  return ago === 0 ? "today" : ago === 1 ? "yesterday" : y === Number(today.slice(0, 4)) || ago < 200 ? date : `${date}, ${y}`;
}

/* what's coming first, soonest at the front, then the newest */
export const things = (b, now) => [...b.things].sort((x, y) => (soon(y, now) - soon(x, now)) || (soon(x, now) ? x.opens.localeCompare(y.opens) : opened(y).localeCompare(opened(x))));
const newest = (b, now) => [b.since, ...b.things.filter((t) => !soon(t, now)).map(opened)].filter(Boolean).sort().pop() ?? "";
/* the block with the newest thing goes on top. ties stay in the order they're written */
export const stack = (data, now) => data.blocks.map((b, i) => ({ b, i, at: newest(b, now) })).sort((x, y) => y.at.localeCompare(x.at) || x.i - y.i).map(({ b }) => b);

/* every block's fingerprint is worked out from what's in it and the fingerprint of the one under it. block.js does the same sum from the page */
export const BOTTOM = "el segundo, february 1917, population 300";
export const recipe = (b, under) => [under, b.id, b.url, ...b.things.map((t) => `${t.name} ${t.url}`)].join("\n");
export const fingerprint = (s) => createHash("sha256").update(s).digest("hex");
export function chain(data, now) {
  const up = [...stack(data, now)].reverse(); let under = BOTTOM;
  return up.map((b, i) => { const block = { ...b, things: things(b, now) }, print = fingerprint(recipe(block, under)), out = { n: i + 1, print, under, block }; under = print; return out; }).reverse();
}

const noun = (id, cls = "") => `<svg class="noun${cls ? " " + cls : ""}" viewBox="0 0 32 32" aria-hidden="true"><use href="#n-${id}"/></svg>`;
export const cast = (data, staff) => `<svg class="cast" aria-hidden="true">${[...data.blocks, ...data.crew].map((b) => `<symbol id="n-${b.id}" viewBox="0 0 32 32">${paths(staff, b.noun)}</symbol>`).join("")}</svg>`;

/* one lot on the plan for every place, colored by the newest thing in it */
const best = (b, now) => ["new", "month", "soon", "here"].find((w) => b.things.some((t) => wash(t, now) === w)) ?? "here";
export const plan = (links, now) => links.map(({ block: b }) => `<li class="${best(b, now)}"><a href="#${b.id}">${noun(b.id)}<span>${esc(b.short ?? b.name)}</span></a></li>`).join("\n");

const thing = (t, now, who = "") => {
  const w = wash(t, now);
  const held = t.hold && w === "soon";
  return `<li class="${w}" data-date="${esc(t.date)}"${t.opens ? ` data-opens="${esc(t.opens)}"` : ""}><a ${held ? "data-held" : "href"}="${esc(t.url)}">${who}<b>${esc(t.name)}</b><span>${esc(t.say)}</span><time datetime="${esc(t.opens ?? t.date)}">${esc(when(t, now))}</time></a></li>`;
};
/* everything that isn't open yet, soonest first, whoever it belongs to */
export const coming = (data, now) => data.blocks.flatMap((b) => b.things.filter((t) => soon(t, now)).map((t) => ({ b, t }))).sort((x, y) => x.t.opens.localeCompare(y.t.opens));

export function blocks(data, now) {
  const by = new Map(data.blocks.map((b) => [b.id, b]));
  return chain(data, now).map(({ n, print, under, block: b }) => {
    const host = b.url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "");
    const quiet = !b.things.some((t) => wash(t, now) !== "here"), last = [b.since, ...b.things.map(opened)].filter(Boolean).sort().pop();
    return `<article class="block${quiet ? " quiet" : ""}" id="${b.id}" data-n="${n}" data-url="${esc(b.url)}" data-print="${print}" aria-labelledby="h-${b.id}">
<a class="sign" href="${esc(b.url)}"><div class="map"><img src="map/${b.id}.webp" width="${b.map.w}" height="${b.map.h}" alt="" loading="lazy" decoding="async">${noun(b.id)}</div>
<div class="says"><h2 id="h-${b.id}">${esc(b.name)}</h2><p class="line">${esc(b.line)}</p><p class="host">${esc(host)}</p></div></a>
<p class="was">in 1917 this was ${esc(b.map.was)}.${quiet && last ? ` nothing new since ${esc(when({ date: last }, now))}.` : ""}</p>
<div class="run">${b.things.length ? `<ul class="things">${b.things.map((t) => thing(t, now)).join("\n")}</ul>` : ""}
<h3>next door</h3><ul class="next">${b.next.slice(0, quiet ? 2 : 3).map((s) => `<li><a href="#${s.id}">${noun(s.id)}<span><b>${esc(by.get(s.id).name)}</b> ${esc(s.why)}</span></a></li>`).join("\n")}</ul></div>
<p class="print">block ${n}<span>${print.slice(0, 8)}</span>sits on<span>${n === 1 ? "the map" : under.slice(0, 8)}</span><a href="#plan">back up</a></p>
</article>`;
  }).join("\n");
}

export function check(data) {
  const ids = new Set(data.blocks.map((b) => b.id)), bad = (why) => { throw new Error(`data/block.json: ${why}`); }, str = (s) => typeof s === "string" && s.trim() === s && s.length > 0;
  if (ids.size !== data.blocks.length) bad("the same block twice");
  for (const b of data.blocks) {
    for (const k of ["id", "name", "url", "line"]) if (!str(b[k])) bad(`${b.id} has no ${k}`);
    if (!/^https:\/\/\S+$/.test(b.url)) bad(`${b.id} isn't https`);
    if (!Array.isArray(b.things) || !Array.isArray(b.next) || !b.next.length) bad(`${b.id} wants things and somebody next door`);
    for (const t of b.things) {
      if (!str(t.name) || !str(t.say) || !/^https:\/\/\S+$/.test(t.url ?? "")) bad(`something at ${b.id} is missing its name, its line or its address`);
      if (!/^\d{4}-\d\d-\d\d$/.test(t.date ?? "")) bad(`${t.name} has no date`);
      if (t.opens && (Number.isNaN(Date.parse(t.opens)) || !/(Z|[+-]\d\d:\d\d)$/.test(t.opens))) bad(`${t.name} opens at an odd time`);
    }
    if (new Set(b.things.map((t) => t.url)).size !== b.things.length) bad(`${b.id} has the same address twice`);
    for (const s of b.next) if (!ids.has(s.id) || s.id === b.id || !str(s.why)) bad(`${b.id} has a neighbor who isn't there: ${s.id}`);
  }
  return data;
}

export function fill(page, data, staff, now = Date.now()) {
  check(data); const links = chain(data, now), count = data.blocks.reduce((n, b) => n + b.things.length, 0), next = coming(data, now);
  const put = { cast: cast(data, staff), plan: plan(links, now), blocks: blocks(data, now), places: String(data.blocks.length), count: String(count), bottom: BOTTOM,
    soon: next.length ? `<section class="coming" aria-labelledby="soon"><h2 id="soon">${noun("builder")}to be built here</h2><ul class="things">${next.map(({ b, t }) => thing(t, now, noun(b.id))).join("\n")}</ul></section>` : "" };
  return page.replace(/<!--(\w+)-->/g, (all, k) => put[k] ?? all);
}

/* the same thing for machines, and for any of our other sites that wants to show its neighbors */
export function feed(data, siteUrl, now = Date.now()) {
  return { name: "New on the block", url: `${siteUrl}/block/`, embed: `${siteUrl}/block/embed.js`, about: "Everything we're opening, at every place we run. Each block is a site. Its fingerprint is the sha-256 of these lines, joined by line breaks: the fingerprint under it, its id, its url, then one line for each thing (name, a space, url).",
    register: data.register, checked: data.checked, bottom: BOTTOM, license: "CC0",
    blocks: chain(data, now).map(({ n, print, under, block: b }) => ({ block: n, id: b.id, name: b.name, url: b.url, line: b.line, ...(b.since ? { since: b.since } : {}), page: `${siteUrl}/block/#${b.id}`, things: b.things.map((t) => ({ name: t.name, url: t.url, say: t.say, ...(t.opens ? { opens: t.opens } : { opened: t.date }), ...(t.hold && soon(t, now) ? { held: true } : {}) })), next_door: b.next.map((s) => ({ id: s.id, why: s.why, page: `${siteUrl}/block/#${s.id}` })), fingerprint: print, under })) };
}

export async function buildBlock(root, distDir, siteUrl, now = Date.now()) {
  const dir = path.join(distDir, "block"), file = path.join(dir, "index.html");
  const data = JSON.parse(await readFile(path.join(root, "data/block.json"), "utf8"));
  const staff = staffData(await readFile(path.join(root, "public/billion/data.js"), "utf8"));
  await writeFile(file, fill(await readFile(file, "utf8"), data, staff, now));
  await writeFile(path.join(dir, "chain.json"), JSON.stringify(feed(data, siteUrl, now), null, 1) + "\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = check(JSON.parse(await readFile(path.join(ROOT, "data/block.json"), "utf8"))), now = Date.now(), tally = {};
  for (const { n, block: b } of chain(data, now)) {
    console.log(`${String(n).padStart(2)}  ${b.name}  ${b.url}`);
    for (const t of b.things) { const w = wash(t, now); tally[w] = (tally[w] ?? 0) + 1; console.log(`      ${w.padEnd(5)} ${when(t, now).padEnd(24)} ${t.name}`); }
  }
  console.log(`\n${data.blocks.length} places. ${Object.entries(tally).map(([k, v]) => `${v} ${k}`).join(", ")}. last checked ${data.checked}.`);
}
