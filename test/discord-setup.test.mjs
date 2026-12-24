import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { INVITE_PERMISSIONS, client, main, plan, setup } from "../scripts/discord-setup.mjs";

const config = JSON.parse(await readFile(new URL("../data/discord.json", import.meta.url), "utf8"));
const rooms = config.categories.flatMap((c) => c.channels);

/** Enough of Discord to run the script against. */
function fake(channels = []) {
  let n = 100;
  const state = { roles: [], channels, messages: {}, pins: {}, commands: new Map(), writes: [] };
  const api = async (method, route, body) => {
    assert.notEqual(method, "DELETE");
    if (method !== "GET") state.writes.push(`${method} ${route}`);
    let m;
    if (route === "/users/@me") return { id: "bot" };
    if (route === "/applications/@me") return { id: "app" };
    if (route === "/guilds/g") return { id: "g", name: "office noun" };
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
      const message = { id: `${++n}`, author: { id: "bot" }, ...body };
      (state.messages[m[1]] ??= []).push(message);
      return message;
    }
    if ((m = route.match(/^\/channels\/(\w+)\/messages\/(\w+)$/))) return Object.assign(state.messages[m[1]].find((x) => x.id === m[2]), body);
    if (route === "/applications/app/guilds/g/commands") {
      state.commands.set(body.name, body);
      return body;
    }
    throw new Error(`unexpected ${method} ${route}`);
  };
  return { state, api };
}

const run = (api) => setup({ config, api, guildId: "g", log: () => {} });

test("the file has every room, role and command", () => {
  assert.deepEqual(rooms.map((r) => r.name), ["start-here", "rules", "front-desk", "the-machine", "what-everybody-made", "suggestions", "the quiet room", "the-channel", "wallets", "the-coin", "tezos-and-art"]);
  assert.deepEqual(config.roles.map((r) => r.name), ["front desk", "crew", "visitor"]);
  assert.deepEqual(config.commands.map((c) => c.name), ["dice", "fortune", "rate", "mood", "kudos", "what-is-on"]);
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
  assert.equal(state.channels.length, 3 + rooms.length);
  assert.equal(state.roles.length, 3);
  assert.equal(state.commands.size, 6);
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
  await assert.rejects(main([], {}), /DISCORD_TOKEN and DISCORD_GUILD_ID/);
});

test("the invite link in the docs carries the right number", async () => {
  assert.equal(INVITE_PERMISSIONS, 2251802229730320n);
  assert.match(await readFile(new URL("../docs/discord.md", import.meta.url), "utf8"), new RegExp(`permissions=${INVITE_PERMISSIONS}`));
});
