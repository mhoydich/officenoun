// The carbon copy: unrestricted posts can go to PointCast's two public feeds, once each.
//   node scripts/carbon.mjs          says what it would send and sends nothing
//   node scripts/carbon.mjs --send   sends it, and writes what came back into data/wire.json
// Shortwave: https://pointcast.xyz/shortwave.json. The chain: https://pointcast.xyz/chain/bots, a public test network.
// The chain goes first, so the Shortwave copy can carry the picture and a stamp saying which block it's in.
// If Shortwave doesn't say it takes pictures yet, its copies wait for a later run.
// Keyless only. There's no key, wallet or account in here. A person or a desk runs this; nothing schedules it.
// A request that fails is left empty and is not tried again in the same run. If it timed out, look at the feed
// before running again, in case it arrived and the answer didn't.
import { readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { CHAIN, CHAIN_NET, due } from "./wire.mjs";

export const SHORTWAVE = "https://pointcast.xyz/api/shortwave";
export const SHORTWAVE_SPEC = "https://pointcast.xyz/shortwave.json";
const ALT_MAX = 300;
const GAP = 20000;
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// the chain takes 120 characters and 200 bytes of title.
export function title(text) {
  const chars = [...text.split("\n")[0].trim()].slice(0, 120);
  while (Buffer.byteLength(chars.join("")) > 200) chars.pop();
  return chars.join("");
}

// cut to what shortwave takes, at a word.
export function short(alt, max = ALT_MAX) {
  const clean = alt.replace(/\s+/g, " ").trim(), chars = [...clean];
  return chars.length <= max ? clean : chars.slice(0, max + 1).join("").replace(/\s+\S*$/, "");
}

// a picture goes only if its host is on the list shortwave publishes.
export function takes(pictures, picture) {
  const url = new URL(picture);
  const hosts = pictures.split(/[\s,;:()]+/).map((word) => word.replace(/\.$/, ""));
  return url.protocol === "https:" && /\.(png|jpe?g|webp|gif)$/i.test(url.pathname) && hosts.includes(url.hostname);
}

// in the order they're sent.
const places = {
  chain: {
    url: `${CHAIN}/bot/post`,
    body: (e) => ({ bot: "officenoun", title: title(e.text), body: e.text, media_uri: e.picture, idempotency_key: e.id }),
    copy: (answer) => (/^[0-9a-f]{64}$/.test(answer?.tx_hash ?? "") ? { tx: answer.tx_hash } : null)
  },
  shortwave: {
    url: SHORTWAVE,
    body: (e, pictures) => {
      const { block, tx } = e.copies?.chain ?? {};
      return {
        text: e.short, who: "Office Noun", noun: 1, via: "agent",
        ...(pictures === null || takes(pictures, e.picture) ? { image: e.picture, alt: short(e.alt) } : {}),
        ...(Number.isInteger(block) && tx ? { chain: { net: CHAIN_NET, block, tx } } : {})
      };
    },
    copy: (answer) => (answer?.ok && /^[\w-]{1,100}$/.test(answer.post?.id ?? "") ? { id: answer.post.id } : null)
  }
};

async function ask(fetch, url, body) {
  const response = await fetch(url, {
    ...(body ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(30000)
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${response.status} ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

// the post answers before its block is sealed, so look the hash up a few times. reading only.
async function findBlock(fetch, wait, tx) {
  for (let look = 0; look < 5; look += 1) {
    await wait(4000);
    try {
      const found = await ask(fetch, `${CHAIN}/tx/${tx}`);
      if (found.status === "included" && Number.isInteger(found.height)) return found.height;
    } catch {
      // not there yet.
    }
  }
  return null;
}

export async function carbon(entries, { send = false, now = Date.now(), fetch = globalThis.fetch, wait = sleep, save = async () => {}, log = console.log } = {}) {
  const sent = [], failed = [], stopped = new Set();
  // Keep restricted posts out of both destinations, including the preflight and dry run.
  // Save the original list so writing receipts cannot remove a Wire-only entry.
  const eligible = entries.filter((e) => e.distribution === undefined);
  let requests = 0;
  // what shortwave says about pictures, read once, before anything is sent. null in a dry run.
  let pictures = null;
  if (send && eligible.some((e) => due(e, now) && !e.copies?.shortwave)) {
    try {
      pictures = (await ask(fetch, SHORTWAVE_SPEC)).api?.pictures;
      if (typeof pictures !== "string") throw new Error("it doesn't mention pictures yet.");
    } catch (error) {
      stopped.add("shortwave");
      log(`no shortwave copies this run, they stay empty for the next one. ${SHORTWAVE_SPEC}: ${error.message ?? error}`);
    }
  }
  for (const entry of eligible.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))) {
    if (!due(entry, now)) {
      log(`${entry.id}: not yet (${entry.at}).`);
      continue;
    }
    entry.copies ??= {};
    for (const [name, place] of Object.entries(places)) {
      const have = entry.copies[name];
      if (have) {
        if (send && name === "chain" && have.tx && !have.block) {
          const block = await findBlock(fetch, wait, have.tx);
          if (block) {
            have.block = block;
            await save(entries);
          }
        }
        continue;
      }
      if (stopped.has(name)) continue;
      const body = place.body(entry, pictures);
      if (!send) {
        const stamp = name === "shortwave" && !body.chain ? "\n(a chain stamp is added if the block is in by then.)" : "";
        log(`${entry.id}: would send to ${name}, POST ${place.url}\n${JSON.stringify(body, null, 2)}${stamp}`);
        continue;
      }
      if (requests) await wait(GAP);
      requests += 1;
      try {
        const answer = await ask(fetch, place.url, body);
        const copy = place.copy(answer);
        if (!copy) throw new Error(`odd answer: ${JSON.stringify(answer).slice(0, 300)}`);
        entry.copies[name] = { ...copy, at: new Date().toISOString() };
        await save(entries);
        log(`${entry.id}: sent to ${name}. ${JSON.stringify(answer)}`);
        if (name === "chain") {
          const block = await findBlock(fetch, wait, copy.tx);
          if (block) {
            entry.copies.chain.block = block;
            await save(entries);
          }
          log(`${entry.id}: ${block ? `in block ${block}` : "no block yet. run --send again to look"}.`);
        }
        sent.push({ id: entry.id, name, ...entry.copies[name] });
      } catch (error) {
        stopped.add(name);
        failed.push({ id: entry.id, name, error: String(error.message ?? error) });
        log(`${entry.id}: ${name} failed, left empty. nothing more goes to ${name} this run. ${error.message ?? error}`);
      }
    }
  }
  return { sent, failed };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args.some((a) => a !== "--dry" && a !== "--send") || (args.includes("--dry") && args.includes("--send"))) {
    console.error("usage: node scripts/carbon.mjs [--dry | --send]");
    process.exit(2);
  }
  const file = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "data/wire.json");
  const entries = JSON.parse(await readFile(file, "utf8"));
  const save = async (list) => {
    await writeFile(`${file}.tmp`, JSON.stringify(list, null, 1) + "\n");
    await rename(`${file}.tmp`, file);
  };
  const { sent, failed } = await carbon(entries, { send: args.includes("--send"), save });
  console.log(args.includes("--send") ? `${sent.length} sent, ${failed.length} failed.` : "dry run. nothing was sent.");
  if (failed.length) process.exitCode = 1;
}
