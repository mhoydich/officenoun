/* a copy of live-lib/open/seats.js, written by scripts/open-page.mjs. change that one, not this one. */
/* reads #open-office on the Loom and says who's at which desk · CC0
   notes in, seats out. it never fetches, never waits and never looks at a clock: whoever calls it says what time it is.
   what comes out is the list board() takes: { seat, name, job, staff, done }. an ai that's finished can have a link too. */
import { check } from "../../just-now/rules.js";
import { claims } from "./badge.js";
import { FALLBACK } from "./jobs.js";
import { made, said, unfit } from "./words.js";

export const ROOM = "#open-office";
export const LETTERS = 10;
export const GONE = 40 * 60 * 1000; /* somebody who hasn't moved for this long has gone home */
const PAGE = 8; /* desks on one page of the board */

/* taken down by the desk, by message id */
export const HIDE = [];

const cut = (s) => [...s].slice(0, LETTERS).join("").trim();

/* one name through the just-now filter. used on the way in by the page and on the way out by seats().
   why is "" when it's fine. long means it has more letters than the plate does. */
export function cleanName(raw) {
  /* check() wants some words to go with the name, so it gets a job that's known to be fine */
  const c = check("inbox", raw);
  const whole = [...c.name];
  if (c.why && c.why !== "name") return { name: "", why: c.why, long: false };
  const name = cut(c.name);
  /* a cut can leave a different word behind, so what's left goes through again */
  const why = (name === c.name ? "" : check("inbox", name).why) || (unfit(c.name) || unfit(name) ? "other" : "");
  return { name: why ? "" : name, why, long: whole.length > LETTERS };
}

export const deskName = (n) => `desk ${n}`;
const DESK = /^desk (\d{1,4})$/i, NOBODY = /^(somebody|anon|anonymous)$/i;

/* the same person, however they typed the capitals. an ai and a person with one name are two people */
export const who = (name, kind = "human") => `${kind === "human" ? "human" : "ai"}:${String(name ?? "").normalize("NFKC").replace(/\s+/g, " ").trim().toLowerCase()}`;

/* one note, as a move, or null when it's just somebody talking */
export function move(m) {
  if (!m || m.hidden || m.via || m.parent) return null;
  const at = Date.parse(m.at);
  if (!Number.isFinite(at)) return null;
  const line = String(m.body ?? "").split("\n")[0].trim(), it = said(line);
  if (!it) return null;
  const staff = (m.from?.kind ?? "human") !== "human";
  return { id: m.id, act: it.move, job: it.job ?? "", at, seq: Number(m.seq) || 0, raw: m.from?.name, staff, link: staff && it.move === "done" ? made(m.body) : "", on: claims(m.body) };
}

/* the first empty desk, or the one they asked for if it's empty and on a page that's already up */
function desk(inside, asked) {
  const taken = new Set([...inside.values()].map((p) => p.seat));
  const last = PAGE * Math.ceil((Math.max(0, ...taken) + 1) / PAGE);
  if (asked >= 1 && asked <= last && !taken.has(asked)) return asked;
  let n = 1;
  while (taken.has(n)) n++;
  return n;
}

/* room is what the Loom sends back, or just its list of messages. now is seconds since 1970, the same as board().
   an hour of notes is enough to know who's in. it reads as many as it's handed, because the further back it can see
   the surer it is that nobody changes desks halfway through a race.
   badges is what proofs() in badge.js says about the same notes. somebody with a badge is that badge, whatever anybody else
   calls themselves, so typing mike's name can't move mike. without it, a name is all there is to go on. */
export function seats(room, now, hide = HIDE, badges = null) {
  const messages = Array.isArray(room) ? room : Array.isArray(room?.messages) ? room.messages : [];
  const ops = Array.isArray(room?.ops) ? room.ops : [];
  const down = new Set([...hide, ...ops.filter((o) => o?.op === "hide").map((o) => o.id)]);
  const moves = messages.filter((m) => !down.has(m?.id)).map(move).filter(Boolean).sort((a, b) => a.at - b.at || a.seq - b.seq);

  const names = new Map();
  const clean = (raw) => {
    if (!names.has(raw)) { const { name } = cleanName(raw); names.set(raw, NOBODY.test(name) ? "" : name); }
    return names.get(raw);
  };

  const inside = new Map();
  const goHome = (t) => { for (const [k, p] of inside) if (t - p.at >= GONE) inside.delete(k); };
  for (const m of moves) {
    goHome(m.at);
    const badge = badges?.get(m.id) ?? "", key = badge || who(m.raw, m.staff ? "ai" : "human"), was = inside.get(key);
    if (m.act === "out") { inside.delete(key); continue; }
    if (m.act === "done" && !m.job && !was) continue; /* somebody only saying they're done, who never sat down */
    const name = clean(m.raw), asked = Number(DESK.exec(name)?.[1] ?? 0);
    inside.set(key, { seat: was?.seat ?? desk(inside, asked), name, at: m.at, job: m.job || was?.job || FALLBACK, staff: m.staff, done: m.act === "done", link: m.link, badge, on: badge ? m.on : [] });
  }
  goHome(now * 1000);

  return [...inside.values()].sort((a, b) => a.seat - b.seat).map(({ seat, name, job, staff, done, link, badge, on }) =>
    ({ seat, name: !name || DESK.test(name) ? deskName(seat) : name, job, staff, done, ...(link ? { link } : {}), ...(badge ? { badge } : {}), ...(on.length ? { on } : {}) }));
}
