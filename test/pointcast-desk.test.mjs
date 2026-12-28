import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { consent, takeReturn, readCard, exchange } from "../public/kit/passport/pointcast.js";

const office = "https://officenoun.xyz", town = "https://pointcast.xyz";
const callback = office + "/kit/passport/pointcast/";
const now = Date.now(), code = "b".repeat(43);
const response = {
  ok: true, iss: town, aud: office, scope: ["card"], sub: "pc_" + "a".repeat(32),
  approvedAt: new Date(now - 1500).toISOString(), issuedAt: new Date(now).toISOString(), access: "none-ongoing",
  card: { name: "River", handle: "quiet-lake", wallet: "public-wallet", avatar: "https://example.org/", bio: "bio" }
};
function tab() {
  const data = new Map();
  return {
    data,
    setItem: (k, v) => data.set(k, v),
    getItem: k => data.get(k) ?? null,
    removeItem: k => data.delete(k)
  };
}
function start(from = "desk", job = "one email", storage = tab()) {
  const url = new URL(consent(storage, from, job, now));
  const state = url.searchParams.get("state");
  const back = new URL(callback + "?pc_state=" + state + "&pc_code=" + code);
  return { url, state, storage, back };
}

test("only the canonical office and the card request go to PointCast, with fresh state per attempt", () => {
  const { url, storage, state, back } = start();
  assert.equal(url.origin + url.pathname, town + "/connect");
  assert.match(state, /^[a-f0-9]{48}$/);
  assert.deepEqual(Object.fromEntries(url.searchParams), {client: office, scope: "card", state, mode: "redirect", redirect_uri: callback});
  assert.deepEqual(JSON.parse([...storage.data.values()][0]), {state, at: now, from: "desk", job: "one email"});
  assert.throws(() => takeReturn(tab(), back, now));
  const second = start("passport", "code", storage);
  assert.notEqual(second.state, state);
  assert.throws(() => takeReturn(storage, back, now));
  assert.deepEqual(takeReturn(storage, second.back, now), {from: "passport", job: "code", back: "/kit/passport/#desk=code", code});
  assert.equal(storage.data.size, 0);
  assert.throws(() => takeReturn(storage, second.back, now));
  assert.throws(() => consent(tab(), "https://example.org", "code"));
  assert.throws(() => consent(tab(), "desk", "../"));
  assert.throws(() => consent({ ...tab(), setItem() {} }, "desk", ""));
});

test("a denial, mixed response, expired state or malformed code never supplies a code to exchange", () => {
  for (const query of ["pc_error=denied", "pc_code=bad", "pc_state=again", "pc_code=" + code + "&pc_error=denied",
    "pc_code=" + code + "&pc_code=" + code, "pc_code=" + code + "&next=https://example.org/", "pc_code=" + code + "%20"]) {
    const { storage, state } = start();
    const trip = takeReturn(storage, new URL(callback + "?pc_state=" + state + "&" + query), now);
    assert.equal(trip.back, "/open/#desk=one%20email");
    assert.equal(trip.code, undefined);
    assert.ok(trip.error);
    assert.equal(trip.error === "denied", query === "pc_error=denied");
    assert.equal(storage.data.size, 0);
  }
  for (const when of [now - 1, now + 600001]) {
    const { storage, back } = start();
    assert.equal(takeReturn(storage, back, when).error, "expired");
  }
  for (const mutate of [url => url.host = "example.org", url => url.hash = "desk=code", url => url.pathname = "/"]) {
    const { storage, back } = start();
    mutate(back);
    assert.throws(() => takeReturn(storage, back, now));
  }
  const { storage, back } = start();
  storage.removeItem = () => {};
  assert.throws(() => takeReturn(storage, back, now));
});

test("a card supplies only a short suggestion and a separate site-specific match, with no email, wallet or profile", async () => {
  const first = await readCard(response, now);
  assert.match(first.shortcut, /^[a-f0-9]{64}$/);
  assert.deepEqual(first, {shortcut: first.shortcut, nickname: "River", hasCard: true});
  assert.deepEqual(await readCard({...response, card: null}, now), {...first, nickname: "", hasCard: false});
  for (const name of ["a@b.com", "Lee Jane", "0123456789", "<img>", "A".repeat(11), "a\u202eb"]) {
    const clean = await readCard({...response, card: {name, handle: "piper"}}, now);
    assert.equal(clean.nickname, "piper");
    assert.equal(clean.shortcut, first.shortcut);
  }
  const second = await readCard({...response, sub: "pc_" + "z".repeat(32), card: {name: "A B", handle: "user-123"}}, now);
  assert.equal(second.nickname, "");
  assert.notEqual(second.shortcut, first.shortcut);
});

test("a bad audience, unexpected authority, stale response or malformed card fails closed", async () => {
  for (const change of [
    {ok: false}, {iss: office}, {aud: office + "/"}, {access: "ongoing"}, {sub: "hello"},
    {scope: ["card", "wallet"]}, {scope: "card"}, {wallet: "address"}, {card: {}}, {card: undefined},
    {card: {handle: "a b", name: "River"}}, {card: {handle: "river", name: 3}},
    {approvedAt: "never"}, {issuedAt: new Date(now - 10000).toISOString()},
    {approvedAt: new Date(now - 120001).toISOString()}, {issuedAt: null}
  ]) await assert.rejects(readCard({...response, ...change}, now), /invalid-card/);
  await assert.rejects(readCard(response, now + 300001), /invalid-card/);
});

test("a bounded one-time exchange sends exactly the code and client, without credentials or redirects", async t => {
  let answer = Response.json(response);
  const signal = new AbortController().signal;
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    assert.equal(url, town + "/api/connect/token");
    assert.equal(opts.method, "POST");
    assert.equal(opts.signal, signal);
    assert.equal(opts.credentials, "omit");
    assert.equal(opts.referrerPolicy, "no-referrer");
    assert.equal(opts.redirect, "error");
    assert.equal(opts.cache, "no-store");
    assert.deepEqual(JSON.parse(opts.body), { code, client: office });
    return answer;
  });
  assert.equal((await exchange(code, signal)).nickname, "River");
  answer = Response.json({...response, note: "x".repeat(32768)});
  await assert.rejects(exchange(code, signal), /body-too-large/);
  answer = new Response(JSON.stringify(response));
  await assert.rejects(exchange(code, signal), /unavailable/);
  answer = Response.json(response, {status: 400});
  await assert.rejects(exchange(code, signal), /unavailable/);
});

test("the return page is private, clears the URL before exchange and has no posting or presence scripts", async () => {
  const read = file => readFile(new URL("../public/kit/passport/pointcast/" + file, import.meta.url), "utf8");
  const page = await read("index.html"), script = await read("return.js");
  assert.match(page, /noindex, nofollow/);
  assert.match(page, /name="referrer" content="no-referrer"/);
  assert.match(page, /connect-src https:\/\/pointcast\.xyz\/api\/connect\/token;/);
  assert.deepEqual(page.match(/<script[^>]*>/g), ['<script src="return.js" defer>']);
  assert.match(page, /<input type="checkbox" id="remember">/);
  assert.match(script, /history\.replaceState[\s\S]*takeReturn\(sessionStorage, url\)[\s\S]*await exchange/);
  assert.doesNotMatch(page + script, /innerHTML|insertAdjacentHTML|api\/loom|presence\.js|WebSocket|document\.cookie/);
});
