// Sets up the office's Telegram bot. BotFather makes the bot; this names it and points it at PointCast.
//
//   node scripts/telegram-setup.mjs     reads TELEGRAM_TOKEN from the environment. safe to run again.
//
// The log is public: it prints the bot's name and number and a hash of the webhook secret, never the token.
import { createHash, createHmac } from "node:crypto";
import { pathToFileURL } from "node:url";

export const WEBHOOK = "https://pointcast.xyz/api/telegram";
export const NAME = "Office Noun";
export const SHORT = "another day at the office.";
export const DESCRIPTION = [
  "dice, fortunes, ratings, a desk, a punch clock and what's on the channel.",
  "the front desk is an ai. it reads the rooms it's in, so it can answer you.",
  "nobody from the office ever messages you first or asks for secret words."
].join("\n");
export const UPDATES = ["message", "callback_query", "my_chat_member", "chat_member"];
export const COMMANDS = [
  ["start", "come in"],
  ["help", "everything it does"],
  ["dice", "two dice"],
  ["fortune", "open a cookie"],
  ["rate", "a thing, out of five"],
  ["mood", "for the mood board"],
  ["kudos", "who for what"],
  ["whatison", "what's on the channel"],
  ["desk", "your desk"],
  ["clockin", "the punch clock"],
  ["special", "the free holiday bundle"],
  ["live", "watch the channel"],
  ["links", "where we are"],
  ["coin", "the coin"],
  ["discord", "the other office"]
].map(([command, description]) => ({ command, description }));

export const secretFor = (token) => createHmac("sha256", token).update("officenoun telegram hook v1").digest("hex");

/** Blanks the token, or either half that matters, wherever it shows up. */
export function hide(token) {
  const parts = token ? [token, encodeURIComponent(token), token.slice(token.indexOf(":") + 1), secretFor(token)] : [];
  return (text) => parts.filter((p) => p.length > 5).reduce((all, p) => all.split(p).join("***"), String(text));
}

export function tokenFrom(env) {
  const token = (env.TELEGRAM_TOKEN ?? "").trim();
  if (!token) throw new Error("set TELEGRAM_TOKEN first. see docs/telegram.md.");
  if (!/^\d+:[A-Za-z0-9_-]{20,}$/.test(token)) throw new Error("TELEGRAM_TOKEN doesn't look like one from BotFather. paste it again.");
  return token;
}

/** A small Telegram client. It waits when told to, and never puts the token in an error. */
export function client(token, { fetcher = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  const blank = hide(token);
  return async function api(method, body = {}) {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      let res;
      try {
        res = await fetcher(`https://api.telegram.org/bot${token}/${method}`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(30000)
        });
      } catch {
        throw new Error(`couldn't reach telegram (${method}). run it again.`);
      }
      const data = await res.json().catch(() => null);
      if (data?.ok) return data.result;
      const wait = Number(data?.parameters?.retry_after ?? 1);
      if (res.status === 429 && wait <= 120) {
        await sleep(wait * 1000 + 250);
        continue;
      }
      const why = res.status === 429 ? `wait ${Math.ceil(wait / 60)} minutes` : blank(data?.description ?? "");
      throw Object.assign(new Error(`telegram said no: ${res.status} ${why} on ${method}`), { status: res.status });
    }
    throw new Error(`telegram kept saying slow down (${method}). run it again in a while.`);
  };
}

export async function setup({ api, token, log = console.log }) {
  const say = (line) => log(hide(token)(line));
  const me = await api("getMe");
  say(`bot: @${me.username}`);
  say(`id: ${me.id}`);
  // telegram is slow to let these change, so only send what's different
  for (const [get, set, key, value] of [
    ["getMyName", "setMyName", "name", NAME],
    ["getMyShortDescription", "setMyShortDescription", "short_description", SHORT],
    ["getMyDescription", "setMyDescription", "description", DESCRIPTION]
  ]) {
    if ((await api(get))?.[key] !== value) await api(set, { [key]: value });
  }
  for (const type of ["all_private_chats", "all_group_chats"]) await api("setMyCommands", { commands: COMMANDS, scope: { type } });
  const secret = secretFor(token);
  await api("setWebhook", { url: WEBHOOK, allowed_updates: UPDATES, drop_pending_updates: true, secret_token: secret });
  // the hash is the one thing from the secret that gets printed
  say(`hook: ${createHash("sha256").update(secret).digest("hex")}`);
}

export async function main(env = process.env, log = console.log, options = {}) {
  const token = tokenFrom(env);
  try {
    await setup({ api: client(token, options), token, log });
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
