// The counting for /swing/. The build, the page and the tests all use this file.
export const AD = 1798058285;                 // the ad showed, 12:38:05 pm Pacific, December 23, 2026
export const END = AD + 12 * 3600;            // 12:38:05 am, December 24
export const PRICE = 99;
export const RATE = 0.009;                    // about 90 cents of every $100 traded
export const START = (Math.floor(AD / 300) + 1) * 300;  // 12:40 pm. the five minutes the ad fell in count as before
export const STOP = Math.floor(END / 300) * 300;        // 12:35 am. the five minutes it ended in are not counted
export const FEED = "https://api.geckoterminal.com/api/v2/networks/solana/pools/Fk56jfsWWSTWuxpbdBC6aWgjdKaSAC4EMhTTPkFoeURu/ohlcv/minute?aggregate=5&limit=300&currency=usd&before_timestamp=" + (STOP + 300);
const H = 3600;

// GeckoTerminal rows are [unix, open, high, low, close, volume], newest first, empty stretches left out.
// Returns {taken, candles: [[unix, close, volume]] oldest first}, or null if the answer can't be counted from.
export function parse(body, taken) {
  const list = body?.data?.attributes?.ohlcv_list;
  if (!Array.isArray(list)) return null;
  const all = list.filter((r) => Array.isArray(r) && [r[0], r[4], r[5]].every((n) => Number.isFinite(n) && n >= 0))
    .map((r) => [r[0], r[4], r[5]]).sort((a, b) => a[0] - b[0]);
  if (!all.length || all[0][0] > START - 6 * H) return null;
  // keep from a day's edge before the six hours, so there is always an earlier price
  const first = all.findLastIndex((c) => c[0] < START - 6 * H);
  return { taken: Math.floor(taken), candles: all.slice(Math.max(0, first)).map((c) => [c[0], c[1], Math.round(c[2] * 100) / 100]) };
}

export function count(data) {
  const { candles, taken } = data;
  const sum = (from, to) => candles.reduce((n, c) => (c[0] >= from && c[0] < to ? n + c[2] : n), 0);
  const cut = Math.min(Math.max(taken, START), STOP);
  const hours = (cut - START) / H;
  const since = sum(START, cut);
  const hourBefore = sum(START - H, START), sixAverage = sum(START - 6 * H, START) / 6;
  const extraHour = since - hourBefore * hours, extraSix = since - sixAverage * hours;
  const strict = Math.min(extraHour, extraSix);
  const last = (before) => candles.findLast((c) => c[0] < before)?.[1];
  const priceStart = last(START), priceNow = last(STOP);
  const bars = Array.from({ length: 18 }, (_, i) => {
    const from = START + (i - 6) * H, to = Math.min(from + H, STOP);
    return { from, volume: sum(from, Math.min(to, Math.max(taken, from))), state: taken >= to ? "done" : taken > from ? "part" : "ahead" };
  });
  const over = taken >= END;
  const earned = strict * RATE;
  return {
    taken, hours, since, hourBefore, sixAverage, extraHour, extraSix, strict, earned, over,
    rang: earned >= PRICE, position: Math.min(1, Math.max(0, earned / PRICE)),
    stricter: extraHour === extraSix ? "" : extraHour < extraSix ? "hour" : "six",
    hourAfter: cut >= START + H ? sum(START, START + H) : null,
    priceChange: priceStart && priceNow ? (priceNow / priceStart - 1) * 100 : null,
    bars
  };
}

const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
export const money = (n) => (Math.round(n) < 0 ? "\u2212$" : "$") + whole.format(Math.abs(Math.round(n)));
// cents, rounded down, so it never reads $99.00 before it gets there
const two = new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const cents = (n) => { const c = Math.floor(n * 100 + 1e-7) / 100; return (c < 0 ? "\u2212$" : "$") + two.format(Math.abs(c)); };
const clockFace = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" });
const calendar = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", month: "long", day: "numeric" });
export const at = (unix) => clockFace.format(unix * 1000).toLowerCase().replace(/\s/g, " ");
export const day = (unix) => calendar.format(unix * 1000).toLowerCase();

// Every number and changing sentence on the page, as text. `now` is the reader's clock.
export function view(data, now = data.taken) {
  const c = count(data);
  const behind = c.strict < 0, none = c.hours === 0;
  const name = c.stricter === "six" ? "the six hours before" : "the hour before";
  const percent = c.priceChange === null ? null : Math.abs(c.priceChange).toFixed(1);
  const stale = !c.over && now >= END;
  const verdict = c.over ? (c.rang ? "that's the bell." : "it didn't ring.")
    : stale ? "the twelve hours are up."
    : c.rang ? "it's ringing. it can still come back down."
    : none ? "the count starts at 12:40 pm."
    : "still swinging.";
  const text = {
    verdict,
    earned: cents(c.earned),
    earnedLabel: c.over ? "the ad earned back" : "the ad has earned back",
    earnedOf: `of the $${PRICE} it cost, counted the strict way.` + (behind ? " that is less than nothing." : ""),
    asof: `${c.over ? "final. " : ""}numbers as of ${at(c.taken)}, ${day(c.taken)}.` + (stale ? " taken before the end." : c.over ? "" : " the count stops at 12:38 am, december 24."),
    since: money(c.since),
    hours: c.hours < 1 ? `${Math.round(c.hours * 60)} minutes` : `${c.hours.toFixed(1)} hours`,
    extraHour: money(c.extraHour),
    extraSix: money(c.extraSix),
    rateHour: `it did ${money(c.hourBefore)} in that hour.`,
    rateSix: `it averaged ${money(c.sixAverage)} an hour.`,
    useHour: c.stricter === "hour" ? "the stricter one. the weight uses this." : "",
    useSix: c.stricter === "six" ? "the stricter one. the weight uses this." : "",
    plain: none ? "nothing to compare yet."
      : behind ? `against ${name}, there has been ${money(-c.strict)} less trading than if nothing had changed. the number is below zero.`
      : `against ${name}, there has been ${money(c.strict)} more trading than if nothing had changed. it needs about $11,000.`,
    hourBefore: money(c.hourBefore),
    hourAfter: c.hourAfter === null ? "not yet" : money(c.hourAfter),
    times: c.hourAfter === null || !c.hourBefore ? "" : `${(c.hourAfter / c.hourBefore).toFixed(1)} times as much, by our count.`,
    price: percent === null ? "not known" : percent === "0.0" ? "the same" : `${percent}% ${c.priceChange < 0 ? "lower" : "higher"}`,
    priceLabel: c.over ? "the price at the end, against the price at the start" : "the price now, against the price at the start"
  };
  const top = Math.max(c.hourBefore, c.sixAverage, ...c.bars.map((b) => b.volume), 1);
  text.tallest = `the tallest hour here is ${money(Math.max(...c.bars.map((b) => b.volume)))}.`;
  return {
    ...c, text, top,
    bars: c.bars.map((b, i) => ({ ...b, height: (b.volume / top) * 100, label: `${at(b.from)}`, value: b.state === "ahead" ? "not yet" : money(b.volume) + (b.state === "part" ? " so far" : ""), after: i >= 6 })),
    lines: { hour: (c.hourBefore / top) * 100, six: (c.sixAverage / top) * 100 }
  };
}
