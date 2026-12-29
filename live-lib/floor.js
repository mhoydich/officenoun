/* the floor channel: everything we've made, round and round, with the real price and the real trades written on it as it
   goes out. it's the one that goes to pump.fun, so nothing that has to stay apart from the coin is ever on it: no other
   people's art, no prayer room. it has its own list of what's on. */
import reels from "./reels/index.js";
import { onTrip } from "./programme.js";
import { START, at, plan, playlist, shift } from "./channel.js";
import { letters, numbers, put, sold } from "./floor/paint.js";
import { check, look } from "./floor/state.js";
export const LIVE = [124, 125]; /* the ones with a panel to write on. 123 was the first night's, with the numbers filmed. 125 starts with two minutes of the street with five doors */
/* the list and the street, turn about */
const both = (from, trips, on) => Array.from({ length: trips }, (_, i) => { const m = Number(from.slice(0, 2)) * 60 + Number(from.slice(3)) + i * 6; return { at: `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, reel: LIVE[i % 2], on }; });
export const schedule = [...both("00:00", 240), { at: "00:00", reel: 123, on: "2026-12-26" }, { at: "00:00", reel: 123, on: "2026-12-27" }, { at: "01:06", reel: 124, on: "2026-12-27" }, ...both("01:36", 224, "2026-12-27"),
  /* tuesday's special: one night at the office, every other trip from noon to two, with the prices in between */
  ...both("00:00", 240, "2026-12-29").map((l, i) => (l.at >= "12:00" && l.at < "14:00" && i % 2 === 0 ? { ...l, reel: 126 } : l))];
const cors = { "access-control-allow-origin": "*" }, unit = reels[123]; /* every reel has the same seg and n */
export const list = () => new Response(playlist(Date.now() / 1000, unit).replaceAll("\ns/", "\nfloor/"), { headers: { "content-type": "application/vnd.apple.mpegurl", "cache-control": "public, max-age=1, s-maxage=1", ...cors } });

let kit = null, seen = null; /* the letters and the blank panels, and the last thing we knew. kept for as long as this copy runs. only finished things are kept here: on cloudflare one visitor's request can't wait for another's, and a promise left out for the next one never comes back */
const file = async (env, url, name, v = LIVE[0]) => { const r = await env.ASSETS.fetch(new URL("/live/r" + v + "/" + name, url)); if (!r.ok) throw new Error(name); return r.arrayBuffer(); };
/* one finished piece with the numbers put on. the clock on the panel is the moment the piece is for */
export async function written(body, spots, tools, state, when, piece) {
  const page = !state || piece % 6 < 4 ? [numbers, tools.a] : [sold, tools.b]; return put(body, spots, [0, 3].map((s) => page[0](page[1], tools.L, state, when + s)));
}
const within = (ms, p) => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error("too slow")), ms); })]).finally(() => clearTimeout(t)); };
/* what we know right now. a piece of the show is six seconds long, so it never waits more than a second and a half for a
   number: it goes out with the last ones we had, and the new ones are there for the next piece. on december 27 every piece
   waited seven seconds, for ten minutes, until the relay ran out of show and pump.fun hung up.
   null if nobody has told us anything for ten minutes. then the panel says so, with the right time on it. what we find out
   is left in cloudflare's cache for six seconds, so every copy of this program nearby asks once between them */
export const PATIENCE = 1500, STALE = 600000;
export async function know(url, waitUntil) {
  if (seen && Date.now() - seen.t < 5000) return seen.s;
  const at = (n) => new Request(new URL("/live/floor/_" + n, url)), kept = async (n) => { const r = await caches.default.match(at(n)); return r ? r.json() : null; };
  const leave = (n, v, secs) => caches.default.put(at(n), new Response(JSON.stringify(v), { headers: { "content-type": "application/json", "cache-control": "public, max-age=" + secs } }));
  const now = await kept("now"); if (now) { seen = now; return now.s; }
  const asking = (async () => {
    const s = await within(7000, look(!!(await kept("shy")))); seen = { t: Date.now(), s };
    await Promise.all([leave("now", seen, 6), leave("last", seen, STALE / 1000), s.shy ? leave("shy", 1, 900) : 0]); return s;
  })();
  waitUntil(asking.catch(() => {})); /* it's allowed to finish after the piece has gone out */
  try { return await within(PATIENCE, asking); } catch { const old = seen || (await kept("last")); return old && Date.now() - old.t < STALE ? old.s : null; }
}
export async function live(env, url, body, name, when, piece, v, waitUntil) {
  try {
    const [spots, tools, state] = await within(3500, Promise.all([
      file(env, url, name + ".bin", v),
      kit || Promise.all(["glyphs.bin", "a.yuv", "b.yuv"].map((f) => file(env, url, f))).then(([g, a, b]) => (kit = { L: letters(g), a: new Uint8Array(a), b: new Uint8Array(b) })),
      know(url, waitUntil),
    ]));
    if (!new DataView(spots).getUint32(0, true)) return { body, ok: true }; /* a piece with no panel on it */
    return { body: await written(body, spots, tools, state, when, piece), ok: !!state, why: "nobody would say" };
  } catch (e) { return { body, ok: false, why: String(e.message || e).slice(0, 80) }; } /* the piece already has the last film's numbers on it, so it still plays */
}
export async function piece({ request, env, params, waitUntil }) {
  if (params.name === "check.json") return new Response(JSON.stringify({ at: new Date().toISOString(), who: await check(), state: await know(request.url, waitUntil) }, null, 1), { headers: { ...cors, "content-type": "application/json", "cache-control": "public, max-age=20" } });
  const m = /^(\d{1,9})\.ts$/.exec(params.name), seq = m && Number(m[1]), now = at(Date.now() / 1000, unit);
  if (!m || seq >= now || seq < now - 200) return new Response("not on air", { status: 404, headers: { ...cors, "cache-control": "no-store" } });
  const p = plan(seq, unit), on = onTrip(Math.floor(seq / unit.n), schedule, reels), v = on.reel.v, name = String(p.piece).padStart(3, "0");
  const cache = caches.default, key = new Request(new URL("/live/floor/v" + v + "/" + seq + "-" + Object.values(on.cc).map((n) => n & 15).join(".") + ".ts", request.url)), hit = await cache.match(key); if (hit) return hit;
  const src = await env.ASSETS.fetch(new URL("/live/r" + v + "/" + name + ".ts", request.url));
  if (!src.ok) return new Response("missing piece", { status: 502, headers: { ...cors, "cache-control": "no-store" } });
  let got = { body: new Uint8Array(await src.arrayBuffer()), ok: true }; if (LIVE.includes(v)) got = await live(env, request.url, got.body, name, START + seq * unit.seg, p.piece, v, waitUntil);
  const out = new Response(shift(got.body, p.ticks, 1, { cc: on.cc }), { headers: { ...cors, "content-type": "video/mp2t", "cache-control": got.ok ? "public, max-age=3600, immutable" : "public, max-age=5", "x-numbers": got.ok ? "live" : "from the film: " + got.why.replace(/[^ -~]/g, " ") } });
  if (got.ok) waitUntil(cache.put(key, out.clone())); return out;
}
