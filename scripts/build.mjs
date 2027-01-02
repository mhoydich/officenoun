import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createCanvas, svgToGrid } from "./png.mjs";
import { renderCharterPage, renderDeskPage, renderHomeDeskCallout } from "./desk-pages.mjs";
import { buildHorsePages } from "./horse-pages.mjs";
import { buildMuseum } from "./museum.mjs";
import { buildStore } from "./store.mjs";
import { buildRailPost } from "./rail-post.mjs";
import { buildDiscovery } from "./discovery.mjs";
import { buildNextDoor } from "./next-door.mjs";
import { changed, fileDates } from "./changed.mjs";
import { buildFloorWatch } from "./streams/watch.mjs";
import { buildReceipts } from "./receipts.mjs";
import { buildWire } from "./wire.mjs";
import { buildPaidWire } from "./paid-wire.mjs";
import { visit } from "./weekly-visit.mjs";
import { buildCounter } from "./counter.mjs";
import { buildPhoto } from "./photo.mjs";
import { buildExplains } from "./explains.mjs";
import { buildThousand } from "./thousand.mjs";
import { buildExits } from "./exits.mjs";
import { buildGetIn } from "./get-in.mjs";
import { buildOfficeBuys } from "./office-buys.mjs";
import { buildNineToFive } from "./nine-to-five.mjs";
import { buildPathways } from "./pathways.mjs";
import { buildSquads } from "./squads.mjs";
import { buildMagazine } from "./magazine.mjs";
import { buildPresents } from "./presents.mjs";
import { buildReturns } from "./returns.mjs";
import { buildSoFar } from "./2027.mjs";
import { buildAnnualReport } from "./annual-report.mjs";
import { buildNewStarters } from "./new-starters.mjs";
import { buildFire } from "./fire.mjs";
import { buildStraightLine } from "./straight-line.mjs";
import { buildCabinet } from "./cabinet.mjs";
import { buildAgree } from "./agree.mjs";
import { buildStitch } from "./stitch.mjs";
import { buildEverywhere } from "./everywhere.mjs";
import { buildLanguages, frontDoor } from "./languages.mjs";
import { buildLinkedin } from "./linkedin-page.mjs";
import { renderSwing } from "./swing.mjs";
import { buildDirectory } from "./directory.mjs";
import { buildBlock } from "./block.mjs";
import { buildLongDesk } from "./long-desk.mjs";
import { buildInterns } from "./interns.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const readoutsDir = path.join(root, "readouts");
const publicDir = path.join(root, "public");
const distDir = path.join(root, "dist");

// The same classic scripts the browser loads; they define globalThis.OFFICE_TRAITS and globalThis.OfficeNoun.
await import(pathToFileURL(path.join(publicDir, "office-traits.js")));
await import(pathToFileURL(path.join(publicDir, "office-noun.js")));
const { OfficeNoun } = globalThis;

const escapeHtml = (value) =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function renderInline(source) {
  const code = [];
  let html = source.replace(/`([^`]+)`/g, (_, value) => {
    code.push(`<code>${escapeHtml(value)}</code>`);
    return `\u0000CODE${code.length - 1}\u0000`;
  });

  html = escapeHtml(html)
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|mailto:[^\s)]+|\/[^\s)]*|#[^\s)]*)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/__([^_]+)__/g, "<strong>$1</strong>")
    .replace(/~~([^~]+)~~/g, "<del>$1</del>")
    .replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>")
    .replace(/\u0000CODE(\d+)\u0000/g, (_, index) => code[Number(index)]);

  return html;
}

function renderMarkdown(markdown) {
  const lines = markdown.replaceAll("\r\n", "\n").trim().split("\n");
  const blocks = [];
  let paragraph = [];
  let list = null;
  let quote = [];
  let code = null;

  const flushParagraph = () => {
    if (paragraph.length) blocks.push(`<p>${paragraph.map(renderInline).join("<br>\n")}</p>`);
    paragraph = [];
  };
  const flushList = () => {
    if (!list) return;
    blocks.push(`<${list.type}>\n${list.items.map((item) => `  <li>${renderInline(item)}</li>`).join("\n")}\n</${list.type}>`);
    list = null;
  };
  const flushQuote = () => {
    if (quote.length) blocks.push(`<blockquote><p>${renderInline(quote.join(" "))}</p></blockquote>`);
    quote = [];
  };
  const flushText = () => {
    flushParagraph();
    flushList();
    flushQuote();
  };

  for (const line of lines) {
    const fence = line.match(/^```\s*([\w-]+)?\s*$/);
    if (fence) {
      if (code) {
        const className = code.language ? ` class="language-${escapeHtml(code.language)}"` : "";
        blocks.push(`<pre><code${className}>${escapeHtml(code.lines.join("\n"))}</code></pre>`);
        code = null;
      } else {
        flushText();
        code = { language: fence[1] ?? "", lines: [] };
      }
      continue;
    }
    if (code) {
      code.lines.push(line);
      continue;
    }
    if (!line.trim()) {
      flushText();
      continue;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushText();
      const level = heading[1].length + 1;
      blocks.push(`<h${level}>${renderInline(heading[2])}</h${level}>`);
      continue;
    }
    if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      flushText();
      blocks.push("<hr>");
      continue;
    }

    const unordered = line.match(/^\s*[-*+]\s+(.+)$/);
    const ordered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (unordered || ordered) {
      flushParagraph();
      flushQuote();
      const type = ordered ? "ol" : "ul";
      if (list && list.type !== type) flushList();
      list ??= { type, items: [] };
      list.items.push((ordered ?? unordered)[1]);
      continue;
    }

    const quoted = line.match(/^>\s?(.*)$/);
    if (quoted) {
      flushParagraph();
      flushList();
      quote.push(quoted[1]);
      continue;
    }

    flushList();
    flushQuote();
    paragraph.push(line.trim());
  }

  if (code) {
    const className = code.language ? ` class="language-${escapeHtml(code.language)}"` : "";
    blocks.push(`<pre><code${className}>${escapeHtml(code.lines.join("\n"))}</code></pre>`);
  }
  flushText();
  return blocks.join("\n");
}

function dateLabel(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
    year: "numeric"
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

function dayNumber(startDate, today) {
  const toUtc = (value) => {
    const [year, month, day] = value.split("-").map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.max(1, Math.floor((toUtc(today) - toUtc(startDate)) / 86400000) + 1);
}

const config = JSON.parse(await readFile(path.join(root, "site.config.json"), "utf8"));
if (!/^\d{4}-\d{2}-\d{2}$/.test(config.startDate)) throw new Error("site.config.json startDate must be YYYY-MM-DD");

const today = OfficeNoun.dayNumber(config.startDate, config.timeZone);
const noun = OfficeNoun.forDay(today);
const heroAlt = `An office Noun with ${noun.description}, sitting at a desk.`;

const files = (await readdir(readoutsDir))
  .filter((file) => /^\d{4}-\d{2}-\d{2}\.md$/.test(file))
  .sort((a, b) => b.localeCompare(a));

const entries = await Promise.all(
  files.map(async (file) => {
    const date = file.slice(0, 10);
    let markdown = await readFile(path.join(readoutsDir, file), "utf8");
    // A leading "# YYYY-MM-DD" would repeat the date heading.
    const first = markdown.trim().split("\n")[0].trim();
    if (first === `# ${date}` || first === `# ${dateLabel(date)}`) markdown = markdown.trim().split("\n").slice(1).join("\n");
    return [
      `        <article class="entry" id="d-${date}">`,
      `          <h2 class="entry-date"><time datetime="${date}">Day ${dayNumber(config.startDate, date)} · ${dateLabel(date)}</time></h2>`,
      '          <div class="entry-body">',
      renderMarkdown(markdown)
        .split("\n")
        .map((line) => `            ${line}`)
        .join("\n"),
      "          </div>",
      "        </article>"
    ].join("\n");
  })
);

const daybook = entries.length
  ? [
      '      <section class="daybook" aria-label="Daybook">',
      entries.join("\n\n"),
      "      </section>"
    ].join("\n")
  : "";

// The wallet snapshot is inlined as JSON for the kit's fallback. "<" is escaped so it can never close the script tag.
let snapshotJson = "null";
try {
  const parsed = JSON.parse(await readFile(path.join(publicDir, "kit/snapshot.json"), "utf8"));
  snapshotJson = JSON.stringify(parsed).replaceAll("<", "\\u003c");
} catch {
  console.warn("No usable public/kit/snapshot.json; the wallet section will load live only.");
}

const lots = config.lots ?? { queued: 0, editions: 0, minted: 0 };
const count = new Intl.NumberFormat("en-US");
const lotsLine = `${count.format(lots.queued)} office nouns queued. ${count.format(lots.editions)} editions. all free. ${
  lots.minted > 0 ? `${count.format(lots.minted)} minted.` : "not minted yet."
}`;

const template = await readFile(path.join(root, "src/index.template.html"), "utf8");
const kitTemplate = await readFile(path.join(root, "src/kit.template.html"), "utf8");
const renderKitPage = () =>
  kitTemplate.replaceAll("{{WALLET}}", escapeHtml(config.wallet)).replaceAll("{{SNAPSHOT}}", () => snapshotJson);
// Optional pages: src/dashboard.template.html is built to /dashboard/ only if the file exists.
let dashboardTemplate = null;
try {
  dashboardTemplate = await readFile(path.join(root, "src/dashboard.template.html"), "utf8");
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const NAV_DOT = '\n      <span aria-hidden="true">·</span>\n      ';
const navExtra = dashboardTemplate === null ? "" : `${NAV_DOT}<a href="../dashboard/index.html">dashboard</a>`;
const languages = await frontDoor(root);
const deskScene = await buildLongDesk(root);
await writeFile(path.join(publicDir, "presence/long-desk.js"), deskScene.script);
const renderPage = (assetPrefix, kitHref, todayHref, orgHref, daoHref, dashboardHref, badgeHref, deskHref) =>
  template
    .replaceAll("{{DAO_HREF}}", daoHref)
    .replaceAll("{{DESK_HREF}}", deskHref)
    .replaceAll("{{COIN_CALLOUT}}", () => renderHomeDeskCallout(config.desk ?? {}, deskHref))
    .replaceAll("{{BADGE_HREF}}", badgeHref)
    .replaceAll("{{DASHBOARD_LINK}}", dashboardTemplate === null ? "" : `${NAV_DOT}<a href="${dashboardHref}">dashboard</a>`)
    .replaceAll("{{ASSET_PREFIX}}", assetPrefix)
    .replaceAll("{{KIT_HREF}}", kitHref)
    .replaceAll("{{TODAY_HREF}}", todayHref)
    .replaceAll("{{ORG_HREF}}", orgHref)
    .replaceAll("{{WALLET}}", escapeHtml(config.wallet))
    .replaceAll("{{LOTS_LINE}}", escapeHtml(lotsLine))
    .replaceAll("{{START_DATE}}", config.startDate)
    .replaceAll("{{TIME_ZONE}}", config.timeZone)
    .replaceAll("{{DAY_NUMBER}}", String(today))
    .replaceAll("{{HERO_ALT}}", escapeHtml(heroAlt))
    .replaceAll("{{TRAIT_LINE}}", escapeHtml(noun.traitLine))
    .replaceAll("{{ENTRY_DATES}}", escapeHtml(JSON.stringify(files.map((file) => file.slice(0, 10)))))
    .replaceAll("{{SITE_URL}}", escapeHtml(config.siteUrl))
    .replaceAll("{{REPO_URL}}", escapeHtml(config.repoUrl))
    .replaceAll("{{X_URL}}", escapeHtml(config.xUrl))
    .replaceAll("{{LANGUAGE_HEAD}}", languages.head)
    .replaceAll("{{LANGUAGE_LIST}}", languages.list)
    .replaceAll("{{SNAPSHOT}}", () => snapshotJson)
    .replaceAll("{{DAYBOOK}}", daybook)
    .replace("{{LONG_DESK}}", () => deskScene.template);

// Today's Noun for the hero image and the social card (both also land in public/ so the root index.html works).
const canonSvg = noun.canon ? await readFile(path.join(publicDir, noun.svgPath), "utf8") : null;
await writeFile(path.join(publicDir, "today.svg"), canonSvg ?? OfficeNoun.svg(noun));

const card = createCanvas(1200, 630, "#d5d7e1");
const [cell, nounX, nounY] = [16, 344, 24];
const desk = { x: nounX - 46, y: nounY + 32 * cell - 29, w: 604 };
card.grid(noun.grid ?? svgToGrid(canonSvg), nounX, nounY, cell);
card.rect(desk.x, desk.y, desk.w, 30, "#b5663f");
card.rect(desk.x, desk.y + 30, desk.w, 12, "#7e3e29");
card.rect(desk.x + Math.round(desk.w * 0.11), desk.y + 42, 25, 56, "#7e3e29");
card.rect(desk.x + desk.w - Math.round(desk.w * 0.11) - 25, desk.y + 42, 25, 56, "#7e3e29");
await writeFile(path.join(publicDir, "card.png"), card.png());

// The kit's own page is generated so its demo carries the current snapshot; it lives in public/ so file:// works too.
await writeFile(path.join(publicDir, "kit/index.html"), renderKitPage());

// ---- org chart and today page (generated into public/ so file:// works, then copied to dist) ----
const DEPARTMENTS = [
  ["scheduling", "scheduler"],
  ["accounts", "accountant"],
  ["binding", "binder"],
  ["morale", "morale officer"],
  ["reception", "receptionist"],
  ["mailroom", "mail clerk"],
  ["it", "technician"],
  ["break room", "break room attendant"],
  ["drafting", "drafter"],
  ["systems", "systems clerk"]
];

function orgTitle(index, size, [dept, role]) {
  if (index === 0) return `head of ${dept}`;
  if (index === size - 1 && size > 1) return `intern, ${dept}`;
  if (index === 1) return `deputy head of ${dept}`;
  if (index === 2) return `senior ${role}`;
  if (index >= size - 4 && index <= size - 2) return `junior ${role}`;
  if (index >= 4) return `associate ${role}`;
  return role;
}

const pad3 = (day) => String(day).padStart(3, "0");
await mkdir(path.join(publicDir, "nouns/day"), { recursive: true });
const dayNouns = [];
for (let day = 1; day <= today; day += 1) {
  const dayNoun = OfficeNoun.forDay(day);
  dayNouns.push(dayNoun);
  if (!dayNoun.canon) await writeFile(path.join(publicDir, `nouns/day/${pad3(day)}.svg`), OfficeNoun.svg(dayNoun));
}

const orgSections = DEPARTMENTS.map((department, deptIndex) => {
  const members = dayNouns.filter((_, index) => index % DEPARTMENTS.length === deptIndex);
  const titles = members.map((_, index) => orgTitle(index, members.length, department));
  const cards = members.map((member, index) => {
    const boss = index > 0 ? `day ${members[index - 1].day}, ${titles[index - 1]}` : deptIndex === 0 ? "the clock" : `day 1, head of ${DEPARTMENTS[0][0]}`;
    const imageSrc = member.canon ? `../${member.svgPath}` : `../nouns/day/${pad3(member.day)}.svg`;
    return [
      '          <li class="org-card">',
      `            <img src="${imageSrc}" width="96" height="96" loading="lazy" alt="${escapeHtml(`Office Noun for Day ${member.day}: ${member.description}.`)}">`,
      "            <div>",
      `              <p class="org-who">day ${member.day}</p>`,
      `              <p class="org-title">${escapeHtml(titles[index])}</p>`,
      `              <p class="org-traits">${escapeHtml(member.traitLine.toLowerCase())}</p>`,
      `              <p class="org-boss">reports to ${escapeHtml(boss)}</p>`,
      "            </div>",
      "          </li>"
    ].join("\n");
  });
  return [
    `      <section class="org-dept" aria-labelledby="dept-${deptIndex}">`,
    `        <h2 id="dept-${deptIndex}">${escapeHtml(department[0])}. <span>${members.length} on staff.</span></h2>`,
    '        <ol class="org-chain">',
    cards.join("\n"),
    "        </ol>",
    "      </section>"
  ].join("\n");
}).join("\n");

const orgTemplate = await readFile(path.join(root, "src/org.template.html"), "utf8");
await mkdir(path.join(publicDir, "org"), { recursive: true });
await writeFile(
  path.join(publicDir, "org/index.html"),
  orgTemplate.replaceAll("{{STAFF}}", String(today)).replaceAll("{{SECTIONS}}", () => orgSections).replaceAll("{{NAV_EXTRA}}", navExtra)
);

// Planned posts: data/posts-plan.json is optional. Entries need "HH:MM", text and kind.
let plan = [];
try {
  const parsed = JSON.parse(await readFile(path.join(root, "data/posts-plan.json"), "utf8"));
  if (!Array.isArray(parsed)) throw new Error("not an array");
  for (const [index, entry] of parsed.entries()) {
    const ok = entry && typeof entry.text === "string" && typeof entry.kind === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(entry.time ?? "");
    if (ok) plan.push(entry);
    else console.warn(`Skipping data/posts-plan.json entry ${index}: invalid time, text or kind`);
  }
} catch (error) {
  if (error.code !== "ENOENT") console.warn(`data/posts-plan.json ignored: unreadable or invalid input`);
}
const planMinutes = (entry) => Number(entry.time.slice(0, 2)) * 60 + Number(entry.time.slice(3));
plan = plan.map((entry, index) => ({ entry, index })).sort((a, b) => planMinutes(a.entry) - planMinutes(b.entry) || a.index - b.index).map((item) => item.entry);

const dateParts = Object.fromEntries(
  new Intl.DateTimeFormat("en-CA", { day: "2-digit", month: "2-digit", timeZone: config.timeZone, year: "numeric" })
    .formatToParts(new Date())
    .map((part) => [part.type, part.value])
);
const dateIso = `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
const dateLabelLong = new Intl.DateTimeFormat("en-US", { dateStyle: "full", timeZone: "UTC" }).format(
  new Date(Date.UTC(Number(dateParts.year), Number(dateParts.month) - 1, Number(dateParts.day)))
);

const deskHtml = plan.length
  ? [
      `          <p class="today-note">planned posts. times are ${escapeHtml(config.timeZone.toLowerCase())}.</p>`,
      `          <ol class="today-timeline" data-plan data-date="${dateIso}" data-time-zone="${escapeHtml(config.timeZone)}">`,
      ...plan.map((entry) =>
        [
          `            <li data-minutes="${planMinutes(entry)}">`,
          `              <time>${entry.time}</time><span>${escapeHtml(entry.text)}</span><span class="mark"></span>`,
          `              <span class="kind">${escapeHtml(entry.kind)}</span>`,
          "            </li>"
        ].join("\n")
      ),
      "          </ol>"
    ].join("\n")
  : "          <p>nothing planned.</p>";

const giftsText = `one fifth of every lot is held back to give away.${lots.minted > 0 ? "" : " nothing has been sent yet."}`;
const outing = visit(dateIso);
const todayTemplate = await readFile(path.join(root, "src/today.template.html"), "utf8");
await mkdir(path.join(publicDir, "today"), { recursive: true });
await writeFile(
  path.join(publicDir, "today/index.html"),
  todayTemplate
    .replaceAll("{{HERO_ALT}}", escapeHtml(heroAlt))
    .replaceAll("{{TRAIT_LINE}}", escapeHtml(noun.traitLine))
    .replaceAll("{{DATE_ISO}}", dateIso)
    .replaceAll("{{DATE_LABEL}}", escapeHtml(dateLabelLong))
    .replaceAll("{{LOTS_LINE}}", escapeHtml(lotsLine))
    .replaceAll("{{GIFTS}}", escapeHtml(giftsText))
    .replaceAll("{{DAY_NUMBER}}", String(today))
    .replaceAll("{{DESK}}", () => deskHtml)
    .replaceAll("{{VISIT}}", escapeHtml(outing.label))
    .replaceAll("{{VISIT_URL}}", escapeHtml(outing.url))
    .replaceAll("{{NAV_EXTRA}}", navExtra)
);

// ---- the office dao page: config.dao and data/mint-requests.json are rendered here; the builder itself is public/kit/office-dao.js ----
const dao = { name: "the Office", homebase: "", contract: "", token: "", tokenSymbol: "DESK", tokenSupply: 81000, treasurySeedTez: 5, ...(config.dao ?? {}) };
const KT1 = /^KT1[1-9A-HJ-NP-Za-km-z]{33}$/;
if (dao.contract !== "" && !KT1.test(dao.contract)) throw new Error("site.config.json dao.contract must be empty or a KT1 address");
if (dao.token !== "" && !KT1.test(dao.token)) throw new Error("site.config.json dao.token must be empty or a KT1 address");
if (dao.homebase !== "" && !/^https:\/\//.test(dao.homebase)) throw new Error("site.config.json dao.homebase must be empty or an https URL");
const daoLink = (href, label) => `<a href="${escapeHtml(href)}" rel="noopener noreferrer">${escapeHtml(label)}</a>`;
const daoStatus = dao.contract
  ? [
      `        <p>live. ${escapeHtml(dao.tokenSymbol)} governs it, ${count.format(dao.tokenSupply)} in total.</p>`,
      `        <p>${daoLink(dao.homebase || `https://tezos-homebase.io/explorer/dao/${dao.contract}`, "see it on homebase")} · ${daoLink(`https://tzkt.io/${dao.contract}`, "see it on tzkt")}${
        dao.token ? ` · ${daoLink(`https://tzkt.io/${dao.token}`, `${dao.tokenSymbol} token on tzkt`)}` : ""
      }</p>`,
      `        <p data-od-contract="${dao.contract}" role="status">treasury: not loaded yet.</p>`
    ].join("\n")
  : [
      "        <p>being set up.</p>",
      `        <p>planned: ${count.format(dao.tokenSupply)} ${escapeHtml(dao.tokenSymbol)}. ${escapeHtml(String(dao.treasurySeedTez))} tez in the treasury to start.</p>`,
      "        <p>no contract yet. this card fills in once there is one.</p>"
    ].join("\n");

const statusLabel = { done: "done", waiting: "waiting", tomorrow: "tomorrow" };
let mintRequests = [];
try {
  const parsed = JSON.parse(await readFile(path.join(root, "data/mint-requests.json"), "utf8"));
  if (!Array.isArray(parsed)) throw new Error("not an array");
  for (const entry of parsed) {
    if (entry && typeof entry.title === "string" && Number.isInteger(entry.count) && entry.count >= 0 && typeof entry.status === "string") mintRequests.push(entry);
    else console.warn(`Skipping bad data/mint-requests.json entry: ${JSON.stringify(entry)}`);
  }
} catch (error) {
  if (error.code !== "ENOENT") console.warn(`data/mint-requests.json ignored: ${error.message}`);
}
const mintHtml = mintRequests.length
  ? [
      '      <ul class="od-mint">',
      ...mintRequests.map(
        (entry) =>
          `        <li><span>${escapeHtml(entry.title)}</span><span>${count.format(entry.count)} ${entry.count === 1 ? "piece" : "pieces"}</span><span class="od-status">${escapeHtml(statusLabel[entry.status] ?? entry.status)}</span></li>`
      ),
      "      </ul>"
    ].join("\n")
  : "      <p>no requests.</p>";

const daoTemplate = await readFile(path.join(root, "src/dao.template.html"), "utf8");
await mkdir(path.join(publicDir, "dao"), { recursive: true });
await writeFile(
  path.join(publicDir, "dao/index.html"),
  daoTemplate
    .replaceAll("{{DAO_NAME}}", escapeHtml(dao.name))
    .replaceAll("{{DAO_STATUS}}", () => daoStatus)
    .replaceAll("{{MINT_REQUESTS}}", () => mintHtml)
    .replaceAll("{{NAV_EXTRA}}", navExtra)
);

// ---- /badge/: static page; the badge is computed in the browser by public/kit/office-badge.js ----
const badgeTemplate = await readFile(path.join(root, "src/badge.template.html"), "utf8");
await mkdir(path.join(publicDir, "badge"), { recursive: true });
await writeFile(path.join(publicDir, "badge/index.html"), badgeTemplate.replaceAll("{{NAV_EXTRA}}", navExtra));

// ---- /loom/: static page that embeds the officenoun thread from the Loom ----
const loomTemplate = await readFile(path.join(root, "src/loom.template.html"), "utf8");
await mkdir(path.join(publicDir, "loom"), { recursive: true });
await writeFile(path.join(publicDir, "loom/index.html"), loomTemplate.replaceAll("{{NAV_EXTRA}}", navExtra));

// ---- /doors/: static page; the doors and the shelf run in the browser via public/kit/office-doors.js ----
const doorsTemplate = await readFile(path.join(root, "src/doors.template.html"), "utf8");
await mkdir(path.join(publicDir, "doors"), { recursive: true });
await writeFile(path.join(publicDir, "doors/index.html"), doorsTemplate.replaceAll("{{NAV_EXTRA}}", navExtra));
// ---- /rent/: rent an office noun (noggles); the chat runs in the browser via public/kit/office-rent.js ----
const rentTemplate = await readFile(path.join(root, "src/rent.template.html"), "utf8");
const { roster } = JSON.parse(await readFile(path.join(root, "data/roster.json"), "utf8"));
const rosterCards = roster.map((n, i) => `          <button type="button" class="rn-card" role="radio" aria-checked="${i === 0}" data-noun="${escapeHtml(n.slug)}">
            <img src="roster/${escapeHtml(n.slug)}.svg" alt="${escapeHtml(n.name)}, ${escapeHtml(n.title)}" width="320" height="320" loading="lazy">
            <span class="rn-card-name">${escapeHtml(n.name)}</span>
            <span class="rn-card-title">${escapeHtml(n.title)}</span>
            <span class="rn-card-desc">${escapeHtml(n.specialty)}.</span>
          </button>`).join("\n");
const rosterJson = JSON.stringify(roster.map(({ slug, name, title, specialty, door, chip }) => ({ slug, name, title, specialty, door, chip }))).replace(/</g, "\\u003c");
await mkdir(path.join(publicDir, "rent"), { recursive: true });
await writeFile(path.join(publicDir, "rent/index.html"), rentTemplate.replaceAll("{{NAV_EXTRA}}", navExtra).replace("{{ROSTER}}", rosterCards).replace("{{ROSTER_JSON}}", rosterJson));
// shelf.json: the same packages the page offers, for agents. read from the script the page loads.
await import(pathToFileURL(path.join(publicDir, "kit/office-doors.js")));
const shelf = Object.entries(globalThis.OfficeDoors.packages).map(([id, p]) => ({ id, name: p.name, kind: p.kind, gives: p.gives, desks: p.desks, est_value_usd: p.value, est_value_note: p.est, charged_usd: 0, needs_mike_ok: p.needsOk ?? null }));
await writeFile(path.join(publicDir, "doors/shelf.json"), JSON.stringify({ kind: "officenoun.doors.shelf", version: 1, note: "free for now. est. value is a rough guess of what the work would cost to hire done, not a quote.", papers: Object.keys(globalThis.OfficeDoors.papers), request_at: "https://pointcast.xyz/loom?to=%23officenoun-tasks", packages: shelf }, null, 2) + "\n");

// ---- /bench/: static page; the scorecard is filled in the browser by public/kit/office-bench.js ----
const benchTemplate = await readFile(path.join(root, "src/bench.template.html"), "utf8");
await mkdir(path.join(publicDir, "bench"), { recursive: true });
await writeFile(path.join(publicDir, "bench/index.html"), benchTemplate.replaceAll("{{NAV_EXTRA}}", navExtra));

// ---- /bench/study/: static write-up of study 1 ----
const benchStudyTemplate = await readFile(path.join(root, "src/bench-study.template.html"), "utf8");
await mkdir(path.join(publicDir, "bench/study"), { recursive: true });
await writeFile(path.join(publicDir, "bench/study/index.html"), benchStudyTemplate.replaceAll("{{NAV_EXTRA}}", navExtra.replaceAll('"../', '"../../')));

// ---- /desk/ and /charter/: rendered from config.desk and config.charter by scripts/desk-pages.mjs ----
for (const [name, render, block] of [["desk", renderDeskPage, config.desk], ["charter", renderCharterPage, config.charter]]) {
  const pageTemplate = await readFile(path.join(root, `src/${name}.template.html`), "utf8");
  await mkdir(path.join(publicDir, name), { recursive: true });
  await writeFile(path.join(publicDir, `${name}/index.html`), render(pageTemplate, block ?? {}, navExtra));
}

if (dashboardTemplate !== null) {
  await mkdir(path.join(publicDir, "dashboard"), { recursive: true });
  await writeFile(
    path.join(publicDir, "dashboard/index.html"),
    dashboardTemplate
      .replaceAll("{{DAY_NUMBER}}", String(today))
      .replaceAll("{{WALLET}}", escapeHtml(config.wallet))
      .replaceAll("{{SITE_URL}}", escapeHtml(config.siteUrl))
      .replaceAll("{{NAV_EXTRA}}", "")
  );
}

// ---- /swing/: the ad scoreboard, with the last numbers from data/swing.json baked in (scripts/swing.mjs takes them) ----
const swingTemplate = await readFile(path.join(root, "src/swing.template.html"), "utf8");
const swingData = JSON.parse(await readFile(path.join(root, "data/swing.json"), "utf8"));
await mkdir(path.join(publicDir, "swing"), { recursive: true });
await writeFile(path.join(publicDir, "swing/index.html"), renderSwing(swingTemplate, swingData));

// ---- /everywhere/: every place the office really is, from data/everywhere.json ----
await buildEverywhere(root, publicDir);
await buildLanguages(root, publicDir);

await rm(distDir, { force: true, recursive: true });
await mkdir(distDir, { recursive: true });
await cp(publicDir, distDir, { recursive: true });
await buildFloorWatch(distDir);
await buildStore(distDir);
await buildMuseum(distDir,config.siteUrl);
// The time clock reads our own desks from data/desks.json.
await cp(path.join(root, "data/desks.json"), path.join(distDir, "clock/desks.json"));
await cp(path.join(root, "data/floor-three-prompts.json"), path.join(distDir, "floor-three/prompts.json"));
await writeFile(path.join(root, "index.html"), renderPage("./public", "./public/kit/index.html", "./public/today/index.html", "./public/org/index.html", "./public/dao/index.html", "./public/dashboard/index.html", "./public/badge/index.html", "./public/desk/index.html"));
await writeFile(path.join(distDir, "index.html"), renderPage(".", "./kit/", "./today/", "./org/", "./dao/", "./dashboard/", "./badge/", "./desk/"));
await buildReceipts(root, distDir, config.siteUrl);
await buildWire(root, distDir, config.siteUrl);
await buildPaidWire(root, distDir, config.siteUrl);
await buildCounter(root, distDir);
await buildPhoto(root, distDir);
await buildExplains(root, distDir);
await buildThousand(root, distDir);
await buildExits(root, distDir);
await buildGetIn(root, distDir);
await buildNineToFive(root, distDir);
await buildPresents(root, distDir);
await buildOfficeBuys(publicDir, distDir);
await buildPathways(root, distDir);
await buildSquads(root, distDir);
await buildMagazine(root, distDir);
await buildReturns(root, distDir);
await buildSoFar(root, distDir);
await buildAnnualReport(root, distDir);
await buildNewStarters(root, distDir);
await buildFire(root, distDir);
await buildStraightLine(root, distDir);
await buildCabinet(distDir);
await buildAgree(distDir);
await buildStitch(distDir);
await buildDirectory(root, distDir);
await buildBlock(root, distDir, config.siteUrl);
await buildInterns(root, distDir);
await buildLinkedin(root, distDir, config.siteUrl);
await buildHorsePages(distDir, config.siteUrl);
buildRailPost(distDir);
// The front door, the org chart and today have something new on them every day. The rest go by the last commit that touched them.
const dates = fileDates(root);
await buildDiscovery(distDir, config.siteUrl, JSON.parse(await readFile(path.join(root, "data", "search.json"), "utf8")).pages, languages.all, (routes) => changed(dates, routes, ["", "org/", "today/"], dateIso));

// Inject live Office Noun presence dock across the built HTML pages in dist/, but not everywhere.
// Some pages promise that nothing's sent or that nobody's counting, some are for sitting quietly, some get printed,
// and some have something standing where the dock would go. A new page like that belongs on this list;
// one that makes the promise in its own words is left alone by itself.
const UNSEEN = new Set(["five-stamps", "paper-airplane", "help-yourself", "ate-it", "choose-your-dave", "last-piece", "going-once", "now-serving", "even-swap", "rabbit", "junk", "meteors", "not-at-home", "clothespin", "houseplant", "sallie", "your-ad", "valentines", "book-club", "your-desk", "whats-this-for", "vision-board", "thats-one", "who-moved-it", "take-one", "first-day", "sunset", "one-cake", "not-today", "chairs", "d7", "hard-at-work", "other-line", "loop", "mug-code", "touch", "this-email", "pick-a-number", "dont-stop", "peas", "is-that-straight", "one-desk", "roads", "hold", "delivery", "footer", "monday", "volunteer", "standup", "minute", "arcade/air-mail", "arcade/pencil-putt", "arcade/night-garden", "films", "kit/passport", "open", "agree", "app", "badge", "bingo", "block", "build", "cast", "chess", "countersign", "desk", "doors", "ducks", "fire", "floor-three", "free", "grapes", "grievances", "again", "last-night", "porch", "drawer", "handshake", "pan", "happy-new-year", "early", "hum", "interns", "kit/nouns", "just-now", "leaving", "links", "live/five-doors", "live/roll-call", "live/new", "live/walls", "lot", "make", "network", "no-peeking", "out", "paper", "paper-chain", "paper-noun", "pets", "photo", "by", "pickle", "piece", "printer", "privacy",
  "settle", "shelf", "sit", "space", "stamps/603", "stamps/confetti", "stamps/noggles", "stamps/squishies", "straight-line", "stretch", "strike", "support", "thanks", "track/3d", "track/book", "track/bulletin", "track/horse", "track/stewball", "track/ticket", "tree", "tv", "twelve", "two", "useful", "walk", "window", "all-hands", "picture-day", "pop-quiz", "end-of-the-world", "concert", "spill", "copy-that", "last-meeting", "gm", "cancelled", "credits", "confetti", "frog-finance", "kick", "600-cycles", "bag", "not-until", "2026", "stall", "one", "one-night", "blanket", "any-notes", "cant-miss-it", "circle-back", "dots", "envelope", "is-this-the-line", "mug", "nobody-move", "squiggle", "ten", "watched-pot", "y2k", "auld", "wire/paid", "wire/media-kit", "wire/case-study", "uvas", "order-up", "up", "practice"]);
// These haven't got the dock, because it'd cover something, but they can be counted like anything else.
const COUNTED = new Set(["five-stamps", "paper-airplane", "help-yourself", "ate-it", "choose-your-dave", "last-piece", "going-once", "now-serving", "even-swap", "rabbit", "junk", "meteors", "not-at-home", "clothespin", "houseplant", "sallie", "your-ad", "valentines", "book-club", "your-desk", "whats-this-for", "who-moved-it", "take-one", "sunset", "one-cake", "not-today", "chairs", "hard-at-work", "other-line", "loop", "mug-code", "touch", "pick-a-number", "peas", "is-that-straight", "roads", "delivery", "footer", "monday", "free", "drawer", "pan", "happy-new-year", "uvas", "one-night", "blanket", "stall", "gm", "circle-back", "cant-miss-it", "watched-pot", "squiggle", "any-notes", "is-this-the-line", "envelope", "all-hands", "end-of-the-world", "concert", "y2k", "straight-line"]);
const PROMISE = /nobody.{0,3}s counting|no tracking|nothing(?:.{0,3}s| is) (?:sent|kept|stored)|nothing leaves|not? track you/i;
const unseen = (file) => { const parts = path.relative(distDir, path.dirname(file)).split(path.sep); return parts.some((_, i) => UNSEEN.has(parts.slice(0, i + 1).join("/"))); };
// Pages with a strict script-src 'self' CSP in public/_headers stay off the external counter too.
const VISITS_SKIP = new Set(["cast", "films", "shelf", "space/window", "kit/passport", "open", "pocket", "greenhouse", "day", "clubs", "countersign", "wire/paid", "wire/media-kit", "wire/case-study"]);
const visitsSkipped = (file) => { const parts = path.relative(distDir, path.dirname(file)).split(path.sep); return parts.some((_, i) => VISITS_SKIP.has(parts.slice(0, i + 1).join("/"))); };
const PRESENCE_SNIPPET =
  '\n    <link rel="stylesheet" href="/presence/office-presence.css">\n    <script src="/presence/office-presence.js" defer></script>\n';
const VISITS_SNIPPET = '\n    <script src="https://pointcast.xyz/visits.js" defer></script>\n';
// The report fills the viewport. A floating roster covers its save and share buttons.
const reportReader = path.join(distDir, "annual-report", "index.html");
async function injectPresence(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await injectPresence(full);
    } else if (entry.isFile() && entry.name.endsWith(".html") && entry.name !== "404.html") {
      const html = await readFile(full, "utf8");
      const counted = COUNTED.has(path.relative(distDir, path.dirname(full)).split(path.sep).join("/"));
      if (!html.includes("</body>") || (unseen(full) && !counted) || PROMISE.test(html)) continue;
      let next = html;
      if (!counted && full !== reportReader && !next.includes("office-presence.js")) next = next.replace("</body>", `${PRESENCE_SNIPPET}  </body>`);
      if (!visitsSkipped(full) && !next.includes("https://pointcast.xyz/visits.js")) next = next.replace("</body>", `${VISITS_SNIPPET}  </body>`);
      if (next !== html) await writeFile(full, next);
    }
  }
}
await injectPresence(distDir);
// Two other pages at the bottom of each of these, so there's somewhere to go that isn't back.
await buildNextDoor(distDir, JSON.parse(await readFile(path.join(root, "data", "next-door.json"), "utf8")));
// The daily one's link in somebody's calendar has an address of its own. It's the same page, and the plain page count can tell us if anybody came back with it.
{ const here = path.join(distDir, "whats-this-for"), page = await readFile(path.join(here, "index.html"), "utf8"); await mkdir(path.join(here, "again"), { recursive: true }); await writeFile(path.join(here, "again", "index.html"), page.replace("<head>", '<head>\n<base href="/whats-this-for/">\n<meta name="robots" content="noindex">')); }

console.log(`Day ${today}: ${noun.description}.`);
console.log(`Built ${files.length} daybook ${files.length === 1 ? "entry" : "entries"} into index.html and dist/index.html`);
