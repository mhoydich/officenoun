/* A door for a private network. You make the invites and put them in its pocket. It hands out one to anybody who's got a frog.
   It never holds the network's keys, so the worst anybody can do to it is take the invites it hasn't given out yet. */
import { MINUTES, addressOf, newTicket, readTicket, saidSo, whatHave, wordsFor } from "./door.js";
const say = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json", "cache-control": "no-store", "x-content-type-options": "nosniff" } });
const body = async (q) => { if (!(q.headers.get("content-type") || "").startsWith("application/json") || Number(q.headers.get("content-length") || 0) > 2000) return null; try { return JSON.parse((await q.text()).slice(0, 2000)); } catch { return null; } };
async function setup(db) { await db.batch([db.prepare("CREATE TABLE IF NOT EXISTS pocket (link TEXT PRIMARY KEY, given_to TEXT UNIQUE, at INTEGER)"), db.prepare("CREATE TABLE IF NOT EXISTS knocks (who TEXT, minute INTEGER, n INTEGER, PRIMARY KEY (who, minute))")]); }
/* twenty knocks a minute is plenty */
async function busy(db, who, now) { const m = Math.floor(now / 60e3); await db.prepare("DELETE FROM knocks WHERE minute < ?").bind(m - 5).run(); const r = await db.prepare("INSERT INTO knocks VALUES (?, ?, 1) ON CONFLICT (who, minute) DO UPDATE SET n = n + 1 RETURNING n").bind(who, m).first(); return r.n > 20; }
export async function answer(q, env, now = Date.now()) {
  const u = new URL(q.url), at = { tzkt: env.TZKT || undefined, objkt: env.OBJKT || undefined }; if (q.method !== "POST") return null; if (!env.DOOR_SECRET || env.DOOR_SECRET.length < 32) return say({ no: "shut" }, 503); if (q.headers.get("origin") && q.headers.get("origin") !== u.origin) return say({ no: "elsewhere" }, 403);
  const d = await body(q); if (!d) return say({ no: "what" }, 400); await setup(env.DB); if (await busy(env.DB, q.headers.get("cf-connecting-ip") || "here", now)) return say({ no: "slow" }, 429);
  try {
    if (u.pathname === "/look") {
      const a = await addressOf(d.who, at); if (!a) return say({ no: "who" }); const had = await env.DB.prepare("SELECT at FROM pocket WHERE given_to = ?").bind(a).first(); if (had) return say({ no: "been" }); const have = await whatHave(a, at); if (!have) return say({ no: "none" });
      const ticket = await newTicket(env.DOOR_SECRET, a, now); return say({ address: a, have, ticket, words: await wordsFor(env.DOOR_SECRET, ticket), minutes: MINUTES });
    }
    if (u.pathname === "/in") {
      const t = await readTicket(env.DOOR_SECRET, d.ticket, now); if (!t) return say({ no: "late" }); if (!(await saidSo(t.address, await wordsFor(env.DOOR_SECRET, d.ticket), at))) return say({ no: "words" }); if (!(await whatHave(t.address, at))) return say({ no: "none" });
      /* one each. the database does both halves at once, so two people can't be given the same one */
      let r; try { r = await env.DB.prepare("UPDATE pocket SET given_to = ?1, at = ?2 WHERE link = (SELECT link FROM pocket WHERE given_to IS NULL ORDER BY link LIMIT 1) RETURNING link").bind(t.address, now).first(); } catch { return say({ no: "been" }); } return r ? say({ link: r.link }) : say({ no: "full" });
    }
  } catch { return say({ no: "down" }, 502); }
  return say({ no: "where" }, 404);
}
export default { async fetch(q, env) { return (await answer(q, env)) || env.ASSETS.fetch(q); } };
