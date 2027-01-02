/* pretend chain, pretend objkt and a small database in memory, so the door can be tried with nothing outside it */
import { DatabaseSync } from "node:sqlite";
export const FROG = "tz1QUMmgeZiPqULEiWDzoW6nB3P58HPy5UoH", DOZEN = "tz1Yx6cVjG8KF3Q1a96GDx9QeSdKJ18C88HN", NOTHING = "tz1NxEjghX2ATrTeKTDGKS1pUfde7vJA3Und";
export function db() {
  const d = new DatabaseSync(":memory:"), one = (sql, a = []) => ({ bind: (...b) => one(sql, b), run: async () => d.prepare(sql.replace(/\?\d/g, "?")).run(...a), first: async () => d.prepare(sql.replace(/\?\d/g, "?")).get(...a) ?? null, all: async () => ({ results: d.prepare(sql).all(...a) }) });
  return { prepare: (sql) => one(sql), batch: async (l) => { for (const x of l) await x.run(); } };
}
export function world() {
  const w = { bio: {}, down: false, asked: [], names: { "frog.tez": FROG, "dozen.tez": DOZEN, "nothing.tez": NOTHING }, holds: { [FROG]: "KT1QqTVamPvqEHMCKkzvYN8mxsxCCYjQKsdD", [DOZEN]: "KT1Xphnv7A1sUgRwZsecmAGFWm7WNxJz76ax" } };
  w.fetch = async (url, init) => { const u = new URL(url), ok = (o) => new Response(JSON.stringify(o)); w.asked.push(u.host + u.pathname); if (w.down) return new Response("no", { status: 503 }); if (u.pathname === "/v1/domains") { const a = w.names[u.searchParams.get("name")]; return ok(a ? [{ address: a }] : []); } if (u.pathname === "/v1/tokens/balances") { const c = w.holds[u.searchParams.get("account")]; return ok(c && u.searchParams.get("token.contract.in").split(",").includes(c) ? [{ address: c }] : []); } if (u.host === "data.objkt.com") { const a = JSON.parse(init.body).variables.a; return ok({ data: { holder_by_pk: a in w.bio ? { description: w.bio[a] } : null } }); } throw new Error("nobody asked for " + url); };
  return w;
}
