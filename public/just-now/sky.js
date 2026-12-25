/* El Segundo clock, sunrise/sunset, sun altitude, and moon phase. Pure math, no DOM. */

export const TZ = "America/Los_Angeles";
export const LAT = 33.9192;
export const LON = -118.4165;
export const DAY_MS = 86_400_000;

const RAD = Math.PI / 180;
const DEG = 180 / Math.PI;

const fmtParts = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hourCycle: "h23"
});

const fmtShortDay = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "short",
  day: "numeric"
});

const fmtLongDay = new Intl.DateTimeFormat("en-US", {
  timeZone: "UTC",
  month: "long",
  day: "numeric"
});

export function isIsoDay(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function pacificParts(ms = Date.now()) {
  const parts = Object.fromEntries(fmtParts.formatToParts(new Date(ms)).map((p) => [p.type, p.value]));
  const year = Number(parts.year);
  const month = Number(parts.month);
  const day = Number(parts.day);
  const hour = Number(parts.hour) % 24;
  const minute = Number(parts.minute);
  const second = Number(parts.second);
  const iso = `${parts.year}-${parts.month}-${parts.day}`;
  const minutesOfDay = hour * 60 + minute + second / 60;
  return { year, month, day, hour, minute, second, iso, minutesOfDay };
}

/** Exact UTC ms for 00:00:00 on isoDate in America/Los_Angeles (handles PST/PDT). */
export function pacificMidnightMs(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  let guess = Date.UTC(y, m - 1, d, 8, 0, 0);
  for (let i = 0; i < 3; i++) {
    const p = pacificParts(guess);
    const dayDiff = Math.round((Date.UTC(p.year, p.month - 1, p.day) - Date.UTC(y, m - 1, d)) / DAY_MS);
    const errMs = (dayDiff * 1440 + p.hour * 60 + p.minute) * 60_000 + p.second * 1000;
    if (errMs === 0) break;
    guess -= errMs;
  }
  return guess;
}

export function shiftIsoDay(isoDate, deltaDays) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const yy = String(dt.getUTCFullYear()).padStart(4, "0");
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function lastDays(todayIso, count = 7) {
  const out = [];
  for (let i = 0; i < count; i++) out.push(shiftIsoDay(todayIso, -i));
  return out;
}

export function dayLabel(isoDate, long = false) {
  if (!isIsoDay(isoDate)) return String(isoDate || "");
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (long ? fmtLongDay : fmtShortDay).format(dt).toLowerCase();
}

export function formatClock(minutesOfDay) {
  const total = Math.max(0, Math.min(1439, Math.floor(minutesOfDay)));
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  const h12 = h24 % 12 || 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h24 < 12 ? "am" : "pm"}`;
}

const norm360 = (deg) => ((deg % 360) + 360) % 360;
const julianDay = (ms) => ms / 86_400_000 + 2440587.5;

function solarAtJd(jd) {
  const T = (jd - 2451545.0) / 36525.0;
  const L0 = norm360(280.46646 + T * (36000.76983 + 0.0003032 * T));
  const M = norm360(357.52911 + T * (35999.05029 - 0.0001537 * T));
  const Mr = M * RAD;
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = (1.914602 - T * (0.004817 + 0.000014 * T)) * Math.sin(Mr)
    + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr)
    + 0.000289 * Math.sin(3 * Mr);
  const trueLon = L0 + C;
  const omega = 125.04 - 1934.136 * T;
  const lambda = trueLon - 0.00569 - 0.00478 * Math.sin(omega * RAD);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(omega * RAD);
  const dec = Math.asin(Math.sin(eps * RAD) * Math.sin(lambda * RAD));
  const y = Math.tan((eps * RAD) / 2) ** 2;
  const L0r = L0 * RAD;
  const eqTime = 4 * DEG * (
    y * Math.sin(2 * L0r)
    - 2 * e * Math.sin(Mr)
    + 4 * e * y * Math.sin(Mr) * Math.cos(2 * L0r)
    - 0.5 * y * y * Math.sin(4 * L0r)
    - 1.25 * e * e * Math.sin(2 * Mr)
  );
  return { lambda, eps, dec, eqTime };
}

/** Sunrise, sunset, and solar noon in minutes from Pacific midnight for El Segundo. */
export function sunTimes(isoDate) {
  const midMs = pacificMidnightMs(isoDate);
  const nextMidMs = pacificMidnightMs(shiftIsoDay(isoDate, 1));
  const dayLengthMin = Math.round((nextMidMs - midMs) / 60_000);
  const noonGuessMs = midMs + 12 * 3_600_000;
  const s = solarAtJd(julianDay(noonGuessMs));
  const latR = LAT * RAD;
  const cosH = (Math.cos(90.833 * RAD) / (Math.cos(latR) * Math.cos(s.dec))) - Math.tan(latR) * Math.tan(s.dec);
  const haDeg = Math.acos(Math.max(-1, Math.min(1, cosH))) * DEG;

  const [y, m, d] = isoDate.split("-").map(Number);
  const utcZeroMs = Date.UTC(y, m - 1, d, 0, 0, 0);
  const noonUtcMin = 720 - 4 * LON - s.eqTime;
  const upUtcMin = noonUtcMin - 4 * haDeg;
  const downUtcMin = noonUtcMin + 4 * haDeg;

  const toPacMin = (utcMin) => (utcZeroMs + utcMin * 60_000 - midMs) / 60_000;
  const up = Math.round(toPacMin(upUtcMin));
  const down = Math.round(toPacMin(downUtcMin));
  const noon = Math.round(toPacMin(noonUtcMin));
  return {
    up: Math.max(240, Math.min(dayLengthMin - 240, up)),
    down: Math.max(600, Math.min(dayLengthMin - 60, down)),
    noon
  };
}

/** Solar altitude (degrees) at timestamp ms in El Segundo. */
export function sunAltitude(ms) {
  const jd = julianDay(ms);
  const s = solarAtJd(jd);
  const utc = new Date(ms);
  const utcMin = utc.getUTCHours() * 60 + utc.getUTCMinutes() + utc.getUTCSeconds() / 60;
  const tst = ((utcMin + s.eqTime + 4 * LON) % 1440 + 1440) % 1440;
  const ha = (tst / 4 - 180) * RAD;
  const latR = LAT * RAD;
  const sinAlt = Math.sin(latR) * Math.sin(s.dec) + Math.cos(latR) * Math.cos(s.dec) * Math.cos(ha);
  return Math.asin(Math.max(-1, Math.min(1, sinAlt))) * DEG;
}

/** Moon phase name, illuminated fraction (0..1), and altitude (degrees) in El Segundo. */
export function moonState(ms) {
  const jd = julianDay(ms);
  const d = jd - 2451545.0;
  const s = solarAtJd(jd);

  // Low-precision lunar coordinates (Meeus / Schlyter)
  const L = norm360(218.316 + 13.176396 * d);
  const Mm = norm360(134.963 + 13.064993 * d);
  const F = norm360(93.272 + 13.229350 * d);
  const lon = norm360(L + 6.289 * Math.sin(Mm * RAD));
  const lat = 5.128 * Math.sin(F * RAD);

  const epsR = s.eps * RAD;
  const lonR = lon * RAD;
  const latR = lat * RAD;
  const ra = Math.atan2(Math.sin(lonR) * Math.cos(epsR) - Math.tan(latR) * Math.sin(epsR), Math.cos(lonR));
  const dec = Math.asin(Math.sin(latR) * Math.cos(epsR) + Math.cos(latR) * Math.sin(epsR) * Math.sin(lonR));

  const gmst = norm360(280.46061837 + 360.98564736629 * d);
  const lst = norm360(gmst + LON) * RAD;
  const ha = lst - ra;
  const obsLat = LAT * RAD;
  const alt = Math.asin(Math.max(-1, Math.min(1,
    Math.sin(obsLat) * Math.sin(dec) + Math.cos(obsLat) * Math.cos(dec) * Math.cos(ha)
  ))) * DEG;

  // Elongation from sun (0 = new, 180 = full)
  const elong = norm360(lon - s.lambda);
  const illum = (1 - Math.cos(elong * RAD)) / 2;

  let phase;
  if (elong < 14 || elong >= 346) phase = "new moon";
  else if (elong < 76) phase = "waxing crescent moon";
  else if (elong < 104) phase = "first quarter moon";
  else if (elong < 166) phase = "waxing gibbous moon";
  else if (elong < 194) phase = "full moon";
  else if (elong < 256) phase = "waning gibbous moon";
  else if (elong < 284) phase = "last quarter moon";
  else phase = "waning crescent moon";

  return { phase, illum, alt, elong };
}

/** One true sentence about what the sun or moon was doing in El Segundo at timestamp ms. */
export function skyNow(ms) {
  const p = pacificParts(ms);
  const times = sunTimes(p.iso);
  const alt = sunAltitude(ms);
  const moon = moonState(ms);
  const m = p.minutesOfDay;

  let line;
  if (Math.abs(m - times.up) <= 8) {
    line = "the sun was coming up over el segundo";
  } else if (Math.abs(m - times.down) <= 8) {
    line = "the sun was going down over the sea in el segundo";
  } else if (Math.abs(m - times.noon) <= 10) {
    line = `the sun was at its highest (${Math.round(alt)}°) over el segundo`;
  } else if (m >= times.up - 35 && m < times.up - 8) {
    line = "first light was coming in over el segundo";
  } else if (m > times.down + 8 && m <= times.down + 35) {
    line = "dusk was settling over el segundo";
  } else if (alt > 0) {
    if (alt < 10 && m > times.noon) line = "the sun was low over the sea in el segundo";
    else line = `the sun was ${Math.round(alt)}° up over el segundo`;
  } else if (moon.alt > 0 && moon.phase !== "new moon") {
    line = moon.phase === "full moon"
      ? "the full moon was up over el segundo"
      : `a ${moon.phase} was up over el segundo`;
  } else if (moon.phase === "full moon") {
    line = "it was a full moon night in el segundo";
  } else {
    line = "it was dark over el segundo";
  }

  return { ...times, alt, moon, line, iso: p.iso, minute: m };
}
