#!/usr/bin/env node
/**
 * Office Noun Paid Wire · Operator Intake CLI
 *
 * Converts an exported brief JSON (officenoun.paid-wire-brief/v1) from /wire/paid/
 * into validated, ready-to-review draft artifacts. Zero network calls. Never posts.
 *
 * Usage:
 *   node scripts/paid-wire-intake.mjs <brief.json>           # dry run (prints summary JSON)
 *   node scripts/paid-wire-intake.mjs <brief.json> --out <dir>
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertOfficeSafe } from "./linkedin-desk.mjs";
import { validateWire } from "./wire.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ACCENT_MAP = {
  red: { main: "#d61f19", dark: "#8c100c" },
  gold: { main: "#b58300", dark: "#6e4e00" },
  blue: { main: "#2266c2", dark: "#144080" },
  teal: { main: "#1d8f7d", dark: "#0f594d" },
};
const VALID_TALENT = new Set(["mailbox", "phone", "calculator", "laptop", "calendar"]);
const COIN_ONLY_LOCK = new Set(["office-tv-break", "office-tv-chyron", "the-loom", "shortwave", "pointcast-chain", "linkedin", "the-walls"]);

const escXml = (v) => String(v ?? "")
  .replaceAll("&", "&amp;")
  .replaceAll("<", "&lt;")
  .replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;")
  .replaceAll("'", "&apos;");

const slugify = (v) => String(v ?? "wire-draft")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, "-")
  .replace(/^-+|-+$/g, "")
  .slice(0, 36) || "wire-draft";

function safeHttps(value) {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value !== "string") throw new Error("creative.link must be an https:// URL or null");
  const parsed = new URL(value);
  if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password || /[\s\\]/.test(value)) {
    throw new Error("creative.link must be a clean https:// URL");
  }
  return parsed.href;
}

function wrapLines(text, maxChars, maxLines) {
  const words = String(text ?? "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const lines = [];
  let cur = "";
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) {
      cur = next;
    } else if (lines.length < maxLines - 1) {
      if (cur) lines.push(cur);
      cur = w.length > maxChars ? w.slice(0, maxChars - 3) + "..." : w;
    } else {
      cur = cur ? `${cur.slice(0, Math.max(0, maxChars - 3))}...` : w.slice(0, maxChars - 3) + "...";
      break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines.length ? lines : [""];
}

export function detectCoinTerms(text) {
  try {
    assertOfficeSafe(text);
    return null;
  } catch (err) {
    return err.message;
  }
}

export function normalizeBrief(brief, paidWireData) {
  if (!brief || brief.schema !== "officenoun.paid-wire-brief/v1") {
    throw new Error("brief.schema must be officenoun.paid-wire-brief/v1");
  }
  if (brief.checkout !== null || brief.paymentsAccepted !== false) {
    throw new Error("pilot intake only accepts checkout: null and paymentsAccepted: false");
  }
  const c = brief.creative ?? {};
  const sponsor = String(c.sponsor ?? "").trim();
  const headline = String(c.headline ?? "").trim();
  const tickerLine = String(c.tickerLine ?? "").trim();
  const copy = String(c.copy ?? "").trim();
  if (!sponsor || !headline || !copy) throw new Error("creative.sponsor, headline, and copy are required");
  if (headline.length > 42) throw new Error("creative.headline exceeds 42 characters");
  if (tickerLine.length > 90) throw new Error("creative.tickerLine exceeds 90 characters");
  if (Buffer.byteLength(copy, "utf8") > 1900) throw new Error("creative.copy exceeds 1900 UTF-8 bytes");
  const link = safeHttps(c.link);

  const disclosure = String(brief.disclosure ?? "paid wire").trim();
  if (!/paid|sponsor|#ad/i.test(disclosure)) {
    throw new Error("disclosure must clearly state paid wire, sponsor, or #ad");
  }
  const hostNoun = VALID_TALENT.has(c.hostNoun) ? c.hostNoun : "phone";
  const crtAccent = Object.hasOwn(ACCENT_MAP, c.crtAccent) ? c.crtAccent : "red";

  const combinedText = [sponsor, headline, tickerLine, copy, link ?? ""].join("\n");
  const coinHit = detectCoinTerms(combinedText);
  const coinRelated = Boolean(brief.coinRelated || coinHit);
  const autoQuarantined = !brief.coinRelated && Boolean(coinHit);
  const distribution = coinRelated ? "wire-and-x" : "all-eligible";

  const rawChannels = Array.isArray(brief.channels) ? brief.channels : [];
  const requested = new Map(rawChannels.map((ch) => [ch.id, ch.state]));
  const channels = paidWireData.channels
    .filter((ch) => ["live", "operator", "restricted"].includes(ch.status))
    .map((ch) => {
      if (ch.status === "restricted") return { id: ch.id, state: "blocked", reason: "Protected room" };
      if (coinRelated && COIN_ONLY_LOCK.has(ch.id)) {
        return { id: ch.id, state: "blocked", reason: autoQuarantined ? "Auto-quarantined: coin/token term detected" : "Blocked by wire-and-x coin rule" };
      }
      if (coinRelated && ch.id === "the-floor") {
        return { id: ch.id, state: requested.get(ch.id) === "manual" ? "manual" : "off", reason: "Operator-controlled pump.fun relay" };
      }
      const st = requested.get(ch.id);
      return { id: ch.id, state: st === "on" ? "on" : "off", reason: st === "on" ? "Included in brief" : "Not selected" };
    });

  const pkg = paidWireData.packages.find((p) => p.id === brief.package?.id) ?? paidWireData.packages[0];
  const briefCanonical = JSON.stringify({
    schema: brief.schema,
    packageId: pkg.id,
    coinRelated,
    disclosure,
    creative: { sponsor, headline, tickerLine, copy, link, hostNoun, crtAccent },
  });
  const briefSha256 = createHash("sha256").update(briefCanonical).digest("hex");

  return {
    id: `${(paidWireData.asOf || "2026-12-28").slice(0, 10)}-${slugify(sponsor)}`.slice(0, 60),
    package: { id: pkg.id, name: pkg.name, proposedUsd: pkg.proposedUsd },
    coinRelated,
    autoQuarantined,
    coinReason: coinHit,
    distribution,
    disclosure,
    creative: { sponsor, headline, tickerLine, copy, link, hostNoun, crtAccent },
    channels,
    briefSha256,
  };
}

export function renderSlateSvg(norm, nounInnerSvg, { sample = true } = {}) {
  const accent = ACCENT_MAP[norm.creative.crtAccent] ?? ACCENT_MAP.red;
  const bug = norm.coinRelated ? `WIRE + X${sample ? " · SAMPLE" : ""}` : `CH. 1${sample ? " · SAMPLE" : ""}`;
  const kicker = `${norm.disclosure.toUpperCase()} · ${norm.creative.sponsor.toUpperCase()}`;
  const headLines = wrapLines(norm.creative.headline.toUpperCase(), 24, 2);
  const subLines = wrapLines((norm.creative.tickerLine || norm.creative.copy).toUpperCase(), 54, 2);
  const inner = nounInnerSvg
    .replace(/<\?xml[^>]*\?>/gi, "")
    .replace(/^[\s\S]*?<svg[^>]*>/i, "")
    .replace(/<\/svg>\s*$/i, "");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720" role="img" aria-label="${escXml(`${norm.creative.sponsor}: ${norm.creative.headline}`)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#18284e"/>
      <stop offset="65%" stop-color="#0b1020"/>
      <stop offset="100%" stop-color="#1d1020"/>
    </linearGradient>
    <pattern id="scan" width="8" height="4" patternUnits="userSpaceOnUse">
      <rect width="8" height="1" fill="#ffffff" fill-opacity="0.045"/>
    </pattern>
  </defs>
  <rect width="1280" height="720" fill="url(#bg)"/>
  <rect width="1280" height="720" fill="url(#scan)"/>
  <rect x="0" y="0" width="740" height="18" fill="${accent.main}"/>
  <rect x="740" y="0" width="310" height="18" fill="#f2b705"/>
  <rect x="1050" y="0" width="230" height="18" fill="#67c4e8"/>
  <g transform="translate(56 46)">
    <polygon points="10,0 320,0 310,48 0,48" fill="${accent.main}"/>
    <polygon points="0,48 310,48 308,56 -2,56" fill="${accent.dark}"/>
    <text x="160" y="33" text-anchor="middle" fill="#fff6de" font-family="Arial Narrow, Helvetica, sans-serif" font-weight="700" font-size="24" letter-spacing="2">${escXml(bug)}</text>
  </g>
  <rect x="1008" y="46" width="216" height="48" fill="#060912" stroke="#f2b705" stroke-width="2"/>
  <text x="1116" y="79" text-anchor="middle" fill="#f2b705" font-family="Menlo, ui-monospace, monospace" font-weight="700" font-size="24">00:00:30:00</text>
  <g transform="translate(56 392)">
    <rect x="0" y="0" width="268" height="268" fill="#d5d7e1" stroke="#f2b705" stroke-width="8"/>
    <svg x="10" y="10" width="248" height="248" viewBox="0 0 320 320" shape-rendering="crispEdges">${inner}</svg>
  </g>
  <g transform="translate(362 410)">
    <rect x="0" y="0" width="862" height="250" fill="#0b1020" fill-opacity="0.95" stroke="#f2b705" stroke-width="4"/>
    <rect x="0" y="0" width="16" height="250" fill="${accent.main}"/>
    <rect x="16" y="0" width="846" height="46" fill="${accent.main}"/>
    <text x="38" y="31" fill="#fff6de" font-family="Arial Narrow, Helvetica, sans-serif" font-weight="700" font-size="23" letter-spacing="1.6">${escXml(kicker.slice(0, 62))}</text>
${headLines.map((line, i) => `    <text x="38" y="${104 + i * 52}" fill="#f2b705" font-family="Arial Narrow, Helvetica, sans-serif" font-weight="700" font-size="48" letter-spacing="1">${escXml(line)}</text>`).join("\n")}
${subLines.map((line, i) => `    <text x="38" y="${182 + i * 32}" fill="#fff6de" font-family="Menlo, ui-monospace, monospace" font-weight="600" font-size="22">${escXml(line)}</text>`).join("\n")}
  </g>
  <rect x="0" y="702" width="1280" height="18" fill="#f2b705"/>
</svg>
`;
}

export function renderThreadMarkdown(norm) {
  const risk = norm.coinRelated ? " Holdings/fees disclosed. You can lose everything you put in." : "";
  const p1 = `${norm.disclosure} · ${norm.creative.sponsor} · ${norm.creative.headline}. ${norm.creative.copy}`.replace(/\s+/g, " ").trim();
  const p2 = norm.coinRelated
    ? `Distribution locked to wire-and-x (skips Shortwave, devnet chain, LinkedIn, Ch. 1 tickers, and The Walls).${risk}`
    : "Permanent archive at officenoun.xyz/wire/paid/ · draft template, nothing posted or charged.";
  const p3 = norm.creative.link ? `Link: ${norm.creative.link}` : "Link: (add verified https:// link before posting)";
  return `# Draft X thread · ${norm.creative.sponsor}

- Distribution: \`${norm.distribution}\`
- Auto-quarantined: \`${norm.autoQuarantined}\`${norm.coinReason ? ` (${norm.coinReason})` : ""}
- Host Noun: \`${norm.creative.hostNoun}\` (whole character)

## 1/3 (${p1.length} / 280 chars)
${p1}

## 2/3 (${p2.length} / 280 chars)
${p2}

## 3/3 (${p3.length} / 280 chars)
${p3}

## Alt text
Whole Office Noun (${norm.creative.hostNoun}) beside a 1981-style broadcast chyron for ${norm.creative.sponsor}: ${norm.creative.headline}. Label: ${norm.disclosure}.
`;
}

export function buildIntakeBundle(brief, paidWireData, nounInnerSvg, { now = new Date().toISOString(), siteUrl = "https://officenoun.xyz", sample = true } = {}) {
  const norm = normalizeBrief(brief, paidWireData);
  const fullText = `${norm.disclosure} · ${norm.creative.sponsor}\n\n${norm.creative.headline}\n\n${norm.creative.copy}${norm.coinRelated ? "\n\nCoin dispatch locked to wire-and-x. You can lose everything you put in." : ""}`;
  const shortText = `${norm.disclosure} · ${norm.creative.sponsor}: ${norm.creative.headline}. ${norm.creative.copy}`.replace(/\s+/g, " ").trim().slice(0, 280);
  const wireEntry = {
    id: norm.id,
    at: now,
    text: Buffer.byteLength(fullText, "utf8") <= 1900 ? fullText : norm.creative.copy,
    short: shortText,
    ...(norm.coinRelated ? { distribution: "wire-and-x" } : {}),
    picture: `${siteUrl}/wire/media-kit/card.png`,
    alt: `Whole Office Noun (${norm.creative.hostNoun}) beside a broadcast chyron for ${norm.creative.sponsor}: ${norm.creative.headline}.`,
    ...(norm.creative.link ? { link: norm.creative.link } : {}),
    copies: {},
  };
  validateWire([wireEntry]);

  let linkedinDraft = null;
  let linkedinBlockedReason = null;
  if (norm.coinRelated) {
    linkedinBlockedReason = norm.coinReason || "Marked coin-related; LinkedIn is strictly non-coin.";
  } else {
    const liText = `${norm.disclosure}: ${norm.creative.sponsor}\n\n${norm.creative.headline}. ${norm.creative.copy}${norm.creative.link ? `\n\n${norm.creative.link}` : ""}\n\nDrafted with AI desk tooling, pending human approval before publishing. Art is CC0.`;
    const check = detectCoinTerms(liText);
    if (check) {
      linkedinBlockedReason = check;
    } else {
      linkedinDraft = { id: norm.id, status: "draft", sponsored: true, disclosure: norm.disclosure, text: liText, link: norm.creative.link };
    }
  }

  const receiptTemplate = {
    schema: "officenoun.paid-wire-receipt/v1",
    id: `DRAFT-${norm.id}`,
    sample,
    status: "draft-not-published",
    issuedAt: now,
    briefSha256: norm.briefSha256,
    sponsor: norm.creative.sponsor,
    packageId: norm.package.id,
    proposedUsd: norm.package.proposedUsd,
    paidUsd: 0,
    coinRelated: norm.coinRelated,
    autoQuarantined: norm.autoQuarantined,
    distribution: norm.distribution,
    disclosure: norm.disclosure,
    channels: norm.channels.map((ch) => ({ id: ch.id, state: ch.state, reason: ch.reason, proofUrl: null })),
    audienceMetrics: "not-measured-yet",
    notes: "Fill proofUrl entries only after verifying live published URLs. Never report bots or page hits as human viewers.",
  };

  return {
    normalized: norm,
    wireEntry,
    threadMarkdown: renderThreadMarkdown(norm),
    linkedinDraft,
    linkedinBlockedReason,
    slateSvg: renderSlateSvg(norm, nounInnerSvg, { sample }),
    receiptTemplate,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  const file = args[0];
  if (!file || file.startsWith("--")) {
    console.error("usage: node scripts/paid-wire-intake.mjs <brief.json> [--out <dir>]");
    process.exit(2);
  }
  const outIdx = args.indexOf("--out");
  const outDir = outIdx >= 0 ? args[outIdx + 1] : null;
  if (outIdx >= 0 && !outDir) {
    console.error("missing directory after --out");
    process.exit(2);
  }
  const brief = JSON.parse(await readFile(file, "utf8"));
  const paidWireData = JSON.parse(await readFile(path.join(ROOT, "data/paid-wire.json"), "utf8"));
  const host = VALID_TALENT.has(brief.creative?.hostNoun) ? brief.creative.hostNoun : "phone";
  const nounSvg = await readFile(path.join(ROOT, `public/nouns/${host}.svg`), "utf8");
  const bundle = buildIntakeBundle(brief, paidWireData, nounSvg, { sample: true });

  if (outDir) {
    await mkdir(outDir, { recursive: true });
    await writeFile(path.join(outDir, "wire-entry.json"), JSON.stringify(bundle.wireEntry, null, 2) + "\n");
    await writeFile(path.join(outDir, "x-thread.md"), bundle.threadMarkdown);
    await writeFile(path.join(outDir, "linkedin-draft.json"), JSON.stringify({ draft: bundle.linkedinDraft, blockedReason: bundle.linkedinBlockedReason }, null, 2) + "\n");
    await writeFile(path.join(outDir, "slate-1280x720.svg"), bundle.slateSvg);
    await writeFile(path.join(outDir, "delivery-receipt.template.json"), JSON.stringify(bundle.receiptTemplate, null, 2) + "\n");
  }
  console.log(JSON.stringify({
    id: bundle.normalized.id,
    distribution: bundle.normalized.distribution,
    coinRelated: bundle.normalized.coinRelated,
    autoQuarantined: bundle.normalized.autoQuarantined,
    briefSha256: bundle.normalized.briefSha256,
    linkedinAllowed: Boolean(bundle.linkedinDraft),
    writtenTo: outDir || null,
    mode: outDir ? "draft-bundle-written" : "dry-run",
  }, null, 2));
}
