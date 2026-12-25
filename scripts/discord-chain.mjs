// Tells the office's Discord what just happened on the chain:
//   1. a picture by somebody else reached the office, and the office signed for it (officenoun.xyz/wall)
//   2. pictures the office made went to new homes
//   3. somebody glued a strip on the paper chain (officenoun.xyz/paper-chain)
//
//   node scripts/discord-chain.mjs --dry    says what it would do. reads the chain, not Discord. no token needed.
//   node scripts/discord-chain.mjs          does it. reads DISCORD_TOKEN, and DISCORD_GUILD_ID if set.
//
// It never says who, never a wallet and never a price. Nothing is stored: the last thing it said is read back out of
// the room. The log is public, so it only holds counts.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { connect, findGuild } from "./discord-posts.mjs";
import { OFFICE, TZKT, arrivals, keyOf, link, picture, signedFor } from "../public/wall/chain.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
export const ROOMS = { wall: "tezos-and-art", moved: "tezos-and-art", chain: "what-everybody-made", spotted: "what-everybody-made" };
export const PIECES_A_RUN = 20;
export const PIECES_A_MESSAGE = 6;
export const MOVED_EVERY = 3 * HOUR;
export const MADE_HERE = ["KT1QUWUbYFM7f47ZyUtXjxJVUv7GmeboUA6p", "KT1JmXsLWnLFWc2quAL3ju5wPup8yZxMMem5", "KT1Ukzf4NfxjotdzXBRUvC3qtC2jgT4H5cie"];
export const SPOTTED = "https://pointcast.xyz/api/spotted";
export const PAPER = "https://pointcast.xyz/api/paper-chain";
const NAVY = 0x13204d;

/** Words from outside, safe to say in a room: no pings, no links, no formatting. */
export function say(value, max = 100) {
  const s = String(value ?? "")
    .normalize("NFC")
    .replace(/<[@#:/at][^>]*>/g, " ")
    .replace(/[\p{Cc}\u200b-\u200c\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]+/gu, " ")
    .replace(/[@＠]/g, "")
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/\S*/gi, "(link)")
    .replace(/\b[\w-]+(?:\.[\w-]+)*\.(?:com|net|org|xyz|io|gg|co|app|me|ru|ly|fun|link)\b(?:\/\S*)?/gi, "(link)")
    .replace(/\s+/g, " ")
    .trim();
  const chars = [...s];
  return (chars.length > max ? `${chars.slice(0, max - 1).join("").trimEnd()}…` : s).replace(/[\\*_~`|>[\]()#<-]/g, "\\$&").replace(/\\\(link\\\)/g, "(link)");
}

const button = (label, url) => [{ type: 1, components: [{ type: 2, style: 5, label, url }] }];
const message = (embed, foot, components) => ({
  embeds: [{ color: NAVY, ...embed, footer: { text: foot } }],
  components,
  allowed_mentions: { parse: [] }
});

export const wallFoot = (p) => `wall ${p.c.slice(0, 8)} ${p.t.slice(0, 40)}`;

export function wallMessage(p) {
  return message(
    {
      title: "there's a new picture up",
      description: `${say(p.name)}\n${p.by ? `by ${say(p.by, 60)}` : "there's no name on the wallet"}`,
      image: { url: p.pic ? `https://officenoun.xyz/wall/art/${p.pic}` : picture(p.c, p.t) }
    },
    wallFoot(p),
    [{ type: 1, components: [{ type: 2, style: 5, label: "the picture", url: link(p.c, p.t) }, { type: 2, style: 5, label: "the wall", url: "https://officenoun.xyz/wall/" }] }]
  );
}

/** Several at once go up together, a few to a message, instead of one ding each. */
export function wallMessages(pieces) {
  if (pieces.length < 3) return pieces.map(wallMessage);
  const out = [];
  for (let i = 0; i < pieces.length; i += PIECES_A_MESSAGE) {
    const some = pieces.slice(i, i + PIECES_A_MESSAGE);
    out.push({
      content: i ? "" : `${pieces.length} new pictures are up on the wall. other people made them.`,
      embeds: some.map((p) => ({ ...wallMessage(p).embeds[0], title: say(p.name), url: link(p.c, p.t), description: p.by ? `by ${say(p.by, 60)}` : "there's no name on the wallet" })),
      components: i + PIECES_A_MESSAGE >= pieces.length ? button("the wall", "https://officenoun.xyz/wall/") : [],
      allowed_mentions: { parse: [] }
    });
  }
  return out;
}

/** Which of these transfers are one of our pictures reaching somebody who isn't us. */
export function newHomes(transfers) {
  return transfers.filter((t) => t.from?.address && /^tz[1-4]/.test(t.to?.address ?? "") && !OFFICE.includes(t.to.address) && t.token?.metadata?.name);
}

export function movedMessage(homes, last) {
  const titles = new Map();
  for (const t of homes) {
    const key = `${t.token.contract.address}/${t.token.tokenId}`;
    const n = Number(t.amount) || 1;
    const had = titles.get(key);
    titles.set(key, { n: (had?.n ?? 0) + n, name: t.token.metadata.name, c: t.token.contract.address, t: t.token.tokenId });
  }
  const list = [...titles.values()].sort((a, b) => b.n - a.n);
  const total = list.reduce((n, x) => n + x.n, 0);
  const lines = list.slice(0, 8).map((x) => `${say(x.name, 80).toLowerCase()}${x.n > 1 ? ` (${x.n})` : ""}`);
  if (list.length > 8) lines.push(`and ${list.length - 8} more`);
  return message(
    { title: total === 1 ? "one of ours went home with somebody" : `${total} of ours went home with somebody`, description: lines.join("\n"), image: { url: picture(list[0].c, list[0].t) } },
    `moved ${last}`,
    button("see it", link(list[0].c, list[0].t))
  );
}

/** Strips come as [number, seconds, name, words, fingerprint, hidden]. */
export function paperMessage(strips, end) {
  const lines = strips.slice(-6).map((s) => `${s[0]}. ${say(s[3], 80)}\n${say(s[2], 30)}`);
  return message(
    { title: strips.length === 1 ? "somebody glued one on" : `${strips.length} more strips on the paper chain`, description: lines.join("\n\n") },
    `paper ${end}`,
    button("glue one on", "https://officenoun.xyz/paper-chain/")
  );
}

/** Sightings come as [id, sheet, seconds, place, name], newest first. */
export function spottedMessage(seen) {
  const lines = seen.slice(0, 6).map((s) => `no. ${Number(s[1])}: ${say(s[3], 60)}${s[4] ? `\nseen by ${say(s[4], 30)}` : ""}`);
  return message(
    { title: seen.length === 1 ? "somebody spotted one" : `${seen.length} of ours were spotted`, description: lines.join("\n\n") },
    `spotted ${seen[0][0]}`,
    button("print one", "https://officenoun.xyz/spotted/")
  );
}

/** The highest number the bot has said after a word, and when it said it. */
export function lastSaid(messages, me, word) {
  let best = null;
  for (const m of messages) {
    const found = m.author?.id === me && String(m.embeds?.[0]?.footer?.text ?? "").match(new RegExp(`^${word} (\\d{1,20})$`));
    if (found && (!best || Number(found[1]) > best.n)) best = { n: Number(found[1]), at: Date.parse(m.timestamp) };
  }
  return best;
}

async function json(fetcher, url) {
  const res = await fetcher(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`${new URL(url).hostname} said ${res.status}`);
  return res.json();
}

/** What's happened, given what the rooms already say. `listed` is the wall's own list, for the names and pictures we have. `said` is { wall:Set, moved, paper }. */
export async function news({ fetcher, now, listed, said }) {
  const out = [];
  const trouble = [];
  try {
    const since = new Date(now - 2 * DAY).toISOString();
    const fresh = (await arrivals(fetcher, since)).map((p) => ({ ...p, ...listed.get(keyOf(p)) })).filter((p) => !said.wall.has(wallFoot(p)));
    const ours = [];
    for (const p of fresh.reverse()) {
      if (ours.length === PIECES_A_RUN) break;
      if (await signedFor(fetcher, p)) ours.push(p);
    }
    for (const body of wallMessages(ours)) out.push({ room: ROOMS.wall, what: body.embeds.length === 1 ? "a picture" : `${body.embeds.length} pictures`, body });
  } catch {
    trouble.push("the wall");
  }
  try {
    if (!said.moved || now - said.moved.at >= MOVED_EVERY) {
      const from = said.moved ? `id.gt=${said.moved.n}` : `timestamp.gt=${new Date(now - 6 * HOUR).toISOString()}`;
      const all = await json(fetcher, `${TZKT}/tokens/transfers?token.contract.in=${MADE_HERE.join(",")}&${from}&sort.asc=id&limit=500`);
      const homes = newHomes(all);
      if (homes.length) out.push({ room: ROOMS.moved, what: "new homes", body: movedMessage(homes, all.at(-1).id) });
    }
  } catch {
    trouble.push("new homes");
  }
  try {
    const { strips } = await json(fetcher, PAPER);
    const after = said.paper ? said.paper.n : null;
    // the first time, only the last day's
    const fresh = strips.filter((s) => s[0] > 0 && !s[5] && s[3] && (after === null ? s[1] * 1000 > now - DAY : s[0] > after));
    if (fresh.length) out.push({ room: ROOMS.chain, what: "the paper chain", body: paperMessage(fresh, fresh.at(-1)[0]) });
  } catch {
    trouble.push("the paper chain");
  }
  try {
    const { latest } = await json(fetcher, SPOTTED);
    const after = said.spotted ? said.spotted.n : null;
    const fresh = latest.filter((s) => (after === null ? s[2] * 1000 > now - DAY : s[0] > after));
    if (fresh.length) out.push({ room: ROOMS.spotted, what: "sightings", body: spottedMessage(fresh) });
  } catch {
    trouble.push("sightings");
  }
  return { out, trouble };
}

const listed = async () => new Map(JSON.parse(await readFile(path.join(root, "public/wall/pieces.json"), "utf8")).pieces.map((p) => [keyOf(p), p]));

export async function tell({ api, guildId, fetcher = fetch, now = Date.now(), log = console.log, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  const me = await api("GET", "/users/@me");
  guildId = await findGuild({ api, guildId });
  const rooms = (await api("GET", `/guilds/${guildId}/channels`)).filter((c) => c.type === 0 || c.type === 5);
  const recent = new Map();
  for (const name of new Set(Object.values(ROOMS))) {
    const room = rooms.find((c) => c.name === name);
    // without the room we can't know what's been said, so say nothing at all
    if (!room) return log(`note: no room called ${name}. nothing said.`);
    recent.set(name, { id: room.id, messages: await api("GET", `/channels/${room.id}/messages?limit=100`) });
  }
  const said = {
    wall: new Set(recent.get(ROOMS.wall).messages.filter((m) => m.author?.id === me.id).flatMap((m) => (m.embeds ?? []).map((e) => e.footer?.text))),
    moved: lastSaid(recent.get(ROOMS.moved).messages, me.id, "moved"),
    paper: lastSaid(recent.get(ROOMS.chain).messages, me.id, "paper"),
    spotted: lastSaid(recent.get(ROOMS.spotted).messages, me.id, "spotted")
  };
  const { out, trouble } = await news({ fetcher, now, listed: await listed(), said });
  for (const t of trouble) log(`note: couldn't read ${t} this time.`);
  if (!out.length) return log("nothing new.");
  for (const [i, item] of out.entries()) {
    if (i) await sleep(1000);
    await api("POST", `/channels/${recent.get(item.room).id}/messages`, item.body);
    log(`said something about ${item.what} in ${item.room}`);
  }
}

export async function main(argv = process.argv.slice(2), env = process.env, log = console.log) {
  if (argv.includes("--dry")) {
    const { out, trouble } = await news({ fetcher: fetch, now: Date.now(), listed: await listed(), said: { wall: new Set(), moved: null, paper: null } });
    log("dry run. nothing is sent.");
    for (const t of trouble) log(`couldn't read ${t}.`);
    for (const item of out) log(argv.includes("--show") ? JSON.stringify(item, null, 1) : `would say something about ${item.what} in ${item.room}`);
    return;
  }
  await tell({ ...connect(env), log });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
