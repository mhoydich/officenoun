// Sends the office's notes and answers to its Telegram rooms, from data/telegram-posts.json.
//
//   node scripts/telegram-posts.mjs --dry    says what would go. no network, no token needed.
//   node scripts/telegram-posts.mjs          sends it. reads TELEGRAM_TOKEN, GITHUB_TOKEN and GITHUB_REPOSITORY.
//
// A bot can't read a room back, so what went up is written to sent.json on the branch telegram-log.
// The log is public, so it names item numbers and rooms, never words.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { client, hide, tokenFrom } from "./telegram-setup.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOUR = 3600 * 1000;
const PER_RUN = 10;
const PICTURES = ["https://officenoun.xyz/", "https://live.officenoun.pages.dev/"];
export const BRANCH = "telegram-log";
const FILE = "sent.json";

const isText = (v) => typeof v === "string" && v.trim() !== "";
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isWhole = (v) => Number.isInteger(v) && v > 0;
const isChat = (v) => (Number.isSafeInteger(v) && v !== 0) || (typeof v === "string" && /^(-?\d{4,20}|@[A-Za-z]\w{3,31})$/.test(v));

/** A date with its time zone, on a day that exists. */
function isDate(v) {
  const m = typeof v === "string" && v.match(/^(\d{4})-(\d\d)-(\d\d)T\d\d:\d\d(:\d\d(\.\d+)?)?(Z|[+-]\d\d:\d\d)$/);
  if (!m || Number.isNaN(Date.parse(v))) return false;
  return new Date(Date.UTC(+m[1], m[2] - 1, +m[3])).getUTCDate() === +m[3];
}

/** Throws on anything off in the file. */
export function check(data) {
  if (!isObject(data)) throw new Error("telegram-posts.json isn't an object");
  for (const key of Object.keys(data)) if (!["paused", "next", "chats", "items"].includes(key)) throw new Error(`unknown field "${key}"`);
  if ("paused" in data && typeof data.paused !== "boolean") throw new Error("paused is true or false");
  if (!isWhole(data.next)) throw new Error("next is a whole number");
  if (!isObject(data.chats) || !Object.values(data.chats).every(isChat)) throw new Error("chats is names to chat ids or @usernames");
  if (!Array.isArray(data.items)) throw new Error("items is a list");
  const numbers = new Set();
  data.items.forEach((item, i) => {
    const fail = (why) => {
      throw new Error(`item ${i + 1}: ${why}`);
    };
    if (!isObject(item)) fail("isn't an object");
    for (const key of Object.keys(item)) if (!["no", "chat", "reply_to", "text", "picture", "not_before", "until"].includes(key)) fail(`unknown field "${key}"`);
    if (!isWhole(item.no)) fail("no is a whole number");
    if (numbers.has(item.no)) fail(`no. ${item.no} is used twice`);
    if (item.no >= data.next) fail(`no. ${item.no} means next should be at least ${item.no + 1}`);
    numbers.add(item.no);
    if (!(Object.hasOwn(data.chats, item.chat) || isChat(item.chat))) fail("chat is a name from chats, or an id");
    if (!isText(item.text)) fail("needs text");
    const most = "picture" in item ? 1024 : 4096;
    if (item.text.length > most) fail(`text is over ${most} characters`);
    if ("picture" in item && !(typeof item.picture === "string" && PICTURES.some((p) => item.picture.startsWith(p)) && !/\s/.test(item.picture))) {
      fail(`a picture starts with ${PICTURES.join(" or ")}`);
    }
    if ("reply_to" in item && !isWhole(item.reply_to)) fail("reply_to is a message number");
    for (const key of ["not_before", "until"]) if (key in item && !isDate(item[key])) fail(`${key} isn't a date like 2026-12-24T18:00:00Z`);
    if (item.not_before && item.until && Date.parse(item.until) <= Date.parse(item.not_before)) fail("until is before not_before");
  });
}

/** The items whose time it is and that haven't gone, oldest first. */
export function due(data, sent = {}, now = Date.now()) {
  const start = (item) => (item.not_before ? Date.parse(item.not_before) : 0);
  const end = (item) => {
    if (item.until) return Date.parse(item.until);
    return item.not_before ? start(item) + (item.reply_to ? 72 : 12) * HOUR : Infinity;
  };
  return data.items
    .filter((item) => !Object.hasOwn(sent, item.no) && start(item) <= now && now <= end(item))
    .sort((a, b) => start(a) - start(b) || a.no - b.no);
}

export function messageOf(data, item) {
  const chat_id = Object.hasOwn(data.chats, item.chat) ? data.chats[item.chat] : item.chat;
  const reply = item.reply_to ? { reply_parameters: { message_id: item.reply_to } } : {};
  return item.picture
    ? { method: "sendPhoto", body: { chat_id, photo: item.picture, caption: item.text, ...reply } }
    : { method: "sendMessage", body: { chat_id, text: item.text, link_preview_options: { is_disabled: true }, ...reply } };
}

/** The record of what went up, kept on its own branch through GitHub's api. */
export function record({ repo, token, fetcher = fetch }) {
  const call = async (method, route, body) => {
    let res;
    try {
      res = await fetcher(`https://api.github.com/repos/${repo}${route}`, {
        method,
        headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "user-agent": "officenoun" },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(30000)
      });
    } catch {
      throw new Error(`couldn't reach github (${method} ${route}).`);
    }
    if (res.status === 404 && method === "GET") return null;
    if (!res.ok) throw new Error(`github said no: ${res.status} on ${method} ${route}`);
    return res.json();
  };
  let sha;
  const content = (sent) => `${JSON.stringify({ sent }, null, 1)}\n`;
  return {
    /** Reads it, making the branch with an empty record the first time. */
    async load() {
      let file = await call("GET", `/contents/${FILE}?ref=${BRANCH}`);
      if (!file) {
        const tree = await call("POST", "/git/trees", { tree: [{ path: FILE, mode: "100644", type: "blob", content: content({}) }] });
        const commit = await call("POST", "/git/commits", { message: "start the telegram record", tree: tree.sha, parents: [] });
        await call("POST", "/git/refs", { ref: `refs/heads/${BRANCH}`, sha: commit.sha });
        file = await call("GET", `/contents/${FILE}?ref=${BRANCH}`);
        if (!file) throw new Error("made the telegram-log branch but can't read it yet. run it again.");
      }
      sha = file.sha;
      const { sent } = JSON.parse(Buffer.from(file.content, "base64").toString("utf8"));
      if (!isObject(sent)) throw new Error("sent.json on telegram-log isn't a record. nothing goes.");
      return sent;
    },
    async save(sent, no) {
      const out = await call("PUT", `/contents/${FILE}`, { message: `sent no. ${no}`, content: Buffer.from(content(sent)).toString("base64"), sha, branch: BRANCH });
      sha = out.content.sha;
    }
  };
}

export async function post({ data, api, store, now = Date.now(), log = console.log, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  check(data);
  if (data.paused) return log("paused. nothing goes.");
  if (!due(data, {}, now).length) return log("nothing to put up.");
  const sent = await store.load();
  let count = 0;
  for (const item of due(data, sent, now)) {
    if (count === PER_RUN) break;
    const { method, body } = messageOf(data, item);
    let message;
    try {
      if (count) await sleep(1000);
      message = await api(method, body);
    } catch (error) {
      if (![400, 403].includes(error.status)) throw error;
      log(`note: couldn't put up no. ${item.no} in ${item.chat} (${error.status}).`);
      continue;
    }
    sent[item.no] = { at: new Date(now).toISOString(), message_id: message.message_id };
    // written after each one, and a failure here stops the run
    await store.save(sent, item.no);
    count += 1;
    log(`put up: no. ${item.no} in ${item.chat}`);
  }
  if (!count) log("nothing new went up.");
}

export async function main(argv = process.argv.slice(2), env = process.env, log = console.log) {
  const data = JSON.parse(await readFile(path.join(root, "data/telegram-posts.json"), "utf8"));
  check(data);
  if (argv.includes("--dry")) {
    log("dry run. nothing is sent.");
    if (data.paused) return log("paused. nothing goes.");
    const items = due(data).slice(0, PER_RUN);
    if (!items.length) return log("nothing to put up.");
    for (const item of items) log(`would put up: no. ${item.no} in ${item.chat}, unless it already went`);
    return;
  }
  if (data.paused) return log("paused. nothing goes.");
  if (!due(data).length) return log("nothing to put up.");
  const token = tokenFrom(env);
  if (!env.GITHUB_TOKEN || !env.GITHUB_REPOSITORY) throw new Error("GITHUB_TOKEN and GITHUB_REPOSITORY are needed to keep the record.");
  try {
    await post({ data, api: client(token), store: record({ repo: env.GITHUB_REPOSITORY, token: env.GITHUB_TOKEN }), log: (line) => log(hide(token)(line)) });
  } catch (error) {
    throw new Error(hide(token)(error.message));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
