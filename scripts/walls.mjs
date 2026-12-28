// Everything the gallery channel (/live/walls/) needs to know about the pictures on our walls and the people who made them.
// It reads objkt, which is public, and writes public/live/walls/art.json. It can't spend, sign or send anything.
//   NODE_USE_ENV_PROXY=1 node scripts/walls.mjs          everything, a few minutes
// What the guards say about each picture is written by hand, in data/guards-book.json.
import { readFileSync, writeFileSync } from "node:fs";
import { OBJKT, OFFICE, keyOf } from "../public/wall/chain.mjs";

const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), "utf8"));
const OUT = new URL("../public/live/walls/art.json", import.meta.url);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export async function ask(query, variables = {}, tries = 4) {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(OBJKT, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(30000) });
      const out = await res.json();
      if (out.errors) throw new Error(out.errors[0].message);
      return out.data;
    } catch (error) {
      if (i >= tries) throw error;
      await wait(1500 * i);
    }
  }
}

const chunk = (list, n) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));
const flat = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
export const handle = (url) => (/^https?:\/\/(?:www\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/?(?:\?.*)?$/.exec(url ?? "") ?? [])[1];
const leave = new Set(read("../data/guards-book.json").leave_out ?? []);
const fine = (t) => t && t.timestamp && t.flag === "none" && !t.content_rating && /^KT1/.test(t.fa_contract ?? "") && flat(t.name);
const brief = (t) => ({ c: t.fa_contract, t: String(t.token_id), name: [...flat(t.name)].slice(0, 70).join(""), at: t.timestamp.slice(0, 10) });

const copy = (c, t) => `${c.slice(3, 11)}-${t.slice(0, 16)}`.toLowerCase();
/** How a piece goes on the wall: moving if it moves, and always whole. scripts/walls-pictures.py makes the copy this points at. */
export function showing(row) {
  const mime = row.mime ?? "", film = mime.startsWith("video/"), moves = film || mime === "image/gif";
  return { kind: film ? "video" : moves ? "gif" : /directory|html|svg|gltf|pdf/.test(mime) ? "play" : "img", src: `big/${copy(row.fa_contract, String(row.token_id))}.${moves ? "mp4" : "webp"}` };
}

/** Same people, several wallets. Somebody's X handle is what says so. */
export function people(makers) {
  const by = new Map();
  for (const m of makers) {
    const x = handle(m.twitter) ?? handle(m.website), key = x ? x.toLowerCase() : m.address;
    const one = by.get(key) ?? { wallets: [], x };
    one.wallets.push(m.address);
    by.set(key, one);
  }
  return [...by.values()];
}

/** The order they come round in: nobody gets two in a row, or anywhere near it. */
export function spread(pieces, whose, seed = 7) {
  const who = (p) => String(whose(p));
  let s = seed;
  const roll = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const left = pieces.map((p, i) => i);
  for (let i = left.length - 1; i > 0; i--) { const j = Math.floor(roll() * (i + 1)); [left[i], left[j]] = [left[j], left[i]]; }
  const count = {};
  for (const i of left) count[who(pieces[i])] = (count[who(pieces[i])] ?? 0) + 1;
  // whoever has the most gets placed first, evenly, and everybody else fills the gaps
  const slots = new Array(left.length).fill(-1);
  const groups = Object.entries(count).sort((a, b) => b[1] - a[1]);
  for (const [name, n] of groups) {
    const mine = left.filter((i) => who(pieces[i]) === name), step = slots.length / n;
    let from = n > 1 ? Math.floor(roll() * step) : Math.floor(roll() * slots.length);
    for (const i of mine) {
      let at = Math.floor(from) % slots.length;
      while (slots[at] !== -1) at = (at + 1) % slots.length;
      slots[at] = i;
      from += step;
    }
  }
  return slots.map((i) => pieces[i]);
}

async function main() {
  const wall = read("../public/wall/pieces.json").pieces, book = read("../data/guards-book.json");
  // who made what, the handles that still work, and other things of theirs worth seeing: looked up and looked at by hand
  const notes = read("../data/art-notes.json"), noted = new Map(notes.pieces.map((p) => [`${p.c}/${p.t}`, p]));
  const tez = wall.filter((p) => p.c !== "solana");
  const rows = new Map();
  for (const some of chunk(tez, 40)) {
    const d = await ask(`query($o:[token_bool_exp!]!){token(where:{_or:$o},limit:200){name description mime artifact_uri timestamp supply fa_contract token_id creators{creator_address holder{address alias twitter website description}}}}`,
      { o: some.map((p) => ({ fa_contract: { _eq: p.c }, token_id: { _eq: p.t } })) });
    for (const r of d.token) rows.set(`${r.fa_contract}/${r.token_id}`, r);
  }
  // some sets were made on the chain by a project's wallet. when we know who drew them, it's their name that counts
  const drew = book.drawn_by ?? {};
  for (const x of rows.values()) if (drew[x.fa_contract]) x.creators = [{ creator_address: drew[x.fa_contract].address, holder: drew[x.fa_contract] }];
  const makers = new Map(), called = new Map();
  for (const p of tez) for (const c of rows.get(keyOf(p))?.creators ?? []) {
    makers.set(c.creator_address, { address: c.creator_address, ...(c.holder ?? {}) });
    if ((rows.get(keyOf(p)).creators ?? []).length === 1) called.set(c.creator_address, p.by);
  }
  // a collection is a collection: nobody's first picture, and nobody's neighbour
  const SETS = new Set(Object.keys(book.sets));
  const crowd = new Set(tez.filter((p) => SETS.has(p.c) && !drew[p.c]).flatMap((p) => rows.get(keyOf(p)).creators.map((c) => c.creator_address)));
  const folk = people([...makers.values()].filter((m) => !crowd.has(m.address)));
  const home = new Map(folk.flatMap((f, i) => f.wallets.map((w) => [w, i])));
  const wallets = [...home.keys()];

  const first = new Map(), last = new Map();
  for (const some of chunk(wallets, 12)) {
    const d = await ask(`query($a:[String!]!){holder(where:{address:{_in:$a}}){address
      a:created_tokens(limit:6,where:{token:{timestamp:{_is_null:false}}},order_by:{token:{timestamp:asc}}){token{name timestamp fa_contract token_id flag content_rating mime}}
      z:created_tokens(limit:12,where:{token:{timestamp:{_is_null:false}}},order_by:{token:{timestamp:desc}}){token{name timestamp fa_contract token_id flag content_rating mime}}}}`, { a: some });
    for (const h of d.holder) {
      const i = home.get(h.address), a = h.a.map((x) => x.token).find(fine);
      if (a && (!first.has(i) || a.timestamp < first.get(i).timestamp)) first.set(i, a);
      last.set(i, [...(last.get(i) ?? []), ...h.z.map((x) => x.token).filter(fine).filter((t) => !leave.has(`${t.fa_contract}/${t.token_id}`))]);
    }
  }

  // which of them have each other's work at home. what's in a wallet is public, and nobody's asked what it cost
  const has = folk.map(() => new Set());
  for (const w of wallets) {
    const me = home.get(w), others = wallets.filter((o) => home.get(o) !== me);
    for (let off = 0; off < 3000; off += 500) {
      const d = await ask(`query($a:String!,$b:[String!]!,$o:Int!){token_holder(where:{holder_address:{_eq:$a},quantity:{_gt:"0"},token:{creators:{creator_address:{_in:$b}}}},limit:500,offset:$o,order_by:[{last_incremented_at:desc},{token_pk:asc}]){token{creators{creator_address}}}}`, { a: w, b: others, o: off });
      for (const x of d.token_holder) {
        const by = x.token.creators.map((c) => home.get(c.creator_address)).filter((i) => i !== undefined);
        if (!by.includes(me)) by.forEach((i) => has[me].add(i));
      }
      if (d.token_holder.length < 500) break;
    }
  }

  const list = [];
  for (const p of wall) {
    if (SETS.has(p.c) && !book.lines[keyOf(p)]) continue; // one of a set can have a turn of its own when it's news
    const note = book.lines[keyOf(p)] ?? {}, r = rows.get(keyOf(p));
    const n = noted.get(keyOf(p)), maker = notes.makers[n?.by?.[0]];
    const one = { c: p.c, t: p.t, name: p.name, by: p.by, at: p.at, pic: p.pic, w: p.w, h: p.h, ...(p.gift || n?.got?.how === "gift" ? { gift: 1 } : {}) };
    if (r) {
      Object.assign(one, showing(r), { year: +(r.timestamp ?? "").slice(0, 4) || undefined, of: r.supply });
      one.who = [...new Set(r.creators.map((c) => home.get(c.creator_address)).filter((i) => i !== undefined))];
      const said = [r.description, ...r.creators.map((c) => c.holder?.description)].map(flat);
      if (note.words && !said.some((s) => s.includes(flat(note.words)))) throw new Error(`${p.name}: they never wrote "${note.words}"`);
    } else Object.assign(one, { kind: "img", who: [] });
    if (note.line) one.line = note.line;
    if (note.words) one.words = note.words;
    const more = (maker?.more ?? []).map((m) => /assets-003\/(KT1[^/]+)\/(\d+)\//.exec(m.pic)?.slice(1).concat([...flat(m.name)].slice(0, 60).join(""))).filter((m) => m && !leave.has(`${m[0]}/${m[1]}`) && `${m[0]}/${m[1]}` !== keyOf(p));
    if (more.length > 1) Object.assign(one, { more, ...(maker.name && maker.name !== p.by ? { maker: maker.name } : {}) });
    if (n?.fact ?? maker?.fact) one.fact = n?.fact ?? maker.fact;
    list.push(one);
  }
  for (const [c, set] of Object.entries(book.sets)) {
    const all = wall.filter((p) => p.c === c);
    list.push({ c, t: "", name: `${all.length} ${set.name}`, by: all[0].by, at: all.map((p) => p.at).sort().at(-1), kind: "set", set: all.map((p) => [p.t, p.pic]), who: drew[c] ? [home.get(drew[c].address)] : [], line: set.line, ...(set.fact ? { fact: set.fact } : {}) });
  }
  // a place we've got that isn't on Tezos and has a page of its own, like our buildings in Turf. the page says which ones, in order
  for (const { page, says, art, name, ...place } of book.places ?? []) {
    const html = readFileSync(new URL(`../public/${page}index.html`, import.meta.url), "utf8"), set = [...html.matchAll(/<div class="lot"[^>]* data-see="(\d+)"/g)].map((m) => [m[1], `${m[1]}.webp`]);
    if (set.length < 2) throw new Error(`nothing found on /${page}`);
    list.push({ c: place.c, t: "", name: `${set.length} ${name}`, by: place.by, at: place.at, kind: "set", art, go: page, says, set, who: [], line: place.line, fact: place.fact });
  }
  const out = {
    read: new Date().toISOString().slice(0, 16) + "Z",
    people: folk.map((f, i) => {
      const ours = new Set(list.filter((p) => p.who.includes(i)).map(keyOf));
      const l = (last.get(i) ?? []).sort((a, b) => (a.timestamp < b.timestamp ? 1 : -1)).find((t) => !ours.has(`${t.fa_contract}/${t.token_id}`));
      const key = tez.filter((p) => home.get(rows.get(keyOf(p))?.creators?.[0]?.creator_address) === i && rows.get(keyOf(p)).creators.length === 1).map((p) => noted.get(keyOf(p))?.by).find((b) => b?.length === 1)?.[0], known = notes.makers[key];
      const f1 = first.get(i), a = f1 && !leave.has(`${f1.fa_contract}/${f1.token_id}`) ? f1 : undefined, name = known?.name ?? f.wallets.map((w) => book.names[w] ?? called.get(w) ?? flat(makers.get(w).alias)).filter(Boolean).sort((x, y) => x.length - y.length)[0] ?? "";
      return { name, w: f.wallets, ...((known ? known.x : f.x) ? { x: known ? known.x : f.x } : {}), ...(a ? { first: brief(a) } : {}), ...(l && (!f1 || l.timestamp > f1.timestamp) ? { last: brief(l) } : {}), has: [...has[i]].sort((x, y) => x - y) };
    }),
    pieces: spread(list, (p) => p.who[0] ?? p.c)
  };
  writeFileSync(OUT, JSON.stringify(out, null, 0).replace(/\},\{"c":/g, '},\n{"c":').replace(/\},\{"name":/g, '},\n{"name":') + "\n");
  console.log(`${out.pieces.length} on the channel, ${out.people.length} people, ${out.people.reduce((n, p) => n + p.has.length, 0)} of them-has-theirs.`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
