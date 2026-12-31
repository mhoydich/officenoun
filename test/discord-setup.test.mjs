import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { ENDPOINT, INVITE_PERMISSIONS, RULES, client, componentsOf, inviteLink, main, plan, setup } from "../scripts/discord-setup.mjs";

const config = JSON.parse(await readFile(new URL("../data/discord.json", import.meta.url), "utf8"));
const rooms = config.categories.flatMap((c) => c.channels);

/** Enough of Discord to run the script against. */
function fake(channels = [], { guilds = [{ id: "g", name: "office noun" }], refuses = false, manage = false, server = {}, everyone = 0n, forbid = null } = {}) {
  let n = 100;
  const state = {
    roles: [{ id: "g", name: "@everyone", permissions: String(everyone) }],
    channels, messages: {}, pins: {}, commands: new Map(), writes: [], rules: [], invites: {},
    app: { id: "app", verify_key: "abc123", icon: null },
    me: { id: "bot", avatar: null },
    guild: { id: "g", name: "office noun", icon: null, verification_level: 0, default_message_notifications: 0, explicit_content_filter: 0, system_channel_id: null, system_channel_flags: 0, ...server }
  };
  if (manage) guilds = guilds.map((g) => ({ ...g, permissions: String(1n << 5n) }));
  // discord hands buttons back with ids of its own
  const stored = (body) => ({ ...body, components: (body.components ?? []).map((row, i) => ({ ...row, id: i + 1, components: row.components.map((b, j) => ({ ...b, id: j + 2 })) })) });
  const api = async (method, route, body) => {
    assert.notEqual(method, "DELETE");
    if (method !== "GET") state.writes.push(`${method} ${route}`);
    let m;
    if (forbid?.test(`${method} ${route}`)) throw Object.assign(new Error("Missing Permissions"), { status: 403 });
    if (route === "/users/@me") {
      if (method === "PATCH") Object.assign(state.me, body);
      return { ...state.me };
    }
    if (route === "/users/@me/guilds") return guilds;
    if (route === "/applications/@me") {
      if (method === "GET") return { ...state.app };
      if (refuses && body.interactions_endpoint_url) throw Object.assign(new Error("interactions_endpoint_url could not be verified"), { status: 400 });
      return Object.assign(state.app, body);
    }
    if (route === "/guilds/g") {
      if (method === "PATCH") Object.assign(state.guild, body);
      return { ...state.guild };
    }
    if (route === "/guilds/g/roles/g") return Object.assign(state.roles[0], body);
    if (route === "/guilds/g/auto-moderation/rules") {
      if (method === "GET") return structuredClone(state.rules);
      state.rules.push({ id: `${++n}`, ...structuredClone(body) });
      return structuredClone(state.rules.at(-1));
    }
    if ((m = route.match(/^\/guilds\/g\/auto-moderation\/rules\/(\w+)$/))) {
      return structuredClone(Object.assign(state.rules.find((r) => r.id === m[1]), structuredClone(body)));
    }
    if ((m = route.match(/^\/channels\/(\w+)\/invites$/))) {
      if (method === "GET") return state.invites[m[1]] ?? [];
      const invite = { code: `Ab${++n}`, inviter: { id: "bot" }, ...body };
      (state.invites[m[1]] ??= []).push(invite);
      return invite;
    }
    if (route === "/guilds/g/roles") {
      if (method === "GET") return state.roles;
      state.roles.push({ id: `${++n}`, ...body });
      return state.roles.at(-1);
    }
    if (route === "/guilds/g/channels") {
      if (method === "GET") return [...state.channels];
      const made = { id: `${++n}`, ...body };
      state.channels.push(made);
      return made;
    }
    if ((m = route.match(/^\/channels\/(\w+)$/))) return Object.assign(state.channels.find((c) => c.id === m[1]), body);
    if ((m = route.match(/^\/channels\/(\w+)\/messages\/pins\?/))) return { items: (state.pins[m[1]] ?? []).map((message) => ({ message })) };
    if ((m = route.match(/^\/channels\/(\w+)\/messages\/pins\/(\w+)$/))) {
      (state.pins[m[1]] ??= []).push(state.messages[m[1]].find((x) => x.id === m[2]));
      return null;
    }
    if ((m = route.match(/^\/channels\/(\w+)\/messages(\?.*)?$/))) {
      if (method === "GET") return state.messages[m[1]] ?? [];
      const message = { id: `${++n}`, author: { id: "bot" }, ...stored(body) };
      (state.messages[m[1]] ??= []).push(message);
      return message;
    }
    if ((m = route.match(/^\/channels\/(\w+)\/messages\/(\w+)$/))) return Object.assign(state.messages[m[1]].find((x) => x.id === m[2]), stored(body));
    if (route === "/applications/app/guilds/g/commands") {
      if (method === "GET") return [...state.commands.values()];
      state.commands.set(body.name, body);
      return body;
    }
    throw new Error(`unexpected ${method} ${route}`);
  };
  return { state, api };
}

const PNG = Buffer.from("png");
const run = (api, { guildId, log = () => {}, pictures, readPicture = async () => PNG } = {}) => setup({ config, api, guildId, pictures, readPicture, log });

test("the file has every room, role and command", () => {
  assert.deepEqual(rooms.map((r) => r.name), ["start-here", "rules", "front-desk", "the-machine", "what-everybody-made", "suggestions", "the quiet room", "any-language", "pets", "the-reading-room", "the-arcade", "el-segundo", "yoga", "the-channel", "wallets", "the-coin", "tezos-and-art"]);
  assert.deepEqual(config.roles.map((r) => r.name), ["front desk", "crew", "visitor"]);
  assert.deepEqual(config.commands.map((c) => c.name), ["first-day", "dice", "fortune", "rate", "mood", "kudos", "what-is-on", "desk", "clock-in", "wall", "glue"]);
  assert.equal(rooms.find((r) => r.name === "the quiet room").type, "voice");
});

test("house style, and every pinned picture that lives here exists", async () => {
  const words = JSON.stringify(config);
  assert.ok(!/[!—’]|#[a-z]{3,}(?![0-9a-f])/.test(words.replace(/"#[0-9a-f]{6}"/g, '""')));
  for (const pin of rooms.flatMap((r) => r.pins ?? [])) {
    assert.ok(pin.text.length <= 4096 && pin.title.length <= 256);
    const local = pin.picture?.match(/officenoun\.xyz\/(machine\/.+)$/)?.[1];
    if (local) await stat(new URL(`../public/${local}`, import.meta.url));
  }
});

test("there are 21 dice pictures and at least 30 fortunes, all under 160 KB", async () => {
  const names = [];
  for (let a = 1; a <= 6; a += 1) for (let b = a; b <= 6; b += 1) names.push(`dice-${a}-${b}`);
  for (let i = 1; i <= 36; i += 1) names.push(`fortune-${String(i).padStart(2, "0")}`);
  names.push("hello", "rate", "mood", "kudos", "on");
  for (const name of names) assert.ok((await stat(new URL(`../public/machine/${name}.jpg`, import.meta.url))).size < 160 * 1024, name);
});

test("a second run changes nothing but the command upserts", async () => {
  const { state, api } = fake();
  await run(api);
  assert.equal(state.channels.length, config.categories.length + rooms.length);
  assert.equal(state.roles.length, 1 + 3);
  assert.equal(state.commands.size, 11);
  const rules = state.channels.find((c) => c.name === "rules");
  const everyone = rules.permission_overwrites.find((o) => o.id === "g");
  assert.ok(BigInt(everyone.deny) & (1n << 11n));
  assert.ok(!state.channels.find((c) => c.name === "front-desk").permission_overwrites.some((o) => o.id === "g"));
  state.writes.length = 0;
  await run(api);
  assert.ok(state.writes.every((w) => w.endsWith("/commands")), state.writes.join("\n"));
});

test("a room the bot didn't make is never touched", async () => {
  const theirs = { id: "1", type: 0, name: "suggestions", topic: "mine", permission_overwrites: [] };
  const general = { id: "2", type: 0, name: "general" };
  const { state, api } = fake([theirs, general]);
  await run(api);
  assert.equal(theirs.topic, "mine");
  assert.equal(state.channels.filter((c) => c.name === "suggestions").length, 1);
  assert.ok(!state.writes.some((w) => /channels\/[12](\/|$)/.test(w)));
});

test("it waits when discord says 429, and never puts the token in an error", async () => {
  const waits = [];
  const replies = [
    new Response(JSON.stringify({ retry_after: 1.5 }), { status: 429 }),
    new Response(JSON.stringify({ ok: true }), { status: 200 }),
    new Response(JSON.stringify({ message: "Missing Permissions", code: 50013 }), { status: 403 })
  ];
  const api = client("SECRET", { fetcher: async () => replies.shift(), sleep: async (ms) => waits.push(ms) });
  assert.deepEqual(await api("GET", "/x"), { ok: true });
  assert.deepEqual(waits, [1750]);
  await assert.rejects(api("GET", "/x"), (e) => e.status === 403 && !e.message.includes("SECRET"));
  const down = client("SECRET", { fetcher: async () => { throw new Error("header Bot SECRET"); } });
  await assert.rejects(down("GET", "/x"), (e) => !e.message.includes("SECRET"));
});

test("dry prints the plan with no token and no network", async () => {
  const lines = [];
  const real = globalThis.fetch;
  globalThis.fetch = () => assert.fail("no network in a dry run");
  try {
    await main(["--dry"], {}, (l) => lines.push(l));
  } finally {
    globalThis.fetch = real;
  }
  assert.deepEqual(lines.slice(1), plan(config));
  await assert.rejects(main([], {}), /set DISCORD_TOKEN first/);
});

test("it finds the server when it isn't told which", async () => {
  const other = { id: "o", name: "somewhere else" };
  const mine = { id: "g", name: "Office Noun" };
  for (const guilds of [[{ id: "g", name: "anything" }], [other, mine]]) {
    const { state, api } = fake([], { guilds });
    await run(api);
    assert.equal(state.roles.length, 4);
  }
  const none = fake([], { guilds: [] });
  await assert.rejects(run(none.api), (e) => e.message.includes(inviteLink("app")));
  const lost = fake([], { guilds: [other, { id: "p", name: "another" }] });
  await assert.rejects(run(lost.api), /none is called "office noun"/);
  assert.deepEqual([...none.state.writes, ...lost.state.writes], []);
});

test("it prints the public key, and switches the commands on once", async () => {
  const lines = [];
  const { state, api } = fake();
  await run(api, { log: (l) => lines.push(l) });
  assert.ok(lines.includes("application id: app   public key: abc123   (neither is secret)"));
  assert.equal(state.app.interactions_endpoint_url, ENDPOINT);
  state.writes.length = 0;
  await run(api);
  assert.ok(!state.writes.includes("PATCH /applications/@me"));
});

test("a refused address does not fail the run", async () => {
  const lines = [];
  const { api } = fake([], { refuses: true });
  await run(api, { log: (l) => lines.push(l) });
  assert.ok(lines.includes("the commands aren't switched on yet, the public key has to be live on pointcast first. run this again after."));
  assert.equal(lines.at(-1), "done.");
});

test("the invite link in the docs carries the right number", async () => {
  assert.equal(INVITE_PERMISSIONS, 2251802229730320n);
  assert.match(await readFile(new URL("../docs/discord.md", import.meta.url), "utf8"), new RegExp(`permissions=${INVITE_PERMISSIONS}`));
});

const everything = () => fake([{ id: "1", type: 0, name: "general" }], { manage: true, everyone: (1n << 17n) | (1n << 50n) | (1n << 10n), server: { system_channel_id: "1", system_channel_flags: 1 } });
const room = (state, name) => state.channels.find((c) => c.name === name);
const pinOf = (state, name) => state.pins[room(state, name).id][0];

test("with manage server the whole lot is set, and a second run changes nothing", async () => {
  const lines = [];
  const { state, api } = everything();
  await run(api, { log: (l) => lines.push(l) });
  assert.deepEqual(state.rules.map((r) => r.name), RULES.map((r) => r.name));
  const desk = state.roles.find((r) => r.name === "front desk").id;
  assert.ok(state.rules.every((r) => r.enabled && r.exempt_roles.includes(desk)));
  const g = state.guild;
  assert.deepEqual([g.verification_level, g.default_message_notifications, g.explicit_content_filter, g.system_channel_flags], [2, 1, 2, 6]);
  assert.equal(g.system_channel_id, room(state, "front-desk").id);
  assert.equal(state.roles[0].permissions, String(1n << 10n));
  assert.match(state.me.avatar, /^data:image\/png;base64,/);
  assert.ok(state.app.icon && g.icon);
  assert.equal(room(state, "front-desk").rate_limit_per_user, 3);
  assert.equal(room(state, "suggestions").rate_limit_per_user, 30);
  const code = state.invites[room(state, "start-here").id][0].code;
  assert.ok(lines.includes(`invite: https://discord.gg/${code}`));
  assert.deepEqual(state.rules.find((r) => r.name === "office: the usual tricks").trigger_metadata.allow_list, [`*discord.gg/${code}*`]);
  state.writes.length = 0;
  await run(api);
  assert.ok(state.writes.every((w) => w.endsWith("/commands")), state.writes.join("\n"));
});

test("without manage server, no settings, filters or server icon are sent", async () => {
  const lines = [];
  const { state, api } = fake();
  await run(api, { log: (l) => lines.push(l) });
  assert.ok(lines.includes("note: turn on manage server for the bot's role and run this again, for the spam filters."));
  assert.ok(!state.writes.some((w) => w === "PATCH /guilds/g" || w.includes("auto-moderation")), state.writes.join("\n"));
  assert.equal(lines.at(-1), "done.");
});

test("a stricter server isn't loosened, and the owner's changes to a filter stay", async () => {
  const { state, api } = fake([{ id: "1", type: 0, name: "lobby" }], { manage: true, server: { verification_level: 4, explicit_content_filter: 2, system_channel_id: "1" } });
  await run(api);
  assert.equal(state.guild.verification_level, 4);
  assert.equal(state.guild.system_channel_id, "1");
  const [spam, pings, , tricks] = state.rules;
  spam.enabled = false;
  pings.trigger_metadata.mention_total_limit = 2;
  tricks.trigger_metadata.keyword_filter.push("wire me");
  state.writes.length = 0;
  await run(api);
  assert.ok(state.writes.every((w) => w.endsWith("/commands")), state.writes.join("\n"));
});

test("a changed button edits the pin, and only that pin", async () => {
  const { state, api } = fake();
  await run(api);
  pinOf(state, "the-channel").components[0].components[0].label = "old";
  state.writes.length = 0;
  await run(api);
  assert.equal(state.writes.filter((w) => w.startsWith("PATCH /channels/")).length, 1);
  assert.equal(pinOf(state, "the-channel").components[0].components[0].label, "watch");
  const ids = componentsOf(rooms[0].pins[0]).flatMap((r) => r.components.map((b) => b.custom_id ?? b.url));
  assert.deepEqual(ids, ["m:first-day:q", "m:desk:q", "m:dice:q", "m:what-is-on:q", "https://officenoun.xyz/stamps/"]);
});

test("both entry pins open the same private interview on its own row", () => {
  for (const name of ["start-here", "front-desk"]) {
    const rows = componentsOf(rooms.find((r) => r.name === name).pins[0]);
    assert.deepEqual(rows[0].components.map((b) => b.custom_id), ["m:first-day:q"]);
    assert.ok(rows.every((row) => row.components.length <= 2));
  }
  for (const quiet of [undefined, false]) assert.throws(() => componentsOf({ buttons: [{ do: "first-day", quiet }] }), /private/);
});

const firstDayRooms = ["start-here", "front-desk", "the-machine"];
const firstDay = (api) => setup({ config, api, firstDayOnly: true, log: () => {} });

async function beforeFirstDay(options) {
  const { state, api } = fake([], options);
  await run(api);
  state.commands.delete("first-day");
  for (const name of firstDayRooms) {
    const pin = pinOf(state, name);
    pin.embeds[0].description = "old";
    if (name !== "the-machine") pin.components.shift();
    delete pin.allowed_mentions;
  }
  state.writes.length = 0;
  return { state, api };
}

test("first day edits only its three pins and one command and reads them back", async () => {
  const { state, api } = await beforeFirstDay();
  const commands = "/applications/app/guilds/g/commands";
  const pins = firstDayRooms.map((name) => `/channels/${room(state, name).id}/messages`);
  const reads = new Map();
  await firstDay((method, route, body) => {
    if (method === "GET") reads.set(route.split("?")[0], state.writes.slice());
    return api(method, route, body);
  });
  const edits = pins.map((path, i) => `PATCH ${path}/${pinOf(state, firstDayRooms[i]).id}`);
  assert.deepEqual(state.writes.slice().sort(), [`POST ${commands}`, ...edits].sort());
  assert.deepEqual(state.commands.get("first-day"), config.commands.find((c) => c.name === "first-day"));
  assert.ok(reads.get(commands)?.includes(`POST ${commands}`));
  for (const [i, name] of firstDayRooms.entries()) {
    const pin = pinOf(state, name);
    assert.ok(reads.get(`${pins[i]}/pins`)?.includes(edits[i]), name);
    assert.deepEqual(pin.allowed_mentions, { parse: [] });
    assert.equal(pin.embeds[0].description, rooms.find((r) => r.name === name).pins[0].text);
    if (name !== "the-machine") assert.equal(pin.components[0].components[0].custom_id, "m:first-day:q");
  }
  state.writes.length = 0;
  await firstDay(api);
  assert.deepEqual(state.writes, []);
  pinOf(state, "front-desk").components.shift();
  await firstDay(api);
  assert.deepEqual(state.writes, [edits[1]]);
});

test("first day checks the server, endpoint and all three pins before changing anything", async () => {
  for (const problem of ["server", "endpoint", "missing", "duplicate", "foreign"]) {
    const other = { id: "g", name: "somewhere else" };
    const { state, api } = await beforeFirstDay(problem === "server" ? { guilds: [other], server: other } : {});
    const pins = state.pins[room(state, "the-machine").id];
    if (problem === "endpoint") state.app.interactions_endpoint_url = "https://example.org/";
    if (problem === "missing") pins.pop();
    if (problem === "duplicate") pins.push({ ...pins[0], id: "other" });
    if (problem === "foreign") pins[0].author.id = "someone else";
    await assert.rejects(firstDay(api), problem);
    assert.deepEqual(state.writes, [], problem);
  }
});

test("first day fails if discord accepted a change but still shows the old pin or command", async () => {
  for (const stale of ["pin", "command"]) {
    const { state, api } = await beforeFirstDay();
    const channel = room(state, "the-machine").id;
    const old = structuredClone(pinOf(state, "the-machine"));
    await assert.rejects(firstDay(async (method, route, body) => {
      const result = await api(method, route, body);
      if (method === "GET" && state.writes.length) {
        if (stale === "pin" && route.startsWith(`/channels/${channel}/messages/pins?`)) return { items: [{ message: old }] };
        if (stale === "command" && route.endsWith("/commands")) return result.filter((c) => c.name !== "first-day");
      }
      return result;
    }), stale);
    assert.ok(state.writes.length, stale);
  }
});

test("pictures are only replaced when asked, and may be missing", async () => {
  const { state, api } = fake([], { manage: true });
  await run(api, { readPicture: async () => null });
  assert.equal(state.me.avatar, null);
  await run(api);
  state.writes.length = 0;
  await run(api, { pictures: true });
  for (const w of ["PATCH /users/@me", "PATCH /applications/@me", "PATCH /guilds/g"]) assert.ok(state.writes.includes(w), w);
});

test("a no from discord is a note, and the run goes on", async () => {
  const lines = [];
  const { api } = fake([], { manage: true, everyone: 1n << 17n, forbid: /^PATCH \/(users|guilds)|auto-moderation|invites/ });
  await run(api, { log: (l) => lines.push(l) });
  for (const thing of ["the bot's picture", "the server settings", "the filters", "what @everyone can do", "the invite"]) {
    assert.ok(lines.some((l) => l.startsWith(`note: couldn't set ${thing}`)), thing);
  }
  assert.equal(lines.at(-1), "done.");
  const slow = client("t", { fetcher: async () => new Response(JSON.stringify({ retry_after: 30 }), { status: 429 }), sleep: async () => assert.fail("waited") });
  await assert.rejects(slow("PATCH", "/users/@me", {}, { patient: false }), (e) => e.status === 429);
});

/** Discord's keyword and regex matching, closely enough. */
function caught(text) {
  const { keyword_filter, regex_patterns } = RULES.find((r) => r.name === "office: the usual tricks").trigger_metadata;
  const words = keyword_filter.map((k) => {
    const core = k.replace(/^\*|\*$/g, "");
    return new RegExp(`${k.startsWith("*") ? "" : "\\b"}${core}${k.endsWith("*") ? "" : "\\b"}`, "i");
  });
  return [...words, ...regex_patterns.map((p) => new RegExp(p.replace("(?i)", ""), "i"))].some((r) => r.test(text));
}

test("the filters let ordinary talk through and stop the usual tricks", () => {
  for (const text of [
    "how do i get a wallet",
    "where do i write my secret words down",
    "how do i connect my wallet to objkt",
    "can i get a desk? what's on tonight",
    "i had a sandwich at about.me/noun",
    "my ticket to the show came",
    "is the coin on solana",
    "dm me the recipe",
    "a key to the private room"
  ]) assert.ok(!caught(text), text);
  for (const text of [
    "Claim your airdrop now",
    "free airdrop for holders",
    "connect your wallet here to verify",
    "please VALIDATE your wallet",
    "sync ur wallet",
    "send me your seed phrase",
    "enter your recovery phrase",
    "paste your private key",
    "dm me for help",
    "open a support ticket",
    "free nitro!!",
    "join https://t.me/nouns_help",
    "wa.me/15550100",
    "come to discord.gg/abc123",
    "https://discord.com/invite/abc123"
  ]) assert.ok(caught(text), text);
});

test("the filters fit discord's limits", () => {
  for (const rule of RULES) {
    const { keyword_filter = [], regex_patterns = [] } = rule.trigger_metadata;
    assert.ok(keyword_filter.length <= 1000 && keyword_filter.every((k) => k.length <= 60), rule.name);
    assert.ok(regex_patterns.length <= 5 && regex_patterns.every((p) => p.length <= 260), rule.name);
    for (const a of rule.actions) assert.ok((a.metadata?.custom_message ?? "").length <= 150);
  }
});
