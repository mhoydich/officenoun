// Sets up the office's Discord server from data/discord.json, and registers the slash commands.
//
//   node scripts/discord-setup.mjs --dry    prints what it would do. no network, no token needed.
//   node scripts/discord-setup.mjs          does it. reads DISCORD_TOKEN from the environment. DISCORD_GUILD_ID is
//                                           optional: without it, the server the bot is in is used.
//
// Safe to run again: it finds what's there by name and updates it. It never deletes anything.
// Every room it makes carries a permission entry for the bot itself; a room without one is somebody
// else's, and is left exactly as it is.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const API = "https://discord.com/api/v10";
export const ENDPOINT = "https://pointcast.xyz/api/discord/interactions";
export const inviteLink = (appId) => `https://discord.com/oauth2/authorize?client_id=${appId}&scope=bot+applications.commands&permissions=${INVITE_PERMISSIONS}`;

export const PERMISSIONS = {
  "manage channels": 1n << 4n,
  "view channels": 1n << 10n,
  "send messages": 1n << 11n,
  "manage messages": 1n << 13n,
  "embed links": 1n << 14n,
  "attach files": 1n << 15n,
  "read message history": 1n << 16n,
  "manage roles": 1n << 28n,
  "use application commands": 1n << 31n,
  // Pinning became its own permission; "manage messages" no longer covers it.
  "pin messages": 1n << 51n
};
export const INVITE_PERMISSIONS = Object.values(PERMISSIONS).reduce((all, bit) => all | bit, 0n);

const VIEW = PERMISSIONS["view channels"];
const SEND = PERMISSIONS["send messages"];
const BOT_ALLOW = VIEW | SEND | PERMISSIONS["embed links"] | PERMISSIONS["read message history"];
// send messages, make public or private threads, talk in threads
const READ_ONLY_DENY = SEND | (1n << 35n) | (1n << 36n) | (1n << 38n);
const TYPES = { text: 0, voice: 2, category: 4 };

const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
const colorOf = (hex) => parseInt(hex.slice(1), 16);
const embedOf = (pin) => ({
  title: pin.title,
  description: pin.text,
  color: 0x13204d,
  ...(pin.picture ? { image: { url: pin.picture } } : {})
});

/** A small Discord client. It waits when told to, and never puts the token in an error. */
export function client(token, { fetcher = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  return async function api(method, route, body) {
    for (let attempt = 0; attempt < 8; attempt += 1) {
      let res;
      try {
        res = await fetcher(API + route, {
          method,
          headers: {
            authorization: `Bot ${token}`,
            "user-agent": "DiscordBot (https://officenoun.xyz, 1.0)",
            ...(body ? { "content-type": "application/json" } : {})
          },
          body: body ? JSON.stringify(body) : undefined,
          signal: AbortSignal.timeout(30000)
        });
      } catch {
        throw new Error(`couldn't reach discord (${method} ${route}). run it again.`);
      }
      const data = res.status === 204 ? null : await res.json().catch(() => null);
      if (res.status === 429) {
        const wait = Number(data?.retry_after ?? res.headers.get("retry-after") ?? 1);
        if (wait > 120) throw new Error(`discord says wait ${Math.ceil(wait / 60)} minutes (${method} ${route}). run it again after that.`);
        await sleep(Math.ceil(wait * 1000) + 250);
        continue;
      }
      if (!res.ok) {
        const error = new Error(`discord said no: ${res.status} ${data?.message ?? ""} (code ${data?.code ?? "none"}) on ${method} ${route}`);
        error.status = res.status;
        throw error;
      }
      if (res.headers.get("x-ratelimit-remaining") === "0") {
        await sleep(Math.ceil(Number(res.headers.get("x-ratelimit-reset-after") || 0) * 1000));
      }
      return data;
    }
    throw new Error(`discord kept saying slow down (${method} ${route}). run it again in a while.`);
  };
}

/** What a run would do, from the file alone. */
export function plan(config) {
  const lines = [`server: ${config.name}`];
  for (const role of config.roles) lines.push(`role: ${role.name} ${role.color}`);
  for (const category of config.categories) {
    lines.push(`category: ${category.name}`);
    for (const room of category.channels) {
      lines.push(`  ${room.type} room: ${room.name}${room.readOnly ? " (read only)" : ""}`);
      for (const pin of room.pins ?? []) lines.push(`    pinned: ${pin.title}`);
    }
  }
  for (const command of config.commands) lines.push(`command: /${command.name}`);
  lines.push(`bot permissions: ${INVITE_PERMISSIONS}`);
  return lines;
}

/** The overwrites a room should have: whatever is already there, plus ours. */
function overwrites(existing, { guildId, botId, readOnly }) {
  const list = (existing ?? []).map((o) => ({ id: o.id, type: o.type, allow: String(o.allow), deny: String(o.deny) }));
  let changed = false;
  const ensure = (id, type, allow, deny) => {
    let entry = list.find((o) => o.id === id);
    if (!entry) {
      entry = { id, type, allow: "0", deny: "0" };
      list.push(entry);
      changed = true;
    }
    const nextAllow = String((BigInt(entry.allow) | allow) & ~deny);
    const nextDeny = String((BigInt(entry.deny) | deny) & ~allow);
    if (nextAllow !== entry.allow || nextDeny !== entry.deny) changed = true;
    entry.allow = nextAllow;
    entry.deny = nextDeny;
  };
  ensure(botId, 1, BOT_ALLOW, 0n);
  if (readOnly) ensure(guildId, 0, 0n, READ_ONLY_DENY);
  return { list, changed };
}

/** The server to set up: the one named, or the only one the bot is in, or the one called what the file says. */
async function findGuild({ config, api, appId, guildId }) {
  if (guildId) return guildId;
  const guilds = await api("GET", "/users/@me/guilds");
  if (guilds.length === 1) return guilds[0].id;
  if (!guilds.length) throw new Error(`the bot isn't in a server yet. open this invite link, then run this again: ${inviteLink(appId)}`);
  const named = guilds.filter((g) => same(g.name, config.name));
  if (named.length === 1) return named[0].id;
  throw new Error(`the bot is in ${guilds.length} servers and ${named.length ? "more than one is" : "none is"} called "${config.name}". set DISCORD_GUILD_ID to the right one.`);
}

export async function setup({ config, api, guildId, log = console.log }) {
  const me = await api("GET", "/users/@me");
  const app = await api("GET", "/applications/@me");
  log(`application id: ${app.id}   public key: ${app.verify_key}   (neither is secret)`);
  guildId = await findGuild({ config, api, appId: app.id, guildId });
  const guild = await api("GET", `/guilds/${guildId}`);
  if (guild.name !== config.name) log(`note: the server is called "${guild.name}". to rename it to "${config.name}", use server settings.`);

  const roles = await api("GET", `/guilds/${guildId}/roles`);
  for (const role of config.roles) {
    const color = colorOf(role.color);
    const found = roles.find((r) => !r.managed && same(r.name, role.name));
    if (!found) {
      await api("POST", `/guilds/${guildId}/roles`, { name: role.name, color, hoist: role.hoist, mentionable: false, permissions: "0" });
      log(`made role: ${role.name}`);
    } else if (found.color !== color) {
      try {
        await api("PATCH", `/guilds/${guildId}/roles/${found.id}`, { color });
        log(`updated role: ${role.name}`);
      } catch (error) {
        if (error.status !== 403) throw error;
        log(`note: couldn't recolor "${role.name}". it sits above the bot's own role.`);
      }
    }
  }

  const channels = await api("GET", `/guilds/${guildId}/channels`);
  const ours = (c) => (c.permission_overwrites ?? []).some((o) => o.id === me.id);

  async function ensureRoom(spec, type, parentId) {
    const named = channels.filter((c) => c.type === type && same(c.name, spec.name));
    const found = named.find(ours);
    if (!found && named.length) {
      log(`left alone: "${spec.name}" is already there and the bot didn't make it.`);
      return null;
    }
    const want = overwrites(found?.permission_overwrites, { guildId, botId: me.id, readOnly: spec.readOnly });
    const fields = {
      ...(spec.topic && found?.topic !== spec.topic ? { topic: spec.topic } : {}),
      ...(parentId && found?.parent_id !== parentId ? { parent_id: parentId } : {}),
      ...(want.changed ? { permission_overwrites: want.list } : {})
    };
    if (!found) {
      const made = await api("POST", `/guilds/${guildId}/channels`, { name: spec.name, type, ...fields });
      channels.push(made);
      log(`made: ${spec.name}`);
      return made;
    }
    if (Object.keys(fields).length) {
      await api("PATCH", `/channels/${found.id}`, fields);
      log(`updated: ${spec.name}`);
    }
    return found;
  }

  async function ensurePins(channel, pins) {
    const pinned = ((await api("GET", `/channels/${channel.id}/messages/pins?limit=50`))?.items ?? []).map((i) => i.message);
    const recent = await api("GET", `/channels/${channel.id}/messages?limit=100`);
    for (const pin of pins) {
      const mine = (m) => m.author?.id === me.id && m.embeds?.[0]?.title === pin.title;
      const isPinned = pinned.find(mine);
      let message = isPinned ?? recent.find(mine);
      const embed = embedOf(pin);
      if (!message) {
        message = await api("POST", `/channels/${channel.id}/messages`, { embeds: [embed], allowed_mentions: { parse: [] } });
        log(`posted: ${pin.title}`);
      } else {
        const now = message.embeds[0];
        if (now.description !== embed.description || (now.image?.url ?? "") !== (embed.image?.url ?? "")) {
          await api("PATCH", `/channels/${channel.id}/messages/${message.id}`, { embeds: [embed], allowed_mentions: { parse: [] } });
          log(`reworded: ${pin.title}`);
        }
      }
      if (!isPinned) await api("PUT", `/channels/${channel.id}/messages/pins/${message.id}`);
    }
  }

  for (const category of config.categories) {
    const parent = await ensureRoom(category, TYPES.category);
    if (!parent) continue;
    for (const room of category.channels) {
      const channel = await ensureRoom(room, TYPES[room.type], parent.id);
      if (channel && room.pins?.length) await ensurePins(channel, room.pins);
    }
  }

  // one at a time: creating a command that exists updates it, and leaves any other command alone
  for (const command of config.commands) {
    await api("POST", `/applications/${app.id}/guilds/${guildId}/commands`, command);
    log(`command ready: /${command.name}`);
  }
  if (app.interactions_endpoint_url !== ENDPOINT) {
    // discord calls the address as it saves it, so this only works once pointcast has the public key
    try {
      await api("PATCH", "/applications/@me", { interactions_endpoint_url: ENDPOINT });
      log("the commands are switched on.");
    } catch {
      log("the commands aren't switched on yet, the public key has to be live on pointcast first. run this again after.");
    }
  }
  log("done.");
}

export async function main(argv = process.argv.slice(2), env = process.env, log = console.log) {
  const config = JSON.parse(await readFile(path.join(root, "data/discord.json"), "utf8"));
  if (argv.includes("--dry")) {
    log("dry run. nothing is sent.");
    for (const line of plan(config)) log(line);
    return;
  }
  const token = (env.DISCORD_TOKEN ?? "").trim();
  const guildId = (env.DISCORD_GUILD_ID ?? "").trim();
  if (!token) throw new Error("set DISCORD_TOKEN first. see docs/discord.md.");
  if (!/^[\x21-\x7e]+$/.test(token)) throw new Error("DISCORD_TOKEN has a space or a strange character in it. paste it again.");
  if (guildId && !/^\d{15,22}$/.test(guildId)) throw new Error("DISCORD_GUILD_ID should be the server's long number. see docs/discord.md.");
  await setup({ config, api: client(token), guildId, log });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
