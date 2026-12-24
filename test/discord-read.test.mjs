import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { read, seal } from "../scripts/discord-read.mjs";
import { open } from "../scripts/discord-open.mjs";

const keys = () => {
  const { publicKey, privateKey } = generateKeyPairSync("x25519");
  return {
    pub: publicKey.export({ type: "spki", format: "der" }).toString("base64"),
    pem: privateKey.export({ type: "pkcs8", format: "pem" })
  };
};

const msg = (id, extra = {}) => ({ id: String(id), type: 0, timestamp: "t", author: { id: "u", username: "pat" }, content: "hello", ...extra });

/** Answers `after` the way Discord does: the next page up, newest first. */
function fake(rooms) {
  return async (method, route) => {
    assert.equal(method, "GET");
    if (route === "/guilds/g/channels") return Object.keys(rooms).map((name) => ({ id: name, type: 0, name }));
    const [, name, after] = route.match(/^\/channels\/([\w-]+)\/messages\?after=(\d+)&limit=100$/);
    if (!rooms[name]) throw Object.assign(new Error("no"), { status: 403 });
    return rooms[name].filter((m) => BigInt(m.id) > BigInt(after)).slice(0, 100).reverse();
  };
}

test("it reads people, oldest first, up to 200 a room", async () => {
  const many = Array.from({ length: 250 }, (_, i) => msg(i + 10));
  const api = fake({
    busy: many,
    quiet: [msg(1000, { reactions: [{ count: 2 }], message_reference: { message_id: "9" } }), msg(1001, { author: { id: "b", bot: true } })],
    shut: null
  });
  const { found, total, shut } = await read({ api, guildId: "g", after: "1" });
  assert.equal(total, 201);
  assert.equal(shut, 1);
  assert.equal(found.rooms.busy.length, 200);
  assert.equal(found.rooms.busy[0].id, "10");
  assert.deepEqual(found.more, ["busy"]);
  assert.deepEqual(found.rooms.quiet, [{ id: "1000", at: "t", by: { id: "u", name: "pat" }, text: "hello", reply_to: "9", pictures: [], reactions: 2 }]);
  assert.equal(found.newest, "1001");
  assert.ok(!found.note);
  await assert.rejects(read({ api, guildId: "g", after: "1; ls" }), /digits/);
});

test("all empty means the intent is off", async () => {
  const join = msg(3, { type: 7, content: "" });
  const { found } = await read({ api: fake({ a: [msg(2, { content: "" }), join] }), guildId: "g", after: "1" });
  assert.equal(found.empty, 1);
  assert.equal(found.note, "turn on message content intent");
});

test("sealed, then opened from a log with times in front", () => {
  const { pub, pem } = keys();
  const value = { rooms: { a: [{ text: Array.from({ length: 4000 }, () => Math.random().toString(36)).join("") }] } };
  const lines = seal(value, pub);
  assert.ok(lines.length > 1);
  assert.ok(lines.every((l) => l.split(" ")[2].length <= 6000));
  const log = ["noise", ...lines.map((l) => `read\tRead them\t2026-12-24T20:00:00.000Z ${l}\r`), "read: 1 new in 1 room"].join("\n");
  assert.deepEqual(open(log, pem), value);
  assert.throws(() => open(log, keys().pem), /doesn't fit/);
  assert.throws(() => open(lines.slice(1).join("\n"), pem), /line 1 of \d+ is missing/);
  assert.throws(() => open("nothing here", pem), /no sealed lines/);
});

test("the built-in key is one seal can use", () => {
  assert.match(seal({})[0], /^sealed 1\/1 /);
});
