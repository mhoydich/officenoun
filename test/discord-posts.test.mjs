import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { check, due, main, messageOf, post } from "../scripts/discord-posts.mjs";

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
