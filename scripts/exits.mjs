// /exits/: a floor plan of the newer places to put money, with the way out of each one marked.
// The rooms, doors and sources are in data/exits.json, the words are in src/exits.template.html, and the sums are in public/exits/rules.js.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { paths, staffData } from "./new-starters.mjs";
import { START, dollars, money, pack, pct, round, roundToCent, snapshot, until, walk, tally, receipt } from "../public/exits/rules.js";

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = (on, options = { month: "long", day: "numeric", year: "numeric" }) => new Date(`${on}T12:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

/* ---- the drawing ---- */
/* A doorway is 100 across and lies along the wall, from -50 to 50. The room is above it and the hall is below. The page turns it round to suit the wall it's in. */
const DOOR = {
  revolving: `<circle class="ring" r="50"/><g class="turn"><path class="leaf" d="M-47 0H47M0-47V47"/></g>`,
  door: `<path class="swing" d="M-50-50A50 50 0 0 1 0 0A50 50 0 0 1 50-50"/><path class="leaf" d="M-50 0V-50M50 0V-50"/>`,
  sliding: `<path class="leaf" d="M-50-7H8M-8 7H50"/>`,
  locked: `<path class="bar" d="M-50 0H50"/><path class="leaf" d="M-50-9H50"/>`,
  window: `<path class="leaf" d="M-50-6H50M-50 6H50M-50-6V6M50-6V6"/>`,
  clock: `<path class="swing" d="M-50-50A50 50 0 0 1 0 0A50 50 0 0 1 50-50"/><path class="leaf" d="M-50 0V-50M50 0V-50"/><circle class="face" cy="-31" r="15"/><path class="hand" d="M0-31V-41M0-31H7"/>`,
};
export const doorway = (kind, stays, wall = "") => `<svg class="way" data-door="${kind}" viewBox="-50 -50 100 100" aria-hidden="true">${wall}<path class="gap" d="M-50 0H50"/>${DOOR[kind]}${stays == null ? "" : `<path class="stays" d="M-50 0h${stays.toFixed(2)}"/>`}</svg>`;
export const noun = (staff, n) => `<svg class="noun" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${paths(staff, n)}</svg>`;

/* ---- is it all there ---- */
export function check(data) {
  const bad = (why) => { throw new Error(`exits: ${why}`); };
  const words = (v, where) => { if (typeof v !== "string" || !v.trim()) bad(`${where} is empty`); };
  if (!DAY.test(data?.checked) || !Number.isFinite(Date.parse(data.checked)) || new Date(data.checked).toISOString().slice(0, 10) !== data.checked) bad("needs the day it was checked");
  const { machine, trips, observed, source } = data.rips ?? {};
  if (!machine || machine.code !== "pokemon_100" || !machine.name?.trim() || machine.price !== START || machine.contains !== 1 || machine.fixedEv !== false ||
      !Number.isFinite(machine.ev) || !machine.odds || !machine.tierRanges ||
      !(machine.instantBuyback > 0 && machine.instantBuyback < 100) || trips !== 20 ||
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(observed) || !Number.isFinite(Date.parse(observed)) || !observed.startsWith(data.checked) || source !== "cc-feed") bad("invalid pack snapshot");
  const tiers = Object.keys(machine.odds);
  if (tiers.join(",") !== "common,uncommon,rare,epic" || tiers.some(key => {
    const band = machine.tierRanges[key];
    return !band || !Number.isFinite(band.start) || !Number.isFinite(band.end) || band.start < 0 || band.start >= band.end ||
      !Number.isFinite(machine.odds[key]) || machine.odds[key] <= 0 ||
      machine.odds[key] !== Math.round(machine.odds[key] * 1e8) / 1e8;
  })) bad("invalid pack tiers");
  const example = snapshot(machine), result = pack(example);
  if (!result || result.behind !== example.lines[0].chance / 100 || result.possible <= result.behind ||
      example.lines[0].high >= result.threshold || example.lines[1].worth >= result.threshold || example.lines[1].high < result.threshold)
    bad("pack odds or loss bounds changed, review the example");
  if (!Array.isArray(data.wings) || data.wings.length !== 4) bad("needs four wings");
  const half = data.wings[0].rooms.length + data.wings[1].rooms.length;
  if (half !== data.wings[2].rooms.length + data.wings[3].rooms.length) bad("the two sides of the hall have to match");
  if (data.wings.some(w => w.rooms.length !== 3)) bad("the plan needs three rooms in each wing");
  const slugs = new Set(), ids = new Set(), urls = new Set();
  for (const s of data.sources) {
    if (!/^[a-z0-9-]+$/.test(s.id) || ids.has(s.id)) bad(`source ${s.id}: needs its own plain id`);
    ids.add(s.id);
    if (urls.has(s.url)) bad("duplicate source URL");
    urls.add(s.url);
    words(s.name, `source ${s.id}: name`);
    if (!/^https:\/\/[^\s"<>]+$/.test(s.url)) bad(`source ${s.id}: needs an https link`);
  }
  if (!ids.has(source)) bad("no pack source");
  for (const [kind, d] of Object.entries(data.doors)) { if (!DOOR[kind]) bad(`there's no ${kind} door`); words(d.name, `door ${kind}: name`); words(d.say, `door ${kind}: say`); }
  for (const w of data.wings) {
    words(w.name, "a wing's name");
    for (const r of w.rooms) {
      const at = `room ${r.slug}`;
      if (!/^[a-z0-9-]+$/.test(r.slug) || slugs.has(r.slug)) bad(`${at}: needs its own plain slug`);
      slugs.add(r.slug);
      if (!data.doors[r.door]) bad(`${at}: what kind of door is ${r.door}`);
      for (const k of ["name", "what", "own", "buyer", "price", "late"]) words(r[k], `${at}: ${k}`);
      for (const k of ["short", "say"]) { words(r.soon?.[k], `${at}: soon.${k}`); words(r.watch?.[k], `${at}: watch.${k}`); }
      words(r.take?.where, `${at}: take.where`); words(r.take?.say, `${at}: take.say`);
      if (r.fee === null) words(r.take.short, `${at}: a room with no number has to say why, in take.short`);
      else if (r.fee.contract !== undefined) {
        if (r.fee.contract !== 0.5 || r.fee.takerRate !== 0.07) bad("check the contract fee example");
      } else {
        for (const c of [...(r.fee.buy ? [r.fee.buy] : []), ...(r.fee.sell ?? [])]) {
          if (!Array.isArray(c) || c.length < 2 || c.length > (c === r.fee.buy ? 2 : 3) ||
              !c.every(n => Number.isFinite(n) && n >= 0) || c[0] > 100) bad(`${at}: a charge is [percent, dollars] or [percent, dollars, at least]`);
        }
        if (r.fee.smallOrder && (r.fee.smallOrder.through !== 10 || r.fee.smallOrder.flat !== 0.3)) bad("check the small order fee");
        if (!walk(r.fee, START).stays) bad(`${at}: missing fee`);
      }
    }
  }
  return data;
}

/* ---- the rooms ---- */
function cell(staff, r, at) {
  const gone = r.fee ? walk(r.fee, START) : null;
  return `<li class="room" style="--p:${at.phone};--d:${at.desk}" data-room="${r.slug}" data-door="${r.door}"><a href="#${r.slug}"><i class="who">${noun(staff, r.noun)}</i><b>${esc(r.name)}</b><span class="out${gone ? "" : " why"}">${gone ? dollars(gone.out) : esc(r.take.short)}</span><span class="soon" hidden>${esc(r.soon.short)}</span><span class="watch" hidden>${esc(r.watch.short)}</span></a>${doorway(r.door, gone ? gone.stays : null)}</li>`;
}
export function plan(staff, data) {
  return data.wings.map((w, i) => {
    const right = i % 2, low = i > 1, along = right ? data.wings[i - 1].rooms.length : 0, above = low ? 2 + Math.max(data.wings[0].rooms.length, data.wings[1].rooms.length) : 1;
    return `<div class="wing${right ? " right" : ""}${low ? " low" : ""}" style="--span:${w.rooms.length};--from:${along + 1};--row:${above}"><p id="wing-${i + 1}">${esc(w.name)}</p><ul role="list" aria-labelledby="wing-${i + 1}">
${w.rooms.map((r, k) => cell(staff, r, { phone: above + 1 + k, desk: along + 1 + k })).join("\n")}
</ul></div>`;
  }).join("\n");
}
/* what each kind of door means. only the ones that are on the plan */
export function legend(data) {
  const used = new Set(data.wings.flatMap((w) => w.rooms.map((r) => r.door)));
  return Object.entries(data.doors).filter(([kind]) => used.has(kind)).map(([kind, d]) => `<li>${doorway(kind, kind === "locked" ? null : 14, '<path class="wall" d="M-78 0H78"/>')}<p><b>${esc(d.name)}.</b> ${esc(d.say)}</p></li>`).join("\n");
}
export function card(staff, data, r) {
  const gone = r.fee ? walk(r.fee, START) : null, row = (k, v) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`;
  return `<details open id="${r.slug}" class="card">
<summary>${noun(staff, r.noun)}<h4>${esc(r.name)}</h4><span class="kind">${esc(data.doors[r.door].name)}</span><b class="tag">${gone ? dollars(gone.out) : esc(r.take.short)}</b></summary>
<p class="what">${esc(r.what)}</p>
<p class="gone">${gone ? `<strong>${money(gone.out)}</strong> left of <span class="budget">${dollars(START)}</span>, ${esc(r.take.where)}. ` : `<strong>${esc(r.take.short)}</strong> ${esc(r.take.where)}. `}${esc(r.take.say)}</p>
<dl>${row("What you own", r.own)}${row("Who buys it from you", `${r.buyer} ${r.soon.say}`)}${row("Who says what it’s worth", r.price)}${row("Who’s watching", r.watch.say)}</dl>
<p class="late"><b>Worth checking</b> ${esc(r.late)}</p>
${r.slug === "rips" ? '<p class="related"><a href="#reader">Check the odds on a pack</a> · <a href="#law">The legal question</a></p>' : ""}
</details>`;
}
export const cards = (staff, data) => data.wings.map((w) => `<section class="set"><h3>${esc(w.name)}</h3><p>${esc(w.say)}</p><div class="cards">
${w.rooms.map((r) => card(staff, data, r)).join("\n")}
</div></section>`).join("\n");

/* Initial values remain usable in a reader or with scripts disabled. */
function packSlots({ machine, observed, trips }) {
  const sample = snapshot(machine), result = pack(sample), back = sample.buyback / 100;
  const rows = round(back, START, trips), initial = rows[9];
  const bands = Object.entries(machine.odds).map(([key, chance]) => {
    const { start, end } = machine.tierRanges[key];
    const units = n => money(n * back).slice(1);
    return `<tr><th scope="row">${pct(chance)}</th><td>${money(start)}–${money(end)}</td><td>${units(start)}–${units(end)}</td></tr>`;
  });
  return {
    OBSERVED: esc(new Date(observed).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles", timeZoneName: "short" })),
    PACKNAME: esc(machine.name), PACKPRICE: money(sample.price), BUYBACK: pct(back),
    MEAN: money(sample.mean), AVERAGE: money(result.dollars).slice(1) + " USDC", USDC: money(result.dollars).slice(1),
    THRESHOLD: money(result.threshold), BEHIND: pct(result.behind), POSSIBLE: pct(result.possible), BANDS: bands.join(""),
    ODDSBAR: sample.lines.map(l => `<i style="flex:${l.chance}"></i>`).join(""),
    TRIPS: [{ trip: 0, left: START }, ...rows].map(r => `<li class="done" style="--left:${(r.left / START * 100).toFixed(2)}"><span class="sr">${r.trip} packs, ${money(r.left)} left</span><i class="stayed"></i><i class="kept"></i></li>`).join(""),
    TAPE: receipt(rows.slice(0, 10)).map(([label, amount]) => `<li><span>${label}</span><span>${amount}</span></li>`).join(""),
    TAPESUM: money(initial.spent), TALLY: tally(initial), BACK: String(back), HALFGONE: until(back, 0.5)
  };
}

/* ---- where it came from ---- */
/* [[id]] anywhere in the words turns into a little number, in the order they turn up. Every source has to be used and every mark has to have a source. */
export function cite(html, sources) {
  const order = [], by = new Map(sources.map((s) => [s.id, s]));
  const body = html.replace(/\s*\[\[([a-z0-9-]+)\]\]/g, (_, id) => {
    if (!by.has(id)) throw new Error(`exits: nothing's listed for [[${id}]]`);
    if (!order.includes(id)) order.push(id);
    const n = order.indexOf(id) + 1;
    return ` <a class="n" href="#s${n}" aria-label="source ${n}">${n}</a>`;
  });
  const spare = sources.filter((s) => !order.includes(s.id)).map((s) => s.id);
  if (spare.length) throw new Error(`exits: listed but never used: ${spare.join(", ")}`);
  const list = order.map((id, i) => { const s = by.get(id); return `<li id="s${i + 1}"><a href="${esc(s.url)}" rel="noopener">${esc(s.name)}</a>${s.note ? `. ${esc(s.note)}` : ""}</li>`; }).join("\n");
  return { body, list, order };
}

/* what the page's own script needs to say about each room, without the source marks */
const bare = (s) => String(s).replace(/\s*\[\[[a-z0-9-]+\]\]/g, "");
export function words(data) {
  const rooms = Object.fromEntries(data.wings.flatMap(w => w.rooms.map(r => [r.slug, {
    name: r.name, fee: r.fee, where: bare(r.take.where), say: bare(r.take.say), soon: bare(r.soon.say),
    watch: bare(r.watch.say), short: bare(r.take.short ?? "")
  }])));
  return JSON.stringify({ rooms, sample: snapshot(data.rips.machine) }).replaceAll("<", "\\u003c");
}

export function renderExits(template, data, staff) {
  check(data);
  const slots = {
    ...packSlots(data.rips), WORDS: words(data), CHECKED: day(data.checked, { month: "short", day: "numeric", year: "numeric" }),
    UP: data.wings[0].rooms.length, DOWN: data.wings[2].rooms.length,
    HALF: data.wings[0].rooms.length + data.wings[1].rooms.length,
    PLAN: plan(staff, data), DOORS: legend(data), CARDS: cards(staff, data)
  };
  const filled = template.replace(/\{\{([A-Z]+)\}\}/g, (all, name) => {
    if (name === "SOURCES") return all;
    if (!Object.hasOwn(slots, name)) throw new Error(`exits: nothing to put in ${all}`);
    return String(slots[name]);
  });
  const { body, list } = cite(filled, data.sources);
  const html = body.replace("{{SOURCES}}", () => list);
  if (/\{\{|\[\[[a-z]|stand-in|undefined|NaN/.test(html)) throw new Error("exits: unfinished page");
  return html;
}

// Ship the exact input fields used, so a changing public listing cannot rewrite the example.
export function open(data) {
  const { machine, observed, source } = data.rips;
  const result = pack(snapshot(machine));
  return {
    page: "https://officenoun.xyz/exits/", checked: data.checked, budgetUSD: START,
    note: "US examples assuming an unchanged price and a buyer. Selected charges only, before tax, shipping, withdrawals and network costs. A null result has no comparable dollar figure. Fee arrays contain percent, flat USD and an optional minimum on the percentage. The binary contract rate is a fraction. Estimates only.",
    pack: { observed, source, machine, note: "Insured USD ranges exclude the end. Offers assume 1 USDC equals 1 USD. Loss means the unrounded offer is less than the pack price, before conversion costs. The two probabilities bound the loss chance across the published bands.",
      averageOfferUSDC: result.dollars, breakEvenInsuredUSD: result.threshold, lossProbability: [result.behind, result.possible] },
    rooms: data.wings.flatMap(w => w.rooms.map(r => ({
      slug: r.slug, name: r.name, wing: w.name, door: r.door, where: bare(r.take.where), fee: r.fee,
      left: r.fee ? roundToCent(walk(r.fee, START).out) : null,
      limitation: r.take.short ?? null, terms: bare(r.take.say), own: bare(r.own), buyer: bare(r.buyer),
      soon: bare(r.soon.say), valuation: bare(r.price), watching: bare(r.watch.say), check: bare(r.late),
      sources: [...new Set(Array.from(JSON.stringify(r).matchAll(/\[\[([a-z0-9-]+)\]\]/g), m => m[1]))]
    }))),
    sources: data.sources
  };
}

export async function buildExits(root, dist) {
  const [template, json, billion] = await Promise.all(["src/exits.template.html", "data/exits.json", "public/billion/data.js"].map((f) => readFile(path.join(root, f), "utf8")));
  const data = JSON.parse(json);
  await mkdir(path.join(dist, "exits"), { recursive: true });
  await writeFile(path.join(dist, "exits/index.html"), renderExits(template, data, staffData(billion)));
  await writeFile(path.join(dist, "exits/rooms.json"), JSON.stringify(open(data), null, 2) + "\n");
}
