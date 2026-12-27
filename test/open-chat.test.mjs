import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { FALLBACK, JOBS } from "../live-lib/open/jobs.js";
import { GONE, LETTERS, called, closest, desks, move } from "../live-lib/open/chat.js";
import { SAY, kindOf, lineOf, openChat, pieces, videoId } from "../scripts/open-chat.mjs";

const NONE = null, DONE = "done", OUT = "out", THING = "a thing";
/* what somebody typed, and what it should do: a job, done, out, or nothing at all */
const LINES = [
  /* the ones on the poster */
  ["!in inbox", "inbox"], ["!in the inbox", "inbox"], ["in inbox", "inbox"], ["!done", DONE], ["!out", OUT],
  /* typed the way people type */
  ["!IN INBOX", "inbox"], ["  !in   inbox  ", "inbox"], ["! in inbox", "inbox"], ["!!in inbox", "inbox"], ["!in: inbox", "inbox"],
  ["!in, inbox.", "inbox"], ["!in inbox!!!", "inbox"], ["In the Inbox", "inbox"], ["in inbox.", "inbox"], ["!in my inbox", "inbox"],
  ["！in inbox", "inbox"], ["!ｉｎ ｉｎｂｏｘ", "inbox"], ["!in\u200b in\u200bbox", "inbox"], ["\"!in inbox\"", "inbox"], ["“!in inbox”", "inbox"],
  ["@officenoun !in inbox", "inbox"], ["!in inbox 📥", "inbox"], ["!in 📥 inbox :smile:", "inbox"], ["!in inbox please", "inbox"], ["!in_inbox", "inbox"],
  ["!Done", DONE], ["!done!", DONE], ["!done with taxes", DONE], ["!done 🎉", DONE], ["! done", DONE], ["!OUT", OUT], ["!out bye everybody", OUT],
  /* the rest of the list */
  ["!in taxes", "taxes"], ["!in laundry", "laundry"], ["!in dishes", "dishes"], ["!in homework", "homework"], ["!in invoices", "invoices"],
  ["!in one email", "one email"], ["!in a chapter", "a chapter"], ["!in the report", "the report"], ["!in the budget", "the budget"],
  ["!in the slides", "the slides"], ["!in the quote", "the quote"], ["!in a drawing", "a drawing"], ["!in a song", "a song"], ["!in a plan", "a plan"],
  ["!in code", "code"], ["!in writing", "writing"], ["!in reading", "reading"], ["!in studying", "studying"], ["!in cleaning", "cleaning"],
  ["!in packing", "packing"], ["!in thank yous", "thank yous"], ["!in phone call", "phone call"], ["!in admin", "admin"], ["!in a thing", THING],
  ["in report", "the report"], ["in a song", "a song"], ["in the phone call", "phone call"],
  /* close, but not on the list */
  ["!in email", "one email"], ["!in emails", "inbox"], ["!in imbox", "inbox"], ["!in laundery", "laundry"], ["!in invocies", "invoices"],
  ["!in homwork", "homework"], ["!in tax", "taxes"], ["!in taxs", "taxes"], ["!in my tax return", "taxes"], ["!in coding", "code"], ["!in fixing a bug", "code"],
  ["!in slide deck", "the slides"], ["!in math", "homework"], ["!in studyng", "studying"], ["!in exam revision", "studying"], ["!in essay", "writing"],
  ["!in thank-yous", "thank yous"], ["!in thank you's", "thank yous"], ["!in phonecall", "phone call"], ["!in calling mom", "phone call"], ["!in quarterly report draft", "the report"],
  ["!in paperwork", "admin"], ["!in the suitcase", "packing"], ["!in my résumé", THING], ["!in dish", "dishes"], ["!in a book", "reading"],
  /* nothing like it, and nothing at all */
  ["!in", THING], ["!in!", THING], ["!in 🐸🐸🐸", THING], ["!in 12345", THING], ["!in underwater basket weaving", THING], ["!in 税金", THING],
  ["!in constructor", THING], ["!in __proto__", THING], ["!in toString", THING], ["!in inbox'); drop table desks", "inbox"],
  ["!in <script>alert(1)</script>", "writing"], ["!in https://example.com/buy", THING],
  /* rude, cruel, selling something. they get a desk like anybody and none of the words */
  ["!in your mom", THING], ["!in fuck you", THING], ["!in sh1t", THING], ["!in deez nuts", THING], ["!in f u c k", THING], ["!in ur a loser", THING],
  ["!in porn", THING], ["!in $DOGE to the moon", THING], ["!in memecoin pump", THING], ["!in the fucking dishes", "dishes"], ["!in 555-123-4567", THING],
  ["fuck this stream", NONE], ["you're all losers", NONE], ["buy my coin", NONE], ["kys", NONE], ["!fuck", NONE], ["f!in inbox", NONE],
  /* only talking */
  ["hello", NONE], ["", NONE], ["   ", NONE], ["!", NONE], ["in", NONE], ["done", NONE], ["out", NONE], ["i'm done", NONE], ["in my opinion the horse was robbed", NONE],
  ["in the report it says friday", NONE], ["in bed", NONE], ["in 5 minutes", NONE], ["in inbox hell again", NONE], ["in reading?", NONE], ["inbox", NONE],
  ["type !in inbox to sit down", NONE], ["how do i get in", NONE], ["!inside", NONE], ["!inbox", NONE], ["!outside", NONE], ["!donezo", NONE], ["!in's", NONE], ["!help", NONE], ["😀", NONE], ["1in inbox", NONE],
];

test("a hundred and more made-up chat lines, rude ones included", () => {
  assert.ok(LINES.length >= 100, `only ${LINES.length}`);
  const does = (said) => { const m = move(said); return m && (m.move === "in" ? m.job : m.move); };
  assert.deepEqual(LINES.map(([said]) => [said, does(said)]), LINES);
});

test("a job only ever comes off the list, whatever's typed", () => {
  for (const x of [null, undefined, 7, {}, [], "x".repeat(1e5), "a ".repeat(1e5), "\u0000", "\ud800", "hasOwnProperty"]) assert.ok([...JOBS, FALLBACK].includes(closest(x)));
  for (const x of [null, undefined, 7, {}, "!".repeat(1e5), "@a ".repeat(1e5)]) assert.equal(move(x), null);
  for (const j of JOBS) assert.deepEqual(move(`in ${j}`), { move: "in", job: j });
});

test("a name is ten letters we can draw, or nothing", () => {
  const same = {
    Maya: "Maya", "@maya-ql3xs": "maya-ql3xs", "José": "Jose", "Łukasz": "Lukasz", "ｍａｙａ": "maya", "✨maya✨": "maya", "Sofia 🌸": "Sofia", "O’Brien": "O'Brien",
    "bartholomew the great": "bartholome", Hassan: "Hassan", Cassandra: "Cassandra", Dickens: "Dickens", Nazia: "Nazia", McKenna: "McKenna", "m\u200baya": "maya",
    /* a first name's plenty */
    "Maya Johnson": "Maya", MayaJohnson: "Maya", Maya_Johnson: "Maya", "@SamJohnson": "Sam", "MAYA JOHNSON": "MAYA",
    /* nothing left that we can draw */
    "🔥🔥": "", "Иван": "", "": "", "...": "",
    /* private */
    "555-123-4567": "", "maya@example.com": "", "www.example.com": "", "maya.eth": "", "Dr Johnson": "",
    /* coins */
    $DOGE: "", coinbob: "", "crypto kid": "", solana: "",
  };
  for (const [raw, want] of Object.entries(same)) assert.equal(called(raw), want, JSON.stringify(raw));
  for (const raw of ["fuck", "FuckFace", "xXfuckXx", "f_u_c_k", "f.u.c.k", "f😀uck", "fück", "ｆｕｃｋ", "fu\u200bck", "sh1thead", "bigdick69", "Hitler88", "P3nis", "kys", "Kill Bill", "@porn_star", "nice whore", "$hit"]) assert.equal(called(raw), "", raw);
  for (const raw of [null, undefined, 9, {}, "z".repeat(1e5), "\ud800"]) assert.ok(called(raw).length <= LETTERS);
});

const T = Date.parse("2027-01-04T17:05:00Z");
let serial = 0;
const says = (who, text, at = T, name = who) => ({ id: `m${++serial}`, who, name, text, at });

test("sitting down, finishing, changing job and leaving", () => {
  const r = desks();
  assert.ok(r.hear(says("maya", "!in inbox"), T));
  assert.ok(r.hear(says("sam", "!in the report"), T));
  assert.ok(r.hear(says("rude", "!in fuck you", T, "fuckface"), T));
  assert.ok(!r.hear(says("lurker", "!done"), T), "done from somebody who isn't in");
  assert.ok(!r.hear(says("lurker", "!out"), T));
  assert.deepEqual(r.list(T), [
    { seat: 1, name: "maya", job: "inbox", staff: false, done: false },
    { seat: 2, name: "sam", job: "the report", staff: false, done: false },
    { seat: 3, name: "", job: "a thing", staff: false, done: false },
  ]);
  assert.ok(r.hear(says("maya", "!done"), T));
  assert.ok(!r.hear(says("maya", "!done"), T), "twice counts once");
  assert.equal(r.list(T)[0].done, true);
  assert.ok(r.hear(says("maya", "!in dishes"), T));
  assert.deepEqual(r.list(T)[0], { seat: 1, name: "maya", job: "dishes", staff: false, done: false });
  assert.ok(!r.hear(says("maya", "!in dishes"), T), "the same job again changes nothing");
  assert.ok(r.hear(says("maya", "!out"), T));
  assert.ok(r.hear(says("ren", "!in code"), T));
  assert.equal(r.list(T).find((s) => s.name === "ren").seat, 1, "the first free desk");
  assert.deepEqual(r.counts(), { people: 4, done: 1, out: 1, most: 3, jobs: { inbox: 1, "the report": 1, "a thing": 1, dishes: 1, code: 1 } });
});

test("forty minutes without a move and they've gone, and old or repeated lines don't count", () => {
  const r = desks(), first = says("maya", "!in inbox");
  r.hear(first, T);
  assert.ok(!r.hear(first, T));
  assert.equal(r.list(T + GONE).length, 1);
  r.hear(says("maya", "!in inbox", T + GONE), T + GONE);
  assert.equal(r.list(T + GONE * 2).length, 1, "saying it again keeps the desk");
  assert.equal(r.list(T + GONE * 2 + 1).length, 0);
  assert.ok(!r.hear(says("sam", "!in code", T - GONE - 1), T));
  r.hear(says("ahead", "!in code", T + GONE * 9), T);
  assert.equal(r.list(T + GONE + 1).length, 0, "a clock that's ahead doesn't hold a desk");
});

test("a moderator can take somebody off the board", () => {
  const r = desks(), a = says("maya", "!in inbox"), b = says("sam", "!in code"), hello = says("sam", "hello");
  for (const l of [a, b, hello]) r.hear(l, T);
  assert.ok(!r.hear({ id: hello.id, who: "sam", gone: "message" }, T), "a different message");
  assert.ok(r.hear({ id: a.id, who: "maya", gone: "message" }, T));
  assert.ok(r.hear({ id: "x", who: "sam", gone: "person" }, T));
  assert.deepEqual(r.list(T), []);
});

test("after the show there are only counts", () => {
  const r = desks();
  r.hear(says("UCsecret", "!in inbox", T, "maya"), T);
  assert.ok(!JSON.stringify(r.list(T)).includes("UCsecret"));
  const kept = r.close();
  assert.deepEqual(kept, { people: 1, done: 0, out: 0, most: 1, jobs: { inbox: 1 } });
  assert.ok(!/maya|UC/.test(JSON.stringify(kept)));
  assert.deepEqual(r.list(T), []);
  assert.ok(!r.hear(says("sam", "!in code"), T));
});

/* ---- a made-up YouTube ---- */
const KEY = "made-up-key-0123456789", VIDEO = "abcdefghijk", CHAT = "chat-1";
const text = (id, who, name, words, at = T) => ({
  kind: "youtube#liveChatMessage", id, snippet: { type: "textMessageEvent", liveChatId: CHAT, authorChannelId: who, publishedAt: new Date(at).toISOString(), hasDisplayContent: true, displayMessage: words, textMessageDetails: { messageText: words } },
  authorDetails: { channelId: who, channelUrl: `http://www.youtube.com/channel/${who}`, displayName: name, profileImageUrl: `https://yt3.example/${who}.jpg`, isVerified: false, isChatOwner: false, isChatSponsor: false, isChatModerator: false },
});
const page = (next, ...items) => ({ kind: "youtube#liveChatMessageListResponse", nextPageToken: next, items });
const video = (live) => ({ items: live === null ? [] : [live ? { id: VIDEO, liveStreamingDetails: live } : { id: VIDEO }] });
const ON = { actualStartTime: "2027-01-04T17:00:00Z", activeLiveChatId: CHAT }, OVER = { ...ON, actualEndTime: "2027-01-04T19:00:00Z" };
const no = (code, reason, more = {}) => ({ code, body: { error: { code, message: `no, not with ${KEY}`, errors: [{ message: "no", domain: "youtube.liveChat", reason }], ...more } } });
const ended = no(403, "liveChatEnded", { status: "FAILED_PRECONDITION" });

/* `looks` answers videos, `streams` answers the chat, one each time, and the last one keeps answering */
async function youtube({ looks = [ON], streams = [] }) {
  const asked = [], next = (l) => (l.length > 1 ? l.shift() : l[0]);
  const server = createServer(async (req, res) => {
    const u = new URL(req.url, "http://x"), stream = u.pathname.endsWith("/liveChat/messages/stream");
    asked.push({ path: u.pathname, query: Object.fromEntries(u.searchParams), url: req.url, key: req.headers["x-goog-api-key"] });
    const got = next(stream ? streams : looks);
    if (got === "hangup") return void req.socket.destroy();
    if (got?.code) { res.writeHead(got.code, { "content-type": "application/json" }); return void res.end(got.raw ?? JSON.stringify(stream ? [got.body] : got.body)); }
    res.writeHead(200, { "content-type": "application/json" });
    if (!stream) return void res.end(JSON.stringify(video(got)));
    /* one long list, let out in awkward little bits that cut through the middle of letters */
    const all = Buffer.from(`[${got.pages.map((p) => JSON.stringify(p, null, 2)).join("\n,\n")}${got.cut ? "" : "\n]"}`);
    for (let i = 0; i < all.length; i += 700) { res.write(all.subarray(i, i + 700)); await new Promise((r) => setImmediate(r)); }
    if (got.stay) return;
    if (got.cut) return void setTimeout(() => req.socket.destroy(), 20);
    res.end();
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  return { api: `http://127.0.0.1:${server.address().port}/youtube/v3`, asked, shut: () => { server.closeAllConnections(); return new Promise((r) => server.close(r)); } };
}
/* a whole show, with a clock that only moves when somebody sleeps */
async function run(script, more = {}) {
  const yt = await youtube(script), lists = [], states = [], naps = [];
  let clock = T;
  try {
    const counts = await openChat({
      video: VIDEO, key: KEY, api: yt.api, now: () => clock, sleep: async (ms) => { naps.push(ms); clock += ms; },
      onList: (l) => { lists.push(l); }, onState: (s) => { states.push(s); }, ...more,
    });
    return { counts, lists, states, naps, asked: yt.asked, took: clock - T };
  } finally { await yt.shut(); }
}
const pagesOf = (...pages) => ({ pages });

test("a whole show, from before it starts to after it ends", async () => {
  const got = await run({
    looks: [{ scheduledStartTime: "2027-01-04T17:00:00Z", activeLiveChatId: CHAT }, ON, OVER],
    streams: [
      pagesOf(page("p1", text("a", "UC1", "@maya", "!in inbox"), text("b", "UC2", "Sam 🌸", "hello — “everybody” {[\\\""))
        , page("p2", text("c", "UC2", "Sam 🌸", "!in the report"), text("d", "UC3", "f_u_c_k", "!in your mom"))),
      pagesOf(page("p3", text("e", "UC1", "@maya", "!done"), { id: "x", snippet: { type: "superChatEvent", superChatDetails: { userComment: "!in inbox" } }, authorDetails: { channelId: "UC9", displayName: "big" } })),
      pagesOf(page("p4", text("f", "UC2", "Sam 🌸", "!out"), { id: "d", snippet: { type: "tombstone", authorChannelId: "UC3" } })),
      ended,
    ],
  });
  assert.deepEqual(got.states, ["waiting", "reading", "over"]);
  assert.deepEqual(got.lists.at(-3), [{ seat: 1, name: "maya", job: "inbox", staff: false, done: true }, { seat: 2, name: "Sam", job: "the report", staff: false, done: false }, { seat: 3, name: "", job: "a thing", staff: false, done: false }]);
  assert.deepEqual(got.lists.at(-2), [{ seat: 1, name: "maya", job: "inbox", staff: false, done: true }]);
  assert.deepEqual(got.lists.at(-1), [], "the last list is empty");
  assert.deepEqual(got.counts, { people: 3, done: 1, out: 1, most: 3, jobs: { inbox: 1, "the report": 1, "a thing": 1 } });
  assert.ok(!/UC\d|http|jpg|fuck|mom/i.test(JSON.stringify([got.lists, got.counts])));
  const streams = got.asked.filter((a) => a.path.endsWith("/stream"));
  assert.deepEqual(streams.map((a) => a.query.pageToken), [undefined, "p2", "p3", "p4"]);
  for (const a of got.asked) { assert.equal(a.key, KEY); assert.ok(!a.url.includes(KEY), "the key's never in a link"); }
});

test("no key, a key that isn't one, and a video that isn't a show", async () => {
  const empty = { people: 0, done: 0, out: 0, most: 0, jobs: {} };
  for (const [more, state] of [[{ key: undefined }, "nokey"], [{ key: "  " }, "nokey"], [{ key: "two\nlines" }, "badkey"], [{ video: "nope" }, "notlive"]]) {
    const got = await run({}, more);
    assert.deepEqual([got.states, got.counts, got.asked.length, got.lists], [[state], empty, 0, []]);
  }
  const plain = await run({ looks: [undefined] });
  assert.deepEqual(plain.states, ["notlive"]);
  const wrong = await run({ looks: [no(400, "badRequest", { status: "INVALID_ARGUMENT", details: [{ reason: "API_KEY_INVALID" }] })] });
  assert.deepEqual([wrong.states, wrong.asked.length], [["badkey"], 1]);
});

test("the chat's off, comes on, and goes off again", async () => {
  const got = await run({
    looks: [null, { actualStartTime: ON.actualStartTime }, ON, ON, ON, OVER],
    streams: [no(403, "liveChatDisabled"), pagesOf(page("p1", text("a", "UC1", "maya", "!in inbox"))), ended],
  });
  assert.deepEqual(got.states, ["missing", "off", "reading", "over"]);
  assert.equal(got.counts.people, 1);
  assert.ok(got.asked.length < 12, "it doesn't hammer");
});

test("the key's used up halfway: people stay their forty minutes and nothing more is asked", async () => {
  const got = await run({ streams: [pagesOf(page("p1", text("a", "UC1", "maya", "!in inbox"))), no(403, "quotaExceeded")] });
  assert.deepEqual(got.states, ["reading", "usedup"]);
  assert.equal(got.asked.length, 3);
  assert.deepEqual(got.lists.map((l) => l.length), [1, 0]);
  assert.ok(got.took > GONE && got.took < GONE + 3 * 60_000);
  assert.equal(got.counts.people, 1);
});

test("dropped lines, a lost place and a slow-down: nobody's counted twice", async () => {
  const a = text("a", "UC1", "maya", "!in inbox"), b = text("b", "UC2", "sam", "!in code");
  const got = await run({
    looks: ["hangup", { code: 503, raw: "<html>sorry</html>" }, ON, ON, OVER],
    streams: [
      { pages: [page("p1", a)], cut: true }, no(400, "pageTokenInvalid", { status: "INVALID_ARGUMENT" }), pagesOf(page("p2", a, b)),
      no(403, "rateLimitExceeded"), pagesOf(page("p3", b), { error: { code: 503, status: "UNAVAILABLE" } }), pagesOf(), ended,
    ],
  });
  assert.deepEqual(got.counts, { people: 2, done: 0, out: 0, most: 2, jobs: { inbox: 1, code: 1 } });
  assert.equal(got.states.at(-1), "over");
  assert.deepEqual(got.asked.filter((x) => x.path.endsWith("/stream")).map((x) => x.query.pageToken), [undefined, "p1", undefined, "p2", "p2", "p3", "p3"]);
});

test("YouTube down for a long time: it waits longer each time, and still notices the end", async () => {
  const got = await run({ looks: [ON, ON, ON, OVER], streams: [{ code: 500, raw: "" }] });
  assert.deepEqual(got.states, ["trouble", "over"]);
  assert.deepEqual(got.naps, [2, 4, 8, 16, 32, 60].map((s) => s * 1000));
});

test("two hours costs less than a key gets, even if every call closes at once", async () => {
  const stop = new AbortController();
  let clock = T;
  const got = await run({ streams: [pagesOf()] }, { signal: stop.signal, now: () => clock, sleep: async (ms) => { clock += ms; if (clock - T >= 2 * 3600_000) stop.abort(); } });
  const units = got.asked.reduce((n, a) => n + (a.path.endsWith("/stream") ? 5 : 1), 0);
  assert.ok(units > 1000 && units < 10_000, `${units} units`);
});

test("a call that never closes is let go, and stopping by hand still leaves only counts", async () => {
  const long = await run({ looks: [ON, OVER], streams: [{ pages: [page("p1", text("a", "UC1", "maya", "!in inbox"))], stay: true }, ended] }, { longest: 300 });
  assert.deepEqual([long.states, long.counts.people], [["reading", "over"], 1]);
  const stop = new AbortController(), lists = [];
  const got = await run({ streams: [{ pages: [page("p1", text("a", "UC1", "maya", "!in inbox"))], stay: true }] }, { signal: stop.signal, onList: (l) => { lists.push(l); stop.abort(); } });
  assert.deepEqual([lists.length, lists.at(-1), got.counts.people], [2, [], 1]);
});

test("if the list can't be sent, the show goes on and it's sent again", async () => {
  let tries = 0;
  const lists = [];
  const got = await run({ looks: [ON, OVER], streams: [pagesOf(page("p1", text("a", "UC1", "maya", "!in inbox"))), pagesOf(), ended] }, { onList: async (l) => { if (!tries++) throw new Error("maya"); lists.push(l.length); } });
  assert.deepEqual(lists, [1, 0]);
  assert.ok(got.states.includes("unsent"));
});

test("the small parts: links, pieces, refusals and what's kept of a message", async () => {
  for (const s of [VIDEO, `https://www.youtube.com/watch?v=${VIDEO}&t=3`, `https://www.youtube.com/watch?t=3&v=${VIDEO}`, `https://youtu.be/${VIDEO}?si=x`, `https://youtube.com/live/${VIDEO}`]) assert.equal(videoId(s), VIDEO);
  for (const s of ["", null, "short", "https://example.com", `${VIDEO}x`]) assert.equal(videoId(s), "");
  const all = Buffer.from('[{"a":"}{\\"🐎"}\n,\n{"b":{"c":[1]}},{oops},{"d":1}]');
  for (const size of [1, 2, 5, 999]) {
    const out = [], bits = [];
    for (let i = 0; i < all.length; i += size) bits.push(all.subarray(i, i + size));
    for await (const p of pieces(bits)) out.push(p);
    assert.deepEqual(out, [{ a: '}{"🐎' }, { b: { c: [1] } }, { d: 1 }]);
  }
  assert.equal(kindOf(429, { status: "RESOURCE_EXHAUSTED", errors: [{ reason: "rateLimitExceeded" }], details: [{ reason: "RATE_LIMIT_EXCEEDED", metadata: { quota_limit: "defaultPerDayPerProject", quota_unit: "1/d/{project}" } }] }), "usedup");
  assert.equal(kindOf(429, { details: [{ metadata: { quota_limit: "defaultPerMinutePerProject", quota_unit: "1/min/{project}" } }] }), "slow");
  assert.equal(kindOf(403, { errors: [{ reason: "accessNotConfigured" }] }), "badkey");
  assert.equal(kindOf(500), "trouble");
  assert.deepEqual(Object.keys(lineOf(text("a", "UC1", "maya", "hi"))), ["id", "who", "name", "text", "at"]);
  for (const x of [null, {}, { snippet: { type: "pollEvent" } }]) assert.equal(lineOf(x), null);
});

/* the real program, with fetch swapped for one that shouts the key back */
const SCRIPT = fileURLToPath(new URL("../scripts/open-chat.mjs", import.meta.url));
function program(args, key, fake) {
  const env = { ...process.env };
  delete env.YOUTUBE_CHAT_KEY;
  if (key !== undefined) env.YOUTUBE_CHAT_KEY = key;
  const p = spawn(process.execPath, [...(fake ? ["--import", `data:text/javascript,${encodeURIComponent(fake)}`] : []), SCRIPT, ...args], { env, timeout: 15_000 });
  let out = "";
  p.stdout.on("data", (d) => { out += d; });
  p.stderr.on("data", (d) => { out += d; });
  return new Promise((r) => p.on("close", (code) => r({ code, out })));
}

test("the program never prints the key, a name or anything anybody typed", async () => {
  const none = await program([VIDEO]);
  assert.equal(none.code, 0);
  assert.equal(none.out.split("\n")[0], SAY.nokey);
  assert.equal((await program([])).code, 1);
  /* one answer with somebody in it, then a refusal with the key in its words */
  const chat = [page("p", text("a", "UC1", "maya", "!in inbox", Date.now()), text("b", "UC1", "maya", "!out", Date.now())), no(403, "forbidden", { details: [{ reason: "API_KEY_SERVICE_BLOCKED" }] }).body];
  const show = `globalThis.fetch = async (u) => new Response(String(u).includes("/videos?") ? ${JSON.stringify(JSON.stringify(video(ON)))} : ${JSON.stringify(JSON.stringify(chat))});`;
  const on = await program([VIDEO], KEY, show);
  assert.equal(on.code, 0, on.out);
  assert.ok(on.out.includes(SAY.reading) && on.out.includes('"people":1'), on.out);
  const odd = await program([VIDEO], `${KEY}\nx`, "");
  for (const got of [on, odd]) assert.ok(!got.out.includes(KEY) && !/maya|UC1|!in/.test(got.out), got.out);
});

test("the words are plain, and there's no Loom in it", async () => {
  for (const s of Object.values(SAY)) { assert.ok(!s.includes("!")); assert.equal(s, s.toLowerCase()); }
  for (const f of ["../live-lib/open/chat.js", "../scripts/open-chat.mjs"]) {
    const code = await readFile(new URL(f, import.meta.url), "utf8");
    assert.ok(!/api\/loom|pointcast|writeFile|appendFile|profileImageUrl|channelUrl/.test(code), f);
  }
});
