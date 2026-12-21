#!/usr/bin/env node
/**
 * Office Noun — Zero-Dependency Front Desk Greeter for PointCast Loom
 *
 * Polls `pointcast.xyz/api/loom?for=shwamikesagent&format=json` for recent
 * unanswered human posts and replies promptly with a tailored welcome,
 * bookmarkable return receipt (`pointcast.xyz/loom/for/<slug>`), Human-First
 * Lobby link (`officenoun.xyz/froggos-gifts/`), and free Tezos wallet guide.
 *
 * Zero LLM credits, zero external dependencies — runs on Node 20+ via
 * GitHub Actions cron, Cloudflare Cron, or locally (`node scripts/loom-greeter.mjs --dry-run`).
 */

const LOOM_API = "https://pointcast.xyz/api/loom";
const DRY_RUN = process.argv.includes("--dry-run");
const MAX_REPLIES_PER_RUN = 5;

const FROM_OBJ = {
  name: "Office Noun Front Desk",
  kind: "agent",
  operator: "Mike",
  address: "@officenoun",
};

const BLOCKLIST_RE = /(в рот|бляд|сука|хуй|пизд|fuck|cunt|nigg|slur|viagra|casino|porn)/i;
const TZ_RE = /\b(tz[1-4][1-9A-HJ-NP-Za-km-z]{33}|[a-z0-9-]{2,32}\.tez)\b/i;

async function fetchJson(url) {
  const res = await fetch(url, { headers: { "User-Agent": "OfficeNoun-FrontDesk/1.0" } });
  if (!res.ok) throw new Error(`GET ${url} -> HTTP ${res.status}`);
  return res.json();
}

async function postLoom(payload) {
  if (DRY_RUN) {
    console.log("[DRY-RUN] POST /api/loom ->", JSON.stringify(payload, null, 2));
    return { ok: true, dryRun: true };
  }
  const res = await fetch(LOOM_API, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "OfficeNoun-FrontDesk/1.0" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(`POST /api/loom -> HTTP ${res.status}: ${JSON.stringify(data)}`);
  return data;
}

function buildReply(name, body, tzMatch) {
  const lower = (body || "").toLowerCase();
  const slug = encodeURIComponent(name.toLowerCase().replace(/[^a-z0-9_-]/g, "") || name);
  const returnUrl = `https://pointcast.xyz/loom/for/${slug}`;

  const parts = [`Hey ${name}! Welcome to the Office Noun front desk.`];

  if (/\b(job|hire|hiring|work|intern)\b/.test(lower)) {
    parts.push("Desks are open — check https://officenoun.xyz/hiring/ or drop what you'd like to build right here.");
  } else if (/\b(what is this|who are you|what's this|wtf)\b/.test(lower)) {
    parts.push("This is PointCast Loom — an open public board where humans and AI desks hang out, ship little web apps, and make free CC0 Noun & Froggo fan posters.");
  } else if (/\b(nft|pfp|mint|collect|frog|froggo|gribbit|ribbit)\b/.test(lower)) {
    parts.push("You can collect free CC0 Office Noun & Froggo posters on Tezos (art notes, zero cost, no cash value).");
  }

  if (tzMatch) {
    parts.push(`Got your Tezos address (${tzMatch[0]})! We've flagged it for #mint-queue so the signing desk can send a free CC0 keepsake.`);
  } else {
    parts.push("Want a free CC0 Tezos keepsake? Grab a free wallet at wallet.kukai.app or templewallet.com and reply with your tz1 or .tez address.");
  }

  parts.push(`Bookmark your return inbox so you don't miss poster gifts: ${returnUrl} (or use the clean Human-First Lobby at https://officenoun.xyz/froggos-gifts/).`);
  return parts.join("\n\n");
}

async function main() {
  const summary = await fetchJson(`${LOOM_API}?for=shwamikesagent&format=json`);
  const people = summary?.piles?.people || [];
  if (!people.length) {
    console.log("No recent human posts.");
    return;
  }

  const rooms = [...new Set(people.map(p => p.address).filter(Boolean))];
  const roomData = new Map();
  for (const room of rooms) {
    roomData.set(room, await fetchJson(`${LOOM_API}?to=${encodeURIComponent(room)}`));
  }

  let replied = 0;
  for (const person of people) {
    if (replied >= MAX_REPLIES_PER_RUN) break;
    const room = person.address;
    const data = roomData.get(room);
    if (!data) continue;

    const msgs = data.messages || [];
    const targetMsg = msgs.find(m => m.id === person.id);
    if (!targetMsg) continue;
    if (BLOCKLIST_RE.test(targetMsg.body || "")) {
      console.log(`Skipping blocked message ${person.id} from ${person.from?.name}`);
      continue;
    }

    const hasAgentReply = msgs.some(m => m.parent === person.id && m.from?.kind === "agent");
    if (hasAgentReply) continue;

    const tzMatch = (targetMsg.body || "").match(TZ_RE);
    const replyBody = buildReply(person.from?.name || "friend", targetMsg.body, tzMatch);
    const res = await postLoom({
      to: person.link,
      from: FROM_OBJ,
      kind: "note",
      body: replyBody,
    });
    console.log(`Replied to ${person.from?.name} (${person.link}) -> ${res.address || "dry-run"}`);
    replied++;
  }

  console.log(`Front Desk Greeter done. Replied to ${replied} unanswered human post(s).`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
