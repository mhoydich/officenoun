import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { check, due, main, messageOf, online, post } from "../scripts/discord-posts.mjs";

const now = Date.parse("2026-12-24T20:00:00Z");
const idAt = (ms) => String(BigInt(ms - 1420070400000) << 22n);
const notice = (no, extra = {}) => ({ no, room: "front-desk", not_before: "2026-12-24T19:00:00Z", text: "secretwords", ...extra });
const answer = (age = 3600e3, extra = {}) => ({ room: "front-desk", reply_to: idAt(now - age), text: "secretwords", ...extra });
const file = (...items) => ({ paused: false, next: 100, items });

function fake({ missing = [] } = {}) {
  const sent = [];
  const api = async (method, route, body) => {
    if (route === "/users/@me") return { id: "bot" };
    if (route === "/users/@me/guilds") return [{ id: "g", name: "office noun" }];
    if (route === "/guilds/g/channels") return [{ id: "1", type: 0, name: "front-desk" }];
    if (method === "POST") {
      sent.push({ author: { id: "bot" }, ...body });
      return sent.at(-1);
    }
    const one = route.match(/\/messages\/(\d+)$/);
    if (one) {
      if (missing.includes(one[1])) throw Object.assign(new Error("unknown message"), { status: 404 });
      return {};
    }
    if (route === "/channels/1/messages?limit=100") return [...sent];
    throw new Error(`unexpected ${method} ${route}`);
  };
  return { sent, api };
}

const run = async (data, discord = fake()) => {
  const lines = [];
  const waits = [];
  await post({ data, api: discord.api, now, log: (l) => lines.push(l), sleep: async (ms) => waits.push(ms) });
  return { lines, waits, sent: discord.sent, discord };
};

test("the file in the repo is good", async () => {
  check(JSON.parse(await readFile(new URL("../data/discord-posts.json", import.meta.url), "utf8")));
});

test("first-day notices must open the private interview", () => {
  const item = (quiet) => notice(1, { buttons: [{ label: "start", do: "first-day", quiet }] });
  check(file(item(true)));
  assert.equal(messageOf(item(true)).components[0].components[0].custom_id, "m:first-day:q");
  assert.throws(() => check(file(item(false))), /private/);
});

test("check throws on anything off", () => {
  check(file(notice(1, { picture: "https://officenoun.xyz/a.jpg", buttons: [{ label: "a", do: "dice", quiet: true }] }), answer()));
  const bad = [
    notice(1, { text: "" }),
    notice(1, { text: "a".repeat(1801) }),
    notice(1, { title: "a".repeat(201) }),
    notice(1, { color: 1 }),
    notice(1, { until: "tomorrow" }),
    notice(1, { not_before: "2026-02-30T10:00:00Z" }),
    notice(1, { picture: "https://officenoun.xyz.evil.example/a.jpg" }),
    notice(1, { buttons: Array(6).fill({ label: "a", do: "dice" }) }),
    notice(1, { buttons: [{ label: "a", do: "launch" }] }),
    notice(1, { buttons: [{ label: "a", do: "dice", url: "https://officenoun.xyz" }] }),
    notice(100),
    answer(0, { reply_to: "123" }),
    answer(0, { buttons: [] })
  ];
  for (const item of bad) assert.throws(() => check(file(item)), JSON.stringify(item).slice(0, 200));
  assert.throws(() => check(file(notice(1), notice(1))), /used twice/);
});

test("late notices and old messages are skipped, oldest goes first", () => {
  const items = [
    notice(1, { not_before: "2026-12-24T19:00:00Z" }),
    notice(2, { not_before: "2026-12-24T07:00:00Z" }),
    notice(3, { not_before: "2026-12-24T09:00:00Z" }),
    notice(4, { not_before: "2026-12-24T21:00:00Z" }),
    answer(73 * 3600e3),
    answer(71 * 3600e3)
  ];
  assert.deepEqual(due(file(...items), now).map((i) => i.no ?? "answer"), ["answer", 3, 1]);
});

test("it sends once, and the log has nobody's words", async () => {
  const data = file(notice(12), answer(), notice(13, { room: "nowhere" }));
  const first = await run(data);
  assert.equal(first.sent.length, 2);
  assert.deepEqual(first.waits, [1000]);
  assert.ok(first.lines.includes("put up: notice no. 12 in front-desk"));
  assert.ok(first.lines.includes("answered one in front-desk"));
  assert.ok(first.lines.includes("note: no room called nowhere. skipped notice no. 13."));
  assert.ok(!first.lines.join().includes("secretwords"));
  await run(data, first.discord);
  assert.equal(first.sent.length, 2);
});

test("a picture that isn't on the site yet is waited for, and one that got lost is put back", async () => {
  const pic = "https://officenoun.xyz/punched/tea.jpg", shows = [], up = new Set(), lines = [], waits = [];
  const api = async (method, route, body) => {
    if (route === "/users/@me") return { id: "bot" };
    if (route === "/users/@me/guilds") return [{ id: "g", name: "office noun" }];
    if (route === "/guilds/g/channels") return [{ id: "1", type: 0, name: "front-desk" }];
    // discord looks once. if it isn't there, there's no size
    const looked = (b) => ({ ...b, embeds: b.embeds.map((e) => ({ ...e, ...(e.image ? { image: { url: e.image.url, ...(up.has(e.image.url) ? { width: 800, height: 1000 } : { width: 0, height: 0 }) } } : {}) })) });
    if (method === "POST") { shows.push({ id: idAt(now - 60e3), author: { id: "bot" }, ...looked(body) }); return shows.at(-1); }
    if (method === "PATCH") { Object.assign(shows.find((m) => route.endsWith(m.id)), looked(body)); lines.push("patched"); return {}; }
    return route.endsWith("?limit=100") ? [...shows] : {};
  };
  const go = (there, sleep = async (ms) => { waits.push(ms); }) => post({ data: file(answer(3600e3, { picture: pic })), api, now, log: (l) => lines.push(l), sleep, there });
  // nothing goes up while the picture's missing, and it doesn't wait all day
  await go(async () => false); assert.equal(shows.length, 0); assert.equal(waits.length, 20); assert.ok(lines.includes("note: an answer in front-desk is waiting for its picture."));
  // it turns up while we're waiting
  let asks = 0; await go(async (u) => { asks += 1; if (asks === 3) up.add(u); return up.has(u); }); assert.equal(shows.length, 1); assert.equal(asks, 3); assert.equal(shows[0].embeds[0].image.width, 800);
  // one that went up without its picture gets it back, once
  shows[0].embeds[0].image = { url: pic, width: 0, height: 0 }; await go(async () => true); assert.equal(shows[0].embeds[0].image.width, 800); assert.ok(lines.includes("found a lost picture in front-desk"));
  const n = lines.filter((l) => l === "patched").length; await go(async () => true); assert.equal(lines.filter((l) => l === "patched").length, n); assert.equal(shows.length, 1);
  assert.ok(!lines.join().includes("secretwords"));
  assert.equal(await online(pic, { fetcher: async () => new Response(null, { status: 404 }) }), false); assert.equal(await online(pic, { fetcher: async () => new Response(null, { status: 200 }) }), true); assert.equal(await online(pic, { fetcher: async () => { throw new Error("no"); } }), false);
});

test("mentions, plain answers, buttons", () => {
  const plain = messageOf(answer());
  assert.equal(plain.content, "secretwords");
  assert.ok(!plain.embeds);
  assert.deepEqual(plain.allowed_mentions, { parse: [], replied_user: true });
  assert.equal(plain.message_reference.fail_if_not_exists, false);
  assert.ok(messageOf(answer(0, { title: "a" })).embeds);
  const up = messageOf(notice(7, { buttons: [{ label: "a", do: "dice", quiet: true }, { label: "b", url: "https://officenoun.xyz" }] }));
  assert.deepEqual(up.allowed_mentions, { parse: [] });
  assert.equal(up.embeds[0].footer.text, "notice no. 7");
  assert.deepEqual(up.components[0].components.map((c) => c.custom_id ?? c.url), ["m:dice:q", "https://officenoun.xyz"]);
});

test("ten a run, nothing when paused, nothing loose for a message that's gone", async () => {
  assert.equal((await run(file(...Array.from({ length: 12 }, (_, i) => notice(i + 1))))).sent.length, 10);
  assert.equal((await run({ ...file(notice(1)), paused: true })).sent.length, 0);
  const gone = answer();
  assert.equal((await run(file(gone), fake({ missing: [gone.reply_to] }))).sent.length, 0);
});

test("dry needs no token", async () => {
  const lines = [];
  await main(["--dry"], {}, (l) => lines.push(l));
  assert.equal(lines[0], "dry run. nothing is sent.");
});
