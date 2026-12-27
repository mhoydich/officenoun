// Reads the public YouTube chat for one video and keeps the list of who's at a desk.
//   YOUTUBE_CHAT_KEY=... node scripts/open-chat.mjs <video id or link>
// The names stay in this program until the show ends. It only ever prints how many people are in, and the counts at the end.
// The key goes to YouTube in a header, never in a link, and nothing YouTube says back is printed word for word.
// To send the list somewhere, import openChat and pass onList. It gets what live-lib/open/board.js takes, each time it changes.
import { pathToFileURL } from "node:url";
import { desks } from "../live-lib/open/chat.js";

const API = "https://youtube.googleapis.com/youtube/v3";
const SECOND = 1000;
/* a call stays open about ten seconds and costs 5 units. if they start closing early, this keeps two hours under 10,000 */
const GAP = 5 * SECOND;
const LOOK = 60 * SECOND;
const LONGEST = 40 * SECOND;

export const SAY = {
  nokey: "there's no key, so nobody can sit down from the chat. the page still works.",
  badkey: "youtube won't take this key, so nobody can sit down from the chat. the page still works.",
  usedup: "the key's used up for today. the page still works.",
  notlive: "that video isn't a live show, so there's no chat to read.",
  missing: "youtube can't find that video. looking again in a minute.",
  waiting: "the show hasn't started. looking again in a minute.",
  off: "the chat's off. looking again in a minute. the page still works.",
  reading: "reading the chat.",
  trouble: "can't get through to youtube. trying again.",
  unsent: "the list didn't go out. trying again.",
  over: "the show's over.",
};

/* the id out of a link, or the id itself, or "" */
export function videoId(raw) {
  const s = String(raw ?? "").trim();
  const id = /^[\w-]{11}$/.test(s) ? s : (/(?:[?&]v=|youtu\.be\/|\/live\/|\/video\/|\/embed\/)([\w-]{11})(?![\w-])/.exec(s) || [])[1];
  return id || "";
}

/* YouTube sends one long list that isn't finished until the call ends. this hands over each thing in it as it lands */
export async function* pieces(body) {
  const read = new TextDecoder();
  let held = "", at = 0, start = -1, deep = 0, quoted = false, skip = false;
  for await (const chunk of body) {
    held += read.decode(chunk, { stream: true });
    for (; at < held.length; at++) {
      const c = held[at];
      if (skip) skip = false;
      else if (quoted) { if (c === "\\") skip = true; else if (c === '"') quoted = false; }
      else if (deep && c === '"') quoted = true;
      else if (c === "{") { if (!deep++) start = at; }
      else if (c === "}" && deep && !--deep) {
        let piece = null;
        try { piece = JSON.parse(held.slice(start, at + 1)); } catch { /* not ours to fix */ }
        held = held.slice(at + 1);
        at = -1;
        start = -1;
        if (piece) yield piece;
      }
    }
    if (!deep) { held = ""; at = 0; }
  }
}

/* only the kind of problem. never the words, in case they have the key in them */
class Problem extends Error {
  constructor(kind) { super(kind); this.kind = kind; }
}

/* what a refusal means: badkey, usedup, slow, off, lost (our place in the chat) or trouble */
export function kindOf(status, error = {}) {
  const details = Array.isArray(error.details) ? error.details : [], errors = Array.isArray(error.errors) ? error.errors : [];
  const why = [error.status, ...errors.map((e) => e?.reason), ...details.map((d) => d?.reason)].filter(Boolean).join(" ");
  const limits = details.map((d) => `${d?.metadata?.quota_limit ?? ""} ${d?.metadata?.quota_unit ?? ""}`).join(" ");
  if (/quotaExceeded|dailyLimitExceeded/.test(why) || /PerDay|1\/d\b/.test(limits)) return "usedup";
  if (/rateLimitExceeded|RATE_LIMIT_EXCEEDED|RESOURCE_EXHAUSTED/i.test(why) || status === 429) return "slow";
  if (/API_KEY|keyInvalid|keyExpired|accessNotConfigured|SERVICE_DISABLED|ipRefererBlocked|CONSUMER_/.test(why) || status === 401) return "badkey";
  if (/liveChat(Ended|Disabled|NotFound)|forbidden/.test(why) || status === 403 || status === 404) return "off";
  if (/pageTokenInvalid|INVALID_ARGUMENT/.test(why) || status === 400) return "lost";
  return "trouble";
}

/* one chat message as chat.js takes it. pictures, links and everything else stop here */
export function lineOf(item) {
  const s = item?.snippet || {}, a = item?.authorDetails || {}, at = Date.parse(s.publishedAt);
  if (s.type === "textMessageEvent") return { id: item.id, who: a.channelId || s.authorChannelId, name: a.displayName, text: s.textMessageDetails?.messageText ?? s.displayMessage, at };
  if (s.type === "tombstone") return { id: item.id, who: s.authorChannelId, gone: "message" };
  if (s.type === "userBannedEvent") return { id: item.id, who: s.userBannedDetails?.bannedUserDetails?.channelId, gone: "person" };
  return null;
}

const nap = (ms, signal) => new Promise((done) => {
  if (signal?.aborted) return done();
  const wake = () => { clearTimeout(t); signal?.removeEventListener("abort", wake); done(); };
  const t = setTimeout(wake, ms);
  signal?.addEventListener("abort", wake);
});

/* reads until the show's over, or `signal` says stop. nothing YouTube does makes it throw. gives back the counts, and by then the names are gone.
   onList can take its time but has to finish: the last thing it's sent is an empty list, and we wait for that */
export async function openChat({ video, key, onList = () => {}, onState = () => {}, signal, api = API, fetch = globalThis.fetch, now = Date.now, sleep = nap, longest = LONGEST }) {
  const room = desks(), secret = String(key ?? "").trim(), id = videoId(video);
  let state = "", sent = "[]", sending = Promise.resolve();
  const say = (s) => { if (s !== state) { state = s; onState(s); } };
  const send = (list) => {
    const text = JSON.stringify(list);
    if (text === sent) return;
    sent = text;
    sending = sending.then(() => onList(list)).catch(() => { sent = ""; onState("unsent"); });
  };
  const show = () => send(room.list(now()));
  const stopped = () => !!signal?.aborted;

  async function ask(path, query, take) {
    const late = AbortSignal.timeout(longest);
    let answered = false;
    try {
      const res = await fetch(`${api}/${path}?${new URLSearchParams(query)}`, {
        headers: { "x-goog-api-key": secret, accept: "application/json" }, redirect: "error", signal: signal ? AbortSignal.any([signal, late]) : late,
      });
      answered = res.ok;
      for await (const piece of pieces(res.body ?? [])) {
        if (piece.error) throw new Problem(kindOf(piece.error.code ?? res.status, piece.error));
        if (res.ok) take(piece);
      }
      if (!res.ok) throw new Problem(kindOf(res.status));
    } catch (e) {
      if (e instanceof Problem) throw e;
      /* a call that's been open long enough is only finished */
      if (stopped() || (answered && late.aborted)) return;
      throw new Problem("trouble");
    }
  }

  async function look() {
    let found = null;
    await ask("videos", { part: "liveStreamingDetails", id }, (p) => { found = p; });
    if (!found) return stopped() ? {} : Promise.reject(new Problem("trouble"));
    const v = found.items?.[0], live = v?.liveStreamingDetails;
    if (!v) return { say: "missing" };
    if (!live) return { end: "notlive" };
    if (live.actualEndTime) return { end: "over" };
    if (!live.actualStartTime) return { say: "waiting" };
    return live.activeLiveChatId ? { chat: live.activeLiveChatId } : { say: "off" };
  }

  async function run() {
    let chat = "", place = "", placed = "", refused = "", misses = 0;
    while (!stopped()) {
      show();
      const began = now();
      try {
        if (!chat) {
          const v = await look();
          if (stopped()) return;
          if (v.end) return say(v.end);
          /* YouTube says the show's on but has just turned us away from its chat */
          if (v.say || v.chat === refused) { say(v.say || "off"); refused = ""; await sleep(LOOK, signal); continue; }
          chat = v.chat;
          if (chat !== placed) { placed = chat; place = ""; }
        }
        let offline = false;
        await ask("liveChat/messages/stream", { part: "id,snippet,authorDetails", liveChatId: chat, ...(place && { pageToken: place }) }, (p) => {
          say("reading");
          for (const item of Array.isArray(p.items) ? p.items : []) { const line = lineOf(item); if (line) room.hear(line, now()); }
          show();
          if (p.nextPageToken) place = p.nextPageToken;
          if (p.offlineAt) offline = true;
        });
        if (stopped()) return;
        misses = 0;
        say("reading");
        if (offline) { refused = chat; chat = ""; }
        const left = GAP - (now() - began);
        if (left > 0) await sleep(left, signal);
      } catch (e) {
        const kind = e instanceof Problem ? e.kind : "trouble";
        if (kind === "badkey" || kind === "usedup") {
          say(kind);
          /* nobody can say they're leaving now, so they stay until their 40 minutes are up */
          while (!stopped() && room.list(now()).length) { await sleep(LOOK, signal); show(); }
          return;
        }
        if (kind === "off" && chat) { refused = chat; chat = ""; continue; }
        /* start again from the last messages. chat.js knows which ones it's had */
        if (kind === "lost") place = "";
        misses++;
        say("trouble");
        await sleep(Math.min(LOOK, 2 ** misses * SECOND), signal);
        if (misses > 3) chat = "";
      }
    }
  }

  if (!secret) say("nokey");
  else if (!/^[\x21-\x7e]+$/.test(secret)) say("badkey");
  else if (!id) say("notlive");
  else await run();
  const counts = room.close();
  send([]);
  await sending;
  return counts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const video = videoId(process.argv[2]);
  if (!video) {
    console.log("which video? node scripts/open-chat.mjs <video id or link>");
    process.exitCode = 1;
  } else {
    const stop = new AbortController();
    for (const s of ["SIGINT", "SIGTERM"]) process.once(s, () => stop.abort());
    let last = 0;
    const counts = await openChat({
      video, key: process.env.YOUTUBE_CHAT_KEY, signal: stop.signal,
      onState: (s) => console.log(SAY[s]),
      onList: (list) => { if (list.length !== last) { last = list.length; console.log(`${last} in.`); } },
    });
    console.log(JSON.stringify(counts));
  }
}
