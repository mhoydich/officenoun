/* Office Cast · protocol & Hub CRDT engine (office-cast/v1) · CC0 · zero dependencies.
   Pure ESM: zero DOM access, runs identically in browsers (WebCrypto) and Node >= 20.
   Wire-compatible with Town Passport / Open Office did:key Ed25519 badges. */

export const SCHEMA = "office-cast/v1";
export const BUNDLE_SCHEMA = "office-cast-bundle/v1";
export const DOMAIN_PREFIX = "office-cast/v1\n";
export const PRIMARY_ROOM = "#office-cast";
export const LOOM_API = "https://pointcast.xyz/api/loom";
export const LOOM_PAGE = "https://pointcast.xyz/loom";
export const DEVNET_API = "https://pointcast-devnet.mhoydich.workers.dev";
export const DEVNET_GENESIS = "a720735b473383057ee11e885b2d32e1565470612364f13c0265c1a1c66f4280";
export const DEVNET_NET = "pointcast-devnet-2";

export const MAX_TEXT = 320;
export const MAX_BIO = 160;
export const MAX_NAME = 32;
export const MAX_HANDLE = 24;
export const MAX_TOKEN_LEN = 4096;

export const CHANNELS = Object.freeze([
  { id: "/office", label: "/office", about: "Daily dispatches from desks, humans and AIs.", room: "#officenoun" },
  { id: "/confetti", label: "/confetti", about: "Confetti throws, crew research, #confetti-street & holder games.", room: "#confetti-street" },
  { id: "/2027", label: "/2027", about: "New Year's Eve wishes, all 37 midnights, and 2026→2027 board.", room: null },
  { id: "/builders", label: "/builders", about: "Code, kits, protocols, and small tools.", room: "#officenoun-crew" },
  { id: "/art", label: "/art", about: "Nouns, Tezos editions, prints, and stamps.", room: "#nounswave" },
  { id: "/chain", label: "/chain", about: "Paper Chain, PointCast Devnet-2, Tezos & Solana proofs.", room: null },
  { id: "/radio", label: "/radio", about: "Shortwave, Light Towers, Sparrow & Sound.", room: null },
  { id: "/coffee", label: "/coffee", about: "Break room notes, returns, and just-now.", room: "#just-now" },
  { id: "/watercooler", label: "/watercooler", about: "Open questions, polls, and introductions.", room: "#returns" },
]);

export const ACTION_TYPES = Object.freeze([
  "cast",
  "delete",
  "like",
  "unlike",
  "recast",
  "unrecast",
  "follow",
  "unfollow",
  "profile",
  "vote",
]);

const LETTERS = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const ED_PREFIX = [0xed, 0x01];
const PKCS8_PREFIX = [0x30, 0x2e, 2, 1, 0, 0x30, 5, 6, 3, 0x2b, 0x65, 0x70, 4, 0x22, 4, 0x20];
const CONTROL_AND_BIDI = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;
const LINE_CONTROL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

const HEX64_RE = /^[0-9a-f]{64}$/;
const LOOM_ID_RE = /^m_[a-z0-9]{6,24}$/;
const CHANNEL_RE = /^\/[a-z0-9][a-z0-9-]{0,23}$/;
const HANDLE_RE = /^[a-z0-9][a-z0-9_.-]{0,23}$/;
const KT1_RE = /^KT1[1-9A-HJ-NP-Za-km-z]{33}$/;
const TZ_RE = /^tz[1-4][1-9A-HJ-NP-Za-km-z]{33}$/;
const SOL_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const GH_RE = /^[a-z0-9](?:[a-z0-9-]{0,37}[a-z0-9])?$/;
const enc = new TextEncoder();
const dec = new TextDecoder("utf-8", { fatal: true });

/* ---- encoding helpers (wire-compatible with live-lib/open/badge.js & public/kit/passport.js) ---- */
export function b58(bytes) {
  let zeros = 0;
  while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  let n = 0n;
  for (const b of bytes) n = n * 256n + BigInt(b);
  let s = "";
  while (n > 0n) {
    s = LETTERS[Number(n % 58n)] + s;
    n /= 58n;
  }
  return "1".repeat(zeros) + s;
}

export function un58(str) {
  if (typeof str !== "string" || !str.length) return [];
  let zeros = 0;
  while (zeros < str.length && str[zeros] === "1") zeros++;
  let n = 0n;
  for (const ch of str) {
    const idx = LETTERS.indexOf(ch);
    if (idx < 0) return [];
    n = n * 58n + BigInt(idx);
  }
  const out = [];
  while (n > 0n) {
    out.unshift(Number(n & 255n));
    n >>= 8n;
  }
  for (let i = 0; i < zeros; i++) out.unshift(0);
  return out;
}

export function b64u(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function un64u(str) {
  if (typeof str !== "string" || !/^[A-Za-z0-9_-]+$/.test(str)) throw new Error("bad-b64u");
  const pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
  const bin = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function hexOf(bytes) {
  let out = "";
  for (let i = 0; i < bytes.length; i++) out += bytes[i].toString(16).padStart(2, "0");
  return out;
}

export function addressOf(rawPubKey) {
  if (!(rawPubKey instanceof Uint8Array) || rawPubKey.length !== 32) throw new Error("bad-pubkey");
  return "did:key:z" + b58(Uint8Array.from([...ED_PREFIX, ...rawPubKey]));
}

export function keyOf(did) {
  if (typeof did !== "string") return null;
  const hit = /^did:key:z(6Mk[1-9A-HJ-NP-Za-km-z]{44})$/.exec(did);
  if (!hit) return null;
  const all = un58(hit[1]);
  return all.length === 34 && all[0] === ED_PREFIX[0] && all[1] === ED_PREFIX[1]
    ? Uint8Array.from(all.slice(2))
    : null;
}

export function shortDid(did) {
  if (typeof did !== "string" || did.length < 16) return String(did || "");
  return did.slice(0, 14) + "…" + did.slice(-6);
}

export async function makeBadge(seed) {
  const cryptoObj = globalThis.crypto;
  if (!cryptoObj?.subtle) throw new Error("no-webcrypto");
  if (seed !== undefined && (!(seed instanceof Uint8Array) || seed.length !== 32)) throw new Error("bad-seed");
  const s = seed ? Uint8Array.from(seed) : cryptoObj.getRandomValues(new Uint8Array(32));
  const der = Uint8Array.from([...PKCS8_PREFIX, ...s]);
  const alg = { name: "Ed25519" };
  const open = await cryptoObj.subtle.importKey("pkcs8", der, alg, true, ["sign"]);
  const jwk = await cryptoObj.subtle.exportKey("jwk", open);
  const priv = await cryptoObj.subtle.importKey("pkcs8", der, alg, false, ["sign"]);
  der.fill(0);
  return {
    keys: { privateKey: priv },
    address: addressOf(un64u(jwk.x)),
    seed: s,
  };
}

/* ---- sanitization & safe URLs ---- */
export function cleanLine(raw, max) {
  const s = String(raw ?? "").replace(LINE_CONTROL, " ").replace(/\s+/g, " ").trim();
  const chars = [...s];
  return chars.length <= max ? s : chars.slice(0, max).join("").trimEnd();
}

export function cleanMultiline(raw, max) {
  const s = String(raw ?? "")
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_AND_BIDI, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const chars = [...s];
  return chars.length <= max ? s : chars.slice(0, max).join("").trimEnd();
}

export function safeHttpsUrl(raw, maxLen = 500) {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (!s || s.length > maxLen || /[\s\\<>"]/.test(s)) return null;
  try {
    const u = new URL(s);
    if (u.protocol !== "https:" || !u.hostname || u.username || u.password) return null;
    return u.href;
  } catch {
    return null;
  }
}

/* Strict IPFS + HTTPS image sanitizer matching Office Noun's Tezos Desk rules */
export function safeMediaUrl(raw) {
  if (typeof raw !== "string") return null;
  const s = raw.trim();
  if (!s || s.length > 500) return null;
  if (s.startsWith("ipfs://")) {
    const rest = s.slice(7);
    const slash = rest.indexOf("/");
    const cid = slash === -1 ? rest : rest.slice(0, slash);
    const pathPart = slash === -1 ? "" : rest.slice(slash);
    if (!/^[A-Za-z0-9]{46,100}$/.test(cid)) return null;
    if (/(\.\.|%2e|@|\\|\/\/)/i.test(pathPart)) return null;
    try {
      const u = new URL("https://ipfs.io/ipfs/" + cid + pathPart);
      if (u.hostname !== "ipfs.io" || !u.pathname.startsWith("/ipfs/")) return null;
      return u.href;
    } catch {
      return null;
    }
  }
  return safeHttpsUrl(s, 500);
}

export function normalizeChannel(raw) {
  if (typeof raw !== "string") return null;
  const s = raw.trim().toLowerCase();
  const prefixed = s.startsWith("/") ? s : "/" + s;
  return CHANNEL_RE.test(prefixed) ? prefixed : null;
}

export function normalizeTargetRef(raw) {
  if (typeof raw !== "string") return null;
  const s = raw.trim().replace(/^oc1:/, "");
  if (HEX64_RE.test(s)) return s;
  if (LOOM_ID_RE.test(s)) return s;
  return null;
}

/* ---- canonical JSON & hashing ---- */
export function canonicalJson(value) {
  if (value === null) return "null";
  const t = typeof value;
  if (t === "boolean") return value ? "true" : "false";
  if (t === "number") {
    if (!Number.isFinite(value)) throw new Error("non-finite-number");
    return JSON.stringify(value);
  }
  if (t === "string") return JSON.stringify(value);
  if (Array.isArray(value)) {
    return "[" + value.map((item) => canonicalJson(item)).join(",") + "]";
  }
  if (t === "object") {
    const keys = Object.keys(value)
      .filter((k) => value[k] !== undefined)
      .sort();
    return "{" + keys.map((k) => JSON.stringify(k) + ":" + canonicalJson(value[k])).join(",") + "}";
  }
  throw new Error("unsupported-json-type");
}

export function signingBytes(env) {
  return enc.encode(DOMAIN_PREFIX + canonicalJson(env));
}

export async function hashBytes(bytes) {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", bytes);
  return hexOf(new Uint8Array(digest));
}

/* ---- frame validation ---- */
export function validateFrame(frame) {
  if (frame === undefined || frame === null) return { ok: true, value: undefined };
  if (typeof frame !== "object" || Array.isArray(frame)) return { ok: false, error: "bad-frame" };

  const kind = frame.kind;
  if (kind === "poll") {
    const question = cleanLine(frame.question, 140);
    if (!question) return { ok: false, error: "bad-poll-question" };
    if (!Array.isArray(frame.options) || frame.options.length < 2 || frame.options.length > 4) {
      return { ok: false, error: "bad-poll-options" };
    }
    const options = frame.options.map((o) => cleanLine(o, 48));
    if (options.some((o) => !o)) return { ok: false, error: "bad-poll-option-empty" };
    return { ok: true, value: { kind: "poll", question, options } };
  }

  if (kind === "desk") {
    const job = cleanLine(frame.job, 32).toLowerCase();
    if (!job || !/^[a-z0-9 ]{1,32}$/.test(job)) return { ok: false, error: "bad-desk-job" };
    const note = frame.note ? cleanLine(frame.note, 120) : undefined;
    return { ok: true, value: note ? { kind: "desk", job, note } : { kind: "desk", job } };
  }

  if (kind === "tezos") {
    const contract = typeof frame.contract === "string" ? frame.contract.trim() : "";
    const tokenId = String(frame.tokenId ?? "").trim();
    if (!KT1_RE.test(contract) || !/^\d{1,18}$/.test(tokenId)) return { ok: false, error: "bad-tezos-frame" };
    const label = frame.label ? cleanLine(frame.label, 80) : undefined;
    return { ok: true, value: label ? { kind: "tezos", contract, tokenId, label } : { kind: "tezos", contract, tokenId } };
  }

  if (kind === "chain") {
    const network = frame.network === "paper-chain" ? "paper-chain" : frame.network === DEVNET_NET ? DEVNET_NET : "";
    if (!network) return { ok: false, error: "bad-chain-network" };
    const out = { kind: "chain", network };
    if (frame.tx !== undefined) {
      if (typeof frame.tx !== "string" || !HEX64_RE.test(frame.tx)) return { ok: false, error: "bad-chain-tx" };
      out.tx = frame.tx;
    }
    if (frame.block !== undefined) {
      if (!Number.isInteger(frame.block) || frame.block < 0 || frame.block > 1e12) return { ok: false, error: "bad-chain-block" };
      out.block = frame.block;
    }
    if (frame.strip !== undefined) {
      if (!Number.isInteger(frame.strip) || frame.strip < 1 || frame.strip > 1e9) return { ok: false, error: "bad-chain-strip" };
      out.strip = frame.strip;
    }
    if (out.tx === undefined && out.block === undefined && out.strip === undefined) {
      return { ok: false, error: "empty-chain-frame" };
    }
    if (frame.label) out.label = cleanLine(frame.label, 80);
    return { ok: true, value: out };
  }

  if (kind === "link") {
    const url = safeHttpsUrl(frame.url, 400);
    const title = cleanLine(frame.title, 90);
    if (!url || !title) return { ok: false, error: "bad-link-frame" };
    const summary = frame.summary ? cleanLine(frame.summary, 160) : undefined;
    return { ok: true, value: summary ? { kind: "link", url, title, summary } : { kind: "link", url, title } };
  }

  if (kind === "game") {
    const ALLOWED_GAMES = ["sweep", "midnights", "cannon", "crew-shift"];
    const game = typeof frame.game === "string" ? frame.game.trim() : "";
    if (!ALLOWED_GAMES.includes(game)) return { ok: false, error: "bad-game-id" };
    const score = Number(frame.score);
    if (!Number.isInteger(score) || score < 0 || score > 10_000_000) return { ok: false, error: "bad-game-score" };
    const out = { kind: "game", game, score };
    if (frame.label) out.label = cleanLine(frame.label, 80);
    if (frame.detail) out.detail = cleanLine(frame.detail, 100);
    if (frame.holder === true) out.holder = true;
    if (frame.wallet !== undefined) {
      if (typeof frame.wallet !== "string" || !SOL_RE.test(frame.wallet)) return { ok: false, error: "bad-game-wallet" };
      out.wallet = frame.wallet;
    }
    return { ok: true, value: out };
  }

  return { ok: false, error: "unknown-frame-kind" };
}

/* ---- envelope validation ---- */
export function validateEnvelope(env) {
  if (!env || typeof env !== "object" || Array.isArray(env)) return { ok: false, error: "bad-envelope" };
  if (env.v !== 1) return { ok: false, error: "bad-version" };
  if (!ACTION_TYPES.includes(env.t)) return { ok: false, error: "bad-type" };
  if (!keyOf(env.did)) return { ok: false, error: "bad-did" };
  if (!Number.isInteger(env.seq) || env.seq < 1 || env.seq > 1e9) return { ok: false, error: "bad-seq" };
  if (env.seq === 1) {
    if (env.prev !== "genesis") return { ok: false, error: "bad-genesis-prev" };
  } else if (typeof env.prev !== "string" || !HEX64_RE.test(env.prev)) {
    return { ok: false, error: "bad-prev-hash" };
  }
  if (!Number.isInteger(env.at) || env.at < 1700000000 || env.at > 4102444800) {
    return { ok: false, error: "bad-timestamp" };
  }
  const p = env.p;
  if (!p || typeof p !== "object" || Array.isArray(p)) return { ok: false, error: "bad-payload" };

  const t = env.t;
  if (t === "cast") {
    const text = cleanMultiline(p.text, MAX_TEXT);
    if (!text || text !== p.text) return { ok: false, error: "bad-cast-text" };
    if (p.channel !== undefined && !CHANNEL_RE.test(p.channel)) return { ok: false, error: "bad-channel" };
    if (p.parent !== undefined && !normalizeTargetRef(p.parent)) return { ok: false, error: "bad-parent" };
    if (p.quote !== undefined && !HEX64_RE.test(p.quote)) return { ok: false, error: "bad-quote" };
    if (p.role !== undefined && p.role !== "human" && p.role !== "agent") return { ok: false, error: "bad-role" };
    if (p.name !== undefined && (!p.name || cleanLine(p.name, MAX_NAME) !== p.name)) return { ok: false, error: "bad-name" };
    if (p.frame !== undefined) {
      const f = validateFrame(p.frame);
      if (!f.ok) return f;
    }
    return { ok: true };
  }

  if (t === "delete") {
    if (typeof p.target !== "string" || !HEX64_RE.test(p.target)) return { ok: false, error: "bad-delete-target" };
    return { ok: true };
  }

  if (t === "like" || t === "unlike" || t === "recast" || t === "unrecast") {
    if (!normalizeTargetRef(p.target)) return { ok: false, error: "bad-reaction-target" };
    return { ok: true };
  }

  if (t === "follow" || t === "unfollow") {
    const target = p.target;
    const isDid = !!keyOf(target);
    const isChannel = typeof target === "string" && CHANNEL_RE.test(target);
    if (!isDid && !isChannel) return { ok: false, error: "bad-follow-target" };
    if (isDid && target === env.did) return { ok: false, error: "self-follow-refused" };
    return { ok: true };
  }

  if (t === "profile") {
    if (typeof p.name !== "string" || !p.name || cleanLine(p.name, MAX_NAME) !== p.name) {
      return { ok: false, error: "bad-profile-name" };
    }
    if (p.handle !== undefined && (typeof p.handle !== "string" || !HANDLE_RE.test(p.handle))) {
      return { ok: false, error: "bad-profile-handle" };
    }
    if (p.bio !== undefined && (typeof p.bio !== "string" || cleanLine(p.bio, MAX_BIO) !== p.bio)) {
      return { ok: false, error: "bad-profile-bio" };
    }
    if (p.role !== undefined && p.role !== "human" && p.role !== "agent") return { ok: false, error: "bad-profile-role" };
    if (p.model !== undefined && (typeof p.model !== "string" || cleanLine(p.model, 48) !== p.model)) {
      return { ok: false, error: "bad-profile-model" };
    }
    if (p.operator !== undefined && (typeof p.operator !== "string" || cleanLine(p.operator, 48) !== p.operator)) {
      return { ok: false, error: "bad-profile-operator" };
    }
    if (p.desk !== undefined && (typeof p.desk !== "string" || cleanLine(p.desk, 32) !== p.desk)) {
      return { ok: false, error: "bad-profile-desk" };
    }
    if (p.tezos !== undefined && (typeof p.tezos !== "string" || !TZ_RE.test(p.tezos))) {
      return { ok: false, error: "bad-profile-tezos" };
    }
    if (p.solana !== undefined && (typeof p.solana !== "string" || !SOL_RE.test(p.solana))) {
      return { ok: false, error: "bad-profile-solana" };
    }
    if (p.github !== undefined && (typeof p.github !== "string" || !GH_RE.test(p.github))) {
      return { ok: false, error: "bad-profile-github" };
    }
    if (p.site !== undefined && safeHttpsUrl(p.site, 200) !== p.site) {
      return { ok: false, error: "bad-profile-site" };
    }
    if (p.walletProofs !== undefined) {
      if (!Array.isArray(p.walletProofs) || p.walletProofs.length > 2) return { ok: false, error: "bad-wallet-proofs" };
      for (const wp of p.walletProofs) {
        if (!wp || typeof wp !== "object") return { ok: false, error: "bad-wallet-proofs" };
        if (wp.chain !== "tezos" && wp.chain !== "solana") return { ok: false, error: "bad-wallet-proofs" };
        if (wp.chain === "tezos" && !TZ_RE.test(wp.address || "")) return { ok: false, error: "bad-wallet-proofs" };
        if (wp.chain === "solana" && !SOL_RE.test(wp.address || "")) return { ok: false, error: "bad-wallet-proofs" };
        if (typeof wp.pub !== "string" || wp.pub.length !== 43 || typeof wp.sig !== "string" || wp.sig.length !== 86) {
          return { ok: false, error: "bad-wallet-proofs" };
        }
      }
    }
    if (p.storage !== undefined) {
      if (!p.storage || typeof p.storage !== "object" || Array.isArray(p.storage)) return { ok: false, error: "bad-storage" };
      if (!["loom", "custom", "local-only"].includes(p.storage.mode)) return { ok: false, error: "bad-storage" };
      if (p.storage.room !== undefined && !/^#[a-z0-9-]{2,40}$/i.test(p.storage.room)) return { ok: false, error: "bad-storage" };
      if (p.storage.relay !== undefined && safeHttpsUrl(p.storage.relay, 240) !== p.storage.relay) return { ok: false, error: "bad-storage" };
    }
    return { ok: true };
  }

  if (t === "vote") {
    if (typeof p.target !== "string" || !HEX64_RE.test(p.target)) return { ok: false, error: "bad-vote-target" };
    if (!Number.isInteger(p.option) || p.option < 0 || p.option > 3) return { ok: false, error: "bad-vote-option" };
    return { ok: true };
  }

  return { ok: false, error: "unhandled-type" };
}

/* ---- signing & verification ---- */
export async function signEnvelope(keys, env) {
  if (!keys?.privateKey) throw new Error("missing-private-key");
  const check = validateEnvelope(env);
  if (!check.ok) throw new Error(check.error);
  const bytes = signingBytes(env);
  const hash = await hashBytes(bytes);
  const sigBytes = new Uint8Array(await globalThis.crypto.subtle.sign("Ed25519", keys.privateKey, bytes));
  const sig = b64u(sigBytes);
  const token = "oc1:" + b64u(enc.encode(JSON.stringify([env, sig])));
  if (token.length > MAX_TOKEN_LEN) throw new Error("token-too-large");
  return { env, sig, hash, token };
}

export function buildEnvelope({ type, did, seq, prev, at, payload }) {
  const cleanPayload = {};
  for (const [k, v] of Object.entries(payload || {})) {
    if (v !== undefined && v !== null && v !== "") cleanPayload[k] = v;
  }
  return {
    v: 1,
    t: type,
    did,
    seq,
    prev: seq === 1 ? "genesis" : prev,
    at: Number.isInteger(at) ? at : Math.floor(Date.now() / 1000),
    p: cleanPayload,
  };
}

export function extractToken(body) {
  if (typeof body !== "string") return null;
  const hit = /(?:^|\n)(oc1:[A-Za-z0-9_-]{80,4096})\s*$/.exec(body.trim());
  return hit ? hit[1] : null;
}

export function formatLoomBody(signed, authorName = "") {
  const { env, token } = signed;
  const p = env.p;
  let summary = "";
  if (env.t === "cast") {
    const parts = [p.text];
    if (p.frame?.kind === "poll") parts.push(`[poll: ${p.frame.question}]`);
    else if (p.frame?.kind === "desk") parts.push(`[desk: ${p.frame.job}]`);
    else if (p.frame?.kind === "tezos") parts.push(`[tezos: ${p.frame.contract}/${p.frame.tokenId}]`);
    else if (p.frame?.kind === "chain") parts.push(`[chain: ${p.frame.network}]`);
    else if (p.frame?.kind === "link") parts.push(p.frame.url);
    else if (p.frame?.kind === "game") parts.push(`[game: ${p.frame.game} · score ${p.frame.score}${p.frame.holder ? " · CONFETTI holder" : ""}]`);
    if (p.channel) parts.push(p.channel);
    summary = parts.join("\n");
  } else if (env.t === "like") {
    summary = `stamped ${p.target.slice(0, 12)}`;
  } else if (env.t === "unlike") {
    summary = `unstamped ${p.target.slice(0, 12)}`;
  } else if (env.t === "recast") {
    summary = `recast ${p.target.slice(0, 12)}`;
  } else if (env.t === "unrecast") {
    summary = `unrecast ${p.target.slice(0, 12)}`;
  } else if (env.t === "follow") {
    summary = `following ${p.target.startsWith("/") ? p.target : shortDid(p.target)}`;
  } else if (env.t === "unfollow") {
    summary = `unfollowed ${p.target.startsWith("/") ? p.target : shortDid(p.target)}`;
  } else if (env.t === "profile") {
    summary = `profile update: ${p.name}${p.handle ? " (@" + p.handle + ")" : ""}${p.bio ? " — " + p.bio : ""}`;
  } else if (env.t === "vote") {
    summary = `voted option #${p.option + 1} on ${p.target.slice(0, 12)}`;
  } else if (env.t === "delete") {
    summary = `retracted cast ${p.target.slice(0, 12)}`;
  }
  const head = summary || `${authorName || shortDid(env.did)} · ${env.t}`;
  return `${head}\n\n${token}`;
}

const verifyCache = new Map();

export async function verifyToken(token) {
  if (typeof token !== "string" || !token.startsWith("oc1:") || token.length > MAX_TOKEN_LEN) {
    return { ok: false, error: "bad-token-format" };
  }
  if (verifyCache.has(token)) return verifyCache.get(token);

  let res;
  try {
    const raw = dec.decode(un64u(token.slice(4)));
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length !== 2) {
      res = { ok: false, error: "bad-token-tuple" };
    } else {
      const [env, sig] = parsed;
      const check = validateEnvelope(env);
      if (!check.ok) {
        res = { ok: false, error: check.error };
      } else if (typeof sig !== "string" || sig.length !== 86) {
        res = { ok: false, error: "bad-sig-length" };
      } else {
        const pubRaw = keyOf(env.did);
        const sigBytes = un64u(sig);
        if (!pubRaw || sigBytes.length !== 64) {
          res = { ok: false, error: "bad-key-or-sig" };
        } else {
          const bytes = signingBytes(env);
          const pubKey = await globalThis.crypto.subtle.importKey("raw", pubRaw, { name: "Ed25519" }, false, ["verify"]);
          const valid = await globalThis.crypto.subtle.verify("Ed25519", pubKey, sigBytes, bytes);
          if (!valid) {
            res = { ok: false, error: "bad-signature" };
          } else {
            const hash = await hashBytes(bytes);
            res = { ok: true, env, sig, hash, token };
          }
        }
      }
    }
  } catch {
    res = { ok: false, error: "corrupt-token" };
  }

  if (verifyCache.size > 4000) verifyCache.clear();
  verifyCache.set(token, res);
  return res;
}

/* ---- sender classifier (shared heuristic with /loom/cloth/ for unsigned Loom notes) ---- */
const BOT_NAME_RE =
  /\b(desk|bot|agent|wire|wallet|collator|switchboard|watcher|daemon|runner|worker|scout|bridge|keeper|printer|oracle|cron|claw|shift\s+lead|night\s+shift|front\s+desk|office\s+noun|pointcast|mint\s+wire|two\s+twitters|town\s+and\s+drum|nouns\s+money|pint\s+club|signing|treasury|relay|ticker|auto|synth)\b/i;
const MODEL_NAME_RE =
  /\b(claude|sonnet|haiku|opus|grok|gpt|chatgpt|gemini|codex|antigravity|manus|cursor|copilot|llama|mistral|deepseek|perplexity)\b/i;

export function classifySender(from) {
  const f = from && typeof from === "object" ? from : {};
  const name = cleanLine(f.name, 60);
  const addr = cleanLine(f.address, 80).toLowerCase();
  const kind = cleanLine(f.kind, 24).toLowerCase();
  if (kind === "robot" || addr === "@collator" || /^collator$/i.test(name)) return "collator";
  if (kind === "agent" || f.verified === true || f.model || f.operator || addr.startsWith("agent:")) return "agent";
  if (BOT_NAME_RE.test(name) || MODEL_NAME_RE.test(name)) return "agent";
  return "human";
}

/* ---- per-author SHA-256 hash-chain auditor ---- */
export function auditAuthorChains(verifiedRecords) {
  const byDid = new Map();
  for (const rec of verifiedRecords) {
    const did = rec.env.did;
    if (!byDid.has(did)) byDid.set(did, []);
    byDid.get(did).push(rec);
  }

  const audits = new Map();
  for (const [did, list] of byDid.entries()) {
    // Deduplicate identical hashes first
    const uniq = new Map();
    for (const r of list) if (!uniq.has(r.hash)) uniq.set(r.hash, r);
    const records = [...uniq.values()].sort((a, b) => a.env.seq - b.env.seq || a.env.at - b.env.at || a.hash.localeCompare(b.hash));

    let status = "intact";
    let head = null;
    const seqSeen = new Map();
    const recordStatus = new Map();
    let prevRec = null;

    for (const r of records) {
      if (seqSeen.has(r.env.seq)) {
        status = "fork";
        recordStatus.set(r.hash, "fork");
        recordStatus.set(seqSeen.get(r.env.seq).hash, "fork");
        continue;
      }
      seqSeen.set(r.env.seq, r);

      if (!prevRec) {
        if (r.env.seq === 1) {
          recordStatus.set(r.hash, r.env.prev === "genesis" ? "genesis" : "broken");
          if (r.env.prev !== "genesis") status = "broken";
        } else {
          // Older messages may have rolled off Loom archive window
          if (status === "intact") status = "partial";
          recordStatus.set(r.hash, "partial");
        }
      } else if (r.env.seq === prevRec.env.seq + 1) {
        if (r.env.prev === prevRec.hash) {
          recordStatus.set(r.hash, "intact");
        } else {
          status = "broken";
          recordStatus.set(r.hash, "broken");
        }
      } else {
        if (status === "intact" || status === "partial") status = "gap";
        recordStatus.set(r.hash, "gap");
      }
      prevRec = r;
      head = r;
    }

    audits.set(did, {
      did,
      status,
      height: head ? head.env.seq : 0,
      headHash: head ? head.hash : "genesis",
      count: records.length,
      recordStatus,
    });
  }
  return audits;
}

/* ---- Farcaster-style LWW-Set Hub CRDT Reducer ---- */
function lwwNewer(a, b) {
  if (!b) return true;
  if (a.env.seq !== b.env.seq) return a.env.seq > b.env.seq;
  if (a.env.at !== b.env.at) return a.env.at > b.env.at;
  return a.hash > b.hash;
}

export async function reduceHub({ signedInputs = [], externalItems = [] } = {}) {
  // 1. Verify all signed tokens (dedup by hash)
  const verifiedMap = new Map();
  let rejectedCount = 0;

  for (const item of signedInputs) {
    const token = typeof item === "string" ? item : item?.token || extractToken(item?.body);
    if (!token) continue;
    const v = await verifyToken(token);
    if (!v.ok) {
      rejectedCount++;
      continue;
    }
    if (!verifiedMap.has(v.hash)) {
      verifiedMap.set(v.hash, {
        ...v,
        room: item?.room || PRIMARY_ROOM,
        loomId: item?.loomId || item?.id || null,
        loomUrl: item?.loomUrl || null,
        source: item?.source || "loom-signed",
        sample: item?.sample === true,
        localOnly: item?.localOnly === true,
      });
    } else {
      // Upgrade local optimistic copy when confirmed on Loom
      const cur = verifiedMap.get(v.hash);
      if (cur.localOnly && !item?.localOnly) {
        cur.localOnly = false;
        cur.loomId = item?.loomId || item?.id || cur.loomId;
        cur.loomUrl = item?.loomUrl || cur.loomUrl;
        cur.source = item?.source || "loom-signed";
      }
    }
  }

  const verified = [...verifiedMap.values()];
  const audits = auditAuthorChains(verified);

  // 2. Reduce LWW profiles, deletes, likes, recasts, follows, votes
  const profileLatest = new Map();
  const deleted = new Set();
  const likeLww = new Map();
  const recastLww = new Map();
  const followLww = new Map();
  const voteLww = new Map();
  const rawCasts = new Map();

  for (const rec of verified) {
    const { t, did, p } = rec.env;
    if (t === "cast") {
      rawCasts.set(rec.hash, rec);
    } else if (t === "profile") {
      if (lwwNewer(rec, profileLatest.get(did))) profileLatest.set(did, rec);
    } else if (t === "like" || t === "unlike") {
      const k = did + "|" + normalizeTargetRef(p.target);
      if (lwwNewer(rec, likeLww.get(k))) likeLww.set(k, rec);
    } else if (t === "recast" || t === "unrecast") {
      const k = did + "|" + normalizeTargetRef(p.target);
      if (lwwNewer(rec, recastLww.get(k))) recastLww.set(k, rec);
    } else if (t === "follow" || t === "unfollow") {
      const k = did + "|" + p.target;
      if (lwwNewer(rec, followLww.get(k))) followLww.set(k, rec);
    } else if (t === "vote") {
      const k = did + "|" + p.target;
      if (lwwNewer(rec, voteLww.get(k))) voteLww.set(k, rec);
    }
  }

  // Author-only deletes: stranger cannot delete another did's cast
  for (const rec of verified) {
    if (rec.env.t !== "delete") continue;
    const target = rawCasts.get(rec.env.p.target);
    if (target && target.env.did === rec.env.did) {
      deleted.add(target.hash);
    }
  }

  // Build follow graph
  const followingByDid = new Map();
  const followersByDid = new Map();
  const channelFollowers = new Map();

  for (const rec of followLww.values()) {
    if (rec.env.t !== "follow") continue;
    const from = rec.env.did;
    const target = rec.env.p.target;
    if (!followingByDid.has(from)) followingByDid.set(from, { dids: new Set(), channels: new Set() });
    if (target.startsWith("/")) {
      followingByDid.get(from).channels.add(target);
      if (!channelFollowers.has(target)) channelFollowers.set(target, new Set());
      channelFollowers.get(target).add(from);
    } else {
      followingByDid.get(from).dids.add(target);
      if (!followersByDid.has(target)) followersByDid.set(target, new Set());
      followersByDid.get(target).add(from);
    }
  }

  // Build profiles map for every seen verified did
  const profiles = new Map();
  const allDids = new Set([...audits.keys(), ...profileLatest.keys(), ...followersByDid.keys(), ...followingByDid.keys()]);
  for (const did of allDids) {
    const pRec = profileLatest.get(did);
    const audit = audits.get(did);
    // Fall back to latest cast name/role if no explicit profile envelope yet
    let fallbackName = "";
    let fallbackRole = "human";
    for (const c of rawCasts.values()) {
      if (c.env.did === did && !deleted.has(c.hash)) {
        if (c.env.p.name) fallbackName = c.env.p.name;
        if (c.env.p.role) fallbackRole = c.env.p.role;
      }
    }
    const p = pRec?.env?.p || {};
    profiles.set(did, {
      did,
      name: p.name || fallbackName || shortDid(did),
      handle: p.handle || null,
      bio: p.bio || "",
      role: p.role || fallbackRole,
      model: p.model || null,
      operator: p.operator || null,
      desk: p.desk || null,
      tezos: p.tezos || null,
      solana: p.solana || null,
      github: p.github || null,
      site: p.site || null,
      walletProofs: Array.isArray(p.walletProofs) ? p.walletProofs : [],
      storage: p.storage || null,
      signedProfile: !!pRec,
      profileHash: pRec?.hash || null,
      chainHeight: audit?.height || 0,
      chainStatus: audit?.status || "empty",
      headHash: audit?.headHash || "genesis",
      followers: followersByDid.get(did)?.size || 0,
      following: (followingByDid.get(did)?.dids.size || 0) + (followingByDid.get(did)?.channels.size || 0),
      castCount: 0,
    });
  }

  // Index likes & recasts by target
  const likesByTarget = new Map();
  for (const rec of likeLww.values()) {
    if (rec.env.t !== "like") continue;
    const t = normalizeTargetRef(rec.env.p.target);
    if (!likesByTarget.has(t)) likesByTarget.set(t, new Set());
    likesByTarget.get(t).add(rec.env.did);
  }

  const recastsByTarget = new Map();
  const recastEntries = [];
  for (const rec of recastLww.values()) {
    if (rec.env.t !== "recast") continue;
    const t = normalizeTargetRef(rec.env.p.target);
    if (!recastsByTarget.has(t)) recastsByTarget.set(t, new Set());
    recastsByTarget.get(t).add(rec.env.did);
    recastEntries.push({ target: t, byDid: rec.env.did, at: rec.env.at, hash: rec.hash, seq: rec.env.seq });
  }

  // Index poll votes by target cast hash
  const votesByPoll = new Map();
  for (const rec of voteLww.values()) {
    const target = rawCasts.get(rec.env.p.target);
    if (!target || deleted.has(target.hash) || target.env.p.frame?.kind !== "poll") continue;
    const optCount = target.env.p.frame.options.length;
    if (rec.env.p.option < 0 || rec.env.p.option >= optCount) continue;
    if (!votesByPoll.has(target.hash)) votesByPoll.set(target.hash, new Map());
    votesByPoll.get(target.hash).set(rec.env.did, rec.env.p.option);
  }

  // Build normalized cast objects (signed + external unsigned)
  const castsById = new Map();
  const repliesByParent = new Map();

  for (const rec of rawCasts.values()) {
    if (deleted.has(rec.hash)) continue;
    const did = rec.env.did;
    const prof = profiles.get(did);
    if (prof) prof.castCount++;
    const audit = audits.get(did);
    const parent = rec.env.p.parent ? normalizeTargetRef(rec.env.p.parent) : null;
    const channel = rec.env.p.channel || "/office";

    let poll = null;
    if (rec.env.p.frame?.kind === "poll") {
      const counts = new Array(rec.env.p.frame.options.length).fill(0);
      const voters = votesByPoll.get(rec.hash) || new Map();
      for (const opt of voters.values()) counts[opt]++;
      poll = {
        question: rec.env.p.frame.question,
        options: rec.env.p.frame.options,
        counts,
        total: voters.size,
        voters,
      };
    }

    const castObj = {
      id: rec.hash,
      hash: rec.hash,
      signed: true,
      sample: rec.sample,
      localOnly: rec.localOnly,
      source: rec.source,
      room: rec.room,
      loomId: rec.loomId,
      loomUrl: rec.loomUrl,
      did,
      author: prof?.name || rec.env.p.name || shortDid(did),
      handle: prof?.handle || null,
      role: rec.env.p.role || prof?.role || "human",
      seq: rec.env.seq,
      prev: rec.env.prev,
      chainStatus: audit?.recordStatus.get(rec.hash) || "intact",
      at: rec.env.at * 1000,
      text: rec.env.p.text,
      channel,
      parent,
      quote: rec.env.p.quote || null,
      frame: rec.env.p.frame || null,
      poll,
      likes: likesByTarget.get(rec.hash)?.size || 0,
      likedBy: likesByTarget.get(rec.hash) || new Set(),
      recasts: recastsByTarget.get(rec.hash)?.size || 0,
      recastBy: recastsByTarget.get(rec.hash) || new Set(),
      replyCount: 0,
      token: rec.token,
      env: rec.env,
      sig: rec.sig,
    };

    castsById.set(castObj.id, castObj);
    if (parent) {
      if (!repliesByParent.has(parent)) repliesByParent.set(parent, []);
      repliesByParent.get(parent).push(castObj);
    }
  }

  // Merge external unsigned items (Loom rooms, Shortwave, Wire, Paper Chain)
  let unsignedCount = 0;
  for (const ext of externalItems) {
    if (!ext || !ext.id || castsById.has(ext.id)) continue;
    unsignedCount++;
    const parent = ext.parent ? normalizeTargetRef(ext.parent) : null;
    const castObj = {
      id: ext.id,
      hash: ext.hash || null,
      signed: false,
      sample: false,
      localOnly: false,
      source: ext.source || "loom",
      room: ext.room || null,
      loomId: ext.loomId || null,
      loomUrl: safeHttpsUrl(ext.loomUrl) || null,
      did: ext.did || null,
      author: cleanLine(ext.author || "somebody", 48),
      handle: ext.handle || null,
      role: ext.role || "human",
      seq: ext.seq || null,
      prev: ext.prev || null,
      chainStatus: ext.chainStatus || null,
      at: Number.isFinite(ext.at) ? ext.at : Date.now(),
      text: cleanMultiline(ext.text || "", 1200),
      channel: ext.channel || "/office",
      parent,
      quote: null,
      frame: ext.frame || null,
      poll: null,
      image: safeMediaUrl(ext.image) || null,
      imageAlt: cleanLine(ext.imageAlt || "", 200),
      likes: likesByTarget.get(ext.id)?.size || 0,
      likedBy: likesByTarget.get(ext.id) || new Set(),
      recasts: recastsByTarget.get(ext.id)?.size || 0,
      recastBy: recastsByTarget.get(ext.id) || new Set(),
      replyCount: 0,
      token: null,
      env: null,
      sig: null,
    };
    castsById.set(castObj.id, castObj);
    if (parent) {
      if (!repliesByParent.has(parent)) repliesByParent.set(parent, []);
      repliesByParent.get(parent).push(castObj);
    }
  }

  // Attach reply counts & sorted replies
  for (const [parentId, list] of repliesByParent.entries()) {
    list.sort((a, b) => a.at - b.at);
    const parentCast = castsById.get(parentId);
    if (parentCast) parentCast.replyCount = list.length;
  }

  // Build sorted timeline (root casts + recasts)
  const timeline = [];
  for (const c of castsById.values()) {
    timeline.push({ kind: "cast", sortAt: c.at, cast: c });
  }
  for (const rc of recastEntries) {
    const targetCast = castsById.get(rc.target);
    if (!targetCast) continue;
    const byProf = profiles.get(rc.byDid);
    timeline.push({
      kind: "recast",
      sortAt: rc.at * 1000,
      cast: targetCast,
      recastByDid: rc.byDid,
      recastByName: byProf?.name || shortDid(rc.byDid),
      recastHash: rc.hash,
    });
  }
  timeline.sort((a, b) => b.sortAt - a.sortAt);

  // Channel counts
  const channelCounts = new Map();
  for (const ch of CHANNELS) channelCounts.set(ch.id, 0);
  for (const c of castsById.values()) {
    channelCounts.set(c.channel, (channelCounts.get(c.channel) || 0) + 1);
  }

  let brokenChains = 0;
  for (const a of audits.values()) {
    if (a.status === "broken" || a.status === "fork") brokenChains++;
  }

  return {
    casts: castsById,
    replies: repliesByParent,
    timeline,
    profiles,
    following: followingByDid,
    followers: followersByDid,
    channelFollowers,
    channelCounts,
    audits,
    verified,
    stats: {
      signedEnvelopes: verified.length,
      rejectedEnvelopes: rejectedCount,
      verifiedAuthors: audits.size,
      signedCasts: [...castsById.values()].filter((c) => c.signed).length,
      unsignedItems: unsignedCount,
      totalItems: castsById.size,
      activePolls: [...castsById.values()].filter((c) => c.poll).length,
      followEdges: [...followLww.values()].filter((r) => r.env.t === "follow").length,
      brokenChains,
    },
  };
}

/* ---- Portable Social Graph Export / Import (never includes private keys!) ---- */
export function exportBundle(verifiedRecords, { authorDid = null } = {}) {
  const list = authorDid
    ? verifiedRecords.filter((r) => r.env.did === authorDid)
    : verifiedRecords;
  return {
    schema: BUNDLE_SCHEMA,
    protocol: SCHEMA,
    exportedAt: new Date().toISOString(),
    author: authorDid || null,
    count: list.length,
    records: list
      .slice()
      .sort((a, b) => a.env.at - b.env.at || a.env.seq - b.env.seq)
      .map((r) => ({
        hash: r.hash,
        room: r.room || PRIMARY_ROOM,
        token: r.token,
      })),
  };
}

export async function verifyBundle(raw) {
  let obj;
  try {
    obj = typeof raw === "string" ? JSON.parse(raw) : raw;
  } catch {
    return { ok: false, error: "invalid-json", valid: [], invalid: 0 };
  }
  if (!obj || obj.schema !== BUNDLE_SCHEMA || !Array.isArray(obj.records)) {
    return { ok: false, error: "not-an-officecast-bundle", valid: [], invalid: 0 };
  }
  const valid = [];
  let invalid = 0;
  for (const item of obj.records.slice(0, 2000)) {
    const v = await verifyToken(item?.token);
    if (v.ok) valid.push({ ...v, room: typeof item.room === "string" ? item.room : PRIMARY_ROOM });
    else invalid++;
  }
  return { ok: true, valid, invalid, audits: auditAuthorChains(valid) };
}

export function nextChainCursor(hub, did) {
  const audit = hub?.audits?.get(did);
  if (!audit || !audit.height) return { seq: 1, prev: "genesis" };
  return { seq: audit.height + 1, prev: audit.headHash };
}

export function yardUrl(tx) {
  if (!HEX64_RE.test(tx || "")) return "https://pointcast.xyz/chain/yard/";
  return `https://pointcast.xyz/chain/yard/?api=${DEVNET_API}&genesis=${DEVNET_GENESIS}&verifier=/chain/yard/verifier&tx=${tx}`;
}
