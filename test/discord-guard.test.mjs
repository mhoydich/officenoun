import test from "node:test";
import assert from "node:assert/strict";
import { asked, badLink, codeFor, guard, judge, links, markOf, NOTES, OUTSIDE, personOf, posing } from "../scripts/discord-guard.mjs";

const NOW = Date.parse("2026-12-30T22:00:00Z");
const idAt = (ms, n = 0) => String(((BigInt(ms) - 1420070400000n) << 22n) + BigInt(n));
const OLD = idAt(NOW - 900 * 86400e3);
const NEW = idAt(NOW - 86400e3);
const act = (content, o = {}) => judge({ content, author: { id: o.id ?? OLD }, attachments: o.files?.map((filename) => ({ filename })) ?? [] }, { now: NOW, ...o }).act;

test("ordinary talk stays where it is", () => {
  for (const said of [
    "hola leo", "gm", "Suppp", "Pls who is the dev?", "can I have a horse?", "Who's holding 8.66%?", "I also hold the coin on PF",
    "https://officenoun.xyz/live/", "www.officenoun.com", "https://officenoun.com/track/bring", "https://klipy.com/gifs/hello-world-seytonic", "https://objkt.com/tokens/KT1E888jw4tAfmVUqSVALMaPwBE4aVLiYKV9/34",
    "how do i connect my wallet?", "i bought it with my old wallet", "should i move it from my old wallet to a new one", "discord.gg/QsuQxErkvD",
    "never share your seed phrase with anybody", "is this a scam? he asked me to verify my wallet", "wait.what", "v2.1.0 is out", "i made $20 selling lemonade that day",
    "I'm going to Illinois. It'll be cold. Is It far?", "love this https://x.com/officenoun/status/2137566720768213302"
  ]) assert.equal(act(said), "keep", said);
});

test("the usual tricks go, and so does whoever posted them", () => {
  for (const said of [
    "Hello everyone \nI need an oId waIIet that has transactions and dead tokens in it if you have any I will buy it for 3soI and  above dm",
    "i buy old wallets, dm me", "buying empty phantom wallets, paying 2 sol each", "enter your recovery phrase here to fix it", "send me your private key and i'll sort it out",
    "please verify your wallet https://fix-node.app/sync", "claim your airdrop now https://airdrop-hub.top", "free mint is live officen0un.app", "https://disc0rd-nitro.gift/claim",
    "https://officenoun-claim.xyz", "go to xn--pump-9na.fun", "https://metamask-support.io"
  ]) assert.equal(act(said), "out", said);
  assert.equal(act("new wallet, it's great", { files: ["Setup.exe"] }), "out");
});

test("a link nobody can see the end of comes down, and an old friend isn't thrown out for it", () => {
  assert.equal(act("look at this https://bit.ly/3xYz"), "down");
  assert.equal(act("join us discord.gg/abcdef", { known: true }), "down");
  assert.equal(act("join us t.me/moon", { id: NEW }), "out");
  assert.equal(act("i buy old wallets, dm me", { known: true }), "down");
  assert.equal(act("https://strange.example.com/page", { id: NEW }), "look");
  assert.equal(act("https://strange.example.com/page"), "keep");
  assert.equal(act("@everyone https://strange.example.com/page"), "down");
  assert.equal(act("the very same long sentence, posted in every single room we have", { copies: 3 }), "out");
  assert.equal(act("i buy old wallets, dm me", { crew: true }), "keep");
});

test("links are found with and without https", () => {
  assert.deepEqual(links("see officenoun.xyz/live and hxxps://a.b.com/x (https://www.x.com/y)").map((l) => l.host), ["officenoun.xyz", "a.b.com", "x.com"]);
  assert.equal(badLink(links("https://discord.com/invite/other")[0]), "an invite to another server");
  assert.equal(badLink(links("http://203.0.113.9/login")[0]), "a bare address");
});

test("nobody gets to come in as us", () => {
  for (const name of ["Office Noun Support", "0ffice Noun", "front desk", "Discord Moderator", "ADMIN", "help desk"]) assert.ok(posing(name), name);
  for (const name of ["Leo", "Warrior", "bhizz", "whizke", "Moneyfesting", "Vargas", "Flowkist", "mhoydich", "badminton fan"]) assert.ok(!posing(name), name);
});

test("a code stands for a person, and only the bot can read it", () => {
  const code = codeFor("123456789012345678", "secret");
  assert.equal(personOf(code, "secret"), "123456789012345678");
  assert.throws(() => personOf(code, "somebody else"));
  assert.ok(!code.includes("1234567"));
});

function server({ messages = [], members = {} } = {}) {
  const calls = [];
  const roles = [{ id: "1", name: "@everyone", permissions: "0" }, { id: "5", name: "crew", permissions: "0" }];
  const api = async (method, route, body) => {
    calls.push(`${method} ${route}`);
    if (method === "GET" && route.endsWith("/channels")) return [{ id: "9", type: 0, name: "general" }, { id: "8", type: 4, name: "the floor" }];
    if (method === "GET" && route === "/users/@me") return { id: "77" };
    if (method === "GET" && route === "/guilds/1") return { id: "1", owner_id: "42" };
    if (method === "GET" && route.endsWith("/roles")) return roles;
    if (method === "POST" && route.endsWith("/roles")) { const r = { id: "6", ...body }; roles.push(r); return r; }
    if (method === "GET" && /\/messages\?/.test(route)) return messages;
    if (method === "GET" && /\/messages\/\d+$/.test(route)) return messages.find((m) => route.endsWith(m.id)) ?? null;
    const who = /\/members\/(\d+)$/.exec(route);
    if (method === "GET" && who) return members[who[1]] ?? { roles: [], joined_at: new Date(NOW - 86400e3).toISOString() };
    return null;
  };
  return { api, calls, roles };
}

test("a scam comes down, its author goes outside, the room gets one note, and the log names nobody", async () => {
  const bad = { id: idAt(NOW - 60e3, 1), type: 0, content: "i buy old wallets, dm me", author: { id: OLD, username: "somebody" } };
  const ok = { id: idAt(NOW - 50e3, 2), type: 0, content: "gm", author: { id: "42", username: "owner" } };
  const s = server({ messages: [ok, bad] });
  const said = [];
  const r = await guard({ api: s.api, guildId: "1", now: NOW, log: (x) => said.push(x) });
  assert.deepEqual([r.down, r.outside, r.look], [1, 1, 0]);
  assert.equal(s.roles.at(-1).name, OUTSIDE);
  assert.ok(s.calls.includes(`DELETE /channels/9/messages/${bad.id}`));
  assert.ok(s.calls.includes(`PUT /guilds/1/members/${OLD}/roles/6`));
  assert.equal(s.calls.filter((c) => c === "POST /channels/9/messages").length, 1);
  assert.ok(!s.calls.some((c) => c.includes(ok.id)));
  assert.equal(s.calls.filter((c) => c.includes("/permissions/6")).length, 2);
  assert.ok(!said.join("\n").match(/\d{10}|somebody|wallets/), said.join("\n"));
  assert.equal(r.report[0].by, "somebody");
});

test("crew and the owner are never put outside, and an old message is left for people to deal with", async () => {
  const crew = { id: idAt(NOW - 60e3, 1), type: 0, content: "i buy old wallets, dm me", author: { id: NEW, username: "friend" } };
  const hoursAgo = { id: idAt(NOW - 5 * 3600e3, 1), type: 0, content: "i buy old wallets, dm me", author: { id: OLD, username: "x" } };
  const s = server({ messages: [crew, hoursAgo], members: { [NEW]: { roles: ["5"] } } });
  const r = await guard({ api: s.api, guildId: "1", now: NOW, log: () => {} });
  assert.deepEqual([r.down, r.outside], [0, 0]);
});

test("the desk can put one outside by hand, and let them back in", async () => {
  const m = { id: idAt(NOW - 9 * 3600e3, 1), type: 0, content: "hello", author: { id: OLD, username: "x" } };
  const s = server({ messages: [m] });
  const r = await guard({ api: s.api, guildId: "1", token: "t", now: NOW, out: [{ room: "general", id: m.id }], log: () => {} });
  assert.equal(r.outside, 1);
  await guard({ api: s.api, guildId: "1", token: "t", now: NOW, back: [r.report[0].code], log: () => {} });
  assert.ok(s.calls.includes(`DELETE /guilds/1/members/${OLD}/roles/6`));
});

test("somebody whose message is gone can still be put outside, by a mark that isn't their number", async () => {
  const joined = { id: idAt(NOW - 30 * 3600e3, 1), type: 7, content: "", author: { id: OLD, username: "x" } };
  const s = server({ messages: [joined] });
  const said = [];
  const { messages, people } = asked(`person/${markOf(OLD)} general/123456789012345678`);
  assert.deepEqual([messages.length, people], [1, [markOf(OLD)]]);
  const r = await guard({ api: s.api, guildId: "1", now: NOW, people, log: (x) => said.push(x) });
  assert.equal(r.outside, 1);
  assert.ok(s.calls.includes(`PUT /guilds/1/members/${OLD}/roles/6`));
  assert.ok(!said.join("\n").includes(OLD));
  assert.throws(() => asked("person/zz"));
});

test("the notes are kind and say what to do", () => {
  for (const words of Object.values(NOTES)) assert.ok(words.length < 260 && !/[A-Z!]/.test(words), words);
});
