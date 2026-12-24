// Opens what scripts/discord-read.mjs sealed.
//
//   node scripts/discord-open.mjs KEYFILE < log      KEYFILE is the PEM private key, log is the workflow log
import { createDecipheriv, createPrivateKey, createPublicKey, diffieHellman, hkdfSync } from "node:crypto";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { gunzipSync } from "node:zlib";
import { LABEL } from "./discord-read.mjs";

export function open(log, pem, label = LABEL) {
  // a log may put a time, or a job and step name, in front of each line
  const found = [...log.matchAll(/\bsealed (\d+)\/(\d+) ([A-Za-z0-9+/=]+)[ \t\r]*$/gm)];
  if (!found.length) throw new Error("there are no sealed lines in that log.");
  const total = Number(found[0][2]);
  const parts = new Map();
  for (const [, i, n, chunk] of found) {
    if (Number(n) !== total || (parts.has(Number(i)) && parts.get(Number(i)) !== chunk)) {
      throw new Error("there's more than one reading in that log. give it one run at a time.");
    }
    parts.set(Number(i), chunk);
  }
  let whole = "";
  for (let i = 1; i <= total; i += 1) {
    if (!parts.has(i)) throw new Error(`sealed line ${i} of ${total} is missing.`);
    whole += parts.get(i);
  }
  const bytes = Buffer.from(whole, "base64");
  const [sender, iv, tag, body] = [bytes.subarray(0, 44), bytes.subarray(44, 56), bytes.subarray(56, 72), bytes.subarray(72)];
  try {
    const privateKey = createPrivateKey(pem);
    const reader = createPublicKey(privateKey).export({ type: "spki", format: "der" });
    const shared = diffieHellman({ privateKey, publicKey: createPublicKey({ key: sender, type: "spki", format: "der" }) });
    const key = Buffer.from(hkdfSync("sha256", shared, Buffer.concat([sender, reader]), label, 32));
    const decipher = createDecipheriv("aes-256-gcm", key, iv, { authTagLength: 16 });
    decipher.setAuthTag(tag);
    return JSON.parse(gunzipSync(Buffer.concat([decipher.update(body), decipher.final()])).toString("utf8"));
  } catch {
    throw new Error("that key doesn't fit, or the sealed lines were cut or changed.");
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  (async () => {
    if (!process.argv[2]) throw new Error("usage: node scripts/discord-open.mjs KEYFILE < log");
    const pem = await readFile(process.argv[2], "utf8");
    let log = "";
    for await (const chunk of process.stdin.setEncoding("utf8")) log += chunk;
    console.log(JSON.stringify(open(log, pem), null, 2));
  })().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
