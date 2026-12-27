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
// Dream Street by Meganeko1991 is 52 shops that stand next to each other, so it gets a page of its own (/dream-street/).
// Without this, each shop would get a frame here and a line in the Discord. These are in street order, 1 to 52.
export const STREET = "551609 553571 558775 567848 579195 589408 594490 601578 619560 628463 636425 644246 651806 659458 671987 679702 685899 692102 697354 706663 712384 716667 720613 725284 727996 734529 736984 740607 743423 746009 749046 749952 751700 754954 756917 759768 762058 764122 766223 768376 770808 773275 775737 777840 780040 781991 785055 786813 788585 790352 793370 795507".split(" ").map((t) => `KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton/${t}`);
const ON_THE_STREET = new Set(STREET);
// Ours, and staying in the drawer. These are never hung and never announced, here or in the Discord.
// Something that's meant for the drawer goes in here before it's bought, because the wall hangs what it finds.
export const DRAWER = new Set(["KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton/883009", "KT1T1nFpCnX5aMfNcLXWmg2c1RXr3yzzDfg9/1177"]);
// collections whose profile doesn't carry the artist's name
const KNOWN = {
  KT1QqTVamPvqEHMCKkzvYN8mxsxCCYjQKsdD: "lucas",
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

/* objkt's picture server only answers objkt: a page on any other site gets nothing back, though it all looks fine on localhost.
   so a picture we don't have a copy of comes from where its artist put it, on IPFS, through whichever of these doors is open */
const DOORS = ["https://ipfs.filebase.io/ipfs/", "https://ipfs.fileship.xyz/", "https://gateway.pinata.cloud/ipfs/"];
const CIRCLE = "QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc"; // the grey circle every old Hic et Nunc token has for a thumbnail
/** Where its pictures are, best first. */
export const paths = (...uris) => [...new Set(uris.map((u) => /^ipfs:\/\/([A-Za-z0-9]{40,100})(\/[^?#]*)?(?:[?#].*)?$/.exec(u ?? "")).filter((m) => m && m[1] !== CIRCLE).map((m) => m[1] + encodeURI(m[2] ?? "")))];
/** Puts the first one that answers in an <img>. It says true when it's there, and false when nobody had it. */
export const fetchInto = (img, list, wait = 15000) => new Promise((done) => {
  const all = (list ?? []).flatMap((p) => DOORS.map((d) => d + p)); let i = 0, late;
  const end = (ok) => { clearTimeout(late); img.onload = img.onerror = null; done(ok); }, next = () => { clearTimeout(late); if (i >= all.length) { end(false); return; } late = setTimeout(next, wait); img.src = all[i++]; };
  img.onload = () => end(true); img.onerror = next; next();
});

/** One row from objkt, as a piece, or null if it's ours or it isn't a picture we can name. */
export function pieceOf(row) {
  const token = row?.token;
  const c = token?.fa_contract, t = String(token?.token_id ?? "");
  if (!ADDRESS.test(c ?? "") || !/^\d{1,80}$/.test(t)) return null;
  if (OURS.has(c) || OURS_TOKENS.has(`${c}/${t}`) || ON_THE_STREET.has(`${c}/${t}`) || DRAWER.has(`${c}/${t}`)) return null;
  const makers = token.creators ?? [];
  if (makers.some((m) => OFFICE.includes(m.creator_address))) return null;
  const by = KNOWN[c] ?? makers.map((m) => plain(m.holder?.alias, 60)).filter(Boolean).slice(0, 3).join(" and ");
  return { c, t, name: plain(token.name, 90) || "untitled", by, at: String(row.last_incremented_at ?? "").slice(0, 10), pics: paths(token.display_uri, token.thumbnail_uri) };
}

const QUERY = `query($w:[String!]!,$after:timestamptz!){token_holder(where:{holder_address:{_in:$w},quantity:{_gt:"0"},last_incremented_at:{_gt:$after}},order_by:{last_incremented_at:desc},limit:500){last_incremented_at token{name fa_contract token_id display_uri thumbnail_uri creators{creator_address holder{alias}}}}}`;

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
