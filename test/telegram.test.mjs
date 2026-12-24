import test from "node:test";
import assert from "node:assert/strict";
import { createHash, createPrivateKey, generateKeyPairSync } from "node:crypto";
import { readFile } from "node:fs/promises";
import { COMMANDS, DESCRIPTION, SHORT, client, main, secretFor } from "../scripts/telegram-setup.mjs";
import { check, due, messageOf, post, record } from "../scripts/telegram-posts.mjs";
import { LABEL, lineOf, read } from "../scripts/telegram-open.mjs";
import { open } from "../scripts/discord-open.mjs";

const TOKEN = "123456789:AAHfake_fake-fake-fake-fake-fake";
const env = { TELEGRAM_TOKEN: TOKEN };
const fixture = JSON.parse(await readFile(new URL("./fixtures/telegram-box.json", import.meta.url), "utf8"));
const pem = createPrivateKey({ key: Buffer.from(fixture.key, "base64"), format: "der", type: "pkcs8" }).export({ type: "pkcs8", format: "pem" });

function telegram(calls, answer = () => undefined) {
  return async (url, init) => {
    const method = url.split("/").at(-1);
    calls.push([method, JSON.parse(init.body)]);
    const special = answer(method);
    if (special) return Response.json(special, { status: special.error_code });
    const result = method === "getMe" ? { id: 123456789, username: "officenounxyz_bot" } : method.startsWith("getMy") ? {} : true;
    return Response.json({ ok: true, result });
  };
}

test("setup names the bot, points it at pointcast, and prints only what it should", async () => {
  const calls = [], log = [];
  await main(env, (l) => log.push(l), { fetcher: telegram(calls) });
  const hook = createHash("sha256").update(secretFor(TOKEN)).digest("hex");
  assert.deepEqual(log, ["bot: @officenounxyz_bot", "id: 123456789", `hook: ${hook}`]);
  const [, webhook] = calls.find(([m]) => m === "setWebhook");
  assert.deepEqual(webhook, { url: "https://pointcast.xyz/api/telegram", allowed_updates: ["message", "callback_query", "my_chat_member", "chat_member"], drop_pending_updates: true, secret_token: secretFor(TOKEN) });
  assert.match(webhook.secret_token, /^[0-9a-f]{64}$/);
  assert.deepEqual(calls.filter(([m]) => m === "setMyCommands").map(([, b]) => b.scope.type), ["all_private_chats", "all_group_chats"]);
  for (const c of COMMANDS) assert.ok(/^[a-z]{1,32}$/.test(c.command) && c.description === c.description.toLowerCase());
  assert.ok(SHORT.length <= 120 && DESCRIPTION.length <= 512);
});

test("the token never gets printed, even when telegram or fetch says it", async () => {
  const echo = (method) => method === "setWebhook" && { ok: false, error_code: 400, description: `bad ${TOKEN} ${secretFor(TOKEN)} ${TOKEN.split(":")[1]}` };
  const log = [];
  for (const fetcher of [telegram([], echo), async (url) => { throw new Error(url); }]) {
    await assert.rejects(main(env, (l) => log.push(l), { fetcher }), (error) => {
      log.push(error.message, String(error.stack));
      return true;
    });
  }
  const all = log.join("\n");
  assert.ok(all.includes("***") && !all.includes("AAHfake") && !all.includes(secretFor(TOKEN)), all);
  await assert.rejects(main({ TELEGRAM_TOKEN: "oops secret" }), (e) => !e.message.includes("oops"));
});

test("a 429 waits retry_after", async () => {
  const waits = [];
  let n = 0;
  const api = client(TOKEN, {
    sleep: async (ms) => waits.push(ms),
    fetcher: async () => (n++ ? Response.json({ ok: true, result: 1 }) : Response.json({ ok: false, parameters: { retry_after: 7 } }, { status: 429 }))
  });
  assert.equal(await api("sendMessage"), 1);
  assert.deepEqual(waits, [7250]);
});

const data = (items, extra = {}) => ({ next: 100, chats: { lunch: -1001234567890 }, items, ...extra });
const item = (no, extra = {}) => ({ no, chat: "lunch", text: `note ${no}`, ...extra });
const NOW = Date.parse("2026-12-25T18:00:00Z");

test("the posts file is checked, and the one in the repo passes", async () => {
  check(JSON.parse(await readFile(new URL("../data/telegram-posts.json", import.meta.url), "utf8")));
  check(data([item(1, { picture: "https://officenoun.xyz/machine/hello.jpg", reply_to: 4 }), item(2, { chat: "@somewhere" })]));
  for (const bad of [item(1, { chat: "nowhere" }), item(1, { picture: "https://elsewhere.com/a.png" }), item(1, { reply_to: "4" }), item(1, { text: "" }), item(100), item(1, { buttons: [] })]) {
    assert.throws(() => check(data([bad])), /item 1/);
  }
  assert.throws(() => check(data([item(1), item(1)])), /twice/);
});

test("what's due, and what it looks like", () => {
  const items = [item(1, { not_before: "2026-12-25T17:00:00Z" }), item(2, { not_before: "2026-12-26T00:00:00Z" }), item(3, { not_before: "2026-12-24T00:00:00Z" }), item(4)];
  assert.deepEqual(due(data(items), {}, NOW).map((i) => i.no), [4, 1]);
  assert.deepEqual(due(data(items), { 4: {} }, NOW).map((i) => i.no), [1]);
  assert.deepEqual(messageOf(data([]), item(1, { reply_to: 8 })), { method: "sendMessage", body: { chat_id: -1001234567890, text: "note 1", link_preview_options: { is_disabled: true }, reply_parameters: { message_id: 8 } } });
  assert.equal(messageOf(data([]), item(1, { picture: "p" })).method, "sendPhoto");
});

/** Enough of GitHub for one file on one branch. */
function github() {
  const state = { file: null, refs: [], saves: 0 };
  const fetcher = async (url, init) => {
    const route = url.replace("https://api.github.com/repos/o/r", "");
    const body = init.body ? JSON.parse(init.body) : null;
    if (route === "/contents/sent.json?ref=telegram-log") {
      return state.file ? Response.json({ sha: "s", content: Buffer.from(state.file).toString("base64") }) : Response.json({}, { status: 404 });
    }
    if (route === "/git/trees") {
      state.pending = body.tree[0].content;
      return Response.json({ sha: "t" });
    }
    if (route === "/git/commits") {
      assert.deepEqual(body.parents, []);
      return Response.json({ sha: "c" });
    }
    if (route === "/git/refs") {
      state.refs.push(body.ref);
      state.file = state.pending;
      return Response.json({});
    }
    assert.equal(route, "/contents/sent.json");
    assert.equal(body.branch, "telegram-log");
    state.file = Buffer.from(body.content, "base64").toString();
    state.saves += 1;
    return Response.json({ content: { sha: "s2" } });
  };
  return { state, store: () => record({ repo: "o/r", token: "g", fetcher }) };
}

test("ten a run, each written down, none twice", async () => {
  const { state, store } = github();
  const sends = [], log = [];
  const api = async (method, body) => {
    if (body.text === "note 2") throw Object.assign(new Error("no"), { status: 400 });
    sends.push(body.text);
    return { message_id: sends.length };
  };
  const file = data(Array.from({ length: 13 }, (_, i) => item(i + 1)));
  const run = () => post({ data: file, api, store: store(), now: NOW, log: (l) => log.push(l), sleep: async () => {} });
  await run();
  assert.equal(sends.length, 10);
  assert.deepEqual(state.refs, ["refs/heads/telegram-log"]);
  assert.equal(state.saves, 10);
  await run();
  await run();
  assert.equal(sends.length, 12);
  assert.equal(new Set(sends).size, 12);
  assert.ok(log.every((l) => !/note \d/.test(l)));
});

test("if the record can't be written the run stops after one", async () => {
  const sends = [];
  const store = { load: async () => ({}), save: async () => { throw new Error("github said no"); } };
  await assert.rejects(post({ data: data([item(1), item(2)]), api: async () => sends.push(1) && { message_id: 1 }, store, now: NOW, log: () => {}, sleep: async () => {} }), /github/);
  assert.equal(sends.length, 1);
});

test("what pointcast's webcrypto sealed opens here", () => {
  assert.deepEqual(open(`sealed 1/1 ${fixture.sealed}`, pem, LABEL), fixture.value);
  const other = generateKeyPairSync("x25519").privateKey.export({ type: "pkcs8", format: "pem" });
  assert.throws(() => open(`sealed 1/1 ${fixture.sealed}`, other, LABEL), /doesn't fit/);
});

test("the reader prints one line a message, and nothing a stranger can break out of", async () => {
  const log = [];
  const pages = [{ items: [{ id: 5, sealed: fixture.sealed }, { id: 6, sealed: "AAAA" }] }];
  await read({ pem, after: "4", log: (l) => log.push(l), fetcher: async (url) => (assert.equal(url, "https://pointcast.xyz/api/telegram?after=4"), Response.json(pages.shift())) });
  assert.deepEqual(log, ["lunch [chat -1] #5 msg 6 Pat: soup -> 3 (for us)", "#6 wouldn't open with that key.", "opened 1. last: 6"]);
  assert.equal(lineOf({ chat: { id: 9, type: "private" }, update_id: 1, message_id: 2, from: {}, text: "a\nb\u001b[31m" }), "private [chat 9] #1 msg 2 : a b [31m");
  await assert.rejects(read({ pem, after: "1&x" }), /digits/);
});
