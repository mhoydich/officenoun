// Keeps the rooms safe: takes scams and dangerous links down, and puts whoever posted them outside.
//
//   node scripts/discord-guard.mjs            looks at the last hour. Every ten minutes, from the workflow.
//   OUT="ROOM/MESSAGE_ID ..."                 takes these down and puts whoever wrote them outside
//   OUT="person/MARK ..."                     the same for somebody whose message is already gone. MARK is markOf(their id)
//   BACK="CODE ..."                           lets somebody back in, with the code from the sealed report
//
// "Outside" is a role that can't see any room. Nobody's banned, so a mistake takes a minute to put right.
// The log is public. It says how many and where, never who or what. The rest is printed sealed, for the desk.
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";
import { connect, findGuild, timeOf } from "./discord-posts.mjs";
import { seal } from "./discord-read.mjs";
import { wanted } from "./discord-tidy.mjs";

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
export const OUTSIDE = "outside";
const CREW = ["front desk", "crew"];
const HIDDEN = (1n << 10n) | (1n << 11n) | (1n << 6n) | (1n << 38n); // see the room, write, react, write in threads

/** Ours, and the places people here link to every day. */
export const FINE = [
  "officenoun.xyz", "officenoun.com", "officenoun.pages.dev", "pointcast.xyz", "elsegundo.xyz", "nounsmoney.xyz", "industrynext.xyz", "tonebloom.xyz", "thasher.xyz", "passportz.xyz", "stampz.xyz", "frogfinance.fun", "greenrush.click",
  "x.com", "twitter.com", "youtube.com", "youtu.be", "github.com", "wikipedia.org", "wikimedia.org", "tenor.com", "giphy.com", "discord.com", "discordapp.com", "discordapp.net", "spotify.com", "soundcloud.com", "bandcamp.com", "instagram.com", "tiktok.com", "reddit.com", "medium.com", "substack.com", "google.com", "apple.com",
  "objkt.com", "teia.art", "fxhash.xyz", "tzkt.io", "kukai.app", "templewallet.com", "tezos.com", "nouns.wtf", "nouns.com", "opensea.io", "foundation.app", "zora.co", "etherscan.io", "basescan.org", "solscan.io", "phantom.com", "phantom.app", "metamask.io", "pump.fun", "dexscreener.com", "coingecko.com", "moonshot.money", "turf.dev", "zed.run", "nytimes.com", "gov"
];
/** Names worth copying. A domain that nearly says one of these, and isn't it, is up to something. */
const COPIED = ["officenoun", "pointcast", "nounsmoney", "discord", "metamask", "phantom", "opensea", "objkt", "kukai", "pumpfun", "solscan", "etherscan", "coinbase", "uniswap", "ledger", "trezor", "trustwallet", "walletconnect", "steamcommunity"];
const SHORT = ["bit.ly", "tinyurl.com", "cutt.ly", "is.gd", "rb.gy", "t.ly", "shorturl.at", "goo.su", "ow.ly", "tiny.cc", "v.gd", "s.id", "bl.ink", "lnkd.in", "clck.ru"];
const CHATS = /^(?:t\.me|telegram\.me|telegram\.dog|wa\.me|chat\.whatsapp\.com|discord\.gg)$/;
const OURS = "qsuqxerkvd";
const PROGRAM = /\.(?:exe|scr|bat|cmd|msi|jar|apk|vbs|ps1|dmg|pkg|iso|lnk)(?:$|[?#])/i;

const plain = (text) => String(text ?? "").normalize("NFKC").replace(/[\u200b-\u200f\u2060-\u2064\ufeff\u00ad]/g, "").replace(/\bhxxp/gi, "http");
/** A capital I standing in for an l, a 0 for an o. "oId waIIet" is somebody hoping a filter can't read. */
const read = (text) => plain(text).replace(/(?<=[A-Za-z])I|I(?=[a-z])/g, "l").replace(/(?<=[A-Za-z])0|0(?=[A-Za-z]{2})/g, "o").replace(/(?<=[a-z])1|1(?=[a-z]{2})/g, "l");
/** "0ffice-n0un" and "officenoun" come out the same. */
const flat = (s) => s.toLowerCase().replace(/0/g, "o").replace(/[1l!|]/g, "i").replace(/3/g, "e").replace(/5/g, "s").replace(/rn/g, "m").replace(/vv/g, "w").replace(/[^a-z]/g, "");
const under = (host, list) => list.some((d) => host === d || host.endsWith(`.${d}`));

/** Every link in a message: with https, without it, and behind a pretty label. */
export function links(text) {
  const out = [];
  for (const m of plain(text).matchAll(/(?:https?:\/\/)?((?:[a-z0-9\u00a1-\uffff-]{1,63}\.)+[a-z\u00a1-\uffff]{2,24}|\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?(\/[^\s<>)\]]*)?/gi)) {
    const bare = !/^https?:/i.test(m[0]);
    const host = m[1].toLowerCase().replace(/^www\./, "");
    // "wait.what" and "v2.1.0.3" aren't links unless somebody wrote them as one
    if (bare && !m[2] && !/\.(?:com|net|org|xyz|io|app|gg|me|co|ru|fun|site|online|top|click|link|live|info|dev|finance|exchange)$/.test(host)) continue;
    out.push({ host, path: m[2] ?? "", url: m[0] });
  }
  return out;
}

/** What's wrong with a link, if anything. */
export function badLink({ host, path, url }) {
  if (under(host, FINE)) return host.startsWith("discord") && /^\/invite\//.test(path) && !path.toLowerCase().includes(OURS) ? "an invite to another server" : null;
  if (/^\d+(?:\.\d+){3}$/.test(host)) return "a bare address";
  if (host.includes("xn--") || /[^\x00-\x7f]/.test(host)) return "lookalike letters";
  if (CHATS.test(host)) return path.toLowerCase().includes(OURS) ? null : "an invite to another server";
  const name = flat(host.split(".").slice(0, -1).join(""));
  if (COPIED.some((c) => name.includes(flat(c)))) return "pretending to be somewhere else";
  if (PROGRAM.test(url)) return "a program to download";
  if (under(host, SHORT)) return "a short link";
  return null;
}

const ASKS = [
  ["buying wallets", /\b(?:buy|buying|purchas\w+|rent|renting|pay(?:ing)? for|sell me|need|want|looking for)\b.{0,40}\b(?:old|empty|aged|used|unused|dead|inactive|verified)\b.{0,24}\b(?:wallets?|accounts?)\b.{0,160}\b(?:buy|pay|sol|eth|usdt?|usdc|btc|dm|inbox|telegram|whatsapp|\$)/is],
  ["asking for secret words", /\b(?:send|share|enter|import|paste|type|give|submit|confirm|validate|provide)\b.{0,40}\b(?:(?:seed|recovery|secret|mnemonic|backup)\s*(?:phrase|words?)|private\s*keys?|12\s*words)\b/i],
  ["wallet trick", /\b(?:connect|validate|verify|sync|synchroni[sz]e|rectify|restore|migrate)\s+(?:your|ur)\s+(?:\w+\s+)?wallet\b/i],
  ["free money", /\b(?:claim|grab|get|receive)\b.{0,24}\b(?:airdrop|reward|nitro|giveaway|free\s+(?:tokens?|mint|crypto|eth|sol|usdt|btc))\b/i],
  ["easy profit", /\b(?:earn|make|profit)\b.{0,30}(?:\$\s?\d|\d+\s?(?:\$|usd|%|k\b|eth|sol|btc)).{0,60}\b(?:day|daily|week|weekly|hours?|dm|telegram|whatsapp|inbox)\b/i],
  ["fake help", /\b(?:open|create|raise|submit)\b.{0,12}\b(?:a\s+)?(?:support\s+)?ticket\b|\bcontact\b.{0,20}\b(?:support|admin|moderator)\b.{0,30}\b(?:dm|here|below|link)\b/i]
];
/** Telling somebody not to do it isn't doing it. */
const WARNING = /\b(?:never|don'?t|do not|nobody|no one|beware|careful|scam|scams|scammer|is this|won'?t)\b/i;

const POSING = /(?:\bsupport\b|moderator|\bmods?\b|help\s?desk|\badmin(?:istrator)?s?(?![a-z])|office\s?noun|front\s?desk|pointcast)/i;

/**
 * What to do about one message.
 *   keep   leave it alone
 *   down   take it down
 *   out    take it down, and put whoever wrote it outside
 *   look   leave it, and tell the desk
 */
export function judge(message, { crew = false, known = false, copies = 1, now = Date.now() } = {}) {
  const say = (act, why) => ({ act, why });
  if (crew) return say("keep", "crew");
  const text = plain(message.content);
  const files = (message.attachments ?? []).map((a) => a.filename ?? "");
  const young = message.author?.id ? now - timeOf(message.author.id) < 7 * DAY : false;
  if (files.some((f) => PROGRAM.test(f))) return say("out", "a program to download");
  const found = links(text);
  const bad = found.map(badLink).filter(Boolean);
  const strange = found.some((l) => !under(l.host, FINE));
  const warned = WARNING.test(text);
  const ask = warned ? null : ASKS.find(([, re]) => re.test(text) || re.test(read(message.content)))?.[0] ?? null;
  // Nobody writes "waIIet" by accident.
  const dodging = !warned && read(message.content) !== text && /\b(?:wallet|airdrop|claim|telegram|whatsapp|phrase|solana)\b/i.test(read(message.content)) && !/\b(?:wallet|airdrop|claim|telegram|whatsapp|phrase|solana)\b/i.test(text);

  if (bad.includes("pretending to be somewhere else") || bad.includes("lookalike letters")) return say(warned && known ? "down" : "out", bad[0]);
  if (dodging) return say("out", "spelled to get past a filter");
  if (ask === "buying wallets" || ask === "asking for secret words") return say(known ? "down" : "out", ask);
  if (ask && (strange || bad.length)) return say("out", ask);
  if (copies >= 3 && (found.length || text.length > 40)) return say(known ? "down" : "out", "the same thing everywhere");
  if (/@(?:everyone|here)\b/.test(text) && strange) return say(young ? "out" : "down", "calling everybody to a link");
  if (bad.includes("a program to download") || bad.includes("a bare address")) return say(young ? "out" : "down", bad[0]);
  if (bad.length) return say(young && !known ? "out" : "down", bad[0]);
  if (young && strange && !known) return say("look", "a week-old account with a link");
  if (ask) return say("look", ask);
  return say("keep", "");
}

/** Somebody who's just walked in dressed as staff. */
export const posing = (name) => POSING.test(plain(name)) || /officenoun|frontdesk|pointcast/.test(flat(plain(name)));

const SCAM = "we took something down in here.\n\nnobody from the office will ever message you first, buy a wallet from you, or ask for your secret words. if somebody does, it isn't us.";
const LINK = "we took a link down in here, because nobody could see where it went. if it was yours, put the long one up and you're fine.";
export const NOTES = { scam: SCAM, link: LINK };
const softly = ["a short link", "a bare address"];

/* ---------- a code that stands for a person, so nobody's number goes in a public log ---------- */
const keyOf = (token) => Buffer.from(hkdfSync("sha256", token, "officenoun", "discord guard v1", 32));
export function codeFor(id, token) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", keyOf(token), iv);
  const body = Buffer.concat([c.update(String(id)), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}
export function personOf(code, token) {
  const b = Buffer.from(code, "base64url");
  const d = createDecipheriv("aes-256-gcm", keyOf(token), b.subarray(0, 12));
  d.setAuthTag(b.subarray(12, 28));
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString();
}

/** A short mark for a person: enough to find them among the people in the rooms, not enough to look them up. */
export const markOf = (id) => createHash("sha256").update(`officenoun ${id}`).digest("hex").slice(0, 16);

/** OUT, read: rooms and messages the way the tidy script takes them, and people by their mark. */
export function asked(text) {
  const parts = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  const people = parts.filter((p) => /^person\/[0-9a-f]{16}$/.test(p)).map((p) => p.slice(7));
  const rest = parts.filter((p) => !/^person\/[0-9a-f]{16}$/.test(p));
  return { messages: rest.length ? wanted(rest.join(" ")) : [], people };
}

/** The role, and a "can't see this" for it on every room. */
export async function makeOutside({ api, guildId, channels, log }) {
  const roles = await api("GET", `/guilds/${guildId}/roles`);
  let role = roles.find((r) => r.name === OUTSIDE);
  if (!role) {
    role = await api("POST", `/guilds/${guildId}/roles`, { name: OUTSIDE, permissions: "0", color: 0, hoist: false, mentionable: false });
    log("made the outside role");
  }
  let shut = 0;
  let missed = 0;
  for (const c of channels) {
    const has = c.permission_overwrites?.find((o) => o.id === role.id);
    if (has && (BigInt(has.deny) & HIDDEN) === HIDDEN) continue;
    try {
      await api("PUT", `/channels/${c.id}/permissions/${role.id}`, { type: 0, allow: "0", deny: String(HIDDEN) });
      shut += 1;
    } catch (error) {
      if (![400, 403, 404].includes(error.status)) throw error;
      missed += 1;
    }
  }
  if (shut) log(`shut ${shut} rooms to it`);
  if (missed) log(`note: ${missed} rooms wouldn't take it.`);
  return { role, crew: roles.filter((r) => CREW.includes(r.name.toLowerCase()) || (BigInt(r.permissions) & 8n) === 8n).map((r) => r.id) };
}

export async function guard({ api, guildId, token = "x", out = [], people = [], back = [], now = Date.now(), log = console.log }) {
  guildId = await findGuild({ api, guildId });
  const all = await api("GET", `/guilds/${guildId}/channels`);
  const rooms = all.filter((c) => c.type === 0 || c.type === 5);
  const me = await api("GET", "/users/@me");
  const server = await api("GET", `/guilds/${guildId}`);
  const { role, crew } = await makeOutside({ api, guildId, channels: all, log });
  const report = [];
  const members = new Map();
  const member = async (id) => {
    if (!members.has(id)) members.set(id, await api("GET", `/guilds/${guildId}/members/${id}`).catch((e) => { if ([403, 404].includes(e.status)) return null; throw e; }));
    return members.get(id);
  };
  const staff = async (id) => id === server.owner_id || id === me.id || Boolean((await member(id))?.roles?.some((r) => crew.includes(r)));
  const putOutside = async (id) => {
    if (await staff(id)) return false;
    try {
      await api("PUT", `/guilds/${guildId}/members/${id}/roles/${role.id}`);
      return true;
    } catch (error) {
      if (![403, 404].includes(error.status)) throw error;
      return false; // gone already
    }
  };
  const takeDown = async (room, id) => {
    try {
      await api("DELETE", `/channels/${room.id}/messages/${id}`);
      return true;
    } catch (error) {
      if (![403, 404].includes(error.status)) throw error;
      return false;
    }
  };

  let down = 0;
  let outside = 0;
  let look = 0;

  for (const code of back) {
    await api("DELETE", `/guilds/${guildId}/members/${personOf(code, token)}/roles/${role.id}`).catch((e) => { if (e.status !== 404) throw e; });
    log("let one back in");
  }

  for (const { room, id } of out) {
    const found = rooms.find((c) => c.name === room);
    const m = found && (await api("GET", `/channels/${found.id}/messages/${id}`).catch((e) => { if ([403, 404].includes(e.status)) return null; throw e; }));
    if (!m) { log(`note: nothing there in ${room}.`); continue; }
    const went = await putOutside(m.author.id);
    if (await takeDown(found, id)) down += 1;
    outside += went ? 1 : 0;
    report.push({ room, act: went ? "out" : "down", why: "the desk said so", by: m.author.global_name ?? m.author.username, code: codeFor(m.author.id, token), text: m.content });
    log(`took one down in ${room}${went ? ", and they're outside" : ""}`);
  }

  // The last hour, every room. Looking twice does no harm.
  const seen = [];
  const named = new Map();
  for (const room of rooms) {
    const list = await api("GET", `/channels/${room.id}/messages?limit=100`).catch((e) => { if (e.status === 403) return []; throw e; });
    for (const m of list) {
      if (m.author && !m.author.bot && people.includes(markOf(m.author.id)) && !named.has(m.author.id)) named.set(m.author.id, { room, m });
      if (now - timeOf(m.id) < HOUR && !m.author?.bot) seen.push({ room, m, recent: list });
    }
  }
  for (const [id, { room, m }] of named) {
    if (!(await putOutside(id))) continue;
    outside += 1;
    report.push({ room: room.name, act: "out", why: "the desk said so", by: m.author.global_name ?? m.author.username, code: codeFor(id, token) });
    log("put one outside, by name");
  }
  if (named.size < people.length) log(`note: ${people.length - named.size} of them aren't in sight.`);
  const key = (m) => `${m.author.id} ${plain(m.content).toLowerCase().replace(/\s+/g, " ").trim()}`;
  const copies = new Map();
  for (const { m } of seen) if (m.type !== 7 && m.content) copies.set(key(m), (copies.get(key(m)) ?? 0) + 1);

  const gone = new Set();
  const noted = new Map();
  for (const { room, m, recent } of seen) {
    const name = m.author.global_name ?? m.author.username;
    if (m.type === 7) {
      if (!gone.has(m.author.id) && (posing(name) || posing(m.author.username)) && (await putOutside(m.author.id))) {
        gone.add(m.author.id);
        outside += 1;
        report.push({ room: room.name, act: "out", why: "dressed as staff", by: name, code: codeFor(m.author.id, token) });
        log("somebody came in dressed as us. they're outside");
      }
      continue;
    }
    if (![0, 19].includes(m.type ?? 0)) continue;
    const first = judge(m, { copies: copies.get(key(m)) ?? 1, now });
    if (first.act === "keep") continue;
    const who = await member(m.author.id);
    const known = Boolean(who?.joined_at && now - Date.parse(who.joined_at) > 14 * DAY);
    const { act, why } = judge(m, { crew: await staff(m.author.id), known, copies: copies.get(key(m)) ?? 1, now });
    if (act === "keep") continue;
    report.push({ room: room.name, act, why, by: name, code: codeFor(m.author.id, token), text: m.content, known });
    if (act === "look") { look += 1; continue; }
    if (await takeDown(room, m.id)) down += 1;
    if (act === "out" && !gone.has(m.author.id) && (await putOutside(m.author.id))) { gone.add(m.author.id); outside += 1; }
    const words = softly.includes(why) && act === "down" ? LINK : SCAM;
    // One note a room, and not again while the last one's still in sight.
    if (!noted.has(room.id) && !recent.some((x) => x.author?.id === me.id && [SCAM, LINK].includes(x.content))) noted.set(room.id, words);
  }
  for (const [id, content] of noted) await api("POST", `/channels/${id}/messages`, { content, allowed_mentions: { parse: [] } });

  log(`looked at ${seen.length}. took down ${down}. put ${outside} outside. ${look} for the desk to look at.`);
  return { report, down, outside, look };
}

export async function main(env = process.env, log = console.log) {
  const token = (env.DISCORD_TOKEN ?? "").trim();
  const back = (env.BACK ?? "").trim().split(/\s+/).filter(Boolean);
  if (back.some((c) => !/^[A-Za-z0-9_-]{40,90}$/.test(c))) throw new Error("back takes the code from the sealed report");
  const { messages, people } = asked(env.OUT);
  const { report } = await guard({ ...connect(env), token, out: messages, people, back, log });
  if (report.length) for (const line of seal({ guard: report })) log(line);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
