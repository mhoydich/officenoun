// What the office owns that other people made, read off the Tezos chain.
// The page uses it, and so does scripts/discord-chain.mjs. It only reads. Nothing here can spend anything.
export const OFFICE = ["tz1UWibBbQXvuSkThsLUGAaL4R5j7X3PSCKj", "tz1QUMmgeZiPqULEiWDzoW6nB3P58HPy5UoH"];
export const OBJKT = "https://data.objkt.com/v3/graphql";
export const TZKT = "https://api.tzkt.io/v1";

// ours, or not art: our own older collections, noun school, and the .tez name
const OURS = new Set([
  "KT1Tf6uETqyQGvhomgmycy5SLsiybQ5niiQ3", "KT1Qc77qoVQadgwCqrqscWsgQ75aa3Rt1MrP", "KT1LP1oTBuudRubAYQDErH7i7mSwazVdohxh", "KT1GBZmSxmnKJXGMdMLbugPfLyUPmuLSMwKS", "KT1NubZ97hC6Fb6ZasfMP4A1qtptxafe8CRW",
  "KT1QUWUbYFM7f47ZyUtXjxJVUv7GmeboUA6p", "KT1JmXsLWnLFWc2quAL3ju5wPup8yZxMMem5", "KT1Ukzf4NfxjotdzXBRUvC3qtC2jgT4H5cie"
]);
const OURS_TOKENS = new Set([
  "KT1XaCf6gkjFnKg3QmPfn6gep53moMvjkj1E/41360",
  "KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton/369537", "KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton/374125"
]);
// collections whose profile doesn't carry the artist's name
const KNOWN = {
  KT1QqTVamPvqEHMCKkzvYN8mxsxCCYjQKsdD: "Tezos Froggos",
  KT1Xphnv7A1sUgRwZsecmAGFWm7WNxJz76ax: "Tez Dozen",
  KT1HZVd9Cjc2CMe3sQvXgbxhpJkdena21pih: "John Karel"
};
const ADDRESS = /^KT1[1-9A-HJ-NP-Za-km-z]{33}$/;

export const picture = (c, t) => `https://assets.objkt.media/file/assets-003/${c}/${t}/thumb400`;
// a piece from Solana is written down by hand, with "solana" where the contract goes
export const link = (c, t) => c === "solana" ? `https://mallow.art/artwork/${t}` : `https://objkt.com/tokens/${c}/${t}`;
export const keyOf = (p) => `${p.c}/${p.t}`;

const plain = (s, max) => {
  const chars = [...String(s ?? "").normalize("NFC").replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu, " ").replace(/\s+/g, " ").trim()];
  return chars.length > max ? `${chars.slice(0, max - 1).join("").trimEnd()}…` : chars.join("");
};

/** One row from objkt, as a piece, or null if it's ours or it isn't a picture we can name. */
export function pieceOf(row) {
  const token = row?.token;
  const c = token?.fa_contract, t = String(token?.token_id ?? "");
  if (!ADDRESS.test(c ?? "") || !/^\d{1,80}$/.test(t)) return null;
  if (OURS.has(c) || OURS_TOKENS.has(`${c}/${t}`)) return null;
  const makers = token.creators ?? [];
  if (makers.some((m) => OFFICE.includes(m.creator_address))) return null;
  const by = KNOWN[c] ?? makers.map((m) => plain(m.holder?.alias, 60)).filter(Boolean).slice(0, 3).join(" and ");
  return { c, t, name: plain(token.name, 90) || "untitled", by, at: String(row.last_incremented_at ?? "").slice(0, 10) };
}

const QUERY = `query($w:[String!]!,$after:timestamptz!){token_holder(where:{holder_address:{_in:$w},quantity:{_gt:"0"},last_incremented_at:{_gt:$after}},order_by:{last_incremented_at:desc},limit:500){last_incremented_at token{name fa_contract token_id creators{creator_address holder{alias}}}}}`;

async function getJson(fetcher, url, options = {}) {
  const res = await fetcher(url, { ...options, signal: AbortSignal.timeout(12000) });
  if (!res.ok) throw new Error(`${new URL(url).hostname} said ${res.status}`);
  return res.json();
}

/** Everything other people made that reached the office after a day, newest first. */
export async function arrivals(fetcher, after) {
  const body = JSON.stringify({ query: QUERY, variables: { w: OFFICE, after } });
  const out = await getJson(fetcher, OBJKT, { method: "POST", headers: { "content-type": "application/json" }, body });
  if (!Array.isArray(out?.data?.token_holder)) throw new Error("objkt sent something else");
  const seen = new Set();
  return out.data.token_holder.map(pieceOf).filter((p) => p && !seen.has(keyOf(p)) && seen.add(keyOf(p)));
}

/** Did the office sign for it? Anybody can send anybody anything, so what turns up uninvited doesn't get hung. */
export async function signedFor(fetcher, { c, t }) {
  const moved = await getJson(fetcher, `${TZKT}/tokens/transfers?token.contract=${c}&token.tokenId=${t}&to.in=${OFFICE.join(",")}&sort.desc=id&limit=3`);
  for (const one of moved) {
    if (!one.transactionId) continue;
    const [tx] = await getJson(fetcher, `${TZKT}/operations/transactions?id=${one.transactionId}`);
    if (tx && OFFICE.includes((tx.initiator ?? tx.sender)?.address)) return true;
  }
  return false;
}
