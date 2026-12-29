// /nine-to-five/: how people in finance operate in 2027 across 9-to-5 banks,
// 24/7 blockchain rails, AI-run first passes, office drama and 5:30 PM happy hour.
// Whole Office Nouns only (zero standalone noggles).
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { paths, staffData } from "./new-starters.mjs";
import { formatPolicyText } from "../public/nine-to-five/rules.js";

const esc = (v) => String(v).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = (on, options = { month: "short", day: "numeric", year: "numeric" }) =>
  new Date(`${on}T12:00:00Z`).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });

export const noun = (staff, n, cls = "noun") =>
  `<svg class="${cls}" viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${paths(staff, n)}</svg>`;

export function check(data) {
  const bad = (why) => { throw new Error(`nine-to-five: ${why}`); };
  const words = (v, where) => { if (typeof v !== "string" || !v.trim()) bad(`${where} is empty`); };
  const wholeNoun = (n, where) => {
    if (!n || typeof n !== "object") bad(`${where} needs a whole Noun`);
    for (const part of ["head", "body", "glasses"]) words(n[part], `${where}.${part}`);
  };
  if (!DAY.test(data?.checked) || !Number.isFinite(Date.parse(data.checked)) || new Date(data.checked).toISOString().slice(0, 10) !== data.checked) {
    bad("needs the day it was checked");
  }
  wholeNoun(data.host, "host");
  wholeNoun(data.happyHourNoun, "happyHourNoun");

  if (!Array.isArray(data.shift) || data.shift.length !== 6) bad("needs six shift hours");
  const shiftIds = new Set();
  for (const s of data.shift) {
    if (!/^[a-z0-9-]+$/.test(s.id) || shiftIds.has(s.id)) bad(`shift ${s.id}: needs its own plain id`);
    shiftIds.add(s.id);
    wholeNoun(s.noun, `shift ${s.id}.noun`);
    for (const k of ["time", "title", "room", "scene", "rule"]) words(s[k], `shift ${s.id}.${k}`);
    if (!Array.isArray(s.choices) || s.choices.length !== 3) bad(`shift ${s.id}: needs three choices`);
    for (const c of s.choices) {
      words(c.label, `shift ${s.id}.choice.label`);
      words(c.outcome, `shift ${s.id}.choice.outcome`);
      for (const m of ["audit", "velocity", "sanity"]) {
        if (!Number.isFinite(c.delta?.[m])) bad(`shift ${s.id}: missing delta.${m}`);
      }
    }
  }

  if (!Array.isArray(data.rails) || data.rails.length !== 5) bad("needs five rails");
  for (const r of data.rails) {
    for (const k of ["name", "hours", "yield", "speed", "catch"]) words(r[k], `rail ${r.name ?? "?"}.${k}`);
  }

  if (!Array.isArray(data.skills) || data.skills.length !== 5) bad("needs five skills");
  const skillSlugs = new Set();
  for (const sk of data.skills) {
    if (!/^[a-z0-9-]+$/.test(sk.slug) || skillSlugs.has(sk.slug)) bad(`skill ${sk.slug}: needs plain slug`);
    skillSlugs.add(sk.slug);
    wholeNoun(sk.noun, `skill ${sk.slug}.noun`);
    for (const k of ["name", "tag", "what", "tradfi", "onchain", "check"]) words(sk[k], `skill ${sk.slug}.${k}`);
  }

  if (!Array.isArray(data.guardrails) || data.guardrails.length < 6) bad("needs guardrails");
  const guardIds = new Set();
  for (const g of data.guardrails) {
    if (!/^[a-z0-9-]+$/.test(g.id) || guardIds.has(g.id)) bad(`guardrail ${g.id}: needs plain id`);
    guardIds.add(g.id);
    if (!["read", "draft", "gate"].includes(g.group)) bad(`guardrail ${g.id}: bad group`);
    words(g.label, `guardrail ${g.id}.label`);
  }

  if (!Array.isArray(data.happyHourRules) || data.happyHourRules.length !== 4) bad("needs four happy hour rules");
  for (const h of data.happyHourRules) { words(h.title, "happyHourRules.title"); words(h.say, "happyHourRules.say"); }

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
    if (!by.has(id)) throw new Error(`nine-to-five: nothing's listed for [[${id}]]`);
    if (!order.includes(id)) order.push(id);
    const n = order.indexOf(id) + 1;
    return ` <a class="n" href="#s${n}" aria-label="source ${n}">${n}</a>`;
  });
  const spare = sources.filter((s) => !order.includes(s.id)).map((s) => s.id);
  if (spare.length) throw new Error(`nine-to-five: listed but never used: ${spare.join(", ")}`);
  const list = order.map((id, i) => {
    const s = by.get(id);
    return `<li id="s${i + 1}"><a href="${esc(s.url)}" rel="noopener">${esc(s.name)}</a>${s.note ? `. ${esc(s.note)}` : ""}</li>`;
  }).join("\n");
  return { body, list, order };
}

const bare = (s) => String(s).replace(/\s*\[\[[a-z0-9-]+\]\]/g, "");

function renderShiftList(staff, data) {
  return data.shift.map((s, i) =>
    `<li data-step="${i}">${noun(staff, s.noun)}<span class="meta">${esc(s.time)} · ${esc(s.room)}</span><b>${esc(s.title)}</b><p>${esc(s.scene)}</p><p class="rule"><b>2027 desk rule:</b> ${esc(s.rule)}</p></li>`
  ).join("\n");
}

function renderRails(data) {
  return data.rails.map((r) =>
    `<tr><th scope="row">${esc(r.name)}</th><td>${esc(r.hours)}</td><td>${esc(r.yield)}</td><td>${esc(r.speed)}</td><td>${esc(r.catch)}</td></tr>`
  ).join("\n");
}

function renderSkills(staff, data) {
  const row = (k, v) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`;
  return data.skills.map((sk) => `<details open id="${esc(sk.slug)}" class="card">
<summary>${noun(staff, sk.noun)}<h3>${esc(sk.name)}</h3><span class="kind">${esc(sk.tag)}</span><b class="tag">${esc(sk.tag)}</b></summary>
<p class="what">${esc(sk.what)}</p>
<dl>${row("9-to-5 TradFi side", sk.tradfi)}${row("24/7 Blockchain front", sk.onchain)}</dl>
<p class="late"><b>Desk check</b> ${esc(sk.check)}</p>
</details>`).join("\n");
}

function renderGuardrails(data) {
  const labels = { read: "Read", draft: "Draft", gate: "Gate" };
  return data.guardrails.map((g) =>
    `<li><label><input type="checkbox" data-guard="${esc(g.id)}"${g.defaultOn ? " checked" : ""}><span><span class="group-tag" data-g="${esc(g.group)}">${labels[g.group]}</span>${esc(g.label)}</span></label></li>`
  ).join("\n");
}

export function words(data) {
  return JSON.stringify({
    shift: data.shift.map((s) => ({
      id: s.id,
      time: s.time,
      title: s.title,
      room: s.room,
      scene: bare(s.scene),
      rule: bare(s.rule),
      choices: s.choices
    })),
    guardrails: data.guardrails
  }).replaceAll("<", "\\u003c");
}

export function open(data) {
  return {
    page: "https://officenoun.xyz/nine-to-five/",
    companions: ["https://officenoun.xyz/exits/", "https://officenoun.xyz/get-in/"],
    checked: data.checked,
    note: "How finance teams operate in 2027 across 9-to-5 banks, 24/7 blockchain rails, AI-run first passes and 5:30 PM happy hour. Whole Office Nouns only. Not investment, accounting, tax or legal advice.",
    shift: data.shift.map((s) => ({
      id: s.id, time: s.time, title: s.title, room: s.room, scene: bare(s.scene), rule: bare(s.rule), choices: s.choices
    })),
    rails: data.rails.map((r) => ({ ...r, catch: bare(r.catch) })),
    skills: data.skills.map((sk) => ({
      slug: sk.slug, name: sk.name, tag: sk.tag, what: bare(sk.what), tradfi: bare(sk.tradfi), onchain: bare(sk.onchain), check: bare(sk.check)
    })),
    guardrails: data.guardrails,
    happyHourRules: data.happyHourRules,
    sources: data.sources
  };
}

export function renderNineToFive(template, data, staff) {
  check(data);
  const defaultIds = new Set(data.guardrails.filter((g) => g.defaultOn).map((g) => g.id));
  const slots = {
    CHECKED: day(data.checked),
    HOSTNOUN: noun(staff, data.host, "noun brand-noun"),
    HAPPYNOUN: noun(staff, data.happyHourNoun),
    SHIFTLIST: renderShiftList(staff, data),
    RAILS: renderRails(data),
    SKILLS: renderSkills(staff, data),
    GUARDRAILS: renderGuardrails(data),
    DEFAULTPOLICY: esc(formatPolicyText(data.guardrails, defaultIds, "Finance Desk", data.checked)),
    HAPPYRULES: data.happyHourRules.map((h) => `<li><b>${esc(h.title)}</b>${esc(h.say)}</li>`).join("\n"),
    WORDS: words(data)
  };
  const filled = template.replace(/\{\{([A-Z]+)\}\}/g, (all, name) => {
    if (name === "SOURCES") return all;
    if (!Object.hasOwn(slots, name)) throw new Error(`nine-to-five: nothing to put in ${all}`);
    return String(slots[name]);
  });
  const { body, list } = cite(filled, data.sources);
  const html = body.replace("{{SOURCES}}", () => list);
  if (/\{\{|\[\[[a-z]|stand-in|undefined|NaN/.test(html)) throw new Error("nine-to-five: unfinished page");
  return html;
}

export async function buildNineToFive(root, dist) {
  const [template, json, billion] = await Promise.all([
    "src/nine-to-five.template.html",
    "data/nine-to-five.json",
    "public/billion/data.js"
  ].map((f) => readFile(path.join(root, f), "utf8")));
  const data = JSON.parse(json);
  await mkdir(path.join(dist, "nine-to-five"), { recursive: true });
  await writeFile(path.join(dist, "nine-to-five/index.html"), renderNineToFive(template, data, staffData(billion)));
  await writeFile(path.join(dist, "nine-to-five/desk.json"), JSON.stringify(open(data), null, 2) + "\n");
}
