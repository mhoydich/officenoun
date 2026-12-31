// Sets up the office's Discord server from data/discord.json, and registers the slash commands.
//
//   node scripts/discord-setup.mjs --dry    prints what it would do. no network, no token needed.
//   node scripts/discord-setup.mjs          does it. reads DISCORD_TOKEN from the environment. DISCORD_GUILD_ID is
//                                           optional: without it, the server the bot is in is used.
//
// Add --first-day to register only the interview and edit its three existing pins.
// Add --pictures to replace the bot's, the app's and the server's pictures; otherwise they're only set when missing.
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
const ADMINISTRATOR = 1n << 3n;
const MANAGE_SERVER = 1n << 5n;
// mention everyone, use external apps: neither is for a stranger
const NOT_FOR_EVERYONE = (1n << 17n) | (1n << 50n);
export const ACTIONS = ["dice", "fortune", "desk", "clock-in", "what-is-on", "first-day"];
const BLOCKED = "that one doesn't go through here. if it's a mistake, tell the front desk.";
const TRICKS = "office: the usual tricks";
const block = [{ type: 1, metadata: { custom_message: BLOCKED } }];

// Here and not in the data file: these are patterns, not words anybody reads.
export const RULES = [
  { name: "office: spam", event_type: 1, trigger_type: 3, trigger_metadata: {}, actions: block },
  { name: "office: pings", event_type: 1, trigger_type: 5, trigger_metadata: { mention_total_limit: 5, mention_raid_protection_enabled: true }, actions: block },
  { name: "office: words", event_type: 1, trigger_type: 4, trigger_metadata: { presets: [2, 3] }, actions: block },
  {
    name: TRICKS,
    event_type: 1,
    trigger_type: 1,
    trigger_metadata: {
      keyword_filter: ["claim airdrop*", "free airdrop*", "seed phrase*", "recovery phrase*", "private key*", "dm me for", "support ticket*", "free nitro*"],
      regex_patterns: [
        "(?i)\\bclaim\\s+(?:your|ur)\\s+(?:free\\s+)?(?:airdrop|tokens?|rewards?)",
        "(?i)\\b(?:connect|validate|verify|sync|synchroni[sz]e|rectify)\\s+(?:your|ur)\\s+wallet",
        "(?i)\\b(?:t\\.me|wa\\.me|telegram\\.me)/",
        "(?i)\\bdiscord(?:\\.gg|(?:app)?\\.com/invite)/[a-z0-9-]+"
      ]
    },
    actions: block
  },
  {
    // people posing as us or as staff
    name: "office: names",
    event_type: 2,
    trigger_type: 6,
    trigger_metadata: { keyword_filter: ["*support*", "admin*", "*admin", "*moderator*", "*help desk*", "*helpdesk*", "*office noun*", "*officenoun*", "*front desk*"] },
    actions: [{ type: 4 }]
  }
];

const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
const colorOf = (hex) => parseInt(hex.slice(1), 16);
const embedOf = (pin) => ({
  title: pin.title,
  description: pin.text,
  color: 0x13204d,
  ...(pin.picture ? { image: { url: pin.picture } } : {})
});

/** Keep the private interview on its own row. Other pins keep their layout. */
export function componentsOf(pin) {
  if (!pin.buttons?.length) return [];
  if (pin.buttons.length > 5) throw new Error(`"${pin.title}" has more than 5 buttons.`);
  const components = pin.buttons.map((b) => {
    if (b.do === "first-day" && (b.quiet !== true || b.url)) throw new Error("first-day needs a private button");
    if (!b.url && !ACTIONS.includes(b.do)) throw new Error(`"${pin.title}" has a button that does "${b.do}", which isn't a thing.`);
    return {
      type: 2,
      label: b.label,
      ...(b.emoji ? { emoji: { name: b.emoji } } : {}),
      ...(b.url ? { style: 5, url: b.url } : { style: 2, custom_id: `m:${b.do}${b.quiet ? ":q" : ""}` })
    };
  });
  if (pin.buttons[0].do === "first-day") {
    const rows = [[components[0]], components.slice(1, 3), components.slice(3)];
    return rows.filter((row) => row.length).map((row) => ({ type: 1, components: row }));
  }
  return [{ type: 1, components }];
}

// discord adds ids and such, so only what we chose is compared
const buttonsIn = (components) =>
  JSON.stringify((components ?? []).map((row) => (row.components ?? []).map((b) => [b.style, !!b.disabled, b.label, (b.emoji?.name ?? "").replaceAll("\ufe0f", ""), b.url ?? "", b.custom_id ?? ""])));

/** A small Discord client. It waits when told to, and never puts the token in an error. */
export function client(token, { fetcher = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  // patient: false gives up on the first 429, for things that can wait for another day
  return async function api(method, route, body, { patient = true } = {}) {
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
        if (!patient || wait > 120) {
          throw Object.assign(new Error(`discord says wait ${Math.ceil(wait / 60)} minutes (${method} ${route}). run it again after that.`), { status: 429 });
        }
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
      const notes = [room.readOnly ? " (read only)" : "", room.slow ? ` (slow: ${room.slow}s)` : ""].join("");
      lines.push(`  ${room.type} room: ${room.name}${notes}`);
      for (const pin of room.pins ?? []) {
        lines.push(`    pinned: ${pin.title}`);
        for (const b of pin.buttons ?? []) lines.push(`      button: ${b.label} (${b.url ?? `${b.do}${b.quiet ? ", quiet" : ""}`})`);
      }
    }
  }
  for (const command of config.commands) lines.push(`command: /${command.name}`);
  lines.push(`switch on the commands: ${ENDPOINT}`);
  lines.push("pictures: bot, app and server, where there's none (all of them with --pictures)");
  lines.push("safety, if the bot has manage server: verified email, mentions only, media filter, join messages in front-desk");
  for (const rule of RULES) lines.push(`  filter: ${rule.name}`);
  lines.push("@everyone: no mention everyone, no external apps");
  lines.push("invite: one to start-here that doesn't run out");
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

/** For the things a run can do without: a no is written down and the run goes on. */
async function attempt(thing, log, work, statuses = [400, 403]) {
  try {
    await work();
    return true;
  } catch (error) {
    if (!statuses.includes(error.status)) throw error;
    log(`note: couldn't set ${thing}. ${error.message}`);
    return false;
  }
}

const readPictureFile = (name) =>
  readFile(path.join(root, "public/machine", name)).catch((error) => {
    if (error.code === "ENOENT") return null;
    throw error;
  });

async function ensurePictures({ api, me, app, guild, manages, replace, readPicture, log }) {
  const wanted = [
    { thing: "the bot's picture", file: "bot.png", has: me.avatar, route: "/users/@me", field: "avatar" },
    { thing: "the app's icon", file: "bot.png", has: app.icon, route: "/applications/@me", field: "icon" },
    { thing: "the server's icon", file: "server.png", has: guild.icon, route: `/guilds/${guild.id}`, field: "icon", server: true }
  ];
  for (const { thing, file, has, route, field, server } of wanted) {
    if (has && !replace) continue;
    if (server && !manages) {
      log(`note: ${thing} needs manage server.`);
      continue;
    }
    const bytes = await readPicture(file);
    if (!bytes) {
      log(`note: no public/machine/${file} yet, so ${thing} stays as it is.`);
      continue;
    }
    const body = { [field]: `data:image/png;base64,${Buffer.from(bytes).toString("base64")}` };
    await attempt(thing, log, async () => {
      await api("PATCH", route, body, { patient: false });
      log(`set ${thing}.`);
    }, [400, 403, 429]);
  }
}

/** The server settings that differ. Levels only go up. */
function stricter(guild, channels, frontDesk) {
  const fields = {};
  if ((guild.verification_level ?? 0) < 2) fields.verification_level = 2;
  if (guild.default_message_notifications !== 1) fields.default_message_notifications = 1;
  if ((guild.explicit_content_filter ?? 0) < 2) fields.explicit_content_filter = 2;
  const current = channels.find((c) => c.id === guild.system_channel_id);
  if (frontDesk && frontDesk.id !== guild.system_channel_id && (!guild.system_channel_id || (current && same(current.name, "general")))) {
    fields.system_channel_id = frontDesk.id;
  }
  // flag values 2 and 4 hush boosts and setup tips; 1 would hush the join messages
  const flags = ((guild.system_channel_flags ?? 0) | 2 | 4) & ~1;
  if (flags !== (guild.system_channel_flags ?? 0)) fields.system_channel_flags = flags;
  return fields;
}

const union = (ours, theirs, max) => [...new Set([...ours, ...(theirs ?? [])])].slice(0, max);
const sorted = (list) => JSON.stringify([...(list ?? [])].sort());

/** What to change on a rule that's there. Whatever the owner added to it stays, and so does off. */
function ruleChanges(rule, found, exempt) {
  const fields = {};
  if (found.event_type !== rule.event_type) fields.event_type = rule.event_type;

  const had = found.trigger_metadata ?? {};
  const meta = { ...had };
  let changed = false;
  for (const [key, value] of Object.entries(rule.trigger_metadata)) {
    let next = value;
    if (Array.isArray(value)) next = union(value, had[key], key === "regex_patterns" ? 10 : 1000);
    else if (key === "mention_total_limit") next = Math.min(value, had[key] ?? value);
    if (Array.isArray(value) ? sorted(next) !== sorted(had[key]) : next !== had[key]) {
      meta[key] = next;
      changed = true;
    }
  }
  if (changed) fields.trigger_metadata = meta;

  const actions = [...(found.actions ?? [])];
  let acted = false;
  for (const action of rule.actions) {
    const i = actions.findIndex((a) => a.type === action.type);
    if (i < 0) actions.push(action);
    else if (action.metadata?.custom_message && actions[i].metadata?.custom_message !== action.metadata.custom_message) actions[i] = action;
    else continue;
    acted = true;
  }
  if (acted) fields.actions = actions;

  if (exempt.some((id) => !(found.exempt_roles ?? []).includes(id))) fields.exempt_roles = union(exempt, found.exempt_roles, 20);
  return fields;
}

/** Server settings and filters. Returns the tricks rule, so the invite can be let through it. */
async function ensureSafety({ api, guild, channels, frontDesk, deskRole, log }) {
  const fields = stricter(guild, channels, frontDesk);
  if (Object.keys(fields).length) {
    await attempt(`the server settings (${Object.keys(fields).join(", ")})`, log, async () => {
      await api("PATCH", `/guilds/${guild.id}`, fields);
      log("updated the server settings.");
    });
  }
  const base = `/guilds/${guild.id}/auto-moderation/rules`;
  let existing;
  if (!(await attempt("the filters", log, async () => (existing = await api("GET", base))))) return null;
  const exempt = deskRole ? [deskRole] : [];
  let tricks = null;
  for (const rule of RULES) {
    const found = existing.find((r) => same(r.name, rule.name));
    if (found && found.trigger_type !== rule.trigger_type) {
      log(`left alone: the filter "${rule.name}" is another kind than ours.`);
      continue;
    }
    await attempt(`the filter "${rule.name}"`, log, async () => {
      let now = found;
      if (!found) {
        now = await api("POST", base, { ...rule, enabled: true, exempt_roles: exempt });
        log(`made filter: ${rule.name}`);
      } else {
        const changes = ruleChanges(rule, found, exempt);
        if (Object.keys(changes).length) {
          now = await api("PATCH", `${base}/${found.id}`, changes);
          log(`updated filter: ${rule.name}`);
        }
      }
      if (rule.name === TRICKS) tricks = now;
    });
  }
  return tricks;
}

async function ensureInvite({ api, me, guildId, room, tricks, log }) {
  if (!room) return log("note: no invite, start-here isn't the bot's room.");
  let invite;
  await attempt("the invite", log, async () => {
    const all = await api("GET", `/channels/${room.id}/invites`);
    invite = all.find((i) => i.inviter?.id === me.id && i.max_age === 0 && i.max_uses === 0 && !i.temporary);
    invite ??= await api("POST", `/channels/${room.id}/invites`, { max_age: 0, max_uses: 0, unique: true });
  }, [403]);
  if (!invite) return;
  log(`invite: https://discord.gg/${invite.code}`);
  // the filter stops invites to other servers; ours has to get through
  const ours = `*discord.gg/${invite.code}*`;
  const allowed = tricks?.trigger_metadata?.allow_list ?? [];
  if (!tricks || allowed.includes(ours)) return;
  await attempt(`the filter "${TRICKS}"`, log, () =>
    api("PATCH", `/guilds/${guildId}/auto-moderation/rules/${tricks.id}`, { trigger_metadata: { ...tricks.trigger_metadata, allow_list: [...allowed, ours] } }));
}

/** The server to set up: the one named, or the only one the bot is in, or the one called what the file says. */
function findGuild({ config, guilds, appId, guildId }) {
  if (guildId) return guildId;
  if (guilds.length === 1) return guilds[0].id;
  if (!guilds.length) throw new Error(`the bot isn't in a server yet. open this invite link, then run this again: ${inviteLink(appId)}`);
  const named = guilds.filter((g) => same(g.name, config.name));
  if (named.length === 1) return named[0].id;
  throw new Error(`the bot is in ${guilds.length} servers and ${named.length ? "more than one is" : "none is"} called "${config.name}". set DISCORD_GUILD_ID to the right one.`);
}

const firstDayRooms = ["start-here", "front-desk", "the-machine"];

function matchesPin(message, { embeds: [embed], components }) {
  const now = message.embeds[0];
  return now.description === embed.description && (now.image?.url ?? "") === (embed.image?.url ?? "") &&
    buttonsIn(message.components) === buttonsIn(components);
}

function pinBody(pin) {
  return { embeds: [embedOf(pin)], components: componentsOf(pin), allowed_mentions: { parse: [] } };
}

// Check all three destinations before changing anything. Never create a message or alter permissions here.
async function setupFirstDay({ config, api, me, app, guild, log }) {
  if (!same(guild.name, config.name)) throw new Error("wrong server for first day");
  if (app.interactions_endpoint_url !== ENDPOINT) throw new Error("check the interactions endpoint before first day");
  const channels = await api("GET", `/guilds/${guild.id}/channels`);
  const rooms = config.categories.flatMap((c) => c.channels);
  const changes = [];
  for (const name of firstDayRooms) {
    const found = channels.filter((c) => c.type === TYPES.text && same(c.name, name));
    if (found.length !== 1 || !found[0].permission_overwrites?.some((o) => o.id === me.id && o.type === 1)) {
      throw new Error(`expected one bot-managed #${name}`);
    }
    const pins = rooms.find((r) => r.name === name)?.pins;
    if (pins?.length !== 1) throw new Error(`expected one configured pin in #${name}`);
    const body = pinBody(pins[0]);
    const path = `/channels/${found[0].id}/messages`;
    const read = async () => {
      const page = await api("GET", `${path}/pins?limit=50`);
      const mine = page.items.map((i) => i.message).filter((m) =>
        m.author?.id === me.id && m.embeds?.[0]?.title === pins[0].title);
      if (page.has_more || mine.length !== 1 || !mine[0].id) throw new Error(`expected one bot pin in #${name}`);
      return mine[0];
    };
    changes.push({ name, body, path, read, message: await read() });
  }

  const command = config.commands.find((c) => c.type === 1 && c.name === "first-day");
  if (!command) throw new Error("missing /first-day");
  const path = `/applications/${app.id}/guilds/${guild.id}/commands`;
  const ready = async () => (await api("GET", path)).some((c) => c.type === command.type &&
    c.name === command.name && c.description === command.description && !c.options?.length);
  if (!await ready()) await api("POST", path, command);
  if (!await ready()) throw new Error("could not verify /first-day");
  log("verified: /first-day");
  for (const change of changes) {
    const { name, body, path, read, message } = change;
    if (!matchesPin(message, body)) await api("PATCH", `${path}/${message.id}`, body);
    const saved = await read();
    if (saved.id !== message.id || !matchesPin(saved, body)) throw new Error(`could not verify pin in #${name}`);
    log(`verified: #${name} pin`);
  }
}

export async function setup({ config, api, guildId, firstDayOnly = false, pictures = false, readPicture = readPictureFile, log = console.log }) {
  const me = await api("GET", "/users/@me");
  const app = await api("GET", "/applications/@me");
  log(`application id: ${app.id}   public key: ${app.verify_key}   (neither is secret)`);
  const guilds = await api("GET", "/users/@me/guilds");
  guildId = findGuild({ config, guilds, appId: app.id, guildId });
  const mine = BigInt(guilds.find((g) => g.id === guildId)?.permissions ?? 0);
  const manages = (mine & (MANAGE_SERVER | ADMINISTRATOR)) !== 0n;
  const guild = await api("GET", `/guilds/${guildId}`);
  if (firstDayOnly) {
    if (!guildId || guild.id !== guildId) throw new Error("wrong guild for first day");
    return setupFirstDay({ config, api, me, app, guild, log });
  }
  if (guild.name !== config.name) log(`note: the server is called "${guild.name}". to rename it to "${config.name}", use server settings.`);

  const roles = await api("GET", `/guilds/${guildId}/roles`);
  let deskRole;
  for (const role of config.roles) {
    const color = colorOf(role.color);
    let found = roles.find((r) => !r.managed && same(r.name, role.name));
    if (role.name === "front desk") deskRole = found?.id;
    if (!found) {
      found = await api("POST", `/guilds/${guildId}/roles`, { name: role.name, color, hoist: role.hoist, mentionable: false, permissions: "0" });
      if (role.name === "front desk") deskRole = found.id;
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
      ...(want.changed ? { permission_overwrites: want.list } : {}),
      ...(spec.slow && found?.rate_limit_per_user !== spec.slow ? { rate_limit_per_user: spec.slow } : {})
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
      const body = pinBody(pin);
      if (!message) {
        message = await api("POST", `/channels/${channel.id}/messages`, body);
        log(`posted: ${pin.title}`);
      } else if (!matchesPin(message, body)) {
        await api("PATCH", `/channels/${channel.id}/messages/${message.id}`, body);
        log(`reworded: ${pin.title}`);
      }
      if (!isPinned) await api("PUT", `/channels/${channel.id}/messages/pins/${message.id}`);
    }
  }

  const made = new Map();
  for (const category of config.categories) {
    const parent = await ensureRoom(category, TYPES.category);
    if (!parent) continue;
    for (const room of category.channels) {
      const channel = await ensureRoom(room, TYPES[room.type], parent.id);
      if (channel) made.set(room.name, channel);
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

  await ensurePictures({ api, me, app, guild, manages, replace: pictures, readPicture, log });

  let tricks = null;
  if (manages) tricks = await ensureSafety({ api, guild, channels, frontDesk: made.get("front-desk"), deskRole, log });
  else log("note: turn on manage server for the bot's role and run this again, for the spam filters.");

  const everyone = roles.find((r) => r.id === guildId);
  const has = BigInt(everyone?.permissions ?? 0);
  if (has & NOT_FOR_EVERYONE) {
    await attempt("what @everyone can do (mention everyone, external apps)", log, async () => {
      await api("PATCH", `/guilds/${guildId}/roles/${guildId}`, { permissions: String(has & ~NOT_FOR_EVERYONE) });
      log("@everyone can't ping everyone or use outside apps now.");
    }, [403]);
  }

  await ensureInvite({ api, me, guildId, room: made.get("start-here"), tricks, log });
  log("done.");
}

export async function main(argv = process.argv.slice(2), env = process.env, log = console.log) {
  const config = JSON.parse(await readFile(path.join(root, "data/discord.json"), "utf8"));
  const firstDayOnly = argv.includes("--first-day");
  if (argv.includes("--dry")) {
    log("dry run. nothing is sent.");
    if (firstDayOnly) {
      log("command: /first-day");
      for (const name of firstDayRooms) log(`existing pin: #${name}`);
      return;
    }
    for (const line of plan(config)) log(line);
    return;
  }
  const token = (env.DISCORD_TOKEN ?? "").trim();
  const guildId = (env.DISCORD_GUILD_ID ?? "").trim();
  if (!token) throw new Error("set DISCORD_TOKEN first. see docs/discord.md.");
  if (!/^[\x21-\x7e]+$/.test(token)) throw new Error("DISCORD_TOKEN has a space or a strange character in it. paste it again.");
  if (guildId && !/^\d{15,22}$/.test(guildId)) throw new Error("DISCORD_GUILD_ID should be the server's long number. see docs/discord.md.");
  await setup({ config, api: client(token), guildId, firstDayOnly, pictures: argv.includes("--pictures"), log });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
