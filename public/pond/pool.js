// An ordinary pool is two buckets, coins and money, and the two multiplied together stay the same.
// So everything here follows from one number: how much money is in the money bucket.
export const FITS = .95; // a frog fits if it gets in and out again for under a nickel on the dollar

/** How far the price moves when a frog this size lands. .1 is up 10%. */
export const splash = (frog, deep) => (1 + frog / deep) ** 2 - 1;
/** What climbs back out if everybody goes home first and the price drifts back to where it was. */
export const climbs = (frog, deep) => frog * deep / (deep + 2 * frog);
/** The biggest frog that fits. */
export const biggest = (deep, keep = FITS) => deep * (1 / keep - 1) / 2;

export const verdict = (frog, deep) => {
  const lost = 1 - climbs(frog, deep) / frog;
  if (lost < .004) return ['in there somewhere.', 'you may have to look for it.'];
  if (lost <= 1 - FITS + 1e-9) return ['fits.', 'room to turn round.'];
  if (lost < .15) return ['a squeeze.', 'the water comes up over the edge.'];
  if (lost < .5) return ['too big.', 'most of the pond is on the grass.'];
  return ['that’s a pond on a frog.', 'there’s hardly any water left to get out through.'];
};

const near = (n) => { if (!(n > 0)) return 0; const k = 10 ** Math.max(0, Math.floor(Math.log10(n)) - 2); return Math.round(n / k) * k; };
export const dollars = (n) => {
  if (n < 10) return '$' + (Math.round(n * 100) / 100).toFixed(n % 1 && n < 10 ? 2 : 0);
  const v = near(n);
  for (const [size, tail] of [[1e12, ' trillion'], [1e9, ' billion'], [1e6, ' million']]) if (v >= size) return '$' + +(v / size).toFixed(2) + tail;
  return '$' + Math.round(v).toLocaleString('en-US');
};
export const percent = (n) => (n >= 9.995 ? Math.round(n + 1).toLocaleString('en-US') + ' times over' : n >= .0995 ? Math.round(n * 100) + '%' : n >= .00095 ? (n * 100).toFixed(1) + '%' : 'hardly at all');

const SHAPED = /^(v3|v4|clmm|dlmm|wp|cl|slipstream)$/i;
/** The deepest pond in a DexScreener answer, for the coin itself and never for a pool that is only priced in it. */
export const deepest = (answer, address) => {
  const same = (a) => String(a || '').toLowerCase() === String(address).toLowerCase(), ours = (answer?.pairs || []).filter((p) => same(p.baseToken?.address));
  const money = (p) => { const rate = Number(p.priceUsd) / Number(p.priceNative), side = Number(p.liquidity?.quote) * rate; return side > 0 && Number.isFinite(side) ? side : Number(p.liquidity?.usd) / 2 || 0; };
  const best = ours.map((p) => ({ p, deep: money(p) })).filter((x) => x.deep > 0).sort((a, b) => b.deep - a.deep)[0];
  if (!best) return { deep: 0, curve: ours.some((p) => /pumpfun|launch/i.test(p.dexId || '')) };
  const sign = String(best.p.baseToken.symbol || '').replace(/[^\p{L}\p{N}._-]/gu, '').slice(0, 14);
  return { deep: best.deep, sign: sign ? '$' + sign : 'that coin', shaped: (best.p.labels || []).some((l) => SHAPED.test(l)) };
};
export const look = async (address, get = (u) => fetch(u), wait = (ms) => new Promise((r) => setTimeout(r, ms))) => {
  for (const pause of [0, 1500, 4000]) {
    if (pause) await wait(pause);
    let r; try { r = await get('https://api.dexscreener.com/latest/dex/tokens/' + encodeURIComponent(address)); } catch { continue; }
    if (r.ok) return deepest(await r.json(), address);
    if (r.status !== 429 && r.status < 500) break;
  }
  throw new Error('busy');
};
