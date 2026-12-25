// Pure drawing & timing engine for DUCKS IN A ROW (officenoun.xyz/ducks).
// Exposes window.draw(ctx, ms, phone, of, width, height) with zero DOM or page dependencies.
// Every position, color, and scheduled sound event derives purely from ms. CC0.
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const REF_W = 390; // Reference CSS phone width for world-unit conversions

  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => {
    const c = clamp(t, 0, 1);
    return c * c * (3 - 2 * c);
  };
  const easeOut = (t) => {
    const c = clamp(t, 0, 1);
    return 1 - (1 - c) * (1 - c);
  };

  // Pure CSS-pixel scale metrics: full size on upright phones (height >= 500),
  // 60% on landscape / short screens (height < 500) so neighboring phones match pixel-for-pixel.
  function metricsFor(height) {
    const k = height < 500 ? 0.6 : 1.0;
    const groundFromBottom = Math.round(170 * k); // 170 upright, 102 landscape
    const motherPx = height < 500 ? 134.4 : 224;  // 224 upright (32*7), 60% landscape
    const ducklingPx = height < 500 ? 76.8 : 128; // 128 upright (32*4), 60% landscape
    const horseZ = height < 500 ? 3 : 5;          // Z=5 upright, Z=3 (60%) landscape
    const birdScale = height < 500 ? 1.55 : 2.58; // ~150px wide upright, ~90px landscape
    const horizonOffset = Math.round(34 * k);
    const lampH = Math.round(212 * k);
    const lampGlobeR = Math.round(11 * k);
    const planeAlt = Math.round(318 * k);         // above horizonY
    return {
      k,
      groundFromBottom,
      motherPx,
      ducklingPx,
      horseZ,
      birdScale,
      horizonOffset,
      lampH,
      lampGlobeR,
      planeAlt
    };
  }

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
    const { up, down } = sunTimes(ms);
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
  const STARS = Array.from({ length: 150 }, () => [
    rng() * 6,
    72 + rng() * 480,
    rng() < 0.24 ? 3 : 2,
    Math.floor(rng() * 11)
  ]);

  const TREES = [
    { u: 0.18, h: 66, lean: 8 },
    { u: 0.86, h: 52, lean: -6 },
    { u: 1.24, h: 72, lean: 9 },
    { u: 1.88, h: 56, lean: -7 },
    { u: 2.21, h: 64, lean: 7 },
    { u: 2.89, h: 74, lean: 10 },
    { u: 3.22, h: 58, lean: -8 },
    { u: 3.87, h: 68, lean: 8 },
    { u: 4.24, h: 54, lean: -5 },
    { u: 4.86, h: 70, lean: 9 },
    { u: 5.22, h: 60, lean: -6 },
    { u: 5.84, h: 64, lean: 7 }
  ];

  // Lamp post horizontal offset within each phone (near middle of every phone!)
  const LAMP_OFFSET_U = 0.52;
  const lampUForPhone = (phoneIdx1) => (phoneIdx1 - 1) + LAMP_OFFSET_U;

  // Continuous low El Segundo hill contours parameterized by u (phone widths)
  function farHillH(u, k) {
    return (92 + 28 * Math.sin(u * 1.15 + 0.4) + 16 * Math.sin(u * 2.45 + 1.9) + 6 * Math.sin(u * 4.7 + 0.3)) * k;
  }
  function nearHillH(u, k) {
    return (50 + 18 * Math.sin(u * 1.55 + 2.2) + 10 * Math.sin(u * 3.1 + 0.7) + 4 * Math.sin(u * 6.2 + 1.1)) * k;
  }

  // ---- Pure Noun & Horse pixel renderers (zero DOM / zero offscreen canvas) -------------------------
  function drawNounSprite(ctx, idx, left, top, scale) {
    const data = globalThis.DUCKS_NOUNS;
    if (!data || !data.s[idx]) return;
    const pal = data.p;
    const runs = data.s[idx];
    const pad = 0.25;
    for (let i = 0; i < runs.length; i += 4) {
      const y = runs[i], x = runs[i + 1], w = runs[i + 2], c = runs[i + 3];
      ctx.fillStyle = pal[c];
      ctx.fillRect(left + x * scale, top + y * scale, w * scale + pad, scale + pad);
    }
  }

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

  // Banner message: "get your ducks in a row", alternating with "merry christmas" Dec 24-26
  // and "happy new year" Dec 31-Jan 2. Alternates across even minutes too so holiday greetings
  // still fly when odd minutes carry the newest #just-now stitch.
  function bannerTextAt(ms, minuteIndex) {
    const d = new Date(ms);
    const mo = d.getMonth();
    const day = d.getDate();
    const holiday =
      mo === 11 && day >= 24 && day <= 26 ? "merry christmas"
        : (mo === 11 && day === 31) || (mo === 0 && day <= 2) ? "happy new year"
        : null;
    if (!holiday) return "get your ducks in a row";
    const isEven = (((minuteIndex % 2) + 2) % 2) === 0;
    const pairEven = (((Math.floor(minuteIndex / 2) % 2) + 2) % 2) === 0;
    if (isEven) return pairEven ? "get your ducks in a row" : holiday;
    return pairEven ? holiday : "get your ducks in a row";
  }

  // Act 1 (:00 - :26): Mother duck (224px) + 5 ducklings (128px), generously spaced so nobody bumps!
  // Duckling 4 always clears the right edge right at t = 17.6s for any of = 2..6;
  // Duckling 5 trails behind, stops at the middle of the row for 1.5s, gets startled, and sprints off!
  function ducksAt(t, minuteIndex, of) {
    const startU = -0.46;
    const endU = of + 0.46;
    const span = endU - startU;
    const motherGapU = 0.58; // ~226px at 390px, ~186px at 320px (mother half 112 + chick half 64 = 176px)
    const chickGapU = 0.45;  // ~176px at 390px, ~144px at 320px (chick width 128px -> zero bumping!)
    const trainLen = motherGapU + 3 * chickGapU; // 1.93 phone-widths from mother to duckling 4
    const totalDist = span + trainLen;
    const clearT = 17.6;
    const speed = totalDist / clearT;

    const list = [];
    for (let i = 0; i < 5; i++) {
      const lagU = i === 0 ? 0 : motherGapU + (i - 1) * chickGapU;
      const lagT = lagU / speed;
      const localT = t - lagT;
      const u = startU + localT * speed;
      const active = u >= startU - 0.12 && u <= endU + 0.12;
      const strideRate = i === 0 ? 5.0 : 7.4;
      const phase = localT * strideRate + i * 1.1;

      // Each duck says one small quack on whichever phone it's on
      const qFrac = 0.14 + (((minuteIndex * 7 + i * 19 + 5) % 23) / 23) * 0.72;
      const qU = qFrac * of;
      const quackT = lagT + (qU - startU) / speed;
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

    // Duckling 5 (always late!): enters cleanly behind duckling 4, walks to middle of row,
    // stops and looks out for 1.5s, sees everybody's gone, hops in surprise, and runs!
    const midU = of * 0.5;
    const walkStart = (trainLen + 0.62) / speed; // Guaranteed >=0.62 phone-widths behind duckling 4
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
      const p = (t - walkStart) / Math.max(0.5, stopAt - walkStart);
      const ep = p < 0.85 ? (p / 0.85) * 0.92 : 0.92 + 0.08 * easeOut((p - 0.85) / 0.15);
      u5 = lerp(startU, midU, ep);
      state5 = "walk";
      phase5 = (t - walkStart) * 5.6;
    } else if (t >= stopAt && t < lookEnd) {
      u5 = midU;
      state5 = "look";
      lookOut5 = ease((t - stopAt) / 0.25) * (1 - ease((t - (lookEnd - 0.2)) / 0.2));
      phase5 = 0;
    } else if (t >= lookEnd && t < reactEnd) {
      u5 = midU;
      state5 = "startle";
      const rp = (t - lookEnd) / (reactEnd - lookEnd);
      hop5 = Math.sin(clamp(rp / 0.7, 0, 1) * Math.PI) * 28;
      exclaim5 = rp < 0.85 ? 1 : 1 - (rp - 0.85) / 0.15;
      phase5 = 0;
    } else if (t >= reactEnd && t <= runEnd + 0.2) {
      const rp = (t - reactEnd) / (runEnd - reactEnd);
      const accel = Math.pow(clamp(rp, 0, 1.05), 1.25);
      u5 = lerp(midU, endU, accel);
      state5 = "run";
      phase5 = (t - reactEnd) * 17.5;
    }

    const quackT5 = 19.56;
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

  // Act 2 (:28 - :42): The Bird — lands right on top of the lamp post near the middle of its phone!
  const BIRD_PERMS = {
    1: [1],
    2: [1, 2],
    3: [2, 1, 3],
    4: [2, 4, 1, 3],
    5: [3, 1, 4, 2, 5],
    6: [3, 5, 1, 4, 2, 6]
  };

  // Three real-sounding California morning songbird phrases
  const BIRD_SONGS = [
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
    const dir = landPhone > of / 2 ? 1 : -1;
    const landU = lampUForPhone(landPhone); // Exact center of this phone's lamp post!
    const notes = BIRD_SONGS[((minuteIndex % BIRD_SONGS.length) + BIRD_SONGS.length) % BIRD_SONGS.length];
    return { landPhone, dir, landU, notes };
  }

  // alt is CSS px ABOVE the lamp post's perch crown (0 = standing on top of the lamp post!)
  function birdAt(t, minuteIndex, of, k) {
    const info = birdInfo(minuteIndex, of);
    if (t < 27.9 || t > 42.1) return { active: false, ...info };

    const { dir, landU, notes } = info;
    const enterU = dir > 0 ? -0.45 : of + 0.45;
    const exitU = dir > 0 ? of + 0.45 : -0.45;
    const flyAlt = 195 * k;

    let u = landU;
    let alt = 0;
    let phase = "perch";
    let wing = 0;
    let pitch = 0;
    let tailBob = 0;
    let beakOpen = 0;
    let notePulse = 0;

    if (t < 31.2) {
      // 28.0..31.2: flies in high, glides gently down onto the top of the lamp post
      const p = clamp((t - 28.0) / 3.2, 0, 1);
      const easeP = 1 - Math.pow(1 - p, 1.55);
      u = lerp(enterU, landU, easeP);
      alt = flyAlt * Math.pow(1 - p, 1.8) + Math.sin(p * Math.PI) * 16 * k * (1 - p);
      if (p < 0.5) {
        phase = "fly";
        wing = Math.sin((t - 28.0) * 16.0);
        pitch = -0.14 * (1 - p);
      } else {
        phase = "glide";
        const gp = (p - 0.5) / 0.5;
        wing = lerp(0.28, 0.68, ease(gp));
        pitch = lerp(-0.16, 0.22, ease(gp));
      }
    } else if (t < 32.0) {
      // 31.2..32.0: settles on the lamp crown, folds wings, tail bobs once
      const sp = (t - 31.2) / 0.8;
      u = landU;
      alt = 0;
      phase = "perch";
      tailBob = Math.sin(sp * Math.PI * 2) * Math.exp(-sp * 3) * 0.24;
    } else if (t < 37.8) {
      // 32.0..37.8: sings from the lamp post! Beak opens wide on every single note!
      u = landU;
      alt = 0;
      phase = "sing";
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (t >= n.t0 && t <= n.t1) {
          const np = (t - n.t0) / (n.t1 - n.t0);
          const env = Math.sin(np * Math.PI);
          beakOpen = clamp(Math.pow(env, 0.65) * 1.1, 0, 1);
          notePulse = env;
          tailBob = -0.11 * env;
          break;
        }
      }
    } else if (t < 38.6) {
      // 37.8..38.6: one joyful little hop right on top of the lamp post!
      const hp = clamp((t - 37.8) / 0.46, 0, 1);
      u = landU;
      alt = hp < 1 ? Math.sin(hp * Math.PI) * 30 * k : 0;
      phase = hp < 1 ? "hop" : "perch";
      pitch = hp < 1 ? (0.5 - hp) * 0.2 : 0;
      if (t >= 38.26) {
        const lp = (t - 38.26) / 0.34;
        tailBob = Math.sin(lp * Math.PI) * 0.2;
      }
    } else {
      // 38.6..42.0: pushes off the lamp post and soars cleanly away
      const fp = clamp((t - 38.6) / 3.4, 0, 1);
      u = lerp(landU, exitU, Math.pow(fp, 1.25));
      alt = (flyAlt + 35 * k) * Math.pow(fp, 1.32);
      phase = "fly";
      wing = Math.sin((t - 38.6) * 17.5);
      pitch = 0.24 * (1 - fp * 0.4);
    }

    return {
      active: true,
      ...info,
      t, u, alt, phase, wing, pitch, tailBob, beakOpen, notePulse
    };
  }

  // Act 3 (:44 - :58): Four of the twelve horses from public/track/horses.js at Z=5 (Z=3 landscape)
  function horsesAt(t, minuteIndex, of) {
    const base = (((minuteIndex % 3) + 3) % 3) * 4;
    const ids = [base, base + 1, base + 2, base + 3];
    // Nose starts just off-screen left (horse body trails behind nose); exits well past right edge so tail clears
    const startU = -0.06;
    const endU = of + 0.92;
    const span = endU - startU;
    const runDur = 10.6;
    const delays = [0.0, 0.86, 1.74, 2.66];
    const yOffs = [-22, -8, 6, 20];

    const list = [];
    for (let k = 0; k < 4; k++) {
      const localT = t - (44.0 + delays[k]);
      const prog = localT / runDur;
      const surge = Math.sin(prog * Math.PI * 2 + k * 1.4) * 0.015;
      const u = startU + (prog + surge) * span;
      const active = prog >= -0.05 && prog <= 1.05;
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

  // Upright midcentury globe lamp post centered cleanly at x, with flat top perch at (x, perchY)
  function drawLampPost(ctx, x, baseY, m, light) {
    const k = m.k;
    const poleCol = mixHex("#6e7a99", "#374266", light.lamp);
    const poleTopY = baseY - m.lampH;
    const globeR = m.lampGlobeR;
    const globeY = poleTopY - globeR + 2 * k;
    const perchY = globeY - globeR - 2 * k;

    // Tapered midcentury post + pedestal base + subtle collar under globe
    ctx.fillStyle = poleCol;
    ctx.fillRect(Math.round(x - 3.5 * k), Math.round(poleTopY), Math.round(7 * k), Math.round(m.lampH));
    ctx.fillRect(Math.round(x - 10 * k), Math.round(baseY - 12 * k), Math.round(20 * k), Math.round(12 * k));
    ctx.fillRect(Math.round(x - 7 * k), Math.round(baseY - 22 * k), Math.round(14 * k), Math.round(11 * k));
    ctx.fillRect(Math.round(x - 9 * k), Math.round(poleTopY - 2 * k), Math.round(18 * k), Math.round(5 * k));

    // Soft flat lamplight cone at dusk/night
    if (light.lamp > 0.35) {
      ctx.save();
      ctx.globalAlpha = 0.085 * light.lamp;
      ctx.fillStyle = "#fff1bd";
      ctx.beginPath();
      ctx.moveTo(x - globeR, globeY + globeR * 0.5);
      ctx.lineTo(x + globeR, globeY + globeR * 0.5);
      ctx.lineTo(x + 92 * k, baseY + 86 * k);
      ctx.lineTo(x - 92 * k, baseY + 86 * k);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.16 * light.lamp;
      ctx.beginPath();
      ctx.arc(x, globeY, globeR * 2.4, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Glowing or milk-glass midcentury globe
    ctx.fillStyle = light.lamp > 0.35 ? "#fff7d6" : "#e2e8f5";
    ctx.beginPath();
    ctx.arc(x, globeY, globeR, 0, TAU);
    ctx.fill();

    // Crisp flat midcentury cap on top of the globe (the bird's perch!)
    ctx.fillStyle = poleCol;
    ctx.fillRect(Math.round(x - globeR * 0.95), Math.round(perchY), Math.round(globeR * 1.9), Math.max(3, Math.round(4 * k)));
    return perchY;
  }

  function drawBackground(ctx, ms, phone, of, width, height, m, light) {
    const k = m.k;
    const groundY = height - m.groundFromBottom;
    const horizonY = groundY - m.horizonOffset;
    const toX = (u) => (u - (phone - 1)) * width;

    // 1. Six flat midcentury sky bands measured UPWARD from horizonY so bottoms align
    const bandHeights = [66 * k, 74 * k, 84 * k, 96 * k, 112 * k];
    ctx.fillStyle = light.sky[0];
    ctx.fillRect(0, 0, width, Math.max(0, horizonY + 4));
    let bandBottom = horizonY + 2;
    for (let i = 5; i >= 1; i--) {
      const bh = bandHeights[5 - i];
      const top = bandBottom - bh;
      ctx.fillStyle = light.sky[i];
      ctx.fillRect(0, Math.floor(top), width, Math.ceil(bh) + 2);
      bandBottom = top;
    }

    // 2. Crisp flat stars at dusk & night
    if (light.stars > 0.02) {
      for (let i = 0; i < STARS.length; i++) {
        const [su, sy, sz, p] = STARS[i];
        const sx = toX(su);
        if (sx < -6 || sx > width + 6) continue;
        const y = horizonY - sy * k;
        if (y < -4 || y > horizonY - 24 * k) continue;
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
      const sy = horizonY - 26 * k - light.sun.alt * 230 * k;
      if (sx > -80 && sx < width + 80) {
        const col = mixHex("#ffcf6b", "#fff5d1", clamp(light.sun.alt * 2.2, 0, 1));
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(sx, sy, 40 * k, 0, TAU);
        ctx.fill();
      }
    }
    if (light.moon) {
      const moonU = lerp(0.16 * of, 0.84 * of, light.moon.prog);
      const mx = toX(moonU);
      const my = horizonY - 40 * k - light.moon.alt * 215 * k;
      if (mx > -60 && mx < width + 60) {
        const r = 26 * k;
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
      if (cx < -160 || cx > width + 160) continue;
      const cy = horizonY - (145 + (i * 53) % 175) * k;
      const q = (0.82 + (i % 3) * 0.22) * k;
      ctx.save();
      ctx.fillStyle = light.cloud;
      ctx.globalAlpha = light.stars > 0.45 ? 0.34 : 0.88;
      const bw = 104 * q, bh = 18 * q;
      ctx.beginPath();
      ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, bh / 2);
      ctx.arc(cx - 18 * q, cy - 8 * q, 19 * q, 0, TAU);
      ctx.arc(cx + 14 * q, cy - 6 * q, 15 * q, 0, TAU);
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
      ctx.lineTo(x, horizonY - farHillH(u, k));
    }
    ctx.lineTo(width + step, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < TREES.length; i++) {
      const tr = TREES[i];
      const tx = toX(tr.u);
      if (tx < -80 || tx > width + 80) continue;
      drawPalm(ctx, tx, horizonY - nearHillH(tr.u, k) + 14 * k, tr.h * k, tr.lean * k, light.foliage);
    }

    ctx.fillStyle = light.nearHill;
    ctx.beginPath();
    ctx.moveTo(-step, horizonY + 4);
    for (let x = -step; x <= width + step; x += step) {
      const u = (phone - 1) + x / width;
      ctx.lineTo(x, horizonY - nearHillH(u, k));
    }
    ctx.lineTo(width + step, horizonY + 4);
    ctx.closePath();
    ctx.fill();

    // 6. Coastal verge + Midcentury Lamp Posts (near middle of every phone — the bird's perch!)
    const vergeH = Math.round(14 * k);
    ctx.fillStyle = light.verge;
    ctx.fillRect(0, horizonY, width, vergeH + 2);

    const lampBaseY = horizonY + Math.round(11 * k);
    for (let lp = Math.max(1, phone - 1); lp <= Math.min(of, phone + 1); lp++) {
      const lx = toX(lampUForPhone(lp));
      if (lx > -120 && lx < width + 120) {
        drawLampPost(ctx, lx, lampBaseY, m, light);
      }
    }

    // 7. Long flat concrete sidewalk, continuous expansion joints, curb, and asphalt edge
    const walkTop = lampBaseY;
    const roadH = Math.round(34 * k);
    const curbH = Math.round(16 * k);
    const curbTop = height - roadH - curbH;
    const roadTop = height - roadH;

    ctx.fillStyle = light.walk;
    ctx.fillRect(0, walkTop, width, curbTop - walkTop);
    ctx.fillStyle = light.joint;
    ctx.fillRect(0, walkTop, width, Math.max(2, Math.round(2.5 * k)));

    const jointStep = 0.44;
    const kMin = Math.floor(((phone - 1) - 0.25) / jointStep);
    const kMax = Math.ceil((phone + 0.25) / jointStep);
    ctx.strokeStyle = light.joint;
    ctx.lineWidth = Math.max(2, Math.round(2.5 * k));
    ctx.beginPath();
    for (let j = kMin; j <= kMax; j++) {
      const jx = toX(j * jointStep);
      ctx.moveTo(jx, walkTop);
      ctx.lineTo(jx - 26 * k, curbTop);
    }
    ctx.stroke();

    ctx.fillStyle = light.curb;
    ctx.fillRect(0, curbTop, width, curbH);
    ctx.fillStyle = light.joint;
    ctx.fillRect(0, curbTop, width, Math.max(2, Math.round(2.5 * k)));
    ctx.fillStyle = light.road;
    ctx.fillRect(0, roadTop, width, roadH);
  }

  // ---- Banner Plane (flies right -> left high in the sky while the ducks walk!) ---------------------
  function drawBannerPlane(ctx, ms, t, minuteIndex, phone, of, width, height, m, light, customBanner) {
    if (t < 1.0 || t > 25.6) return;
    const k = m.k;
    const groundY = height - m.groundFromBottom;
    const horizonY = groundY - m.horizonOffset;
    const planeY = Math.max(44 * k, horizonY - m.planeAlt);
    const toX = (u) => (u - (phone - 1)) * width;

    const rawText = typeof customBanner === "string" && customBanner.trim()
      ? customBanner.trim()
      : bannerTextAt(ms, minuteIndex);
    const chars = Array.from(rawText.toUpperCase());
    if (!chars.length) return;

    const charStepPx = 28 * k;          // Crisp generous uppercase tracking
    const padPx = 28 * k;
    const bannerLenPx = chars.length * charStepPx + padPx * 2 + 18 * k; // grows to fit any stitch, same height
    const ropeLenPx = 56 * k;
    const planeLenPx = 104 * k;

    const bannerLenU = bannerLenPx / REF_W;
    const ropeLenU = ropeLenPx / REF_W;
    const planeLenU = planeLenPx / REF_W;

    // Flies right -> left from off right edge until banner tail clears the left phone well before :26!
    const startU = of + 0.35;
    const endU = -(planeLenU + ropeLenU + bannerLenU + 0.22);
    const p = (t - 1.2) / 24.0; // t = 1.2 -> 25.2 (banner tail clears left edge by 25.2s < :26)
    if (p < -0.02 || p > 1.02) return;

    const noseU = lerp(startU, endU, p);
    const tailU = noseU + planeLenU;
    const bannerStartU = tailU + ropeLenU;
    const bannerEndU = bannerStartU + bannerLenU;

    // Quick visibility cull for this phone
    if (bannerEndU < (phone - 1) - 0.15 || noseU > phone + 0.15) return;

    const waveAt = (u) => Math.sin((u - bannerStartU) * 7.8 + t * 5.2) * 5.5 * k;
    const bannerH = 56 * k;
    const halfH = bannerH / 2;

    // 1. Tow rope connecting plane tail to banner spreader bar (continuous in world u)
    const tx0 = toX(tailU - 0.02);
    const ty0 = planeY + 2 * k;
    const bx0 = toX(bannerStartU);
    const by0 = planeY + waveAt(bannerStartU);
    ctx.strokeStyle = light.stars > 0.5 ? "#c9d4f0" : "#2b3754";
    ctx.lineWidth = Math.max(1.5, 2 * k);
    ctx.beginPath();
    ctx.moveTo(tx0, ty0);
    ctx.lineTo(bx0 - 10 * k, by0);
    ctx.moveTo(bx0 - 10 * k, by0);
    ctx.lineTo(bx0, by0 - halfH + 4 * k);
    ctx.moveTo(bx0 - 10 * k, by0);
    ctx.lineTo(bx0, by0 + halfH - 4 * k);
    ctx.stroke();

    // 2. Waving flat midcentury cloth banner (sampled in world u so seams match 100%!)
    const segs = Math.max(48, chars.length * 2);
    const topPts = [];
    const botPts = [];
    for (let i = 0; i <= segs; i++) {
      const u = lerp(bannerStartU, bannerEndU, i / segs);
      const x = toX(u);
      const wv = waveAt(u);
      topPts.push([x, planeY + wv - halfH]);
      botPts.push([x, planeY + wv + halfH]);
    }
    const notchU = bannerEndU - (18 * k) / REF_W;
    const notchX = toX(notchU);
    const notchY = planeY + waveAt(notchU);

    ctx.fillStyle = "#fbf8f0";
    ctx.beginPath();
    ctx.moveTo(topPts[0][0], topPts[0][1]);
    for (let i = 1; i <= segs; i++) ctx.lineTo(topPts[i][0], topPts[i][1]);
    ctx.lineTo(notchX, notchY);
    for (let i = segs; i >= 0; i--) ctx.lineTo(botPts[i][0], botPts[i][1]);
    ctx.closePath();
    ctx.fill();

    // Flat midcentury red top/bottom trim stripes along the cloth wave
    const drawTrim = (offsetY, col, lw) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = lw;
      ctx.beginPath();
      for (let i = 0; i <= segs; i++) {
        const u = lerp(bannerStartU, bannerEndU, i / segs);
        const x = toX(u);
        const y = planeY + waveAt(u) + offsetY;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };
    drawTrim(-halfH + 3.5 * k, "#e8523a", 4.5 * k);
    drawTrim(halfH - 3.5 * k, "#e8523a", 4.5 * k);

    // Leading wooden spreader bar
    ctx.fillStyle = "#13204d";
    ctx.fillRect(Math.round(bx0 - 2 * k), Math.round(by0 - halfH - 2 * k), Math.max(3, Math.round(4 * k)), Math.round(bannerH + 4 * k));

    // 3. Big crisp plain-text letters on canvas, anchored individually in world u
    const fontPx = Math.round(31 * k);
    ctx.font = `700 ${fontPx}px Jost, Futura, "Avenir Next", sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#13204d";
    const stepU = charStepPx / REF_W;
    const firstCharU = bannerStartU + (padPx + charStepPx * 0.5) / REF_W;

    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === " ") continue;
      const cu = firstCharU + i * stepU;
      const cx = toX(cu);
      if (cx < -40 || cx > width + 40) continue;
      const cy = planeY + waveAt(cu) + 1 * k;
      ctx.fillText(ch, cx, cy);
    }

    // 4. Little flat midcentury propeller plane (facing LEFT!)
    const px = toX(noseU + planeLenU * 0.5);
    if (px > -140 && px < width + 140) {
      const bob = Math.sin(t * 4.2) * 2.5 * k;
      ctx.save();
      ctx.translate(px, planeY + bob);
      const s = k;

      // Tail vertical stabilizer & horizontal fin (right side, since plane flies left)
      ctx.fillStyle = "#e8523a";
      ctx.beginPath();
      ctx.moveTo(30 * s, 2 * s);
      ctx.lineTo(48 * s, -19 * s);
      ctx.lineTo(52 * s, -19 * s);
      ctx.lineTo(48 * s, 4 * s);
      ctx.closePath();
      ctx.fill();

      // Tail stripe
      ctx.fillStyle = "#ffeecb";
      ctx.fillRect(42 * s, -11 * s, 8 * s, 4 * s);

      // Fuselage body
      ctx.fillStyle = "#e8523a";
      ctx.beginPath();
      ctx.moveTo(-46 * s, 1 * s);
      ctx.quadraticCurveTo(-40 * s, -10 * s, -16 * s, -11 * s);
      ctx.lineTo(14 * s, -9 * s);
      ctx.lineTo(48 * s, -2 * s);
      ctx.lineTo(48 * s, 5 * s);
      ctx.lineTo(8 * s, 11 * s);
      ctx.lineTo(-34 * s, 10 * s);
      ctx.quadraticCurveTo(-45 * s, 9 * s, -46 * s, 1 * s);
      ctx.closePath();
      ctx.fill();

      // Cream fuselage cheatline
      ctx.fillStyle = "#ffeecb";
      ctx.fillRect(-38 * s, 1 * s, 82 * s, 4 * s);

      // Navy cockpit window
      ctx.fillStyle = "#13204d";
      ctx.beginPath();
      ctx.moveTo(-22 * s, -9 * s);
      ctx.lineTo(-4 * s, -9 * s);
      ctx.lineTo(-2 * s, -1 * s);
      ctx.lineTo(-25 * s, -1 * s);
      ctx.closePath();
      ctx.fill();

      // High wing & strut
      ctx.fillStyle = "#ffeecb";
      ctx.beginPath();
      ctx.roundRect(-24 * s, -17 * s, 36 * s, 6.5 * s, 3 * s);
      ctx.fill();
      ctx.strokeStyle = "#13204d";
      ctx.lineWidth = Math.max(1.5, 2.2 * s);
      ctx.beginPath();
      ctx.moveTo(-8 * s, -11 * s);
      ctx.lineTo(-14 * s, 7 * s);
      ctx.stroke();

      // Little landing gear wheel
      ctx.beginPath();
      ctx.moveTo(-22 * s, 9 * s);
      ctx.lineTo(-24 * s, 18 * s);
      ctx.stroke();
      ctx.fillStyle = "#13204d";
      ctx.beginPath();
      ctx.arc(-24 * s, 19 * s, 4.5 * s, 0, TAU);
      ctx.fill();

      // Nose spinner & spinning propeller disc
      ctx.fillStyle = "#ffb81f";
      ctx.beginPath();
      ctx.arc(-47 * s, 1 * s, 4 * s, 0, TAU);
      ctx.fill();

      const propH = (12 + 8 * Math.abs(Math.sin(t * 48))) * s;
      ctx.fillStyle = light.stars > 0.45 ? "rgba(255, 238, 203, 0.75)" : "rgba(19, 32, 77, 0.55)";
      ctx.fillRect(-51 * s, 1 * s - propH, 3 * s, propH * 2);

      ctx.restore();
    }
  }

  // ---- Duck rendering (whole CC0 Noun + waddle feet + shadow + quack/surprise cues) -----------------
  function drawDuckActor(ctx, d, cx, groundY, m, light) {
    const k = m.k;
    const size = d.isMother ? m.motherPx : m.ducklingPx;
    const scale = size / 32;
    const isMoving = d.state === "walk" || d.state === "run";
    const isRunning = d.state === "run";

    const waddleAmp = isRunning ? 0.115 : isMoving ? 0.075 : 0;
    const lean = isRunning ? 0.13 : d.lookOut > 0 ? -0.05 * d.lookOut : 0;
    const tilt = Math.sin(d.phase) * waddleAmp + lean;
    const bob = isMoving ? Math.abs(Math.sin(d.phase)) * (isRunning ? 14 * k : d.isMother ? 9 * k : 7 * k) : 0;
    const lift = bob + (d.hop || 0) * k;

    // Crisp flat shadow on sidewalk
    const shadowW = size * (0.34 - Math.min(0.1, lift * 0.0025));
    ctx.fillStyle = light.stars > 0.5 ? "rgba(6, 10, 26, 0.42)" : "rgba(19, 32, 77, 0.18)";
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 3 * k, shadowW, (d.isMother ? 8.5 : 5.5) * k, 0, 0, TAU);
    ctx.fill();

    // Running dust puffs behind the late duckling
    if (isRunning) {
      ctx.fillStyle = mixHex(light.walk, "#ffffff", 0.35);
      for (let p = 0; p < 3; p++) {
        const age = ((d.phase * 0.18 + p * 0.33) % 1);
        const px = cx - 36 * k - age * 52 * k;
        const py = groundY - 5 * k - Math.sin(age * Math.PI) * 16 * k - p * 3 * k;
        const r = (1 - age) * 7.5 * k;
        if (r > 0.8) {
          ctx.beginPath();
          ctx.arc(px, py, r, 0, TAU);
          ctx.fill();
        }
      }
    }

    // Little flat orange duck feet stepping underneath the whole Noun
    const footY = groundY;
    const stride = isMoving ? Math.sin(d.phase) * (d.isMother ? 15 * k : 10 * k) : 0;
    const footLiftL = isMoving ? Math.max(0, Math.cos(d.phase)) * (d.isMother ? 10 * k : 7 * k) : 0;
    const footLiftR = isMoving ? Math.max(0, -Math.cos(d.phase)) * (d.isMother ? 10 * k : 7 * k) : 0;
    const fw = (d.isMother ? 24 : 16) * k;
    const fh = (d.isMother ? 8 : 5.5) * k;

    ctx.fillStyle = "#e68a1e";
    ctx.fillRect(Math.round(cx - fw * 0.5 - stride - 4 * k), Math.round(footY - fh - footLiftL - (d.hop || 0) * k), Math.round(fw), Math.round(fh));
    ctx.fillStyle = "#ff9f24";
    ctx.fillRect(Math.round(cx - fw * 0.5 + stride + 6 * k), Math.round(footY - fh - footLiftR - (d.hop || 0) * k), Math.round(fw), Math.round(fh));

    // Whole 32x32 CC0 Noun drawn cleanly with pivot at bottom center
    ctx.save();
    ctx.translate(cx, groundY - 6 * k - lift);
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
      ctx.lineWidth = (d.isMother ? 4.5 : 3.4) * k;
      ctx.lineCap = "round";
      const spread = (6 + qa * 16) * k;
      const tickLen = (d.isMother ? 14 : 10) * k;
      for (const ang of [-0.42, 0.0, 0.42]) {
        ctx.beginPath();
        ctx.moveTo(bx + Math.cos(ang) * spread, by + Math.sin(ang) * spread);
        ctx.lineTo(bx + Math.cos(ang) * (spread + tickLen), by + Math.sin(ang) * (spread + tickLen));
        ctx.stroke();
      }
      ctx.restore();
    }

    // Crisp flat midcentury "!" when the late duckling sees everybody's gone
    if (d.exclaim > 0.05) {
      const ex = cx + 4 * k;
      const ey = groundY - lift - size - 22 * k;
      ctx.save();
      ctx.globalAlpha = d.exclaim;
      ctx.fillStyle = "#ff5f3f";
      ctx.fillRect(ex - 4.5 * k, ey - 30 * k, 9 * k, 21 * k);
      ctx.fillRect(ex - 4.5 * k, ey - 3 * k, 9 * k, 9 * k);
      ctx.restore();
    }
  }

  // ---- Pure flat midcentury music notes drifting up from the singing bird ---------------------------
  function drawMusicNote(ctx, x, y, r, beamed, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = "round";
    if (!beamed) {
      // Single eighth note
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.15, r * 0.85, -0.35, 0, TAU);
      ctx.fill();
      ctx.lineWidth = Math.max(2, r * 0.42);
      ctx.beginPath();
      ctx.moveTo(x + r * 0.9, y - r * 0.2);
      ctx.lineTo(x + r * 0.9, y - r * 3.8);
      ctx.quadraticCurveTo(x + r * 2.5, y - r * 3.1, x + r * 2.1, y - r * 1.7);
      ctx.stroke();
    } else {
      // Beamed pair of eighth notes
      const dx = r * 2.4;
      const dy = -r * 0.55;
      ctx.beginPath();
      ctx.ellipse(x, y, r * 1.1, r * 0.82, -0.35, 0, TAU);
      ctx.ellipse(x + dx, y + dy, r * 1.1, r * 0.82, -0.35, 0, TAU);
      ctx.fill();
      ctx.lineWidth = Math.max(2, r * 0.4);
      ctx.beginPath();
      ctx.moveTo(x + r * 0.85, y - r * 0.2);
      ctx.lineTo(x + r * 0.85, y - r * 3.5);
      ctx.moveTo(x + dx + r * 0.85, y + dy - r * 0.2);
      ctx.lineTo(x + dx + r * 0.85, y + dy - r * 3.5);
      ctx.stroke();
      ctx.lineWidth = Math.max(3, r * 0.68);
      ctx.beginPath();
      ctx.moveTo(x + r * 0.75, y - r * 3.4);
      ctx.lineTo(x + dx + r * 0.95, y + dy - r * 3.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- The Bird (~150px wide upright, perched right on top of the lamp post!) -----------------------
  function drawBird(ctx, b, cx, perchY, m, light, still) {
    const s = m.birdScale;
    const by = perchY - b.alt;

    // Drifting flat music notes rising gently into the sky on every sung note!
    const noteCol = light.stars > 0.4 ? "#ffeecb" : "#13204d";
    const accentCol = light.stars > 0.4 ? "#ffb81f" : "#33488f";
    if (still && b.phase === "sing") {
      const bx = cx + b.dir * 26 * s;
      const my = by - 26 * s;
      drawMusicNote(ctx, bx + b.dir * 14 * m.k, my - 22 * m.k, 5.5 * m.k, false, noteCol, 0.9);
      drawMusicNote(ctx, bx + b.dir * 42 * m.k, my - 56 * m.k, 5.5 * m.k, true, accentCol, 0.75);
      drawMusicNote(ctx, bx + b.dir * 20 * m.k, my - 92 * m.k, 5.0 * m.k, false, noteCol, 0.52);
    } else if (b.notes && b.t >= 32.0 && b.t <= 39.2) {
      const bx = cx + b.dir * 25 * s;
      const my = by - 25 * s;
      for (let i = 0; i < b.notes.length; i++) {
        const age = b.t - b.notes[i].t0;
        if (age < 0 || age > 2.0) continue;
        const p = age / 2.0;
        const rise = p * 128 * m.k;
        const drift = b.dir * (14 + p * 44) * m.k + Math.sin(p * 6.5 + i * 1.9) * 10 * m.k;
        const alpha = p < 0.1 ? p / 0.1 : Math.pow(1 - (p - 0.1) / 0.9, 1.25);
        const beamed = i % 3 === 1;
        drawMusicNote(ctx, bx + drift, my - rise, (5.2 + (i % 2) * 1.1) * m.k, beamed, i % 2 ? accentCol : noteCol, alpha * 0.92);
      }
    }

    // Subtle crisp sound-arcs right beside the open beak while a note sounds
    if (b.phase === "sing" && b.notePulse > 0.05) {
      const bx = cx + b.dir * 25 * s;
      const mouthY = by - 24 * s;
      ctx.save();
      ctx.strokeStyle = noteCol;
      ctx.lineCap = "round";
      for (let r = 0; r < 2; r++) {
        const prog = clamp(b.notePulse * 1.1 - r * 0.25, 0, 1);
        if (prog <= 0) continue;
        const rad = (7 + prog * 15 + r * 6) * s * 0.55;
        ctx.globalAlpha = (1 - prog * 0.7) * 0.6;
        ctx.lineWidth = Math.max(2, 2.4 * m.k);
        ctx.beginPath();
        if (b.dir > 0) ctx.arc(bx, mouthY, rad, -0.68, 0.28);
        else ctx.arc(bx, mouthY, rad, Math.PI - 0.28, Math.PI + 0.68);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(b.dir < 0 ? -s : s, s);

    // Legs gripping the top cap of the lamp post
    if (b.phase === "perch" || b.phase === "sing" || b.phase === "hop") {
      const legY = b.phase === "hop" ? -4 : 1;
      ctx.strokeStyle = "#2b3248";
      ctx.lineWidth = 2.0;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-3, -11);
      ctx.lineTo(-4, legY);
      ctx.lineTo(1, legY);
      ctx.moveTo(4, -11);
      ctx.lineTo(5, legY);
      ctx.lineTo(10, legY);
      ctx.stroke();
    }

    ctx.translate(0, -17);
    ctx.rotate(b.pitch);

    const isFlying = b.phase === "fly" || b.phase === "glide";
    const backCol = light.stars > 0.55 ? "#5a8ec4" : "#3a6ea5";
    const wingCol = light.stars > 0.55 ? "#263f70" : "#1b2e54";
    const breastCol = "#f3bc8a";
    const wingBarCol = "#ffeecb";

    // Far wing in flight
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

    // Tail feathers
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

    // Sleek teardrop body (slate-blue crown & back)
    ctx.fillStyle = backCol;
    ctx.beginPath();
    ctx.moveTo(-16, 2);
    ctx.quadraticCurveTo(-6, -11, 10, -11);
    ctx.quadraticCurveTo(18, -10, 18, -3);
    ctx.quadraticCurveTo(16, 8, -2, 8);
    ctx.quadraticCurveTo(-12, 8, -16, 2);
    ctx.closePath();
    ctx.fill();

    // Warm sunlit peach-cream breast (puffs gently while singing)
    const puff = b.beakOpen * 2.0;
    ctx.fillStyle = breastCol;
    ctx.beginPath();
    ctx.moveTo(14 + puff * 0.5, -4);
    ctx.quadraticCurveTo(17 + puff, 6, 0, 8 + puff * 0.4);
    ctx.quadraticCurveTo(-9, 7, -11, 3);
    ctx.quadraticCurveTo(3, 2, 14 + puff * 0.5, -4);
    ctx.closePath();
    ctx.fill();

    // Near wing
    if (isFlying) {
      const wy = -b.wing * 24;
      ctx.fillStyle = wingCol;
      ctx.beginPath();
      ctx.moveTo(4, -2);
      ctx.quadraticCurveTo(-6, -10 + wy, -22, -2 + wy * 1.12);
      ctx.quadraticCurveTo(-12, 5 + wy * 0.35, -6, 3);
      ctx.closePath();
      ctx.fill();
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

    // Expressive beak: upper & lower mandibles open distinctly on every sung note!
    ctx.fillStyle = "#1b233a";
    ctx.beginPath();
    ctx.moveTo(16, -8.5);
    ctx.lineTo(25.5, -6.5 - b.beakOpen * 2.4);
    ctx.lineTo(16, -5.5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(16, -5.8);
    ctx.lineTo(24.2, -4.4 + b.beakOpen * 5.6);
    ctx.lineTo(15.5, -3.5);
    ctx.closePath();
    ctx.fill();

    // Bright eye with cream glint
    ctx.fillStyle = "#12182b";
    ctx.beginPath();
    ctx.arc(12.2, -7.2, 2.2, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "#ffeecb";
    ctx.fillRect(12.6, -8.2, 1.1, 1.1);

    ctx.restore();
  }

  // ---- Geometric Midcentury Block Digits (100% identical across all phones & OSes) ------------------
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

  function drawNewYear(ctx, ms, ny, phone, of, width, height, m, light, still) {
    const groundY = height - m.groundFromBottom;
    const horizonY = groundY - m.horizonOffset;
    const toX = (u) => (u - (phone - 1)) * width;

    // Celebratory night sky stars
    if (ny.mode === "celebrate") {
      const sparkCols = ["#ffb81f", "#ffeecb", "#79d3bd", "#ff9fb0"];
      for (let i = 0; i < 36; i++) {
        const su = ((i * 0.37 + 0.13) % of);
        const sx = toX(su);
        if (sx < -24 || sx > width + 24) continue;
        const sy = horizonY - 90 * m.k - ((i * 73) % Math.max(100, Math.min(340, horizonY - 120)));
        const pulse = still ? 1 : 0.45 + 0.55 * Math.abs(Math.sin(ms / 480 + i * 1.1));
        const r = (5.5 + (i % 3) * 2.5) * m.k * pulse;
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
      if (cx < -160 || cx > width + 160) continue;
      let hop = 0;
      let quacking = false;
      if (!still) {
        if (ny.mode === "countdown") {
          const excitement = ny.num <= 10 ? 1.0 : 0.35;
          hop = Math.pow(Math.sin(clamp(ny.frac * 2.2, 0, 1) * Math.PI), 1.4) * (i === 0 ? 18 : 24) * excitement;
          quacking = ny.num <= 10 && ny.frac < 0.28 && (i === (ny.num % 6));
        } else {
          const ph = ((ms / 420 + i * 0.45) % 1);
          hop = Math.sin(ph * Math.PI) * (i === 0 ? 18 : 26);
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
      }, cx, groundY, m, light);
    }

    const skyTop = 28 * m.k;
    const skyBot = groundY - m.motherPx - 20 * m.k;
    const skyH = Math.max(100 * m.k, skyBot - skyTop);
    const centerY = skyTop + skyH * 0.5;

    if (ny.mode === "countdown") {
      const str = String(ny.num);
      const digitW = Math.min(width * 0.42, 160);
      const digitH = Math.min(skyH * 0.78, 220);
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
      const digits = String(ny.year).padStart(4, "0").slice(-4);
      const rowPx = of * width;
      const slotW = rowPx / 4;
      const boxW = slotW * 0.78;
      const boxH = Math.min(skyH * 0.88, boxW * 1.48);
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
  function drawStillPicture(ctx, ms, phone, of, width, height, m, light) {
    const groundY = height - m.groundFromBottom;
    const horizonY = groundY - m.horizonOffset;
    const lampBaseY = horizonY + Math.round(11 * m.k);
    const perchY = lampBaseY - m.lampH - 2 * m.lampGlobeR;
    const toX = (u) => (u - (phone - 1)) * width;
    const minuteIndex = Math.floor(ms / 60000);

    // Mother duck + 5 ducklings lined up cleanly across the left/middle of the row
    const motherU = Math.min(0.54 * of, of - 0.6);
    drawDuckActor(ctx, {
      id: 0, isMother: true, state: "wait", phase: 0, hop: 0, lookOut: 0, exclaim: 0, quacking: false, quackAge: 0
    }, toX(motherU), groundY, m, light);

    for (let i = 1; i <= 5; i++) {
      const du = lerp(motherU - 0.54, Math.max(0.14, motherU - 0.54 - 1.72), (i - 1) / 4);
      const cx = toX(du);
      if (cx > -140 && cx < width + 140) {
        drawDuckActor(ctx, {
          id: i, isMother: false, state: "wait", phase: 0, hop: 0, lookOut: i === 5 ? 1 : 0, exclaim: 0, quacking: false, quackAge: 0
        }, cx, groundY, m, light);
      }
    }

    // The songbird perched peacefully on a lamp post with static music notes
    const birdPhone = Math.min(of, Math.max(1, Math.ceil(of / 2)));
    const birdU = lampUForPhone(birdPhone);
    const bx = toX(birdU);
    if (bx > -160 && bx < width + 160) {
      drawBird(ctx, {
        active: true, dir: -1, u: birdU, alt: 0, phase: "sing",
        wing: 0, pitch: 0, tailBob: 0, beakOpen: 0.55, notePulse: 0.55, notes: null, t: 34
      }, bx, perchY, m, light, true);
    }

    // Standing horse on the right side of the row
    const base = (((minuteIndex % 3) + 3) % 3) * 4;
    const hu = of - 0.14;
    const hx = toX(hu);
    if (hx > -320 && hx < width + 320) {
      ctx.fillStyle = light.stars > 0.5 ? "rgba(6, 10, 26, 0.42)" : "rgba(19, 32, 77, 0.18)";
      ctx.beginPath();
      ctx.ellipse(hx - 27 * m.horseZ, groundY + 4 * m.k, 22 * m.horseZ, 6.5 * m.k, 0, 0, TAU);
      ctx.fill();
      drawHorseWithRider(ctx, base, "stand", 0, hx, groundY + 4 * m.k, m.horseZ, 0);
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
    const customBanner = opts && typeof opts.banner === "string" && opts.banner.trim() ? opts.banner.trim() : null;
    const m = metricsFor(h);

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

    drawBackground(ctx, ms, p, n, w, h, m, light);

    if (ny) {
      drawNewYear(ctx, ms, ny, p, n, w, h, m, light, still);
      ctx.restore();
      return;
    }

    if (still) {
      drawStillPicture(ctx, ms, p, n, w, h, m, light);
      ctx.restore();
      return;
    }

    const groundY = h - m.groundFromBottom;
    const horizonY = groundY - m.horizonOffset;
    const lampBaseY = horizonY + Math.round(11 * m.k);
    const perchY = lampBaseY - m.lampH - 2 * m.lampGlobeR;
    const toX = (u) => (u - (p - 1)) * w;
    const minuteIndex = Math.floor(ms / 60000);
    const t = (((ms % 60000) + 60000) % 60000) / 1000;

    // Act 1 (:00 - :26): Banner plane high in the sky (right -> left) + Ducks on sidewalk (left -> right)
    if (t < 26.2) {
      drawBannerPlane(ctx, ms, t, minuteIndex, p, n, w, h, m, light, customBanner);

      const ducks = ducksAt(t, minuteIndex, n);
      for (let i = ducks.length - 1; i >= 0; i--) {
        const d = ducks[i];
        if (!d.active) continue;
        const cx = toX(d.u);
        if (cx < -240 || cx > w + 240) continue;
        drawDuckActor(ctx, d, cx, groundY, m, light);
      }
    }

    // Act 2 (:28 - :42): The bird lands on top of its phone's lamp post and sings!
    if (t >= 27.9 && t <= 42.1) {
      const b = birdAt(t, minuteIndex, n, m.k);
      if (b.active) {
        const bx = toX(b.u);
        if (bx > -220 && bx < w + 220) {
          drawBird(ctx, b, bx, perchY, m, light, false);
        }
      }
    }

    // Act 3 (:44 - :58): Four of the twelve horses from public/track/horses.js at Z=5 (Z=3 landscape)
    if (t >= 43.8 && t <= 58.6) {
      const horses = horsesAt(t, minuteIndex, n);
      const z = m.horseZ;
      for (let i = 0; i < horses.length; i++) {
        const hr = horses[i];
        if (!hr.active) continue;
        const noseX = toX(hr.u);
        if (noseX < -380 || noseX > w + 420) continue;
        const hoofY = groundY + hr.yOff * m.k;
        ctx.fillStyle = light.stars > 0.5 ? "rgba(6, 10, 26, 0.44)" : "rgba(19, 32, 77, 0.2)";
        ctx.beginPath();
        ctx.ellipse(noseX - 27 * z, hoofY, 23 * z, 7.5 * m.k, 0, 0, TAU);
        ctx.fill();

        ctx.fillStyle = mixHex(light.walk, "#ffffff", 0.32);
        for (let d = 0; d < 3; d++) {
          const a = ((hr.gait * 1.15 + d * 0.33) % 1);
          const dx = noseX - 42 * z - a * 48 * m.k;
          const dy = hoofY - 4 * m.k - Math.sin(a * Math.PI) * 22 * m.k;
          const sz = (1 - a) * 9 * m.k;
          if (sz > 1) ctx.fillRect(Math.round(dx), Math.round(dy), Math.round(sz), Math.round(sz));
        }

        const hop = [0, 3, 6, 3, 0, 3, 6, 3][Math.floor((((hr.gait + 0.3) % 1) + 1) % 1 * 8)] * m.k;
        drawHorseWithRider(ctx, hr.id, "run", hr.gait, noseX, hoofY, z, hop);
      }
    }

    ctx.restore();
  }

  window.draw = draw;
  window.DUCKS_SHOW = {
    draw,
    metricsFor,
    lightAt,
    newYearState,
    bannerTextAt,
    ducksAt,
    birdInfo,
    birdAt,
    horsesAt
  };
})();
