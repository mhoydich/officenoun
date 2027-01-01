// Even Swap. It only reads: no wallet, no keys, nothing here can spend or move anything.
const API = "https://data.objkt.com/v3/graphql";
const $ = (id) => document.getElementById(id);
const KT = /^KT1[1-9A-HJ-NP-Za-km-z]{33}$/, TZ = /^(tz[1-4]|KT1)[1-9A-HJ-NP-Za-km-z]{33}$/, ID = /^\d{1,30}$/;
const OFFICE = "tz1QUMmgeZiPqULEiWDzoW6nB3P58HPy5UoH";
const FREE = { c: "KT1JmXsLWnLFWc2quAL3ju5wPup8yZxMMem5", ids: ["168", "166", "145", "157", "156", "194", "167", "144"] };
const SKIP = /nyan\s*balloon|invisible\s*friend/i;
const TOKEN = `fa_contract token_id name supply thumbnail_uri display_uri content_rating flag creators{creator_address holder{alias tzdomain}} royalties{amount decimals}`;

async function ask(query, variables = {}) {
  const r = await fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }) });
  const d = await r.json();
  if (!r.ok || d.errors) throw new Error("objkt said no");
  return d.data;
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const plain = (s, max = 80) => { const t = String(s ?? "").replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]+/gu, " ").replace(/\s+/g, " ").trim(); return t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t; };
const short = (a) => `${a.slice(0, 6)}…${a.slice(-4)}`;
const who = (t) => { const c = t.creators?.[0]; return c ? plain(c.holder?.alias, 40) || c.holder?.tzdomain || short(c.creator_address) : "artist not named"; };
// pictures come off IPFS, where the artists put them. the small one first, then the big one, then a second gateway
const BLANK = "QmNrhZHUaEqxhyLfqoq1mtHSipkWHeT31LNHb1QEbDHgnc"; // an old stand-in thumbnail that isn't the art
const path = (u) => { const m = /^ipfs:\/\/(?:ipfs\/)?([A-Za-z0-9]{40,}(?:\/[^?#]*)?)/.exec(u || ""); return m && !m[1].startsWith(BLANK) ? m[1] : null; };
const OURS = /^https:\/\/(raw\.githubusercontent\.com\/mhoydich\/|cdn\.jsdelivr\.net\/gh\/mhoydich\/|([a-z-]+\.)?(pointcast|officenoun|nounsmoney)\.xyz\/)/; // the office's own pieces live on our own addresses
const pics = (t) => { const own = [t.thumbnail_uri, t.display_uri].filter((u) => OURS.test(u || "")); if (own.length) return own;
  const a = path(t.thumbnail_uri), b = path(t.display_uri);
  return [a && `https://ipfs.filebase.io/ipfs/${a}`, b && `https://ipfs.filebase.io/ipfs/${b}`, (a || b) && `https://gateway.pinata.cloud/ipfs/${a || b}`].filter(Boolean); };
const page = (p) => `https://objkt.com/tokens/${p.c}/${p.t}`;
const tez = (m) => m === 0 ? "Free" : `${(m / 1e6).toLocaleString("en-US", { maximumFractionDigits: 2 })} tez`;
const share = (t) => Math.round((t.royalties || []).reduce((s, r) => s + r.amount / 10 ** r.decimals, 0) * 1000) / 10;
const fine = (t) => t && !t.content_rating && (!t.flag || t.flag === "none") && !SKIP.test(t.name || "") && KT.test(t.fa_contract) && ID.test(t.token_id);
const piece = (t, more = {}) => ({ c: t.fa_contract, t: t.token_id, name: plain(t.name) || "Untitled", by: who(t), supply: t.supply, share: share(t), pics: pics(t), ...more });
const out = (a, href) => { a.href = href; a.target = "_blank"; a.rel = "noopener"; return a; };

function picture(p, lazy, tiny) {
  const lost = () => el("span", tiny ? "name" : "lost", tiny ? p.name : "This one’s still at the framer’s.");
  const i = el("img"); i.alt = `${p.name}, by ${p.by}`; i.decoding = "async"; if (lazy) i.loading = "lazy";
  let n = 0; const next = () => p.pics[n] ? i.src = p.pics[n++] : i.replaceWith(lost());
  i.addEventListener("error", next); if (p.pics.length) next(); else return lost();
  return i;
}
function stand(p, n, free) {
  const li = el("li"), a = out(el("a", "stand"), page(p)); a.append(picture(p, n > 3));
  const l = el("div", "label"); l.append(el("b", "", p.name), el("i", "", p.by));
  if (p.price != null) l.append(el("span", "price", tez(p.price)));
  const left = p.supply === 1 ? "The only one" : p.left != null ? `${p.left.toLocaleString("en-US")} left of ${p.supply.toLocaleString("en-US")}` : "";
  l.append(el("small", "", [left, !free && p.share ? `${p.share}% to the artist on resale` : ""].filter(Boolean).join(" · ")));
  const acts = el("span", "acts"); acts.append(out(el("a", "", free ? "Take one" : "Collect"), page(p)));
  if (!free) { const b = el("button", "", "Offer a swap"); b.type = "button"; b.onclick = () => { choose("theirs", p); $("counter-h").scrollIntoView(); }; acts.append(b); }
  l.append(acts); li.append(a, l); return li;
}

/* the staff. tap one and they say something else */
const says = (id, line) => { $(id).querySelector(".says").textContent = line; };
const CHAT = {
  calculator: ["i’ve never bought one. i just know what they all cost.", "please don’t ask me which one’s best. i only do numbers.", "the artist picked that price. i’d have rounded it."],
  mug: ["they’re free. i asked twice.", "we made a lot of these. nobody checked the size of the cupboard.", "take one. it’s this or a pen."],
  mailbox: ["i only do paper. the pictures stay where they are.", "people used to swap stickers. it’s that.", "don’t send yours first. i’ve seen things."],
  stapler: ["i didn’t staple the art. people ask.", "never two from the same person. that’s the only rule.", "this one’s heavier. it’s probably the frames.", "twelve. i counted them in."],
  porter: ["i only carry the letter.", "read it properly. i’ll wait. i’m bolted down."],
};
const turn = {};
const chat = (id) => { const l = CHAT[id], now = $(id).querySelector(".says").textContent; let n = turn[id] ?? 0; if (l[n % l.length] === now) n++; says(id, l[n % l.length]); turn[id] = n + 1; };
for (const id of Object.keys(CHAT)) $(id).onclick = () => chat(id);

/* the floor */
let all = [], shown = 0, rule = () => true;
function hang(reset) {
  const list = all.filter(rule); if (reset) { shown = 0; $("shelf").replaceChildren(); }
  const next = list.slice(shown, shown + 16); next.forEach((p, i) => $("shelf").append(stand(p, shown + i))); shown += next.length;
  $("more").hidden = shown >= list.length;
  const artists = new Set(list.map((p) => p.who)).size;
  $("floor-say").textContent = list.length ? `${list.length} pictures by ${artists} artists, all on sale this minute.` : "Nothing like that on the floor right now. Try another one.";
}
document.querySelectorAll(".filters button").forEach((b) => b.onclick = () => {
  document.querySelectorAll(".filters button").forEach((x) => x.setAttribute("aria-pressed", x === b));
  const max = b.dataset.max ? +b.dataset.max * 1e6 : Infinity;
  rule = b.dataset.one ? (p) => p.supply === 1 : (p) => p.price <= max; hang(true);
  says("calculator", b.dataset.one ? "there’s one of each of these. please don’t both reach." : b.dataset.max === "1" ? "this is where i’d shop." : b.dataset.max === "5" ? "five’s my limit. it’s everybody’s limit before lunch." : total());
});
const total = () => `one of everything comes to ${Math.round(all.reduce((s, p) => s + p.price, 0) / 1e6).toLocaleString("en-US")} tez. i checked twice.`;
$("more").onclick = () => { hang(); says("calculator", "there’s always more. it’s out the back."); };

// take turns, so nobody with a hundred things on sale fills the wall
function turns(list) {
  const by = new Map(); for (const p of list) by.has(p.who) ? by.get(p.who).push(p) : by.set(p.who, [p]);
  const rows = [...by.values()], r = []; for (let i = 0; r.length < list.length; i++) for (const row of rows) if (row[i]) r.push(row[i]);
  return r;
}
async function floor() {
  const artists = await (await fetch("artists.json")).json();
  const now = new Date().toISOString();
  const d = await ask(`query($a:[String!],$n:timestamptz){listing_active(where:{seller_address:{_in:$a},currency_id:{_eq:1},price_xtz:{_gt:0},amount_left:{_gt:0},target_address:{_is_null:true},_and:[{_or:[{expiry:{_is_null:true}},{expiry:{_gt:$n}}]},{_or:[{start_time:{_is_null:true}},{start_time:{_lte:$n}}]}],token:{creators:{creator_address:{_in:$a}},supply:{_gt:"0"}}},distinct_on:[token_pk],order_by:[{token_pk:desc},{price_xtz:asc}],limit:500){price_xtz amount_left seller_address token{${TOKEN}}}}`, { a: artists, n: now });
  all = turns(d.listing_active.filter((l) => fine(l.token) && l.token.creators.length === 1 && l.token.creators[0].creator_address === l.seller_address)
    .map((l) => piece(l.token, { price: l.price_xtz, left: l.amount_left, who: l.seller_address })));
  hang(true); pack(); says("calculator", total()); return artists;
}

/* the basket */
function pack() {
  const by = new Map(); for (const p of all) if (p.price <= 10e6) by.has(p.who) ? by.get(p.who).push(p) : by.set(p.who, [p]);
  const people = [...by.values()].map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).slice(0, 12).map(([, v]) => v[Math.floor(Math.random() * v.length)]);
  $("basket-shelf").replaceChildren(...people.map((p) => stand(p, 9)));
  const sum = people.reduce((s, p) => s + p.price, 0);
  $("basket-say").textContent = people.length < 12 ? `${people.length} pictures from ${people.length} different people. That’s everybody with something at 10 tez or less today.`
    : `Twelve pictures from twelve different people. All of it comes to ${tez(sum)}. You collect them one at a time, because each goes straight to its own artist.`;
}
$("shuffle").onclick = () => { pack(); chat("stapler"); };

/* free ones */
async function free() {
  const d = await ask(`query($c:String!,$t:[String!],$s:String!){listing_active(where:{seller_address:{_eq:$s},price_xtz:{_eq:0},amount_left:{_gt:0},token:{fa_contract:{_eq:$c},token_id:{_in:$t}}}){price_xtz amount_left token{${TOKEN}}}}`, { c: FREE.c, t: FREE.ids, s: OFFICE });
  const got = d.listing_active.filter((l) => fine(l.token)).map((l) => piece(l.token, { price: 0, left: l.amount_left, by: "Office Noun" }));
  got.sort((a, b) => FREE.ids.indexOf(a.t) - FREE.ids.indexOf(b.t));
  $("free-shelf").replaceChildren(...got.slice(0, 4).map((p) => stand(p, 9, true)));
  if (!got.length) $("free").hidden = true;
}

/* just sold */
const ago = (t) => { const m = Math.max(1, Math.round((Date.now() - new Date(t)) / 6e4)); return m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} hr ago` : `${Math.round(m / 1440)} days ago`; };
async function tape(a) {
  const d = await ask(`query($a:[String!]){listing_sale(where:{price_xtz:{_gt:0},token:{creators:{creator_address:{_in:$a}}}},order_by:{timestamp:desc},limit:30){price_xtz timestamp seller_address token{${TOKEN}}}}`, { a });
  $("tape-list").replaceChildren(...d.listing_sale.filter((s) => fine(s.token)).slice(0, 8).map((s) => {
    const p = piece(s.token), li = el("li"), t = el("span"), first = s.token.creators.some((c) => c.creator_address === s.seller_address);
    const a = out(el("a", "", p.name), page(p)); t.append(a, el("small", "", `${p.by} · ${first ? "sold by the artist" : p.share ? `resold, ${p.share}% asked for the artist` : "resold"}`));
    const r = el("span", "price", tez(s.price_xtz)); r.append(el("small", "", ago(s.timestamp))); li.append(picture(p, true), t, r); return li;
  }));
}

/* the swap counter */
const picked = { mine: null, theirs: null };
const empty = { mine: "Nothing picked yet. Put your address in and choose one.", theirs: "Nothing picked yet. Press “Offer a swap” on anything on the floor, or look in somebody’s wallet." };
function choose(side, p) {
  picked[side] = p; const box = $(`${side}-pick`);
  if (!p) box.replaceChildren(el("span", "", empty[side]));
  else { const t = el("span"); t.append(el("b", "", p.name), `by ${p.by}`); box.replaceChildren(picture(p, false, true), t); }
  says("mailbox", picked.mine && picked.theirs ? "that looks even to me. i’m a mailbox." : picked.mine ? "nice. what do you want for it?" : picked.theirs ? "good choice. what have you got?" : "i’ll need one from each of you.");
  $("make").disabled = !(picked.mine && picked.theirs); $("made").textContent = "";
}
async function address(v) {
  v = v.trim(); if (TZ.test(v)) return v;
  const n = v.toLowerCase(); if (!/^[a-z0-9.-]{1,90}\.tez$/.test(n)) return null;
  const r = await fetch(`https://api.tzkt.io/v1/domains?name=${encodeURIComponent(n)}&select=address`); const a = (await r.json())?.[0]?.address; return TZ.test(a || "") ? a : null;
}
document.querySelectorAll("form[data-side]").forEach((f) => f.onsubmit = async (e) => {
  e.preventDefault(); const side = f.dataset.side, err = f.querySelector(".err"), drawer = $(`${side}-drawer`); err.textContent = "Looking…"; drawer.replaceChildren();
  try {
    const a = await address(f.querySelector("input").value);
    if (!a) { err.textContent = "That doesn’t look like a Tezos address or a .tez name we can find."; return; }
    const d = await ask(`query($a:String!){token_holder(where:{holder_address:{_eq:$a},quantity:{_gt:"0"},token:{supply:{_gt:"0"},display_uri:{_is_null:false}}},order_by:{last_incremented_at:desc_nulls_last},limit:80){token{${TOKEN}}}}`, { a });
    const list = d.token_holder.map((h) => h.token).filter(fine).map((t) => piece(t));
    err.textContent = list.length ? `${list.length === 80 ? "The newest 80" : list.length} here. Pick one.` : "There’s no art in that wallet that we can see.";
    drawer.append(...list.map((p) => { const li = el("li"), b = el("button"); b.type = "button"; b.setAttribute("aria-pressed", "false"); b.append(picture(p, true, true)); b.title = p.name;
      b.onclick = () => { drawer.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b)); choose(side, p); }; li.append(b); return li; }));
  } catch { err.textContent = "objkt didn’t answer. Give it a minute and try again."; }
});
$("make").onclick = async () => {
  const m = picked.mine, t = picked.theirs, url = `${location.origin}${location.pathname}#swap=${m.c}.${m.t}.${t.c}.${t.t}`;
  try { await navigator.clipboard.writeText(url); $("made").textContent = "Copied. Send it to them wherever you two talk."; says("mailbox", "i’d take it myself, but i’m bolted down."); }
  catch { const a = el("a", "", "Here’s the link. Press and hold to copy it."); a.href = url; $("made").replaceChildren(a); }
};

/* a swap somebody sent */
async function note() {
  const m = location.hash.match(/^#swap=(KT1\w{33})\.(\d{1,30})\.(KT1\w{33})\.(\d{1,30})$/);
  $("note").hidden = !m; $("hero").hidden = !!m; if (!m) return;
  const body = $("note-body"); body.replaceChildren(el("p", "", "Getting the two pictures…")); scrollTo(0, 0);
  try {
    const one = (c, t) => ask(`query($c:String!,$t:String!){token(where:{fa_contract:{_eq:$c},token_id:{_eq:$t}},limit:1){${TOKEN}}}`, { c, t }).then((d) => d.token[0]);
    const [a, b] = await Promise.all([one(m[1], m[2]), one(m[3], m[4])]);
    if (!fine(a) || !fine(b)) throw 0;
    const pair = el("div", "pair"), card = (p, say) => { const d = el("div"), l = el("div", "label"), s = out(el("a", "stand"), page(p)); s.append(picture(p)); l.append(el("small", "", say), el("b", "", p.name), el("i", "", p.by)); d.append(s, l); return d; };
    pair.append(card(piece(a), "They’d give you"), el("span", "for", "for"), card(piece(b), "They’d like"));
    const go = el("p", "go"), x = el("a", "btn", "Offer something else"); x.href = "#counter"; go.append(x);
    body.replaceChildren(pair, el("p", "", "If you like the sound of it, tell whoever sent you this. Anybody can make one of these links, so check that the person really holds the picture: press it to see it on objkt."),
      el("p", "care", "This is only an offer. Nothing has moved, and this page can’t move anything. Please don’t send yours first to somebody you don’t know."), go);
    picked.mine = null; choose("theirs", piece(a));
  } catch { body.replaceChildren(el("p", "", "We couldn’t find one of the two pictures. The link may have lost its end. Ask them to send it again.")); }
}
addEventListener("hashchange", () => { if (location.hash.startsWith("#swap=")) note(); else if ($("hero").hidden && !location.hash) note(); });

choose("mine"); choose("theirs"); note();
free().catch(() => { $("free").hidden = true; });
floor().then((a) => tape(a).catch(() => { $("tape").hidden = true; }))
  .catch(() => { $("floor-say").textContent = "objkt isn’t answering, so the floor’s empty for now. Try again in a minute."; $("basket").hidden = $("tape").hidden = true; });
