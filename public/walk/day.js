/* A day, as a line. Where it comes from (your finger, or a coin's last 24 hours), what kind of day it was,
   and how to fold one up small enough to go in a link. No network except day.coin(), and only when somebody asks. CC0. */
export const CAST = ['calculator', 'calendar', 'stapler', 'coffee', 'phone', 'mailbox', 'mouse', 'mug', 'pencil', 'laptop'];
export const OURS = '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu';
const { min, max, abs, round, floor } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v));

export const KIND = {
  down: { light: 'gold', say: ['bad day.', 'easy walk home.'] },
  up: { light: 'blue', say: ['good day.', 'long climb home.'] },
  flat: { light: 'rose', say: ['ordinary day.', 'nice walk home.'] },
  late: { light: 'blue', say: ['quiet day.', 'big finish.'] },
  early: { light: 'dawn', say: ['good morning.', 'easy walk since.'] },
  peak: { light: 'rose', say: ['up, then down.', 'nice view in the middle.'] },
  valley: { light: 'night', say: ['down, then up.', 'home by the valley.'] },
  bumpy: { light: 'storm', say: ['up and down all day.', 'good legs.'] },
};
/* how many real changes of mind: turns bigger than a quarter of the hill */
export function turns(points, big = .28) { let way = 0, top = points[0], low = points[0], n = 0; for (const p of points) { top = max(top, p); low = min(low, p); if (way >= 0 && top - p > big) { if (way > 0) n++; way = -1; low = p; } else if (way <= 0 && p - low > big) { if (way < 0) n++; way = 1; top = p; } } return n; }
/* points run 0 (lowest it got) to 1 (highest). quiet: it hardly moved. */
export function kind(points, quiet = false) {
  if (quiet) return 'flat'; const p = resample(points, 40), a = p[0], b = p[39], net = b - a, most = (i) => (p[i] - a) / net;
  if (turns(p) >= 3) return 'bumpy'; if (net >= .45) return most(29) < .4 ? 'late' : 'up'; if (net <= -.45) return p.indexOf(max(...p)) > 6 && p.indexOf(max(...p)) < 16 && 1 - a > .25 ? 'early' : 'down';
  let up = 0, dn = 0, where = 0; p.forEach((v, i) => { const d = v - (a + net * i / 39); if (d > up) { up = d; where = i; } dn = max(dn, -d); }); return up < dn ? 'valley' : where < 14 ? 'early' : 'peak';
}
export function resample(points, n = 40) { return Array.from({ length: n }, (_, i) => { const f = i / (n - 1) * (points.length - 1), k = min(points.length - 2, floor(f)); return points[k] + (points[k + 1] - points[k]) * (f - k); }); }
/* the size of the hill: a 5% day is a bump, a day that doubled fills the picture */
export const riseOf = (range) => clamp(Math.log1p(range) / Math.log1p(1.1), .1, 1);
export const seedOf = (text) => { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

const LIGHTS = ['gold', 'blue', 'rose', 'night', 'storm', 'dawn'], c36 = (v) => clamp(round(v * 35), 0, 35).toString(36);
export const pack = ({ points, rise, light, who }) => '1' + LIGHTS.indexOf(light) + who + c36(rise) + resample(points).map(c36).join('');
export function unpack(text) {
  const m = /^#?1([0-5])(\d)([0-9a-z])([0-9a-z]{40})$/.exec(text || ''); if (!m) return null;
  const raw = [...m[4]].map((c) => parseInt(c, 36) / 35), lo = min(...raw), hi = max(...raw), rise = parseInt(m[3], 36) / 35, points = raw.map((v) => (hi > lo ? (v - lo) / (hi - lo) : .5));
  return { points, rise, light: LIGHTS[m[1]], who: +m[2], kind: kind(points, hi === lo || rise < .13), seed: seedOf(m[4]) };
}
/* your finger. xy: [x, y] across the picture, 0 to 1, y down */
export function drawn(xy, who) {
  const xs = xy.map((p) => p[0]), x0 = min(...xs), x1 = max(...xs); if (xy.length < 4 || x1 - x0 < .45) return null;
  const sorted = [...xy].sort((a, b) => a[0] - b[0]), at = (x) => { let i = sorted.findIndex((p) => p[0] >= x); if (i <= 0) return sorted[i < 0 ? sorted.length - 1 : 0][1]; const [a, b] = [sorted[i - 1], sorted[i]]; return b[0] === a[0] ? b[1] : a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); };
  const raw = Array.from({ length: 40 }, (_, i) => 1 - at(x0 + (x1 - x0) * i / 39)), lo = min(...raw), hi = max(...raw), range = hi - lo, points = raw.map((v) => (range > .004 ? (v - lo) / range : .5)), k = kind(points, range < .045);
  return { points, ys: raw.map((v) => 1 - v), rise: clamp(range / .5, .1, 1), kind: k, light: KIND[k].light, who, seed: seedOf(points.map(c36).join('')) };
}
/* prices, oldest first, spread evenly over the day */
export function fromPrices(prices, extra) {
  const lo = min(...prices), hi = max(...prices), range = hi / lo - 1, points = prices.map((v) => (hi > lo ? (v - lo) / (hi - lo) : .5)), k = kind(points, range < .05);
  return { points, rise: riseOf(range), kind: k, light: KIND[k].light, change: prices[prices.length - 1] / prices[0] - 1, ...extra };
}
export const moved = (c) => (abs(c) < .005 ? 'no change' : (c > 0 ? 'up ' : 'down ') + round(abs(c) * 100) + '%');

/* an address, or a link with one in it. never a name: names get copied. */
export function address(text) { return /0x[0-9a-fA-F]{40}(?![0-9a-fA-F])/.exec(text)?.[0] ?? /(?:^|[^1-9A-HJ-NP-Za-km-z])([1-9A-HJ-NP-Za-km-z]{32,44})(?![1-9A-HJ-NP-Za-km-z])/.exec(text)?.[1] ?? null; }
const API = 'https://api.geckoterminal.com/api/v2/', same = (a, b) => (a.startsWith('0x') ? a.toLowerCase() === b.toLowerCase() : a === b);
/* the prices are free and shared, so sometimes they say not yet. ask again twice, politely. (a "not yet" arrives as a network error.) */
export async function prices(u, ask = fetch, wait = (ms) => new Promise((ok) => setTimeout(ok, ms))) {
  for (let i = 0; ; i++) { const r = await ask(u).catch(() => null); if (r?.ok) return r.json(); if (r && r.status !== 429 && r.status < 500) throw new Error('missing'); if (i === 2) throw new Error('busy'); await wait(2500 + i * 4000); }
}
export async function coin(addr, now = Date.now(), get = prices) {
  const found = (await get(API + 'search/pools?query=' + encodeURIComponent(addr))).data ?? [];
  const pools = found.map((p) => { const [net] = p.id.split('_'), side = ['base', 'quote'].find((s) => { const id = p.relationships?.[s + '_token']?.data?.id ?? ''; return same(addr, id.slice(id.lastIndexOf('_') + 1)); }); return { net: p.id.slice(0, p.id.lastIndexOf('_')) || net, pool: p.attributes.address, side, money: +p.attributes.reserve_in_usd || 0, name: p.attributes.name }; }).filter((p) => p.side).sort((a, b) => (a.side === b.side ? b.money - a.money : a.side === 'base' ? -1 : 1));
  if (!pools.length) throw new Error('missing');
  const p = pools[0], list = (await get(`${API}networks/${p.net}/pools/${p.pool}/ohlcv/minute?aggregate=15&limit=200&currency=usd&token=${p.side}`)).data.attributes.ohlcv_list.sort((a, b) => a[0] - b[0]);
  if (!list.length) throw new Error('missing');
  const sign = (p.name.split(' / ')[p.side === 'base' ? 0 : 1] || '').replace(/ [\d.]+%$/, '').trim();
  return fromPrices(slots(list, now), { coin: addr, sign: /^[A-Za-z0-9]{1,12}$/.test(sign) ? '$' + sign.toUpperCase() : 'this coin', seed: seedOf(addr + floor(now / 9e5)), who: same(addr, OURS) ? 0 : seedOf(addr) % 10 });
}
/* 96 quarters of an hour. nobody traded? then it's still wherever it was. */
export function slots(list, now) { const end = floor(now / 1000), out = []; let i = 0, last = null; for (let k = 0; k <= 96; k++) { const t = end - (96 - k) * 900; while (i < list.length && list[i][0] <= t) last = list[i++][4]; out.push(last); } const first = out.find((v) => v != null) ?? list[0][1]; return out.map((v) => v ?? first); }
