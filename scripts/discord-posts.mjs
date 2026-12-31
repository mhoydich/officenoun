// Puts the office's notes and answers up in its Discord rooms, from data/discord-posts.json.
//
//   node scripts/discord-posts.mjs --dry    says what would go. no network, no token needed.
//   node scripts/discord-posts.mjs          sends it. reads DISCORD_TOKEN, and DISCORD_GUILD_ID if set.
//
// Nothing is stored about what was sent: the room itself is asked. The log is public, so it names
// items and rooms, never anybody's words.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { client } from "./discord-setup.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOUR = 3600 * 1000;
const PER_RUN = 10;
const PICTURES = ["https://officenoun.xyz/", "https://live.officenoun.pages.dev/"];
const DOES = ["dice", "fortune", "desk", "clock-in", "what-is-on", "first-day"];
const NOTICE = ["no", "room", "not_before", "until", "title", "text", "picture", "buttons"];
const ANSWER = ["room", "reply_to", "until", "title", "text", "picture"];

export const timeOf = (id) => Number((BigInt(id) >> 22n) + 1420070400000n);

const isText = (v) => typeof v === "string" && v.trim() !== "";
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isWhole = (v) => Number.isInteger(v) && v > 0;

/** A date with its time zone, on a day that exists. */
function isDate(v) {
  const m = typeof v === "string" && v.match(/^(\d{4})-(\d\d)-(\d\d)T\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/);
  if (!m || Number.isNaN(Date.parse(v))) return false;
  return new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).getUTCDate() === +m[3];
}

function checkButton(button, fail) {
  if (!isObject(button)) fail("a button isn't an object");
  for (const key of Object.keys(button)) if (!["label", "emoji", "url", "do", "quiet"].includes(key)) fail(`unknown button field "${key}"`);
  if (!isText(button.label) || button.label.length > 80) fail("a button needs a label of 80 characters or less");
  if ("emoji" in button && !isText(button.emoji)) fail("a button emoji is empty");
  if ("url" in button === "do" in button) fail("a button takes a url or a do, one of the two");
  if ("url" in button && !/^https:\/\/\S+$/.test(button.url)) fail("a button url has to start with https://");
  if (button.do === "first-day" && button.quiet !== true) fail("first-day needs a private button");
  if ("do" in button && !DOES.includes(button.do)) fail(`a button can do: ${DOES.join(", ")}`);
  if ("quiet" in button && (!("do" in button) || typeof button.quiet !== "boolean")) fail("quiet is true or false, on a do button");
}

/** Throws on anything off in the file. */
export function check(data) {
  if (!isObject(data)) throw new Error("discord-posts.json isn't an object");
  for (const key of Object.keys(data)) if (!["paused", "next", "items"].includes(key)) throw new Error(`unknown field "${key}"`);
  if (typeof data.paused !== "boolean") throw new Error("paused is true or false");
  if (!isWhole(data.next)) throw new Error("next is a whole number");
  if (!Array.isArray(data.items)) throw new Error("items is a list");
  const numbers = new Set();
  const answered = new Set();
  data.items.forEach((item, i) => {
    const fail = (why) => {
      throw new Error(`item ${i + 1}: ${why}`);
    };
    if (!isObject(item)) fail("isn't an object");
    const answer = "reply_to" in item;
    for (const key of Object.keys(item)) if (!(answer ? ANSWER : NOTICE).includes(key)) fail(`unknown field "${key}"`);
    if (!isText(item.room)) fail("needs a room");
    if (!isText(item.text)) fail("needs text");
    if (item.text.length > 1800) fail("text is over 1,800 characters");
    if ("title" in item && (!isText(item.title) || item.title.length > 200)) fail("title is empty or over 200 characters");
    if ("picture" in item && !(typeof item.picture === "string" && PICTURES.some((p) => item.picture.startsWith(p)) && !/\s/.test(item.picture))) {
      fail(`a picture starts with ${PICTURES.join(" or ")}`);
    }
    for (const key of ["not_before", "until"]) if (key in item && !isDate(item[key])) fail(`${key} isn't a date like 2026-12-24T18:00:00Z`);
    if (item.not_before && item.until && Date.parse(item.until) <= Date.parse(item.not_before)) fail("until is before not_before");
    if (answer) {
      if (typeof item.reply_to !== "string" || !/^\d{15,22}$/.test(item.reply_to)) fail("reply_to is a message id, 15 to 22 digits, in quotes");
      if (answered.has(item.reply_to)) fail("that message already has an answer in the file");
      answered.add(item.reply_to);
      return;
    }
    // without a date it would go up again once 100 newer messages have buried it
    if (!item.not_before) fail("a notice needs a not_before");
    if (!isWhole(item.no)) fail("no is a whole number");
    if (numbers.has(item.no)) fail(`no. ${item.no} is used twice`);
    if (item.no >= data.next) fail(`no. ${item.no} means next should be at least ${item.no + 1}`);
    numbers.add(item.no);
    if ("buttons" in item) {
      if (!Array.isArray(item.buttons) || item.buttons.length > 5) fail("buttons is a list of up to 5");
      for (const button of item.buttons) checkButton(button, fail);
    }
  });
}

const isAnswer = (item) => "reply_to" in item;
const nameOf = (item) => (isAnswer(item) ? "an answer" : `notice no. ${item.no}`);

/** The items whose time it is, oldest first. */
export function due(data, now = Date.now()) {
  const start = (item) => (item.not_before ? Date.parse(item.not_before) : timeOf(item.reply_to));
  const end = (item) => {
    if (item.until) return Date.parse(item.until);
    if (isAnswer(item)) return timeOf(item.reply_to) + 72 * HOUR;
    return start(item) + 12 * HOUR;
  };
  return data.items
    .filter((item) => (!item.not_before || start(item) <= now) && now <= end(item))
    .sort((a, b) => start(a) - start(b));
}

export function messageOf(item) {
  const embed = {
    ...(item.title ? { title: item.title } : {}),
    description: item.text,
    color: 0x13204d,
    ...(item.picture ? { image: { url: item.picture } } : {})
  };
  if (isAnswer(item)) {
    return {
      ...(item.title || item.picture ? { embeds: [embed] } : { content: item.text }),
      message_reference: { message_id: item.reply_to, fail_if_not_exists: false },
      allowed_mentions: { parse: [], replied_user: true }
    };
  }
  const buttons = (item.buttons ?? []).map((b) => ({
    type: 2,
    label: b.label,
    ...(b.emoji ? { emoji: { name: b.emoji } } : {}),
    ...(b.url ? { style: 5, url: b.url } : { style: 2, custom_id: `m:${b.do}${b.quiet ? ":q" : ""}` })
  }));
  return {
    embeds: [{ ...embed, footer: { text: `notice no. ${item.no}` } }],
    ...(buttons.length ? { components: [{ type: 1, components: buttons }] } : {}),
    allowed_mentions: { parse: [] }
  };
}

const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();

/** The server: the one named, or the only one the bot is in, or the one called what data/discord.json says. Same rule as setup. */
export async function findGuild({ api, guildId }) {
  if (guildId) return guildId;
  const { name } = JSON.parse(await readFile(path.join(root, "data/discord.json"), "utf8"));
  const guilds = await api("GET", "/users/@me/guilds");
  if (guilds.length === 1) return guilds[0].id;
  const named = guilds.filter((g) => same(g.name, name));
  if (named.length === 1) return named[0].id;
  throw new Error(`the bot is in ${guilds.length} servers and can't tell which is "${name}". set DISCORD_GUILD_ID.`);
}

/** The api and server id a run uses, from the environment. */
export function connect(env) {
  const token = (env.DISCORD_TOKEN ?? "").trim();
  const guildId = (env.DISCORD_GUILD_ID ?? "").trim();
  if (!token) throw new Error("set DISCORD_TOKEN first. see docs/discord.md.");
  if (!/^[\x21-\x7e]+$/.test(token)) throw new Error("DISCORD_TOKEN has a space or a strange character in it. paste it again.");
  if (guildId && !/^\d{15,22}$/.test(guildId)) throw new Error("DISCORD_GUILD_ID should be the server's long number. see docs/discord.md.");
  return { api: client(token), guildId };
}

/** Is a picture on the site yet? A note and its picture are merged together, and the site takes a few minutes longer to go up. */
export async function online(url, { fetcher = fetch } = {}) {
  try {
    return (await fetcher(url, { method: "HEAD", signal: AbortSignal.timeout(10000) })).ok;
  } catch {
    return false;
  }
}

/** Discord looks at a picture once, when the message goes up. If it wasn't there yet, the message has no picture, and no size for it either. */
const lostItsPicture = (item, message, now) =>
  Boolean(item.picture) && !message.embeds?.[0]?.image?.width && now - timeOf(message.id) < 3 * HOUR;

export async function post({ data, api, guildId, now = Date.now(), log = console.log, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), there = async () => true }) {
  check(data);
  if (data.paused) return log("paused. nothing goes.");
  const items = due(data, now);
  if (!items.length) return log("nothing to put up.");
  const me = await api("GET", "/users/@me");
  guildId = await findGuild({ api, guildId });
  const rooms = (await api("GET", `/guilds/${guildId}/channels`)).filter((c) => c.type === 0 || c.type === 5);
  const recent = new Map();
  let sent = 0;
  let waited = 0;
  for (const item of items) {
    if (sent === PER_RUN) break;
    const named = rooms.filter((c) => same(c.name, item.room));
    // if two rooms share a name, ours is the one the bot has an entry on
    const room = named.find((c) => c.permission_overwrites?.some((o) => o.id === me.id)) ?? named[0];
    if (!room) {
      log(`note: no room called ${item.room}. skipped ${nameOf(item)}.`);
      continue;
    }
    try {
      if (!recent.has(room.id)) recent.set(room.id, await api("GET", `/channels/${room.id}/messages?limit=100`));
      const done = recent.get(room.id).find(
        (m) =>
          m.author?.id === me.id &&
          (isAnswer(item) ? m.message_reference?.message_id === item.reply_to : m.embeds?.[0]?.footer?.text === `notice no. ${item.no}`)
      );
      if (done) {
        // the same words again, so discord looks for the picture again
        if (lostItsPicture(item, done, now) && (await there(item.picture))) {
          await api("PATCH", `/channels/${room.id}/messages/${done.id}`, { embeds: messageOf(item).embeds });
          log(`found a lost picture in ${item.room}`);
        }
        continue;
      }
      // wait for the picture, five minutes at most in a run. after that the next run has another go
      let here = !item.picture || (await there(item.picture));
      while (!here && waited < 20) {
        waited += 1;
        await sleep(15000);
        here = await there(item.picture);
      }
      if (!here) {
        log(`note: ${nameOf(item)} in ${item.room} is waiting for its picture.`);
        continue;
      }
      // an answer to a message that isn't there would go up loose, and then again every run
      if (isAnswer(item)) await api("GET", `/channels/${room.id}/messages/${item.reply_to}`);
      if (sent) await sleep(1000);
      await api("POST", `/channels/${room.id}/messages`, messageOf(item));
      sent += 1;
      log(isAnswer(item) ? `answered one in ${item.room}` : `put up: notice no. ${item.no} in ${item.room}`);
    } catch (error) {
      if (![400, 403, 404].includes(error.status)) throw error;
      log(`note: couldn't put up ${nameOf(item)} in ${item.room} (${error.status}).`);
    }
  }
  if (!sent) log("nothing new went up.");
}

export async function main(argv = process.argv.slice(2), env = process.env, log = console.log) {
  const data = JSON.parse(await readFile(path.join(root, "data/discord-posts.json"), "utf8"));
  check(data);
  if (argv.includes("--dry")) {
    log("dry run. nothing is sent.");
    if (data.paused) return log("paused. nothing goes.");
    const items = due(data).slice(0, PER_RUN);
    if (!items.length) return log("nothing to put up.");
    for (const item of items) log(`would ${isAnswer(item) ? "answer one" : `put up: notice no. ${item.no}`} in ${item.room}`);
    return;
  }
  if (data.paused) return log("paused. nothing goes.");
  await post({ data, ...connect(env), log, there: online });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
