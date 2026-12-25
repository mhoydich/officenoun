// Page controller, clock sync, Web Audio synthesizer, and setup UI for DUCKS IN A ROW.
// Zero cookies, zero tracking, zero external services. Works offline once loaded. CC0.
(() => {
  "use strict";

  const SHOW = window.DUCKS_SHOW;
  const QR = window.DUCKS_QR;
  const $ = (id) => document.getElementById(id);
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

  // ---- URL parameters -------------------------------------------------------------------------------
  const params = new URLSearchParams(location.search);
  const clampInt = (v, lo, hi) => {
    const n = parseInt(v, 10);
    return Number.isFinite(n) && n >= lo && n <= hi ? n : null;
  };
  const paramOf = clampInt(params.get("of"), 2, 6);
  const paramPhone = paramOf ? clampInt(params.get("phone"), 1, paramOf) : null;
  const isNewYearPreview = params.get("newyear") === "1";
  const autoRun = params.get("go") === "1" || params.get("run") === "1";
  const fixedMsParam = params.get("ms") ? Number(params.get("ms")) : null;
  const fixedMs = Number.isFinite(fixedMsParam) ? fixedMsParam : null;

  // ---- THE CLOCK ------------------------------------------------------------------------------------
  // One function, now(). Phone's clock + server correction (only if off by >200ms) + 20ms user nudge.
  let serverCorrection = 0;
  let nudgeMs = 0;
  let clockStatus = "phone clock";

  function now() {
    if (fixedMs !== null) return fixedMs + nudgeMs;
    return Date.now() + serverCorrection + nudgeMs;
  }
  window.now = now;

  // Maps real now() into a synchronized New Year's Eve preview (15s countdown -> 30s of 2027)
  // so multiple phones opened with ?newyear=1 hit midnight together.
  function showMs() {
    const t = now();
    if (!isNewYearPreview || fixedMs !== null) return t;
    const cycle = (((t / 1000) % 45) + 45) % 45;
    const base = new Date(2026, 11, 31, 23, 59, 45, 0).getTime();
    return base + cycle * 1000;
  }

  // Ask our own server for the Date header a few times without caching, catching the exact moment
  // the whole second changes. Only apply correction if phone is out by more than ~200 ms.
  async function syncClock() {
    if (fixedMs !== null || location.protocol === "file:" || !navigator.onLine) return;
    const urlBase = location.pathname || "/";
    const probe = async (i) => {
      const a = Date.now();
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 1400);
      try {
        const res = await fetch(`${urlBase}?clock=${a}-${i}`, {
          method: "HEAD",
          cache: "no-store",
          signal: ctrl.signal
        });
        const b = Date.now();
        const rtt = b - a;
        const dateStr = res.headers.get("date");
        const parsed = dateStr ? Date.parse(dateStr) : NaN;
        if (!Number.isFinite(parsed) || rtt > 900) return null;
        const age = (Number(res.headers.get("age")) || 0) * 1000;
        const s = parsed + age;
        return { a, b, mid: (a + b) / 2, rtt, s };
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
      }
    };

    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const samples = [];
    let bestEdge = null;
    let prev = null;

    // Catch the second boundary (up to 16 fast probes ~85ms apart -> max ~1.6s)
    for (let i = 0; i < 16; i++) {
      const p = await probe(i);
      if (p) {
        samples.push(p);
        if (prev && p.s === prev.s + 1000) {
          const gap = p.mid - prev.mid;
          if (gap < 280) {
            const est = p.s - (prev.mid + p.mid) / 2;
            const width = gap + (prev.rtt + p.rtt) / 2;
            if (!bestEdge || width < bestEdge.width) bestEdge = { est, width };
            // Once we've caught a crisp second tick, do one quick extra probe and finish
            if (width < 220) break;
          }
        }
        prev = p;
      } else if (i === 0) {
        // Offline or server doesn't expose Date; trust the phone immediately
        return;
      }
      await wait(85);
    }

    if (samples.length < 2) return;

    // Tighten exact interval bounds across all valid probes:
    // Each probe asserts: s <= t_srv + offset < s + 1000 with a <= t_srv <= b
    let lo = -Infinity;
    let hi = Infinity;
    for (const p of samples) {
      lo = Math.max(lo, p.s - p.b);
      hi = Math.min(hi, p.s + 1000 - p.a);
    }

    let offset = null;
    if (lo <= hi && hi - lo < 420) {
      offset = (lo + hi) / 2;
    } else if (bestEdge) {
      offset = bestEdge.est;
    }

    if (offset === null || !Number.isFinite(offset)) return;
    if (Math.abs(offset) > 200) {
      serverCorrection = Math.round(offset);
      clockStatus = `synced (${serverCorrection > 0 ? "+" : ""}${serverCorrection} ms)`;
    } else {
      serverCorrection = 0;
      clockStatus = "clock matched";
    }
    updateHudText();
  }

  // ---- WEB AUDIO SYNTHESIZER (100% derived from now(), zero accumulation) ---------------------------
  let audio = null;
  let soundWanted = false;
  const playedKeys = new Set();
  let lastPruneMin = -1;

  function createNoiseBuffer(ctx) {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let seed = 1357911;
    let lp = 0;
    for (let i = 0; i < len; i++) {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const white = (seed / 4294967296) * 2 - 1;
      lp = lp * 0.84 + white * 0.34;
      data[i] = lp;
    }
    return buf;
  }

  function ensureAudio() {
    if (!audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.85;
      master.connect(ctx.destination);

      // Gentle outdoor early-reflection bus for the morning bird song
      const airIn = ctx.createGain();
      const d1 = ctx.createDelay(0.3);
      const d2 = ctx.createDelay(0.3);
      const g1 = ctx.createGain();
      const g2 = ctx.createGain();
      const lp = ctx.createBiquadFilter();
      d1.delayTime.value = 0.068;
      d2.delayTime.value = 0.142;
      g1.gain.value = 0.16;
      g2.gain.value = 0.08;
      lp.type = "lowpass";
      lp.frequency.value = 3400;
      airIn.connect(d1).connect(g1).connect(lp);
      airIn.connect(d2).connect(g2).connect(lp);
      lp.connect(master);

      audio = { ctx, master, airIn, noise: createNoiseBuffer(ctx) };
    }
    if (audio.ctx.state === "suspended") audio.ctx.resume().catch(() => {});
    return audio;
  }

  function panNode(ctx, pan) {
    if (typeof ctx.createStereoPanner === "function" && pan !== 0) {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(pan, -0.85, 0.85);
      p.connect(audio.master);
      return p;
    }
    return audio.master;
  }

  function playQuack(when, isMother, id, pan) {
    if (!audio) return;
    const { ctx } = audio;
    const dest = panNode(ctx, pan);
    const dur = isMother ? 0.16 : 0.105;

    const osc = ctx.createOscillator();
    osc.type = isMother ? "sawtooth" : "triangle";
    const base = isMother ? 335 : 730 + (id % 5) * 48;
    osc.frequency.setValueAtTime(base * 0.92, when);
    osc.frequency.exponentialRampToValueAtTime(base * 1.24, when + dur * 0.34);
    osc.frequency.exponentialRampToValueAtTime(base * 0.82, when + dur);

    // Two nasal formant bandpass filters for an unmistakable, gentle duck quack
    const f1 = ctx.createBiquadFilter();
    f1.type = "bandpass";
    f1.frequency.setValueAtTime(isMother ? 920 : 1680 + (id % 5) * 90, when);
    f1.frequency.exponentialRampToValueAtTime(isMother ? 1180 : 1960, when + dur * 0.4);
    f1.Q.value = isMother ? 3.2 : 2.6;

    const f2 = ctx.createBiquadFilter();
    f2.type = "lowpass";
    f2.frequency.value = isMother ? 2100 : 3400;

    const env = ctx.createGain();
    const peak = isMother ? 0.24 : 0.16;
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(peak, when + 0.012);
    env.gain.exponentialRampToValueAtTime(peak * 0.72, when + dur * 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(f1).connect(f2).connect(env).connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.02);

    // Late duckling (id 5) gives a tiny second startled peep!
    if (id === 5) {
      const w2 = when + 0.125;
      const o2 = ctx.createOscillator();
      o2.type = "triangle";
      o2.frequency.setValueAtTime(920, w2);
      o2.frequency.exponentialRampToValueAtTime(1180, w2 + 0.05);
      o2.frequency.exponentialRampToValueAtTime(840, w2 + 0.095);
      const pFilter = ctx.createBiquadFilter();
      pFilter.type = "bandpass";
      pFilter.frequency.value = 1950;
      pFilter.Q.value = 2.4;
      const e2 = ctx.createGain();
      e2.gain.setValueAtTime(0.0001, w2);
      e2.gain.linearRampToValueAtTime(0.16, w2 + 0.01);
      e2.gain.exponentialRampToValueAtTime(0.0001, w2 + 0.1);
      o2.connect(pFilter).connect(e2).connect(dest);
      o2.start(w2);
      o2.stop(w2 + 0.11);
    }
  }

  function playBirdNote(when, note, pan) {
    if (!audio) return;
    const { ctx, airIn } = audio;
    const dest = panNode(ctx, pan);
    const dur = Math.max(0.06, note.t1 - note.t0);

    // Pure syrinx fundamental
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(note.f0, when);
    const midF = (note.f0 + note.f1) * 0.52;
    osc.frequency.exponentialRampToValueAtTime(midF, when + dur * 0.45);
    osc.frequency.exponentialRampToValueAtTime(note.f1, when + dur);

    // Soft 2nd harmonic for lifelike natural warmth
    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(note.f0 * 2, when);
    osc2.frequency.exponentialRampToValueAtTime(midF * 2, when + dur * 0.45);
    osc2.frequency.exponentialRampToValueAtTime(note.f1 * 2, when + dur);

    // Natural warble / vibrato on longer notes
    if (note.vibHz > 0 && note.vibDepth > 0) {
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const lfoGain2 = ctx.createGain();
      lfo.type = "sine";
      lfo.frequency.value = note.vibHz;
      lfoGain.gain.setValueAtTime(0, when);
      lfoGain.gain.linearRampToValueAtTime(note.vibDepth, when + Math.min(0.08, dur * 0.3));
      lfoGain2.gain.value = note.vibDepth * 2;
      lfo.connect(lfoGain).connect(osc.frequency);
      lfo.connect(lfoGain2).connect(osc2.frequency);
      lfo.start(when);
      lfo.stop(when + dur + 0.04);
    }

    const g1 = ctx.createGain();
    const g2 = ctx.createGain();
    const peak = 0.16 * (note.amp || 1);
    g1.gain.setValueAtTime(0.0001, when);
    g1.gain.linearRampToValueAtTime(peak, when + Math.min(0.018, dur * 0.2));
    g1.gain.setValueAtTime(peak * 0.88, when + dur * 0.72);
    g1.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.025);

    g2.gain.setValueAtTime(0.0001, when);
    g2.gain.linearRampToValueAtTime(peak * 0.11, when + 0.016);
    g2.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    // Tiny airy breath onset
    const breath = ctx.createBufferSource();
    breath.buffer = audio.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = note.f0;
    bp.Q.value = 6;
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, when);
    bg.gain.linearRampToValueAtTime(0.028 * (note.amp || 1), when + 0.008);
    bg.gain.exponentialRampToValueAtTime(0.0001, when + 0.032);
    breath.connect(bp).connect(bg).connect(dest);
    breath.start(when, (note.t0 * 1.37) % 1.4, 0.04);

    osc.connect(g1);
    osc2.connect(g2);
    g1.connect(dest);
    g1.connect(airIn);
    g2.connect(dest);

    osc.start(when);
    osc2.start(when);
    osc.stop(when + dur + 0.04);
    osc2.stop(when + dur + 0.04);
  }

  function playHoof(when, vol, pitchHz, pan) {
    if (!audio || vol < 0.015) return;
    const { ctx } = audio;
    const dest = panNode(ctx, pan);

    const s = ctx.createBufferSource();
    s.buffer = audio.noise;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 320 + pitchHz * 3;
    const e = ctx.createGain();
    e.gain.setValueAtTime(0.0001, when);
    e.gain.linearRampToValueAtTime(vol * 0.36, when + 0.004);
    e.gain.exponentialRampToValueAtTime(0.0004, when + 0.075);
    s.connect(f).connect(e).connect(dest);
    s.start(when, (when * 7.3) % 1.6, 0.09);

    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(pitchHz, when);
    o.frequency.exponentialRampToValueAtTime(pitchHz * 0.54, when + 0.068);
    const q = ctx.createGain();
    q.gain.setValueAtTime(vol * 0.22, when);
    q.gain.exponentialRampToValueAtTime(0.0004, when + 0.08);
    o.connect(q).connect(dest);
    o.start(when);
    o.stop(when + 0.09);
  }

  function playChime(when, freq, dur, vol) {
    if (!audio) return;
    const { ctx, master, airIn } = audio;
    const o = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o.type = "sine";
    o2.type = "triangle";
    o.frequency.value = freq;
    o2.frequency.value = freq * 2;
    const g = ctx.createGain();
    const g2 = ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.linearRampToValueAtTime(vol, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0002, when + dur);
    g2.gain.setValueAtTime(0.0001, when);
    g2.gain.linearRampToValueAtTime(vol * 0.14, when + 0.006);
    g2.gain.exponentialRampToValueAtTime(0.0002, when + dur * 0.45);
    o.connect(g).connect(master);
    g.connect(airIn);
    o2.connect(g2).connect(master);
    o.start(when);
    o2.start(when);
    o.stop(when + dur + 0.05);
    o2.stop(when + dur + 0.05);
  }

  function scheduleAudio() {
    if (!soundWanted || !audio || audio.ctx.state !== "running" || still) return;

    const ms = showMs();
    const minuteIndex = Math.floor(ms / 60000);
    const t = (((ms % 60000) + 60000) % 60000) / 1000;
    const actxNow = audio.ctx.currentTime;
    const look = 0.14;

    if (minuteIndex !== lastPruneMin) {
      playedKeys.clear();
      lastPruneMin = minuteIndex;
    }

    const soloMode = !running;
    const of = soloMode ? 3 : state.of;
    const phone = soloMode ? null : state.phone; // null = hear all 3 panned in solo demo

    const panForU = (u) => (soloMode ? clamp(((u / of) - 0.5) * 1.5, -0.8, 0.8) : 0);

    // New Year's Eve audio
    const ny = SHOW.newYearState(ms);
    if (ny) {
      if (ny.mode === "countdown" && ny.num <= 10) {
        const key = `ny:tick:${ny.num}`;
        if (!playedKeys.has(key) && ny.frac < 0.15) {
          playedKeys.add(key);
          playChime(actxNow + 0.01, ny.num <= 3 ? 880 : 660, 0.32, 0.16);
        }
      } else if (ny.mode === "celebrate" && ny.elapsed < 1.2) {
        const key = `ny:mid:${ny.year}`;
        if (!playedKeys.has(key)) {
          playedKeys.add(key);
          const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
          notes.forEach((f, idx) => playChime(actxNow + 0.02 + idx * 0.11, f, 2.2, 0.16));
        }
      }
      return;
    }

    // Act 1 (:00 - :26): One small quack per duck on whichever phone it's on
    if (t < 26.2) {
      const ducks = SHOW.ducksAt(t, minuteIndex, of);
      for (const d of ducks) {
        const dt = d.quackT - t;
        if (dt >= -0.02 && dt <= look) {
          const ownerPhone = clamp(Math.floor(d.quackU) + 1, 1, of);
          if (!soloMode && ownerPhone !== phone) continue;
          const key = `q:${minuteIndex}:${d.id}`;
          if (playedKeys.has(key)) continue;
          playedKeys.add(key);
          playQuack(actxNow + Math.max(0.005, dt), d.isMother, d.id, panForU(d.quackU));
        }
      }
    }

    // Act 2 (:28 - :42): The bird sings ONLY on the phone it landed on; everyone else goes quiet
    if (t >= 31.8 && t <= 38.0) {
      const info = SHOW.birdInfo(minuteIndex, of);
      if (soloMode || info.landPhone === phone) {
        const pan = panForU(info.landU);
        info.notes.forEach((note, idx) => {
          const dt = note.t0 - t;
          if (dt >= -0.02 && dt <= look) {
            const key = `b:${minuteIndex}:${idx}`;
            if (playedKeys.has(key)) return;
            playedKeys.add(key);
            playBirdNote(actxNow + Math.max(0.005, dt), note, pan);
          }
        });
      }
    }

    // Act 3 (:44 - :58): Hooves pass smoothly from phone to phone
    if (t >= 43.8 && t <= 58.6) {
      const horses = SHOW.horsesAt(t, minuteIndex, of);
      const beatFracs = [0.0, 0.27, 0.54];
      for (const hr of horses) {
        const rate = 2.25 + (hr.k % 2) * 0.14;
        const strideDur = 1 / rate;
        const minStride = Math.max(0, Math.floor(hr.localT * rate) - 1);
        const maxStride = Math.ceil((hr.localT + look) * rate) + 1;

        for (let s = minStride; s <= maxStride; s++) {
          for (let b = 0; b < 3; b++) {
            const beatLocalT = (s + beatFracs[b]) * strideDur;
            const dt = beatLocalT - hr.localT;
            if (dt < -0.015 || dt > look) continue;
            const key = `h:${minuteIndex}:${hr.k}:${s}:${b}`;
            if (playedKeys.has(key)) continue;

            // Horse center position at that beat (nose minus ~0.36 phone-widths)
            const startU = -0.06, endU = of + 0.92, span = endU - startU;
            const prog = beatLocalT / 10.6;
            if (prog < -0.05 || prog > 1.05) continue;
            const u = startU + (prog + Math.sin(prog * Math.PI * 2 + hr.k * 1.4) * 0.015) * span - 0.36;

            let vol = 0;
            if (soloMode) {
              vol = u >= -0.15 && u <= of + 0.15 ? 0.52 : 0;
            } else {
              const center = phone - 0.5;
              const dist = Math.abs(u - center);
              if (dist < 0.85) {
                vol = Math.pow(Math.cos((dist / 0.85) * (Math.PI / 2)), 1.25) * 0.72;
              }
            }
            if (vol < 0.02) continue;
            playedKeys.add(key);
            const pitch = 68 + hr.k * 9 + (b === 2 ? 10 : 0);
            playHoof(actxNow + Math.max(0.005, dt), vol * (b === 2 ? 1.0 : 0.72), pitch, panForU(u));
          }
        }
      }
    }
  }

  // ---- WAKE LOCK ------------------------------------------------------------------------------------
  let wakeLock = null;
  async function requestWakeLock() {
    if (!("wakeLock" in navigator) || document.hidden || !running) return;
    try {
      wakeLock = await navigator.wakeLock.request("screen");
      wakeLock.addEventListener("release", () => { wakeLock = null; });
    } catch {
      // Phone or browser doesn't allow Wake Lock — fail quietly
    }
  }
  function releaseWakeLock() {
    if (wakeLock) {
      wakeLock.release().catch(() => {});
      wakeLock = null;
    }
  }

  // ---- UI STATE & SETUP FLOW ------------------------------------------------------------------------
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let still = reducedMotion.matches;
  let running = false;
  let hudTimer = null;

  const state = {
    of: paramOf,
    phone: paramPhone
  };

  const setupEl = $("setup");
  const stageEl = $("stage-shell");
  const stageCanvas = $("stage");
  const stageCtx = stageCanvas.getContext("2d");
  const hudEl = $("hud");

  const soloCanvases = [
    $("solo-1"),
    $("solo-2"),
    $("solo-3")
  ];
  const soloCtxs = soloCanvases.map((c) => c.getContext("2d"));

  function shareUrl(of) {
    const u = new URL(location.href);
    u.search = `?of=${of}`;
    u.hash = "";
    return u.href;
  }

  function shortDisplayUrl(of) {
    if (location.hostname === "officenoun.xyz" || location.hostname === "www.officenoun.xyz") {
      return `officenoun.xyz/ducks/?of=${of}`;
    }
    const cleanPath = location.pathname.replace(/index\.html$/, "");
    return `${location.host}${cleanPath}?of=${of}`;
  }

  function syncUrl() {
    if (fixedMs !== null) return;
    try {
      const u = new URL(location.href);
      u.search = "";
      if (state.of) u.searchParams.set("of", String(state.of));
      if (state.phone) u.searchParams.set("phone", String(state.phone));
      if (isNewYearPreview) u.searchParams.set("newyear", "1");
      history.replaceState(null, "", u.pathname + u.search);
    } catch {}
  }

  function renderSetup() {
    // Highlight selected count (2..6)
    document.querySelectorAll("[data-of]").forEach((btn) => {
      const val = Number(btn.dataset.of);
      const active = val === state.of;
      btn.setAttribute("aria-pressed", String(active));
      btn.classList.toggle("active", active);
    });

    const stepWhich = $("step-which");
    const whichButtons = $("which-buttons");
    const stepReady = $("step-ready");
    const stepCount = $("step-count");

    // If someone arrived via QR (?of=4), keep count tucked cleanly as a small changeable header
    // and highlight "Which one is this?" right away.
    stepCount.classList.toggle("joined", Boolean(paramOf && state.of === paramOf && !state.phone));

    if (!state.of) {
      stepWhich.hidden = true;
      stepReady.hidden = true;
      return;
    }

    stepWhich.hidden = false;
    $("which-sub").textContent = `${state.of} phones side by side · left is 1, right is ${state.of}`;
    whichButtons.replaceChildren();
    for (let i = 1; i <= state.of; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "big-btn" + (state.phone === i ? " active" : "");
      btn.textContent = String(i);
      btn.setAttribute("aria-pressed", String(state.phone === i));
      btn.setAttribute("aria-label", `Phone ${i} of ${state.of}`);
      btn.addEventListener("click", () => {
        state.phone = i;
        syncUrl();
        renderSetup();
      });
      whichButtons.appendChild(btn);
    }

    // Show QR + Go once phone is chosen (or show QR immediately if user wants to share first)
    if (state.phone) {
      stepReady.hidden = false;
      $("ready-title").textContent = `Phone ${state.phone} of ${state.of}`;
      const url = shareUrl(state.of);
      $("short-link").textContent = shortDisplayUrl(state.of);
      $("short-link").href = url;
      QR.render($("qr-canvas"), url);
    } else {
      stepReady.hidden = true;
    }
  }

  function updateHudText() {
    if (state.of && state.phone) {
      $("hud-slot").textContent = `Phone ${state.phone} of ${state.of}`;
    }
    const sign = nudgeMs > 0 ? "+" : "";
    $("hud-nudge").textContent = `${sign}${nudgeMs} ms`;
    $("hud-clock").textContent = clockStatus;
    $("hud-sound").textContent = soundWanted ? "Sound on" : "Muted";
    $("hud-sound").setAttribute("aria-pressed", String(soundWanted));
    $("hud-still").textContent = still ? "Held still" : "Hold still";
    $("hud-still").setAttribute("aria-pressed", String(still));
    $("solo-sound").textContent = soundWanted ? "Sound on" : "Sound off";
    $("solo-sound").setAttribute("aria-pressed", String(soundWanted));
    $("solo-still").textContent = still ? "Held still" : "Hold still";
    $("solo-still").setAttribute("aria-pressed", String(still));
  }

  function showHud(autoHide = true) {
    hudEl.hidden = false;
    updateHudText();
    clearTimeout(hudTimer);
    if (autoHide) {
      hudTimer = setTimeout(() => { hudEl.hidden = true; }, 7000);
    }
  }

  function hideHud() {
    clearTimeout(hudTimer);
    hudEl.hidden = true;
  }

  function enterStage(unlockSound) {
    if (!state.of || !state.phone) return;
    running = true;
    setupEl.hidden = true;
    stageEl.hidden = false;
    hideHud();
    document.body.classList.add("in-stage");
    if (unlockSound) {
      soundWanted = true;
      ensureAudio();
    }
    requestWakeLock();
    sizeStage();
    paintStage();
    updateHudText();
  }

  function leaveStage() {
    running = false;
    hideHud();
    stageEl.hidden = true;
    setupEl.hidden = false;
    document.body.classList.remove("in-stage");
    releaseWakeLock();
    renderSetup();
    paintSolo();
  }

  // ---- CANVAS SIZING & RENDER LOOP ------------------------------------------------------------------
  let stageW = 390;
  let stageH = 844;

  function sizeStage() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    stageW = Math.max(320, Math.round(window.innerWidth));
    stageH = Math.max(240, Math.round(window.innerHeight));
    const pw = Math.round(stageW * dpr);
    const ph = Math.round(stageH * dpr);
    if (stageCanvas.width !== pw || stageCanvas.height !== ph) {
      stageCanvas.width = pw;
      stageCanvas.height = ph;
    }
    stageCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  // ---- #just-now SKY BANNER FEED (optional ES module news.js) ---------------------------------------
  let newsFeed = null;
  function bindNewsFeed() {
    if (newsFeed || !window.DUCKS_NEWS) return;
    newsFeed = window.DUCKS_NEWS.createNewsFeed({
      nowFn: showMs,
      onUpdate: () => {
        if (running) paintStage();
        else paintSolo();
      }
    });
  }
  window.addEventListener("ducks:news-ready", bindNewsFeed);

  function bannerFor(ms) {
    return newsFeed ? newsFeed.getBanner(ms) : null;
  }

  function paintStage() {
    if (!running) return;
    const ms = showMs();
    window.draw(stageCtx, ms, state.phone, state.of, stageW, stageH, { still, banner: bannerFor(ms) });
  }

  // Solo preview renders three real miniature phones (virtual 390x680 CSS px each) side by side
  const SOLO_VIRTUAL_W = 390;
  const SOLO_VIRTUAL_H = 680;
  function paintSolo() {
    if (running) return;
    const ms = showMs();
    const banner = bannerFor(ms);
    for (let i = 0; i < 3; i++) {
      const c = soloCanvases[i];
      const ctx = soloCtxs[i];
      const scale = c.width / SOLO_VIRTUAL_W;
      ctx.setTransform(scale, 0, 0, c.height / SOLO_VIRTUAL_H, 0, 0);
      window.draw(ctx, ms, i + 1, 3, SOLO_VIRTUAL_W, SOLO_VIRTUAL_H, { still, banner });
    }
  }

  let lastStillMin = -1;
  function loop() {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    if (still) {
      const m = Math.floor(showMs() / 15000);
      if (m !== lastStillMin) {
        lastStillMin = m;
        if (running) paintStage();
        else paintSolo();
      }
      return;
    }
    if (running) paintStage();
    else paintSolo();
  }

  // ---- EVENT WIRING ---------------------------------------------------------------------------------
  document.querySelectorAll("[data-of]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextOf = Number(btn.dataset.of);
      state.of = nextOf;
      if (state.phone && state.phone > nextOf) state.phone = null;
      syncUrl();
      renderSetup();
      // Gently scroll phone picker into view on small screens
      $("step-which").scrollIntoView({ behavior: still ? "auto" : "smooth", block: "nearest" });
    });
  });

  $("btn-go").addEventListener("click", () => {
    enterStage(true);
  });

  $("btn-copy").addEventListener("click", async () => {
    if (!state.of) return;
    const url = shareUrl(state.of);
    try {
      await navigator.clipboard.writeText(url);
      $("btn-copy").textContent = "Copied";
      setTimeout(() => { $("btn-copy").textContent = "Copy link"; }, 1800);
    } catch {
      $("btn-copy").textContent = "Select link above";
      setTimeout(() => { $("btn-copy").textContent = "Copy link"; }, 2000);
    }
  });

  // Tap stage canvas to toggle the tucked-away HUD
  stageCanvas.addEventListener("click", () => {
    if (hudEl.hidden) showHud(true);
    else hideHud();
  });

  $("hud-earlier").addEventListener("click", (e) => {
    e.stopPropagation();
    nudgeMs -= 20;
    showHud(true);
    if (still) paintStage();
  });

  $("hud-later").addEventListener("click", (e) => {
    e.stopPropagation();
    nudgeMs += 20;
    showHud(true);
    if (still) paintStage();
  });

  $("hud-sound").addEventListener("click", (e) => {
    e.stopPropagation();
    soundWanted = !soundWanted;
    if (soundWanted) ensureAudio();
    showHud(true);
  });

  $("hud-still").addEventListener("click", (e) => {
    e.stopPropagation();
    still = !still;
    lastStillMin = -1;
    showHud(true);
    paintStage();
  });

  $("hud-setup").addEventListener("click", (e) => {
    e.stopPropagation();
    leaveStage();
  });

  $("solo-sound").addEventListener("click", () => {
    soundWanted = !soundWanted;
    if (soundWanted) ensureAudio();
    updateHudText();
  });

  $("solo-still").addEventListener("click", () => {
    still = !still;
    lastStillMin = -1;
    updateHudText();
    paintSolo();
  });

  reducedMotion.addEventListener("change", () => {
    still = reducedMotion.matches;
    lastStillMin = -1;
    updateHudText();
    if (running) paintStage();
    else paintSolo();
  });

  window.addEventListener("resize", () => {
    if (running) {
      sizeStage();
      paintStage();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (audio) {
      if (document.hidden) audio.ctx.suspend().catch(() => {});
      else if (soundWanted) audio.ctx.resume().catch(() => {});
    }
    if (!document.hidden && running) requestWakeLock();
  });

  // ---- BOOT -----------------------------------------------------------------------------------------
  renderSetup();
  updateHudText();
  if (autoRun && state.of && state.phone) {
    enterStage(false);
  } else {
    paintSolo();
  }

  setInterval(scheduleAudio, 55);
  requestAnimationFrame(loop);
  syncClock();
  bindNewsFeed();

  // Offline support once loaded
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
})();
