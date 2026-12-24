/* the team photo's sums, shared by the page, the build and the tests. pure: nothing here touches the page. */
export const SITE = "https://officenoun.xyz/photo/";
export const TZ = "America/Los_Angeles";

/* everybody you can find: the numbered people, and anybody on a chair who hasn't got a number */
export const everybody = (data) => [...data.people, ...(data.chairs || []).filter((c) => !data.people.some((p) => p.name === c.name))];

const ODD = { "ø": "o", "đ": "d", "ł": "l", "ß": "ss", "æ": "ae", "œ": "oe", "ı": "i" };
/* capitals, accents and full-width letters don't matter. only latin accents come off: a japanese voicing mark is part of the letter. */
export const fold = (s) => String(s).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").normalize("NFC").toLowerCase().replace(/[øđłßæœı]/g, (c) => ODD[c]).trim();
const squash = (s) => s.replace(/[\s._\-'’"/]+/g, "");

export const keyOf = (p) => (p.n ? String(p.n) : squash(fold(p.name)));
export const byKey = (list, key) => list.find((p) => keyOf(p) === squash(fold(decodeSafe(key)))) || null;
function decodeSafe(s) { try { return decodeURIComponent(s); } catch { return s; } }

export function match(query, list, max = 8) {
  const q = fold(query).replace(/^@/, ""), qs = squash(q);
  if (!q) return [];
  const num = /^(?:no\.?\s*|#\s*)?(\d+)\.?$/.exec(q)?.[1];
  const found = [];
  for (const p of list) {
    const name = fold(p.name), ns = squash(name);
    let score = 99;
    if (num && p.n === Number(num)) score = 0;
    else if (name === q || (qs && ns === qs)) score = 1;
    else if (name.startsWith(q)) score = 2;
    else if (name.split(/[\s._\-/]+/).some((w) => w.startsWith(q))) score = 3;
    else if (num && p.n && String(p.n).startsWith(num)) score = 4;
    else if (name.includes(q)) score = 5;
    else if (qs && ns.includes(qs)) score = 6;
    if (score < 99) found.push({ p, score });
  }
  return found.sort((a, b) => a.score - b.score || (a.score === 4 ? 0 : a.p.name.length - b.p.name.length) || (a.p.n || 0) - (b.p.n || 0)).slice(0, max).map((f) => f.p);
}

const ONES = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth"];
const TENS = ["", "", "twent", "thirt", "fort", "fift", "sixt", "sevent", "eight", "ninet"];
export const ordinal = (n) => (n < 20 ? ONES[n] : n > 99 ? `number ${n}` : n % 10 ? `${TENS[Math.floor(n / 10)]}y-${ONES[n % 10]}` : `${TENS[n / 10]}ieth`);

/* the front is wherever the chairs are. everybody else stands in rows, counted from the back. */
export function isFront(p, data) {
  return !!p.big || everybody(data).some((c) => c.big && Math.abs(c.y - p.y) < data.size);
}
export function place(p, data) {
  if (p.big) return "on a chair, down the front.";
  const all = everybody(data).filter((o) => !o.big);
  const along = all.filter((o) => o.y === p.y && o.x <= p.x).length;
  if (isFront(p, data)) return `on the grass down the front, ${ordinal(along)} along.`;
  const rows = [...new Set(all.filter((o) => !isFront(o, data)).map((o) => o.y))].sort((a, b) => a - b);
  const row = rows.indexOf(p.y);
  return `${row ? `${ordinal(row + 1)} row from the back` : "the back row"}, ${ordinal(along)} along.`;
}
export const who = (p) => (p.n ? `no. ${p.n}, ${p.name}` : p.name);
export const whereLine = (p, data) => `${who(p)}. ${place(p, data)}`;

export const tweetText = (p) => (p.big ? "i got a chair in the office noun team photo." : `i'm no. ${p.n} in the office noun team photo.`);
export const address = (p) => `${SITE}#${encodeURIComponent(keyOf(p))}`;
export const composeUrl = (p) => `https://x.com/intent/post?text=${encodeURIComponent(tweetText(p))}&url=${encodeURIComponent(address(p))}`;

/* the room one person takes up, name and all. big ones are on chairs, so the chair's legs and the name hang lower. */
export function boxOf(p, { size, strip = 44, half = size / 2 + 2, next }) {
  const low = next && p.y === next.y ? Math.max(strip, 50) : strip; // on the grass the names are bigger, so they hang lower
  return p.big ? { x0: p.x - 116, y0: p.y - 224, x1: p.x + 116, y1: p.y + 176 }
    : { x0: p.x - half, y0: p.y - size, x1: p.x + half, y1: p.y + low };
}
const boxes = (data) => [...everybody(data), ...(data.next ? [data.next] : [])].map((p) => boxOf(p, data));
/* the blackboard stands half way between the two chairs. it isn't a person, but it's nicer whole. */
function sign(data) {
  const chairs = everybody(data).filter((p) => p.big);
  if (chairs.length !== 2) return null;
  const mid = (chairs[0].x + chairs[1].x) / 2, y = chairs[0].y;
  return { x0: mid - 290, x1: mid + 290, y0: y - 190, y1: y + 180 };
}

/* the piece of the photo that goes in somebody's picture: them in the middle if it can be, and nobody cut in half */
export function cropFor(p, data) {
  const all = boxes(data), me = boxOf(p, data), board = sign(data);
  const lines = new Set([0, data.h]), words = data.words; // the headline: either all of it or none of it
  for (const b of words ? [...all, words] : all) { lines.add(b.y0); lines.add(b.y1); }
  const midY = (me.y0 + me.y1) / 2;
  lines.add(Math.round(midY - 306)); lines.add(Math.round(midY + 306));
  const clean = [...lines].filter((y) => y >= 0 && y <= data.h && !(words ? [...all, words] : all).some((b) => y > b.y0 && y < b.y1));
  const spans = [];
  for (const top of clean) for (const bottom of clean) {
    const h = bottom - top;
    if (top > me.y0 || bottom < me.y1 || h < 400 || h > 660) continue;
    spans.push({ y: top, h, cost: Math.abs(h - 612) + Math.abs((top + bottom) / 2 - midY) * 0.6 });
  }
  spans.sort((a, b) => a.cost - b.cost);
  const search = (from, to, short = 0, whole = false) => {
    let best = null;
    for (const s of spans) {
      if (s.h < short) continue;
      if (best && s.cost >= best.cost) break;
      const inside = all.filter((b) => b.y1 > s.y && b.y0 < s.y + s.h);
      const taken = new Uint8Array(data.w + 1);
      for (const b of inside) for (let x = Math.max(0, Math.floor(b.x0) + 1); x < Math.min(data.w + 1, b.x1); x++) taken[x] = 1;
      const beside = words && s.y < words.y1 && s.y + s.h > words.y0; // the headline's wider than any picture, so stand to one side of it
      const cutsSign = (x) => !!board && s.y + s.h > board.y0 && s.y < board.y1 && x > board.x0 && x < board.x1;
      for (let w = from; w <= to; w++) {
        const wide = s.cost + Math.abs(w - from - 154) * (from === 700 ? 1 : 0.2);
        if (best && wide >= best.cost) continue;
        const lo = Math.max(0, Math.ceil(me.x1 - w)), hi = Math.min(data.w - w, Math.floor(me.x0));
        const ideal = Math.max(lo, Math.min(hi, Math.round(p.x - w / 2)));
        for (let d = 0; d <= hi - lo; d++) {
          for (const x of d ? [ideal - d, ideal + d] : [ideal]) {
            if (beside && x < words.x1 && x + w > words.x0) continue;
            if (x < lo || x > hi || taken[x] || taken[x + w] || (whole && (x > board.x0 || x + w < board.x1 || s.y > board.y0 || s.y + s.h < board.y1))) continue;
            const cost = wide + Math.abs(x + w / 2 - p.x) * 0.8 + (cutsSign(x) ? 250 : 0) + (cutsSign(x + w) ? 250 : 0);
            if (!best || cost < best.cost) best = { x, y: s.y, w, h: s.h, cost };
          }
        }
      }
    }
    return best;
  };
  /* k is how much it's blown up in the picture. 6/5 or 1, so every 5px square of a Noun lands on whole pixels. */
  const beside = p.big && board ? search(880, 1050, 560, true) || search(880, 1050, 0, true) : null; // somebody on a chair gets the whole blackboard too
  if (beside) return { x: beside.x, y: beside.y, w: beside.w, h: beside.h, k: 1 };
  let best = search(700, 875), k = 1.2;
  if (!best || best.h < 560) {
    // nothing but their own row fits that narrow (it happens on the grass): stand further back
    const wider = search(876, 1050, 560);
    if (wider) { best = wider; k = 1; }
  }
  return best && { x: best.x, y: best.y, w: best.w, h: best.h, k };
}

/* a ring drawn by hand round one person: a squarish loop that stays outside their Noun and their name */
export function ringPath(p, data) {
  const b = boxOf(p, data), cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const rx = (b.x1 - b.x0) / 2 + 7, ry = (b.y1 - b.y0) / 2, pts = []; // no taller than their own row, so it stays off the name above
  for (let i = 0; i <= 80; i++) {
    const a = -2.2 + (i / 80) * (Math.PI * 2 + 0.55), c = Math.cos(a), s = Math.sin(a);
    const out = 1 + 0.012 * Math.sin(a * 3 + 1) + (i / 80) * 0.035, up = 1 + 0.008 * Math.sin(a * 3 + 1) + (i / 80) * 0.014;
    pts.push(`${(cx + Math.sign(c) * Math.abs(c) ** 0.22 * rx * out).toFixed(1)} ${(cy + Math.sign(s) * Math.abs(s) ** 0.22 * ry * up).toFixed(1)}`);
  }
  return `M${pts.join("L")}`;
}
