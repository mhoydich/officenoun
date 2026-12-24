// Reads what people wrote in the rooms since AFTER (a message id; empty means the last 24 hours)
// and prints it sealed, because the workflow log is public. Open it with scripts/discord-open.mjs.
import { createCipheriv, createPublicKey, diffieHellman, generateKeyPairSync, hkdfSync, randomBytes } from "node:crypto";
import { pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";
import { connect, findGuild } from "./discord-posts.mjs";

// the desk's public key. only its private half opens what this prints.
export const READER_KEY = "MCowBQYDK2VuAyEAJAgJ8rSm9IkvM+xJzf1ssfL5pitcmn79x1AR7pUKtmM=";
export const LABEL = "officenoun discord read v1";
const EPOCH = 1420070400000n;
const PAGES = 2;

/** gzip, then a throwaway X25519 key, HKDF and AES-GCM. Returns the lines to print. */
export function seal(value, readerKey = READER_KEY) {
  const reader = Buffer.from(readerKey, "base64");
  const mine = generateKeyPairSync("x25519");
  const sender = mine.publicKey.export({ type: "spki", format: "der" });
  const shared = diffieHellman({ privateKey: mine.privateKey, publicKey: createPublicKey({ key: reader, type: "spki", format: "der" }) });
  const key = Buffer.from(hkdfSync("sha256", shared, Buffer.concat([sender, reader]), LABEL, 32));
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(gzipSync(JSON.stringify(value))), cipher.final()]);
  const chunks = Buffer.concat([sender, iv, cipher.getAuthTag(), body]).toString("base64").match(/.{1,6000}/g);
  return chunks.map((chunk, i) => `sealed ${i + 1}/${chunks.length} ${chunk}`);
}

const messageOf = (m) => {
  const reactions = (m.reactions ?? []).reduce((n, r) => n + r.count, 0);
  return {
    id: m.id,
    at: m.timestamp,
    by: { id: m.author.id, name: m.author.global_name ?? m.author.username },
    text: m.content ?? "",
    reply_to: m.message_reference?.message_id ?? null,
    // every attachment, so a song or a video isn't lost
    pictures: (m.attachments ?? []).map((a) => a.url),
    ...(reactions ? { reactions } : {})
  };
};

export async function read({ api, guildId, after = "", now = Date.now() }) {
  if (after && !/^\d{1,22}$/.test(after)) throw new Error("after is a message id, digits only");
  const since = after || String((BigInt(now - 24 * 3600 * 1000) - EPOCH) << 22n);
  guildId = await findGuild({ api, guildId });
  const channels = (await api("GET", `/guilds/${guildId}/channels`)).filter((c) => c.type === 0 || c.type === 5);
  const rooms = new Map();
  const more = [];
  let newest = 0n;
  let total = 0;
  let empty = 0;
  let shut = 0;
  let joined = 0;
  for (const channel of channels) {
    let cursor = since;
    for (let page = 0; page < PAGES; page += 1) {
      let batch;
      try {
        batch = await api("GET", `/channels/${channel.id}/messages?after=${cursor}&limit=100`);
      } catch (error) {
        if (error.status !== 403) throw error;
        shut += 1;
        break;
      }
      // discord hands a page over newest first
      batch.sort((a, b) => (BigInt(a.id) < BigInt(b.id) ? -1 : 1));
      for (const m of batch) {
        if (BigInt(m.id) > newest) newest = BigInt(m.id);
        // plain messages and replies only. "somebody joined" is counted, not kept.
        if (m.type === 7) joined += 1;
        if (m.author?.bot || ![0, 19].includes(m.type ?? 0)) continue;
        total += 1;
        if (!m.content && !m.attachments?.length && !m.sticker_items?.length) empty += 1;
        if (!rooms.has(channel.name)) rooms.set(channel.name, []);
        rooms.get(channel.name).push(messageOf(m));
      }
      if (batch.length < 100) break;
      cursor = batch.at(-1).id;
      if (page === PAGES - 1) more.push(channel.name);
    }
  }
  const found = {
    at: new Date(now).toISOString(),
    rooms: Object.fromEntries(rooms),
    empty,
    joined,
    newest: newest ? String(newest) : "",
    // rooms that stopped at 200, so the reader knows newest may have jumped past some
    ...(more.length ? { more } : {}),
    ...(total && empty === total ? { note: "turn on message content intent" } : {})
  };
  return { found, total, shut };
}

export async function main(env = process.env, log = console.log, readerKey = READER_KEY) {
  const { found, total, shut } = await read({ ...connect(env), after: (env.AFTER ?? "").trim() });
  for (const line of seal(found, readerKey)) log(line);
  if (shut) log(`note: ${shut} room${shut === 1 ? " is" : "s are"} closed to the bot.`);
  const count = Object.keys(found.rooms).length;
  log(`read: ${total} new in ${count} room${count === 1 ? "" : "s"}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
