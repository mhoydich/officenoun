/* where the sun is, from the tilt of the earth. NOAA's sums. nothing in here looks anything up */
const R = Math.PI / 180, DAY = 864e5, SET = -.833; /* the top edge, bent by the air */
function tilt(ms) {
  const t = (ms / DAY + 2440587.5 - 2451545) / 36525, L = (280.46646 + t * (36000.76983 + .0003032 * t)) % 360, M = (357.52911 + t * (35999.05029 - .0001537 * t)) * R, e = .016708634 - t * (.000042037 + .0000001267 * t);
  const C = Math.sin(M) * (1.914602 - t * (.004817 + .000014 * t)) + Math.sin(2 * M) * (.019993 - .000101 * t) + Math.sin(3 * M) * .000289, om = (125.04 - 1934.136 * t) * R, lam = (L + C - .00569 - .00478 * Math.sin(om)) * R;
  const eps = (23 + (26 + (21.448 - t * (46.815 + t * (.00059 - t * .001813))) / 60) / 60 + .00256 * Math.cos(om)) * R, dec = Math.asin(Math.sin(eps) * Math.sin(lam)), y = Math.tan(eps / 2) ** 2, l = L * R;
  return { dec, eq: 4 / R * (y * Math.sin(2 * l) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(2 * l) - .5 * y * y * Math.sin(4 * l) - 1.25 * e * e * Math.sin(2 * M)) };
}
/* minutes past this place's own noon, from -720 to 720 */
const since = (lon, ms) => { const m = (ms % DAY) / 6e4 + 4 * lon + tilt(ms).eq - 720; return ((m + 720) % 1440 + 1440) % 1440 - 720; };
export function altitude(lat, lon, ms) { const h = since(lon, ms) / 4 * R, { dec } = tilt(ms); return Math.asin(Math.sin(lat * R) * Math.sin(dec) + Math.cos(lat * R) * Math.cos(dec) * Math.cos(h)) / R; }
export const afternoon = (lon, ms) => since(lon, ms) >= 0;
const noonOf = (lon, ms) => ms - since(lon, ms) * 6e4;
/* the sunset on the day this is the noon of, give or take. null if it doesn't set: up says whether that's because it stays up */
function setOn(lat, lon, about) {
  let at = noonOf(lon, about);
  for (let i = 0; i < 5; i++) { const { dec } = tilt(at), noon = noonOf(lon, at), cos = (Math.sin(SET * R) - Math.sin(lat * R) * Math.sin(dec)) / (Math.cos(lat * R) * Math.cos(dec)); if (cos > 1 || cos < -1) return { ms: null, up: cos < -1 }; at = noon + Math.acos(cos) / R * 4 * 6e4; }
  return { ms: at, up: false };
}
/* today's: the one that's coming, or the one that's just been, for an hour and a half. then tomorrow's, and the one a month on */
export function sunsets(lat, lon, now) {
  const noon = noonOf(lon, now); let i = -1, a; for (; i < 3; i++) { a = setOn(lat, lon, noon + i * DAY); if (a.ms && now < a.ms + 54e5) break; if (!a.ms && i >= 0) break; }
  if (!a.ms) { const up = a.up; for (let k = i; k < 400; k++) { const b = setOn(lat, lon, noon + k * DAY); if (b.ms) return { none: true, up, back: b.ms }; } return { none: true, up, back: null }; }
  const next = setOn(lat, lon, noon + (i + 1) * DAY).ms, month = setOn(lat, lon, noon + (i + 30) * DAY).ms;
  return { none: false, ms: a.ms, gone: now >= a.ms, next, later: next ? Math.round((next - a.ms - DAY) / 1000) : null, month: month ? Math.round((month - a.ms - 30 * DAY) / 6e4) : null };
}
