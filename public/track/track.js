// the picture. at(time, numbers) says what's going on, draw(ctx, that) draws it, and neither of them knows what time it really is.
// numbers is { race: the 64 letters and digits }. leave one out and that race hasn't got a number.
(() => {
  const R = window.RACE, C = window.CALLS, HORSES = window.HORSES, MAPS = window.HORSE_MAPS, AT = R.AT, W = 1280, H = 720;
  const NAVY = "#13204d", DEEP = "#0b1533", CREAM = "#ffeecb", SUN = "#ffb81f", CORAL = "#ff5f3f", MINT = "#79d3bd", BLUE = "#33488f", PINK = "#ff9fb0", RED = "#c92c12", PAPER = "#fbf8f0";
  const BOARD = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu";
  const { ease } = R, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), sin = Math.sin, TAU = Math.PI * 2;
  const U = 96, LANE = 41, LOW = 621, TOP = 302, FLOOR = 640, Z = 2;                       // pixels in a length, between lanes, stall one's hooves, the far rail, the words
  const CAM = -313, ROUND = R.LAP * U, X = (s) => s * U, laneY = (i) => LOW - i * LANE;    // where the camera stands, and how far it is round

  // ---- the light ----------------------------------------------------------------------------------------------------
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, t) => { const p = hex(a), q = hex(b); return "#" + p.map((x, i) => Math.round(x + (q[i] - x) * t).toString(16).padStart(2, "0")).join(""); };
  const ink = (c) => { const [r, g, b] = hex(c); return r * .3 + g * .59 + b * .11 > 128 ? NAVY : CREAM; };
  // eight bands of sky, then hills, nearer hills, palms, sea, grass, darker grass, the lawn behind, the rail, clouds, how many stars, how much lamp
  const LIGHT = {
    deep: ["#040817 #050b1f #070f28 #091331 #0b183a #0e1d44 #11234e #142a59", "#0c1534", "#091029", "#060b1e", "#0c1940", "#2b7856", "#266d4d", "#143a3a", "#dfe6f2", "#101a3c", 1, 1],
    night: ["#060b1f #081029 #0a1533 #0c1a3e #0f2049 #132755 #172e61 #1c366d", "#111d49", "#0c1537", "#080f29", "#10204f", "#308059", "#2a7450", "#174340", "#e6ecf6", "#16224a", 1, 1],
    dawn: ["#1a2a66 #2c3f85 #4a5aa3 #7177b8 #9d93c2 #c9adc4 #e9c4bd #f7d7b5", "#5b62a0", "#3c4886", "#26346b", "#5a6cb0", "#3f8066", "#38745d", "#2d5a5a", "#eef0f8", "#d9b6c4", .25, .8],
    sunup: ["#5f86e0 #7f9fea #a3b5ee #c9c4ea #ecc7d6 #fbcfc4 #ffd9b8 #ffe3c0", "#8b98cf", "#5f77b4", "#3a6a72", "#5a86dc", "#5fa468", "#569a60", "#4a8c62", "#ffffff", "#fff3e4", 0, .1],
    morn: ["#8fb4ff #9dbdff #b5c8fb #cfcdf0 #e8cbdd #f8c9c6 #ffd2b0 #ffdfb4", "#9fb0dd", "#7593c6", "#37795f", "#4f7fd6", "#5caa66", "#539f5e", "#4c9461", "#ffffff", "#fff8ee", 0, 0],
    day: ["#5f97f5 #74a7fa #8ab7ff #a1c6ff #b8d5ff #cfe3ff #e3efff #f1f6ff", "#a3bfe8", "#7da3d6", "#2f7a5c", "#2f74d6", "#5cad64", "#52a25b", "#4b975c", "#ffffff", "#ffffff", 0, 0],
    late: ["#6f9cf0 #8aaef5 #a9c0f4 #c6cff0 #e2d6e6 #f6dcd0 #ffe2b8 #ffe6a8", "#a8acd8", "#7f8cc0", "#3f7756", "#3f73cc", "#69a95c", "#5f9d54", "#569157", "#fffdf6", "#fff6e2", 0, 0],
    gold: ["#6f8fe0 #97a5e6 #c0b4e2 #e3c0d0 #f8c9ac #ffcf8c #ffcf6e #ffca58", "#a58fbe", "#7d74ae", "#4d5f58", "#6a7ccb", "#7ba653", "#709a4b", "#668c50", "#fff4dc", "#ffe6b4", 0, .1],
    red: ["#3d468f #5d529e #8a5aa0 #bd6398 #e6717f #ff8c5e #ffa84c #ffc34a", "#7d5594", "#573f80", "#322a5c", "#7a5aa4", "#4f8c5b", "#478052", "#3a6a58", "#ffeedd", "#e98a78", .08, .75],
    dusk: ["#131f52 #1c2a68 #2f397e #4b448f #724f97 #a16096 #d07988 #ee9478", "#3f3a78", "#2b2b62", "#171c47", "#36407f", "#388260", "#317656", "#234f52", "#eceaf6", "#6a5590", .5, 1]
  };
  for (const k in LIGHT) { const [sky, ...rest] = LIGHT[k]; LIGHT[k] = [sky.split(" "), ...rest]; }
  // when the sun's up over el segundo, for any day of the year, in minutes after midnight standard time. december 24 comes out at 6:54 and 16:49
  function sunTimes(ms) {
    const d = (ms - Date.UTC(2026, 0, 1, 8)) / 864e5 % 365.25, tilt = -.4093 * Math.cos(TAU * (d + 10) / 365.25), lat = .592, b = TAU * (d - 81) / 364.6, off = 9.87 * sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * sin(b);
    const half = Math.acos((-.0145 - Math.sin(lat) * sin(tilt)) / (Math.cos(lat) * Math.cos(tilt))) * 720 / Math.PI, noon = 720 - off - (120 - 118.41) * 4; return { up: noon - half, down: noon + half, noon };
  }
  let lit = null;
  function light(ms) {
    const key = Math.floor(ms / 5000); if (lit && lit.key === key) return lit; ms = key * 5000;
    const m = ((ms - 288e5) / 6e4 % 1440 + 1440) % 1440, { up, down, noon } = sunTimes(ms);
    const day = [[-400, "deep"], [up - 105, "deep"], [up - 58, "night"], [up - 26, "dawn"], [up + 6, "sunup"], [up + 55, "morn"], [up + 150, "day"], [down - 150, "day"], [down - 72, "late"], [down - 26, "gold"], [down + 4, "red"], [down + 27, "dusk"], [down + 64, "night"], [down + 250, "night"], [down + 330, "deep"], [3000, "deep"]];
    let k = 0; while (day[k + 1][0] <= m) k++; const f = (m - day[k][0]) / (day[k + 1][0] - day[k][0]), a = LIGHT[day[k][1]], b = LIGHT[day[k + 1][1]], v = a.map((x, i) => (i === 0 ? x.map((c, j) => mix(c, b[0][j], f)) : typeof x === "string" ? mix(x, b[i], f) : x + (b[i] - x) * f));
    const age = (((ms - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588) / 29.530588, rise = (up + 24 + age * 1440) % 1440, since = (m - rise + 1440) % 1440;
    lit = { key, m, sky: v[0], hill: v[1], near: v[2], palm: v[3], sea: v[4], turf: [v[5], v[6]], lawn: v[7], rail: v[8], cloud: v[9], stars: v[10], lamp: v[11],
      sun: m > up - 6 && m < down + 6 ? { az: (m - noon) / (down - up) * 124, alt: Math.max(-.12, sin(Math.PI * (m - up) / (down - up))) } : null, moon: since < 720 && (m > down - 20 || m < up + 20) ? { az: (since / 720 - .5) * 190, alt: sin(Math.PI * since / 720), age } : null };
    return lit;
  }
  // it was raining in el segundo on new year's day, so it rained here too. no sun, no stars, and the lamps come on early
  let damp = null;
  function raining(L) {
    if (damp && damp.dry === L) return damp; const gray = (c, t) => mix(c, "#62708a", t);
    damp = { ...L, dry: L, sky: L.sky.map((c, i) => gray(c, .74 - i * .03)), hill: gray(L.hill, .5), near: gray(L.near, .34), sea: gray(L.sea, .55), turf: L.turf.map((c) => mix(c, "#1f4f45", .3)), lawn: mix(L.lawn, "#1f4f45", .3), cloud: gray(L.cloud, .7), stars: 0, lamp: Math.max(L.lamp, .55), sun: null, moon: null }; return damp;
  }

  // ---- what's going on ----------------------------------------------------------------------------------------------
  const numberFor = (all, n) => { const v = all && all[n], h = v && typeof v === "object" ? v.hex : v; return [R.isNumber(h) ? h : null, (v && v.seen) || 0]; };
  const kept = new Map(), marks = (n, h, x) => { const key = n + "|" + h; if (!kept.has(key)) { if (kept.size > 16) kept.clear(); const when = (s) => { let t = 0; while (t < 90 && Math.max(...[0, 1, 2, 3, 4, 5, 6, 7].map((i) => x.pos(i, t))) < s) t += .1; return t; }; kept.set(key, { far: when(128), back: when(262) }); } return kept.get(key); };
  const smax = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.max(a, b) + h * h * k / 4; }, smin = (a, b, k) => -smax(-a, -b, k);

  function at(ms, numbers) {
    const n = Math.max(1, R.raceNumber(ms)), t = (ms - R.start(n)) / 1000, u = t - AT.off, [h, seen] = numberFor(numbers, n), { runs, rests } = R.field(n), x = h ? R.run(n, h) : R.loose(n), then = R.after(x), mk = marks(n, h, x);
    const out = !!h && ms >= R.roundTime(R.round(n)), late = (seen - R.start(n)) / 1000 - AT.off, join = out && late > 2 && late < x.first - 12 ? R.loose(n) : null;
    // if the number turned up after they'd gone, everybody finds their real place over a few seconds. the further off they were, the longer it takes
    const over = join ? Math.max(3, .65 * Math.max(...runs.map((_, i) => Math.abs(x.pos(i, late) - join.pos(i, late))))) : 1;
    const pos = join ? (i, q) => { const a = join.pos(i, q), f = ease((q - late) / over); return a + (x.pos(i, q) - a) * f; } : x.pos;
    // the scenes, in order. the camera's in the same place for the parade, the gate and the finish
    const plan = [[-1e9, "card"], [AT.parade, "parade"], [AT.gate, "ground"], [AT.off + mk.far, "wide"], [AT.off + mk.back, "ground"], ...(h ? [[then.photo, "photo"], [then.board, "result"], [then.five, "five"]] : [[then.photo, "nobody"], [then.five, "five"]])];
    let k = 0; while (k + 1 < plan.length && plan[k + 1][0] <= t) k++;
    const s = { ms, t, n, u, runs, rests, scene: plan[k][1], since: t - plan[k][0], from: k && t - plan[k][0] < .62 ? plan[k - 1][1] : null, light: light(ms), known: out, hex: out ? h : null, round: R.round(n), then, first: x.first, call: C.call(n, h, t), next: t < AT.off ? AT.off - t : 300 - t + AT.off }; if (((window.DAY_RACES || {})[n] || {}).rain) { s.wet = true; s.light = raining(s.light); }
    const S = runs.map((_, i) => (u > 0 ? pos(i, u) : 0)), lead = Math.max(...S), tail = Math.min(...S); s.order = runs.map((_, i) => i).sort((a, b) => S[b] - S[a] || a - b); if (out && u > x.last) s.order = [...x.order];
    // who's where: x is the nose, in pixels round the track
    s.horses = runs.map((id, i) => {
      if (s.scene === "parade" || (s.from === "parade" && u < 0)) { const px = CAM + 640 - 390 * (i >> 1) - i % 2 * 34 + 52 * (t - AT.parade); return { id, i, x: px, y: i % 2 ? 606 : 474, kind: "walk", gait: px / 78 + i * .37 }; }
      if (u <= 0) { const there = 104 + ((i * 5 + n) % 8) * .8, px = -Math.max(0, there - t) * 92; return { id, i, x: px - 5, y: laneY(i), kind: px < 0 ? "walk" : "stand", gait: px / 52 + i * .37 }; }
      return { id, i, x: X(S[i]) - 5 * (1 - ease(u / 1.5)), y: laneY(i), kind: "run", gait: S[i] / 2.55 + i * .29, s: S[i] };
    });
    const room = clamp(640 - (x.last - x.first) * 5.6 * U / 2 - 130, 0, 230), mid = X((lead + tail) / 2) - 655 + (h ? room * ease((u - x.first + 7) / 5) : 0);
    s.cam = u <= 0 ? CAM : smin(smax(CAM, mid, 320), CAM + ROUND, 340); s.lead = lead;
    s.mean = S.reduce((a, b) => a + b, 0) / 8; s.fuss = clamp(s.scene === "parade" ? .35 : u > -1 && u < 5 ? .8 : lead > 325 ? .3 + .7 * ease((lead - 325) / 70) : .12, 0, 1);
    if (h && t >= then.home) s.result = { order: x.order.map((i) => runs[i]), stalls: [...x.order], T: x.order.map((i) => x.T[i]), gaps: x.order.map((i) => (x.T[i] - x.first) * 5.6) };
    if (s.scene === "five" || s.from === "five") s.five = [0, 1, 2, 3, 4].map((b) => { const q = n - b; if (q < 1) return null; const [g] = numberFor(numbers, q), f = R.field(q).runs; return { n: q, id: g ? f[R.run(q, g).order[0]] : null, time: C.clock(R.start(q)) }; });
    return s;
  }

  // ---- drawing things -----------------------------------------------------------------------------------------------
  const here = typeof document === "undefined" ? null : document.currentScript && document.currentScript.src, sheet = typeof Image === "undefined" ? null : new Image(); if (sheet) sheet.src = here ? new URL("nouns.png", here).href : "nouns.png";
  const ready = sheet ? Promise.all([sheet.decode(), document.fonts.load("700 40px Jost"), document.fonts.load("500 20px Jost")]).then(() => true) : Promise.resolve(false);
  const F = (px, w = 700) => `${w} ${px}px Jost, Futura, "Avenir Next", sans-serif`;
  const rect = (c, x, y, w, h, f) => { c.fillStyle = f; c.fillRect(x, y, w, h); }, poly = (c, f, ...p) => { c.fillStyle = f; c.beginPath(); for (let i = 0; i < p.length; i += 2) i ? c.lineTo(p[i], p[i + 1]) : c.moveTo(p[i], p[i + 1]); c.closePath(); c.fill(); };
  const disc = (c, x, y, r, f) => { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }, oval = (c, x, y, a, b, f) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, 0, 0, TAU); c.fill(); };
  const round = (c, x, y, w, h, r, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fill(); };
  const words = (c, t, x, y, px, f, a = "left", w = 700) => { c.font = F(px, w); c.textAlign = a; c.textBaseline = "alphabetic"; c.fillStyle = f; c.fillText(t, x, y); };
  const wide = (c, t, px, w = 700) => { c.font = F(px, w); return c.measureText(t).width; }, fit = (c, t, px, most, w = 700) => { while (px > 14 && wide(c, t, px, w) > most) px--; return px; };
  const noun = (c, i, x, y, z = Z) => { if (sheet && sheet.complete && sheet.naturalWidth) { c.imageSmoothingEnabled = false; c.drawImage(sheet, i % 16 * 32, Math.floor(i / 16) * 32, 32, 32, x, y, 32 * z, 32 * z); } };

  // a horse, with its number on, painted once and kept
  const DIGIT = ["111101101101111", "010110010010111", "111001111100111", "111001011001111", "101101111001001", "111100111001111", "111100111101111", "111001010010010", "111101111101111"], stable = new Map();
  function painted(id, kind, f, stall) {
    const key = id * 1000 + (kind === "run" ? 0 : kind === "walk" ? 100 : 200) + f * 10 + stall; if (stable.has(key)) return stable.get(key); if (stable.size > 700) stable.clear();
    const h = HORSES[id], p = MAPS[kind][f], c = document.createElement("canvas"); c.width = 58; c.height = 36; const g = c.getContext("2d"), dot = (x, y, w, t, col) => { g.fillStyle = col; g.fillRect(x + 1, y + 1, w, t); };
    const paint = { b: h.body, d: h.dark, s: mix(h.body, h.dark, .5), m: mix(h.body, h.dark, .35), h: "#241c1a", e: "#14141a" }, rows = p.map.split("\n").slice(1);
    if (id === 7) rows.forEach((r, y) => [...r].forEach((k, x) => { if (k !== ".") { dot(x - 1, y, 3, 1, "#9aa6d6"); dot(x, y - 1, 1, 3, "#9aa6d6"); } }));
    rows.forEach((r, y) => [...r].forEach((k, x) => { if (k !== ".") dot(x, y, 1, 1, h.markings?.(p, x, y, k) ?? paint[k]); }));
    if (stall) { const [bx, by] = p.back; dot(bx - 5, by - 1, 11, 9, h.dark); dot(bx - 4, by - 1, 9, 8, PAPER); [...DIGIT[stall]].forEach((k, i) => { if (k === "1") dot(bx - 1 + i % 3, by + 1 + Math.floor(i / 3), 1, 1, NAVY); }); }
    const o = { c, back: p.back }; stable.set(key, o); return o;
  }
  // nose at x, hooves at y. whoever's riding stands up, so you can see all of them
  function horse(c, id, kind, gait, x, y, z = Z, stall = 0, hop = 0) {
    const many = MAPS[kind].length, f = Math.floor((((gait % 1) + 1) % 1) * many), p = painted(id, kind, f, stall), nose = kind === "run" ? 55 : 52, L = Math.round((x - nose * z) / z) * z, T = y - 34 * z;
    c.imageSmoothingEnabled = false; c.drawImage(p.c, L - z, T - z, 58 * z, 36 * z); noun(c, HORSES[id].rider ?? id, L + (p.back[0] - 16) * z, T + (p.back[1] - 32) * z - hop, z);
  }
  const shade = (c, x, y, z = Z) => oval(c, x - 27 * z, y - 1, 23 * z, 2.6 * z, "rgba(8,20,30,.24)");
  // a horse's name, towed along behind it. there are 21 pixels in every lane that nobody's glasses ever get to, and it stays in those
  function tow(c, id, x, y, label, z = Z, ahead = false) {
    const h = HORSES[id], t = label || h.name, px = z > 2 ? 20 : 18, tall = px * 1.25 - 1.5, w = wide(c, t, px) + 18, left = ahead ? 0 : x - 58 * z - w, X0 = left > 8 ? left : x + 10; if (left < 8 && ahead === null) return;
    if (left > 8) rect(c, left + w, y - 22, 12, 3, h.dark); rect(c, X0, y - 31, w, tall, h.body); rect(c, X0, y - 31, 4, tall, h.dark); words(c, t, X0 + 11, y - 31 + tall * .77, px, ink(h.body));
  }

  // ---- outside ------------------------------------------------------------------------------------------------------
  const PX = 5120 / 360, dice = R.sfc32(12, 24, 20, 26), STARS = Array.from({ length: 170 }, () => [dice() * 360, dice() * 215, dice() < .2 ? 3 : 2, Math.floor(dice() * 9)]), PALMS = [];
  const SPAN = 5120 + ROUND * .12; for (let x = 20; x < SPAN - 60; x += 46 + dice() * dice() * 330) PALMS.push([x, 84 + dice() * 74, (dice() - .5) * 34, dice()]);
  const away = (az, turn) => 640 + ((((az - turn + 540) % 360) + 360) % 360 - 180) * PX;
  function palm(c, x, y, h, lean, col) {
    const tx = x + lean, ty = y - h, k = h / 120; c.strokeStyle = col; c.lineWidth = 5 * k + 1; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + lean * .1, y - h * .5, tx, ty); c.stroke(); c.fillStyle = col;
    for (const [a, r] of [[-172, 40], [-146, 42], [-112, 34], [-68, 34], [-34, 42], [-8, 40], [168, 34], [14, 34]]) { const q = a / 360 * TAU, dx = Math.cos(q) * r * k, dy = sin(q) * r * k * .72; c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + dx * .6, ty + dy * 1.1 - 7 * k, tx + dx, ty + dy + 15 * k); c.quadraticCurveTo(tx + dx * .5, ty + dy * .5 + 5 * k, tx, ty); c.fill(); }
  }
  // turn is which way we're looking, in degrees round from the stand. the ocean's at 90, which is west
  function outside(c, s, turn, gone, base = 264) {
    const L = s.light, k = base / 8; for (let i = 0; i < 8; i++) rect(c, 0, Math.floor(i * k), W, Math.ceil(k) + 1, L.sky[i]);
    if (L.stars > .02) for (const [az, y, z, p] of STARS) { const x = away(az, turn); if (x > -4 && x < W + 4) { c.globalAlpha = L.stars * (Math.floor(s.ms / 700 + p) % 9 ? .85 : .3); rect(c, Math.round(x), y * base / 264, z, z, CREAM); } } c.globalAlpha = 1;
    if (L.sun) { const x = away(L.sun.az, turn), y = base - 8 - L.sun.alt * base * .72, f = clamp((L.sun.alt - .05) / .4, 0, 1); disc(c, x, y, 40, mix("#ffe08a", "#fff7da", f)); }
    if (L.moon) { const x = away(L.moon.az, turn), y = base - 14 - L.moon.alt * base * .7, a = L.moon.age, w = Math.cos(a * TAU); disc(c, x, y, 27, mix(L.sky[3], "#fff3d6", .12)); c.fillStyle = "#fff3d6"; c.beginPath(); c.arc(x, y, 27, -Math.PI / 2, Math.PI / 2, a > .5); c.ellipse(x, y, 27 * Math.abs(w), 27, 0, Math.PI / 2, -Math.PI / 2, a > .5 ? w < 0 : w > 0); c.fill(); if (a > .4 && a < .6) { disc(c, x - 9, y - 6, 5, "#efdcb4"); disc(c, x + 8, y + 7, 7, "#efdcb4"); disc(c, x + 7, y - 11, 3.5, "#efdcb4"); } }
    for (let i = 0; i < 9; i++) { const x = away((i * 41 + s.ms / 24000 * (1 + i % 3 * .3)) % 360, turn), y = (40 + i * 53 % 96) * base / 264, q = .7 + i % 4 * .22; if (x > -170 && x < W + 170) { c.fillStyle = L.cloud; c.globalAlpha = L.stars > .4 ? .5 : .9; c.beginPath(); c.ellipse(x, y, 74 * q, 11 * q, 0, 0, TAU); c.ellipse(x - 16 * q, y - 10 * q, 34 * q, 13 * q, 0, 0, TAU); c.ellipse(x + 22 * q, y - 6 * q, 26 * q, 10 * q, 0, 0, TAU); c.fill(); c.globalAlpha = 1; } }
    // the ocean, with one ship on it
    const cx = away(90, turn); if (cx > -840 && cx < W + 840) { rect(c, cx - 810, base - 30, 1620, 34, L.sea); rect(c, cx - 810, base - 30, 1620, 3, mix(L.sea, L.sky[7], .5)); for (let i = 0; i < 26; i++) rect(c, Math.round(cx - 640 + i * 173 % 1280 + 5 * sin(s.t * .7 + i)), base - 24 + i * 7 % 18, 16 + i * 11 % 30, 2, mix(L.sea, L.sky[7], .55)); const b = cx + 150, d = mix(L.near, L.sea, .2); poly(c, d, b - 70, base - 30, b - 64, base - 41, b + 58, base - 41, b + 66, base - 30); rect(c, b + 32, base - 62, 16, 22, mix(d, L.sky[7], .5)); rect(c, b - 48, base - 48, 70, 7, mix(d, RED, .5)); }
    // hills. they stop for the water, with a headland at each end: palos verdes on the left and malibu on the right
    for (const [f, a1, a2, a3, col] of [[1, 30, 15, 8, L.hill], [.62, 22, 12, 7, L.near]]) { c.fillStyle = col; c.beginPath(); c.moveTo(0, base + 2); for (let x = 0; x <= W; x += 16) { const a = (turn + (x - 640) / PX) / 360 * TAU, off = Math.abs(Math.atan2(sin(a - TAU / 4), Math.cos(a - TAU / 4))), e = ease((off - .66) / .5), point = 27 * R.bump((off - .99) / .36) * (f === 1 ? 1 : .55); c.lineTo(x, base + 2 - (point + e * Math.max(2, a1 + a2 * sin(3 * a + f * 5) + a3 * sin(8 * a + 1 + f) + 4 * sin(17 * a + f * 9))) * base / 264); } c.lineTo(W, base + 2); c.fill(); }
    if (gone === null) return; const o = turn * PX + gone * .12; for (const [px, h, lean] of PALMS) { let x = ((px - o) % SPAN + SPAN) % SPAN; if (x > SPAN - 80) x -= SPAN; if (x < W + 80) palm(c, x, base + 6, h, lean, L.palm); }
  }
  const turnAt = (px) => { const s = px / U; return 180 * clamp((s - 25) / 100, 0, 1) + 180 * clamp((s - 225) / 100, 0, 1); };

  function lamp(c, L, x, y0, h, big = 1) {
    const on = L.lamp > .5, col = mix("#7f8bab", "#4a5680", L.lamp); rect(c, x - 4 * big, y0 - h, 8 * big, h, col); rect(c, x - 44 * big, y0 - h - 16 * big, 88 * big, 34 * big, col);
    for (let i = 0; i < 8; i++) disc(c, x + (-31.500 + i % 4 * 21) * big, y0 - h + (-7 + Math.floor(i / 4) * 16) * big, 6.500 * big, on ? "#fff6d8" : "#c3cbe0"); if (on) { c.globalAlpha = .13 * L.lamp; oval(c, x, y0 - h, 92 * big, 54 * big, "#fff1c2"); c.globalAlpha = 1; }
  }
  const beam = (c, L, x, y, l, r) => { if (L.lamp > .5) { c.save(); c.beginPath(); c.rect(0, TOP, W, FLOOR - TOP); c.clip(); c.globalAlpha = .065 * L.lamp; poly(c, "#fff1c2", x - 40, y, x + 40, y, r, FLOOR, l, FLOOR); c.restore(); } };

  // the stand. two rows of seventeen, and nobody's sitting in front of anybody
  const SEATS = 17, GAP = 62, WIDE = SEATS * GAP + 34;
  function stand(c, s, x0) {
    const L = s.light, dim = (q) => mix(q, "#0e1738", .1 + .16 * L.stars), t = s.t; if (x0 > W + 80 || x0 < -WIDE - 80) return;
    for (const [fx, col] of [[40, SUN], [250, MINT], [WIDE - 250, PINK], [WIDE - 40, SUN]]) { rect(c, x0 + fx - 2, 26, 4, 46, dim("#d9e4f7")); const w = 5 * sin(t * 3 + fx); poly(c, dim(col), x0 + fx + 2, 27, x0 + fx + 40, 35 + w, x0 + fx + 2, 45); }
    round(c, x0 + WIDE / 2 - 152, 12, 304, 60, 8, dim(NAVY)); words(c, "the track", x0 + WIDE / 2, 56, 44, CREAM, "center");
    rect(c, x0, 100, WIDE, 142, mix("#1b2860", "#2a3778", L.lamp)); rect(c, x0, 174, WIDE, 5, dim("#4a62b4")); rect(c, x0, 179, WIDE, 5, dim(BLUE));
    for (let i = 0; i < SEATS * 2; i++) { const row = i < SEATS ? 0 : 1, k = i % SEATS, q = i * 7 % 36, up = Math.max(0, sin(t * (2.2 + q % 5 * .35 + s.fuss * 7) + q * 1.7)) * (2 + s.fuss * 9); noun(c, 12 + q, Math.round(x0 + 17 + k * GAP - 1 + (q % 3 - 1) * 2), (row ? 176 : 111) - Math.round(up / 2) * 2); if (i === SEATS - 1) { rect(c, x0, 175, WIDE, 4, dim("#4a62b4")); } }
    const n = 32, w = WIDE / n; for (let i = 0; i < n; i++) { const col = dim(i % 2 ? CREAM : CORAL); rect(c, x0 + i * w, 70, w + .6, 25, col); c.fillStyle = col; c.beginPath(); c.arc(x0 + (i + .5) * w, 94, w / 2, 0, Math.PI); c.fill(); } rect(c, x0 - 10, 64, WIDE + 20, 9, dim(RED));
    if (L.lamp > .3) for (let i = 0; i <= n; i++) disc(c, x0 + i * w, 98 + i % 2 * 3, 4, [SUN, PINK, MINT, PAPER][(i + Math.floor(t * 1.5)) % 4]);
    rect(c, x0 - 10, 240, WIDE + 20, 66, dim(BLUE)); rect(c, x0 - 10, 238, WIDE + 20, 7, dim(CREAM)); sign(c, s, x0 + 246);
  }
  // the long sign on the front of the stand. it's where the number comes out
  function sign(c, s, x) {
    rect(c, x, 252, 836, 40, DEEP); const y = 279, u = s.t - AT.number;
    if (u < 0 || (s.t > AT.off + 12 && !s.hex)) return words(c, u < -13 ? `race ${s.n.toLocaleString("en-US")}` : u < 0 ? "the number isn’t out yet" : "no number yet", x + 222, y, 24, SUN, "center");
    if (!s.hex) return words(c, "the number" + ".".repeat(1 + Math.floor(s.t * 3) % 3), x + 150, y, 24, SUN);
    const shown = Math.floor((s.ms - R.roundTime(s.round)) / 11); c.font = F(20, 700); c.textAlign = "center"; c.fillStyle = SUN; for (let i = 0; i < 64; i++) c.fillText(i < shown ? s.hex[i] : i < shown + 6 ? "0123456789abcdef"[(i * 7 + shown) % 16] : "·", x + 13 + i * 12.86, y);
  }

  function grass(c, s, cam) {
    const L = s.light; rect(c, 0, 262, W, 44, L.lawn); const o = cam * .8, hedge = mix(L.lawn, L.palm, .42); c.fillStyle = hedge; c.beginPath(); for (let k = Math.floor((o - 60) / 74); k * 74 - o < W + 60; k++) { const x = k * 74 - o; c.moveTo(x + 46, 288); c.arc(x, 288, 46 - k * k % 5 * 2, 0, Math.PI, true); } c.fill(); rect(c, 0, 286, W, 20, hedge);
    rect(c, 0, TOP, W, FLOOR - TOP, L.turf[0]); for (let k = Math.floor(cam / 192); k * 192 - cam < W; k++) if (k % 2) rect(c, k * 192 - cam, TOP, 192, FLOOR - TOP, L.turf[1]);
    const tuft = mix(L.turf[1], L.palm, .35); for (let k = Math.floor(cam / 37) - 1; k * 37 - cam < W; k++) { const q = (k * 7919 % 331 + 331) % 331; rect(c, Math.round(k * 37 - cam), 316 + q, 3, 7, tuft); rect(c, Math.round(k * 37 - cam) + 4, 319 + q, 3, 4, tuft); }
  }
  function rail(c, L, cam, y, h, gap, f) { const o = cam * f; for (let k = Math.floor(o / gap); k * gap - o < W; k++) rect(c, Math.round(k * gap - o), y, 6, h, mix(L.rail, "#7a8ab0", .25)); rect(c, 0, y, W, 6, L.rail); }

  // ---- the track, from the side -------------------------------------------------------------------------------------
  function ground(c, s, how) {
    const L = s.light, parade = how === "parade", cam = parade ? CAM : s.cam, turn = turnAt(cam - CAM); outside(c, s, turn, cam); grass(c, s, cam);
    for (const k of [0, 1]) { const x0 = (W - WIDE) / 2 - (cam - CAM - k * ROUND) * .8; for (const x of [x0 - 46, x0 + WIDE + 46]) if (x > -120 && x < W + 120) lamp(c, L, x, 300, 214); stand(c, s, x0); }
    for (let k = 0; k < 27; k++) { const x = X(17 + 14 * k) - cam; if (x > -120 && x < W + 120) lamp(c, L, x, 300, 200); }
    rail(c, L, cam, TOP - 12, 24, 96, 1);
    // how far there is to go, on a stick
    for (let k = 1; k <= 5; k++) { const x = X(R.DIST - k * R.FURLONG) - cam; if (x > -60 && x < W + 60) { for (let q = 0; q < 6; q++) rect(c, x - 5, 214 + q * 15, 10, 15, q % 2 ? RED : PAPER); disc(c, x, 196, 27, RED); disc(c, x, 196, 22, PAPER); words(c, String(k), x, 207, 32, NAVY, "center"); } }
    // the post, and the line
    for (const at of [5, R.DIST]) { const x = X(at) - cam; if (x < -60 || x > W + 60) continue; for (let q = 0; q < 17; q++) rect(c, x - 4, 50 + q * 15, 8, 15, q % 2 ? PAPER : RED); disc(c, x, 38, 23, RED); disc(c, x, 38, 14, PAPER); disc(c, x, 38, 6, RED); rect(c, x - 5, TOP, 10, FLOOR - TOP, PAPER); for (let q = 0; q < 17; q++) rect(c, x - 5 + q % 2 * 5, TOP + q * 20, 5, 20, NAVY); }
    const gate = X(0) - cam + (s.t < AT.gate + 3 ? -420 * (1 - ease((s.t - AT.gate - .5) / 2.200)) : 0), shut = 1 - ease(s.u / .22), about = s.call.who || [];
    for (let i = 7; i >= 0; i--) {
      const h = s.horses[i], y = laneY(i);
      if (!parade && gate > -240 && s.u < 12) { rect(c, gate - 158, y + 7, 164, 6, PAPER); rect(c, gate - 158, y - 27, 6, 40, "#cfd6e8"); rect(c, gate - 200, y - 29, 34, 34, NAVY); words(c, String(i + 1), gate - 183, y - 3, 26, CREAM, "center"); rect(c, gate + 1, y - 31, 6, 44, "#cfd6e8"); if (shut > .02) rect(c, gate + 7, y - 30, 7, 38 * shut, CORAL); if (shut < 1) rect(c, gate + 7, y + 5, 34 * (1 - shut), 6, CORAL); }
      if (!parade) runner(c, s, h, cam, Z);
    }
    if (parade) for (const odd of [0, 1]) for (const h of s.horses) if (h.i % 2 === odd) { runner(c, s, h, cam, 3); tow(c, h.id, h.x - cam, h.y - 10, "", 3, null); }
    if (!parade) for (const h of s.horses) if (about.includes(h.id) && h.x - cam > -20) tow(c, h.id, h.x - cam, h.y, "", Z, s.u < 1);
    rail(c, L, cam, 632, 12, 118, 1.14); for (const k of [0, 1]) { const x0 = (W - WIDE) / 2 - (cam - CAM - k * ROUND) * .8; for (const [x, l, r] of [[x0 - 46, -60, 620], [x0 + WIDE + 46, 560, 1240]]) if (x > -300 && x < W + 300) beam(c, L, x, 96, x + l - (l > 0 ? 1180 : 0), x + r - (l > 0 ? 1180 : 0)); }
  }
  function runner(c, s, h, cam, z) {
    const x = h.x - cam; if (x < -260 || x > W + 420) return; const hop = h.kind === "run" ? [0, 2, 4, 2, 0, 2, 4, 2][Math.floor((((h.gait + .3) % 1 + 1) % 1) * 8)] : h.kind === "stand" ? (Math.floor(s.t * 2 + h.i * 1.7) % 7 ? 0 : 2) : 0;
    shade(c, x, h.y, z); if (h.kind === "run" && s.u > .4) for (let k = 0; k < 4; k++) { const e = Math.floor(h.s / 1.27) - k, from = e * 1.27, a = (h.s - from) / 2.900; if (a < 1 && from > 0) { const q = ((e * 37 + h.i * 11) % 7 + 7) % 7, px = X(from) - cam - 86 - q * 3; rect(c, Math.round(px), Math.round(h.y - 5 - (16 + q * 2.500) * 4 * a * (1 - a)), q % 2 ? 4 : 6, q % 2 ? 4 : 5, k % 2 ? mix(s.light.turf[1], "#3a2a1c", .5) : mix(s.light.turf[0], "#ffffff", .22)); } }
    horse(c, h.id, h.kind, h.gait, x, h.y, z, h.i + 1, hop);
  }

  // ---- the whole thing, from a long way up --------------------------------------------------------------------------
  function round400(s, off) {
    const r = 31.8 + off, d = (((s + 75) % 400) + 400) % 400; let x, y;
    if (d < 100) { x = d - 50; y = -r; } else if (d < 200) { const a = (d - 100) / 100 * Math.PI; x = 50 + sin(a) * r; y = -Math.cos(a) * r; } else if (d < 300) { x = 250 - d; y = r; } else { const a = (d - 300) / 100 * Math.PI; x = -50 - sin(a) * r; y = Math.cos(a) * r; }
    return [640 + x * 6.3, 394 + y * 4.5];
  }
  const ring = (c, off) => { c.beginPath(); for (let k = 0; k <= 100; k++) { const [x, y] = round400(k * 4, off); k ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
  const AROUND = Array.from({ length: 150 }, () => { const x = 24 + dice() * 1232, y = 150 + dice() * 476; return [x, y, 40 + dice() * 34, (dice() - .5) * 12]; }).filter(([x, y, h]) => Math.hypot(Math.max(0, Math.abs(x - 640) / 6.3 - 50), Math.min(Math.abs(y - 394), Math.abs(y - h - 394)) / 4.5) > 50 && !(x > 570 && x < 1090 && y < 260)).sort((a, b) => a[1] - b[1]);
  function far(c, s) {
    const L = s.light, lawn = mix(L.lawn, L.turf[1], .45); outside(c, s, 0, null, 116); rect(c, 0, 114, W, FLOOR - 114, lawn); for (let k = 0; k < 9; k++) if (k % 2) rect(c, 0, 114 + k * 60, W, 60, mix(lawn, L.lawn, .35));
    // a small stand, for the people who live in it
    const [px, py] = round400(5, 16); rect(c, px - 210, py - 74, 420, 70, "#1b2860"); for (let i = 0; i < 90; i++) rect(c, px - 200 + i % 30 * 13.600, py - 56 + Math.floor(i / 30) * 17 - (Math.floor(s.t * 3 + i * 1.7) % 5 ? 0 : 3), 8, 11, [CORAL, SUN, MINT, PINK, "#8fb4ff", CREAM][i * 7 % 6]); for (let i = 0; i < 21; i++) rect(c, px - 220 + i * 21, py - 88, 21, 20, i % 2 ? CREAM : CORAL); rect(c, px - 224, py - 93, 449, 6, RED); rect(c, px - 214, py - 8, 428, 12, BLUE);
    c.fillStyle = L.turf[0]; ring(c, 15); c.fill(); for (let k = 0; k < 40; k += 2) { c.fillStyle = L.turf[1]; c.beginPath(); for (let q = 0; q <= 5; q++) c.lineTo(...round400(k * 10 + q * 2, 15)); for (let q = 5; q >= 0; q--) c.lineTo(...round400(k * 10 + q * 2, -15)); c.fill(); }
    c.save(); ring(c, -15); c.fillStyle = mix(lawn, L.turf[0], .3); c.fill(); c.clip(); for (let k = 0; k < 14; k += 2) rect(c, 130 + k * 74, 200, 74, 380, mix(lawn, L.turf[0], .55)); c.restore();
    c.lineWidth = 5; c.strokeStyle = L.rail; ring(c, 15); c.stroke(); ring(c, -15); c.stroke(); const [ax, ay] = round400(5, 15), [, by] = round400(5, -15); rect(c, ax - 4, ay, 8, by - ay, PAPER);
    for (const [x, y, h, l] of AROUND) { oval(c, x, y, 13, 4, "rgba(8,20,30,.2)"); palm(c, x, y, h, l, L.palm); } for (const [x, y] of [[70, 226], [1210, 226], [60, 596], [1220, 596]]) lamp(c, L, x, y, 78, .55);
    if (L.lamp > .5) { c.globalAlpha = .06 * L.lamp; for (const [x, y] of [[330, 300], [950, 300], [330, 480], [950, 480]]) oval(c, x, y, 300, 120, "#fff1c2"); c.globalAlpha = 1; }
    // the first three, on the grass in the middle
    if (!s.known) { const q = L.lamp > .5 ? CREAM : NAVY; words(c, "no number yet", 640, 392, 40, q, "center"); words(c, "they’re going round anyway", 640, 430, 26, q, "center", 500); } else s.order.slice(0, 3).forEach((i, k) => { const h = HORSES[s.runs[i]], y = 361 + k * 46; words(c, C.PLACE[k], 442, y, 24, L.lamp > .5 ? "#bfe0cf" : NAVY, "right"); chip(c, i, s, 458, y - 28, 36); words(c, h.name, 508, y, 36, L.lamp > .5 ? CREAM : NAVY); });
    const dots = s.horses.map((h) => ({ h, p: round400(s.mean + ((h.s || 0) - s.mean) * 4.6, (h.i - 3.5) * 3.75) })).sort((a, b) => a.p[1] - b.p[1]);
    for (const { p } of dots) oval(c, p[0], p[1] + 9, 13, 5, "rgba(8,20,30,.28)"); for (const { h, p } of dots) { const q = HORSES[h.id], y = p[1] - 2 - 2 * Math.abs(sin(h.gait * Math.PI)); disc(c, p[0], y, 15, h.id === 7 ? "#9aa6d6" : NAVY); disc(c, p[0], y, 12.500, q.body); words(c, String(h.i + 1), p[0], y + 6.500, 18, ink(q.body), "center"); }
  }

  // ---- the big board on the grass -----------------------------------------------------------------------------------
  const chip = (c, i, s, x, y, z) => { const h = HORSES[s.runs[i]]; if (s.runs[i] === 7) rect(c, x - 2, y - 2, z + 4, z + 4, "#9aa6d6"); rect(c, x, y, z, z, h.body); words(c, String(i + 1), x + z / 2, y + z * .76, z * .78, ink(h.body), "center"); };
  function board(c, s, left, right) {
    const L = s.light; outside(c, s, 78, 7000); rect(c, 0, 262, W, FLOOR - 262, L.turf[0]); for (let k = 0; k < 7; k++) if (k % 2) rect(c, k * 192, 262, 192, FLOOR - 262, L.turf[1]);
    for (const x of [150, 1106]) rect(c, x, 600, 24, 40, "#5b3519"); rect(c, 48, 58, 1184, 556, "#5b3519"); rect(c, 58, 68, 1164, 536, NAVY); words(c, left, 80, 116, 44, CREAM); words(c, right, 1200, 114, 28, "#8fb4ff", "right");
  }
  const flap = (c, s, k, y, h, body) => { const f = ease((s.since - .15 - k * .11) / .3); if (f <= 0) return; if (f >= 1) return body(); c.save(); c.translate(0, y + h / 2); c.scale(1, f); c.translate(0, -y - h / 2); body(); c.restore(); };
  const plot = (c, L, x, y, w, h) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); rect(c, x, y, w, h, mix(L.turf[0], "#5cad64", .55)); for (let k = 0; k * 46 < w; k += 2) rect(c, x + k * 46, y, 46, h, mix(L.turf[1], "#52a25b", .55)); c.restore(); };
  function card(c, s) {
    const soon = s.t < 0; board(c, s, `race ${s.n.toLocaleString("en-US")}`, `${soon ? "the first one goes" : "they go"} at ${C.clock(R.start(s.n) + AT.off * 1000 + 30000)} in el segundo`); const now = s.call.kind === "card" ? s.call.stall : -1, w = 277, lit = { ...s, since: soon ? 99 : s.since };
    s.runs.forEach((id, i) => { const x = 69 + i % 4 * (w + 11.300), y = i < 4 ? 130 : 366, h = HORSES[id], on = i === now; flap(c, lit, i, y, 226, () => {
      if (on) rect(c, x - 6, y - 6, w + 12, 238, SUN); plot(c, s.light, x, y, w, 178); shade(c, x + 230, y + 172, 3); horse(c, id, on ? "walk" : "stand", on ? s.t * .8 : 0, x + 226, y + 172, 3, i + 1);
      rect(c, x, y, 42, 46, NAVY); words(c, String(i + 1), x + 20, y + 36, 38, on ? SUN : CREAM, "center"); rect(c, x, y + 178, w, 48, h.body); words(c, h.name, x + 14, y + 212, fit(c, h.name, 31, w - 26), ink(h.body)); }); });
  }
  function photo(c, s) {
    board(c, s, "the photo", `race ${s.n.toLocaleString("en-US")}`); const r = s.result; if (!r) return; const L = 69, w = 1142, y0 = 130, k = Math.min(U, 860 / Math.max(.1, r.gaps[7])), nose = 1120; c.save(); c.beginPath(); c.rect(L, y0, w, 463); c.clip();
    // a slit camera only ever looks at one line, so whatever's standing still comes out as stripes
    [[0, 16, CORAL], [16, 10, CREAM], [26, 40, "#1b2860"], [66, 9, "#4a62b4"], [75, 28, "#24336f"], [103, 17, BLUE], [120, 7, PAPER], [127, 336, "#58a561"]].forEach(([y, h, q]) => rect(c, L, y0 + y, w, h, q)); for (let i = 0; i < 12; i++) rect(c, L, y0 + 146 + i * 27, w, 4 + i % 3 * 3, i % 2 ? "#4f9a58" : "#62b06a");
    const lane = (i) => y0 + 442 - i * LANE; for (let q = 7; q >= 0; q--) { const p = r.stalls.indexOf(q), x = nose - r.gaps[p] * k, y = lane(q); shade(c, x, y); horse(c, s.runs[q], "run", .44 + q * .06, x, y, Z, q + 1); }
    for (let p = 2; p >= 0; p--) tow(c, r.order[p], nose - r.gaps[p] * k, lane(r.stalls[p]), `${p + 1}  ${HORSES[r.order[p]].name}`);
    rect(c, nose - r.gaps[1] * k - 1, y0, 2, 463, PAPER); rect(c, nose - 1, y0, 3, 463, RED); c.restore();
  }
  function result(c, s) {
    const r = s.result; board(c, s, `race ${s.n.toLocaleString("en-US")}`, "how it went"); if (!r) return; const h = HORSES[r.order[0]], bounce = Math.floor(s.t * 2.4) % 2 ? 0 : 5;
    flap(c, s, 0, 130, 462, () => { plot(c, s.light, 69, 130, 420, 332); shade(c, 419, 446, 5); horse(c, r.order[0], "walk", s.t * .7, 414, 446, 5, r.stalls[0] + 1, bounce); rect(c, 69, 462, 420, 130, h.body); const q = ink(h.body); words(c, h.name, 88, 512, fit(c, h.name, 46, 380), q); words(c, `first, by ${C.far(r.gaps[1])}`, 88, 548, 27, q); words(c, `one lap in ${C.lap(r.T[0])}`, 88, 580, 25, q, "left", 500); });
    for (let k = 1; k < 8; k++) { const y = 130 + (k - 1) * 66.2; flap(c, s, k, y, 60, () => { rect(c, 503, y, 708, 60, k % 2 ? "#1d2b63" : "#192557"); words(c, C.PLACE[k], 612, y + 40, 25, "#8fb4ff", "right"); chip(c, r.stalls[k], s, 630, y + 11, 38); words(c, HORSES[r.order[k]].name, 684, y + 42, 34, CREAM); words(c, C.far(r.gaps[k]), 1194, y + 40, 23, "#c4d2f7", "right", 500); }); }
  }
  function nobody(c, s) {
    board(c, s, `race ${s.n.toLocaleString("en-US")}`, "how it went"); plot(c, s.light, 69, 130, 1142, 204); s.runs.forEach((id, i) => { const x = 194 + i * 137; shade(c, x, 312); horse(c, id, "stand", 0, x, 312, Z, i + 1); });
    words(c, "we couldn’t get the number,", 640, 436, 58, CREAM, "center"); words(c, "so nobody won that one.", 640, 506, 58, CREAM, "center"); words(c, "we don’t make them up.", 640, 564, 28, "#8fb4ff", "center");
  }
  function five(c, s) {
    board(c, s, "the last five", "newest first, el segundo time"); (s.five || []).forEach((f, k) => { const x = 69 + k * 230.500, w = 220; flap(c, s, k, 130, 462, () => {
      if (!f) { rect(c, x, 130, w, 462, "#192557"); words(c, "not yet", x + w / 2, 372, 28, "#8fb4ff", "center"); return; } const h = f.id === null ? null : HORSES[f.id]; plot(c, s.light, x, 130, w, 300);
      if (h) { shade(c, x + 196, 404, 3); horse(c, f.id, "stand", 0, x + 193, 404, 3, 0, k === 0 && Math.floor(s.t * 2.4) % 2 ? 3 : 0); } rect(c, x, 430, w, 56, h ? h.body : "#46526b"); words(c, h ? h.name : "nobody", x + 12, 468, fit(c, h ? h.name : "nobody", 30, w - 22), h ? ink(h.body) : CREAM); rect(c, x, 486, w, 106, "#192557"); words(c, `race ${f.n.toLocaleString("en-US")}`, x + 12, 528, 28, CREAM); words(c, h ? f.time : "no number", x + 12, 564, 26, "#8fb4ff"); }); });
  }

  // ---- what's always there ------------------------------------------------------------------------------------------
  const left = (q) => { q = Math.ceil(q - 1e-6); const h = Math.floor(q / 3600), m = Math.floor(q % 3600 / 60), p = String(q % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${p}` : `${m}:${p}`; };
  function over(c, s) {
    const pill = (t, x, a) => { const w = wide(c, t, 26) + 28, l = a === "right" ? x - w : x; rect(c, l, 12, w, 40, NAVY); words(c, t, l + 14, 41, 26, CREAM); return w; };
    pill(s.u > 0 ? `next one in ${left(s.next)}` : `they go in ${left(s.next)}`, W - 14, "right"); if (!["ground", "wide", "parade"].includes(s.scene)) return;
    const w = pill(`race ${s.n.toLocaleString("en-US")}`, 14); if (s.u > 2.5 && s.known) s.order.forEach((i, k) => { rect(c, 22 + w + k * 38, 12, 38, 40, NAVY); chip(c, i, s, 25 + w + k * 38, 16, 32); });
  }
  function band(c, s) {
    rect(c, 0, FLOOR, W, H - FLOOR, DEEP); rect(c, 818, FLOOR, W - 818, H - FLOOR, NAVY); words(c, "office noun", 838, 675, 27, SUN); words(c, BOARD, 838, 702, 16.600, CREAM, "left", 500);
    const t = s.call.text; let px = 33; if (wide(c, t, px) <= 766) return words(c, t, 26, 692, px, CREAM);
    // two lines. it'd sooner turn at the end of a sentence, and it won't cut a horse's name in half
    px = 28; const parts = t.split(" "); let best = null; for (let k = 1; k < parts.length; k++) { const a = parts.slice(0, k).join(" "), b = parts.slice(k).join(" "), p = wide(c, a, px), q = wide(c, b, px), cut = HORSES.some((h) => { const at = t.indexOf(h.name); return at >= 0 && a.length >= at && a.length < at + h.name.length; }); const cost = Math.max(p, q) + (cut ? 400 : 0) - (/\.$/.test(a) ? 170 : /,$/.test(a) ? 50 : 0) + Math.max(0, Math.max(p, q) - 766) * 3; if (!best || cost < best.cost) best = { cost, a, b }; }
    while (px > 20 && Math.max(wide(c, best.a, px), wide(c, best.b, px)) > 766) px--; words(c, best.a, 26, 675, px, CREAM); words(c, best.b, 26, 707, px, CREAM);
  }

  // rain, and where it lands. it's the same drop in the same place for everybody watching
  function shower(c, s) {
    for (let i = 0; i < 150; i++) { const fast = 900 + i * 67 % 520, y = (i * 131 + s.t * fast) % (FLOOR + 90) - 60, x = ((i * 211.7 - y * .22) % (W + 80) + W + 80) % (W + 80) - 40, z = i % 3 ? 2 : 3; c.fillStyle = i % 3 ? "rgba(214,230,255,.34)" : "rgba(232,241,255,.5)"; for (let k = 0; k < 3; k++) { const h = 11; if (y + k * h < FLOOR) c.fillRect(Math.round(x - k * 2.4), Math.round(y + k * h), z, Math.min(h, FLOOR - y - k * h)); } }
    for (let i = 0; i < 34; i++) { const beat = s.t * 3.1 + i * .37, f = beat % 1, k = Math.floor(beat) * 7 + i, x = k * 197 % W, y = 330 + k * 83 % (FLOOR - 346), w = 4 + f * 16; c.fillStyle = `rgba(232,241,255,${(.5 * (1 - f)).toFixed(3)})`; c.fillRect(Math.round(x - w / 2), Math.round(y), Math.round(w), 2); }
  }

  const SCENES = { card, parade: (c, s) => ground(c, s, "parade"), ground, wide: far, photo, result, nobody, five };
  function draw(c, s) {
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip();
    if (s.from && s.from !== s.scene) {      // one picture opens up inside the other, from wherever the front of it is
      SCENES[s.from](c, { ...s, since: 99 }); const [x, y] = s.scene === "wide" || s.from === "wide" ? round400(s.mean, 0) : [640, 340], r = 30 + 1250 * ease(s.since / .62) ** 1.4; disc(c, x, y, r + 9, CREAM); c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); SCENES[s.scene](c, s); c.restore();
    } else SCENES[s.scene](c, s);
    if (s.wet && ["parade", "ground", "wide"].includes(s.scene)) shower(c, s); if (!s.bare) { over(c, s); band(c, s); } c.restore();
  }
  window.TRACK = { at, draw, raceNumber: R.raceNumber, W, H, ready, horse, left, sunTimes, land: { outside, grass, rail, shade, light, palm } };
})();
