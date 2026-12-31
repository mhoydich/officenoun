// The parts of the stall that don't need a page: what goes in the link, what a blanket looks like, and which pieces can go on the wall.
export const NAILS = 3;
export const BLANKETS = ["greek key", "stripes", "picnic", "stars", "carpet tile", "hi-vis", "none"];
const KEY = ["111110", "100000", "101110", "100010", "111110"];
const PATTERN = {
  "greek key": (u, r) => (r <= 1 || (r > 2 && r < 8 && KEY[r - 3][u % 6] === "1") ? "#fbf8f0" : "#1f3f9a"),
  stripes: (u, r) => (r === 0 ? "#fbf8f0" : ["#ff5f3f", "#ff5f3f", "#fbf8f0", "#79d3bd", "#79d3bd", "#fbf8f0"][u % 6]),
  picnic: (u, r) => { const a = Math.floor(u / 2) % 2, b = Math.floor((r + 4) / 2) % 2; return a && b ? "#c92c12" : a || b ? "#f08a78" : "#fbf8f0"; },
  stars: (u, r) => ((u * 5 + r * 3) % 14 === 0 ? "#ffd35c" : (u * 3 + r * 7) % 23 === 0 ? "#fbf8f0" : "#1b2442"),
  "carpet tile": (u, r) => ((Math.floor(u / 3) + Math.floor((r + 3) / 3)) % 2 ? (u * 7 + r * 5) % 11 ? "#5d7fc4" : "#8fb4ff" : (u * 5 + r * 3) % 13 ? "#41598f" : "#5d7fc4"),
  "hi-vis": (u, r) => (r === 3 || r === 4 ? "#dfe5ee" : r === 2 || r === 5 ? "#ff7f3f" : "#dcf23a")
};
// dx and dy are measured from the saddle. it only ever lands on the horse's own coat
export function blanket(name, dx, dy, key) {
  const p = PATTERN[name]; if (!p || (key !== "b" && key !== "s") || dx < -13 || dx > 5 || dy < -3 || dy > 9) return null;
  if (dx === -13 || dx === 5) return dy > 8 ? null : dy % 2 ? "#fbf8f0" : "#ffc02e";
  if (dy === 9) return dx % 2 ? null : "#ffc02e";
  return p(dx + 13, dy);
}
const FA = /^KT1[1-9A-HJ-NP-Za-km-z]{33}$/, ID = /^\d{1,80}$/, WHO = /^(?:tz[1-4]|KT1)[1-9A-HJ-NP-Za-km-z]{33}$/, NAME = /^(?=.{5,120}$)(?:[a-z0-9-]{1,63}\.)+tez$/;
// what somebody typed, tidied into an address or a .tez name, or nothing
export function address(raw) {
  const s = String(raw).trim().replace(/^https?:\/\/(?:www\.)?objkt\.com\/(?:users|profile|@)\/?/i, "").replace(/[/?#].*$/, "");
  return WHO.test(s) ? s : NAME.test(s.toLowerCase()) ? s.toLowerCase() : "";
}
const slug = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
export const write = (s, horses) => "#" + [slug(horses[s.horse]), slug(s.blanket), ...s.walls.filter(Boolean).map((p) => `${p.fa}:${p.id}`)].map(encodeURIComponent).join("~").replace(/%3A/g, ":");
export function read(hash, horses) {
  let parts; try { parts = String(hash).replace(/^#/, "").split("~").map(decodeURIComponent); } catch { return null; }
  if (!parts[0]) return null; const horse = horses.findIndex((h) => slug(h) === slug(parts[0])); if (horse < 0) return null;
  const walls = []; for (const p of parts.slice(2)) { const [fa, id, more] = p.split(":"); if (more === undefined && FA.test(fa) && ID.test(id || "") && walls.length < NAILS && !walls.some((w) => w.fa === fa && w.id === id)) walls.push({ fa, id }); }
  return { horse, blanket: BLANKETS.find((b) => slug(b) === parts[1]) || "none", walls };
}
// pictures come off ipfs. anything that isn't there, or on our own shelf, stays where it is
export function source(uri) {
  const m = /^ipfs:\/\/(?:ipfs\/)?((?:Qm|baf)[A-Za-z0-9]{40,}(?:\/[\w./%-]+)?)(?:\?.*)?$/.exec(String(uri || "")); if (m) return ["https://ipfs.filebase.io/ipfs/" + m[1], "https://ipfs.io/ipfs/" + m[1]];
  return /^https:\/\/raw\.githubusercontent\.com\/mhoydich\//.test(String(uri || "")) ? [String(uri)] : [];
}
// a few artists' work isn't ours to put up
const LEAVE = new Set(["tz1TKYzCdNUf8msgg1VzgDZq3q9GTYgo5TWi"]);
const short = (s, n) => { const a = [...String(s || "").replace(/\s+/g, " ").trim()]; return a.length > n ? a.slice(0, n - 1).join("").trim() + "…" : a.join(""); };
export function piece(t) {
  if (!t || !FA.test(t.fa_contract) || !ID.test(String(t.token_id))) return null; if ((t.flag && t.flag !== "none") || /mature|adult|nsfw/i.test(t.content_rating || "")) return null;
  const by = (t.creators || []).map((c) => c.holder).filter(Boolean); if (by.some((h) => LEAVE.has(h.address))) return null;
  const src = [t.display_uri, t.thumbnail_uri].map(source).find((s) => s.length); if (!src) return null;
  const names = by.map((h) => h.alias || h.tzdomain || (h.address ? h.address.slice(0, 5) + "…" + h.address.slice(-4) : "")).filter(Boolean);
  return { fa: t.fa_contract, id: String(t.token_id), name: short(t.name, 90) || "untitled", by: short(names.slice(0, 2).join(" and "), 70) || "somebody", src, url: `https://objkt.com/tokens/${t.fa_contract}/${t.token_id}` };
}
const T = "token{fa_contract token_id name display_uri thumbnail_uri flag content_rating creators{holder{address alias tzdomain}}}";
export const ASK = {
  who: `query($a:String!){holder(where:{_or:[{address:{_eq:$a}},{tzdomain:{_eq:$a}}]},limit:1){alias tzdomain made:created_tokens(limit:30,order_by:{token:{pk:desc}}){${T}} kept:held_tokens(limit:60,order_by:{last_incremented_at:desc},where:{quantity:{_gt:"0"}}){${T}}}}`,
  these: `query($w:token_bool_exp!){${T.replace("token{", "token(where:$w,limit:${NAILS}){")}}`.replace("${NAILS}", String(NAILS))
};
export const only = (walls) => ({ _or: walls.map((p) => ({ fa_contract: { _eq: p.fa }, token_id: { _eq: p.id } })) });
