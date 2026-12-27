import test from "node:test";
import assert from "node:assert/strict";
import * as B from "../public/open/copied/badge.js";
import { JOBS, FALLBACK } from "../public/open/copied/jobs.js";
import { HIDE, ROOM, seats } from "../public/open/copied/seats.js";
import { onRequestGet } from "../functions/open/post.js";
import * as Me from "../public/open/me.js";
import * as Q from "../public/open/rules.js";

const NINE = Date.parse("2027-01-04T09:00:00-08:00"), at = (min) => new Date(NINE + min * 60000).toISOString();
const mike = await B.make(), ana = await B.make();
let n = 0;
const typed = (min, name, body, kind = "human") => ({ id: `t${n++}`, seq: n, at: at(min), from: { name, kind }, body, parent: null, via: null, hidden: false });
const signed = async (min, me, name, said, room = ROOM) => ({ ...typed(min, name, await B.sign(me.keys, room, name, said, NINE + min * 60000)), from: { name, kind: "human", address: me.address } });
const who = async (list, min, room = ROOM) => seats(list, NINE / 1000 + min * 60, HIDE, await B.proofs(list, room));
const short = (list) => list.map((s) => `${s.seat} ${s.name} ${s.job}${s.done ? " done" : ""}${s.badge === mike.address ? " (mike's badge)" : ""}`);

test("a badge is an ordinary did:key, and it reads back", () => {
  assert.match(mike.address, /^did:key:z6Mk[1-9A-HJ-NP-Za-km-z]{44}$/); assert.equal(B.keyOf(mike.address).length, 32); assert.equal(B.address(B.keyOf(mike.address)), mike.address);
  /* the one everybody uses as an example */
  assert.equal(B.address(B.keyOf("did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK")), "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK");
  for (const x of ["", null, undefined, "mike", "did:key:z6Mk", mike.address + "a", mike.address.replace("z6Mk", "z6Ml"), `x ${mike.address}`]) assert.equal(B.keyOf(x), null, String(x));
});

test("the letters in a link are for one badge and one account", async () => {
  const a = await B.pass(mike.address, "x", "mhoydich"); assert.match(a, /^[1-9A-HJ-NP-Za-km-z]{12}$/); assert.equal(await B.pass(mike.address, "x", "MHoydich"), a);
  for (const other of [B.pass(ana.address, "x", "mhoydich"), B.pass(mike.address, "bluesky", "mhoydich"), B.pass(mike.address, "x", "mhoydic")]) assert.notEqual(await other, a);
  for (const none of [B.pass("mike", "x", "mhoydich"), B.pass(mike.address, "x", ""), B.pass(mike.address, "", "mhoydich")]) assert.equal(await none, "");
});

test("the same seed is the same badge anywhere, and that's what goes in a passkey", async () => {
  const seed = crypto.getRandomValues(new Uint8Array(32)), a = await B.make(seed), b = await B.make(seed); assert.equal(a.address, b.address); assert.notEqual(a.address, mike.address); assert.equal(mike.seed.length, 32);
  /* a well-known pair, so it's really ed25519 and not only the same as itself (rfc 8032, the first test) */
  const hex = (h) => Uint8Array.from(h.match(/../g), (x) => parseInt(x, 16)); assert.deepEqual(B.keyOf((await B.make(hex("9d61b19deffd5a60ba844af492ec2cc44449c5697b326919703bac031cae7f60"))).address), hex("d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a"));
  const box = Me.packed(seed, "mike"); assert.equal(box.length, 36); const back = await Me.unpacked(box); assert.equal(back.name, "mike"); assert.equal(back.address, a.address);
  assert.ok(Me.packed(seed, "ミケミケミケミケミケ").length <= 64); assert.equal((await Me.unpacked(Me.packed(seed, "ミケ"))).name, "ミケ");
  for (const bad of [new Uint8Array(0), seed, Me.packed(seed, "fuckface")]) assert.equal(await Me.unpacked(bad), null);
  /* signing on the second device is the same as signing on the first */
  const m = await signed(0, back, "mike", "in a plan"); assert.equal((await B.proofs([m], ROOM)).get(m.id), a.address);
});

test("the Loom gives back their days and where else they are", () => {
  const p = { address: mike.address, days: ["2027-01-06"], on: [] }, line = (day, body, to = ROOM) => ({ to, at: `2027-01-0${day}T18:00:00Z`, body });
  Me.remember(p, [line(4, "in a plan signed hufpw abc"), line(5, "in inbox i'm mhoydich on x, post 2140000000000000001 signed hufpw wfNb7…"), line(5, "done inbox i'm oldname on x, post 2130000000000000001 signed…").valueOf(), line(3, "hello", "#office-story"), line(5, "in a plan i'm mike.bsky.social on bluesky, post 3n5lzk…"), { to: ROOM, at: "never" }], ROOM);
  assert.deepEqual(p.days, ["2027-01-04", "2027-01-05", "2027-01-06"]); assert.deepEqual(p.on, [{ on: "x", who: "mhoydich", id: "2140000000000000001" }]);
  assert.deepEqual(Me.remember({ address: "", days: [], on: [] }, [line(4, "in a plan")], ROOM).days, []);
});

test("only the note they signed counts, in that room, by that name, about then", async () => {
  const m = await signed(0, mike, "mike", "in a plan"), is = async (x, room = ROOM) => (await B.proofs([x], room)).get(x.id) ?? "";
  assert.equal(await is(m), mike.address);
  assert.equal(await is({ ...m, from: { ...m.from, name: "ana" } }), ""); assert.equal(await is({ ...m, from: { ...m.from, address: ana.address } }), "");
  assert.equal(await is({ ...m, body: m.body.replace("a plan", "laundry") }), ""); assert.equal(await is({ ...m, body: "in a plan" }), ""); assert.equal(await is(m, "#office-story"), "");
  assert.equal(await is({ ...m, at: at(14) }), mike.address); assert.equal(await is({ ...m, at: at(17) }), ""); assert.equal(await is({ ...m, at: at(-17) }), "");
  for (const body of [null, "", "signed", `in a plan\nsigned abcde ${"A".repeat(86)}`, `in a plan\nsigned zzzzzz ${"-".repeat(86)}`]) assert.equal(await is({ ...m, body }), "");
  assert.equal((await B.proofs(null, ROOM)).size, 0);
});

test("somebody who types mike can't move mike", async () => {
  const room = [await signed(0, mike, "mike", "in a plan")];
  assert.deepEqual(short(await who(room, 1)), ["1 mike a plan (mike's badge)"]);
  room.push(typed(1, "mike", "out")); assert.deepEqual(short(await who(room, 2)), ["1 mike a plan (mike's badge)"]);
  room.push(await signed(2, ana, "mike", "out")); assert.deepEqual(short(await who(room, 3)), ["1 mike a plan (mike's badge)"]);
  room.push(typed(3, "mike", "in laundry")); assert.deepEqual(short(await who(room, 4)), ["1 mike a plan (mike's badge)", "2 mike laundry"]);
  /* his own words, played back later by somebody else */
  const out = await signed(5, mike, "mike", "out"); room.push(out, await signed(6, mike, "mike", "in inbox"));
  assert.deepEqual(short(await who(room, 7)), ["1 mike inbox (mike's badge)", "2 mike laundry"]);
  /* that's worth no more than typing it, so the mike with no badge goes and this one stays */
  room.push({ ...out, id: "again", seq: 99, at: at(8) }); assert.deepEqual(short(await who(room, 9)), ["1 mike inbox (mike's badge)"]);
  /* and whoever reads the room without looking at badges sees what they always saw */
  assert.deepEqual(seats(room.slice(0, 2), NINE / 1000 + 120), []);
});

test("a new name on the same badge is the same person at the same desk", async () => {
  const room = [await signed(0, mike, "mike", "in a plan"), typed(1, "ana", "in inbox"), await signed(2, mike, "mikey", "done a plan")];
  assert.deepEqual(short(await who(room, 3)), ["1 mikey a plan done (mike's badge)", "2 ana inbox"]);
});

test("where else they are only comes with a badge", async () => {
  const c = { on: "x", who: "mhoydich", id: "2140000000000000001" }, b = { on: "bluesky", who: "mike.bsky.social", id: "3n5lzkxux722e" };
  const [a] = await who([await signed(0, mike, "mike", ["in a plan", B.claim(c), B.claim(b)].join("\n"))], 1); assert.deepEqual(a.on, [c, b]); assert.equal(a.job, "a plan");
  const [z] = await who([typed(0, "mike", ["in a plan", B.claim(c)].join("\n"))], 1); assert.equal(z.on, undefined);
  assert.deepEqual(B.claims("in a plan\ni'm https://evil.com on x, post 1\ni'm a b on x, post 2140000000000000001\ni'm mike on myspace, post 2140000000000000001"), []);
  assert.doesNotMatch(B.claim(c) + B.claim(b), /[@#]|https?:/); /* the Loom would carry those to other rooms */
});

test("the link somebody pastes", () => {
  const x = { on: "x", who: "mhoydich", id: "2140000000000000001" }, b = { on: "bluesky", who: "mike.bsky.social", id: "3n5lzkxux722e" };
  for (const s of ["https://x.com/mhoydich/status/2140000000000000001?s=46&t=abc", " x.com/mhoydich/status/2140000000000000001 ", "https://twitter.com/mhoydich/status/2140000000000000001/photo/1", "https://mobile.x.com/mhoydich/status/2140000000000000001#m"]) assert.deepEqual(B.post(s), x, s);
  assert.deepEqual(B.post("https://x.com/i/web/status/2140000000000000001"), { ...x, who: "i" }); assert.deepEqual(B.post("https://bsky.app/profile/mike.bsky.social/post/3n5lzkxux722e"), b);
  for (const s of ["", null, "hello", "https://x.com/mhoydich", "https://evil.com/x.com/mhoydich/status/2140000000000000001", "https://x.com.evil.com/mhoydich/status/2140000000000000001", "https://x.com/mhoydich/status/21400000000000abc", "javascript:alert(1)"]) assert.equal(B.post(s), null, String(s));
  assert.equal(B.page(x), "https://x.com/mhoydich"); assert.equal(B.page(b), "https://bsky.app/profile/mike.bsky.social");
});

test("the check: their account posted the link that was made for it, and nobody else's links get opened", async () => {
  const badge = mike.address, mine = await B.pass(badge, "x", "mhoydich"), sky = await B.pass(badge, "bluesky", "mike.bsky.social"), real = globalThis.fetch, asked = [];
  const tweet = (by, html) => ({ author_url: `https://x.com/${by}`, html: `<blockquote><p>${html}</p></blockquote>` }), short = (n) => `<a href="https://t.co/${n}">https://t.co/${n}</a>`;
  const web = {
    "status/2140000000000000001": tweet("mhoydich", `i'm working on a plan ${short("aaa")}`), "https://t.co/aaa": Q.linkTo("mike", mine),
    "status/2140000000000000002": tweet("mhoydich", `a plan ${short("bbb")}`), "https://t.co/bbb": `https://evil.com/?me=${mine}`,
    "status/2140000000000000003": tweet("mhoydich", `my badge is ${mine} pic.twitter.com/${mine}`), "status/2140000000000000004": tweet("mhoydich", short("ccc")), "https://t.co/ccc": `${Q.linkTo("mike", mine)}x`,
    "status/2140000000000000005": tweet("mhoydich", short("ddd")), "https://t.co/ddd": `https://evil.com/?u=xofficenoun.xyz/open/?me=${mine}`,
    "status/2140000000000000007": tweet("mhoydich", short("eee")), "https://t.co/eee": `page:${Q.linkTo("mike", mine)}`,
    /* a friend liked it so much she posted mike's link herself. that doesn't make mike her */
    "status/2140000000000000006": tweet("ana", `come and sit with mike ${short("aaa")}`),
    "post/3n5lzkxux722e": { thread: { post: { author: { handle: "mike.bsky.social", did: "did:plc:abc" }, record: { text: "a plan", facets: [{ features: [{ uri: Q.linkTo("mike", sky) }] }] } } } },
    "post/3n5lzkxux722f": { thread: { post: { author: { handle: "ana.bsky.social", did: "did:plc:def" }, record: { text: `look ${Q.linkTo("mike", sky)}` } } } },
  };
  globalThis.fetch = async (url, o = {}) => {
    const u = decodeURIComponent(String(url)); asked.push(`${o.method ?? "GET"} ${new URL(url).host}`);
    if (u.startsWith("https://t.co/")) { assert.equal(o.redirect, "manual"); if (web[u].startsWith("page:")) return new Response(o.method === "HEAD" ? null : `<META http-equiv="refresh" content="0;URL=${web[u].slice(5).replace("&", "&amp;")}">`); assert.equal(o.method, "HEAD"); return new Response(null, { status: 301, headers: { location: web[u] } }); }
    const k = Object.keys(web).find((x) => u.includes(x)); return k ? Response.json(web[k]) : new Response("{}", { status: 404 });
  };
  try {
    const ask = async (q) => (await onRequestGet({ request: new Request(`https://officenoun.pages.dev/open/post?${new URLSearchParams(q)}`) })).json(), x = (id, who = "mhoydich", b = badge) => ask({ on: "x", who, id: `214000000000000000${id}`, badge: b });
    assert.deepEqual(await x(1), { ok: true, on: "x", who: "mhoydich", id: "2140000000000000001" }); assert.equal((await x(1, "i")).who, "mhoydich"); assert.equal((await x(1, "whoever")).who, "mhoydich");
    assert.equal((await x(7)).ok, true);
    for (const [i, links] of [[2, ["evil.com"]], [3, []], [4, ["officenoun.xyz"]], [5, ["evil.com"]]]) assert.deepEqual(await x(i), { ok: false, why: "no badge", who: "mhoydich", links }, String(i));
    assert.deepEqual(await x(6, "ana"), { ok: false, why: "no badge", who: "ana", links: ["officenoun.xyz"] }); assert.equal((await x(1, "mhoydich", ana.address)).why, "no badge"); assert.equal((await x(9)).why, "gone");
    assert.deepEqual(await ask({ on: "bluesky", who: "mike.bsky.social", id: "3n5lzkxux722e", badge }), { ok: true, on: "bluesky", who: "mike.bsky.social", id: "3n5lzkxux722e" }); assert.equal((await ask({ on: "bluesky", who: "ana.bsky.social", id: "3n5lzkxux722f", badge })).ok, false);
    for (const q of [{}, { on: "x", who: "a b", id: "1", badge }, { on: "x", who: "mhoydich", id: "2140000000000000001", badge: "mike" }, { on: "http://evil.com", who: "mhoydich", id: "2140000000000000001", badge }]) assert.equal((await ask(q)).ok, false);
    assert.deepEqual([...new Set(asked)].sort(), ["GET public.api.bsky.app", "GET publish.x.com", "GET t.co", "HEAD t.co"]);
    globalThis.fetch = async () => { throw new Error("down"); }; assert.equal((await x(1)).why, "busy");
  } finally { globalThis.fetch = real; }
  for (const w of ["link", "no badge", "gone", "busy"]) assert.ok(Q.WHY[w], w);
  assert.equal(Q.WHY.other("mhoydich", "mike"), "that post's from mhoydich, and you told us mike. if you're mhoydich, change it in your socials and post again.");
});

test("the post they can send says what they did, and whose desk to look for", () => {
  const p = { jobs: ["inbox"], done: false, on: true }, url = Q.linkTo("mike", "abcdefghijkm"), q = (u) => new URL(u).searchParams;
  assert.equal(url, "https://officenoun.xyz/open/?with=mike&me=abcdefghijkm"); assert.equal(Q.linkTo("mike", ""), "https://officenoun.xyz/open/?with=mike"); assert.equal(Q.linkTo("", ""), "https://officenoun.xyz/open/"); assert.equal(Q.linkTo("a&b c", ""), "https://officenoun.xyz/open/?with=a%26b%20c");
  assert.equal(q(Q.postLink("x", p, url)).get("text"), "i'm working on my inbox at the @officenoun office. there's a horse race on the break."); assert.equal(q(Q.postLink("x", p, url)).get("url"), url);
  assert.equal(q(Q.postLink("bluesky", p, url)).get("text"), `i'm working on my inbox at the Office Noun office. there's a horse race on the break. ${url}`); assert.equal(q(Q.postLink("threads", p, url)).get("url"), url);
  assert.equal(Q.postWords({ jobs: ["inbox", "a plan", "inbox", "code"], done: true, on: false }), "i finished my inbox, a plan and some code at the Office Noun office. there's a desk free.");
  for (const j of [...JOBS, FALLBACK]) assert.match(Q.postWords({ jobs: [j] }), /^i'm working on (my|some|the|a|one) /, j);
  assert.equal(Q.check("officenoun.xyz"), "https://officenoun.pages.dev/open/post"); assert.equal(Q.check("open-office-loom.officenoun.pages.dev"), "/open/post");
});

test("handles, however they get pasted", () => {
  for (const [raw, want] of [["@mhoydich", "mhoydich"], ["https://www.instagram.com/mhoydich/?hl=en", "mhoydich"], ["x.com/mhoydich", "mhoydich"], ["https://www.tiktok.com/@michaelhoydich", "michaelhoydich"], ["https://bsky.app/profile/mike.bsky.social", "mike.bsky.social"], ["https://www.threads.net/@mike", "mike"], [" mike ", "mike"]]) assert.equal(Me.handle(raw), want, raw);
  for (const raw of ["", null, "bad handle", "a!b", "https://evil.com/mike", "<b>", "@", "mike.", "x".repeat(60)]) assert.equal(Me.handle(raw), "", String(raw));
});

test("people are called all sorts of things on x, and only the rude ones are out", () => {
  for (const h of ["mhoydich", "officenoun", "mike.eth", "mike_nft", "cryptomike", "mike1234567", "0xmike", "tez.art", "mike.bsky.social", "dickvandyke", "essexgirl", "kikis_delivery", "scunthorpe_united", "therapistjane"]) assert.equal(Q.rude(h), false, h);
  for (const h of ["fuckface", "f_u_c_k", "fuck.eth", "nazi88"]) assert.equal(Q.rude(h), true, h);
});

test("the days add up", () => {
  const p = { days: ["2027-01-04", "2027-01-05"] };
  assert.equal(Me.dayNumber(p, new Date(2027, 0, 5, 10)), 2); assert.equal(Me.dayNumber(p, new Date(2027, 0, 6, 10)), 3);
  assert.deepEqual([1, 3, 10, 11, 12, 13, 21, 22, 23, 101, 111].map(Me.nth), ["first", "third", "tenth", "11th", "12th", "13th", "21st", "22nd", "23rd", "101st", "111th"]);
});
