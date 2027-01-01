/* one night on one court: who plays, who sits, the score, the crown and the awards. No screen in here, so it can be tested. CC0 */
export const TO = 11, GUESS = 13 * 60e3;
export const start = (names, { end = 0, where = "", now = 0 } = {}) => ({ v: 1, where, end, began: now, people: names.map((n, i) => ({ id: i, name: n.name, noun: n.noun, side: n.side ?? 2, gone: false })), games: [], live: null, crown: null });
const pairKey = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
/* what each person's done so far */
export function tally(s) {
  const t = Object.fromEntries(s.people.map((p) => [p.id, { id: p.id, games: 0, wins: 0, sat: 0, diff: 0, crowns: 0, right: 0, near: 0, last: -1, partners: new Set() }]));
  s.games.forEach((g, i) => { for (const k of [0, 1]) for (const id of g.teams[k]) { const x = t[id], won = g.score[k] > g.score[1 - k]; x.games++; x.last = i; x.diff += g.score[k] - g.score[1 - k]; if (won) { x.wins++; for (const o of g.teams[k]) if (o !== id) x.partners.add(o); } else if (g.score[1 - k] - g.score[k] <= 3) x.near++; if (!won && g.right) x.right++; } for (const id of g.sat) t[id].sat++; if (g.crown !== null && g.crown !== undefined) t[g.crown].crowns++; });
  return t;
}
/* turning up late, or coming back, puts you level with whoever's played least. it doesn't get you five in a row */
const level = (s, t = tally(s)) => { const l = s.people.filter((p) => !p.gone).map((p) => t[p.id].games + (p.owed ?? 0)); return l.length ? Math.min(...l) : 0; };
export const join = (s, who) => ({ ...s, people: [...s.people, { ...who, id: s.people.length, gone: false, owed: level(s) }] });
export const leave = (s, id) => ({ ...s, people: s.people.map((p) => (p.id === id ? { ...p, gone: true } : p)) });
export function comeBack(s, id) { const t = tally(s), l = level(s, t); return { ...s, people: s.people.map((p) => (p.id === id ? { ...p, gone: false, owed: Math.max(p.owed ?? 0, l - t[id].games) } : p)) }; }
/* the four who've played least, whoever's waited longest first. then the split where people have partnered least, with a left and a right if we can */
export function lineup(s, r = Math.random, not = "") {
  const t = tally(s), here = s.people.filter((p) => !p.gone), size = here.length >= 4 ? 4 : 2; if (here.length < 2) return null;
  const order = here.map((p) => ({ p, k: [t[p.id].games + (p.owed ?? 0), t[p.id].last, r()] })).sort((a, b) => a.k[0] - b.k[0] || a.k[1] - b.k[1] || a.k[2] - b.k[2]).map((x) => x.p), on = order.slice(0, size), sat = here.filter((p) => !on.includes(p)).map((p) => p.id), ids = on.map((p) => p.id);
  if (size === 2) return { teams: [[ids[0]], [ids[1]]], sat };
  const with_ = {}, against = {}; for (const g of s.games) { for (const k of [0, 1]) if (g.teams[k].length === 2) { const key = pairKey(...g.teams[k]); with_[key] = (with_[key] ?? 0) + 1; } for (const a of g.teams[0]) for (const b of g.teams[1]) { const key = pairKey(a, b); against[key] = (against[key] ?? 0) + 1; } }
  const side = (id) => s.people.find((p) => p.id === id).side, clash = ([a, b]) => (side(a) !== 2 && side(a) === side(b) ? 1 : 0), rate = (id) => (t[id].games ? t[id].wins / t[id].games : 0.5);
  const ways = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]].map((w) => w.map((x) => x.map((i) => ids[i]))).map((w) => ({ w, c: w.reduce((n, x) => n + (with_[pairKey(...x)] ?? 0) * 6 + clash(x) * 2, 0) + w[0].reduce((n, a) => n + w[1].reduce((m, b) => m + (against[pairKey(a, b)] ?? 0), 0), 0) * 0.4 + Math.abs(rate(w[0][0]) + rate(w[0][1]) - rate(w[1][0]) - rate(w[1][1])) + r() * 0.3 + (JSON.stringify(w) === not ? 50 : 0) })).sort((a, b) => a.c - b.c);
  const teams = ways[0].w.map((x) => (side(x[0]) === 1 || side(x[1]) === 0 ? [x[1], x[0]] : x)); return { teams, sat };
}
export const begin = (s, l, q, now = 0) => ({ ...s, live: { teams: l.teams, sat: l.sat, score: [0, 0], log: [], q, began: now } });
export const point = (s, k) => (over(s) ? s : { ...s, live: { ...s.live, score: s.live.score.map((n, i) => n + (i === k ? 1 : 0)), log: [...s.live.log, k] } });
export const back = (s) => { const l = s.live.log; if (!l.length) return s; const k = l.at(-1); return { ...s, live: { ...s.live, score: s.live.score.map((n, i) => n - (i === k ? 1 : 0)), log: l.slice(0, -1) } }; };
export const over = (s) => { const [a, b] = s.live.score; return Math.max(a, b) >= TO && Math.abs(a - b) >= 2; };
export const winner = (score) => (score[0] === score[1] ? null : score[0] > score[1] ? 0 : 1);
/* you can't crown yourself: the crown has to go to somebody on the side that won, and the other side chooses */
export function finish(s, { right = null, crown = null, now = 0 } = {}) {
  const g = s.live, w = winner(g.score); if (w === null) throw new Error("somebody has to win"); if (crown !== null && !g.teams[w].includes(crown)) throw new Error("the crown goes to somebody who won");
  return { ...s, games: [...s.games, { teams: g.teams, sat: g.sat, score: g.score, q: g.q, right, crown, took: Math.max(0, now - g.began) }], crown: crown ?? s.crown, live: null };
}
/* how long we've got, and about how many games that is */
export function clock(s, now) { if (!s.end) return { left: null, games: null }; const left = s.end - now, real = s.games.map((g) => g.took).filter((m) => m > 3 * 60e3 && m < 45 * 60e3), each = real.length ? real.reduce((a, b) => a + b, 0) / real.length + 2 * 60e3 : GUESS + 2 * 60e3; return { left, games: Math.max(0, Math.floor(left / each)) }; }
export const table = (s) => { const t = tally(s); return s.people.filter((p) => t[p.id].games || !p.gone).map((p) => ({ ...p, ...t[p.id] })).sort((a, b) => b.crowns - a.crowns || b.wins - a.wins || b.diff - a.diff || a.id - b.id); };
/* everybody goes home with something */
export function awards(s) {
  const t = table(s), got = new Map(), give = (p, title, why) => { if (p && !got.has(p.id)) got.set(p.id, { ...p, title, why }); }, best = (f, min = 1) => { const l = t.filter((p) => !got.has(p.id) && f(p) >= min).sort((a, b) => f(b) - f(a)); return l[0]; }, n = (x, w, ws = `${w}s`) => `${x} ${x === 1 ? w : ws}`; if (!s.games.length) return [];
  let p = best((x) => x.crowns); give(p, "Wears the crown home", p && `${n(p.crowns, "crown")}, and you can’t give yourself one`);
  p = best((x) => x.wins, 2); give(p, "Won the most", p && `${p.wins} out of ${p.games}`);
  p = best((x) => x.right); give(p, "Knows the book", p && `${n(p.right, "right answer")}`);
  p = best((x) => x.partners.size, 2); give(p, "Plays well with anybody", p && `won with ${p.partners.size} different partners`);
  p = best((x) => x.near); give(p, "Nearly", p && `lost ${p.near === 1 ? "a close one" : `${p.near} close ones`}`);
  p = best((x) => x.sat, 2); give(p, "Owed a coffee", p && `sat out ${p.sat} times`);
  p = best((x) => x.games, 3); give(p, "Didn’t stop", p && `${p.games} games`);
  for (const q of t) if (q.games) give(q, "Turned up and played", n(q.games, "game")); else give(q, "Kept the bench warm", "didn’t get a game"); return t.map((q) => got.get(q.id));
}
