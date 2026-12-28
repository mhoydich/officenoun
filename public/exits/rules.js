// Shared by the static page, the calculator and the downloadable data.
export const LOW = 10, HIGH = 5000, START = 100;
const cents = n => Math.round(n * 100 + 1e-8);
const percentUnits = 1e6;
const whole = 100 * percentUnits;

export function amount(input, { percent = false, zero = false } = {}) {
  const value = String(input).trim();
  const raw = percent ? value.replace(/\s*%$/, "") : value.replace(/^\$\s*/, "");
  const pattern = percent ? /^(?:\d+|\d*\.\d{1,6})$/ : /^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{0,2})?|\.\d{1,2})$/;
  if (!pattern.test(raw)) return null;
  const n = Number(raw.replaceAll(",", ""));
  return (zero ? n >= 0 : n > 0) && n <= (percent ? 100 : 1e8) ? n : null;
}
export const roundToCent = n => cents(n) / 100;
export function money(n) {
  const rounded = roundToCent(Math.abs(n));
  const value = rounded.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(rounded) ? 0 : 2, maximumFractionDigits: 2 });
  return (n < 0 && rounded ? "−$" : "$") + value;
}
export const dollars = n => n >= 10 ? money(Math.round(n)) : money(n);
export const pct = share => Number((share * 100).toFixed(6)).toLocaleString("en-US", { maximumFractionDigits: 6 }) + "%";

/* Buyer fees come out of a fixed budget. A sell charge is [percent, flat dollars, optional minimum on percentage].
   Round the single eBay order fee to cents. Other percentage comparisons use unrounded values until display. */
export function walk(fee, budget) {
  if (fee.contract) {
    const p = fee.contract, cost = fee.takerRate * p * (1 - p);
    const contracts = Math.floor((budget + 1e-9) / (p + cost));
    const price = contracts * p, stays = 2 * contracts * cost;
    return { price, stays, out: budget - stays, share: budget ? 1 - stays / budget : 0, contracts };
  }
  const [buyRate, flat] = fee.buy ?? [0, 0];
  const price = Math.max(0, (budget - flat) / (1 + buyRate / 100));
  const cut = (fee.sell ?? []).reduce((sum, [rate, fixed, minimum = 0]) => {
    const extra = fee.smallOrder && price <= fee.smallOrder.through ? fee.smallOrder.flat : fixed;
    return sum + Math.max(price * rate / 100, minimum) + extra;
  }, 0);
  const out = Math.max(0, price - (fee.smallOrder ? roundToCent(cut) : cut));
  return { price, out, stays: budget - out, share: budget ? out / budget : 0 };
}

// This is an illustration of turnover with a fixed return, independent of the observed pack.
export function round(back, start, trips) {
  const rows = [];
  let left = start, spent = 0;
  for (let trip = 1; trip <= trips; trip += 1) {
    const price = left;
    spent += price;
    left *= back;
    rows.push({ trip, price, left, spent, lost: start - left });
  }
  return rows;
}
export const until = (back, share) => back >= 1 ? Infinity : back <= 0 ? 1 : Math.floor(Math.log(share) / Math.log(back) + 1e-10) + 1;

// The feed quotes insured values in dollars to cent precision. Its range ends are exclusive, the reader's are inclusive.
export function snapshot(machine) {
  const { price, instantBuyback: buyback, ev: mean, odds, tierRanges } = machine;
  const lines = Object.entries(odds).map(([tier, chance]) => {
    const { start, end } = tierRanges[tier];
    return { chance: Math.round(chance * whole) / percentUnits, worth: start, high: (cents(end) - 1) / 100 };
  });
  return { price, buyback, mean, lines };
}

// Never distribute missing odds or assume values are uniform within a band.
// A band entirely below cost is a certain loss. A band crossing cost is a possible loss.
export function pack({ price, buyback, lines, mean = null }) {
  const valid = (n, percent = false) => Number.isFinite(n) && n >= 0 && n <= (percent ? 100 : 1e8)
    && Math.abs(n - Math.round(n * (percent ? percentUnits : 100)) / (percent ? percentUnits : 100)) < 1e-10;
  if (!valid(price) || price < 0.01 || !valid(buyback, true) || !Array.isArray(lines) || !lines.length) return null;
  const rate = Math.round(buyback * percentUnits);
  const threshold = rate === 0 ? null : Number((BigInt(cents(price)) * BigInt(whole) + BigInt(rate) - 1n) / BigInt(rate)) / 100;
  let total = 0, certain = 0, possible = 0, min = 0, max = 0;
  for (const { chance, worth, high = worth } of lines) {
    if (!valid(chance, true) || !valid(worth) || !valid(high) || high < worth) return null;
    const weight = Math.round(chance * percentUnits);
    total += weight;
    min += worth * (weight / whole);
    max += high * (weight / whole);
    if (threshold === null || high < threshold) certain += weight;
    if (threshold === null || worth < threshold) possible += weight;
  }
  if (total !== whole || (mean !== null && (!Number.isFinite(mean) || mean < min - 1e-8 || mean > max + 1e-8))) return null;
  const average = mean ?? (min === max || !rate ? min : null);
  const paid = average === null ? null : average * rate / whole;
  return { dollars: paid, min: min * rate / whole, max: max * rate / whole, behind: certain / whole, possible: possible / whole, threshold };
}

export const lossRange = result => result.behind === result.possible ? pct(result.behind) : pct(result.behind) + " to " + pct(result.possible);

export function receipt(rows) {
  const hidden = Math.max(0, rows.length - 8);
  const lines = rows.slice(hidden).map(r => [`pack ${r.trip}`, money(r.price)]);
  if (hidden) lines.unshift([`first ${hidden}`, money(rows[hidden - 1].spent)]);
  return lines;
}

export function tally(row) {
  if (!row) return `You have ${money(START)}. The register is at $0.`;
  return `After ${row.trip} ${row.trip === 1 ? "pack" : "packs"}, you have ${money(row.left)} left. You’ve lost ${money(row.lost)}. The register shows ${money(row.spent)} in sales.`;
}
