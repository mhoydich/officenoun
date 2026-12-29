// /pathways/: global 2027 pathways for CS, PM and free-time contributors
// across India/APAC, South America, Europe/Africa and North America.
// Whole Office Nouns only (zero standalone noggles).
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { paths, staffData } from "./new-starters.mjs";
import { formatIntroNote } from "../public/pathways/rules.js";

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = (on, options = { month: "short", day: "numeric", year: "numeric" }) =>
  new Date(`${on}T12:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

export const noun = (staff, n, cls = "noun") =>
  `<svg class="${cls}" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${paths(staff, n)}</svg>`;

export function check(data) {
  const bad = (why) => { throw new Error(`pathways: ${why}`); };
  const words = (v, where) => { if (typeof v !== "string" || !v.trim()) bad(`${where} is empty`); };
  const wholeNoun = (n, where) => {
    if (!n || typeof n !== "object") bad(`${where} needs a whole Noun`);
    for (const part of ["head", "body", "glasses"]) words(n[part], `${where}.${part}`);
  };
  if (!DAY.test(data?.checked) || !Number.isFinite(Date.parse(data.checked)) || new Date(data.checked).toISOString().slice(0, 10) !== data.checked) {
    bad("needs the day it was checked");
  }
  wholeNoun(data.host, "host");
  wholeNoun(data.stampNoun, "stampNoun");

  if (!Array.isArray(data.tracks) || data.tracks.length !== 3) bad("needs three tracks");
  const trackIds = new Set();
  for (const t of data.tracks) {
    if (!/^[a-z0-9-]+$/.test(t.id) || trackIds.has(t.id)) bad(`track ${t.id}: needs plain id`);
    trackIds.add(t.id);
    wholeNoun(t.noun, `track ${t.id}.noun`);
    for (const k of ["name", "tagline", "days1", "days2", "days3"]) words(t[k], `track ${t.id}.${k}`);
  }

  if (!Array.isArray(data.regions) || data.regions.length !== 5) bad("needs five global regions");
  const regIds = new Set();
  for (const r of data.regions) {
    if (!/^[a-z0-9-]+$/.test(r.id) || regIds.has(r.id)) bad(`region ${r.id}: needs plain id`);
    regIds.add(r.id);
    for (const k of ["name", "tz", "overlap", "edge", "special", "compliance"]) words(r[k], `region ${r.id}.${k}`);
  }

  if (!Array.isArray(data.stacks) || data.stacks.length !== 4) bad("needs four stacks");
  for (const s of data.stacks) {
    for (const k of ["id", "name", "auth", "hosting", "data", "chain", "payments", "why"]) words(s[k], `stack ${s.id ?? "?"}.${k}`);
  }

  if (!Array.isArray(data.t3Rules) || data.t3Rules.length !== 5) bad("needs five T3 rules");
  for (const r of data.t3Rules) { words(r.title, "t3Rules.title"); words(r.say, "t3Rules.say"); }

  if (!Array.isArray(data.hobbies) || data.hobbies.length !== 6) bad("needs six hobby pathways");
  for (const h of data.hobbies) { words(h.id, "hobbies.id"); words(h.label, "hobbies.label"); words(h.idea, "hobbies.idea"); }

  if (!Array.isArray(data.scalePlaybook) || data.scalePlaybook.length !== 2) bad("needs two scale sides");
  for (const b of data.scalePlaybook) {
    words(b.side, "scalePlaybook.side");
    if (!Array.isArray(b.points) || !b.points.length) bad("scalePlaybook.points empty");
  }

  if (!Array.isArray(data.sources) || !data.sources.length) bad("needs sources");
  const ids = new Set(), urls = new Set();
  for (const s of data.sources) {
    if (!/^[a-z0-9-]+$/.test(s.id) || ids.has(s.id)) bad(`source ${s.id}: needs plain id`);
    ids.add(s.id);
    if (urls.has(s.url)) bad(`duplicate source URL: ${s.url}`);
    urls.add(s.url);
    words(s.name, `source ${s.id}.name`);
    if (!/^https:\/\/[^\s"<>]+$/.test(s.url)) bad(`source ${s.id}: needs https`);
  }
  return data;
}

export function cite(html, sources) {
  const order = [], by = new Map(sources.map((s) => [s.id, s]));
  const body = html.replace(/\s*\[\[([a-z0-9-]+)\]\]/g, (_, id) => {
    if (!by.has(id)) throw new Error(`pathways: nothing's listed for [[${id}]]`);
    if (!order.includes(id)) order.push(id);
    const n = order.indexOf(id) + 1;
    return ` <a class="n" href="#s${n}" aria-label="source ${n}">${n}</a>`;
  });
  const spare = sources.filter((s) => !order.includes(s.id)).map((s) => s.id);
  if (spare.length) throw new Error(`pathways: listed but never used: ${spare.join(", ")}`);
  const list = order.map((id, i) => {
    const s = by.get(id);
    return `<li id="s${i + 1}"><a href="${esc(s.url)}" rel="noopener">${esc(s.name)}</a>${s.note ? `. ${esc(s.note)}` : ""}</li>`;
  }).join("\n");
  return { body, list, order };
}

const bare = (s) => String(s).replace(/\s*\[\[[a-z0-9-]+\]\]/g, "");

export function words(data) {
  return JSON.stringify({
    tracks: data.tracks.map((t) => ({
      id: t.id, name: t.name, tagline: t.tagline,
      days1: bare(t.days1), days2: bare(t.days2), days3: bare(t.days3)
    })),
    regions: data.regions,
    stacks: data.stacks.map((s) => ({
      id: s.id, name: s.name, auth: bare(s.auth), hosting: bare(s.hosting),
      data: bare(s.data), chain: bare(s.chain), payments: bare(s.payments), why: bare(s.why)
    })),
    hobbies: data.hobbies
  }).replaceAll("<", "\\u003c");
}

export function open(data) {
  return {
    page: "https://officenoun.xyz/pathways/",
    companions: [
      "https://officenoun.xyz/interns/",
      "https://officenoun.xyz/nine-to-five/",
      "https://officenoun.xyz/get-in/",
      "https://officenoun.xyz/exits/"
    ],
    checked: data.checked,
    note: "Global 2027 pathways for CS, PM and free-time contributors across India/APAC, South America, Europe/Africa and North America. Whole Office Nouns only.",
    tracks: data.tracks.map((t) => ({
      id: t.id, name: t.name, tagline: t.tagline, days1: bare(t.days1), days2: bare(t.days2), days3: bare(t.days3)
    })),
    regions: data.regions,
    stacks: data.stacks.map((s) => ({
      id: s.id, name: s.name, auth: bare(s.auth), hosting: bare(s.hosting),
      data: bare(s.data), chain: bare(s.chain), payments: bare(s.payments), why: bare(s.why)
    })),
    t3Rules: data.t3Rules,
    hobbies: data.hobbies,
    scalePlaybook: data.scalePlaybook,
    sources: data.sources
  };
}

export function renderPathways(template, data, staff) {
  check(data);
  const lockNoun = { head: "lock", body: "grayscale-8", glasses: "square-honey" };
  const robotNoun = { head: "robot", body: "green", glasses: "square-orange" };
  const defaultIntro = formatIntroNote({ track: "cs", region: "india", hobby: "art" }, data.tracks, data.regions, data.hobbies);

  const staticTracks = data.tracks.map((t) =>
    `<article class="static-track" data-track-svg="${esc(t.id)}"><div class="st-head">${noun(staff, t.noun)}<div><h3>${esc(t.name)}</h3><p>${esc(t.tagline)}</p></div></div><p>${esc(t.days1)}</p><p>${esc(t.days2)}</p><p>${esc(t.days3)}</p></article>`
  ).join("\n") + `<ul class="static-regions">${data.regions.map((r) => `<li><b>${esc(r.name)} (${esc(r.tz)}):</b> ${esc(r.edge)} ${esc(r.special)}</li>`).join("\n")}</ul>`;

  const slots = {
    CHECKED: day(data.checked),
    HOSTNOUN: noun(staff, data.host, "noun brand-noun"),
    LOCKNOUN: noun(staff, lockNoun),
    ROBOTNOUN: noun(staff, robotNoun),
    STAMPNOUN: noun(staff, data.stampNoun),
    TRACKBUTTONS: data.tracks.map((t, i) => `<button type="button" data-track="${esc(t.id)}" aria-pressed="${i === 0 ? "true" : "false"}">${esc(t.name)}</button>`).join(""),
    REGIONBUTTONS: data.regions.map((r, i) => `<button type="button" data-region="${esc(r.id)}" aria-pressed="${i === 0 ? "true" : "false"}">${esc(r.name)}</button>`).join(""),
    STATICTRACKS: staticTracks,
    T3RULES: data.t3Rules.map((r) => `<li><b>${esc(r.title)}</b>${esc(r.say)}</li>`).join("\n"),
    STACKBUTTONS: data.stacks.map((s, i) => `<button type="button" data-stack="${esc(s.id)}" aria-pressed="${i === 0 ? "true" : "false"}">${esc(s.name)}</button>`).join(""),
    STACKTABLE: data.stacks.map((s) => `<tr><th scope="row">${esc(s.name)}</th><td>${esc(s.auth)}</td><td>${esc(s.hosting)}<br>${esc(s.data)}</td><td>${esc(s.chain)}<br>${esc(s.payments)}</td></tr>`).join("\n"),
    SCALEBOXES: data.scalePlaybook.map((b) => `<div class="scale-box"><h3>${esc(b.side)}</h3><ul>${b.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul></div>`).join("\n"),
    HOBBYCARDS: data.hobbies.map((h) => `<li><b>${esc(h.label)}</b>${esc(h.idea)}</li>`).join("\n"),
    TRACKOPTIONS: data.tracks.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join(""),
    REGIONOPTIONS: data.regions.map((r) => `<option value="${esc(r.id)}">${esc(r.name)}</option>`).join(""),
    HOBBYOPTIONS: data.hobbies.map((h) => `<option value="${esc(h.id)}">${esc(h.label)}</option>`).join(""),
    DEFAULTINTRO: esc(defaultIntro),
    WORDS: words(data)
  };

  const filled = template.replace(/\{\{([A-Z0-9]+)\}\}/g, (all, name) => {
    if (name === "SOURCES") return all;
    if (!Object.hasOwn(slots, name)) throw new Error(`pathways: nothing to put in ${all}`);
    return String(slots[name]);
  });
  const { body, list } = cite(filled, data.sources);
  const html = body.replace("{{SOURCES}}", () => list);
  if (/\{\{|\[\[[a-z]|stand-in|undefined|NaN/.test(html)) throw new Error("pathways: unfinished page");
  return html;
}

export async function buildPathways(root, dist) {
  const [template, json, billion] = await Promise.all([
    "src/pathways.template.html",
    "data/pathways.json",
    "public/billion/data.js"
  ].map((f) => readFile(path.join(root, f), "utf8")));
  const data = JSON.parse(json);
  await mkdir(path.join(dist, "pathways"), { recursive: true });
  await writeFile(path.join(dist, "pathways/index.html"), renderPathways(template, data, staffData(billion)));
  await writeFile(path.join(dist, "pathways/pathways.json"), JSON.stringify(open(data), null, 2) + "\n");
}
