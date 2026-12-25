// Pure drawing & timing engine for DUCKS IN A ROW (officenoun.xyz/ducks).
// Exposes window.draw(ctx, ms, phone, of, width, height) with zero DOM or page dependencies.
// Every position, color, and scheduled sound event derives purely from ms. CC0.
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const GROUND_FROM_BOTTOM = 112; // CSS px from bottom of screen to the sidewalk walking line
  const MOTHER_PX = 128;          // 32 * 4 CSS px
  const DUCKLING_PX = 64;         // 32 * 2 CSS px (exact half mother's size)
  const HORSE_Z = 3;              // 56*3 x 34*3 horse, 32*3 rider

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  };
  const easeIn = (t) => {
    const c = clamp(t, 0, 1);
    return c * c;
  };
  const easeOut = (t) => {
    const c = clamp(t, 0, 1);
    return 1 - (1 - c) * (1 - c);
  };

  // ---- El Segundo light (flat midcentury bands, derived strictly from ms) ----------------------------
  const parseHex = (c) => [
    parseInt(c.slice(1, 3), 16),
    parseInt(c.slice(3, 5), 16),
    parseInt(c.slice(5, 7), 16)
  ];
  const mixHex = (a, b, t) => {
    const p = parseHex(a), q = parseHex(b);
    const r = Math.round(p[0] + (q[0] - p[0]) * t).toString(16).padStart(2, "0");
    const g = Math.round(p[1] + (q[1] - p[1]) * t).toString(16).padStart(2, "0");
    const bl = Math.round(p[2] + (q[2] - p[2]) * t).toString(16).padStart(2, "0");
    return "#" + r + g + bl;
  };

  // Six flat sky bands (top -> horizon), far hill, near hill, foliage, verge, sidewalk, joint, curb, road, cloud, stars, lamp
  const PALETTES = {
    deep:  ["#070d24 #0a1333 #0e1942 #122152 #172a63 #1e3575", "#101b42", "#0b1330", "#080e24", "#1b3336", "#5e6a87", "#485370", "#3b4560", "#181e30", "#18244f", 1.0, 1.0],
    night: ["#0b1330 #101b42 #162456 #1d2f6b #243b80 #2d4794", "#162452", "#101b3d", "#0b132b", "#224040", "#6c7896", "#54607d", "#45506b", "#1e2538", "#202f61", 0.92, 0.95],
    dawn:  ["#243573 #3d4d8f #646ba8 #9484b5 #c79eb2 #f2c4a7", "#5c6096", "#3e487a", "#2b395c", "#4b7562", "#c9bba9", "#a89885", "#8f806e", "#383d54", "#e3b6ba", 0.22, 0.72],
    sunup: ["#5d86de #7ea0eb #a7b8ef #d4c6e3 #f4cbb8 #ffe0b5", "#8896c9", "#5f75ab", "#3b6669", "#5b9468", "#e5d8c3", "#c4b59e", "#a89882", "#474f63", "#fff0dc", 0.0, 0.12],
    morn:  ["#6fa0f2 #8ab4f7 #a8c7fa #c6dafc #dfebfe #f2f6ff", "#96b3db", "#6f92c2", "#3a7a61", "#5ca168", "#ebe3d3", "#ccc2b0", "#b0a694", "#4d5566", "#ffffff", 0.0, 0.0],
    day:   ["#5892f0 #73a6f7 #8fbafc #adcdfd #cce0fe #e8f1ff", "#9bb8de", "#7196c7", "#327559", "#5ca666", "#ede6d8", "#cec6b6", "#b3aa98", "#4e5563", "#ffffff", 0.0, 0.0],
    late:  ["#6896eb #86abf0 #a8c0f0 #cbd0ea #ebdacb #ffe5b3", "#a1a8d4", "#7785b8", "#3e7054", "#68a15e", "#eee1c8", "#cebfa3", "#b2a286", "#4b5161", "#fff4de", 0.0, 0.0],
    gold:  ["#5e7fd4 #8798de #b5a7db #deb8c5 #f7c39c #ffcf75", "#9982b5", "#70669e", "#445954", "#709654", "#e6cca6", "#c4a880", "#a68b67", "#434659", "#ffe2a8", 0.0, 0.15],
    red:   ["#333d82 #564a94 #875599 #bf6192 #e87274 #ffa652", "#754f8c", "#503a75", "#2d2952", "#4a7856", "#cfa891", "#ad8570", "#8f6b59", "#34344a", "#f08c7a", 0.08, 0.78],
    dusk:  ["#141f52 #1f2b69 #333c82 #544991 #875994 #cf7d82", "#3e3a73", "#292a5c", "#191e42", "#2f574d", "#8d8499", "#6f677d", "#5a5269", "#24283d", "#6d588f", 0.55, 0.95]
  };
  for (const k in PALETTES) {
    const [sky, ...rest] = PALETTES[k];
    PALETTES[k] = [sky.split(" "), ...rest];
  }

  // El Segundo sunrise/sunset in PST minutes after midnight (lat 33.919N, lon 118.416W)
  function sunTimes(ms) {
    const d = (((ms - Date.UTC(2026, 0, 1, 8)) / 864e5) % 365.25 + 365.25) % 365.25;
    const tilt = -0.4093 * Math.cos((TAU * (d + 10)) / 365.25);
    const lat = 0.592;
    const b = (TAU * (d - 81)) / 364.6;
    const off = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
    const cosH = clamp((-0.0145 - Math.sin(lat) * Math.sin(tilt)) / (Math.cos(lat) * Math.cos(tilt)), -1, 1);
    const half = (Math.acos(cosH) * 720) / Math.PI;
    const noon = 720 - off - (120 - 118.416) * 4;
    return { up: noon - half, down: noon + half, noon };
  }

  function lightAt(ms) {
    const m = (((ms - 288e5) / 6e4) % 1440 + 1440) % 1440;
    const { up, down, noon } = sunTimes(ms);
    const stops = [
      [-400, "deep"], [up - 105, "deep"], [up - 58, "night"], [up - 26, "dawn"],
      [up + 6, "sunup"], [up + 55, "morn"], [up + 145, "day"], [down - 145, "day"],
      [down - 72, "late"], [down - 26, "gold"], [down + 4, "red"], [down + 27, "dusk"],
      [down + 64, "night"], [down + 240, "night"], [down + 320, "deep"], [3000, "deep"]
    ];
    let k = 0;
    while (stops[k + 1][0] <= m) k++;
    const f = (m - stops[k][0]) / (stops[k + 1][0] - stops[k][0]);
    const a = PALETTES[stops[k][1]];
    const b = PALETTES[stops[k + 1][1]];
    const v = a.map((x, i) =>
      i === 0 ? x.map((c, j) => mixHex(c, b[0][j], f))
        : typeof x === "string" ? mixHex(x, b[i], f)
        : x + (b[i] - x) * f
    );
    const age = ((((ms - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588) + 29.530588) % 29.530588 / 29.530588;
    const rise = (up + 24 + age * 1440) % 1440;
    const since = (m - rise + 1440) % 1440;
    const sun = m > up - 10 && m < down + 10
      ? { prog: clamp((m - up) / (down - up), 0, 1), alt: Math.max(-0.08, Math.sin((Math.PI * (m - up)) / (down - up))) }
      : null;
    const moon = since < 720 && (m > down - 24 || m < up + 24)
      ? { prog: clamp(since / 720, 0, 1), alt: Math.sin((Math.PI * since) / 720), age }
      : null;
    return {
      sky: v[0], farHill: v[1], nearHill: v[2], foliage: v[3], verge: v[4],
      walk: v[5], joint: v[6], curb: v[7], road: v[8], cloud: v[9],
      stars: v[10], lamp: v[11], sun, moon
    };
  }

  // ---- Deterministic PRNG & scenic layout -----------------------------------------------------------
  function mulberry(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const rng = mulberry(20261225);
  // Deterministic starfield over u in [0, 6] and height above horizon (CSS px)
  const STARS = Array.from({ length: 140 }, () => [
    rng() * 6,
    62 + rng() * 440,
    rng() < 0.22 ? 3 : 2,
    Math.floor(rng() * 11)
  ]);

  // Sparse coastal palms / eucalyptus accents along the distant hills (u in [0, 6])
  const TREES = [
    { u: 0.34, h: 48, lean: 6, kind: "palm" },
    { u: 0.88, h: 36, lean: -4, kind: "palm" },
    { u: 1.54, h: 52, lean: 7, kind: "palm" },
    { u: 2.22, h: 40, lean: -5, kind: "palm" },
    { u: 2.91, h: 46, lean: 5, kind: "palm" },
    { u: 3.63, h: 54, lean: 8, kind: "palm" },
    { u: 4.38, h: 42, lean: -6, kind: "palm" },
    { u: 5.15, h: 50, lean: 6, kind: "palm" },
    { u: 5.74, h: 38, lean: -3, kind: "palm" }
  ];

  // Continuous low El Segundo hill contours parameterized by u (phone widths)
  function farHillH(u) {
    return 66 + 22 * Math.sin(u * 1.15 + 0.4) + 12 * Math.sin(u * 2.45 + 1.9) + 5 * Math.sin(u * 4.7 + 0.3);
  }
  function nearHillH(u) {
    return 36 + 14 * Math.sin(u * 1.55 + 2.2) + 8 * Math.sin(u * 3.1 + 0.7) + 3 * Math.sin(u * 6.2 + 1.1);
  }

  // ---- Pure Noun & Horse pixel renderers (zero DOM / zero offscreen canvas) -------------------------
  function drawNounSprite(ctx, idx, left, top, scale) {
    const data = globalThis.DUCKS_NOUNS;
    if (!data || !data.s[idx]) return;
    const pal = data.p;
    const runs = data.s[idx];
    const pad = 0.2;
    for (let i = 0; i < runs.length; i += 4) {
      const y = runs[i], x = runs[i + 1], w = runs[i + 2], c = runs[i + 3];
      ctx.fillStyle = pal[c];
      ctx.fillRect(left + x * scale, top + y * scale, w * scale + pad, scale + pad);
    }
  }

  // Parse horse ASCII maps once into compact runs [y, x, w, code]
  const parsedHorseCache = new Map();
  function getHorseFrame(kind, frameIdx) {
    const maps = globalThis.HORSE_MAPS;
    if (!maps || !maps[kind]) return null;
    const list = maps[kind];
    const fi = ((frameIdx % list.length) + list.length) % list.length;
    const key = kind + ":" + fi;
    if (parsedHorseCache.has(key)) return parsedHorseCache.get(key);
    const entry = list[fi];
    const rows = entry.map.split("\n").slice(1);
    const runs = [];
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      let x = 0;
      while (x < row.length) {
        const ch = row[x];
        if (ch === ".") { x++; continue; }
        const x0 = x;
        while (x < row.length && row[x] === ch) x++;
        runs.push([y, x0, x - x0, ch]);
      }
    }
    const out = { back: entry.back, runs };
    parsedHorseCache.set(key, out);
    return out;
  }

  function drawHorseWithRider(ctx, horseId, kind, gait, noseX, hoofY, z, riderHop) {
    const horses = globalThis.HORSES;
    const maps = globalThis.HORSE_MAPS;
    if (!horses || !maps || !horses[horseId]) return;
    const h = horses[horseId];
    const count = maps[kind].length;
    const frameIdx = Math.floor((((gait % 1) + 1) % 1) * count);
    const frame = getHorseFrame(kind, frameIdx);
    if (!frame) return;

    const nose = kind === "run" ? 55 : 52;
    const L = Math.round(noseX - nose * z);
    const T = Math.round(hoofY - 34 * z);
    const paint = {
      b: h.body,
      d: h.dark,
      s: mixHex(h.body, h.dark, 0.5),
      m: mixHex(h.body, h.dark, 0.35),
      h: "#241c1a",
      e: "#14141a"
    };

    // Subtle crisp outline for lost badge (horse 7) so it reads clearly against dark skies
    if (horseId === 7) {
      ctx.fillStyle = "#9aa6d6";
      for (let i = 0; i < frame.runs.length; i++) {
        const [y, x, w] = frame.runs[i];
        ctx.fillRect(L + (x - 1) * z, T + y * z, (w + 2) * z, z);
        ctx.fillRect(L + x * z, T + (y - 1) * z, w * z, 3 * z);
      }
    }

    const pad = 0.25;
    for (let i = 0; i < frame.runs.length; i++) {
      const [y, x, w, ch] = frame.runs[i];
      ctx.fillStyle = paint[ch] || h.body;
      ctx.fillRect(L + x * z, T + y * z, w * z + pad, z + pad);
    }

    // Whole 32x32 CC0 Noun rider standing on the horse's back (indices 6..17 in DUCKS_NOUNS)
    const rx = L + (frame.back[0] - 16) * z;
    const ry = T + (frame.back[1] - 32) * z - (riderHop || 0);
    drawNounSprite(ctx, 6 + horseId, rx, ry, z);
  }

  // ---- Pure schedule helpers (shared by visual renderer and audio engine) ---------------------------

  // New Year's Eve local calendar check:
  // Dec 31 23:59:00..23:59:59.999 -> countdown; Jan 1 00:00:00..00:09:59.999 -> 2027 banner
  function newYearState(ms) {
    const d = new Date(ms);
    const mo = d.getMonth();
    const day = d.getDate();
    const hr = d.getHours();
    const mn = d.getMinutes();
    const sc = d.getSeconds();
    const frac = d.getMilliseconds() / 1000;
    if (mo === 11 && day === 31 && hr === 23 && mn === 59) {
      const rem = 60 - (sc + frac);
      return { mode: "countdown", rem, num: Math.max(1, Math.ceil(rem)), sec: sc, frac, year: d.getFullYear() + 1 };
    }
    if (mo === 0 && day === 1 && hr === 0 && mn < 10) {
      return { mode: "celebrate", elapsed: mn * 60 + sc + frac, year: d.getFullYear() };
    }
    return null;
  }

  // Act 1 (:00 - :26): Mother duck + 5 ducklings (index 0 = mother, 1..5 = ducklings, 5 = late straggler)
  function ducksAt(t, minuteIndex, of) {
    const startU = -0.38;
    const endU = of + 0.38;
    const span = endU - startU;
    const motherDur = 13.6;
    const motherGapU = 0.34;
    const chickGapU = 0.24;

    const list = [];
    // Mother + Ducklings 1..4
    for (let i = 0; i < 5; i++) {
      const lagU = i === 0 ? 0 : motherGapU + (i - 1) * chickGapU;
      const lagT = (lagU / span) * motherDur;
      const localT = t - lagT;
      const prog = localT / motherDur;
      const u = startU + prog * span;
      const active = prog >= -0.04 && prog <= 1.04;
      const strideRate = i === 0 ? 5.2 : 7.8;
      const phase = localT * strideRate + i * 1.1;

      // Each duck says one small quack at a deterministic spot while cleanly inside the row
      const qFrac = 0.14 + (((minuteIndex * 7 + i * 19 + 5) % 23) / 23) * 0.72;
      const qU = qFrac * of;
      const quackT = lagT + ((qU - startU) / span) * motherDur;
      const quacking = t >= quackT && t <= quackT + 0.36;

      list.push({
        id: i,
        isMother: i === 0,
        u,
        active,
        state: "walk",
        phase,
        quackT,
        quackU: qU,
        quacking,
        quackAge: t - quackT,
        exclaim: 0,
        lookOut: 0,
        hop: 0
      });
    }

    // Duckling 5: always late! Walks slowly to middle of row, stops & looks out for 1.5s,
    // sees everyone is gone, jumps in surprise, and runs!
    const midU = of * 0.5;
    const walkStart = 3.8;
    const stopAt = 18.0;
    const lookEnd = 19.5;   // Exact 1.5 seconds looking out at you
    const reactEnd = 20.1;  // Sees everybody is gone + startled hop
    const runEnd = 25.4;

    let u5 = startU - 0.5;
    let state5 = "wait";
    let phase5 = 0;
    let lookOut5 = 0;
    let exclaim5 = 0;
    let hop5 = 0;

    if (t >= walkStart && t < stopAt) {
      const p = (t - walkStart) / (stopAt - walkStart);
      // Gentle ease-out as it wanders to a stop in the middle
      const ep = p < 0.85 ? p / 0.85 * 0.92 : 0.92 + 0.08 * easeOut((p - 0.85) / 0.15);
      u5 = lerp(startU, midU, ep);
      state5 = "walk";
      phase5 = (t - walkStart) * 5.8;
    } else if (t >= stopAt && t < lookEnd) {
      u5 = midU;
      state5 = "look";
      lookOut5 = ease((t - stopAt) / 0.25) * (1 - ease((t - (lookEnd - 0.2)) / 0.2));
      phase5 = 0;
    } else if (t >= lookEnd && t < reactEnd) {
      u5 = midU;
      state5 = "startle";
      const rp = (t - lookEnd) / (reactEnd - lookEnd);
      hop5 = Math.sin(clamp(rp / 0.7, 0, 1) * Math.PI) * 18;
      exclaim5 = rp < 0.85 ? 1 : 1 - (rp - 0.85) / 0.15;
      phase5 = 0;
    } else if (t >= reactEnd && t <= runEnd + 0.2) {
      const rp = (t - reactEnd) / (runEnd - reactEnd);
      const accel = Math.pow(clamp(rp, 0, 1.05), 1.25);
      u5 = lerp(midU, endU, accel);
      state5 = "run";
      phase5 = (t - reactEnd) * 17.5;
    }

    const quackT5 = 19.56; // Little startled peep/quack right when it sees everybody's gone!
    list.push({
      id: 5,
      isMother: false,
      u: u5,
      active: t >= walkStart - 0.1 && t <= runEnd + 0.15,
      state: state5,
      phase: phase5,
      quackT: quackT5,
      quackU: midU,
      quacking: t >= quackT5 && t <= quackT5 + 0.38,
      quackAge: t - quackT5,
      exclaim: exclaim5,
      lookOut: lookOut5,
      hop: hop5
    });

    return list;
  }

  // Act 2 (:28 - :42): The Bird — picks landing phone from minute, flies in, glides down,
  // sings a real-sounding morning song, hops once, and flies off.
  const BIRD_PERMS = {
    1: [1],
    2: [1, 2],
    3: [2, 1, 3],
    4: [2, 4, 1, 3],
    5: [3, 1, 4, 2, 5],
    6: [3, 5, 1, 4, 2, 6]
  };

  // Three delicate, natural-sounding California morning songbird phrases (timing in seconds from minute start)
  // Each note: { t0, t1, f0, f1, vibHz, vibDepth, amp }
  const BIRD_SONGS = [
    // Song 0: Meadowlark / bright morning greeting — rising clear whistle, warm slur, sparkling trill, gentle close
    [
      { t0: 32.15, t1: 32.42, f0: 2180, f1: 2820, vibHz: 18, vibDepth: 25, amp: 0.9 },
      { t0: 32.48, t1: 32.86, f0: 3120, f1: 2420, vibHz: 26, vibDepth: 45, amp: 1.0 },
      { t0: 32.94, t1: 33.42, f0: 2640, f1: 2920, vibHz: 34, vibDepth: 110, amp: 0.85 },
      { t0: 34.18, t1: 34.34, f0: 2380, f1: 2680, vibHz: 0, vibDepth: 0, amp: 0.82 },
      { t0: 34.40, t1: 34.58, f0: 2740, f1: 3060, vibHz: 0, vibDepth: 0, amp: 0.9 },
      { t0: 34.64, t1: 35.16, f0: 3360, f1: 2880, vibHz: 30, vibDepth: 95, amp: 0.95 },
      { t0: 35.95, t1: 36.28, f0: 2960, f1: 2520, vibHz: 20, vibDepth: 35, amp: 0.85 },
      { t0: 36.36, t1: 36.92, f0: 2480, f1: 2140, vibHz: 16, vibDepth: 28, amp: 0.72 }
    ],
    // Song 1: House finch / cheerful coastal warble — tumbling sweet notes with a sunny lift at the end
    [
      { t0: 32.20, t1: 32.46, f0: 2450, f1: 2980, vibHz: 22, vibDepth: 40, amp: 0.88 },
      { t0: 32.52, t1: 32.70, f0: 2850, f1: 2520, vibHz: 0, vibDepth: 0, amp: 0.84 },
      { t0: 32.76, t1: 33.18, f0: 2620, f1: 3180, vibHz: 32, vibDepth: 90, amp: 0.95 },
      { t0: 33.98, t1: 34.22, f0: 3260, f1: 2760, vibHz: 24, vibDepth: 55, amp: 0.9 },
      { t0: 34.28, t1: 34.50, f0: 2620, f1: 2940, vibHz: 28, vibDepth: 60, amp: 0.88 },
      { t0: 34.58, t1: 35.02, f0: 2900, f1: 2420, vibHz: 36, vibDepth: 115, amp: 0.92 },
      { t0: 35.88, t1: 36.24, f0: 2360, f1: 2780, vibHz: 18, vibDepth: 30, amp: 0.82 },
      { t0: 36.32, t1: 36.84, f0: 2820, f1: 3240, vibHz: 22, vibDepth: 45, amp: 0.78 }
    ],
    // Song 2: Song sparrow / three crisp introductory pips into a lyrical cascade
    [
      { t0: 32.15, t1: 32.28, f0: 2680, f1: 2760, vibHz: 0, vibDepth: 0, amp: 0.82 },
      { t0: 32.42, t1: 32.55, f0: 2690, f1: 2780, vibHz: 0, vibDepth: 0, amp: 0.88 },
      { t0: 32.69, t1: 32.83, f0: 2700, f1: 2820, vibHz: 0, vibDepth: 0, amp: 0.94 },
      { t0: 32.92, t1: 33.46, f0: 3340, f1: 2540, vibHz: 34, vibDepth: 105, amp: 1.0 },
      { t0: 34.30, t1: 34.72, f0: 2420, f1: 3040, vibHz: 28, vibDepth: 75, amp: 0.9 },
      { t0: 34.80, t1: 35.24, f0: 3080, f1: 2600, vibHz: 32, vibDepth: 85, amp: 0.86 },
      { t0: 36.05, t1: 36.44, f0: 2780, f1: 2320, vibHz: 20, vibDepth: 35, amp: 0.8 },
      { t0: 36.52, t1: 36.96, f0: 2340, f1: 2120, vibHz: 14, vibDepth: 22, amp: 0.68 }
    ]
  ];

  function birdInfo(minuteIndex, of) {
    const perm = BIRD_PERMS[of] || BIRD_PERMS[4];
    const landPhone = perm[((minuteIndex % perm.length) + perm.length) % perm.length];
    // Fly in from the farther side of the row so the bird sweeps across multiple phones
    const dir = landPhone > of / 2 ? 1 : -1;
    const landU = (landPhone - 1) + (dir > 0 ? 0.45 : 0.55);
    const notes = BIRD_SONGS[((minuteIndex % BIRD_SONGS.length) + BIRD_SONGS.length) % BIRD_SONGS.length];
    return { landPhone, dir, landU, notes };
  }

  function birdAt(t, minuteIndex, of) {
    const info = birdInfo(minuteIndex, of);
    if (t < 27.9 || t > 42.1) return { active: false, ...info };

    const { dir, landU, notes } = info;
    const enterU = dir > 0 ? -0.35 : of + 0.35;
    const exitU = dir > 0 ? of + 0.35 : -0.35;
    const hopDeltaU = dir * 0.11;
    const afterHopU = landU + hopDeltaU;

    let u = landU;
    let alt = 0;        // CSS px above sidewalk walking line
    let phase = "perch";
    let wing = 0;       // -1..1 for flap, 0.25 for glide
    let pitch = 0;      // radians (in bird's facing space)
    let tailBob = 0;
    let beakOpen = 0;
    let notePulse = 0;
    let activeNoteIdx = -1;

    if (t < 31.2) {
      // 28.0..31.2: flies in high, then glides smoothly down to land
      const p = clamp((t - 28.0) / 3.2, 0, 1);
      const easeP = 1 - Math.pow(1 - p, 1.55);
      u = lerp(enterU, landU, easeP);
      // Graceful descending curve from 235px above sidewalk down to 0
      alt = 235 * Math.pow(1 - p, 1.85) + Math.sin(p * Math.PI) * 14 * (1 - p);
      if (p < 0.52) {
        phase = "fly";
        wing = Math.sin((t - 28.0) * 16.5);
        pitch = -0.14 * (1 - p);
      } else {
        phase = "glide";
        // Spread wings steadily in a smooth glide, flaring gently right before landing
        const gp = (p - 0.52) / 0.48;
        wing = lerp(0.28, 0.65, ease(gp));
        pitch = lerp(-0.18, 0.22, ease(gp));
      }
    } else if (t < 32.0) {
      // 31.2..32.0: settles, folds wings, one gentle tail bob
      const sp = (t - 31.2) / 0.8;
      u = landU;
      alt = 0;
      phase = "perch";
      tailBob = Math.sin(sp * Math.PI * 2) * Math.exp(-sp * 3) * 0.22;
    } else if (t < 37.8) {
      // 32.0..37.8: sings its morning song
      u = landU;
      alt = 0;
      phase = "sing";
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (t >= n.t0 && t <= n.t1) {
          const np = (t - n.t0) / (n.t1 - n.t0);
          const env = Math.sin(np * Math.PI);
          beakOpen = clamp(env * 1.15, 0, 1);
          notePulse = env;
          activeNoteIdx = i;
          tailBob = -0.09 * env;
          break;
        }
      }
    } else if (t < 38.6) {
      // 37.8..38.6: hops once, lands neatly with a little tail flick
      const hp = clamp((t - 37.8) / 0.46, 0, 1);
      u = lerp(landU, afterHopU, ease(hp));
      alt = hp < 1 ? Math.sin(hp * Math.PI) * 24 : 0;
      phase = hp < 1 ? "hop" : "perch";
      pitch = hp < 1 ? (0.5 - hp) * 0.22 : 0;
      if (t >= 38.26) {
        const lp = (t - 38.26) / 0.34;
        tailBob = Math.sin(lp * Math.PI) * 0.18;
      }
    } else {
      // 38.6..42.0: pushes off and soars cleanly away
      const fp = clamp((t - 38.6) / 3.4, 0, 1);
      const uProg = Math.pow(fp, 1.28);
      u = lerp(afterHopU, exitU, uProg);
      alt = 250 * Math.pow(fp, 1.38);
      phase = "fly";
      wing = Math.sin((t - 38.6) * 18.0);
      pitch = 0.24 * (1 - fp * 0.4);
    }

    return {
      active: true,
      ...info,
      u, alt, phase, wing, pitch, tailBob, beakOpen, notePulse, activeNoteIdx
    };
  }

  // Act 3 (:44 - :58): Four of the twelve horses from public/track/horses.js gallop through
  function horsesAt(t, minuteIndex, of) {
    const base = (((minuteIndex % 3) + 3) % 3) * 4;
    const ids = [base, base + 1, base + 2, base + 3];
    const startU = -0.45;
    const endU = of + 0.55;
    const span = endU - startU;
    const runDur = 11.4;
    const delays = [0.0, 0.58, 1.18, 1.82];
    const yOffs = [-16, -6, 4, 14]; // back-to-front depth lanes on the sidewalk/curb

    const list = [];
    for (let k = 0; k < 4; k++) {
      const localT = t - (44.0 + delays[k]);
      const prog = localT / runDur;
      // Subtle organic surge so the pack breathes slightly as it thunders through
      const surge = Math.sin(prog * Math.PI * 2 + k * 1.4) * 0.015;
      const u = startU + (prog + surge) * span;
      const active = prog >= -0.05 && prog <= 1.05;
      // Stride cadence ~2.35 strides/sec so hooves feel lively at every phone count
      const gait = localT * (2.25 + (k % 2) * 0.14) + k * 0.31;
      list.push({
        id: ids[k],
        k,
        u,
        yOff: yOffs[k],
        gait,
        active,
        localT
      });
    }
    return list;
  }

  // ---- Midcentury Scene Elements --------------------------------------------------------------------
  function drawPalm(ctx, x, baseY, h, lean, col) {
    const tx = x + lean, ty = baseY - h, k = h / 60;
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2, 3.2 * k);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + lean * 0.15, baseY - h * 0.5, tx, ty);
    ctx.stroke();

    ctx.fillStyle = col;
    const fronds = [[-165, 22], [-135, 24], [-95, 19], [-55, 22], [-18, 23], [16, 19], [162, 19]];
    for (let i = 0; i < fronds.length; i++) {
      const a = (fronds[i][0] / 360) * TAU;
      const r = fronds[i][1] * k;
      const dx = Math.cos(a) * r;
      const dy = Math.sin(a) * r * 0.72;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.quadraticCurveTo(tx + dx * 0.55, ty + dy * 1.05 - 4 * k, tx + dx, ty + dy + 8 * k);
      ctx.quadraticCurveTo(tx + dx * 0.45, ty + dy * 0.45 + 2.5 * k, tx, ty);
      ctx.fill();
    }
  }

  function drawLamp(ctx, x, baseY, light) {
    const poleCol = mixHex("#6e7a99", "#374266", light.lamp);
    const poleH = 176;
    const arm = 22;
    ctx.fillStyle = poleCol;
    ctx.fillRect(Math.round(x - 2.5), Math.round(baseY - poleH), 5, poleH);
    ctx.fillRect(Math.round(x - 6), Math.round(baseY - 7), 12, 7);
    // Sleek midcentury curved arm
    ctx.strokeStyle = poleCol;
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, baseY - poleH + 6);
    ctx.quadraticCurveTo(x, baseY - poleH - 12, x + arm, baseY - poleH - 10);
    ctx.stroke();

    const gx = x + arm, gy = baseY - poleH - 4;
    // Soft flat cone of lamplight at dusk/night
    if (light.lamp > 0.35) {
      ctx.save();
      ctx.globalAlpha = 0.085 * light.lamp;
      ctx.fillStyle = "#fff1bd";
      ctx.beginPath();
      ctx.moveTo(gx - 8, gy + 4);
      ctx.lineTo(gx + 8, gy + 4);
      ctx.lineTo(gx + 68, baseY + 52);
      ctx.lineTo(gx - 68, baseY + 52);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.16 * light.lamp;
      ctx.beginPath();
      ctx.arc(gx, gy, 22, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = light.lamp > 0.35 ? "#fff7d6" : "#d8dfed";
    ctx.beginPath();
    ctx.arc(gx, gy, 7.5, 0, TAU);
    ctx.fill();
  }

  function drawBackground(ctx, ms, phone, of, width, height, light) {
    const groundY = height - GROUND_FROM_BOTTOM;
    const horizonY = groundY - 26;
    const toX = (u) => (u - (phone - 1)) * width;

    // 1. Six flat midcentury sky bands measured UPWARD from horizonY so phones of any height align
    const bandHeights = [62, 70, 80, 92, 106]; // bottom 5 bands (index 5 down to 1)
    ctx.fillStyle = light.sky[0];
    ctx.fillRect(0, 0, width, Math.max(0, horizonY + 4));
    let bandBottom = horizonY + 2;
    for (let i = 5; i >= 1; i--) {
      const h = bandHeights[5 - i];
      const top = bandBottom - h;
      ctx.fillStyle = light.sky[i];
      ctx.fillRect(0, Math.floor(top), width, Math.ceil(h) + 2);
      bandBottom = top;
    }

    // 2. Crisp flat stars at dusk & night
    if (light.stars > 0.02) {
      for (let i = 0; i < STARS.length; i++) {
        const [su, sy, sz, p] = STARS[i];
        const sx = toX(su);
        if (sx < -6 || sx > width + 6) continue;
        const y = horizonY - sy;
        if (y < -4 || y > horizonY - 24) continue;
        const twinkle = Math.floor(ms / 750 + p) % 11 === 0 ? 0.38 : 0.9;
        ctx.globalAlpha = light.stars * twinkle;
        ctx.fillStyle = "#ffeecb";
        ctx.fillRect(Math.round(sx), Math.round(y), sz, sz);
      }
      ctx.globalAlpha = 1;
    }

    // 3. Flat midcentury Sun or Moon positioned continuously across the row
    if (light.sun) {
      const sunU = lerp(0.18 * of, 0.82 * of, light.sun.prog);
      const sx = toX(sunU);
      const sy = horizonY - 20 - light.sun.alt * 210;
      if (sx > -70 && sx < width + 70) {
        const col = mixHex("#ffcf6b", "#fff5d1", clamp(light.sun.alt * 2.2, 0, 1));
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(sx, sy, 34, 0, TAU);
        ctx.fill();
      }
    }
    if (light.moon) {
      const moonU = lerp(0.16 * of, 0.84 * of, light.moon.prog);
      const mx = toX(moonU);
      const my = horizonY - 36 - light.moon.alt * 195;
      if (mx > -50 && mx < width + 50) {
        const r = 22;
        const a = light.moon.age;
        const w = Math.cos(a * TAU);
        ctx.fillStyle = mixHex(light.sky[2], "#fff3d6", 0.14);
        ctx.beginPath();
        ctx.arc(mx, my, r, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#fff3d6";
        ctx.beginPath();
        ctx.arc(mx, my, r, -Math.PI / 2, Math.PI / 2, a > 0.5);
        ctx.ellipse(mx, my, r * Math.abs(w), r, 0, Math.PI / 2, -Math.PI / 2, a > 0.5 ? w < 0 : w > 0);
        ctx.fill();
      }
    }

    // 4. Flat midcentury clouds drifting gently across the whole row
    const cloudSpan = Math.max(of + 1.4, 5.4);
    for (let i = 0; i < 7; i++) {
      const speed = 0.011 + (i % 3) * 0.004;
      const rawU = ((i * 0.91 + (ms / 1000) * speed) % cloudSpan + cloudSpan) % cloudSpan - 0.7;
      const cx = toX(rawU);
      if (cx < -130 || cx > width + 130) continue;
      const cy = horizonY - (118 + (i * 47) % 148);
      const q = 0.72 + (i % 3) * 0.2;
      ctx.save();
      ctx.fillStyle = light.cloud;
      ctx.globalAlpha = light.stars > 0.45 ? 0.34 : 0.88;
      // Flat midcentury pill cloud
      const bw = 96 * q, bh = 16 * q;
      ctx.beginPath();
      ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, bh / 2);
      ctx.arc(cx - 18 * q, cy - 8 * q, 18 * q, 0, TAU);
      ctx.arc(cx + 12 * q, cy - 6 * q, 14 * q, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // 5. Low line of El Segundo hills (two flat layered ridges, continuous across phone seams)
    const step = 4;
    ctx.fillStyle = light.farHill;
    ctx.beginPath();
    ctx.moveTo(-step, horizonY + 4);
    for (let x = -step; x <= width + step; x += step) {
      const u = (phone - 1) + x / width;
      ctx.lineTo(x, horizonY - farHillH(u));
    }
    ctx.lineTo(width + step, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    // Distant coastal palms tucked along the hills
    for (let i = 0; i < TREES.length; i++) {
      const tr = TREES[i];
      const tx = toX(tr.u);
      if (tx < -60 || tx > width + 60) continue;
      drawPalm(ctx, tx, horizonY - nearHillH(tr.u) + 12, tr.h, tr.lean, light.foliage);
    }

    ctx.fillStyle = light.nearHill;
    ctx.beginPath();
    ctx.moveTo(-step, horizonY + 4);
    for (let x = -step; x <= width + step; x += step) {
      const u = (phone - 1) + x / width;
      ctx.lineTo(x, horizonY - nearHillH(u));
    }
    ctx.lineTo(width + step, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    // 6. Coastal verge + Midcentury Streetlamps (one per phone, behind the sidewalk)
    ctx.fillStyle = light.verge;
    ctx.fillRect(0, horizonY, width, 12);

    const lampStart = Math.max(0, phone - 2);
    const lampEnd = Math.min(of, phone + 1);
    for (let lp = lampStart; lp <= lampEnd; lp++) {
      const lx = toX(lp + 0.76);
      if (lx > -90 && lx < width + 90) {
        drawLamp(ctx, lx, horizonY + 9, light);
      }
    }

    // 7. Long flat concrete sidewalk, continuous expansion joints, curb, and asphalt edge
    const walkTop = horizonY + 9;
    const curbTop = height - 34;
    const roadTop = height - 22;

    ctx.fillStyle = light.walk;
    ctx.fillRect(0, walkTop, width, curbTop - walkTop);
    // Subtle inner top seam
    ctx.fillStyle = light.joint;
    ctx.fillRect(0, walkTop, width, 2);

    // Continuous expansion joints every 0.42 phone-widths across the entire row
    const jointStep = 0.42;
    const kMin = Math.floor(((phone - 1) - 0.25) / jointStep);
    const kMax = Math.ceil((phone + 0.25) / jointStep);
    ctx.strokeStyle = light.joint;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let k = kMin; k <= kMax; k++) {
      const jx = toX(k * jointStep);
      ctx.moveTo(jx, walkTop);
      ctx.lineTo(jx - 18, curbTop);
    }
    ctx.stroke();

    // Curb face & street edge
    ctx.fillStyle = light.curb;
    ctx.fillRect(0, curbTop, width, roadTop - curbTop);
    ctx.fillStyle = light.joint;
    ctx.fillRect(0, curbTop, width, 2);
    ctx.fillStyle = light.road;
    ctx.fillRect(0, roadTop, width, height - roadTop);
  }

  // ---- Duck rendering (whole CC0 Noun + waddle feet + shadow + quack/surprise cues) -----------------
  function drawDuckActor(ctx, d, cx, groundY, light) {
    const size = d.isMother ? MOTHER_PX : DUCKLING_PX;
    const scale = size / 32;
    const isMoving = d.state === "walk" || d.state === "run";
    const isRunning = d.state === "run";

    const waddleAmp = isRunning ? 0.115 : isMoving ? 0.075 : 0;
    const lean = isRunning ? 0.13 : d.lookOut > 0 ? -0.05 * d.lookOut : 0;
    const tilt = Math.sin(d.phase) * waddleAmp + lean;
    const bob = isMoving ? Math.abs(Math.sin(d.phase)) * (isRunning ? 8.5 : d.isMother ? 5.5 : 4.2) : 0;
    const lift = bob + (d.hop || 0);

    // Crisp flat shadow on sidewalk
    const shadowW = size * (0.34 - Math.min(0.1, lift * 0.004));
    ctx.fillStyle = light.stars > 0.5 ? "rgba(6, 10, 26, 0.42)" : "rgba(19, 32, 77, 0.18)";
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 2, shadowW, d.isMother ? 5.5 : 3.5, 0, 0, TAU);
    ctx.fill();

    // Running dust puffs behind the late duckling
    if (isRunning) {
      ctx.fillStyle = mixHex(light.walk, "#ffffff", 0.35);
      for (let p = 0; p < 3; p++) {
        const age = ((d.phase * 0.18 + p * 0.33) % 1);
        const px = cx - 22 - age * 34;
        const py = groundY - 3 - Math.sin(age * Math.PI) * 10 - p * 2;
        const r = (1 - age) * 4.5;
        if (r > 0.6) {
          ctx.beginPath();
          ctx.arc(px, py, r, 0, TAU);
          ctx.fill();
        }
      }
    }

    // Little flat orange duck feet stepping underneath the whole Noun
    const footY = groundY;
    const stride = isMoving ? Math.sin(d.phase) * (d.isMother ? 9 : 6) : 0;
    const footLiftL = isMoving ? Math.max(0, Math.cos(d.phase)) * (d.isMother ? 6 : 4) : 0;
    const footLiftR = isMoving ? Math.max(0, -Math.cos(d.phase)) * (d.isMother ? 6 : 4) : 0;
    const fw = d.isMother ? 14 : 9;
    const fh = d.isMother ? 5 : 3.5;

    ctx.fillStyle = "#e68a1e";
    // Far foot
    ctx.fillRect(Math.round(cx - fw * 0.5 - stride - 2), Math.round(footY - fh - footLiftL - (d.hop || 0)), fw, fh);
    // Near foot
    ctx.fillStyle = "#ff9f24";
    ctx.fillRect(Math.round(cx - fw * 0.5 + stride + 4), Math.round(footY - fh - footLiftR - (d.hop || 0)), fw, fh);

    // Whole 32x32 CC0 Noun drawn cleanly with pivot at bottom center
    ctx.save();
    ctx.translate(cx, groundY - 4 - lift);
    ctx.rotate(tilt);
    drawNounSprite(ctx, d.id, -size / 2, -size, scale);
    ctx.restore();

    // Crisp flat quack ticks right beside the bill when this duck quacks
    if (d.quacking && d.quackAge >= 0) {
      const qa = clamp(d.quackAge / 0.36, 0, 1);
      const bx = cx + (d.isMother ? size * 0.48 : size * 0.46);
      const by = groundY - lift - (d.isMother ? size * 0.42 : size * 0.68);
      ctx.save();
      ctx.globalAlpha = 1 - qa * 0.85;
      ctx.strokeStyle = light.stars > 0.5 ? "#ffeecb" : "#13204d";
      ctx.lineWidth = d.isMother ? 3 : 2.2;
      ctx.lineCap = "round";
      const spread = 4 + qa * 10;
      for (const ang of [-0.42, 0.0, 0.42]) {
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(ang) * spread, by + Math.sin(ang) * spread);
        ctx.lineTo(bx + Math.cos(ang) * (spread + (d.isMother ? 9 : 6)), by + Math.sin(ang) * (spread + (d.isMother ? 9 : 6)));
        ctx.stroke();
      }
      ctx.restore();
    }

    // Crisp flat midcentury "!" when the late duckling sees everybody's gone
    if (d.exclaim > 0.05) {
      const ex = cx + 2;
      const ey = groundY - lift - size - 16;
      ctx.save();
      ctx.globalAlpha = d.exclaim;
      ctx.fillStyle = "#ff5f3f";
      ctx.fillRect(ex - 2.5, ey - 18, 5, 13);
      ctx.fillRect(ex - 2.5, ey - 2, 5, 5);
      ctx.restore();
    }
  }

  // ---- The Bird (flat midcentury Charley-Harper-inspired coastal songbird) --------------------------
  function drawBird(ctx, b, cx, groundY, light) {
    const by = groundY - b.alt;

    // Ground shadow shrinks softly with altitude
    if (b.alt < 190) {
      const sf = 1 - b.alt / 190;
      ctx.fillStyle = light.stars > 0.5 ? "rgba(6, 10, 26, 0.38)" : "rgba(19, 32, 77, 0.16)";
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 2, 16 * sf, 3.2 * sf, 0, 0, TAU);
      ctx.fill();
    }

    // Delicate flat midcentury sound-arcs blooming gently above the beak when singing
    const birdScale = 1.35;
    if (b.phase === "sing" && b.notePulse > 0.04) {
      const bx = cx + b.dir * 26 * birdScale;
      const mouthY = by - 25 * birdScale;
      ctx.save();
      const ringCol = light.stars > 0.45 ? "#ffeecb" : "#13204d";
      ctx.strokeStyle = ringCol;
      ctx.lineCap = "round";
      for (let r = 0; r < 3; r++) {
        const prog = clamp(b.notePulse * 1.1 - r * 0.22, 0, 1);
        if (prog <= 0) continue;
        const rad = (10 + prog * 30 + r * 8) * birdScale;
        ctx.globalAlpha = (1 - prog * 0.72) * 0.72;
        ctx.lineWidth = r === 0 ? 2.8 : 2.0;
        ctx.beginPath();
        if (b.dir > 0) {
          ctx.arc(bx, mouthY, rad, -0.78, 0.32);
        } else {
          ctx.arc(bx, mouthY, rad, Math.PI - 0.32, Math.PI + 0.78);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(b.dir < 0 ? -birdScale : birdScale, birdScale);

    // Legs when perched or hopping
    if (b.phase === "perch" || b.phase === "sing" || b.phase === "hop") {
      const legY = b.phase === "hop" ? -5 : 0;
      ctx.strokeStyle = "#2b3248";
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-3, -12);
      ctx.lineTo(-4, legY);
      ctx.lineTo(1, legY);
      ctx.moveTo(4, -12);
      ctx.lineTo(5, legY);
      ctx.lineTo(10, legY);
      ctx.stroke();
    }

    ctx.translate(0, -18);
    ctx.rotate(b.pitch);

    const isFlying = b.phase === "fly" || b.phase === "glide";
    const backCol = light.stars > 0.55 ? "#5a8ec4" : "#3a6ea5";
    const wingCol = light.stars > 0.55 ? "#263f70" : "#1b2e54";
    const breastCol = "#f3bc8a";
    const wingBarCol = "#ffeecb";

    // Far wing (when flying)
    if (isFlying) {
      const wy = -b.wing * 20;
      ctx.fillStyle = mixHex(wingCol, "#13204d", 0.35);
      ctx.beginPath();
      ctx.moveTo(-2, -3);
      ctx.quadraticCurveTo(-12, -12 + wy * 0.9, -20, -4 + wy);
      ctx.quadraticCurveTo(-8, 1 + wy * 0.3, 4, -2);
      ctx.closePath();
      ctx.fill();
    }

    // Tail feathers (graceful midcentury wedge, bobs slightly on landing and notes)
    ctx.save();
    ctx.translate(-14, 1);
    ctx.rotate(b.tailBob + (isFlying ? -0.08 : 0.14));
    ctx.fillStyle = wingCol;
    ctx.beginPath();
    ctx.moveTo(0, -2.5);
    ctx.lineTo(-19, -5.5);
    ctx.lineTo(-16, 1.5);
    ctx.lineTo(-18, 4.5);
    ctx.lineTo(0, 3);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Sleek teardrop body (slate-blue back)
    ctx.fillStyle = backCol;
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.quadraticCurveTo(-6, -11, 10, -11);
    ctx.quadraticCurveTo(18, -10, 18, -3);
    ctx.quadraticCurveTo(16, 8, -2, 8);
    ctx.quadraticCurveTo(-12, 8, -16, 2);
    ctx.closePath();
    ctx.fill();

    // Warm sunlit peach-cream breast (swells gently when singing)
    const puff = b.beakOpen * 1.8;
    ctx.fillStyle = breastCol;
    ctx.beginPath();
    ctx.moveTo(14 + puff * 0.5, -4);
    ctx.quadraticCurveTo(17 + puff, 6, 0, 8 + puff * 0.4);
    ctx.quadraticCurveTo(-9, 7, -11, 3);
    ctx.quadraticCurveTo(3, 2, 14 + puff * 0.5, -4);
    ctx.closePath();
    ctx.fill();

    // Near wing: folded neatly when perched, sweeping cleanly when flying/gliding
    if (isFlying) {
      const wy = -b.wing * 24;
      ctx.fillStyle = wingCol;
      ctx.beginPath();
      ctx.moveTo(4, -2);
      ctx.quadraticCurveTo(-6, -10 + wy, -22, -2 + wy * 1.12);
      ctx.quadraticCurveTo(-12, 5 + wy * 0.35, -6, 3);
      ctx.closePath();
      ctx.fill();
      // Crisp cream wingbar
      ctx.strokeStyle = wingBarCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-1, -1 + wy * 0.32);
      ctx.lineTo(-12, -1 + wy * 0.62);
      ctx.stroke();
    } else {
      ctx.fillStyle = wingCol;
      ctx.beginPath();
      ctx.moveTo(4, -3);
      ctx.quadraticCurveTo(-6, -5, -15, 2);
      ctx.quadraticCurveTo(-4, 6, 6, 2);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = wingBarCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(1, -1.5);
      ctx.lineTo(-9, 1.5);
      ctx.stroke();
    }

    // Beak: upper mandible + animated lower mandible opening on notes
    ctx.fillStyle = "#1b233a";
    ctx.beginPath();
    ctx.moveTo(16, -8.5);
    ctx.lineTo(25, -6.5 - b.beakOpen * 1.4);
    ctx.lineTo(16, -5.5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(16, -5.8);
    ctx.lineTo(23.5, -4.6 + b.beakOpen * 4.4);
    ctx.lineTo(15.5, -3.5);
    ctx.closePath();
    ctx.fill();

    // Bright eye with crisp cream dot
    ctx.fillStyle = "#12182b";
    ctx.beginPath();
    ctx.arc(12.2, -7.2, 2.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ffeecb";
    ctx.fillRect(12.6, -8.2, 1.1, 1.1);

    ctx.restore();
  }

  // ---- Geometric Midcentury Block Digits (100% identical across all phones & OSes) ------------------
  // 5x7 crisp modular poster glyphs for 0..9
  const GLYPHS = {
    "0": ["11111", "10001", "10001", "10001", "10001", "10001", "11111"],
    "1": ["00110", "01110", "00110", "00110", "00110", "00110", "11111"],
    "2": ["11111", "00001", "00001", "11111", "10000", "10000", "11111"],
    "3": ["11111", "00001", "00001", "01111", "00001", "00001", "11111"],
    "4": ["10001", "10001", "10001", "11111", "00001", "00001", "00001"],
    "5": ["11111", "10000", "10000", "11111", "00001", "00001", "11111"],
    "6": ["11111", "10000", "10000", "11111", "10001", "10001", "11111"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["11111", "10001", "10001", "11111", "10001", "10001", "11111"],
    "9": ["11111", "10001", "10001", "11111", "00001", "00001", "11111"]
  };

  function drawBlockDigit(ctx, ch, cx, cy, boxW, boxH, color) {
    const g = GLYPHS[ch];
    if (!g) return;
    const cell = Math.min(boxW / 5, boxH / 7);
    const totalW = cell * 5;
    const totalH = cell * 7;
    const x0 = cx - totalW / 2;
    const y0 = cy - totalH / 2;
    ctx.fillStyle = color;

    // Clean continuous midcentury poster diagonal for "7" (no stair-step corner gaps)
    if (ch === "7") {
      ctx.fillRect(Math.floor(x0), Math.floor(y0), Math.ceil(totalW), Math.ceil(cell * 1.12));
      ctx.beginPath();
      ctx.moveTo(x0 + totalW - cell * 1.15, y0 + cell);
      ctx.lineTo(x0 + totalW, y0 + cell);
      ctx.lineTo(x0 + cell * 2.15, y0 + totalH);
      ctx.lineTo(x0 + cell * 0.95, y0 + totalH);
      ctx.closePath();
      ctx.fill();
      return;
    }

    for (let r = 0; r < 7; r++) {
      let c = 0;
      while (c < 5) {
        if (g[r][c] !== "1") { c++; continue; }
        const c0 = c;
        while (c < 5 && g[r][c] === "1") c++;
        ctx.fillRect(
          Math.floor(x0 + c0 * cell),
          Math.floor(y0 + r * cell),
          Math.ceil((c - c0) * cell) + 0.5,
          Math.ceil(cell) + 0.5
        );
      }
    }
  }

  function drawNewYear(ctx, ms, ny, phone, of, width, height, light, still) {
    const groundY = height - GROUND_FROM_BOTTOM;
    const horizonY = groundY - 26;
    const toX = (u) => (u - (phone - 1)) * width;

    // Celebratory night sky accents (crisp flat 4-point midcentury stars)
    if (ny.mode === "celebrate") {
      const sparkCols = ["#ffb81f", "#ffeecb", "#79d3bd", "#ff9fb0"];
      for (let i = 0; i < 36; i++) {
        const su = ((i * 0.37 + 0.13) % of);
        const sx = toX(su);
        if (sx < -24 || sx > width + 24) continue;
        const sy = horizonY - 84 - ((i * 73) % Math.max(120, Math.min(340, horizonY - 120)));
        const pulse = still ? 1 : 0.45 + 0.55 * Math.abs(Math.sin(ms / 480 + i * 1.1));
        const r = (5 + (i % 3) * 2.5) * pulse;
        ctx.fillStyle = sparkCols[i % sparkCols.length];
        ctx.beginPath();
        ctx.moveTo(sx, sy - r);
        ctx.lineTo(sx + r * 0.28, sy - r * 0.28);
        ctx.lineTo(sx + r, sy);
        ctx.lineTo(sx + r * 0.28, sy + r * 0.28);
        ctx.lineTo(sx, sy + r);
        ctx.lineTo(sx - r * 0.28, sy + r * 0.28);
        ctx.lineTo(sx - r, sy);
        ctx.lineTo(sx - r * 0.28, sy - r * 0.28);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Ducks gathered in a joyful row across all phones
    for (let i = 0; i < 6; i++) {
      const u = lerp(0.14 * of, 0.86 * of, i / 5);
      const cx = toX(u);
      if (cx < -100 || cx > width + 100) continue;
      let hop = 0;
      let quacking = false;
      if (!still) {
        if (ny.mode === "countdown") {
          const beat = 1 - ny.frac;
          const excitement = ny.num <= 10 ? 1.0 : 0.35;
          hop = Math.pow(Math.sin(clamp(ny.frac * 2.2, 0, 1) * Math.PI), 1.4) * (i === 0 ? 12 : 16) * excitement;
          quacking = ny.num <= 10 && ny.frac < 0.28 && (i === (ny.num % 6));
          void beat;
        } else {
          const ph = ((ms / 420 + i * 0.45) % 1);
          hop = Math.sin(ph * Math.PI) * (i === 0 ? 14 : 18);
          quacking = ny.elapsed < 6 && ph < 0.22;
        }
      }
      drawDuckActor(ctx, {
        id: i,
        isMother: i === 0,
        state: "wait",
        phase: 0,
        hop,
        lookOut: 0,
        exclaim: 0,
        quacking,
        quackAge: 0.1
      }, cx, groundY, light);
    }

    // Center vertical sky band above the ducks for countdown or giant 2027
    const skyTop = 36;
    const skyBot = groundY - MOTHER_PX - 26;
    const skyH = Math.max(120, skyBot - skyTop);
    const centerY = skyTop + skyH * 0.5;

    if (ny.mode === "countdown") {
      const str = String(ny.num);
      const digitW = Math.min(width * 0.42, 160);
      const digitH = Math.min(skyH * 0.72, 220);
      const gap = digitW * 0.22;
      const totalW = str.length * digitW + (str.length - 1) * gap;
      const centerX = toX(of * 0.5);
      const pop = still ? 1 : 1 + 0.08 * Math.exp(-ny.frac * 7);
      const col = ny.num <= 10 ? "#ffb81f" : "#ffeecb";

      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.scale(pop, pop);
      for (let i = 0; i < str.length; i++) {
        const dx = -totalW / 2 + digitW / 2 + i * (digitW + gap);
        drawBlockDigit(ctx, str[i], dx, 0, digitW, digitH, col);
      }
      ctx.restore();
    } else {
      // Giant 2027 spanning RIGHT ACROSS THE ENTIRE ROW, as wide as it'll go!
      // With 4 phones, each digit occupies exactly one full phone!
      const digits = String(ny.year).padStart(4, "0").slice(-4);
      const rowPx = of * width;
      const slotW = rowPx / 4;
      const boxW = slotW * 0.78;
      const boxH = Math.min(skyH * 0.84, boxW * 1.48);
      const cols = ["#ffb81f", "#ffeecb", "#79d3bd", "#ff9fb0"];
      const intro = still ? 1 : easeOut(clamp(ny.elapsed / 0.55, 0, 1));

      for (let i = 0; i < 4; i++) {
        const du = (i + 0.5) * (of / 4);
        const dx = toX(du);
        if (dx < -slotW || dx > width + slotW) continue;
        const bob = still ? 0 : Math.sin(ny.elapsed * 2.4 + i * 0.7) * 5;
        ctx.save();
        ctx.translate(dx, centerY + bob);
        ctx.scale(0.85 + 0.15 * intro, 0.85 + 0.15 * intro);
        drawBlockDigit(ctx, digits[i], 0, 0, boxW, boxH, cols[i]);
        ctx.restore();
      }
    }
  }

  // ---- Reduced-motion still picture: everybody together in a peaceful row ---------------------------
  function drawStillPicture(ctx, ms, phone, of, width, height, light) {
    const groundY = height - GROUND_FROM_BOTTOM;
    const toX = (u) => (u - (phone - 1)) * width;
    const minuteIndex = Math.floor(ms / 60000);

    // Five ducklings trailing behind Mother Duck in a neat row on the left half
    const motherU = 0.42 * of;
    drawDuckActor(ctx, {
      id: 0, isMother: true, state: "wait", phase: 0, hop: 0, lookOut: 0, exclaim: 0, quacking: false, quackAge: 0
    }, toX(motherU), groundY, light);

    for (let i = 1; i <= 5; i++) {
      const du = lerp(0.32 * of, 0.08 * of, (i - 1) / 4);
      const cx = toX(du);
      if (cx > -90 && cx < width + 90) {
        drawDuckActor(ctx, {
          id: i, isMother: false, state: "wait", phase: 0, hop: 0, lookOut: i === 5 ? 1 : 0, exclaim: 0, quacking: false, quackAge: 0
        }, cx, groundY, light);
      }
    }

    // The songbird perched peacefully in the middle-right
    const birdU = 0.56 * of;
    const bx = toX(birdU);
    if (bx > -80 && bx < width + 80) {
      drawBird(ctx, {
        active: true, dir: -1, u: birdU, alt: 0, phase: "sing",
        wing: 0, pitch: 0, tailBob: 0, beakOpen: 0.45, notePulse: 0.55
      }, bx, groundY, light);
    }

    // Two standing horses with whole Noun riders on the right side of the row
    const base = (((minuteIndex % 3) + 3) % 3) * 4;
    for (let k = 0; k < 2; k++) {
      const hu = lerp(0.75 * of, 0.93 * of, k);
      const hx = toX(hu);
      if (hx > -220 && hx < width + 220) {
        ctx.fillStyle = light.stars > 0.5 ? "rgba(6, 10, 26, 0.42)" : "rgba(19, 32, 77, 0.18)";
        ctx.beginPath();
        ctx.ellipse(hx - 27 * HORSE_Z, groundY + 2 + k * 6, 22 * HORSE_Z, 4.5, 0, 0, TAU);
        ctx.fill();
        drawHorseWithRider(ctx, base + k, "stand", 0, hx, groundY + 2 + k * 6, HORSE_Z, 0);
      }
    }
  }

  // ---- THE PURE PUBLIC DRAW FUNCTION ----------------------------------------------------------------
  // draw(ctx, ms, phone, of, width, height[, opts])
  // Completely pure: no DOM reads, no window.location, no Date.now(), no page parts.
  function draw(ctx, ms, phone, of, width, height, opts) {
    const n = Math.max(1, Math.min(6, Math.round(of || 4)));
    const p = Math.max(1, Math.min(n, Math.round(phone || 1)));
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    const still = !!(opts && opts.still);

    const ny = newYearState(ms);
    const light = ny ? {
      sky: PALETTES.deep[0], farHill: PALETTES.deep[1], nearHill: PALETTES.deep[2],
      foliage: PALETTES.deep[3], verge: PALETTES.deep[4], walk: PALETTES.deep[5],
      joint: PALETTES.deep[6], curb: PALETTES.deep[7], road: PALETTES.deep[8],
      cloud: PALETTES.deep[9], stars: 1.0, lamp: 1.0, sun: null, moon: null
    } : lightAt(ms);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.clip();

    drawBackground(ctx, ms, p, n, w, h, light);

    if (ny) {
      drawNewYear(ctx, ms, ny, p, n, w, h, light, still);
      ctx.restore();
      return;
    }

    if (still) {
      drawStillPicture(ctx, ms, p, n, w, h, light);
      ctx.restore();
      return;
    }

    const groundY = h - GROUND_FROM_BOTTOM;
    const toX = (u) => (u - (p - 1)) * w;
    const minuteIndex = Math.floor(ms / 60000);
    const t = (((ms % 60000) + 60000) % 60000) / 1000;

    // Act 1 (:00 - :26): Mother duck + 5 ducklings
    if (t < 26.2) {
      const ducks = ducksAt(t, minuteIndex, n);
      for (let i = ducks.length - 1; i >= 0; i--) {
        const d = ducks[i];
        if (!d.active) continue;
        const cx = toX(d.u);
        if (cx < -160 || cx > w + 160) continue;
        drawDuckActor(ctx, d, cx, groundY, light);
      }
    }

    // Act 2 (:28 - :42): The bird
    if (t >= 27.9 && t <= 42.1) {
      const b = birdAt(t, minuteIndex, n);
      if (b.active) {
        const bx = toX(b.u);
        if (bx > -120 && bx < w + 120) {
          drawBird(ctx, b, bx, groundY, light);
        }
      }
    }

    // Act 3 (:44 - :58): Four of the twelve horses from public/track/horses.js
    if (t >= 43.8 && t <= 58.6) {
      const horses = horsesAt(t, minuteIndex, n);
      for (let i = 0; i < horses.length; i++) {
        const hr = horses[i];
        if (!hr.active) continue;
        const noseX = toX(hr.u);
        if (noseX < -240 || noseX > w + 260) continue;
        const hoofY = groundY + hr.yOff;
        // Flat ground shadow
        ctx.fillStyle = light.stars > 0.5 ? "rgba(6, 10, 26, 0.44)" : "rgba(19, 32, 77, 0.2)";
        ctx.beginPath();
        ctx.ellipse(noseX - 27 * HORSE_Z, hoofY, 23 * HORSE_Z, 5, 0, 0, TAU);
        ctx.fill();

        // Crisp flat dust puffs behind hooves
        ctx.fillStyle = mixHex(light.walk, "#ffffff", 0.32);
        for (let k = 0; k < 3; k++) {
          const a = ((hr.gait * 1.15 + k * 0.33) % 1);
          const dx = noseX - 42 * HORSE_Z - a * 34;
          const dy = hoofY - 3 - Math.sin(a * Math.PI) * 14;
          const sz = (1 - a) * 6;
          if (sz > 1) ctx.fillRect(Math.round(dx), Math.round(dy), Math.round(sz), Math.round(sz));
        }

        const hop = [0, 2, 4, 2, 0, 2, 4, 2][Math.floor((((hr.gait + 0.3) % 1) + 1) % 1 * 8)];
        drawHorseWithRider(ctx, hr.id, "run", hr.gait, noseX, hoofY, HORSE_Z, hop);
      }
    }

    ctx.restore();
  }

  window.draw = draw;
  window.DUCKS_SHOW = {
    draw,
    lightAt,
    newYearState,
    ducksAt,
    birdInfo,
    birdAt,
    horsesAt,
    GROUND_FROM_BOTTOM
  };
})();
