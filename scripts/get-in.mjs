// /get-in/: the optimistic companion to /exits/, covering five ways to participate
// in modern alternative markets with whole Office Nouns only (zero standalone noggles).
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { paths, staffData } from "./new-starters.mjs";
import { SAMPLE_SLIP, buildSlip } from "../public/get-in/rules.js";

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = (on, options = { month: "short", day: "numeric", year: "numeric" }) =>
  new Date(`${on}T12:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

export const noun = (staff, n, cls = "noun") =>
  `<svg class="${cls}" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${paths(staff, n)}</svg>`;

const OPEN_DOOR = `<svg class="open-mark" viewBox="0 0 34 20" aria-hidden="true"><path d="M2 18H10M24 18H32"/><path class="arc" d="M10 18A14 14 0 0 1 24 4"/><path d="M24 18V4"/></svg>`;

export function check(data) {
  const bad = (why) => { throw new Error(`get-in: ${why}`); };
  const words = (v, where) => { if (typeof v !== "string" || !v.trim()) bad(`${where} is empty`); };
  const wholeNoun = (n, where) => {
    if (!n || typeof n !== "object") bad(`${where} needs a whole Noun`);
    for (const part of ["head", "body", "glasses"]) words(n[part], `${where}.${part}`);
  };
  if (!DAY.test(data?.checked) || !Number.isFinite(Date.parse(data.checked)) || new Date(data.checked).toISOString().slice(0, 10) !== data.checked) {
    bad("needs the day it was checked");
  }
  wholeNoun(data.host, "host");
  wholeNoun(data.owl, "owl");
  if (!Array.isArray(data.filters) || data.filters.length < 2) bad("needs filters");
  const filterIds = new Set(data.filters.map((f) => f.id));
  if (!filterIds.has("all")) bad("filters need an all option");

  if (!Array.isArray(data.doors) || data.doors.length !== 5) bad("needs five doors");
  const slugs = new Set();
  for (const d of data.doors) {
    if (!/^[a-z0-9-]+$/.test(d.slug) || slugs.has(d.slug)) bad(`door ${d.slug}: needs its own plain slug`);
    slugs.add(d.slug);
    wholeNoun(d.noun, `door ${d.slug}.noun`);
    for (const k of ["name", "venue", "entry", "bring", "short", "what", "start", "build", "upside", "watch"]) {
      words(d[k], `door ${d.slug}.${k}`);
    }
    if (!Array.isArray(d.tags) || !d.tags.length || d.tags.some((t) => !filterIds.has(t))) {
      bad(`door ${d.slug}: invalid tags`);
    }
    words(d.cta?.label, `door ${d.slug}.cta.label`);
    if (!/^https:\/\/[^\s"<>]+$/.test(d.cta?.url ?? "")) bad(`door ${d.slug}.cta.url needs https`);
  }

  if (!Array.isArray(data.kentoCards) || data.kentoCards.length !== 5) bad("needs five Kento cards");
  for (const c of data.kentoCards) {
    for (const k of ["id", "name", "rank", "img", "alt"]) words(c[k], `kento card ${c.id ?? "?"}.${k}`);
    if (!/^cards\/[a-z0-9-]+\.webp$/.test(c.img)) bad(`kento card ${c.id}: img must be local cards/*.webp`);
  }

  if (!Array.isArray(data.scoutClub) || data.scoutClub.length !== 5) bad("needs five scout club items");
  for (const p of data.scoutClub) { words(p.title, "scoutClub.title"); words(p.say, "scoutClub.say"); }
  if (!Array.isArray(data.checks) || data.checks.length !== 4) bad("needs four risk checks");
  for (const c of data.checks) { words(c.title, "checks.title"); words(c.say, "checks.say"); }

  if (!Array.isArray(data.sources) || !data.sources.length) bad("needs sources");
  const ids = new Set(), urls = new Set();
  for (const s of data.sources) {
    if (!/^[a-z0-9-]+$/.test(s.id) || ids.has(s.id)) bad(`source ${s.id}: needs its own plain id`);
    ids.add(s.id);
    if (urls.has(s.url)) bad(`duplicate source URL: ${s.url}`);
    urls.add(s.url);
    words(s.name, `source ${s.id}.name`);
    if (!/^https:\/\/[^\s"<>]+$/.test(s.url)) bad(`source ${s.id}: needs an https link`);
  }
  return data;
}

export function cite(html, sources) {
  const order = [], by = new Map(sources.map((s) => [s.id, s]));
  const body = html.replace(/\s*\[\[([a-z0-9-]+)\]\]/g, (_, id) => {
    if (!by.has(id)) throw new Error(`get-in: nothing's listed for [[${id}]]`);
    if (!order.includes(id)) order.push(id);
    const n = order.indexOf(id) + 1;
    return ` <a class="n" href="#s${n}" aria-label="source ${n}">${n}</a>`;
  });
  const spare = sources.filter((s) => !order.includes(s.id)).map((s) => s.id);
  if (spare.length) throw new Error(`get-in: listed but never used: ${spare.join(", ")}`);
  const list = order.map((id, i) => {
    const s = by.get(id);
    return `<li id="s${i + 1}"><a href="${esc(s.url)}" rel="noopener">${esc(s.name)}</a>${s.note ? `. ${esc(s.note)}` : ""}</li>`;
  }).join("\n");
  return { body, list, order };
}

const bare = (s) => String(s).replace(/\s*\[\[[a-z0-9-]+\]\]/g, "");

function renderFilters(data) {
  return data.filters.map((f, i) =>
    `<button type="button" data-filter="${esc(f.id)}" aria-pressed="${i === 0 ? "true" : "false"}">${esc(f.label)}</button>`
  ).join("");
}

function renderDoors(staff, data) {
  return data.doors.map((d, i) =>
    `<li class="door-cell${i === 0 ? " on" : ""}" data-door="${esc(d.slug)}"><a href="#${esc(d.slug)}">${noun(staff, d.noun)}<b>${esc(d.name)}</b><span class="entry">${esc(d.entry)}</span><span class="bring">${esc(d.bring)}</span>${OPEN_DOOR}</a></li>`
  ).join("\n");
}

function renderKentoCards(data) {
  return data.kentoCards.map((c) =>
    `<button type="button" class="kcard" data-rank="${esc(c.rank)}" data-name="${esc(c.name)}" disabled><span class="sleeve"><img src="${esc(c.img)}" width="344" height="480" alt="${esc(c.alt)}" loading="lazy"></span><span class="title">${esc(c.name)}</span><span class="rarity">${esc(c.rank)}</span><span class="flag"></span></button>`
  ).join("\n");
}

function extraLinks(slug) {
  if (slug === "kento") return ' · <a href="#two-calls">Try the five-card pick</a> · <a href="/by/spogelsesmaskinen/">Spøgelsesmaskinen on our wall</a>';
  if (slug === "genuary") return ' · <a href="/genuary/">31 prompts calendar</a> · <a href="/wallet/">Your first Tezos wallet</a>';
  if (slug === "curation") return ' · <a href="/by/">Artists on our walls</a>';
  if (slug === "x402") return ' · <a href="/loom/x402/">Try the Office Noun Receipt Desk</a>';
  return "";
}

function renderCards(staff, data) {
  const row = (k, v) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`;
  return data.doors.map((d) => `<details open id="${esc(d.slug)}" class="card">
<summary>${noun(staff, d.noun)}<h3>${esc(d.name)}</h3><span class="kind">${esc(d.venue)}</span><b class="tag">${esc(d.entry)}</b></summary>
<p class="what">${esc(d.what)}</p>
<dl>${row("How to start", d.start)}${row("What you build or earn", d.build)}${row("The optimistic case", d.upside)}</dl>
<p class="late"><b>Keep in mind</b> ${esc(d.watch)}</p>
<p class="related"><a href="${esc(d.cta.url)}" rel="noopener">${esc(d.cta.label)}</a>${extraLinks(d.slug)}</p>
</details>`).join("\n");
}

export function words(data) {
  return JSON.stringify({
    doors: data.doors.map((d) => ({
      slug: d.slug,
      name: d.name,
      venue: d.venue,
      entry: d.entry,
      short: bare(d.short),
      tags: d.tags
    }))
  }).replaceAll("<", "\\u003c");
}

export function open(data) {
  return {
    page: "https://officenoun.xyz/get-in/",
    companion: "https://officenoun.xyz/exits/",
    checked: data.checked,
    note: "Forward-looking participation guide. Speculative opportunities; not investment, tax or legal advice. Whole Office Nouns only.",
    doors: data.doors.map((d) => ({
      slug: d.slug,
      name: d.name,
      venue: d.venue,
      entry: d.entry,
      bring: d.bring,
      tags: d.tags,
      short: bare(d.short),
      what: bare(d.what),
      start: bare(d.start),
      build: bare(d.build),
      upside: bare(d.upside),
      watch: bare(d.watch),
      url: d.cta.url,
      sources: [...new Set(Array.from(JSON.stringify(d).matchAll(/\[\[([a-z0-9-]+)\]\]/g), (m) => m[1]))]
    })),
    kentoCards: data.kentoCards,
    scoutClub: data.scoutClub,
    sources: data.sources
  };
}

export function renderGetIn(template, data, staff) {
  check(data);
  const slip = buildSlip(SAMPLE_SLIP);
  const slots = {
    CHECKED: day(data.checked),
    HOSTNOUN: noun(staff, data.host, "noun brand-noun"),
    OWLNOUN: noun(staff, data.owl),
    FILTERS: renderFilters(data),
    DOORS: renderDoors(staff, data),
    KENTOCARDS: renderKentoCards(data),
    CARDS: renderCards(staff, data),
    PILLARS: data.scoutClub.map((p) => `<li><b>${esc(p.title)}</b>${esc(p.say)}</li>`).join("\n"),
    CHECKS: data.checks.map((c) => `<li><b>${esc(c.title)}</b>${esc(c.say)}</li>`).join("\n"),
    SLIPTRACK: esc(slip.trackLabel),
    SLIPSUBJECT: esc(slip.subject),
    SLIPCALL: esc(slip.call),
    SLIPHORIZON: esc(slip.horizonLabel),
    SLIPCONF: String(slip.confidence),
    SLIPDATED: esc(slip.dated),
    WORDS: words(data)
  };
  const filled = template.replace(/\{\{([A-Z]+)\}\}/g, (all, name) => {
    if (name === "SOURCES") return all;
    if (!Object.hasOwn(slots, name)) throw new Error(`get-in: nothing to put in ${all}`);
    return String(slots[name]);
  });
  const { body, list } = cite(filled, data.sources);
  const html = body.replace("{{SOURCES}}", () => list);
  if (/\{\{|\[\[[a-z]|stand-in|undefined|NaN/.test(html)) throw new Error("get-in: unfinished page");
  return html;
}

export async function buildGetIn(root, dist) {
  const [template, json, billion] = await Promise.all([
    "src/get-in.template.html",
    "data/get-in.json",
    "public/billion/data.js"
  ].map((f) => readFile(path.join(root, f), "utf8")));
  const data = JSON.parse(json);
  await mkdir(path.join(dist, "get-in"), { recursive: true });
  await writeFile(path.join(dist, "get-in/index.html"), renderGetIn(template, data, staffData(billion)));
  await writeFile(path.join(dist, "get-in/entries.json"), JSON.stringify(open(data), null, 2) + "\n");
}
