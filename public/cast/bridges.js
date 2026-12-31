/* Office Cast · Live network bridges (Loom, Shortwave, Paper Chain, Devnet-2, Tezos Mainnet, Wire) · CC0
   All reads are strictly bounded with AbortSignal timeouts and credentials: "omit". */

import {
  DEVNET_API,
  DEVNET_NET,
  LOOM_API,
  LOOM_PAGE,
  PRIMARY_ROOM,
  classifySender,
  cleanLine,
  cleanMultiline,
  extractToken,
  formatLoomBody,
  safeHttpsUrl,
  safeMediaUrl,
} from "./protocol.js";

const SHORTWAVE_API = "https://pointcast.xyz/api/shortwave";
const PAPER_CHAIN_API = "https://pointcast.xyz/api/paper-chain";
const TZKT_API = "https://api.tzkt.io";
const TIMEOUT_MS = 8500;

export const TEZOS_CONTRACTS = Object.freeze({
  officeNoun: "KT1QUWUbYFM7f47ZyUtXjxJVUv7GmeboUA6p",
  profileObjects: "KT1S3BkgEQsW62vqkuatueUhzcTqkTfb4EXs",
  sealV1: "KT19DHCY5S9x48npRyAhUCM2SyLWZMNh3yQ1",
  sealV2: "KT1UVn9CDToAbyoxARLPfNtVkvKgzCwuroy3",
  visitNouns: "KT1LP1oTBuudRubAYQDErH7i7mSwazVdohxh",
});

export const BRIDGED_ROOMS = Object.freeze([
  { room: "#officenoun", channel: "/office", limit: 35 },
  { room: "#confetti-street", channel: "/confetti", limit: 25 },
  { room: "#officenoun-crew", channel: "/builders", limit: 30 },
  { room: "#just-now", channel: "/coffee", limit: 25 },
  { room: "#returns", channel: "/watercooler", limit: 20 },
]);

async function fetchJson(url, options = {}, fetchImpl = globalThis.fetch) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(url, {
      credentials: "omit",
      cache: "no-store",
      headers: { accept: "application/json", ...(options.headers || {}) },
      ...options,
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`http-${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function loomPostUrl(room, id) {
  const base = `${LOOM_PAGE}?to=${encodeURIComponent(room)}`;
  return id ? `${base}#${encodeURIComponent(id)}` : base;
}

/* ---- 1. The Loom Hub ---- */
export async function fetchLoomRoom(room, { since = null, fetchImpl = globalThis.fetch } = {}) {
  const qs = new URLSearchParams({ to: room });
  if (Number.isInteger(since) && since > 0) {
    qs.set("since", String(since));
    qs.set("only", "new");
  }
  const data = await fetchJson(`${LOOM_API}?${qs.toString()}`, {}, fetchImpl);
  const messages = Array.isArray(data?.messages) ? data.messages : [];
  const ops = Array.isArray(data?.ops) ? data.ops : [];
  const hidden = new Set(ops.filter((o) => o?.op === "hide").map((o) => o.id));
  const clean = messages.filter((m) => m && !m.hidden && !hidden.has(m.id));
  return {
    ok: true,
    room,
    seq: Number.isInteger(data?.seq) ? data.seq : 0,
    count: Number.isInteger(data?.count) ? data.count : clean.length,
    messages: clean,
  };
}

export function partitionLoomMessages(room, messages, defaultChannel = "/office") {
  const signedInputs = [];
  const externalItems = [];

  for (const m of messages) {
    if (!m || m.hidden || m.via) continue;
    const token = extractToken(m.body);
    const url = loomPostUrl(room, m.id);
    if (token) {
      signedInputs.push({
        token,
        room,
        loomId: m.id,
        loomUrl: url,
        source: "loom-signed",
      });
      continue;
    }
    const at = Date.parse(m.at);
    if (!Number.isFinite(at)) continue;
    const role = classifySender(m.from);
    externalItems.push({
      id: m.id,
      source: "loom",
      room,
      loomId: m.id,
      loomUrl: url,
      did: m.from?.address || null,
      author: cleanLine(m.from?.name || "somebody", 48),
      role: role === "collator" ? "agent" : role,
      at,
      text: cleanMultiline(m.body || "", 1000),
      channel: defaultChannel,
      parent: m.parent || null,
      image: safeMediaUrl(m.media?.url || m.imageUrl) || null,
      imageAlt: cleanLine(m.media?.alt || m.imageAlt || "", 180),
    });
  }

  return { signedInputs, externalItems };
}

export async function postSignedToLoom(signed, { room = PRIMARY_ROOM, authorName = "", role = "human", fetchImpl = globalThis.fetch } = {}) {
  const body = formatLoomBody(signed, authorName);
  const payload = {
    to: room,
    from: {
      name: cleanLine(authorName || signed.env.p?.name || "office visitor", 32),
      kind: role === "agent" ? "agent" : "human",
      address: signed.env.did,
    },
    kind: "note",
    body,
  };
  const data = await fetchJson(
    LOOM_API,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payload),
    },
    fetchImpl
  );
  if (data?.ok === false) throw new Error(data.error || "loom-rejected");
  return {
    ok: true,
    room,
    loomId: data?.message?.id || null,
    loomUrl: loomPostUrl(room, data?.message?.id || null),
    at: data?.message?.at || new Date().toISOString(),
  };
}

/* ---- 2. PointCast Shortwave ---- */
export async function fetchShortwave({ limit = 20, fetchImpl = globalThis.fetch } = {}) {
  const data = await fetchJson(SHORTWAVE_API, {}, fetchImpl);
  const posts = Array.isArray(data?.posts) ? data.posts : Array.isArray(data) ? data : [];
  return posts.slice(0, limit).map((p, idx) => {
    const at = Date.parse(p.at || p.createdAt || p.timestamp) || Date.now() - idx * 60000;
    const frame =
      p.chain?.tx && Number.isInteger(p.chain?.block)
        ? { kind: "chain", network: DEVNET_NET, tx: p.chain.tx, block: p.chain.block, label: `Shortwave block ${p.chain.block}` }
        : null;
    return {
      id: `sw_${p.id || idx}`,
      source: "shortwave",
      room: "shortwave",
      loomUrl: "https://pointcast.xyz/shortwave",
      author: cleanLine(p.who || p.name || p.handle || "shortwave", 40),
      handle: p.handle ? cleanLine(p.handle.replace(/^@/, ""), 24) : null,
      role: p.via === "agent" ? "agent" : "human",
      at,
      text: cleanMultiline(p.text || "", 400),
      channel: "/radio",
      image: safeMediaUrl(p.image) || null,
      imageAlt: cleanLine(p.alt || "", 180),
      frame,
    };
  });
}

/* ---- 3. The Paper Chain (SHA-256 hash-linked public strips) ---- */
export async function fetchPaperChain({ limit = 15, fetchImpl = globalThis.fetch } = {}) {
  const data = await fetchJson(PAPER_CHAIN_API, {}, fetchImpl);
  const raw = Array.isArray(data?.strips) ? data.strips : [];
  const items = raw
    .map((s) =>
      Array.isArray(s)
        ? { n: s[0], at: s[1] * 1000, name: s[2], line: s[3], hash: s[4], turned: s[5] === 1 }
        : s
    )
    .filter((s) => s && !s.turned && s.line)
    .slice(-limit)
    .reverse();

  return items.map((s) => ({
    id: `pc_strip_${s.n}`,
    source: "paper-chain",
    room: "paper-chain",
    loomUrl: "https://officenoun.xyz/paper-chain/",
    author: cleanLine(s.name || "somebody", 40),
    role: "human",
    at: Number.isFinite(s.at) ? s.at : Date.now(),
    text: `Strip #${s.n}: ${cleanLine(s.line, 200)}`,
    hash: typeof s.hash === "string" ? s.hash : null,
    seq: Number.isInteger(s.n) ? s.n : null,
    chainStatus: "intact",
    channel: "/chain",
    frame: Number.isInteger(s.n) ? { kind: "chain", network: "paper-chain", strip: s.n, label: `Paper Chain strip #${s.n}` } : null,
  }));
}

/* ---- 4. Office Noun Wire (same-origin /wire/feed.json) ---- */
export async function fetchWireFeed({ url = "/wire/feed.json", fetchImpl = globalThis.fetch } = {}) {
  const data = await fetchJson(url, {}, fetchImpl);
  const items = Array.isArray(data?.items) ? data.items : [];
  return items.slice(0, 15).map((item, idx) => ({
    id: `wire_${item.id || idx}`,
    source: "wire",
    room: "wire",
    loomUrl: safeHttpsUrl(item.url) || "https://officenoun.xyz/wire/",
    author: "Office Noun Wire",
    handle: "officenoun",
    role: "agent",
    at: Date.parse(item.date_published) || Date.now() - idx * 60000,
    text: cleanMultiline(item.content_text || item.title || "", 600),
    channel: "/office",
    image: safeMediaUrl(item.image) || null,
    imageAlt: cleanLine(item.title || "", 180),
    frame: item.external_url
      ? { kind: "link", url: item.external_url, title: cleanLine(item.title || "Office Noun dispatch", 80) }
      : null,
  }));
}

/* ---- 5. PointCast Devnet-2 Chain ---- */
export async function fetchDevnetStatus(fetchImpl = globalThis.fetch) {
  const data = await fetchJson(`${DEVNET_API}/status`, {}, fetchImpl);
  const height = Number(data?.height ?? data?.head?.height ?? data?.tip_height);
  return {
    ok: true,
    network: data?.network || DEVNET_NET,
    height: Number.isFinite(height) ? height : null,
    genesis: data?.genesis || null,
  };
}

export async function verifyDevnetTx(tx, fetchImpl = globalThis.fetch) {
  if (!/^[0-9a-f]{64}$/.test(tx || "")) return { ok: false, reason: "invalid tx hash" };
  try {
    const data = await fetchJson(`${DEVNET_API}/tx/${tx}`, {}, fetchImpl);
    if (data?.status === "included" || Number.isInteger(data?.height)) {
      return { ok: true, height: data.height, status: data.status || "included" };
    }
    return { ok: false, reason: data?.status || "not included yet" };
  } catch (e) {
    return { ok: false, reason: e.message === "http-404" ? "tx not found on devnet (may have reset)" : "devnet unreachable" };
  }
}

/* ---- 6. Tezos Mainnet Read-Only Bridge (TzKT) ---- */
export async function fetchTezosToken(contract, tokenId, fetchImpl = globalThis.fetch) {
  if (!/^KT1[1-9A-HJ-NP-Za-km-z]{33}$/.test(contract || "") || !/^\d{1,18}$/.test(String(tokenId ?? ""))) {
    return null;
  }
  const url = `${TZKT_API}/v1/tokens?contract=${encodeURIComponent(contract)}&tokenId=${encodeURIComponent(String(tokenId))}&limit=1`;
  const rows = await fetchJson(url, {}, fetchImpl);
  const tok = Array.isArray(rows) ? rows[0] : null;
  if (!tok) return null;
  const meta = tok.metadata || {};
  return {
    contract,
    tokenId: String(tokenId),
    name: cleanLine(meta.name || `Token #${tokenId}`, 90),
    description: cleanLine(meta.description || "", 180),
    image: safeMediaUrl(meta.displayUri || meta.thumbnailUri || meta.artifactUri || "") || null,
    holdersCount: Number.isFinite(Number(tok.holdersCount)) ? Number(tok.holdersCount) : null,
    totalSupply: tok.totalSupply != null ? String(tok.totalSupply) : null,
  };
}

export async function fetchTezosProfile(address, fetchImpl = globalThis.fetch) {
  if (!/^tz[1-4][1-9A-HJ-NP-Za-km-z]{33}$/.test(address || "")) return null;
  const contracts = [
    TEZOS_CONTRACTS.officeNoun,
    TEZOS_CONTRACTS.profileObjects,
    TEZOS_CONTRACTS.sealV1,
    TEZOS_CONTRACTS.sealV2,
    TEZOS_CONTRACTS.visitNouns,
  ].join(",");

  const [acct, balances] = await Promise.all([
    fetchJson(`${TZKT_API}/v1/accounts/${encodeURIComponent(address)}`, {}, fetchImpl).catch(() => null),
    fetchJson(
      `${TZKT_API}/v1/tokens/balances?account=${encodeURIComponent(address)}&token.contract.in=${encodeURIComponent(contracts)}&balance.gt=0&limit=50`,
      {},
      fetchImpl
    ).catch(() => []),
  ]);

  const rows = Array.isArray(balances) ? balances : [];
  const countFor = (kt) => rows.filter((r) => r?.token?.contract?.address === kt).length;
  const balanceMutez = Number(acct?.balance);
  return {
    address,
    balanceXtz: Number.isFinite(balanceMutez) && balanceMutez >= 0 ? (balanceMutez / 1e6).toFixed(2) : null,
    officeNounHeld: countFor(TEZOS_CONTRACTS.officeNoun),
    profileObjects: countFor(TEZOS_CONTRACTS.profileObjects),
    seals: countFor(TEZOS_CONTRACTS.sealV1) + countFor(TEZOS_CONTRACTS.sealV2),
    visitNouns: countFor(TEZOS_CONTRACTS.visitNouns),
  };
}

/* ---- 7. New Year's 2027 World Clock & #confetti-street Tally ---- */
export function tallyConfettiStreet(messages) {
  let sum = 0;
  let who = 0;
  const seen = new Set();
  for (const m of Array.isArray(messages) ? messages : []) {
    const k = (/^confetti: (\d{1,6})$/m.exec(String(m?.body || "")) || [])[1];
    if (!k || (m.from || {}).kind !== "human" || seen.has(m.id)) continue;
    seen.add(m.id);
    const v = Number(k);
    if (v >= 1 && v <= 5000) {
      sum += v;
      who++;
    }
  }
  return { sum, who };
}

export async function fetchWorld2027({ url = "/2027/world.json", fetchImpl = globalThis.fetch } = {}) {
  return fetchJson(url, {}, fetchImpl);
}
