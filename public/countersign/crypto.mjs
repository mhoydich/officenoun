// Office Noun · Countersign — Real Tezos Ed25519 Cryptography & Hash-Chained Ledger (CC0)
// Pure browser + Node WebCrypto implementation. Zero external dependencies.

const subtle = globalThis.crypto?.subtle;
const enc = new TextEncoder();
const dec = new TextDecoder();

export const TEZOS_PREFIX = {
  tz1: Uint8Array.from([6, 161, 159]),
  edpk: Uint8Array.from([13, 15, 37, 217]),
  edsig: Uint8Array.from([9, 245, 205, 134, 18]),
  edsk32: Uint8Array.from([13, 15, 58, 7]),
};

export const DOMAIN_HEADER = "Office Noun Countersign v1";
export const DOMAIN_URI = "https://officenoun.xyz/countersign";

const B58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const B58_MAP = new Map(Array.from(B58_ALPHABET).map((ch, i) => [ch, BigInt(i)]));

export function concatBytes(...arrays) {
  let total = 0;
  for (const a of arrays) total += a.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

export function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function hexToBytes(hex) {
  const clean = String(hex || "").replace(/^0x/i, "");
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
    throw new Error("Invalid hex string");
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function bytesToB64Url(bytes) {
  let str = "";
  for (let i = 0; i < bytes.length; i += 1) str += String.fromCharCode(bytes[i]);
  return btoa(str).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function b64UrlToBytes(str) {
  if (typeof str !== "string" || !/^[A-Za-z0-9_-]*$/.test(str)) {
    throw new Error("Invalid base64url string");
  }
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

// ---- Base58 / Base58Check ----

export function b58Encode(bytes) {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros += 1;
  const digits = [];
  for (let i = zeros; i < bytes.length; i += 1) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j += 1) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry > 0) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  return "1".repeat(zeros) + digits.reverse().map((d) => B58_ALPHABET[d]).join("");
}

export function b58Decode(str) {
  if (typeof str !== "string" || str.length === 0) throw new Error("Empty base58 string");
  let zeros = 0;
  while (zeros < str.length && str[zeros] === "1") zeros += 1;
  let value = 0n;
  for (const ch of str) {
    const digit = B58_MAP.get(ch);
    if (digit === undefined) throw new Error("Invalid base58 character");
    value = value * 58n + digit;
  }
  const bytes = [];
  while (value > 0n) {
    bytes.push(Number(value & 0xffn));
    value >>= 8n;
  }
  bytes.reverse();
  const out = new Uint8Array(zeros + bytes.length);
  out.set(bytes, zeros);
  return out;
}

async function doubleSha256(bytes) {
  const first = await subtle.digest("SHA-256", bytes);
  return new Uint8Array(await subtle.digest("SHA-256", first));
}

export async function b58checkEncode(prefix, payload) {
  const body = concatBytes(prefix, payload);
  const checksum = (await doubleSha256(body)).subarray(0, 4);
  return b58Encode(concatBytes(body, checksum));
}

export async function b58checkDecode(encoded, expectedPrefix) {
  const raw = b58Decode(encoded);
  if (raw.length < expectedPrefix.length + 4) throw new Error("Base58Check payload too short");
  const body = raw.subarray(0, raw.length - 4);
  const checksum = raw.subarray(raw.length - 4);
  const expected = (await doubleSha256(body)).subarray(0, 4);
  for (let i = 0; i < 4; i += 1) {
    if (checksum[i] !== expected[i]) throw new Error("Base58Check checksum mismatch");
  }
  for (let i = 0; i < expectedPrefix.length; i += 1) {
    if (body[i] !== expectedPrefix[i]) throw new Error("Base58Check prefix mismatch");
  }
  return body.subarray(expectedPrefix.length);
}

// ---- RFC 7693 Blake2b (unkeyed, needed for Tezos tz1 and Micheline signing) ----

const M64 = (1n << 64n) - 1n;
const B2B_IV = [
  0x6a09e667f3bcc908n, 0xbb67ae8584caa73bn, 0x3c6ef372fe94f82bn, 0xa54ff53a5f1d36f1n,
  0x510e527fade682d1n, 0x9b05688c2b3e6c1fn, 0x1f83d9abfb41bd6bn, 0x5be0cd19137e2179n,
];
const B2B_SIGMA = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
  [14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3],
  [11, 8, 12, 0, 5, 2, 15, 13, 10, 14, 3, 6, 7, 1, 9, 4],
  [7, 9, 3, 1, 13, 12, 11, 14, 2, 6, 5, 10, 4, 0, 15, 8],
  [9, 0, 5, 7, 2, 4, 10, 15, 14, 1, 11, 12, 6, 8, 3, 13],
  [2, 12, 6, 10, 0, 11, 8, 3, 4, 13, 7, 5, 15, 14, 1, 9],
  [12, 5, 1, 15, 14, 13, 4, 10, 0, 7, 6, 3, 9, 2, 8, 11],
  [13, 11, 7, 14, 12, 1, 3, 9, 5, 0, 15, 4, 8, 6, 2, 10],
  [6, 15, 14, 9, 11, 3, 0, 8, 12, 2, 13, 7, 1, 4, 10, 5],
  [10, 2, 8, 4, 7, 6, 1, 5, 15, 11, 9, 14, 3, 12, 13, 0],
];

function rotr64(x, n) {
  return ((x >> BigInt(n)) | (x << BigInt(64 - n))) & M64;
}

export function blake2b(input, outLen = 32) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const h = B2B_IV.slice();
  h[0] ^= 0x01010000n ^ BigInt(outLen);
  let offset = 0;
  let t = 0n;
  const len = bytes.length;
  do {
    const block = new Uint8Array(128);
    const take = Math.min(128, len - offset);
    block.set(bytes.subarray(offset, offset + take));
    offset += take;
    t += BigInt(take);
    const isLast = offset >= len;
    const view = new DataView(block.buffer);
    const m = new Array(16);
    for (let i = 0; i < 16; i += 1) m[i] = view.getBigUint64(i * 8, true);
    const v = h.concat(B2B_IV);
    v[12] ^= t & M64;
    if (isLast) v[14] ^= M64;
    const G = (a, b, c, d, x, y) => {
      v[a] = (v[a] + v[b] + x) & M64;
      v[d] = rotr64(v[d] ^ v[a], 32);
      v[c] = (v[c] + v[d]) & M64;
      v[b] = rotr64(v[b] ^ v[c], 24);
      v[a] = (v[a] + v[b] + y) & M64;
      v[d] = rotr64(v[d] ^ v[a], 16);
      v[c] = (v[c] + v[d]) & M64;
      v[b] = rotr64(v[b] ^ v[c], 63);
    };
    for (let r = 0; r < 12; r += 1) {
      const s = B2B_SIGMA[r % 10];
      G(0, 4, 8, 12, m[s[0]], m[s[1]]);
      G(1, 5, 9, 13, m[s[2]], m[s[3]]);
      G(2, 6, 10, 14, m[s[4]], m[s[5]]);
      G(3, 7, 11, 15, m[s[6]], m[s[7]]);
      G(0, 5, 10, 15, m[s[8]], m[s[9]]);
      G(1, 6, 11, 12, m[s[10]], m[s[11]]);
      G(2, 7, 8, 13, m[s[12]], m[s[13]]);
      G(3, 4, 9, 14, m[s[14]], m[s[15]]);
    }
    for (let i = 0; i < 8; i += 1) h[i] ^= v[i] ^ v[i + 8];
  } while (offset < len);
  const out = new Uint8Array(64);
  const ov = new DataView(out.buffer);
  for (let i = 0; i < 8; i += 1) ov.setBigUint64(i * 8, h[i], true);
  return out.subarray(0, outLen);
}

// ---- Deterministic Canonical JSON & SHA-256 ----

export function canonicalJson(value) {
  if (value === null) return "null";
  const type = typeof value;
  if (type === "boolean") return value ? "true" : "false";
  if (type === "number") {
    if (!Number.isFinite(value)) throw new Error("Cannot canonicalize non-finite number");
    return JSON.stringify(Object.is(value, -0) ? 0 : value);
  }
  if (type === "string") return JSON.stringify(value);
  if (Array.isArray(value)) {
    return "[" + value.map((item) => (item === undefined ? "null" : canonicalJson(item))).join(",") + "]";
  }
  if (type === "object") {
    const keys = Object.keys(value)
      .filter((k) => value[k] !== undefined)
      .sort();
    return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonicalJson(value[k])).join(",") + "}";
  }
  throw new Error("Unsupported canonicalJson value type: " + type);
}

export async function sha256BytesHex(bytes) {
  const input = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const digest = await subtle.digest("SHA-256", input);
  return bytesToHex(new Uint8Array(digest));
}

export async function sha256TextHex(text) {
  return sha256BytesHex(enc.encode(String(text)));
}

export async function canonicalHash(obj) {
  return sha256TextHex(canonicalJson(obj));
}

// ---- Tezos Ed25519 Keys, Micheline Packing & Signing ----

const ED25519_PKCS8_PREFIX = Uint8Array.from([
  0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06,
  0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20,
]);

export async function publicKeyToTezos(rawPub32) {
  if (!(rawPub32 instanceof Uint8Array) || rawPub32.length !== 32) {
    throw new Error("Expected 32-byte Ed25519 public key");
  }
  const edpk = await b58checkEncode(TEZOS_PREFIX.edpk, rawPub32);
  const tz1 = await b58checkEncode(TEZOS_PREFIX.tz1, blake2b(rawPub32, 20));
  return { tz1, edpk };
}

export async function isValidTz1(address) {
  try {
    if (typeof address !== "string" || !address.startsWith("tz1")) return false;
    const pkh = await b58checkDecode(address, TEZOS_PREFIX.tz1);
    return pkh.length === 20;
  } catch {
    return false;
  }
}

export async function generateTezosKeypair(label = "") {
  const seed = new Uint8Array(32);
  globalThis.crypto.getRandomValues(seed);
  return keypairFromSeed(seed, label);
}

export async function keypairFromSeed(seed32, label = "") {
  if (!(seed32 instanceof Uint8Array) || seed32.length !== 32) {
    throw new Error("Expected 32-byte Ed25519 seed");
  }
  const pkcs8 = concatBytes(ED25519_PKCS8_PREFIX, seed32);
  const extractableKey = await subtle.importKey("pkcs8", pkcs8, { name: "Ed25519" }, true, ["sign"]);
  const jwk = await subtle.exportKey("jwk", extractableKey);
  const rawPub = b64UrlToBytes(jwk.x);
  const privateKey = await subtle.importKey("pkcs8", pkcs8, { name: "Ed25519" }, false, ["sign"]);
  pkcs8.fill(0);
  const { tz1, edpk } = await publicKeyToTezos(rawPub);
  return { label, tz1, edpk, rawPub, privateKey };
}

export async function deterministicKeypair(seedPhrase, label = "") {
  const digest = new Uint8Array(await subtle.digest("SHA-256", enc.encode("countersign-demo-v1:" + seedPhrase)));
  return keypairFromSeed(digest, label);
}

// Tezos TZIP-12 / Beacon compatible Micheline packed string: 0x05 0x01 <uint32be len> <utf8 bytes>
export function packMichelineString(text) {
  const raw = enc.encode(String(text));
  const head = new Uint8Array(6);
  head[0] = 0x05;
  head[1] = 0x01;
  new DataView(head.buffer).setUint32(2, raw.length, false);
  return concatBytes(head, raw);
}

export function packMichelineStringHex(text) {
  return bytesToHex(packMichelineString(text));
}

export function buildTezosSigningMessage({ dealId, seq, kind, prevHash, bodyHash, signerTz1, at }) {
  return [
    `Tezos Signed Message: ${DOMAIN_HEADER}`,
    `uri: ${DOMAIN_URI}`,
    `deal: ${dealId}`,
    `seq: ${seq}`,
    `kind: ${kind}`,
    `prev: ${prevHash}`,
    `body_sha256: ${bodyHash}`,
    `signer: ${signerTz1}`,
    `at: ${at}`,
  ].join("\n");
}

export async function signTezosMessage(keypair, messageText) {
  const packed = packMichelineString(messageText);
  const digest = blake2b(packed, 32);
  const rawSig = new Uint8Array(await subtle.sign({ name: "Ed25519" }, keypair.privateKey, digest));
  const edsig = await b58checkEncode(TEZOS_PREFIX.edsig, rawSig);
  return {
    message: messageText,
    packedHex: bytesToHex(packed),
    edsig,
    edpk: keypair.edpk,
    tz1: keypair.tz1,
  };
}

export async function verifyTezosMessage({ message, edsig, edpk, expectedTz1 }) {
  try {
    const rawPub = await b58checkDecode(edpk, TEZOS_PREFIX.edpk);
    if (rawPub.length !== 32) return { ok: false, reason: "Invalid edpk length" };
    const { tz1 } = await publicKeyToTezos(rawPub);
    if (expectedTz1 && tz1 !== expectedTz1) {
      return { ok: false, reason: `Public key derives ${tz1}, not ${expectedTz1}` };
    }
    const rawSig = await b58checkDecode(edsig, TEZOS_PREFIX.edsig);
    if (rawSig.length !== 64) return { ok: false, reason: "Invalid edsig length" };
    const packed = packMichelineString(message);
    const digest = blake2b(packed, 32);
    const verifyKey = await subtle.importKey("raw", rawPub, { name: "Ed25519" }, false, ["verify"]);
    const valid = await subtle.verify({ name: "Ed25519" }, verifyKey, rawSig, digest);
    return valid
      ? { ok: true, tz1, packedHex: bytesToHex(packed) }
      : { ok: false, reason: "Ed25519 signature verification failed" };
  } catch (err) {
    return { ok: false, reason: err?.message || "Signature decode error" };
  }
}

// ---- Hash-Chained Event Envelope ----

export async function createSignedEvent({ dealId, seq, kind, prevHash, actorPartyId, payload, keypair, at }) {
  const timestamp = at || new Date().toISOString();
  const bodyObj = { dealId, seq, kind, prevHash, actorPartyId, payload, at: timestamp };
  const bodyHash = await canonicalHash(bodyObj);
  const message = buildTezosSigningMessage({
    dealId,
    seq,
    kind,
    prevHash,
    bodyHash,
    signerTz1: keypair.tz1,
    at: timestamp,
  });
  const sig = await signTezosMessage(keypair, message);
  const eventCore = {
    seq,
    kind,
    prevHash,
    actorPartyId,
    at: timestamp,
    payload,
    bodyHash,
    signerTz1: sig.tz1,
    edpk: sig.edpk,
    edsig: sig.edsig,
    packedHex: sig.packedHex,
  };
  const eventHash = await canonicalHash(eventCore);
  return { ...eventCore, eventHash };
}

export async function verifyEventChain(deal) {
  const results = [];
  let expectedPrev = "GENESIS";
  let allValid = true;
  const events = Array.isArray(deal?.events) ? deal.events : [];

  for (let i = 0; i < events.length; i += 1) {
    const ev = events[i];
    const issues = [];
    const expectedSeq = i + 1;
    if (ev.seq !== expectedSeq) issues.push(`Expected seq ${expectedSeq}, found ${ev.seq}`);
    if (ev.prevHash !== expectedPrev) {
      issues.push(`Broken hash link: expected prevHash ${expectedPrev.slice(0, 12)}, got ${String(ev.prevHash).slice(0, 12)}`);
    }

    const recomputedBodyHash = await canonicalHash({
      dealId: deal.id,
      seq: ev.seq,
      kind: ev.kind,
      prevHash: ev.prevHash,
      actorPartyId: ev.actorPartyId,
      payload: ev.payload,
      at: ev.at,
    });
    if (recomputedBodyHash !== ev.bodyHash) {
      issues.push("Event payload or metadata was altered after signing (bodyHash mismatch)");
    }

    const message = buildTezosSigningMessage({
      dealId: deal.id,
      seq: ev.seq,
      kind: ev.kind,
      prevHash: ev.prevHash,
      bodyHash: ev.bodyHash,
      signerTz1: ev.signerTz1,
      at: ev.at,
    });
    const sigCheck = await verifyTezosMessage({
      message,
      edsig: ev.edsig,
      edpk: ev.edpk,
      expectedTz1: ev.signerTz1,
    });
    if (!sigCheck.ok) {
      issues.push(`Tezos Ed25519 signature invalid: ${sigCheck.reason}`);
    }

    const { eventHash, ...eventCore } = ev;
    const recomputedEventHash = await canonicalHash(eventCore);
    if (recomputedEventHash !== eventHash) {
      issues.push("Event envelope hash mismatch (tampered seal)");
    }

    const ok = issues.length === 0;
    if (!ok) allValid = false;
    results.push({
      seq: ev.seq,
      kind: ev.kind,
      actorPartyId: ev.actorPartyId,
      signerTz1: ev.signerTz1,
      eventHash: ev.eventHash,
      ok,
      issues,
    });
    expectedPrev = ev.eventHash;
  }

  return {
    ok: allValid && events.length > 0,
    eventCount: events.length,
    tipHash: events.length ? events[events.length - 1].eventHash : "EMPTY",
    results,
  };
}

// ---- Optional Encrypted Key Backup (AES-GCM + PBKDF2) ----

export async function exportEncryptedKey(seed32, passphrase, meta = {}) {
  if (typeof passphrase !== "string" || passphrase.length < 8) {
    throw new Error("Passphrase must be at least 8 characters");
  }
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(salt);
  globalThis.crypto.getRandomValues(iv);
  const baseKey = await subtle.importKey("raw", enc.encode(passphrase.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  const aesKey = await subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 250000 },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt"]
  );
  const ciphertext = new Uint8Array(await subtle.encrypt({ name: "AES-GCM", iv }, aesKey, seed32));
  return JSON.stringify({
    kind: "countersign-key-backup",
    version: 1,
    tz1: meta.tz1 || "",
    label: meta.label || "",
    salt: bytesToB64Url(salt),
    iv: bytesToB64Url(iv),
    iterations: 250000,
    box: bytesToB64Url(ciphertext),
  }, null, 2);
}

export async function importEncryptedKey(jsonText, passphrase) {
  const parsed = JSON.parse(jsonText);
  if (parsed?.kind !== "countersign-key-backup" || parsed?.version !== 1) {
    throw new Error("Not a Countersign key backup file");
  }
  const salt = b64UrlToBytes(parsed.salt);
  const iv = b64UrlToBytes(parsed.iv);
  const box = b64UrlToBytes(parsed.box);
  const baseKey = await subtle.importKey("raw", enc.encode(passphrase.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
  const aesKey = await subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: parsed.iterations || 250000 },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["decrypt"]
  );
  const seed = new Uint8Array(await subtle.decrypt({ name: "AES-GCM", iv }, aesKey, box));
  const kp = await keypairFromSeed(seed, parsed.label || "Restored Pocket");
  return { keypair: kp, seed };
}
