// Public game details and the small, device-only score book. No names, accounts or score uploads.
export const games = {
  'air-mail': { title: 'Air Mail', unit: 'point', high: true, color: '#09496d' },
  'pencil-putt': { title: 'Pencil Putt', unit: 'stroke', color: '#075442' },
  'night-garden': { title: 'Night Garden', unit: 'turn', color: '#242564' }
};

export const daily = Object.keys(games);
export const dateKey = (d = new Date()) => d.toISOString().slice(0, 10).replaceAll('-', '');
export const toDate = key => new Date(key.slice(0, 4) + '-' + key.slice(4, 6) + '-' + key.slice(6) + 'T00:00:00Z');
export const dayLabel = key => toDate(key).toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', timeZone: 'UTC', ...(key.slice(0, 4) !== dateKey().slice(0, 4) && {year: 'numeric'})
});

// Work in UTC so crossing a daylight saving boundary never drops or repeats a day.
export function recentDays(today = dateKey()) {
  const end = toDate(today).getTime();
  return Array.from({length:7}, (_, i) => dateKey(new Date(end - (6 - i) * 86400000)));
}

function validDay(day) {
  const d = toDate(day);
  return Number.isFinite(d.valueOf()) && dateKey(d) === day && day <= dateKey();
}

// A saved link keeps working even after its date leaves the seven-day picker.
export function replayDay(hash) {
  const match = /^#day=(20\d{6})$/.exec(hash);
  return match && validDay(match[1]) ? match[1] : null;
}

export function challenge(hash, game) {
  const match = /^#c=(20\d{6})-(\d{1,7})$/.exec(hash);
  if (!match) return null;
  const [, day, raw] = match;
  if (!validDay(day)) return null;
  const score = Number(raw);
  if (!daily.includes(game) || score < (game === 'pencil-putt' ? 3 : 1)) return null;
  // Even a perfect 30-ring flight has a finite score. The first ten rings build the streak.
  if (game === 'air-mail' && (score < 100 || score > 6950 || score % 10)) return null;
  return {day, score};
}

export const beats = (game, score, other) => other == null || (games[game].high ? score > other : score < other);
export const format = (game, score) => score.toLocaleString('en-US') + ' ' + games[game].unit + (score === 1 ? '' : 's');

// A stable integer generator. Rendering and sound never consume the gameplay stream.
export function random(seed) {
  let state = Number(seed) >>> 0;
  return () => {
    state = (state + 0x6D2B79F5) | 0;
    let t = Math.imul(state ^ state >>> 15, 1 | state);
    t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

const volatile = new Map();
const prefix = 'on.arcade.v1.';
export function read(key, fallback = null) {
  if (volatile.has(key)) return volatile.get(key) ?? fallback;
  try { return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback; }
  catch { return fallback; }
}

export function write(key, value) {
  try {
    if (value == null) localStorage.removeItem(prefix + key);
    else localStorage.setItem(prefix + key, JSON.stringify(value));
    volatile.delete(key);
    return true;
  } catch {
    volatile.set(key, value);
    return false;
  }
}

// Older installs stored just one {day, ...} per game. On the next write, retain it
// alongside other dates. Completed scores have a separate, longer history.
function rounds(key) {
  const data = read(key);
  if (!data || typeof data !== 'object') return {};
  return typeof data.day === 'string' ? {[data.day]:data} : data;
}

export function readRound(key, day) {
  if (!recentDays().includes(day)) return null;
  const item = rounds(key)[day];
  return item?.day === day ? item : null;
}

export function saveRound(key, day, value) {
  const active = recentDays();
  if (!active.includes(day) || (value !== null && value?.day !== day)) return false;
  const previous = rounds(key);
  const next = {};
  for (const date of active) {
    const item = date === day ? value : previous[date];
    if (item?.day === date) next[date] = item;
  }
  return write(key, Object.keys(next).length ? next : null);
}

const valid = score => Number.isSafeInteger(score) && score > 0 && score < 1e7;
export function best(game, round) {
  const score = read(game)?.[round];
  return valid(score) ? score : null;
}

export function record(game, round, score) {
  const previous = best(game, round);
  if (!valid(score)) return {previous, improved:false, saved:false, best:previous};
  const improved = beats(game, score, previous);
  const scores = {...read(game), [round]: improved ? score : previous};
  // Keep practice records and at most a month of recent daily results.
  const days = Object.keys(scores).filter(key => /^20\d{6}$/.test(key)).sort().reverse();
  // Keep the round just played even for a challenge from an earlier month.
  while (days.length > 31) {
    const index = days.at(-1) === round ? days.length - 2 : days.length - 1;
    delete scores[days.splice(index, 1)[0]];
  }
  return {previous, improved, saved: write(game, scores), best: scores[round]};
}

// A three-game challenge travels in the URL fragment with a UTC date and scores.
// Validate every leg before using the link. These targets are friendly and self-reported.
export function shiftChallenge(hash) {
  const match = /^#shift=(20\d{6})-(\d{1,7})-(\d{1,7})-(\d{1,7})$/.exec(hash);
  if (!match) return null;
  const [, day, ...scores] = match;
  const targets = {};
  for (const [i, game] of daily.entries()) {
    const leg = challenge('#c=' + day + '-' + scores[i], game);
    if (!leg) return null;
    targets[game] = leg.score;
  }
  return {day, targets};
}

export function shiftUrl(day) {
  const hash = '#shift=' + day + '-' + daily.map(game => best(game, day)).join('-');
  return shiftChallenge(hash) ? 'https://officenoun.xyz/arcade/' + hash : null;
}

export const stamps = day => daily.filter(slug => best(slug, day) !== null);
export function nextGame(game, day) {
  const start = daily.indexOf(game);
  return [...daily.slice(start + 1), ...daily.slice(0, start)].find(slug => !best(slug, day));
}

export function challengeUrl(game, day, score) {
  return 'https://officenoun.xyz/arcade/' + game + '/#c=' + day + '-' + score;
}
