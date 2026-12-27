// What the people on our walls have put out lately, straight off objkt. Only reads. Shared by /live/new/ and the live page.
import { OBJKT, OFFICE, paths } from "../../wall/chain.mjs";

const QUERY = `query($a:[String!]!,$s:timestamptz!){token(where:{creators:{creator_address:{_in:$a}},timestamp:{_gt:$s},flag:{_eq:"none"},supply:{_gt:"0"}},order_by:{timestamp:desc},limit:400){name timestamp mime supply fa_contract token_id thumbnail_uri display_uri content_rating tags{tag{name}} creators{creator_address}}}`;
const NOT_HERE = /^(nsfw|nude|nudes|nudity|nudeart|erotic|erotica|sexy|sex|porn|gore|adult|18\+)$/i;
const tidy = (s, max) => { const c = [...String(s ?? "").normalize("NFC").replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu, " ").replace(/\s+/g, " ").trim()]; return c.length > max ? `${c.slice(0, max - 1).join("").trimEnd()}…` : c.join(""); };

/** Rows from objkt, as cards: ours left out, grown-up ones left out, and nobody gets more than two. */
export function cards(rows, people, each = 2) {
  const home = new Map(people.flatMap((p, i) => p.w.map((w) => [w, i]))), count = {}, seen = new Set(), out = [];
  for (const r of rows ?? []) {
    const makers = (r.creators ?? []).map((c) => c.creator_address), i = home.get(makers.find((m) => home.has(m)));
    const name = tidy(r.name, 80), key = `${r.fa_contract}/${r.token_id}`;
    if (i === undefined || !people[i].name || !name || seen.has(key) || r.content_rating || makers.some((m) => OFFICE.includes(m))) continue;
    if ((r.tags ?? []).some((t) => NOT_HERE.test(String(t.tag?.name ?? "").trim()))) continue;
    if (!/^KT1[1-9A-HJ-NP-Za-km-z]{33}$/.test(r.fa_contract) || !/^\d{1,80}$/.test(String(r.token_id)) || Number.isNaN(Date.parse(r.timestamp))) continue;
    count[i] = (count[i] ?? 0) + 1; if (count[i] > each) continue;
    seen.add(key); out.push({ c: r.fa_contract, t: String(r.token_id), name, i, at: Date.parse(r.timestamp), of: Number(r.supply) || 1, moves: /gif|video/.test(r.mime ?? ""), play: /directory|html|svg/.test(r.mime ?? ""), pics: paths(r.thumbnail_uri, r.display_uri) });
  }
  return out;
}

export async function lately(fetcher, people, days = 14, now = Date.now()) {
  const a = people.filter((p) => p.name).flatMap((p) => p.w), s = new Date(now - days * 864e5).toISOString();
  const res = await fetcher(OBJKT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: QUERY, variables: { a, s } }), signal: AbortSignal.timeout(15000) });
  const out = await res.json();
  if (!Array.isArray(out?.data?.token)) throw new Error("objkt sent something else");
  return cards(out.data.token, people);
}

export function ago(at, now = Date.now()) {
  const s = Math.max(0, Math.round((now - at) / 1000)), m = Math.round(s / 60), h = Math.round(m / 60), d = Math.round(h / 24), n = (k, w) => `${k} ${w}${k === 1 ? "" : "s"} ago`;
  return s < 60 ? "just now" : m < 60 ? n(m, "minute") : h < 24 ? n(h, "hour") : n(d, "day");
}
