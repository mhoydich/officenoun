/* Office Cast · Sovereign Auth: One Seed -> Badge + Tezos & Solana Wallets + Encrypted Personal Data Locker · CC0
   Zero dependencies, runs identically in browsers (WebCrypto) and Node >= 20.
   - Root Ed25519 badge (did:key) stays 100% wire-compatible with /open/ and /kit/passport/.
   - HKDF-SHA256 derives domain-separated sub-keys from the same 32-byte Auth seed:
       1. Tezos tz1 wallet (Ed25519 + Blake2b-160 + Base58Check)
       2. Solana wallet (Ed25519 + Base58 pubkey)
       3. Personal Data Locker key (AES-256-GCM 256-bit, non-extractable)
   - Dual-signed wallet proofs cryptographically bind did:key <-> tz1 / Solana with zero central server.
   - Every Auth encrypts and controls its own private Data Locker (drafts, bookmarks, private notes,
     muted lists, local practice casts, and custom storage/relay settings). */

import { addressOf, b58, b64u, makeBadge, un64u } from "./protocol.js";

export const AUTH_SALT = "officenoun.xyz/auth/v1";
export const VAULT_SCHEMA = "office-vault/v1";
export const WALLET_PROOF_HEAD = "office-cast wallet link 1";

const PKCS8_PREFIX = Uint8Array.from([0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20]);
const enc = new TextEncoder();
const dec = new TextDecoder("utf-8", { fatal: true });

function concat(...arrays) {
  let len = 0;
  for (const a of arrays) len += a.length;
  const out = new Uint8Array(len);
  let off = 0;
  for (const a of arrays) {
    out.set(a, off);
    off += a.length;
  }
  return out;
}

/* ---- Blake2b (RFC 7693, identical to public/kit/pocket.js) for Tezos tz1 derivation & signing ---- */
const M64 = (1n << 64n) - 1n;
const IV = [
  "6a09e667f3bcc908", "bb67ae8584caa73b", "3c6ef372fe94f82b", "a54ff53a5f1d36f1",
  "510e527fade682d1", "9b05688c2b3e6c1f", "1f83d9abfb41bd6b", "5be0cd19137e2179",
].map((x) => BigInt("0x" + x));
const SIG = [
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

function rotr(x, n) {
  return ((x >> BigInt(n)) | (x << BigInt(64 - n))) & M64;
}

export function blake2b(input, size = 32) {
  const h = IV.slice();
  let off = 0;
  let t = 0;
  const len = input.length;
  h[0] ^= 0x01010000n ^ BigInt(size);
  do {
    const block = new Uint8Array(128);
    const take = Math.min(128, len - off);
    block.set(input.subarray(off, off + take));
    off += take;
    t += take;
    const last = off >= len;
    const view = new DataView(block.buffer);
    const m = [];
    for (let i = 0; i < 16; i++) m.push(view.getBigUint64(i * 8, true));
    const v = h.concat(IV);
    v[12] ^= BigInt(t);
    if (last) v[14] ^= M64;
    const g = (a, b, c, d, x, y) => {
      v[a] = (v[a] + v[b] + x) & M64;
      v[d] = rotr(v[d] ^ v[a], 32);
      v[c] = (v[c] + v[d]) & M64;
      v[b] = rotr(v[b] ^ v[c], 24);
      v[a] = (v[a] + v[b] + y) & M64;
      v[d] = rotr(v[d] ^ v[a], 16);
      v[c] = (v[c] + v[d]) & M64;
      v[b] = rotr(v[b] ^ v[c], 63);
    };
    for (let r = 0; r < 12; r++) {
      const s = SIG[r % 10];
      g(0, 4, 8, 12, m[s[0]], m[s[1]]);
      g(1, 5, 9, 13, m[s[2]], m[s[3]]);
      g(2, 6, 10, 14, m[s[4]], m[s[5]]);
      g(3, 7, 11, 15, m[s[6]], m[s[7]]);
      g(0, 5, 10, 15, m[s[8]], m[s[9]]);
      g(1, 6, 11, 12, m[s[10]], m[s[11]]);
      g(2, 7, 8, 13, m[s[12]], m[s[13]]);
      g(3, 4, 9, 14, m[s[14]], m[s[15]]);
    }
    for (let i = 0; i < 8; i++) h[i] ^= v[i] ^ v[i + 8];
  } while (off < len);
  const out = new Uint8Array(64);
  const ov = new DataView(out.buffer);
  h.forEach((x, i) => ov.setBigUint64(i * 8, x, true));
  return out.slice(0, size);
}

async function b58check(prefix, bytes) {
  const subtle = globalThis.crypto.subtle;
  const body = concat(Uint8Array.from(prefix), bytes);
  const h1 = await subtle.digest("SHA-256", body);
  const h2 = new Uint8Array(await subtle.digest("SHA-256", h1));
  return b58(concat(body, h2.slice(0, 4)));
}

export async function tezosAddressFromPub(pub) {
  if (!(pub instanceof Uint8Array) || pub.length !== 32) throw new Error("bad-pubkey");
  return b58check([6, 161, 159], blake2b(pub, 20));
}

export function solanaAddressFromPub(pub) {
  if (!(pub instanceof Uint8Array) || pub.length !== 32) throw new Error("bad-pubkey");
  return b58(pub);
}

export async function addressForChain(chain, pub) {
  if (chain === "tezos") return tezosAddressFromPub(pub);
  if (chain === "solana") return solanaAddressFromPub(pub);
  throw new Error("unknown-chain");
}

/* ---- HKDF-SHA256 sub-key derivation from ONE 32-byte Auth seed ---- */
async function hkdfBits(seed, info) {
  const subtle = globalThis.crypto.subtle;
  const base = await subtle.importKey("raw", seed, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(
    await subtle.deriveBits(
      { name: "HKDF", hash: "SHA-256", salt: enc.encode(AUTH_SALT), info: enc.encode(info) },
      base,
      256
    )
  );
}

async function hkdfAesKey(seed, info) {
  const subtle = globalThis.crypto.subtle;
  const base = await subtle.importKey("raw", seed, "HKDF", false, ["deriveKey"]);
  return subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: enc.encode(AUTH_SALT), info: enc.encode(info) },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

async function edKeyFromSeed(secret) {
  const subtle = globalThis.crypto.subtle;
  const der = concat(PKCS8_PREFIX, secret);
  const open = await subtle.importKey("pkcs8", der, { name: "Ed25519" }, true, ["sign"]);
  const pub = un64u((await subtle.exportKey("jwk", open)).x);
  const privateKey = await subtle.importKey("pkcs8", der, { name: "Ed25519" }, false, ["sign"]);
  der.fill(0);
  return { privateKey, pub };
}

/**
 * Derive the complete sovereign Auth bundle from one 32-byte seed:
 * - badge: { address (did:key), keys } (exact match with /open/ and /kit/passport/)
 * - wallets: { tezos: { address (tz1...), pub, key }, solana: { address, pub, key } }
 * - vaultKey: non-extractable AES-256-GCM CryptoKey controlling this Auth's private Data Locker
 */
export async function deriveAuthBundle(seed) {
  if (!(seed instanceof Uint8Array) || seed.length !== 32) throw new Error("bad-seed");
  const badge = await makeBadge(seed);
  const tzSeed = await hkdfBits(seed, "tezos");
  const solSeed = await hkdfBits(seed, "solana");
  const vaultKey = await hkdfAesKey(seed, "datastore-aes-gcm");
  try {
    const tzKey = await edKeyFromSeed(tzSeed);
    const solKey = await edKeyFromSeed(solSeed);
    return {
      address: badge.address,
      keys: badge.keys,
      wallets: {
        tezos: {
          chain: "tezos",
          address: await tezosAddressFromPub(tzKey.pub),
          pub: tzKey.pub,
          key: tzKey.privateKey,
        },
        solana: {
          chain: "solana",
          address: solanaAddressFromPub(solKey.pub),
          pub: solKey.pub,
          key: solKey.privateKey,
        },
      },
      vaultKey,
    };
  } finally {
    tzSeed.fill(0);
    solSeed.fill(0);
  }
}

/* Optional explicit key export in standard Tezos (edsk) / Solana (base58) wallet formats */
export async function exportWalletKeys(seed) {
  if (!(seed instanceof Uint8Array) || seed.length !== 32) throw new Error("bad-seed");
  const tzSeed = await hkdfBits(seed, "tezos");
  const solSeed = await hkdfBits(seed, "solana");
  try {
    const tzKey = await edKeyFromSeed(tzSeed);
    const solKey = await edKeyFromSeed(solSeed);
    return {
      did: (await makeBadge(seed)).address,
      tezos: {
        address: await tezosAddressFromPub(tzKey.pub),
        secret: await b58check([13, 15, 58, 7], tzSeed),
      },
      solana: {
        address: solanaAddressFromPub(solKey.pub),
        secret: b58(concat(solSeed, solKey.pub)),
      },
    };
  } finally {
    tzSeed.fill(0);
    solSeed.fill(0);
  }
}

/* ---- Dual-Signed Wallet-to-Badge Ownership Proofs ---- */
export function walletProofSentence(did, chain, address) {
  return [WALLET_PROOF_HEAD, `did: ${did}`, `chain: ${chain}`, `address: ${address}`].join("\n");
}

function walletSigningBytes(chain, text) {
  const raw = enc.encode(text);
  if (chain === "solana") return raw;
  // Standard Tezos Micheline packed data prefix (0x05 0x01 + 4-byte BE length) hashed with Blake2b-256
  const head = new Uint8Array(6);
  head[0] = 5;
  head[1] = 1;
  new DataView(head.buffer).setUint32(2, raw.length, false);
  return blake2b(concat(head, raw), 32);
}

export async function signWalletProof(authBundle, chain) {
  const w = authBundle?.wallets?.[chain];
  if (!w || !authBundle?.address) throw new Error("missing-wallet");
  const text = walletProofSentence(authBundle.address, chain, w.address);
  const sig = new Uint8Array(
    await globalThis.crypto.subtle.sign("Ed25519", w.key, walletSigningBytes(chain, text))
  );
  return {
    chain,
    address: w.address,
    pub: b64u(w.pub),
    sig: b64u(sig),
  };
}

export async function verifyWalletProof(did, proof) {
  if (!proof || typeof proof !== "object") return false;
  const { chain, address, pub, sig } = proof;
  if ((chain !== "tezos" && chain !== "solana") || typeof address !== "string") return false;
  try {
    const pubBytes = un64u(pub);
    const sigBytes = un64u(sig);
    if (pubBytes.length !== 32 || sigBytes.length !== 64) return false;
    if ((await addressForChain(chain, pubBytes)) !== address) return false;
    const key = await globalThis.crypto.subtle.importKey("raw", pubBytes, { name: "Ed25519" }, false, ["verify"]);
    const text = walletProofSentence(did, chain, address);
    return await globalThis.crypto.subtle.verify("Ed25519", key, sigBytes, walletSigningBytes(chain, text));
  } catch {
    return false;
  }
}

/* ---- Encrypted Per-Auth Personal Data Locker (AES-256-GCM) ---- */
export function emptyLocker() {
  return {
    v: 1,
    updatedAt: new Date().toISOString(),
    drafts: [],          // [{ id, text, channel, at }]
    bookmarks: [],       // [{ id, author, text, channel, at }]
    notes: [],           // [{ id, text, at }]
    mutedDids: [],       // ["did:key:..."]
    practiceRecords: [], // [{ token, room, source, localOnly }]
    storage: {
      mode: "loom",      // "loom" | "custom" | "local-only"
      room: "#office-cast",
      customRelay: "",
    },
  };
}

function normalizeLocker(raw) {
  const base = emptyLocker();
  if (!raw || typeof raw !== "object") return base;
  return {
    v: 1,
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : base.updatedAt,
    drafts: Array.isArray(raw.drafts) ? raw.drafts.slice(0, 50) : [],
    bookmarks: Array.isArray(raw.bookmarks) ? raw.bookmarks.slice(0, 200) : [],
    notes: Array.isArray(raw.notes) ? raw.notes.slice(0, 200) : [],
    mutedDids: Array.isArray(raw.mutedDids) ? [...new Set(raw.mutedDids.filter((x) => typeof x === "string"))].slice(0, 200) : [],
    practiceRecords: Array.isArray(raw.practiceRecords) ? raw.practiceRecords.slice(-500) : [],
    storage: {
      mode: raw.storage?.mode === "custom" ? "custom" : raw.storage?.mode === "local-only" ? "local-only" : "loom",
      room: typeof raw.storage?.room === "string" && /^#[a-z0-9-]{2,40}$/i.test(raw.storage.room) ? raw.storage.room : "#office-cast",
      customRelay: typeof raw.storage?.customRelay === "string" ? raw.storage.customRelay.slice(0, 240) : "",
    },
  };
}

export async function sealLocker(authBundle, lockerData) {
  if (!authBundle?.vaultKey || !authBundle?.address) throw new Error("missing-vault-key");
  const clean = normalizeLocker({ ...lockerData, updatedAt: new Date().toISOString() });
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
  const aad = enc.encode(`${VAULT_SCHEMA}|${authBundle.address}`);
  const ct = new Uint8Array(
    await globalThis.crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: aad },
      authBundle.vaultKey,
      enc.encode(JSON.stringify(clean))
    )
  );
  return {
    schema: VAULT_SCHEMA,
    did: authBundle.address,
    updatedAt: clean.updatedAt,
    iv: b64u(iv),
    ct: b64u(ct),
  };
}

export async function openLocker(authBundle, sealed) {
  if (!authBundle?.vaultKey || !authBundle?.address) throw new Error("missing-vault-key");
  if (!sealed || sealed.schema !== VAULT_SCHEMA || sealed.did !== authBundle.address) {
    throw new Error("vault-owner-mismatch");
  }
  const iv = un64u(sealed.iv);
  const ct = un64u(sealed.ct);
  if (iv.length !== 12 || ct.length < 18) throw new Error("corrupt-vault");
  const aad = enc.encode(`${VAULT_SCHEMA}|${authBundle.address}`);
  let plain;
  try {
    const buf = await globalThis.crypto.subtle.decrypt(
      { name: "AES-GCM", iv, additionalData: aad },
      authBundle.vaultKey,
      ct
    );
    plain = JSON.parse(dec.decode(new Uint8Array(buf)));
  } catch {
    throw new Error("vault-decrypt-failed");
  }
  return normalizeLocker(plain);
}

/* ---- Browser IndexedDB persistence for per-Auth encrypted lockers ---- */
const VAULT_DB = "officenoun-lockers";
const VAULT_STORE = "lockers";
let vaultDbPromise = null;

function openVaultDb() {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("no-idb"));
  if (!vaultDbPromise) {
    vaultDbPromise = new Promise((ok, no) => {
      const req = indexedDB.open(VAULT_DB, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(VAULT_STORE)) {
          req.result.createObjectStore(VAULT_STORE, { keyPath: "did" });
        }
      };
      req.onsuccess = () => ok(req.result);
      req.onerror = () => no(req.error);
    });
  }
  return vaultDbPromise;
}

export async function saveEncryptedLocker(authBundle, lockerData) {
  const sealed = await sealLocker(authBundle, lockerData);
  try {
    const db = await openVaultDb();
    await new Promise((ok, no) => {
      const tx = db.transaction(VAULT_STORE, "readwrite");
      tx.objectStore(VAULT_STORE).put(sealed);
      tx.oncomplete = ok;
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(`officecast.locker.${authBundle.address}`, JSON.stringify(sealed));
    } catch {
      /* private window fallback */
    }
  }
  return sealed;
}

export async function loadEncryptedLocker(authBundle) {
  let sealed = null;
  try {
    const db = await openVaultDb();
    sealed = await new Promise((ok, no) => {
      const tx = db.transaction(VAULT_STORE, "readonly");
      const req = tx.objectStore(VAULT_STORE).get(authBundle.address);
      tx.oncomplete = () => ok(req.result || null);
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  } catch {
    try {
      sealed = JSON.parse(localStorage.getItem(`officecast.locker.${authBundle.address}`) || "null");
    } catch {
      sealed = null;
    }
  }
  if (!sealed) return emptyLocker();
  try {
    return await openLocker(authBundle, sealed);
  } catch {
    return emptyLocker();
  }
}
