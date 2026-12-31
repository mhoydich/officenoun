/* Frog Finance keeps score of our own coin until midnight. everything here is worked out from public trades, on your own screen.
   the prices come from GeckoTerminal, a quarter of an hour at a time. we made the coin and we hold some, so read it that way. */
export const MINT = "FGynw1VXDf27jfNoFsR3KWf5Vrc8psYFNrvETb8F7GpR", POOL = "89FU9mjs3eqo5yxcdAxkpPhjv8R3vFaW77zasM9kVWN6";
export const CANDLES = `https://api.geckoterminal.com/api/v2/networks/solana/pools/${POOL}/ohlcv/minute?aggregate=15&limit=100&currency=usd&token=base`;
/* it opened at 9:19 in the morning in California. the clock is midnight there, going into 2027 */
export const QUARTER = 900, START = Date.UTC(2026, 11, 31, 17, 15) / 1000, END = Date.UTC(2027, 0, 1, 8) / 1000, SUPPLY = 1e9, GOAL = 1e9, FIRST = 1795;

export const togo = (v) => Math.log2(GOAL / v), done = (v) => Math.max(0, Math.floor(Math.log2(v / FIRST) + 1e-9)), needs = (v) => Math.max(0, Math.floor(togo(v) + 1e-9));
/* minutes between doublings, if they were all the same length */
export const every = (v, now) => (togo(v) <= 0 ? 0 : Math.max(0, END - now) / 60 / togo(v));
export function money(v) { if (!(v > 0)) return "nothing"; if (v >= 1e9) return `$${(v / 1e9).toFixed(2)} billion`; if (v >= 1e6) return `$${(v / 1e6).toFixed(v >= 1e8 ? 0 : 1)} million`; return "$" + Math.round(v).toLocaleString("en-US"); }
export const clock = (t) => new Date(t * 1000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" });
export function left(now) { const s = Math.max(0, Math.floor(END - now)), p = (n) => String(n).padStart(2, "0"); return `${Math.floor(s / 3600)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`; }

/* one row for each quarter of an hour that's over. a quarter with no trades in it isn't in their list, so it keeps the price before it */
export function rows(list, now) {
  const by = new Map(); for (const c of Array.isArray(list) ? list : []) if (Array.isArray(c) && Number(c[4]) > 0) by.set(Math.floor(Number(c[0]) / QUARTER) * QUARTER, { close: Number(c[4]) * SUPPLY, traded: Math.max(0, Number(c[5]) || 0) });
  const out = []; let v = by.get(START)?.close ?? FIRST; const stop = Math.min(now, END);
  for (let t = START; t + QUARTER <= stop; t += QUARTER) { const c = by.get(t), was = v; if (c) v = c.close; out.push({ at: t + QUARTER, v, was: t === START ? v : was, traded: c ? c.traded : 0, n: out.length }); }
  return out;
}
export const latest = (list, now) => { const l = (Array.isArray(list) ? list : []).filter((c) => Array.isArray(c) && Number(c[4]) > 0 && Number(c[0]) < Math.min(now, END)).sort((a, b) => b[0] - a[0])[0]; return l ? Number(l[4]) * SUPPLY : FIRST; };

const STILL = ["No trades. The broom moved more than the price did.", "Nobody bought and nobody sold. Observers called it a quiet quarter of an hour.", "Unchanged. The sweeper says that’s how he likes it.", "No trades. We checked that it was plugged in.", "Nothing changed hands. Somebody opened a window.", "Flat. The market is thinking, or it’s at lunch.", "No trades. One frog blinked.", "Unchanged. The street has been swept twice.", "Nobody bought and nobody sold. It was a good quarter of an hour for the broom.", "No trades. A spokesman was asked for a comment and carried on sweeping."];
const UP = ["That isn’t a double. A double is 100%.", "The sweeper didn’t look up.", "It’s a start. It also has to do it all day.", "Somebody in the stands clapped once."];
const DOWN = ["It now has further to go and less time to do it.", "The broom has seen this before.", "That’s the other direction.", "What goes up comes down. It’s in the brochure."];
export function say(r) {
  if (r.n === 0) return `Trading opens at 9:19 with one buy of 1 SOL, which was ours. Somebody else bought and sold inside the same minute.`;
  const d = r.v / r.was - 1, pct = Math.abs(d) < .1 ? Math.abs(d * 100).toFixed(1) : Math.round(Math.abs(d * 100)).toLocaleString("en-US"), more = done(r.v) - done(r.was);
  if (more > 0) return more === 1 ? `It doubled. That’s ${done(r.v)} so far, with ${needs(r.v)} to go. We had to sit down.` : `It doubled ${more} times in a quarter of an hour. We’re checking the plug.`;
  if (!r.traded) return STILL[(r.n * 7) % STILL.length];
  const on = `on ${money(Math.max(1, r.traded))} of trading.`; if (Math.abs(d) < .0005) return `Unchanged ${on} ${STILL[2].split(". ")[1]}`;
  return d > 0 ? `Up ${pct}% ${on} ${UP[r.n % UP.length]}` : `Down ${pct}% ${on} ${DOWN[r.n % DOWN.length]}`;
}
/* once the clock's struck */
export const final = (v) => (v >= GOAL ? `It got there. It closed the year at ${money(v)} on paper, and nobody here can explain it.` : `It closed the year at ${money(v)} on paper. That’s ${done(v) === 0 ? "no doublings" : done(v) === 1 ? "one doubling" : `${done(v)} doublings`} out of the 19 it needed. The street still has to be swept.`);
