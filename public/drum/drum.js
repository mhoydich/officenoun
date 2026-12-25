// The drum: night, a small stage, two drums.
// Left: a whole CC0 Robot Noun hitting once for every real hit the robot makes.
// Right: your drum, big enough for two thumbs.
// Small in the dark below the stage: other people hitting for us.
(() => {
  const CFG = Object.assign({
    drumUrl: "https://pointcast.xyz/api/drum",
    leagueUrl: "https://pointcast.xyz/api/drum/league",
    signalUrl: "https://pointcast.xyz/api/drum/signal",
    pollMs: 10000,
    flushMs: 1200,
    flushBatch: 10,
    ourApp: "officenoun.xyz",
    robotApp: "floor-bot",
    now: () => Date.now(),
    fetch: (url, opts) => window.fetch(url, opts)
  }, window.OFFICE_DRUM_CONFIG || {});

  const POLL_MS = Math.max(10000, Number(CFG.pollMs) || 10000);
  const FLUSH_MS = Math.max(200, Number(CFG.flushMs) || 1200);
  const FLUSH_BATCH = Math.max(1, Number(CFG.flushBatch) || 10);
  const DAY_MS = 86_400_000;
  const TAU = Math.PI * 2;
  const sin = Math.sin;
  const cos = Math.cos;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

  const $ = (id) => document.getElementById(id);
  const canvas = $("stage");
  const ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  const padBtn = $("drum-pad");
  const leadEl = $("lead");
  const scoreRobotEl = $("score-robot");
  const robotNoteEl = $("robot-note");
  const scorePeopleEl = $("score-people");
  const clockTimeEl = $("clock-time");
  const clockLabelEl = $("clock-label");
  const ruleEndEl = $("rule-end");
  const youEl = $("you-count");
  const statusEl = $("status-line");
  const lastWeekEl = $("last-week");
  const announceEl = $("announce");
  const btnRoom = $("btn-room");
  const btnMute = $("btn-mute");
  const btnStill = $("btn-still");

  if (!canvas || !ctx || !padBtn) return;

  const announce = (text) => {
    if (announceEl && announceEl.textContent !== text) announceEl.textContent = text;
  };

  // ---- deterministic PRNG (zero Math.random for scenery) ----
  function sfc32(a, b, c, d) {
    return () => {
      a |= 0; b |= 0; c |= 0; d |= 0;
      const t = ((a + b) | 0) + d | 0;
      d = (d + 1) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11);
      c = (c + t) | 0;
      return (t >>> 0) / 4294967296;
    };
  }

  const rng = sfc32(1964, 1225, 90245, 77);
  const STARS = Array.from({ length: 42 }, () => [
    rng(),
    0.04 + rng() * 0.34,
    rng() > 0.78 ? 2 : 1,
    0.25 + rng() * 0.55
  ]);

  // ---- UTC league week bounds (Monday 00:00 UTC to Monday 00:00 UTC) ----
  function weekBounds(ms) {
    const dow = (new Date(ms).getUTCDay() + 6) % 7; // Monday = 0 .. Sunday = 6
    const startMs = Math.floor(ms / DAY_MS) * DAY_MS - dow * DAY_MS;
    const endMs = startMs + 7 * DAY_MS;
    const startDate = new Date(startMs).toISOString().slice(0, 10);
    const endDate = new Date(endMs - DAY_MS).toISOString().slice(0, 10);
    const prevStartDate = new Date(startMs - 7 * DAY_MS).toISOString().slice(0, 10);
    return { startMs, endMs, startDate, endDate, prevStartDate };
  }

  function formatElSegundoEnd(endMs, longForm) {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Los_Angeles",
        weekday: longForm ? "long" : "short",
        hour: "numeric",
        hour12: true
      }).formatToParts(new Date(endMs));
      const wd = parts.find((p) => p.type === "weekday")?.value || (longForm ? "Sunday" : "Sun");
      const hr = parts.find((p) => p.type === "hour")?.value || "4";
      const dp = (parts.find((p) => p.type === "dayPeriod")?.value || "PM").toLowerCase();
      return longForm
        ? `ends ${wd} at ${hr} ${dp} in El Segundo`
        : `ends ${wd} ${hr} ${dp}, El Segundo`;
    } catch {
      return longForm ? "ends Sunday at 4 pm in El Segundo" : "ends Sun 4 pm, El Segundo";
    }
  }

  function formatCountdown(msLeft) {
    const totalSec = Math.max(0, Math.floor(msLeft / 1000));
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad2 = (n) => String(n).padStart(2, "0");
    if (d > 0) return `${d}d ${pad2(h)}h ${pad2(m)}m`;
    return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
  }

  function formatRelativeAgo(msAgo) {
    if (!Number.isFinite(msAgo) || msAgo < 0) return "";
    const sec = Math.floor(msAgo / 1000);
    if (sec < 15) return "just now";
    if (sec < 60) return `${sec}s ago`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    return `${hr}h ago`;
  }

  // moon phase: 0 = new, 0.5 = full (matches public/stable/stable.js)
  function moonPhase(ms) {
    const x = (ms - Date.UTC(2000, 0, 6, 18, 14)) / DAY_MS / 29.530588853;
    return x - Math.floor(x);
  }

  // ---- persistent session ID (shared with office-drum.js) + weekly personal count ----
  function getSessionId() {
    try {
      const k = "office-drum:sid";
      let v = localStorage.getItem(k);
      if (!v) {
        v = "od-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
        localStorage.setItem(k, v);
      }
      return v;
    } catch {
      return "od-" + Math.random().toString(36).slice(2);
    }
  }

  function loadYouCount(weekStart) {
    try {
      const raw = localStorage.getItem("office-drum:you:" + weekStart);
      const n = raw ? parseInt(raw, 10) : 0;
      return Number.isFinite(n) && n > 0 ? n : 0;
    } catch {
      return 0;
    }
  }

  function saveYouCount(weekStart, n) {
    try {
      localStorage.setItem("office-drum:you:" + weekStart, String(n));
    } catch { /* storage blocked */ }
  }

  // ---- official CC0 whole 32x32 Nouns sprite sheet (slot 0 = Robot Noun, slots 1..11 = crowd) ----
  const sheet = new Image();
  let sheetReady = false;
  let backSheetIdle = null;
  let backSheetClap = null;

  // Dark flat silhouettes built directly from the real 32x32 CC0 Noun alpha mask
  // so every Noun in the wide-screen front row is unmistakably whole, seen from behind.
  function buildBackSheets() {
    try {
      const w = sheet.naturalWidth;
      const h = sheet.naturalHeight;
      if (!w || !h) return;
      const src = document.createElement("canvas");
      src.width = w;
      src.height = h;
      const sc = src.getContext("2d");
      if (!sc) return;
      sc.drawImage(sheet, 0, 0);
      const data = sc.getImageData(0, 0, w, h).data;

      function makeTone(bodyRgb, rimRgb) {
        const out = document.createElement("canvas");
        out.width = w;
        out.height = h;
        const oc = out.getContext("2d");
        const img = oc.createImageData(w, h);
        const od = img.data;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const idx = (y * w + x) * 4;
            if (data[idx + 3] < 128) continue;
            const aboveEmpty = y === 0 || data[((y - 1) * w + x) * 4 + 3] < 128;
            const col = aboveEmpty ? rimRgb : bodyRgb;
            od[idx] = col[0];
            od[idx + 1] = col[1];
            od[idx + 2] = col[2];
            od[idx + 3] = 255;
          }
        }
        oc.putImageData(img, 0, 0);
        return out;
      }

      backSheetIdle = makeTone([19, 26, 44], [46, 58, 86]);
      backSheetClap = makeTone([25, 32, 50], [92, 78, 56]);
    } catch {
      backSheetIdle = null;
      backSheetClap = null;
    }
  }

  sheet.addEventListener("load", () => {
    sheetReady = true;
    buildBackSheets();
    draw(nowSec());
  });
  sheet.src = "nouns.png";

  // ---- state ----
  const calmMedia = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  let still = !!calmMedia.matches;
  let roomSound = false; // only your own taps make a sound until somebody asks for more
  let muted = false;

  const sid = getSessionId();
  let week = weekBounds(CFG.now());
  let you = loadYouCount(week.startDate);
  let hasTapped = you > 0;

  // scores & network state
  let online = true;
  let hasLeagueData = false;
  let serverRobot = null;
  let displayedRobot = null;
  let peopleFloor = null;
  let pending = 0;
  let inFlight = 0;
  let flushTimer = 0;
  let activeRobotApp = CFG.robotApp;
  let lastRobotAt = null;

  // robot hit queue (1 strike per real robot hit) & clapping state
  let robotHitQueue = [];
  let lastRobotStrikeMs = 0;
  let robotStickSide = 0;
  let robotClapping = false;
  let lastWeekOutcome = null; // { winner: "people"|"robot"|"tie", people, robot, weekStart }
  let checkedPrevWeekFor = null;

  // signal deduping cursor & own-flush filter
  let signalInitialized = false;
  let lastSignalMaxAt = 0;
  let lastSignalCountsAtMax = new Map();
  let ownFlushes = []; // [{ beats, sentAt, ackAt, matched }]

  // crowd in the dark: up to 8 small whole Nouns appearing below the stage apron
  const CROWD_SLOTS = 8;
  const crowd = []; // { slot, nounIdx, born, lastHit, pulse, beats }
  let nextCrowdSlot = 0;

  // wide-screen front row: five whole Nouns seen from behind; clap only for real people's hits
  const FRONT_ROW = [
    { x: 108, nounIdx: 2, phase: 0.00 }, // Cat
    { x: 242, nounIdx: 1, phase: 0.27 }, // Mug
    { x: 376, nounIdx: 10, phase: 0.54 }, // Rabbit
    { x: 510, nounIdx: 4, phase: 0.16 }, // Fox
    { x: 644, nounIdx: 8, phase: 0.43 }  // Duck
  ];
  let frontRowClapUntil = 0;

  // stage animation state
  const t0 = performance.now();
  const nowSec = () => (performance.now() - t0) / 1000;
  let userHit = 0;
  let userFlashUntil = 0;
  let robotHit = 0;
  let robotFlashUntil = 0;
  let userRings = []; // { x, y, p, outer }
  let robotRings = []; // { p }
  let rafId = 0;
  let lastFrameSec = nowSec();
  let lastClapBeat = -1;

  // polling state (strictly >= 10s and stopped when hidden)
  let pollTimer = 0;
  let pollInFlight = false;
  let lastPollMs = 0;

  // input tracking (multi-touch + zero key repeat)
  const activePointers = new Set();
  const heldKeys = new Set();
  let lastDirectInputMs = 0;
  let keyAlternator = 0;

  // ---- Web Audio synthesizer (created only on user gesture) ----
  let ac = null;
  let masterBus = null;
  let noiseBuf = null;

  function ensureAudio() {
    if (muted) return null;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!ac) {
        ac = new AC();
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -14;
        comp.knee.value = 12;
        comp.ratio.value = 4;
        comp.attack.value = 0.002;
        comp.release.value = 0.09;
        const gain = ac.createGain();
        gain.gain.value = 0.92;
        comp.connect(gain);
        gain.connect(ac.destination);
        masterBus = comp;

        const len = Math.floor(ac.sampleRate * 0.12);
        noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
        }
      }
      if (ac.state === "suspended") ac.resume();
      return ac;
    } catch {
      return null;
    }
  }

  function makeOutput(a, pan) {
    if (typeof a.createStereoPanner === "function") {
      const p = a.createStereoPanner();
      p.pan.value = clamp(pan, -0.8, 0.8);
      p.connect(masterBus);
      return p;
    }
    return masterBus;
  }

  // Your drum: warm, tactile, woody acoustic tom-drum with subtle strike-position variation
  function playUserDrum(panNorm = 0, radialNorm = 0.25) {
    if (muted) return;
    const a = ensureAudio();
    if (!a || !masterBus) return;
    try {
      const now = a.currentTime;
      const out = makeOutput(a, 0.14 + panNorm * 0.2);
      const edge = clamp(radialNorm, 0, 1);
      const jitter = 1 + (Math.random() - 0.5) * 0.04;

      // main drumhead body
      const osc = a.createOscillator();
      const g = a.createGain();
      osc.type = "sine";
      const f0 = (172 + edge * 28) * jitter;
      const f1 = (58 + edge * 14) * jitter;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + 0.17);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.88, now + 0.003);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.3);

      // warm shell overtone
      const ov = a.createOscillator();
      const og = a.createGain();
      ov.type = "triangle";
      ov.frequency.setValueAtTime((285 + edge * 55) * jitter, now);
      ov.frequency.exponentialRampToValueAtTime((132 + edge * 24) * jitter, now + 0.09);
      og.gain.setValueAtTime(0.18 + edge * 0.08, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      ov.connect(og);
      og.connect(out);
      ov.start(now);
      ov.stop(now + 0.13);

      // crisp palm/thumb transient attack
      if (noiseBuf) {
        const src = a.createBufferSource();
        src.buffer = noiseBuf;
        const bp = a.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1600 + edge * 900, now);
        bp.Q.value = 1.2;
        const ng = a.createGain();
        ng.gain.setValueAtTime(0.24 + edge * 0.14, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(out);
        src.start(now);
        src.stop(now + 0.055);
      }
    } catch { /* audio failure is non-fatal */ }
  }

  // Robot drum: tighter, cooler, mechanical rim-tick (only when user turns on "Hear the room")
  function playRobotDrum() {
    if (muted || !roomSound) return;
    const a = ensureAudio();
    if (!a || !masterBus) return;
    try {
      const now = a.currentTime;
      const out = makeOutput(a, -0.35);

      const osc = a.createOscillator();
      const g = a.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(242, now);
      osc.frequency.exponentialRampToValueAtTime(98, now + 0.1);
      g.gain.setValueAtTime(0.36, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.16);

      if (noiseBuf) {
        const src = a.createBufferSource();
        src.buffer = noiseBuf;
        const hp = a.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.setValueAtTime(2200, now);
        const ng = a.createGain();
        ng.gain.setValueAtTime(0.18, now);
        ng.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
        src.connect(hp);
        hp.connect(ng);
        ng.connect(out);
        src.start(now);
        src.stop(now + 0.035);
      }
    } catch { /* non-fatal */ }
  }

  // Distant hit from somebody else in the dark (only when "Hear the room" is on)
  function playCrowdTap() {
    if (muted || !roomSound) return;
    const a = ensureAudio();
    if (!a || !masterBus) return;
    try {
      const now = a.currentTime;
      const out = makeOutput(a, (Math.random() - 0.5) * 0.5);
      const osc = a.createOscillator();
      const lp = a.createBiquadFilter();
      const g = a.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(64, now + 0.14);
      lp.type = "lowpass";
      lp.frequency.value = 520;
      g.gain.setValueAtTime(0.16, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.22);
    } catch { /* non-fatal */ }
  }

  // Mechanical clap when people win the week (only when "Hear the room" is on)
  function playRobotClap() {
    if (muted || !roomSound) return;
    const a = ensureAudio();
    if (!a || !masterBus || !noiseBuf) return;
    try {
      const now = a.currentTime;
      const out = makeOutput(a, -0.35);
      for (const offset of [0, 0.018]) {
        const src = a.createBufferSource();
        src.buffer = noiseBuf;
        const bp = a.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.setValueAtTime(1350, now + offset);
        bp.Q.value = 1.6;
        const ng = a.createGain();
        ng.gain.setValueAtTime(0.18, now + offset);
        ng.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.055);
        src.connect(bp);
        bp.connect(ng);
        ng.connect(out);
        src.start(now + offset);
        src.stop(now + offset + 0.065);
      }
    } catch { /* non-fatal */ }
  }

  // ---- layout geometry for the night stage ----
  function getLayout() {
    const cw = canvas.clientWidth || 800;
    const narrow = cw <= 560;
    const W = narrow ? 540 : 800;
    const H = 430;
    const deckY = 262;
    const apronY = 336;
    // Left side: whole 32x32 Robot Noun (96x96 integer 3x, 100% uncropped) + cool drum
    const robotX = narrow ? 120 : 210;
    const robotNounSize = 96;
    const robotNounY = 136; // bottom at 232, completely above drum rim (232)
    const robotDrum = {
      cx: robotX,
      cy: 248,
      rx: narrow ? 54 : 62,
      ry: 16,
      h: 50
    };
    // Right side: big warm drum seated firmly on the stage deck, generous for two thumbs
    const userDrum = narrow
      ? { cx: 372, cy: 228, rx: 108, ry: 38, h: 76 }
      : { cx: 562, cy: 226, rx: 120, ry: 40, h: 78 };
    return { W, H, narrow, deckY, apronY, robotX, robotNounSize, robotNounY, robotDrum, userDrum };
  }

  function sizeCanvas(lay) {
    const k = Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1)));
    if (canvas.width !== lay.W * k || canvas.height !== lay.H * k) {
      canvas.width = lay.W * k;
      canvas.height = lay.H * k;
    }
    ctx.setTransform(k, 0, 0, k, 0, 0);
  }

  // ---- flat-color midcentury drawing helpers ----
  function drawMoon(c, mx, my, R, ms) {
    const ph = moonPhase(ms);
    const k = cos(ph * TAU);
    c.fillStyle = "#0a1021";
    c.beginPath();
    c.arc(mx, my, R, 0, TAU);
    c.fill();
    c.save();
    c.translate(mx, my);
    if (ph > 0.5) c.scale(-1, 1);
    c.fillStyle = "#e6dcc2";
    c.beginPath();
    c.arc(0, 0, R, -Math.PI / 2, Math.PI / 2);
    c.ellipse(0, 0, Math.abs(k) * R, R, 0, Math.PI / 2, -Math.PI / 2, k > 0);
    c.fill();
    c.restore();
  }

  function drawStageLamp(c, x, topY, beamSpread, beamBottomY, shadeCol, bulbCol, beamCol) {
    // flat cord & midcentury conical lamp shade
    c.fillStyle = "#141824";
    c.fillRect(x - 1, 0, 2, topY);
    c.fillStyle = beamCol;
    c.beginPath();
    c.moveTo(x - 14, topY + 14);
    c.lineTo(x + 14, topY + 14);
    c.lineTo(x + beamSpread, beamBottomY);
    c.lineTo(x - beamSpread, beamBottomY);
    c.closePath();
    c.fill();

    c.fillStyle = shadeCol;
    c.beginPath();
    c.moveTo(x - 7, topY);
    c.lineTo(x + 7, topY);
    c.lineTo(x + 20, topY + 14);
    c.lineTo(x - 20, topY + 14);
    c.closePath();
    c.fill();

    c.fillStyle = bulbCol;
    c.fillRect(x - 8, topY + 14, 16, 3);
  }

  function drawDrum(c, d, opts) {
    const {
      hit = 0,
      flash = false,
      shell,
      shellDark,
      cord,
      rim,
      head,
      headRing,
      leg,
      shadow,
      legs = true
    } = opts;
    const sq = still ? 0 : hit * 7;
    const widen = still ? 0 : hit * 3.5;
    const cx = d.cx;
    const cy = d.cy + sq;
    const rx = d.rx + widen;
    const ry = d.ry * (1 - (still ? 0 : hit * 0.08));
    const h = Math.max(24, d.h - sq * 0.7);
    const botY = cy + h;

    // flat stage shadow
    c.fillStyle = shadow;
    c.beginPath();
    c.ellipse(cx, d.cy + d.h + 10, rx * 0.96, ry * 0.44, 0, 0, TAU);
    c.fill();

    // flat tapered wooden stand legs
    if (legs) {
      c.fillStyle = leg;
      const lx1 = cx - rx * 0.66;
      const lx2 = cx + rx * 0.66;
      const legTop = botY - 4;
      const legBot = d.cy + d.h + 15;
      c.beginPath();
      c.moveTo(lx1 - 4, legTop);
      c.lineTo(lx1 + 5, legTop);
      c.lineTo(lx1 - 3, legBot);
      c.lineTo(lx1 - 11, legBot);
      c.closePath();
      c.fill();

      c.beginPath();
      c.moveTo(lx2 - 5, legTop);
      c.lineTo(lx2 + 4, legTop);
      c.lineTo(lx2 + 11, legBot);
      c.lineTo(lx2 + 3, legBot);
      c.closePath();
      c.fill();
    }

    // drum shell body (pure flat color)
    c.fillStyle = shell;
    c.fillRect(cx - rx, cy, rx * 2, h);
    c.beginPath();
    c.ellipse(cx, botY, rx, ry * 0.72, 0, 0, Math.PI);
    c.fill();

    // flat lower shadow band on shell
    c.fillStyle = shellDark;
    c.fillRect(cx - rx, botY - Math.round(h * 0.24), rx * 2, Math.round(h * 0.24));
    c.beginPath();
    c.ellipse(cx, botY, rx, ry * 0.72, 0, 0, Math.PI);
    c.fill();

    // crisp midcentury zig-zag tension cord
    c.strokeStyle = cord;
    c.lineWidth = Math.max(2, Math.round(rx / 38));
    c.lineJoin = "miter";
    c.beginPath();
    const zigCount = 6;
    const topCordY = cy + ry * 0.78;
    const botCordY = botY - 3;
    for (let i = 0; i <= zigCount; i++) {
      const px = cx - rx * 0.88 + (rx * 1.76 * i) / zigCount;
      const py = i % 2 === 0 ? topCordY : botCordY;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();

    // flat rim collar
    c.fillStyle = rim;
    c.beginPath();
    c.ellipse(cx, cy + 4, rx + 2, ry + 3, 0, 0, TAU);
    c.fill();

    // flat parchment drumhead
    c.fillStyle = flash ? "#fff4d8" : head;
    c.beginPath();
    c.ellipse(cx, cy, rx - 3, ry - 2, 0, 0, TAU);
    c.fill();

    // inner midcentury concentric guide ring
    c.strokeStyle = flash ? rim : headRing;
    c.lineWidth = flash ? 3 : 2;
    c.beginPath();
    c.ellipse(cx, cy, (rx - 3) * 0.72, (ry - 2) * 0.72, 0, 0, TAU);
    c.stroke();
  }

  function drawRobotSticks(c, lay, hit, side) {
    const d = lay.robotDrum;
    const baseY = lay.robotNounY + 78;
    const leftX = lay.robotX - 30;
    const rightX = lay.robotX + 30;
    const hitDip = still ? 0 : hit * 17;
    const lDip = side === 0 ? hitDip : 0;
    const rDip = side === 1 ? hitDip : 0;

    c.lineCap = "round";
    // left stick
    c.strokeStyle = "#95acc7";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(leftX, baseY);
    c.lineTo(d.cx - 14, d.cy - 13 + lDip);
    c.stroke();
    c.fillStyle = "#e1ecfa";
    c.beginPath();
    c.arc(d.cx - 14, d.cy - 13 + lDip, 3.5, 0, TAU);
    c.fill();

    // right stick
    c.strokeStyle = "#95acc7";
    c.beginPath();
    c.moveTo(rightX, baseY);
    c.lineTo(d.cx + 14, d.cy - 13 + rDip);
    c.stroke();
    c.fillStyle = "#e1ecfa";
    c.beginPath();
    c.arc(d.cx + 14, d.cy - 13 + rDip, 3.5, 0, TAU);
    c.fill();
  }

  function drawRobotClap(c, lay, t) {
    const d = lay.robotDrum;
    // drumsticks set quietly down across the robot's drum
    c.strokeStyle = "#6f839c";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(d.cx - 28, d.cy + 2);
    c.lineTo(d.cx + 22, d.cy - 4);
    c.moveTo(d.cx - 22, d.cy - 5);
    c.lineTo(d.cx + 28, d.cy + 3);
    c.stroke();

    // clapping mechanical hands cleanly in front of the Robot Noun's lower torso (never covering its head/glasses!)
    const cycle = still ? 0 : (t * 2.2) % 1;
    const together = still ? 1 : Math.pow(Math.max(0, cos(cycle * TAU)), 3);
    const gap = Math.round((1 - together) * 18);
    const hx = lay.robotX;
    const hy = lay.robotNounY + 80;

    // forearms reaching in from shoulders
    c.fillStyle = "#5c6a7d";
    c.fillRect(hx - 28, hy + 1, 14 - Math.min(8, gap), 5);
    c.fillRect(hx + 14 + Math.min(8, gap), hy + 1, 14 - Math.min(8, gap), 5);

    // left & right mechanical palms
    c.fillStyle = "#9aa8ba";
    c.fillRect(hx - 14 - gap, hy - 7, 12, 14);
    c.fillRect(hx + 2 + gap, hy - 7, 12, 14);
    c.fillStyle = "#dce6f5";
    c.fillRect(hx - 12 - gap, hy - 5, 8, 5);
    c.fillRect(hx + 4 + gap, hy - 5, 8, 5);

    // crisp flat brass clap sparks when hands meet (always shown in reduced motion)
    if (together > 0.6) {
      c.strokeStyle = "#ecc062";
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(hx, hy - 14);
      c.lineTo(hx, hy - 25);
      c.moveTo(hx - 10, hy - 11);
      c.lineTo(hx - 18, hy - 20);
      c.moveTo(hx + 10, hy - 11);
      c.lineTo(hx + 18, hy - 20);
      c.stroke();
    }
  }

  function draw(t) {
    const lay = getLayout();
    sizeCanvas(lay);
    const c = ctx;
    const { W, H, deckY, apronY, robotX, robotNounSize, robotNounY, robotDrum, userDrum } = lay;
    const nowMs = CFG.now();

    // 1. midnight sky & flat pleated stage backdrop
    c.fillStyle = "#040710";
    c.fillRect(0, 0, W, H);

    // stars in the upper night sky
    for (const [sx, sy, sz, a] of STARS) {
      c.fillStyle = `rgba(226, 218, 198, ${a.toFixed(2)})`;
      c.fillRect(Math.round(sx * W), Math.round(sy * deckY), sz, sz);
    }

    // tonight's real moon in the top center-left night sky
    drawMoon(c, Math.round(W * 0.44), 40, 11, nowMs);

    // small midcentury night stage back wall + flat curtain pleats
    const wallX = 24;
    const wallW = W - 48;
    c.fillStyle = "#091022";
    c.fillRect(wallX, 68, wallW, deckY - 68);

    const curtainW = lay.narrow ? 34 : 56;
    for (let i = 0; i < 3; i++) {
      c.fillStyle = i % 2 === 0 ? "#0f1833" : "#132042";
      c.fillRect(wallX + i * (curtainW / 3), 68, Math.ceil(curtainW / 3), deckY - 68);
      c.fillRect(W - wallX - curtainW + i * (curtainW / 3), 68, Math.ceil(curtainW / 3), deckY - 68);
    }
    // stage header rail & subtle brass pinstripe
    c.fillStyle = "#111a33";
    c.fillRect(wallX, 62, wallW, 12);
    c.fillStyle = "#6e5321";
    c.fillRect(wallX, 74, wallW, 2);

    // 2. wooden stage deck & dark under-stage apron
    c.fillStyle = "#1a130e";
    c.fillRect(wallX - 10, deckY, wallW + 20, apronY - deckY);
    c.fillStyle = "#231a13";
    for (let py = deckY + 12; py < apronY; py += 16) {
      c.fillRect(wallX - 10, py, wallW + 20, 2);
    }
    // brass-wood stage front lip
    c.fillStyle = "#4d3820";
    c.fillRect(wallX - 10, apronY - 4, wallW + 20, 4);
    // dark foreground hall below the stage where other people appear small in the dark
    c.fillStyle = "#060810";
    c.fillRect(0, apronY, W, H - apronY);

    // 3. hanging midcentury stage lamps & flat light cones
    const rBeamA = 0.08 + (still ? 0 : robotHit * 0.08);
    const uBeamA = 0.10 + (still ? 0 : userHit * 0.09);
    drawStageLamp(
      c,
      robotX,
      74,
      lay.narrow ? 96 : 126,
      apronY - 4,
      "#1c2840",
      "#bfd8f5",
      `rgba(116, 160, 218, ${rBeamA.toFixed(3)})`
    );
    drawStageLamp(
      c,
      userDrum.cx,
      74,
      lay.narrow ? 142 : 178,
      apronY - 4,
      "#3d2d18",
      "#f7d07a",
      `rgba(235, 184, 84, ${uBeamA.toFixed(3)})`
    );

    // flat floor pools on the stage deck
    c.fillStyle = `rgba(116, 160, 218, ${(0.09 + (still ? 0 : robotHit * 0.06)).toFixed(3)})`;
    c.beginPath();
    c.ellipse(robotDrum.cx, deckY + 34, robotDrum.rx * 1.4, 20, 0, 0, TAU);
    c.fill();

    c.fillStyle = `rgba(235, 184, 84, ${(0.12 + (still ? 0 : userHit * 0.08)).toFixed(3)})`;
    c.beginPath();
    c.ellipse(userDrum.cx, deckY + 34, userDrum.rx * 1.24, 24, 0, 0, TAU);
    c.fill();

    // 4. LEFT SIDE: whole 32x32 CC0 Robot Noun (never cropped) + its drum
    const rNod = still ? 0 : Math.round(robotHit * 3);
    const rClapBob = robotClapping && !still ? Math.round(Math.abs(sin(t * 2.2 * Math.PI)) * -2) : 0;
    if (sheetReady && sheet.naturalWidth) {
      c.imageSmoothingEnabled = false;
      c.drawImage(
        sheet,
        0, 0, 32, 32,
        Math.round(robotX - robotNounSize / 2),
        robotNounY + rNod + rClapBob,
        robotNounSize,
        robotNounSize
      );
    }

    // robot impact rings behind/above its drum
    if (!still) {
      for (const ring of robotRings) {
        c.strokeStyle = `rgba(168, 204, 245, ${(1 - ring.p).toFixed(3)})`;
        c.lineWidth = 2.5;
        c.beginPath();
        c.ellipse(
          robotDrum.cx,
          robotDrum.cy - 2,
          robotDrum.rx * (0.7 + ring.p * 0.85),
          robotDrum.ry * (0.7 + ring.p * 1.0),
          0,
          Math.PI,
          TAU
        );
        c.stroke();
      }
    }

    drawDrum(c, robotDrum, {
      hit: robotHit,
      flash: still && nowMs < robotFlashUntil,
      shell: "#2a476e",
      shellDark: "#1a2f4d",
      cord: "#7ca2cf",
      rim: "#5b80ad",
      head: "#d8e4f2",
      headRing: "#b4c8df",
      leg: "#151d2b",
      shadow: "rgba(3, 5, 11, 0.58)"
    });

    if (robotClapping) {
      drawRobotClap(c, lay, t);
    } else {
      drawRobotSticks(c, lay, robotHit, robotStickSide);
    }

    // 5. RIGHT SIDE: YOUR DRUM (big enough for two thumbs!)
    if (!still) {
      for (const ring of userRings) {
        if (!ring.outer) continue;
        c.strokeStyle = `rgba(240, 198, 108, ${((1 - ring.p) * 0.85).toFixed(3)})`;
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(
          userDrum.cx,
          userDrum.cy - 4,
          userDrum.rx * (0.85 + ring.p * 0.72),
          userDrum.ry * (0.85 + ring.p * 0.9),
          0,
          Math.PI,
          TAU
        );
        c.stroke();
      }
    }

    drawDrum(c, userDrum, {
      hit: userHit,
      flash: still && nowMs < userFlashUntil,
      shell: "#c94731",
      shellDark: "#962e1e",
      cord: "#e4b652",
      rim: "#d89d3c",
      head: "#f2e5c6",
      headRing: "#dfd0ac",
      leg: "#261910",
      shadow: "rgba(3, 5, 11, 0.65)"
    });

    // per-thumb strike ripples clipped neatly onto the parchment drumhead (both thumbs show at once!)
    const uSq = still ? 0 : userHit * 7;
    const uRx = userDrum.rx + (still ? 0 : userHit * 3.5) - 3;
    const uRy = userDrum.ry * (1 - (still ? 0 : userHit * 0.08)) - 2;
    c.save();
    c.beginPath();
    c.ellipse(userDrum.cx, userDrum.cy + uSq, uRx, uRy, 0, 0, TAU);
    c.clip();
    for (const ring of userRings) {
      if (ring.outer) continue;
      const ryPos = ring.y + uSq;
      if (still) {
        c.strokeStyle = "rgba(201, 71, 49, 0.78)";
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(ring.x, ryPos, 22, 10, 0, 0, TAU);
        c.stroke();
      } else {
        const a = Math.max(0, 1 - ring.p);
        c.strokeStyle = `rgba(201, 71, 49, ${(a * 0.92).toFixed(3)})`;
        c.lineWidth = 3;
        c.beginPath();
        c.ellipse(ring.x, ryPos, 10 + ring.p * 46, 4 + ring.p * 18, 0, 0, TAU);
        c.stroke();
      }
    }
    c.restore();

    // 6. SMALL IN THE DARK: other people hitting for us (whole 32x32 CC0 Nouns, 2x = 64x64, uncropped)
    if (crowd.length && sheetReady && sheet.naturalWidth) {
      const nSize = 64;
      const wideCrowdX = [40, 174, 240, 308, 442, 576, 508, 712];
      const margin = 18;
      const span = W - margin * 2 - nSize;
      for (const member of crowd) {
        const age = t - member.lastHit;
        const fade = age < 32 ? 1 : clamp(1 - (age - 32) / 14, 0, 1);
        if (fade <= 0) continue;
        const mx = lay.narrow
          ? Math.round(margin + (CROWD_SLOTS > 1 ? member.slot / (CROWD_SLOTS - 1) : 0.5) * span)
          : wideCrowdX[member.slot % wideCrowdX.length];
        const hop = still ? 0 : Math.round(member.pulse * -8);
        const my = (lay.narrow ? apronY + 22 : apronY + 12) + hop; // completely inside H=430 (zero crop!)

        // subtle warm spill arc behind them in the dark when they hit
        if (member.pulse > 0.05) {
          c.strokeStyle = `rgba(235, 184, 84, ${(member.pulse * 0.75 * fade).toFixed(3)})`;
          c.lineWidth = 2;
          c.beginPath();
          c.arc(mx + nSize / 2, my + 8, 12 + (1 - member.pulse) * 18, Math.PI * 1.15, Math.PI * 1.85);
          c.stroke();
        }

        c.save();
        // dimmed into the dark hall so they read clearly as "small, in the dark", brightening on hit
        c.globalAlpha = fade * (0.48 + member.pulse * 0.42);
        c.imageSmoothingEnabled = false;
        c.drawImage(sheet, member.nounIdx * 32, 0, 32, 32, mx, my, nSize, nSize);
        c.restore();
      }
    }

    // 7. WIDE-SCREEN FRONT ROW: five whole Nouns seen from behind in the dark below the stage floor.
    // Left out on narrow phones so nothing gets in the way of two thumbs.
    // They clap only when a real person's hit comes in, never for the robot.
    if (!lay.narrow && sheetReady && sheet.naturalWidth) {
      const nSize = 64;
      const clapping = t < frontRowClapUntil;
      const backSheet = clapping ? (backSheetClap || backSheetIdle) : backSheetIdle;
      if (backSheet) {
        for (const seat of FRONT_ROW) {
          const cycle = still ? 0 : (t * 2.6 + seat.phase) % 1;
          const together = clapping ? (still ? 1 : Math.pow(Math.max(0, cos(cycle * TAU)), 3)) : 0;
          const bob = clapping && !still ? Math.round(together * -2) : 0;
          const mx = seat.x;
          const my = apronY + 28 + bob; // 364..428, 100% whole & uncropped inside H=430

          c.imageSmoothingEnabled = false;
          c.drawImage(backSheet, seat.nounIdx * 32, 0, 32, 32, mx, my, nSize, nSize);

          if (clapping) {
            const hx = mx + nSize / 2;
            const hy = my - 4;
            const gap = Math.round((1 - together) * 12);
            // flat raised overhead silhouette hands with warm stage-light top edge, clear of ears/head
            c.fillStyle = "#1b243b";
            c.fillRect(hx - 9 - gap, hy - 5, 7, 9);
            c.fillRect(hx + 2 + gap, hy - 5, 7, 9);
            c.fillStyle = "#7a6646";
            c.fillRect(hx - 9 - gap, hy - 5, 7, 2);
            c.fillRect(hx + 2 + gap, hy - 5, 7, 2);

            if (together > 0.62) {
              c.strokeStyle = "#d8ac54";
              c.lineWidth = 2;
              c.beginPath();
              c.moveTo(hx, hy - 8);
              c.lineTo(hx, hy - 14);
              c.moveTo(hx - 6, hy - 7);
              c.lineTo(hx - 11, hy - 12);
              c.moveTo(hx + 6, hy - 7);
              c.lineTo(hx + 11, hy - 12);
              c.stroke();
            }
          }
        }
      }
    }
  }

  // ---- UI & text updates ----
  function currentPeopleDisplay() {
    if (peopleFloor === null) return hasLeagueData ? pending + inFlight : null;
    return peopleFloor + inFlight + pending;
  }

  function currentRobotDisplay() {
    if (displayedRobot !== null) return displayedRobot;
    return serverRobot;
  }

  function updateRobotNote() {
    if (!robotNoteEl) return;
    if (!online || robotClapping || !lastRobotAt) {
      if (robotNoteEl.textContent !== "") robotNoteEl.textContent = "";
      return;
    }
    const ageMs = CFG.now() - lastRobotAt;
    if (ageMs < -15_000 || ageMs >= 60_000) {
      if (robotNoteEl.textContent !== "") robotNoteEl.textContent = "";
      return;
    }
    const sec = Math.max(0, Math.floor(ageMs / 1000));
    const text = sec < 10 ? "Hit just now" : `Hit ${sec}s ago`;
    if (robotNoteEl.textContent !== text) robotNoteEl.textContent = text;
  }

  function updateLeadAndScores(bumpPeople = false, bumpRobot = false) {
    const r = currentRobotDisplay();
    const p = currentPeopleDisplay();

    scoreRobotEl.textContent = r === null ? "—" : r.toLocaleString("en-US");
    scorePeopleEl.textContent = p === null ? "—" : p.toLocaleString("en-US");
    youEl.textContent = `you: ${you.toLocaleString("en-US")}`;

    if (bumpPeople && !still) {
      scorePeopleEl.classList.remove("bump");
      void scorePeopleEl.offsetWidth;
      scorePeopleEl.classList.add("bump");
    }
    if (bumpRobot && !still) {
      scoreRobotEl.classList.remove("bump");
      void scoreRobotEl.offsetWidth;
      scoreRobotEl.classList.add("bump");
    }

    if (robotClapping && lastWeekOutcome && lastWeekOutcome.winner === "people") {
      leadEl.innerHTML = "People won the week. <strong>The robot is clapping.</strong>";
    } else if (!online && !hasLeagueData) {
      leadEl.innerHTML = "Live numbers aren’t answering. <strong>It’s still a drum.</strong>";
    } else if (r !== null && p !== null) {
      if (p > r) {
        const by = (p - r).toLocaleString("en-US");
        leadEl.innerHTML = `People are ahead by ${by}. <strong>Hold it to Sunday.</strong>`;
      } else if (p === r && p > 0) {
        leadEl.innerHTML = "Tied with the robot. <strong>Hit the drum.</strong>";
      } else if (r > p) {
        leadEl.innerHTML = "A robot is ahead this week. <strong>People have to beat it.</strong>";
      } else {
        leadEl.innerHTML = "Fresh week, zero to zero. <strong>Hit the drum.</strong>";
      }
    }

    updateStatusLine();
  }

  function updateStatusLine() {
    updateRobotNote();
    const r = currentRobotDisplay();
    const p = currentPeopleDisplay();
    const nowMs = CFG.now();

    if (!online) {
      statusEl.textContent = hasLeagueData
        ? "Numbers paused — still a drum."
        : "Numbers didn’t come — still a drum.";
      return;
    }
    if (robotClapping) {
      statusEl.textContent = "People beat the robot. New week is open.";
      return;
    }
    if (crowd.length > 0 && nowSec() - crowd[crowd.length - 1].lastHit < 15) {
      statusEl.textContent = "Somebody else is hitting for us in the dark.";
      return;
    }
    if (r !== null && p !== null && r > p) {
      const gap = (r - p).toLocaleString("en-US");
      const ageMs = lastRobotAt ? nowMs - lastRobotAt : Infinity;
      const ago = lastRobotAt && ageMs >= 60_000 ? ` · robot hit ${formatRelativeAgo(ageMs)}` : "";
      statusEl.textContent = `${gap} behind the robot${ago}`;
      return;
    }
    if (r !== null && p !== null && p > r) {
      statusEl.textContent = `${(p - r).toLocaleString("en-US")} ahead of the robot`;
      return;
    }
    statusEl.textContent = "Tap with two thumbs, or press Space, F, or J.";
  }

  function updateLastWeekBanner() {
    if (lastWeekOutcome && lastWeekOutcome.winner === "people") {
      const p = lastWeekOutcome.people.toLocaleString("en-US");
      const r = lastWeekOutcome.robot.toLocaleString("en-US");
      lastWeekEl.textContent = `Last week: people beat the robot, ${p} to ${r}.`;
      lastWeekEl.hidden = false;
    } else {
      lastWeekEl.hidden = true;
    }
  }

  function updateClock() {
    const nowMs = CFG.now();
    const nextWeek = weekBounds(nowMs);
    if (nextWeek.startDate !== week.startDate) {
      handleWeekRollover(week, nextWeek);
    }
    clockTimeEl.textContent = formatCountdown(week.endMs - nowMs);
    const shortEnd = formatElSegundoEnd(week.endMs, false);
    const longEnd = formatElSegundoEnd(week.endMs, true);
    if (clockLabelEl.textContent !== shortEnd) clockLabelEl.textContent = shortEnd;
    if (ruleEndEl && ruleEndEl.textContent !== longEnd) ruleEndEl.textContent = longEnd;
  }

  // ---- Monday 00:00 UTC week rollover ----
  function handleWeekRollover(endedWeek, nextWeek) {
    const finalPeople = currentPeopleDisplay();
    const finalRobot = currentRobotDisplay();
    if (finalPeople !== null && finalRobot !== null && finalPeople > finalRobot) {
      lastWeekOutcome = {
        winner: "people",
        people: finalPeople,
        robot: finalRobot,
        weekStart: endedWeek.startDate
      };
      robotClapping = true;
      updateLastWeekBanner();
      announce("People won the week. The robot is clapping.");
    } else {
      robotClapping = false;
    }

    week = nextWeek;
    you = loadYouCount(week.startDate);
    serverRobot = 0;
    displayedRobot = 0;
    peopleFloor = 0;
    pending = 0;
    inFlight = 0;
    lastRobotAt = null;
    frontRowClapUntil = 0;
    robotHitQueue = [];
    checkedPrevWeekFor = null;
    updateLeadAndScores();
    checkPrevWeekWinner(endedWeek.startDate);
    if (document.visibilityState === "visible") pollNow(true);
  }

  // ---- front row applause (real people's hits only, never for the robot) ----
  function triggerFrontRowClap() {
    frontRowClapUntil = Math.max(frontRowClapUntil, nowSec() + 1.45);
    startLoop();
  }

  // ---- crowd in the dark ----
  const CROWD_SLOT_ORDER = [5, 7, 4, 6, 3, 2, 1, 0];
  function spawnCrowdHit(nounSeed, beats, isFresh = true) {
    const t = nowSec();
    const nounIdx = 1 + (Math.abs(nounSeed) % 11); // slots 1..11 (whole CC0 Nouns)
    let member = crowd.find((m) => m.nounIdx === nounIdx);
    if (member) {
      member.lastHit = t;
      member.pulse = 1;
      member.beats += beats;
    } else {
      const slot = CROWD_SLOT_ORDER[nextCrowdSlot % CROWD_SLOTS];
      nextCrowdSlot++;
      const existing = crowd.findIndex((m) => m.slot === slot);
      if (existing >= 0) crowd.splice(existing, 1);
      crowd.push({ slot, nounIdx, born: t, lastHit: t, pulse: 1, beats });
    }
    if (isFresh) triggerFrontRowClap();
    playCrowdTap();
    updateStatusLine();
    startLoop();
  }

  // ---- robot strike (1 real hit -> 1 strike on left drum) ----
  function triggerRobotStrike() {
    robotClapping = false;
    robotStickSide = 1 - robotStickSide;
    robotHit = 1;
    robotFlashUntil = CFG.now() + 140;
    if (!still) robotRings.push({ p: 0 });
    if (displayedRobot !== null && serverRobot !== null && displayedRobot < serverRobot) {
      displayedRobot++;
    } else if (displayedRobot !== null) {
      displayedRobot++;
    }
    playRobotDrum();
    updateLeadAndScores(false, true);
    startLoop();
  }

  // ---- user hit (instant on press: sound + jump + counter + batched POST) ----
  function registerHit(canvasX, canvasY) {
    const lay = getLayout();
    const d = lay.userDrum;
    const sx = canvasX != null ? clamp(canvasX, d.cx - d.rx * 0.85, d.cx + d.rx * 0.85) : d.cx;
    const sy = canvasY != null ? clamp(canvasY, d.cy - d.ry * 0.82, d.cy + d.ry * 0.82) : d.cy;
    const panNorm = clamp((sx - d.cx) / d.rx, -1, 1);
    const dx = (sx - d.cx) / d.rx;
    const dy = (sy - d.cy) / d.ry;
    const radialNorm = Math.sqrt(dx * dx + dy * dy);

    you++;
    pending++;
    saveYouCount(week.startDate, you);
    if (!hasTapped) {
      hasTapped = true;
      padBtn.classList.add("has-tapped");
    }

    userHit = 1;
    userFlashUntil = CFG.now() + 140;
    userRings.push({ x: sx, y: sy, p: 0, outer: false });
    if (!still) userRings.push({ x: d.cx, y: d.cy, p: 0, outer: true });
    triggerFrontRowClap();

    // sound and jump happen right here on press!
    playUserDrum(panNorm, radialNorm);
    updateLeadAndScores(true, false);
    draw(nowSec());
    startLoop();

    // batch POST the exact way office-drum.js does (10 hits or 1200ms)
    clearTimeout(flushTimer);
    if (pending >= FLUSH_BATCH) {
      flush();
    } else {
      flushTimer = setTimeout(flush, FLUSH_MS);
    }
  }

  function flush() {
    if (pending <= 0) return;
    const delta = pending;
    const flushWeek = week.startDate;
    pending = 0;
    clearTimeout(flushTimer);
    flushTimer = 0;
    inFlight += delta;
    const sentAt = CFG.now();
    const flushRecord = { beats: delta, sentAt, ackAt: sentAt + 5000, matched: false };
    ownFlushes.push(flushRecord);
    if (ownFlushes.length > 20) ownFlushes = ownFlushes.slice(-20);

    CFG.fetch(CFG.drumUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta, sessionId: sid }),
      keepalive: true
    })
      .then((res) => {
        if (!res.ok) throw new Error("drum-post-" + res.status);
        return res.json();
      })
      .then(() => {
        flushRecord.ackAt = CFG.now();
        online = true;
        if (week.startDate === flushWeek) {
          inFlight = Math.max(0, inFlight - delta);
          if (peopleFloor !== null) peopleFloor += delta;
        }
        updateLeadAndScores();
      })
      .catch(() => {
        online = false;
        if (week.startDate === flushWeek) {
          inFlight = Math.max(0, inFlight - delta);                 // they didn't land, so they don't count
        }
        updateLeadAndScores();
      });
  }

  // ---- reading league & signal (<= once every 10s, paused when hidden) ----
  function pickStandings(data) {
    const list = Array.isArray(data && data.standings) ? data.standings : [];
    const ours = list.find((s) => s.app === CFG.ourApp);
    let robot = list.find((s) => s.app === activeRobotApp) || list.find((s) => s.app === CFG.robotApp);
    if (!robot) robot = list.find((s) => s.kind === "agent");
    if (robot && robot.app) activeRobotApp = robot.app;
    return {
      people: ours && typeof ours.points === "number" ? ours.points : 0,
      robot: robot && typeof robot.points === "number" ? robot.points : 0,
      robotLastAt: robot && typeof robot.lastAt === "number" ? robot.lastAt : null
    };
  }

  async function checkPrevWeekWinner(prevStartDate) {
    if (checkedPrevWeekFor === prevStartDate) return;
    checkedPrevWeekFor = prevStartDate;
    try {
      const sep = CFG.leagueUrl.includes("?") ? "&" : "?";
      const res = await CFG.fetch(`${CFG.leagueUrl}${sep}week=${encodeURIComponent(prevStartDate)}`);
      if (!res.ok) return;
      const data = await res.json();
      const s = pickStandings(data);
      if (s.people > s.robot && s.people > 0) {
        lastWeekOutcome = { winner: "people", people: s.people, robot: s.robot, weekStart: prevStartDate };
        // If people won last week and the robot hasn't scored yet this week, robot is clapping!
        if (!serverRobot || serverRobot === 0) {
          robotClapping = true;
          startLoop();
        }
        updateLastWeekBanner();
        updateLeadAndScores();
      }
    } catch { /* non-fatal */ }
  }

  function isOwnRecentFlush(item) {
    const nowMs = CFG.now();
    ownFlushes = ownFlushes.filter((f) => nowMs - f.sentAt < 90_000);
    for (const f of ownFlushes) {
      if (f.matched) continue;
      if (f.beats === item.beats && item.at >= f.sentAt - 20_000 && item.at <= f.ackAt + 20_000) {
        f.matched = true;
        return true;
      }
    }
    return false;
  }

  function recentKey(item) {
    return `${item.at}|${item.app}|${item.beats}|${item.place || ""}`;
  }

  function ingestSignal(data, resetBaselineOnly) {
    const recent = Array.isArray(data && data.recent) ? data.recent : [];
    if (!recent.length) return 0;

    // Sort oldest -> newest for chronological replay
    const sorted = [...recent]
      .filter((r) => r && typeof r.at === "number" && typeof r.beats === "number")
      .sort((a, b) => a.at - b.at);
    if (!sorted.length) return 0;

    const latestAt = sorted[sorted.length - 1].at;
    const countsAtLatest = new Map();
    for (const item of sorted) {
      if (item.at === latestAt) {
        const k = recentKey(item);
        countsAtLatest.set(k, (countsAtLatest.get(k) || 0) + 1);
      }
    }

    if (!signalInitialized || resetBaselineOnly) {
      signalInitialized = true;
      lastSignalMaxAt = latestAt;
      lastSignalCountsAtMax = countsAtLatest;
      // Show any other people who hit for us in the last 45s on initial load, quietly in the dark
      const nowMs = CFG.now();
      for (const item of sorted) {
        if ((item.app === activeRobotApp || item.app === CFG.robotApp || item.kind === "agent") && (!lastRobotAt || item.at > lastRobotAt)) {
          lastRobotAt = item.at;
        }
        if (item.app === CFG.ourApp && nowMs - item.at <= 45_000 && !isOwnRecentFlush(item)) {
          spawnCrowdHit(item.at + item.beats * 17, item.beats, nowMs - item.at <= 10_000);
        }
      }
      return 0;
    }

    // Collect genuinely new entries since last poll
    const seenAtMax = new Map(lastSignalCountsAtMax);
    const fresh = [];
    for (const item of sorted) {
      if (item.at < lastSignalMaxAt) continue;
      if (item.at === lastSignalMaxAt) {
        const k = recentKey(item);
        const rem = seenAtMax.get(k) || 0;
        if (rem > 0) {
          seenAtMax.set(k, rem - 1);
          continue;
        }
      }
      fresh.push(item);
    }

    if (latestAt > lastSignalMaxAt) {
      lastSignalMaxAt = latestAt;
      lastSignalCountsAtMax = countsAtLatest;
    } else if (latestAt === lastSignalMaxAt) {
      lastSignalCountsAtMax = countsAtLatest;
    }

    let newRobotBeats = 0;
    for (const item of fresh) {
      const beats = Math.max(1, Math.floor(item.beats));
      if (item.app === activeRobotApp || item.app === CFG.robotApp || item.kind === "agent") {
        lastRobotAt = Math.max(lastRobotAt || 0, item.at);
        newRobotBeats += beats;
        // Hit once for every real hit the robot makes
        for (let i = 0; i < beats; i++) robotHitQueue.push(item.at);
      } else if (item.app === CFG.ourApp && !isOwnRecentFlush(item)) {
        spawnCrowdHit(item.at + beats * 31, beats);
      }
    }

    if (robotHitQueue.length > 0) startLoop();
    return newRobotBeats;
  }

  async function pollNow(resetSignalBaseline = false) {
    if (pollInFlight) return;
    if (document.visibilityState !== "visible") return;
    const nowMs = CFG.now();
    if (!resetSignalBaseline && lastPollMs && nowMs - lastPollMs < POLL_MS - 100) return;

    pollInFlight = true;
    lastPollMs = nowMs;
    try {
      const [leagueRes, signalRes] = await Promise.all([
        CFG.fetch(CFG.leagueUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null),
        CFG.fetch(CFG.signalUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      ]);

      let anyOk = false;
      let queuedFromSignal = 0;
      if (signalRes) {
        anyOk = true;
        queuedFromSignal = ingestSignal(signalRes, resetSignalBaseline);
      }

      if (leagueRes) {
        anyOk = true;
        hasLeagueData = true;
        const s = pickStandings(leagueRes);
        if (s.robotLastAt && (!lastRobotAt || s.robotLastAt > lastRobotAt)) {
          lastRobotAt = s.robotLastAt;
        }
        const prevRobot = serverRobot;
        serverRobot = s.robot;

        if (displayedRobot === null || resetSignalBaseline) {
          displayedRobot = Math.max(0, s.robot - robotHitQueue.length);
        } else {
          // If league jumped and signal didn't deliver it yet, queue the exact delta (capped on catch-up)
          const leagueDelta = Math.max(0, s.robot - (prevRobot ?? s.robot));
          if (leagueDelta > 0 && queuedFromSignal === 0 && !signalRes) {
            const strikes = Math.min(leagueDelta, 12);
            for (let i = 0; i < strikes; i++) robotHitQueue.push(nowMs);
            displayedRobot = Math.max(displayedRobot, s.robot - strikes);
            startLoop();
          } else if (robotHitQueue.length === 0) {
            displayedRobot = s.robot;
          }
        }

        // Never jump backwards while our own recent flush is still inside /league's 15s cache
        peopleFloor = peopleFloor === null ? s.people : Math.max(peopleFloor, s.people);
        if (s.robot > 0 && robotClapping) {
          // Once the robot scores in the new week, it gets back behind its drum
          robotClapping = false;
        }
      }

      online = anyOk;
      updateLeadAndScores();
      draw(nowSec());
    } finally {
      pollInFlight = false;
    }
  }

  function schedulePoll(delayMs = POLL_MS) {
    stopPolling();
    if (document.visibilityState !== "visible") return;
    pollTimer = setTimeout(async () => {
      pollTimer = 0;
      if (document.visibilityState !== "visible") return;
      await pollNow(false);
      schedulePoll(POLL_MS);
    }, Math.max(0, delayMs));
  }

  function stopPolling() {
    if (pollTimer) {
      clearTimeout(pollTimer);
      pollTimer = 0;
    }
  }

  // ---- animation loop ----
  function startLoop() {
    if (rafId) return;
    lastFrameSec = nowSec();
    rafId = requestAnimationFrame(tick);
  }

  function tick() {
    rafId = 0;
    const t = nowSec();
    const dt = clamp(t - lastFrameSec, 0.004, 0.06);
    lastFrameSec = t;
    const nowMs = CFG.now();

    // process real robot hits at steady mechanical cadence (~230ms per hit)
    if (robotHitQueue.length > 0 && nowMs - lastRobotStrikeMs >= 230) {
      robotHitQueue.shift();
      lastRobotStrikeMs = nowMs;
      triggerRobotStrike();
    }

    // robot clap beat sound (only when user opted into "Hear the room")
    if (robotClapping && !still) {
      const beat = Math.floor(t * 2.2);
      if (beat !== lastClapBeat) {
        lastClapBeat = beat;
        playRobotClap();
      }
    }

    if (still) {
      userHit = 0;
      robotHit = 0;
      userRings = nowMs < userFlashUntil ? userRings.slice(-2) : [];
      robotRings = [];
    } else {
      userHit = Math.max(0, userHit - dt * 5.2);
      robotHit = Math.max(0, robotHit - dt * 4.8);
      for (const r of userRings) r.p += dt * (r.outer ? 2.1 : 3.2);
      userRings = userRings.filter((r) => r.p < 1);
      for (const r of robotRings) r.p += dt * 2.2;
      robotRings = robotRings.filter((r) => r.p < 1);
    }

    for (let i = crowd.length - 1; i >= 0; i--) {
      crowd[i].pulse = still ? 0 : Math.max(0, crowd[i].pulse - dt * 2.2);
      if (t - crowd[i].lastHit > 46) crowd.splice(i, 1);
    }

    draw(t);

    const needsMore =
      robotHitQueue.length > 0 ||
      (robotClapping && !still) ||
      t < frontRowClapUntil ||
      userHit > 0 ||
      robotHit > 0 ||
      userRings.length > 0 ||
      robotRings.length > 0 ||
      crowd.length > 0 ||
      nowMs < userFlashUntil ||
      nowMs < robotFlashUntil;

    if (needsMore && document.visibilityState === "visible") {
      rafId = requestAnimationFrame(tick);
    }
  }

  // ---- input handlers (instant on press, multi-touch two thumbs, zero key repeat) ----
  function pointerToCanvas(e) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return [null, null];
    const lay = getLayout();
    const x = ((e.clientX - rect.left) / rect.width) * lay.W;
    const y = ((e.clientY - rect.top) / rect.height) * lay.H;
    return [x, y];
  }

  padBtn.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (activePointers.has(e.pointerId)) return;
    e.preventDefault();
    activePointers.add(e.pointerId);
    lastDirectInputMs = performance.now();
    const [cx, cy] = pointerToCanvas(e);
    registerHit(cx, cy);
  });

  const releasePointer = (e) => {
    activePointers.delete(e.pointerId);
  };
  padBtn.addEventListener("pointerup", releasePointer);
  padBtn.addEventListener("pointercancel", releasePointer);
  window.addEventListener("pointerup", releasePointer);
  window.addEventListener("pointercancel", releasePointer);

  // Assistive-tech fallback click ONLY when not already handled by pointerdown or keydown
  padBtn.addEventListener("click", (e) => {
    if (performance.now() - lastDirectInputMs < 400) return;
    e.preventDefault();
    registerHit(null, null);
  });

  // Keyboard: one press = one hit, strict no-repeat (e.repeat + heldKeys Set)
  const DRUM_KEYS = new Set(["Space", "KeyF", "KeyJ", "KeyD", "KeyK"]);
  const LEFT_KEYS = new Set(["KeyF", "KeyD"]);
  const RIGHT_KEYS = new Set(["KeyJ", "KeyK"]);

  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const onPad = document.activeElement === padBtn;
    const isEnterOnPad = onPad && e.code === "Enter";
    if (!DRUM_KEYS.has(e.code) && !isEnterOnPad) return;

    // Don't hijack Space when focused on a control button or link
    const tag = document.activeElement && document.activeElement.tagName;
    if (!onPad && (tag === "BUTTON" || tag === "A" || tag === "INPUT" || tag === "TEXTAREA")) {
      if (e.code === "Space") return;
    }

    e.preventDefault();
    if (e.repeat || heldKeys.has(e.code)) return;
    heldKeys.add(e.code);
    lastDirectInputMs = performance.now();

    const lay = getLayout();
    const d = lay.userDrum;
    let offset = 0;
    if (LEFT_KEYS.has(e.code)) offset = -0.34;
    else if (RIGHT_KEYS.has(e.code)) offset = 0.34;
    else {
      keyAlternator = 1 - keyAlternator;
      offset = keyAlternator ? 0.16 : -0.16;
    }
    registerHit(d.cx + d.rx * offset, d.cy + (keyAlternator ? -4 : 4));
  });

  window.addEventListener("keyup", (e) => {
    heldKeys.delete(e.code);
  });

  window.addEventListener("blur", () => {
    heldKeys.clear();
    activePointers.clear();
  });

  // ---- controls: room sound, mute, hold still ----
  function syncKnobs() {
    if (btnRoom) {
      btnRoom.setAttribute("aria-pressed", String(roomSound));
      btnRoom.textContent = roomSound ? "Room sound: on" : "Hear the room";
    }
    if (btnMute) {
      btnMute.setAttribute("aria-pressed", String(muted));
      btnMute.textContent = muted ? "Muted" : "Mute";
    }
    if (btnStill) {
      btnStill.setAttribute("aria-pressed", String(still));
      btnStill.textContent = still ? "Holding still" : "Hold still";
    }
  }

  if (btnRoom) {
    btnRoom.addEventListener("click", () => {
      roomSound = !roomSound;
      if (roomSound && muted) muted = false;
      if (roomSound) ensureAudio();
      syncKnobs();
      announce(roomSound ? "Room sound on. You will hear the robot and others." : "Only your own drum makes a sound.");
    });
  }

  if (btnMute) {
    btnMute.addEventListener("click", () => {
      muted = !muted;
      syncKnobs();
      announce(muted ? "Sound muted." : "Sound on.");
    });
  }

  if (btnStill) {
    btnStill.addEventListener("click", () => {
      still = !still;
      syncKnobs();
      draw(nowSec());
      announce(still ? "Holding still." : "Motion on.");
    });
  }

  if (calmMedia && typeof calmMedia.addEventListener === "function") {
    calmMedia.addEventListener("change", (e) => {
      still = !!e.matches;
      syncKnobs();
      draw(nowSec());
    });
  }

  // ---- visibility & lifecycle (stop polling when hidden, flush pending hits) ----
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      stopPolling();
      flush();
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    } else {
      updateClock();
      const elapsed = CFG.now() - lastPollMs;
      if (elapsed >= POLL_MS) {
        // Reset signal baseline after returning from background so we don't replay stale offline bursts
        pollNow(true).then(() => schedulePoll(POLL_MS));
      } else {
        schedulePoll(POLL_MS - elapsed);
      }
      draw(nowSec());
      if (robotClapping && !still) startLoop();
    }
  });

  window.addEventListener("pagehide", () => {
    stopPolling();
    flush();
  });

  window.addEventListener("resize", () => {
    draw(nowSec());
  });

  // ---- boot ----
  if (hasTapped) padBtn.classList.add("has-tapped");
  syncKnobs();
  updateClock();
  updateLeadAndScores();
  draw(nowSec());

  setInterval(() => {
    if (document.visibilityState === "visible") {
      updateClock();
      updateStatusLine();
    }
  }, 1000);

  if (document.visibilityState === "visible") {
    pollNow(true).then(() => schedulePoll(POLL_MS));
    checkPrevWeekWinner(week.prevStartDate);
  }
})();
