// the clock, the number, and who gets there first. nothing in here draws anything.
// it's all whole numbers and plain arithmetic, so the same number gives the same race on every machine.
(() => {
  const EPOCH = Date.UTC(2026, 11, 24, 22, 0, 0), EVERY = 300000;      // race 1 has the five minutes from 2 pm in el segundo on december 24
  const AT = { parade: 70, gate: 100, number: 113, off: 115 };         // seconds into a race's five minutes
  const LAP = 400, DIST = 405, FURLONG = LAP / 6;                      // in lengths. the gate's five behind the post, so it's a lap and a bit
  const CHAIN = "52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971", GENESIS = 1692803367;

  const raceNumber = (ms) => Math.floor((ms - EPOCH) / EVERY) + 1, start = (n) => EPOCH + (n - 1) * EVERY;
  // drand puts one out every three seconds. ours is the first at or after 113 seconds in
  const round = (n) => Math.ceil((start(n) / 1000 + AT.number - GENESIS) / 3) + 1, roundTime = (r) => (GENESIS + (r - 1) * 3) * 1000;
  const isNumber = (hex) => typeof hex === "string" && /^[0-9a-f]{64}$/.test(hex);

  function sfc32(a, b, c, d) {
    const next = () => { a |= 0; b |= 0; c |= 0; d |= 0; const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0; return (t >>> 0) / 4294967296; };
    for (let i = 0; i < 16; i++) next(); return next;
  }
  const fromHex = (hex, n) => { const w = Array.from({ length: 8 }, (_, i) => parseInt(hex.slice(i * 8, i * 8 + 8), 16) | 0); return sfc32(w[0] ^ w[4], w[1] ^ w[5], w[2] ^ w[6], (w[3] ^ w[7]) + Math.imul(n, 0x9e3779b1)); };
  const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // who's in it. three races at a time: everybody sits out exactly one of the three. runs[0] is stall one
  function field(n) {
    n = Math.max(1, n); const guest = (window.GUEST_RACES || {})[n] || (window.DAY_RACES || {})[n]; if (guest) return { runs: guest.runs.slice(), rests: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].filter((h) => !guest.runs.includes(h)) };
    const all = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], sfc32(Math.floor((n - 1) / 3), 1224, 12, 8)), k = (n - 1) % 3 * 4, rests = all.slice(k, k + 4);
    return { runs: shuffle(all.filter((h) => !rests.includes(h)), sfc32(n, 1224, 8, 1)), rests };
  }

  const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x)), bump = (x) => (x <= -1 || x >= 1 ? 0 : (1 - x * x) * (1 - x * x));
  const STEP = .1, LONG = 104, V = 5.93, GO = 2.4;                     // seconds a step, seconds worked out, lengths a second, seconds to get up to speed
  const memo = (f, most) => { const m = new Map(); return (...a) => { const k = a.join(); if (!m.has(k)) { if (m.size >= most) m.delete(m.keys().next().value); m.set(k, f(...a)); } return m.get(k); }; };
  // out of the gate everybody's a bit ragged. that comes from the race's number on the clock, so it's the same with or without the other number, and it's gone in ten seconds or so
  const jostle = (n) => { const r = sfc32(n, 3, 1, 4), a = Array.from({ length: 8 }, () => (r() - .5) * 1.7); return (i, t) => a[i] * bump((t - 5.7) / 4.7); };
  const reader = (P) => (i, t) => { if (t <= 0) return 0; const k = Math.min(P[i].length - 2, Math.floor(t / STEP)), f = Math.min(1, t / STEP - k); return P[i][k] + (P[i][k + 1] - P[i][k]) * f; };

  // the race. every stall gets the same dice: some early foot, two or three surges, a quiet patch, and legs that go in the last furlong
  const run = memo((n, hex) => {
    const r = fromHex(hex, n), pace = 1 + (r() - .5) * .1, two = () => r() - r(), rag = jostle(n), P = [], T = [];
    for (let i = 0; i < 8; i++) {
      const base = two() * .0082, foot = two() * .042, s = [];
      for (let k = 0; k < 3; k++) { const at = 10 + k * 18 + r() * 16, wide = 5 + r() * 5, much = .014 + r() * .042, yes = r(); if (k !== 1 || yes < .55) s.push([at, wide, much]); }
      s.push([14 + r() * 42, 5 + r() * 6, -.011 - r() * .027]);
      const spent = s.reduce((a, x) => a + x[1] * x[2], 0), tire = .012 + r() * .069 + Math.max(0, spent) * .035 + Math.max(0, foot) * .3;
      const p = new Float64Array(Math.round(LONG / STEP) + 1); let x = 0, home = 0;
      for (let k = 1; k < p.length; k++) {
        const t = (k - .5) * STEP, own = ease((t - 2) / 3); let v = 1 + own * base + own * foot * (1 - ease((t - 5) / 7)); for (const [a, w, m] of s) v += own * m * bump((t - a) / w);
        v *= 1 - tire * ease((x - (DIST - FURLONG * 1.05)) / (FURLONG * .9)); if (x > DIST) v *= 1 - .62 * ease((x - DIST) / 26);
        const go = V * pace * ease(t / GO) * v * STEP; if (!home && x + go >= DIST) home = (k - 1) * STEP + (DIST - x) / go * STEP; x += go; p[k] = x + rag(i, k * STEP);
      }
      P.push(p); T.push(home);
    }
    const order = [0, 1, 2, 3, 4, 5, 6, 7].sort((a, b) => T[a] - T[b] || a - b), pos = reader(P);
    return { n, hex, T, order, pos, first: T[order[0]], last: T[order[7]] };
  }, 24);

  // no number, no race. they go round together, and nobody's in front when it matters
  const loose = memo((n) => {
    const r = sfc32(n, 7, 7, 7), a = Array.from({ length: 8 }, () => [r(), r(), r()]), P = a.map(() => new Float64Array(Math.round(LONG / STEP) + 1)), rag = jostle(n); let x = 0;
    for (let k = 1; k < P[0].length; k++) { const t = (k - .5) * STEP; x += V * ease(t / GO) * (x > DIST ? 1 - .62 * ease((x - DIST) / 26) : 1) * STEP; a.forEach(([p, q, u], i) => { P[i][k] = x + rag(i, k * STEP) + ease((t - 2) / 4) * ((p - .5) * 1.8 * bump((t - 22) / 20) + (q - .5) * 1.8 * bump((t - 40) / 18) + (u - .5) * bump((t - 54) / 12)); }); }
    return { n, hex: null, pos: reader(P), first: 69.6, last: 69.6 };
  }, 8);

  // when each bit after the race starts, in seconds into the five minutes
  const after = (x) => { const photo = AT.off + x.last + 1.1; return { home: AT.off + x.first, photo, board: photo + 10, five: photo + 46 }; };
  window.RACE = { EPOCH, EVERY, AT, LAP, DIST, FURLONG, CHAIN, GENESIS, raceNumber, start, round, roundTime, isNumber, sfc32, shuffle, ease, bump, field, run, loose, after };
})();
