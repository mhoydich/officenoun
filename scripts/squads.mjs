// /squads/: Squad Goals 101: unofficial CC0 tribute reading room and Markdown
// squad charter builder honoring Toby Shorin, Jacob Horne, John Palmer and John Gruber.
// Whole Office Nouns only (zero standalone noggles).
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { paths, staffData } from "./new-starters.mjs";
import { formatSquadCharter, needsDaoCheck } from "../public/squads/rules.js";

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = (on, options = { month: "short", day: "numeric", year: "numeric" }) =>
  new Date(`${on}T12:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

export const noun = (staff, n, cls = "noun") =>
  `<svg class="${cls}" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${paths(staff, n)}</svg>`;

export function check(data) {
  const bad = (why) => { throw new Error(`squads: ${why}`); };
  const words = (v, where) => { if (typeof v !== "string" || !v.trim()) bad(`${where} is empty`); };
  const wholeNoun = (n, where) => {
    if (!n || typeof n !== "object") bad(`${where} needs a whole Noun`);
    for (const part of ["head", "body", "glasses"]) words(n[part], `${where}.${part}`);
  };
  if (!DAY.test(data?.checked) || !Number.isFinite(Date.parse(data.checked)) || new Date(data.checked).toISOString().slice(0, 10) !== data.checked) {
    bad("needs the day it was checked");
  }
  wholeNoun(data.host, "host");
  wholeNoun(data.charterNoun, "charterNoun");

  if (!Array.isArray(data.sessions) || data.sessions.length !== 6) bad("needs six syllabus sessions");
  const sessionIds = new Set();
  for (const s of data.sessions) {
    if (!/^[a-z0-9-]+$/.test(s.id) || sessionIds.has(s.id)) bad(`session ${s.id}: needs plain id`);
    sessionIds.add(s.id);
    wholeNoun(s.noun, `session ${s.id}.noun`);
    for (const k of ["code", "short", "title", "author", "year", "thesis", "in2027", "question", "readingLabel"]) words(s[k], `session ${s.id}.${k}`);
    if (!/^https:\/\/[^\s"<>]+$/.test(s.readingUrl)) bad(`session ${s.id}: readingUrl needs https`);
  }

  if (!Array.isArray(data.chairs) || data.chairs.length !== 4) bad("needs four guest chairs");
  for (const c of data.chairs) {
    wholeNoun(c.noun, `chair ${c.id}.noun`);
    for (const k of ["id", "name", "role", "note"]) words(c[k], `chair ${c.id}.${k}`);
    if (!Array.isArray(c.links) || !c.links.length) bad(`chair ${c.id}: needs links`);
    for (const l of c.links) {
      words(l.label, `chair ${c.id}.link.label`);
      if (!/^https:\/\/[^\s"<>]+$/.test(l.url)) bad(`chair ${c.id}: link url needs https`);
    }
  }

  if (!Array.isArray(data.missingMiddle) || data.missingMiddle.length < 5) bad("needs missingMiddle rows");
  for (const r of data.missingMiddle) {
    for (const k of ["dim", "lone", "squad", "dao"]) words(r[k], `missingMiddle.${k}`);
  }

  if (!Array.isArray(data.roundtable) || data.roundtable.length < 4) bad("needs roundtable entries");
  for (const m of data.roundtable) {
    wholeNoun(m.noun, `roundtable ${m.id}.noun`);
    for (const k of ["id", "model", "lens", "headline", "note", "rule", "appIdea"]) words(m[k], `roundtable ${m.id}.${k}`);
  }
  words(data.quotaNote, "quotaNote");

  for (const group of ["sizes", "rhythms", "rails"]) {
    if (!Array.isArray(data.charterOptions?.[group]) || data.charterOptions[group].length !== 3) {
      bad(`charterOptions.${group} needs three options`);
    }
    for (const opt of data.charterOptions[group]) {
      for (const k of ["id", "name", "note"]) words(opt[k], `charterOptions.${group}.${k}`);
    }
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
    if (!by.has(id)) throw new Error(`squads: nothing's listed for [[${id}]]`);
    if (!order.includes(id)) order.push(id);
    const n = order.indexOf(id) + 1;
    return ` <a class="n" href="#s${n}" aria-label="source ${n}">${n}</a>`;
  });
  const spare = sources.filter((s) => !order.includes(s.id)).map((s) => s.id);
  if (spare.length) throw new Error(`squads: listed but never used: ${spare.join(", ")}`);
  const list = order.map((id, i) => {
    const s = by.get(id);
    return `<li id="s${i + 1}"><a href="${esc(s.url)}" rel="noopener">${esc(s.name)}</a>${s.note ? `. ${esc(s.note)}` : ""}</li>`;
  }).join("\n");
  return { body, list, order };
}

const bare = (s) => String(s).replace(/\s*\[\[[a-z0-9-]+\]\]/g, "");

export function words(data) {
  return JSON.stringify({
    checked: data.checked,
    sessions: data.sessions.map((s) => ({
      id: s.id, code: s.code, title: s.title, author: s.author, year: s.year,
      thesis: bare(s.thesis), in2027: bare(s.in2027), question: bare(s.question),
      readingLabel: s.readingLabel, readingUrl: s.readingUrl
    })),
    charterOptions: data.charterOptions
  }).replaceAll("<", "\\u003c");
}

export function open(data) {
  return {
    page: "https://officenoun.xyz/squads/",
    companions: [
      "https://officenoun.xyz/dao/",
      "https://officenoun.xyz/pathways/",
      "https://officenoun.xyz/nine-to-five/",
      "https://officenoun.xyz/get-in/",
      "https://officenoun.xyz/exits/"
    ],
    checked: data.checked,
    disclaimer: "Unofficial CC0 tribute reading room. None of Toby Shorin, Sam Hart, Laura Lotti, Jacob Horne, John Palmer or John Gruber wrote, taught, reviewed or endorsed this page.",
    sessions: data.sessions.map((s) => ({
      id: s.id, code: s.code, title: s.title, author: s.author, year: s.year,
      thesis: bare(s.thesis), in2027: bare(s.in2027), question: bare(s.question),
      readingLabel: s.readingLabel, readingUrl: s.readingUrl
    })),
    chairs: data.chairs.map((c) => ({ id: c.id, name: c.name, role: c.role, note: bare(c.note), links: c.links })),
    missingMiddle: data.missingMiddle,
    roundtable: data.roundtable.map((m) => ({
      id: m.id, model: m.model, lens: m.lens, headline: m.headline,
      note: bare(m.note), rule: bare(m.rule), appIdea: bare(m.appIdea)
    })),
    quotaNote: data.quotaNote,
    charterOptions: data.charterOptions,
    sources: data.sources
  };
}

export function renderSquads(template, data, staff) {
  check(data);
  const defaultInput = { size: "table", rhythm: "relay", rail: "zero-money" };
  const defaultCheck = needsDaoCheck(defaultInput.size, defaultInput.rail);
  const defaultCharter = formatSquadCharter(defaultInput, data.charterOptions, data.checked);

  const staticSessions = data.sessions.map((s) =>
    `<article class="static-session" data-session-svg="${esc(s.id)}"><div class="ss-head">${noun(staff, s.noun)}<div><span class="ss-meta">${esc(s.code)} · ${esc(s.author)} (${esc(s.year)})</span><h3>${esc(s.title)}</h3></div></div><p><b>Core idea:</b> ${esc(s.thesis)}</p><p><b>In 2027:</b> ${esc(s.in2027)}</p><p><b>Seminar question:</b> ${esc(s.question)} <a href="${esc(s.readingUrl)}" rel="noopener">${esc(s.readingLabel)}</a></p></article>`
  ).join("\n");

  const chairCards = data.chairs.map((c) => {
    const links = c.links.map((l) => `<a href="${esc(l.url)}" rel="noopener">${esc(l.label)}</a>`).join("");
    return `<li><div class="chair-head">${noun(staff, c.noun)}<div><h3>${esc(c.name)}</h3><span class="chair-role">${esc(c.role)}</span></div></div><p>${esc(c.note)}</p><div class="chair-links">${links}</div></li>`;
  }).join("\n");

  const middleRows = data.missingMiddle.map((r) =>
    `<tr><th scope="row">${esc(r.dim)}</th><td>${esc(r.lone)}</td><td class="squad-col">${esc(r.squad)}</td><td>${esc(r.dao)}</td></tr>`
  ).join("\n");

  const roundCards = data.roundtable.map((m) =>
    `<li><div class="round-head">${noun(staff, m.noun)}<div><span class="round-model">${esc(m.model)} · ${esc(m.lens)}</span><h3>${esc(m.headline)}</h3></div></div><p>${esc(m.note)}</p><p class="round-rule"><b>Day-one rule:</b> ${esc(m.rule)}</p><p class="round-app"><b>iPhone card pitch:</b> ${esc(m.appIdea)}</p></li>`
  ).join("\n");

  const slots = {
    CHECKED: day(data.checked),
    HOSTNOUN: noun(staff, data.host, "noun brand-noun"),
    CHARTERNOUN: noun(staff, data.charterNoun),
    SESSIONBUTTONS: data.sessions.map((s, i) => `<button type="button" data-session="${esc(s.id)}" aria-pressed="${i === 0 ? "true" : "false"}">${esc(s.code)} · ${esc(s.short)}</button>`).join(""),
    STATICSESSIONS: staticSessions,
    CHAIRCARDS: chairCards,
    MIDDLEROWS: middleRows,
    ROUNDCARDS: roundCards,
    QUOTANOTE: esc(data.quotaNote),
    SIZEOPTIONS: data.charterOptions.sizes.map((o) => `<option value="${esc(o.id)}"${o.id === "table" ? " selected" : ""}>${esc(o.name)}</option>`).join(""),
    RHYTHMOPTIONS: data.charterOptions.rhythms.map((o) => `<option value="${esc(o.id)}"${o.id === "relay" ? " selected" : ""}>${esc(o.name)}</option>`).join(""),
    RAILOPTIONS: data.charterOptions.rails.map((o) => `<option value="${esc(o.id)}"${o.id === "zero-money" ? " selected" : ""}>${esc(o.name)}</option>`).join(""),
    DEFAULTVERDICT: esc(defaultCheck.verdict),
    DEFAULTWHY: esc(defaultCheck.why),
    DEFAULTCHARTER: esc(defaultCharter),
    WORDS: words(data)
  };

  const filled = template.replace(/\{\{([A-Z0-9]+)\}\}/g, (all, name) => {
    if (name === "SOURCES") return all;
    if (!Object.hasOwn(slots, name)) throw new Error(`squads: nothing to put in ${all}`);
    return String(slots[name]);
  });
  const { body, list } = cite(filled, data.sources);
  const html = body.replace("{{SOURCES}}", () => list);
  if (/\{\{|\[\[[a-z]|stand-in|undefined|NaN/.test(html)) throw new Error("squads: unfinished page");
  return html;
}

export async function buildSquads(root, dist) {
  const [template, json, billion] = await Promise.all([
    "src/squads.template.html",
    "data/squads.json",
    "public/billion/data.js"
  ].map((f) => readFile(path.join(root, f), "utf8")));
  const data = JSON.parse(json);
  await mkdir(path.join(dist, "squads"), { recursive: true });
  await writeFile(path.join(dist, "squads/index.html"), renderSquads(template, data, staffData(billion)));
  await writeFile(path.join(dist, "squads/squads.json"), JSON.stringify(open(data), null, 2) + "\n");
}
