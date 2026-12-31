/* Office Cast · Solana CONFETTI Holder Gate, World 2027 Clock & Confetti Research Deck · CC0
   Pure ESM: zero DOM access, runs identically in browsers (WebCrypto) and Node >= 20.
   - Verifies live Solana CONFETTI balance (FGynw1VXDf27jfNoFsR3KWf5Vrc8psYFNrvETb8F7GpR)
     via Jupiter Ultra holdings with Solana JSON-RPC getTokenAccountsByOwner fallback.
   - Verifies wallet ownership cryptographically via Ed25519 signMessage (zero transactions, zero custody),
     supporting both the visitor's built-in Office Cast Auth Solana wallet AND Phantom/Backpack/Solflare.
   - Honors Office Noun's UK & mainland China clock guardrail on coin acquisition links. */

import { b64u, cleanLine, un58 } from "./protocol.js";

export const CONFETTI_MINT = "FGynw1VXDf27jfNoFsR3KWf5Vrc8psYFNrvETb8F7GpR";
export const OFFICE_NOUN_MINT = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu";
export const CONFETTI_MIN_BALANCE = 1;
export const CONFETTI_DECIMALS = 6;

export const JUP_API = "https://lite-api.jup.ag";
export const SOLANA_RPC = "https://solana-rpc.publicnode.com";
export const VAULT_CHALLENGE_HEAD = "office-cast confetti vault 1";

export const SPL_TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
export const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
export const ATA_PROGRAM = "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL";

const ED_PRIME = 2n ** 255n - 19n;
const ED_TWIST = 37095705934669439343138083508754565189542113879843219016388785533085940283555n;
const LETTERS = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

export const SOL_ADDR_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const AWAY_RE = /^(Europe\/(London|Belfast|Jersey|Guernsey|Isle_of_Man)|GB|GB-Eire|Asia\/(Shanghai|Urumqi|Chongqing|Chungking|Harbin|Kashgar)|PRC)$/;
const TIMEOUT_MS = 9000;
const enc = new TextEncoder();

export const OPEN_GAMES = Object.freeze(["sweep", "midnights"]);
export const VAULT_GAMES = Object.freeze(["cannon", "crew-shift"]);
export const ALL_GAMES = Object.freeze([...OPEN_GAMES, ...VAULT_GAMES]);

export const isVaultGame = (id) => VAULT_GAMES.includes(id);
export const isSolanaAddress = (addr) => typeof addr === "string" && SOL_ADDR_RE.test(addr) && un58(addr).length === 32;
export const away = (zone) => AWAY_RE.test(String(zone || ""));

/* Holder badge flavor (strictly playful labels, never financial promises) */
export function confettiTier(balance) {
  const n = Number(balance) || 0;
  if (n >= 1_000_000) return { id: "times-square", label: "Times Square Crew", min: 1_000_000 };
  if (n >= 100_000) return { id: "parade", label: "Parade Box", min: 100_000 };
  if (n >= 2027) return { id: "curb-bag", label: "2027 Curb Bag", min: 2027 };
  if (n >= CONFETTI_MIN_BALANCE) return { id: "pocket", label: "Confetti Holder", min: CONFETTI_MIN_BALANCE };
  return { id: "none", label: "No Confetti yet", min: 0 };
}

export function formatConfettiAmount(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return "0";
  if (v >= 100) return Math.floor(v).toLocaleString("en-US");
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/* ---- 1. Read-only Solana CONFETTI Balance Lookup ---- */
export function parseJupiterConfetti(data, mint = CONFETTI_MINT) {
  if (!data || typeof data !== "object") return null;
  const accounts = data.tokens?.[mint];
  if (!Array.isArray(accounts)) return { balance: 0, raw: "0", accounts: 0 };
  let totalUi = 0;
  let totalRaw = 0n;
  for (const acc of accounts) {
    if (!acc || typeof acc !== "object") continue;
    const ui = Number(acc.uiAmount);
    if (Number.isFinite(ui) && ui > 0) totalUi += ui;
    if (typeof acc.amount === "string" && /^\d+$/.test(acc.amount)) totalRaw += BigInt(acc.amount);
  }
  return { balance: totalUi, raw: totalRaw.toString(), accounts: accounts.length };
}

function b58encode(bytes) {
  let n = 0n;
  let s = "";
  for (const x of bytes) n = n * 256n + BigInt(x);
  for (; n > 0n; n /= 58n) s = LETTERS[Number(n % 58n)] + s;
  for (const x of bytes) {
    if (x) break;
    s = "1" + s;
  }
  return s;
}

function b58decode32(str) {
  const arr = un58(str);
  if (arr.length !== 32) throw new Error("bad-32-byte-key");
  return Uint8Array.from(arr);
}

function modP(n) {
  return ((n % ED_PRIME) + ED_PRIME) % ED_PRIME;
}

function powP(base, exp) {
  let out = 1n;
  for (let b = modP(base), e = exp; e > 0n; e >>= 1n) {
    if (e & 1n) out = modP(out * b);
    b = modP(b * b);
  }
  return out;
}

/* Ed25519 curve check matching public/market/floor/numbers.js for Solana PDA derivation */
function isOnEd25519Curve(bytes32) {
  let y = 0n;
  for (let i = 31; i >= 0; i--) {
    y = y * 256n + BigInt(i === 31 ? bytes32[i] & 127 : bytes32[i]);
  }
  const yy = modP(y * y);
  return powP((yy - 1n) * (ED_TWIST * yy + 1n), (ED_PRIME - 1n) / 2n) <= 1n;
}

export async function deriveAta(wallet, mint = CONFETTI_MINT, tokenProgram = SPL_TOKEN_PROGRAM) {
  const seeds = [b58decode32(wallet), b58decode32(tokenProgram), b58decode32(mint)];
  const prog = b58decode32(ATA_PROGRAM);
  const tail = enc.encode("ProgramDerivedAddress");
  for (let bump = 255; bump >= 0; bump--) {
    const buf = Uint8Array.from([...seeds[0], ...seeds[1], ...seeds[2], bump, ...prog, ...tail]);
    const digest = new Uint8Array(await globalThis.crypto.subtle.digest("SHA-256", buf));
    if (!isOnEd25519Curve(digest)) return b58encode(digest);
  }
  throw new Error("pda-not-found");
}

function decodeBase64(b64) {
  try {
    const bin = atob(String(b64 || ""));
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return new Uint8Array(0);
  }
}

/* Parse non-indexed getMultipleAccounts response for derived SPL Token + Token-2022 ATAs */
export function parseAtaAccounts(result, { wallet, mint = CONFETTI_MINT, decimals = CONFETTI_DECIMALS } = {}) {
  const rows = result?.value;
  if (!Array.isArray(rows)) return null;
  let totalRaw = 0n;
  let accounts = 0;
  for (const acc of rows) {
    if (!acc || !acc.data) continue;
    const raw = decodeBase64(Array.isArray(acc.data) ? acc.data[0] : acc.data);
    if (raw.length < 72) continue;
    const accMint = b58encode(raw.subarray(0, 32));
    const accOwner = b58encode(raw.subarray(32, 64));
    if (mint && accMint !== mint) continue;
    if (wallet && accOwner !== wallet) continue;
    const amt = new DataView(raw.buffer, raw.byteOffset, raw.byteLength).getBigUint64(64, true);
    totalRaw += amt;
    accounts++;
  }
  const balance = Number(totalRaw) / 10 ** decimals;
  return { balance, raw: totalRaw.toString(), accounts };
}

export async function fetchConfettiBalance(wallet, { fetchImpl = globalThis.fetch, mint = CONFETTI_MINT } = {}) {
  if (!isSolanaAddress(wallet)) throw new Error("bad-solana-address");

  // Primary: Jupiter Ultra holdings (fast, CORS-open on officenoun.xyz, checks SPL Token & Token-2022)
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetchImpl(`${JUP_API}/ultra/v1/holdings/${encodeURIComponent(wallet)}`, {
        credentials: "omit",
        cache: "no-store",
        headers: { accept: "application/json" },
        signal: ctrl.signal,
      });
      if (res.ok) {
        const parsed = parseJupiterConfetti(await res.json(), mint);
        if (parsed) {
          return {
            ok: true,
            source: "jupiter",
            wallet,
            mint,
            ...parsed,
            eligible: parsed.balance >= CONFETTI_MIN_BALANCE,
            tier: confettiTier(parsed.balance),
            checkedAt: new Date().toISOString(),
          };
        }
      }
    } finally {
      clearTimeout(timer);
    }
  } catch {
    /* fall through to non-indexed Solana RPC ATA lookup */
  }

  // Fallback: non-indexed getMultipleAccounts on derived SPL Token & Token-2022 ATAs
  // (solana-rpc.publicnode.com permits getMultipleAccounts free with no token, while rejecting indexed calls)
  const [splAta, tok22Ata] = await Promise.all([
    deriveAta(wallet, mint, SPL_TOKEN_PROGRAM),
    deriveAta(wallet, mint, TOKEN_2022_PROGRAM),
  ]);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetchImpl(SOLANA_RPC, {
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "getMultipleAccounts",
        params: [[splAta, tok22Ata], { encoding: "base64", dataSlice: { offset: 0, length: 72 }, commitment: "confirmed" }],
      }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`rpc-http-${res.status}`);
    const body = await res.json();
    if (body?.error) throw new Error(body.error.message || "rpc-error");
    const parsed = parseAtaAccounts(body?.result, { wallet, mint });
    if (!parsed) throw new Error("rpc-bad-shape");
    return {
      ok: true,
      source: "solana-rpc",
      wallet,
      mint,
      ...parsed,
      eligible: parsed.balance >= CONFETTI_MIN_BALANCE,
      tier: confettiTier(parsed.balance),
      checkedAt: new Date().toISOString(),
    };
  } finally {
    clearTimeout(timer);
  }
}

/* ---- 2. Cryptographic Wallet Ownership Challenge (signMessage only, zero transactions) ---- */
export function buildVaultChallenge(wallet, nonce, isoTime = new Date().toISOString(), mint = CONFETTI_MINT) {
  return [
    VAULT_CHALLENGE_HEAD,
    "Checking Confetti on Solana to open the holder games. Costs nothing and moves nothing.",
    `wallet: ${wallet}`,
    `mint: ${mint}`,
    `nonce: ${nonce}`,
    `time: ${isoTime}`,
  ].join("\n");
}

export async function verifyVaultSignature(wallet, challenge, sigBytes) {
  if (!isSolanaAddress(wallet) || typeof challenge !== "string") return false;
  const sig = sigBytes instanceof Uint8Array ? sigBytes : new Uint8Array(sigBytes || []);
  if (sig.length !== 64) return false;
  const pubRaw = Uint8Array.from(un58(wallet));
  if (pubRaw.length !== 32) return false;
  try {
    const key = await globalThis.crypto.subtle.importKey("raw", pubRaw, { name: "Ed25519" }, false, ["verify"]);
    return await globalThis.crypto.subtle.verify("Ed25519", key, sig, enc.encode(challenge));
  } catch {
    return false;
  }
}

/* Verify using the visitor's built-in Office Cast Auth Solana wallet */
export async function verifyPocketWalletHolder(authBundle, { fetchImpl = globalThis.fetch } = {}) {
  const sol = authBundle?.wallets?.solana;
  if (!sol?.address || !sol?.key) throw new Error("no-pocket-wallet");
  const nonce = b64u(globalThis.crypto.getRandomValues(new Uint8Array(12)));
  const time = new Date().toISOString();
  const challenge = buildVaultChallenge(sol.address, nonce, time);
  const sig = new Uint8Array(await globalThis.crypto.subtle.sign("Ed25519", sol.key, enc.encode(challenge)));
  const validSig = await verifyVaultSignature(sol.address, challenge, sig);
  if (!validSig) throw new Error("sig-failed");
  const bal = await fetchConfettiBalance(sol.address, { fetchImpl });
  return {
    ...bal,
    kind: "pocket",
    sigVerified: true,
    nonce,
    challenge,
    sig: b64u(sig),
  };
}

/* Detect injected Solana wallet provider (Phantom, Backpack, Solflare, etc.) */
export function detectSolanaProvider(win = globalThis.window) {
  if (!win) return null;
  const list = [
    { name: "Phantom", provider: win.phantom?.solana },
    { name: "Backpack", provider: win.backpack },
    { name: "Solflare", provider: win.solflare },
    { name: "Solana Wallet", provider: win.solana },
  ];
  return list.find((x) => typeof x.provider?.connect === "function" && typeof x.provider?.signMessage === "function") || null;
}

/* Verify using an external browser Solana wallet via free signMessage (never sends a tx) */
export async function verifyExternalWalletHolder(provider, { fetchImpl = globalThis.fetch } = {}) {
  if (!provider || typeof provider.connect !== "function" || typeof provider.signMessage !== "function") {
    throw new Error("no-wallet-provider");
  }
  const connected = await provider.connect();
  const wallet = String(connected?.publicKey?.toBase58?.() || connected?.publicKey || provider.publicKey?.toBase58?.() || provider.publicKey || "");
  if (!isSolanaAddress(wallet)) throw new Error("bad-wallet-pubkey");

  const nonce = b64u(globalThis.crypto.getRandomValues(new Uint8Array(12)));
  const time = new Date().toISOString();
  const challenge = buildVaultChallenge(wallet, nonce, time);
  const signed = await provider.signMessage(enc.encode(challenge), "utf8");
  const sigBytes = signed?.signature instanceof Uint8Array
    ? signed.signature
    : signed instanceof Uint8Array
      ? signed
      : new Uint8Array(signed?.signature || signed || []);

  const validSig = await verifyVaultSignature(wallet, challenge, sigBytes);
  if (!validSig) throw new Error("bad-wallet-signature");

  const bal = await fetchConfettiBalance(wallet, { fetchImpl });
  return {
    ...bal,
    kind: "external",
    sigVerified: true,
    nonce,
    challenge,
    sig: b64u(sigBytes),
  };
}

/* ---- 3. New Year's 2027 World Clock (uses /2027/world.json) ---- */
export function worldMidnightStatus(world, nowMs = Date.now()) {
  const zones = Array.isArray(world?.zones) ? world.zones : [];
  if (!zones.length) {
    return {
      pctIn2027: 0,
      zonesCrossed: 0,
      totalZones: 37,
      latest: null,
      next: null,
      allIn2027: false,
      beforeFirst: true,
    };
  }
  let latest = null;
  let next = null;
  let crossed = 0;
  for (const z of zones) {
    const atMs = Date.parse(z.at);
    if (!Number.isFinite(atMs)) continue;
    if (atMs <= nowMs) {
      crossed++;
      latest = { ...z, atMs };
    } else if (!next) {
      next = { ...z, atMs, waitMs: atMs - nowMs };
    }
  }
  const pctIn2027 = latest ? Math.min(100, Math.max(0, Number(latest.sofar) || 0)) : 0;
  return {
    pctIn2027,
    zonesCrossed: crossed,
    totalZones: zones.length,
    latest,
    next,
    allIn2027: crossed >= zones.length,
    beforeFirst: crossed === 0,
  };
}

export function formatCountdown(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${String(m).padStart(2, "0")}m ${String(sec).padStart(2, "0")}s`;
  return `${m}m ${String(sec).padStart(2, "0")}s`;
}

/* ---- 4. Double-Sourced Confetti Research & Crew Trivia Deck ---- */
export const CONFETTI_RESEARCH = Object.freeze([
  {
    id: "milan-1875",
    year: "1875",
    tag: "origin",
    title: "Silkworm trays in Milan",
    fact: "Paper confetti started in Milan in 1875 when businessman Enrico Mangili sold leftover paper circles punched out of perforated sheets used as bedding in silkworm breeding trays.",
    crewNote: "Crew #3 (Pillow): “confetti is what fell out of a silkworm’s bed.”",
    question: "Where did the first colored paper confetti come from in Milan in 1875?",
    options: ["Perforated silkworm trays", "Newspaper printing presses", "Opera ticket stubs"],
    answer: 0,
  },
  {
    id: "paris-1885",
    year: "1885",
    tag: "ban",
    title: "Before paper, it was plaster",
    fact: "Before paper caught on, Carnival crowds threw hard plaster pellets called confetti—so painful that Paris banned plaster confetti and switched to paper for New Year's Eve.",
    crewNote: "Crew #8 (Cheese): “paris has done this on new year’s eve since 1885.”",
    question: "Why did Paris ban the original confetti before paper took over?",
    options: ["It was made of hard plaster", "It clogged the Seine", "It stained silk hats"],
    answer: 0,
  },
  {
    id: "ticker-1886",
    year: "1886",
    tag: "office",
    title: "Ticker tape, then the hole punch",
    fact: "New York's first spontaneous ticker-tape parade celebrated the Statue of Liberty on Oct 28, 1886. Just 17 days later (Nov 14, 1886), Friedrich Soennecken patented the office hole punch.",
    crewNote: "Crew #13 (Drill): “1886: the first ticker tape parade. 17 days later: the hole punch.”",
    question: "What office tool was patented 17 days after the first 1886 ticker-tape parade?",
    options: ["The hole punch", "The stapler", "The paper shredder"],
    answer: 0,
  },
  {
    id: "lautrec-1894",
    year: "1894",
    tag: "art",
    title: "Toulouse-Lautrec’s London poster",
    fact: "Henri de Toulouse-Lautrec illustrated his famous 'Confetti' lithograph in 1894 for J. & E. Bella, a London paper manufacturer. A public-domain print lives at the Met (#334252) and leaks on /confetti/.",
    crewNote: "Featured on officenoun.xyz/confetti/",
    question: "Who drew the 1894 London 'Confetti' poster displayed at the Met and on /confetti/?",
    options: ["Henri de Toulouse-Lautrec", "Alphonse Mucha", "Jules Chéret"],
    answer: 0,
  },
  {
    id: "italy-almonds",
    year: "classic",
    tag: "word",
    title: "In Italy, confetti are sugar-coated almonds",
    fact: "In Italian, 'confetti' still means sugar-coated almonds handed out at weddings—paper confetti is called 'coriandoli' (originally coriander seeds dipped in sugar).",
    crewNote: "Crew #6 (Peanut): “in italy, confetti’s an almond. i’m a peanut.”",
    question: "In Italy today, what does the word 'confetti' usually mean?",
    options: ["Sugar-coated almonds", "Paper streamers", "New Year fireworks"],
    answer: 0,
  },
  {
    id: "nyc-1945",
    year: "1945",
    tag: "sweep",
    title: "3,000 street sweepers all night",
    fact: "In 1945, 3,000 street sweepers worked through the night to clear New York's celebration paper—and then morning arrived.",
    crewNote: "Crew #4 (Moon): “3,000 people swept new york all night. then it was morning.”",
    question: "About how many street sweepers worked through the night in New York in 1945?",
    options: ["3,000", "300", "30,000"],
    answer: 0,
  },
  {
    id: "times-square-2024",
    year: "2024",
    tag: "sweep",
    title: "187 DSNY workers & 100,000 lbs",
    fact: "On the morning of January 1, 2024, 187 New York City sanitation workers cleared ~100,000 pounds of confetti, party hats, and debris from Times Square before breakfast.",
    crewNote: "The Noun with the trash-can head sweeps in their honor.",
    question: "How many NYC sanitation workers cleared ~100,000 lbs from Times Square on Jan 1, 2024?",
    options: ["187 workers", "42 workers", "950 workers"],
    answer: 0,
  },
  {
    id: "chad-name",
    year: "office",
    tag: "word",
    title: "The punched-out bit is called a chad",
    fact: "That tiny round disc falling out of a hole punch or punch card has a real technical name: a chad—the office's own accidental confetti.",
    crewNote: "Crew #14 (Doughnut): “the bit that falls out has a name. it’s a chad.”",
    question: "What is the real name of the tiny paper circle punched out by a hole punch?",
    options: ["A chad", "A nib", "A serif"],
    answer: 0,
  },
  {
    id: "madrid-grapes",
    year: "tradition",
    tag: "2027",
    title: "Twelve grapes at midnight",
    fact: "In Spain, people eat twelve grapes—las doce uvas de la suerte—one for each bell chime at midnight to welcome the new year.",
    crewNote: "Crew #9 (Blueberry): “twelve grapes, one for each bong. i’m filling in.”",
    question: "How many grapes do people eat at midnight in Spain's New Year's tradition?",
    options: ["12 grapes", "7 grapes", "24 grapes"],
    answer: 0,
  },
  {
    id: "billion-years",
    year: "math",
    tag: "crew",
    title: "One billion pieces = 31.7 years",
    fact: "Confetti has 1,000,000,000 pieces—one each for a billion people. Counting them one per second without sleeping takes more than 31 years.",
    crewNote: "Crew #16 (Calculator): “counting to a billion takes 31 years. one.”",
    question: "Roughly how long does counting to 1 billion take at one piece per second?",
    options: ["About 31 years", "About 3 years", "About 310 days"],
    answer: 0,
  },
  {
    id: "confetti-vs-glitter",
    year: "rule",
    tag: "craft",
    title: "Paper confetti leaves; glitter stays forever",
    fact: "Biodegradable tissue paper flutters slowly because of drag and dissolves in rain, while plastic micro-glitter moves into your rug and stays until March (or forever).",
    crewNote: "Crew #18 (Unicorn): “confetti leaves. glitter moves in.”",
    question: "According to Confetti Crew #18, what happens when you invite glitter?",
    options: ["Glitter moves in", "Glitter floats away", "Glitter counts itself"],
    answer: 0,
  },
  {
    id: "losing-team-box",
    year: "sports",
    tag: "vault",
    title: "The losing team’s confetti stays boxed",
    fact: "Championship stadiums stage two giant ceiling boxes of team-colored confetti—around 300 pounds each. The losing team's box never drops.",
    crewNote: "Crew #22 (Box): “the losing team’s confetti never leaves the box. next year.”",
    question: "What happens to the losing team's 300-lb box of championship confetti?",
    options: ["It stays in the box", "It gets dyed white", "It drops at halftime"],
    answer: 0,
  },
]);

export function sanitizeHolderSummary(state) {
  if (!state || !state.sigVerified || !state.eligible) return null;
  return {
    wallet: state.wallet,
    balance: state.balance,
    tier: cleanLine(state.tier?.label || "Confetti Holder", 32),
  };
}
