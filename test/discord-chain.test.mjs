import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { MADE_HERE, lastSaid, movedMessage, news, newHomes, paperMessage, say, tell, wallFoot } from "../scripts/discord-chain.mjs";
import { OFFICE, keyOf, pieceOf } from "../public/wall/chain.mjs";

const now = Date.parse("2026-12-25T20:00:00Z");
const ART = `KT1${"A".repeat(33)}`;
const SOMEBODY = `tz1${"B".repeat(33)}`;
const row = (t, extra = {}) => ({ last_incremented_at: "2026-12-25T19:00:00Z", token: { name: `piece ${t}`, fa_contract: ART, token_id: String(t), creators: [{ creator_address: SOMEBODY, holder: { alias: "a painter" } }], ...extra } });
const home = (id, extra = {}) => ({ id, from: { address: OFFICE[0] }, to: { address: SOMEBODY }, amount: "1", token: { contract: { address: MADE_HERE[1] }, tokenId: "7", metadata: { name: "The Stapler" } }, ...extra });

function world({ rows = [], signer = OFFICE[0], moves = [], strips = [], latest = [], down = [] } = {}) {
  const asked = [];
  const fetcher = async (url) => {
    asked.push(url);
    if (down.some((d) => url.includes(d))) return { ok: false, status: 503 };
    let body;
    if (url.includes("objkt")) body = { data: { token_holder: rows } };
    else if (url.includes("operations/transactions")) body = [{ initiator: { address: signer } }];
    else if (url.includes("token.contract.in=")) body = moves;
    else if (url.includes("tokens/transfers")) body = [{ transactionId: 1 }];
    else if (url.endsWith("/spotted")) body = { latest };
    else body = { strips };
    return { ok: true, json: async () => body };
  };
  return { fetcher, asked };
}
const quiet = () => ({ wall: new Set(), moved: null, paper: null });

test("a picture the office signed for gets said, whole and with its maker", async () => {
  const { out } = await news({ ...world({ rows: [row(1)] }), now, listed: new Map(), said: quiet() });
  assert.equal(out.length, 1);
  const embed = out[0].body.embeds[0];
  assert.equal(embed.description, "piece 1\nby a painter");
  assert.match(embed.image.url, /\/thumb400$/);
  assert.deepEqual(out[0].body.allowed_mentions, { parse: [] });
});

test("something a stranger sent is left alone", async () => {
  const { out } = await news({ ...world({ rows: [row(1)], signer: SOMEBODY }), now, listed: new Map(), said: quiet() });
  assert.deepEqual(out, []);
});

test("a picture is said once, and it uses our own copy and the name on the wall if there is one", async () => {
  const p = pieceOf(row(1));
  const w = world({ rows: [row(1)] });
  assert.deepEqual((await news({ ...w, now, listed: new Map(), said: { ...quiet(), wall: new Set([wallFoot(p)]) } })).out, []);
  const { out } = await news({ ...w, now, listed: new Map([[keyOf(p), { ...p, by: "somebody we know", pic: "a.webp" }]]), said: quiet() });
  assert.equal(out[0].body.embeds[0].description, "piece 1\nby somebody we know");
  assert.equal(out[0].body.embeds[0].image.url, "https://officenoun.xyz/wall/art/a.webp");
});

test("a dozen at once is two messages, and each one is remembered", async () => {
  const rows = Array.from({ length: 12 }, (_, i) => row(i + 1));
  const sent = [];
  const api = async (method, route, body) => {
    if (route === "/users/@me") return { id: "bot" };
    if (route.endsWith("/channels")) return ["tezos-and-art", "what-everybody-made"].map((name, i) => ({ id: String(i), type: 0, name }));
    if (method === "POST") return sent.push({ author: { id: "bot" }, timestamp: new Date(now).toISOString(), ...body });
    return route.includes("/channels/0/") ? sent : [];
  };
  const run = () => tell({ api, guildId: "g", fetcher: world({ rows }).fetcher, now, log: () => {}, sleep: async () => {} });
  await run();
  assert.deepEqual(sent.map((m) => m.embeds.length), [6, 6]);
  assert.match(sent[0].content, /^12 new pictures/);
  await run();
  assert.equal(sent.length, 2);
});

test("our own pictures aren't other people's", () => {
  assert.equal(pieceOf(row(1, { creators: [{ creator_address: OFFICE[1] }] })), null);
  assert.equal(pieceOf(row(1, { fa_contract: MADE_HERE[0] })), null);
  assert.equal(pieceOf(row(1, { fa_contract: "javascript:alert(1)" })), null);
  assert.equal(pieceOf(row("1/../2")), null);
});

test("new homes leaves out mints, markets and ourselves", () => {
  const all = [home(1), home(2, { from: null }), home(3, { to: { address: ART } }), home(4, { to: { address: OFFICE[1] } })];
  assert.deepEqual(newHomes(all).map((t) => t.id), [1]);
});

test("new homes says titles and numbers, and nobody's wallet", () => {
  const body = movedMessage([home(1), home(2)], 2);
  assert.equal(body.embeds[0].title, "2 of ours went home with somebody");
  assert.equal(body.embeds[0].description, "the stapler (2)");
  assert.ok(!/tz[1-4]/.test(JSON.stringify(body)));
});

test("it waits three hours between new homes, then carries on from where it was", async () => {
  const w = world({ moves: [home(12)] });
  const said = (hours) => ({ ...quiet(), moved: { n: 11, at: now - hours * 3600e3 } });
  assert.deepEqual((await news({ ...w, now, listed: new Map(), said: said(1) })).out, []);
  assert.equal((await news({ ...w, now, listed: new Map(), said: said(4) })).out[0].body.embeds[0].footer.text, "moved 12");
  assert.ok(w.asked.some((u) => u.includes("id.gt=11")));
});

test("the paper chain: only new strips, and hidden ones stay hidden", async () => {
  const at = now / 1000 - 60;
  const strips = [[0, at, "the office", "first"], [1, at, "ann", "one"], [2, at, "", "", "f", 1], [3, at, "bo", "@everyone see http://x.example"]];
  const { out } = await news({ ...world({ strips }), now, listed: new Map(), said: { ...quiet(), paper: { n: 1, at: 0 } } });
  const text = out[0].body.embeds[0].description;
  assert.match(text, /^3\. everyone see \(link\)\nbo$/);
  assert.equal(out[0].body.embeds[0].footer.text, "paper 3");
});

test("a sighting is said once, by number and place", async () => {
  const latest = [[5, 12, now / 1000 - 60, "a cafe in lisbon", "ann"], [4, 3, now / 1000 - 90, "lima", ""]];
  const { out } = await news({ ...world({ latest }), now, listed: new Map(), said: { ...quiet(), spotted: { n: 4, at: 0 } } });
  assert.equal(out[0].body.embeds[0].description, "no. 12: a cafe in lisbon\nseen by ann");
  assert.equal(out[0].body.embeds[0].footer.text, "spotted 5");
});

test("one place being down doesn't stop the others", async () => {
  const { out, trouble } = await news({ ...world({ moves: [home(1)], down: ["objkt", "paper-chain"] }), now, listed: new Map(), said: quiet() });
  assert.equal(out.length, 1);
  assert.deepEqual(trouble, ["the wall", "the paper chain"]);
});

test("words from outside can't ping, link or format", () => {
  assert.equal(say("<@123> **hi** @here see evil.com/x"), "\\*\\*hi\\*\\* here see (link)");
  assert.equal([...say("x".repeat(200), 20)].length, 20);
});

test("it only believes its own small print", () => {
  const m = (id, text) => ({ author: { id }, timestamp: "2026-12-25T10:00:00Z", embeds: [{ footer: { text } }] });
  assert.equal(lastSaid([m("bot", "moved 5"), m("bot", "moved 9"), m("me", "moved 99"), m("bot", "moved x")], "bot", "moved").n, 9);
  assert.equal(lastSaid([], "bot", "moved"), null);
});

test("the public log holds no titles and no words, and a missing room means silence", async () => {
  const log = [], sent = [];
  const strips = [[1, now / 1000 - 60, "ann", "secretwords"]];
  const api = (names) => async (method, route, body) => {
    if (route === "/users/@me") return { id: "bot" };
    if (route.endsWith("/channels")) return names.map((name, i) => ({ id: String(i), type: 0, name }));
    if (method === "POST") return sent.push(body);
    return [];
  };
  const run = (names) => tell({ api: api(names), guildId: "g", fetcher: world({ rows: [row(1)], strips }).fetcher, now, log: (l) => log.push(l), sleep: async () => {} });
  await run(["tezos-and-art", "what-everybody-made"]);
  assert.equal(sent.length, 2);
  assert.ok(!/secretwords|piece 1|ann\b/.test(log.join("\n")));
  await run(["tezos-and-art"]);
  assert.equal(sent.length, 2);
});

test("the wall's list is in order: every piece is a picture by somebody else, once", async () => {
  const { pieces } = JSON.parse(await readFile(new URL("../public/wall/pieces.json", import.meta.url), "utf8"));
  assert.equal(new Set(pieces.map(keyOf)).size, pieces.length);
  for (const p of pieces) {
    if (p.c === "solana") assert.match(p.t, /^[1-9A-HJ-NP-Za-km-z]{32,44}$/, p.name);
    else assert.ok(pieceOf({ last_incremented_at: p.at, token: { name: p.name, fa_contract: p.c, token_id: p.t, creators: [] } }), p.name);
    assert.match(p.at, /^\d{4}-\d\d-\d\d$/);
  }
  assert.deepEqual(pieces.map((p) => p.at), pieces.map((p) => p.at).sort().reverse());
});

test("no coin on the wall", async () => {
  for (const f of ["index.html", "wall.js", "chain.mjs"]) assert.ok(!/officenoun\b(?!\.xyz|\.pages\.dev\/|<|")|8eR2|\$OFFICE|pump\.fun/i.test((await readFile(new URL(`../public/wall/${f}`, import.meta.url), "utf8")).replace(/x\.com\/officenoun/g, "")), f);
});

test("every picture on the wall has its own small copy", async () => {
  const { pieces } = JSON.parse(await readFile(new URL("../public/wall/pieces.json", import.meta.url), "utf8"));
  assert.equal(new Set(pieces.map((p) => p.pic)).size, pieces.length);
  for (const p of pieces) { assert.match(p.pic, /^[a-z0-9-]+\.webp$/); assert.ok((await readFile(new URL(`../public/wall/art/${p.pic}`, import.meta.url))).length < 200_000); assert.ok(p.w > 0 && p.h > 0); }
});
