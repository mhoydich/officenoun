/* the morning show, as it goes out · CC0
   weekdays from nine to eleven in el segundo. twenty-five minutes of everybody working, five of a horse race, four times over.
   the pictures and the sound are made ahead of time. who's at which desk, and what the horses are called, get written on here.
   what we ask for: who's in the room, from the Loom, and the race's public number. a piece never waits long for either. it goes
   out with the last list we had, the way the trading floor does, because a show that waits for an answer is a show that stops. */
import { START } from "../channel.js";
import { letters } from "../floor/paint.js";
import { proofs } from "./badge.js";
import { board } from "./board.js";
import { open, piece, pictures, SAME } from "./film.js";
import { JOBS } from "./jobs.js";
import { AT, card, EPOCH, EVERY, film, isNumber } from "./race.js";
import { HIDE, ROOM, seats } from "./seats.js";
import { frames, wrap } from "./ts.js";

export const ROUND = 1800, WORK = 1500, SECS = 6;
const LOOM = "https://pointcast.xyz/api/loom?to=" + encodeURIComponent(ROOM) + "&since=0";
/* the same public number the track uses, from the same places */
export const CHAIN = "52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971", GENESIS = 1692803367;
const DOORS = ["https://api.drand.sh", "https://drand.cloudflare.com", "https://api2.drand.sh"];
export const raceAt = (secs) => Math.floor((secs * 1000 - EPOCH) / EVERY) + 1;
export const round = (race) => Math.ceil(((EPOCH + (race - 1) * EVERY) / 1000 + AT.number - GENESIS) / 3) + 1;

/* which second of the half hour a piece starts on. the half hours are the clock's, in el segundo and everywhere */
export const into = (when) => ((when % ROUND) + ROUND) % ROUND;
export const pad = (n) => String(n).padStart(3, "0");

/* ---- the horses. stall three is desk three. a desk with nobody at it runs under a job nobody's picked, in gray ---- */
export function field(list, race) {
  const on = new Map(list.filter((s) => s.seat <= 8).map((s) => [s.seat, s.job])), left = JOBS.filter((j) => ![...on.values()].includes(j)); let x = (race * 2654435761) >>> 0;
  return Array.from({ length: 8 }, (_, i) => { if (on.has(i + 1)) return { seat: i + 1, job: on.get(i + 1) }; x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return { seat: i + 1, job: left.splice((x >>> 8) % left.length, 1)[0], nobody: true }; });
}
/* the names go up when the race starts and don't change till it's over, so only what was said before then counts */
export const before = (room, secs) => ({ ...room, messages: (room?.messages ?? []).filter((m) => Date.parse(m.at) <= secs * 1000) });

/* ---- one piece of the show ---- */
/* got: { film, sound } are the two files, L is the letters, list is who's in, race and winner are for the last five minutes */
export function show(got, when, trip) {
  const at = into(when), draw = at < WORK ? (i) => board(got.L, got.list, when + i / 30) : (i) => card(got.L, got.field, at - WORK + i / 30, got.winner);
  return wrap(pictures(open(got.film), draw), frames(got.sound), trip);
}

/* ---- asking ---- */
const within = (ms, p) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error("too slow")), ms); })]).finally(() => clearTimeout(t)); };
const kept = async (url, n) => { const r = await caches.default.match(new Request(new URL("/live/open/_" + n, url))); return r ? r.json() : null; };
const leave = (url, n, v, secs) => caches.default.put(new Request(new URL("/live/open/_" + n, url)), new Response(JSON.stringify(v), { headers: { "content-type": "application/json", "cache-control": "public, max-age=" + secs } }));
export const PATIENCE = 1500, NUMBER = 4000;

let last = null; /* the last we heard from the room. a finished thing, never a promise: see floor.js */
/* what's been said in the room, and what the badges say about it. only the last two hours of it, which is more than seats() needs */
export async function room(url, waitUntil) {
  if (last && Date.now() - last.t < 5000) return last;
  const now = await kept(url, "room"); if (now && Date.now() - now.t < 8000) { last = now; return now; }
  const asking = (async () => {
    const r = await within(7000, fetch(LOOM, { headers: { accept: "application/json" } })); if (!r.ok) throw new Error("the loom said " + r.status);
    const j = await r.json(), late = Date.now() - 2.5 * 3600e3, messages = (j.messages ?? []).filter((m) => Date.parse(m.at) > late).slice(-600);
    last = { t: Date.now(), room: { messages, ops: j.ops ?? [] }, badges: [...await proofs(messages, ROOM)] };
    await Promise.all([leave(url, "room", last, 6), leave(url, "room-last", last, 7200)]); return last;
  })();
  waitUntil(asking.catch(() => {}));
  try { return await within(PATIENCE, asking); } catch { return last ?? (await kept(url, "room-last")) ?? { t: 0, room: { messages: [] }, badges: [] }; }
}
/* who won, 1 to 8, or null if nobody will say. the number's out a second or two after the gate shuts */
export async function winner(url, race, waitUntil) {
  const was = await kept(url, "n" + race); if (was) return film(race, was);
  const ask = async (door) => { const r = await fetch(`${door}/${CHAIN}/public/${round(race)}`); if (!r.ok) throw new Error(door); const j = await r.json(); if (Number(j.round) !== round(race) || !isNumber(j.randomness)) throw new Error(door); return j.randomness; };
  try { const hex = await within(NUMBER, Promise.any(DOORS.map(ask))); waitUntil(leave(url, "n" + race, hex, 86400)); return film(race, hex); } catch { return null; }
}

let kit = null;
/* the whole of it: a finished piece, or ok: false and why. ok is false too when somebody didn't answer, so it isn't kept for long */
export async function live(env, url, when, trip, waitUntil) {
  const at = into(when), racing = at >= WORK, second = at - WORK, race = raceAt(when);
  const file = async (name) => { const r = await env.ASSETS.fetch(new URL("/live/" + name, url)); if (!r.ok) throw new Error(name); return new Uint8Array(await r.arrayBuffer()); };
  if (!kit) { const g = await file("r124/glyphs.bin"); kit = letters(g.buffer.slice(g.byteOffset, g.byteOffset + g.byteLength)); }
  const heard = room(url, waitUntil), who = racing && second >= SAME ? await winner(url, race, waitUntil) : null, late = racing && second >= SAME && !who;
  const [{ t, room: said, badges }, film6, sound] = await Promise.all([heard, file(racing ? "race/" + piece(second, who ?? 1 + (race % 8)) : "open/r-" + pad(at / SECS) + ".bin"), file("open/s-" + pad(at / SECS) + ".aac")]);
  const start = when - second, proof = new Map(badges), list = racing ? seats(before(said, start), start, HIDE, proof) : seats(said, when, HIDE, proof);
  const body = show({ L: kit, film: film6, sound, list, field: racing ? field(list, race) : null, winner: who ?? (late ? 1 + (race % 8) : null) }, when, trip);
  return { body, ok: Date.now() - t < 120000 && !late, why: late ? "nobody would say who won" : "the room's quiet" };
}
/* true for the pieces that are the show's. START is the channel's own */
export const secondsOf = (seq, seg) => START + seq * seg;
