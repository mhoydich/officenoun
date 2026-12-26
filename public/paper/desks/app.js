(function () {
  "use strict";

  var D = window.DESK_DATA;
  if (!D) return;

  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var soundOn = false;
  var audioCtx = null;

  // --- Subtle tactile Web Audio (silent until user clicks/toggles) ---
  function ensureAudio() {
    if (!soundOn) return null;
    if (!audioCtx) {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(function () {});
    }
    return audioCtx;
  }

  function playEraSound(decade, itemKey) {
    var ctx = ensureAudio();
    if (!ctx) return;
    var now = ctx.currentTime;
    try {
      if (itemKey === "typewriter" || (!itemKey && decade >= 1910 && decade <= 1970)) {
        // Crisp mechanical key clack
        var buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.035), ctx.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < data.length; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.005));
        }
        var src = ctx.createBufferSource();
        src.buffer = buf;
        var bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1850;
        bp.Q.value = 1.8;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.18, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        src.connect(bp).connect(g).connect(ctx.destination);
        src.start(now);
      } else if (itemKey === "telephone" || (!itemKey && decade >= 1950 && decade <= 1980)) {
        // Quiet brass bell ping
        var o1 = ctx.createOscillator();
        var o2 = ctx.createOscillator();
        var gn = ctx.createGain();
        o1.frequency.value = 920;
        o2.frequency.value = 1384;
        gn.gain.setValueAtTime(0.0001, now);
        gn.gain.linearRampToValueAtTime(0.06, now + 0.005);
        gn.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        o1.connect(gn);
        o2.connect(gn);
        gn.connect(ctx.destination);
        o1.start(now);
        o2.start(now);
        o1.stop(now + 0.17);
        o2.stop(now + 0.17);
      } else if (itemKey === "computer" || (!itemKey && decade >= 1990)) {
        // Soft plastic laptop key tap
        var o = ctx.createOscillator();
        var g2 = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(520, now);
        o.frequency.exponentialRampToValueAtTime(160, now + 0.028);
        g2.gain.setValueAtTime(0.08, now);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        o.connect(g2).connect(ctx.destination);
        o.start(now);
        o.stop(now + 0.032);
      } else {
        // Soft paper rustle / nib tick (1900s)
        var b2 = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.05), ctx.sampleRate);
        var d2 = b2.getChannelData(0);
        for (var j = 0; j < d2.length; j++) {
          d2[j] = (Math.random() * 2 - 1) * Math.exp(-j / (ctx.sampleRate * 0.015));
        }
        var s2 = ctx.createBufferSource();
        s2.buffer = b2;
        var hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 1400;
        var g3 = ctx.createGain();
        g3.gain.value = 0.09;
        s2.connect(hp).connect(g3).connect(ctx.destination);
        s2.start(now);
      }
    } catch (_) {}
  }

  var soundBtn = document.getElementById("sound-toggle");
  var soundLabel = document.getElementById("sound-label");
  if (soundBtn) {
    soundBtn.addEventListener("click", function () {
      soundOn = !soundOn;
      soundBtn.setAttribute("aria-pressed", String(soundOn));
      if (soundLabel) soundLabel.textContent = soundOn ? "Sound on" : "Sound off";
      if (soundOn) playEraSound(currentDecade, null);
    });
  }

  // --- Interactive Desk Canvas (1900 to 2020s) ---
  var canvas = document.getElementById("desk-canvas");
  var ctx2d = canvas ? canvas.getContext("2d") : null;
  var slider = document.getElementById("decade-slider");
  var playBtn = document.getElementById("play-timeline");
  var yearEl = document.getElementById("decade-year");
  var nEl = document.getElementById("decade-n");
  var capEl = document.getElementById("decade-caption");
  var meterList = document.getElementById("meter-list");

  var decades = D.decades; // [1900, 1910, ..., 2020]
  var currentPos = 0; // continuous index 0 .. decades.length - 1
  var targetPos = 0;
  var currentDecade = decades[0];
  var playing = false;
  var highlightKey = null;
  var rafId = null;
  var lastTime = 0;

  // Hand-drawn ink silhouettes on a single shared desk surface, positioned cleanly
  var DESK_OBJECTS = [
    { key: "ink", label: "Inkwell", x: 0.14, y: 0.60, kind: "gone" },
    { key: "paper_spike", label: "Paper spike", x: 0.23, y: 0.54, kind: "gone" },
    { key: "hat", label: "Hat", x: 0.85, y: 0.56, kind: "gone" },
    { key: "ashtray", label: "Ashtray", x: 0.72, y: 0.66, kind: "gone" },
    { key: "typewriter", label: "Typewriter", x: 0.44, y: 0.59, kind: "gone" },
    { key: "fan", label: "Desk fan", x: 0.88, y: 0.42, kind: "gone" },
    { key: "telephone", label: "Telephone", x: 0.25, y: 0.62, kind: "steady" },
    { key: "lamp", label: "Lamp", x: 0.14, y: 0.42, kind: "steady" },
    { key: "tray", label: "Letter tray", x: 0.76, y: 0.50, kind: "steady" },
    { key: "calendar", label: "Calendar", x: 0.62, y: 0.52, kind: "steady" },
    { key: "clock", label: "Clock", x: 0.34, y: 0.48, kind: "steady" },
    { key: "family_photo", label: "Framed photo", x: 0.66, y: 0.44, kind: "steady" },
    { key: "flowers", label: "Flowers", x: 0.82, y: 0.40, kind: "steady" },
    { key: "plant", label: "Plant", x: 0.08, y: 0.50, kind: "new" },
    { key: "bottle", label: "Bottle", x: 0.32, y: 0.67, kind: "new" },
    { key: "cup", label: "Cup", x: 0.64, y: 0.66, kind: "new" },
    { key: "computer", label: "Computer", x: 0.48, y: 0.53, kind: "new" }
  ];

  function interpPct(key, pos) {
    var i0 = Math.max(0, Math.min(decades.length - 1, Math.floor(pos)));
    var i1 = Math.min(decades.length - 1, i0 + 1);
    var t = pos - i0;
    var p0 = D.series[key][i0] || 0;
    var p1 = D.series[key][i1] || 0;
    return p0 + (p1 - p0) * t;
  }

  function isDark() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function drawItemGlyph(g, key, cx, cy, s, alpha, active, yearApprox) {
    if (alpha < 0.02) return;
    g.save();
    g.translate(cx, cy);
    g.globalAlpha = Math.max(0.06, Math.min(1, alpha));
    var dark = isDark();
    var ink = active ? (dark ? "#df7459" : "#9b3922") : (dark ? "#ebe4d5" : "#1f1914");
    var fillSoft = active
      ? (dark ? "rgba(223,116,89,0.22)" : "rgba(155,57,34,0.18)")
      : (dark ? "rgba(235,228,213,0.12)" : "rgba(31,25,20,0.09)");
    g.strokeStyle = ink;
    g.fillStyle = fillSoft;
    g.lineWidth = active ? 2.2 : 1.5;
    g.lineCap = "round";
    g.lineJoin = "round";

    // Subtle ground shadow
    g.save();
    g.fillStyle = dark ? "rgba(0,0,0,0.35)" : "rgba(30,25,20,0.11)";
    g.beginPath();
    g.ellipse(0, s * 0.42, s * 0.55, s * 0.13, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    switch (key) {
      case "ink":
        g.fillRect(-s * 0.22, s * 0.05, s * 0.44, s * 0.34);
        g.strokeRect(-s * 0.22, s * 0.05, s * 0.44, s * 0.34);
        g.strokeRect(-s * 0.12, -s * 0.08, s * 0.24, s * 0.13);
        g.beginPath(); g.moveTo(s * 0.06, -s * 0.06); g.lineTo(s * 0.36, -s * 0.52); g.stroke();
        break;
      case "paper_spike":
        g.beginPath(); g.ellipse(0, s * 0.36, s * 0.28, s * 0.08, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(0, s * 0.36); g.lineTo(0, -s * 0.42); g.stroke();
        for (var p = 0; p < 3; p++) {
          g.beginPath();
          g.moveTo(-s * 0.28, s * (0.22 - p * 0.12));
          g.lineTo(s * 0.26, s * (0.16 - p * 0.12));
          g.stroke();
        }
        break;
      case "hat":
        g.beginPath(); g.ellipse(0, s * 0.28, s * 0.58, s * 0.15, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath();
        g.moveTo(-s * 0.34, s * 0.24);
        g.quadraticCurveTo(-s * 0.30, -s * 0.24, 0, -s * 0.18);
        g.quadraticCurveTo(s * 0.30, -s * 0.24, s * 0.34, s * 0.24);
        g.fill(); g.stroke();
        g.beginPath(); g.moveTo(-s * 0.33, s * 0.14); g.lineTo(s * 0.33, s * 0.14); g.stroke();
        break;
      case "ashtray":
        g.beginPath(); g.ellipse(0, s * 0.26, s * 0.36, s * 0.14, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.ellipse(0, s * 0.24, s * 0.24, s * 0.08, 0, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.moveTo(s * 0.12, s * 0.22); g.lineTo(s * 0.44, s * 0.08); g.stroke();
        break;
      case "typewriter":
        g.beginPath();
        g.moveTo(-s * 0.62, s * 0.38);
        g.lineTo(-s * 0.52, -s * 0.08);
        g.lineTo(s * 0.52, -s * 0.08);
        g.lineTo(s * 0.62, s * 0.38);
        g.closePath(); g.fill(); g.stroke();
        // Carriage & paper
        g.strokeRect(-s * 0.66, -s * 0.22, s * 1.32, s * 0.14);
        g.fillStyle = dark ? "#2a241d" : "#fbf8f1";
        g.fillRect(-s * 0.34, -s * 0.58, s * 0.68, s * 0.42);
        g.strokeRect(-s * 0.34, -s * 0.58, s * 0.68, s * 0.42);
        for (var r = 0; r < 3; r++) {
          g.beginPath();
          g.moveTo(-s * 0.42 + r * 4, s * (0.08 + r * 0.1));
          g.lineTo(s * 0.42 - r * 4, s * (0.08 + r * 0.1));
          g.stroke();
        }
        break;
      case "fan":
        g.beginPath(); g.ellipse(0, s * 0.38, s * 0.28, s * 0.09, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(0, s * 0.34); g.lineTo(0, s * 0.08); g.stroke();
        g.beginPath(); g.arc(0, -s * 0.20, s * 0.34, 0, Math.PI * 2); g.fill(); g.stroke();
        for (var a = 0; a < 4; a++) {
          var ang = a * Math.PI / 2 + 0.3;
          g.beginPath(); g.moveTo(0, -s * 0.20);
          g.lineTo(Math.cos(ang) * s * 0.27, -s * 0.20 + Math.sin(ang) * s * 0.27);
          g.stroke();
        }
        break;
      case "telephone":
        if (yearApprox < 1932) {
          // Candlestick telephone
          g.beginPath(); g.ellipse(0, s * 0.36, s * 0.26, s * 0.09, 0, 0, Math.PI * 2); g.fill(); g.stroke();
          g.beginPath(); g.moveTo(0, s * 0.32); g.lineTo(0, -s * 0.26); g.stroke();
          g.beginPath(); g.arc(0, -s * 0.28, s * 0.12, 0, Math.PI * 2); g.fill(); g.stroke();
          g.beginPath(); g.moveTo(-s * 0.22, -s * 0.10); g.lineTo(0, -s * 0.12); g.stroke();
        } else {
          // Rotary / desk handset
          g.beginPath();
          g.moveTo(-s * 0.34, s * 0.36); g.lineTo(-s * 0.24, 0); g.lineTo(s * 0.24, 0); g.lineTo(s * 0.34, s * 0.36);
          g.closePath(); g.fill(); g.stroke();
          g.beginPath(); g.arc(0, s * 0.20, s * 0.12, 0, Math.PI * 2); g.stroke();
          g.beginPath(); g.moveTo(-s * 0.38, -s * 0.06); g.quadraticCurveTo(0, -s * 0.22, s * 0.38, -s * 0.06); g.stroke();
        }
        break;
      case "lamp":
        g.beginPath(); g.ellipse(0, s * 0.38, s * 0.28, s * 0.09, 0, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(0, s * 0.34); g.quadraticCurveTo(-s * 0.18, -s * 0.15, s * 0.12, -s * 0.34); g.stroke();
        g.beginPath();
        g.moveTo(-s * 0.10, -s * 0.34); g.lineTo(s * 0.40, -s * 0.34); g.lineTo(s * 0.48, -s * 0.16); g.lineTo(-s * 0.18, -s * 0.16);
        g.closePath(); g.fill(); g.stroke();
        break;
      case "tray":
        for (var t = 0; t < 2; t++) {
          var ty = s * (0.20 - t * 0.24);
          g.strokeRect(-s * 0.44, ty, s * 0.88, s * 0.18);
          g.fillRect(-s * 0.40, ty + 2, s * 0.80, s * 0.12);
        }
        break;
      case "calendar":
        g.beginPath();
        g.moveTo(-s * 0.30, s * 0.36); g.lineTo(-s * 0.22, -s * 0.12); g.lineTo(s * 0.28, -s * 0.12); g.lineTo(s * 0.34, s * 0.36);
        g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(-s * 0.18, s * 0.02); g.lineTo(s * 0.22, s * 0.02); g.stroke();
        break;
      case "clock":
        g.beginPath(); g.arc(0, s * 0.06, s * 0.28, 0, Math.PI * 2); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(0, s * 0.06); g.lineTo(0, -s * 0.12); g.moveTo(0, s * 0.06); g.lineTo(s * 0.14, s * 0.06); g.stroke();
        break;
      case "family_photo":
        g.fillRect(-s * 0.24, -s * 0.24, s * 0.48, s * 0.60);
        g.strokeRect(-s * 0.24, -s * 0.24, s * 0.48, s * 0.60);
        g.beginPath(); g.arc(0, -s * 0.04, s * 0.09, 0, Math.PI * 2); g.stroke();
        g.beginPath(); g.arc(0, s * 0.26, s * 0.16, Math.PI, 0); g.stroke();
        break;
      case "flowers":
        g.beginPath(); g.moveTo(-s * 0.16, s * 0.36); g.lineTo(-s * 0.22, 0); g.lineTo(s * 0.22, 0); g.lineTo(s * 0.16, s * 0.36); g.closePath(); g.fill(); g.stroke();
        g.beginPath(); g.moveTo(0, 0); g.lineTo(-s * 0.16, -s * 0.30); g.moveTo(0, 0); g.lineTo(s * 0.16, -s * 0.28); g.moveTo(0, 0); g.lineTo(0, -s * 0.38); g.stroke();
        g.beginPath(); g.arc(-s * 0.18, -s * 0.32, s * 0.07, 0, Math.PI * 2); g.arc(s * 0.18, -s * 0.30, s * 0.07, 0, Math.PI * 2); g.arc(0, -s * 0.40, s * 0.08, 0, Math.PI * 2); g.stroke();
        break;
      case "plant":
        g.beginPath(); g.moveTo(-s * 0.20, s * 0.38); g.lineTo(-s * 0.26, s * 0.08); g.lineTo(s * 0.26, s * 0.08); g.lineTo(s * 0.20, s * 0.38); g.closePath(); g.fill(); g.stroke();
        g.beginPath();
        g.moveTo(0, s * 0.08); g.quadraticCurveTo(-s * 0.34, -s * 0.12, -s * 0.22, -s * 0.30);
        g.moveTo(0, s * 0.08); g.quadraticCurveTo(s * 0.34, -s * 0.12, s * 0.24, -s * 0.28);
        g.moveTo(0, s * 0.08); g.quadraticCurveTo(0, -s * 0.24, s * 0.04, -s * 0.38);
        g.stroke();
        break;
      case "bottle":
        g.fillRect(-s * 0.14, -s * 0.14, s * 0.28, s * 0.52);
        g.strokeRect(-s * 0.14, -s * 0.14, s * 0.28, s * 0.52);
        g.strokeRect(-s * 0.07, -s * 0.32, s * 0.14, s * 0.18);
        break;
      case "cup":
        g.fillRect(-s * 0.18, s * 0.04, s * 0.34, s * 0.34);
        g.strokeRect(-s * 0.18, s * 0.04, s * 0.34, s * 0.34);
        g.beginPath(); g.arc(s * 0.16, s * 0.20, s * 0.11, -Math.PI / 2, Math.PI / 2); g.stroke();
        break;
      case "computer":
        if (yearApprox < 2003) {
          // Boxy CRT + keyboard
          g.fillRect(-s * 0.48, -s * 0.42, s * 0.96, s * 0.62);
          g.strokeRect(-s * 0.48, -s * 0.42, s * 0.96, s * 0.62);
          g.strokeRect(-s * 0.38, -s * 0.32, s * 0.76, s * 0.42);
          g.strokeRect(-s * 0.52, s * 0.26, s * 1.04, s * 0.16);
        } else {
          // Flat monitor + laptop silhouette
          g.fillRect(-s * 0.58, -s * 0.46, s * 1.16, s * 0.64);
          g.strokeRect(-s * 0.58, -s * 0.46, s * 1.16, s * 0.64);
          g.beginPath(); g.moveTo(0, s * 0.18); g.lineTo(0, s * 0.34); g.moveTo(-s * 0.26, s * 0.34); g.lineTo(s * 0.26, s * 0.34); g.stroke();
        }
        break;
    }

    // Small italic label underneath when visible enough
    if (alpha >= 0.35 || active) {
      g.font = (active ? "700 " : "italic ") + Math.max(10, Math.round(s * 0.27)) + 'px "EB Garamond", Georgia, serif';
      g.fillStyle = ink;
      g.textAlign = "center";
      g.fillText(DESK_OBJECTS.filter(function (o) { return o.key === key; })[0].label, 0, s * 0.68);
    }
    g.restore();
  }

  function renderDesk(pos) {
    if (!canvas || !ctx2d) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var W = Math.round(rect.width * dpr);
    var H = Math.round(rect.height * dpr);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    var g = ctx2d;
    g.save();
    g.scale(dpr, dpr);
    var w = rect.width;
    var h = rect.height;
    var dark = isDark();

    // Background wash shifting subtly with the century
    var tNorm = pos / Math.max(1, decades.length - 1);
    g.fillStyle = dark ? "#1d1813" : "#f6f1e6";
    g.fillRect(0, 0, w, h);

    // Soft window light wash
    var grad = g.createLinearGradient(0, 0, w, h);
    if (dark) {
      grad.addColorStop(0, "rgba(216,166,78,0.08)");
      grad.addColorStop(1, "rgba(109,179,159,0.05)");
    } else {
      grad.addColorStop(0, "rgba(168,119,38," + (0.11 - 0.05 * tNorm).toFixed(3) + ")");
      grad.addColorStop(1, "rgba(42,89,77," + (0.03 + 0.06 * tNorm).toFixed(3) + ")");
    }
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);

    // Subtle desk surface plane (trapezoid)
    var topY = h * 0.44;
    var botY = h * 0.80;
    g.beginPath();
    g.moveTo(w * 0.05, topY);
    g.lineTo(w * 0.95, topY);
    g.lineTo(w * 0.99, botY);
    g.lineTo(w * 0.01, botY);
    g.closePath();
    g.fillStyle = dark ? "#2a2219" : "#e7dcc7";
    g.fill();
    g.strokeStyle = dark ? "rgba(235,228,213,0.34)" : "rgba(30,25,20,0.35)";
    g.lineWidth = 1.4;
    g.stroke();

    // Front apron edge
    g.fillStyle = dark ? "#211b14" : "#d8cab0";
    g.fillRect(w * 0.01, botY, w * 0.98, h * 0.06);
    g.strokeRect(w * 0.01, botY, w * 0.98, h * 0.06);

    // Year watermark in upper corner
    var yearApprox = 1900 + pos * 10;
    g.font = 'italic 400 ' + Math.round(w * 0.034) + 'px "EB Garamond", Georgia, serif';
    g.fillStyle = dark ? "rgba(235,228,213,0.36)" : "rgba(30,25,20,0.34)";
    g.textAlign = "left";
    g.fillText("c. " + Math.round(yearApprox / 5) * 5, w * 0.04, h * 0.13);

    // Scale glyph opacity smoothly by empirical prevalence relative to item's own peak (with a floor if >0)
    var unit = Math.min(w, h) * 0.125;
    DESK_OBJECTS.forEach(function (obj) {
      var pct = interpPct(obj.key, pos);
      var peak = Math.max(8, D.peaks[obj.key] || 20);
      var rel = pct / peak;
      // Show clearly if present in >= 5% of desks OR >= 35% of its own peak
      var alpha = pct < 1.2 ? 0 : Math.min(1, 0.22 + 0.78 * Math.pow(Math.min(1, rel * 1.15), 0.75));
      if (highlightKey && highlightKey !== obj.key) alpha *= 0.25;
      if (highlightKey === obj.key && pct > 0) alpha = 1;
      drawItemGlyph(g, obj.key, obj.x * w, obj.y * h, unit, alpha, highlightKey === obj.key, yearApprox);
    });

    g.restore();
  }

  function updateReadout(pos) {
    var idx = Math.max(0, Math.min(decades.length - 1, Math.round(pos)));
    var dec = decades[idx];
    if (dec !== currentDecade) {
      currentDecade = dec;
      if (soundOn) playEraSound(dec, highlightKey);
    }
    if (yearEl) yearEl.textContent = dec + "s";
    if (nEl) nEl.textContent = D.decadeCounts[idx] + " verified desk photographs";
    if (capEl && D.decadeNotes && D.decadeNotes[idx]) capEl.textContent = D.decadeNotes[idx];

    if (meterList) {
      var rows = meterList.querySelectorAll(".meter-row");
      rows.forEach(function (row) {
        var k = row.getAttribute("data-key");
        var pct = interpPct(k, pos);
        var pctEl = row.querySelector(".meter-pct");
        var fillEl = row.querySelector(".meter-fill");
        if (pctEl) pctEl.textContent = Math.round(pct) + "%";
        if (fillEl) fillEl.style.width = Math.min(100, pct) + "%";
        row.setAttribute("data-active", highlightKey === k ? "true" : "false");
      });
    }
  }

  function step(ts) {
    if (document.hidden) {
      playing = false;
      if (playBtn) playBtn.textContent = "Play 1900 → 2020s";
      rafId = null;
      return;
    }
    var dt = lastTime ? Math.min(0.05, (ts - lastTime) / 1000) : 0.016;
    lastTime = ts;

    if (playing) {
      targetPos += dt * 0.85; // ~14 seconds for the full century
      if (targetPos >= decades.length - 1) {
        targetPos = decades.length - 1;
        playing = false;
        if (playBtn) playBtn.textContent = "Replay 1900 → 2020s";
      }
      if (slider) slider.value = targetPos.toFixed(2);
    }

    var diff = targetPos - currentPos;
    if (reducedMotion || Math.abs(diff) < 0.004) {
      currentPos = targetPos;
    } else {
      currentPos += diff * Math.min(1, dt * 10);
    }

    renderDesk(currentPos);
    updateReadout(currentPos);

    if (playing || Math.abs(targetPos - currentPos) >= 0.004) {
      rafId = requestAnimationFrame(step);
    } else {
      rafId = null;
    }
  }

  function kick() {
    if (!rafId) {
      lastTime = 0;
      rafId = requestAnimationFrame(step);
    }
  }

  if (slider) {
    slider.min = "0";
    slider.max = String(decades.length - 1);
    slider.step = "0.05";
    slider.value = "0";
    slider.addEventListener("input", function () {
      playing = false;
      if (playBtn) playBtn.textContent = "Play 1900 → 2020s";
      targetPos = parseFloat(slider.value) || 0;
      kick();
    });
  }

  if (playBtn) {
    playBtn.addEventListener("click", function () {
      if (playing) {
        playing = false;
        playBtn.textContent = "Play 1900 → 2020s";
        return;
      }
      if (targetPos >= decades.length - 1.05) {
        targetPos = 0;
        currentPos = 0;
        if (slider) slider.value = "0";
      }
      playing = true;
      playBtn.textContent = "Pause";
      kick();
    });
  }

  if (meterList) {
    meterList.addEventListener("click", function (e) {
      var row = e.target.closest(".meter-row");
      if (!row) return;
      var k = row.getAttribute("data-key");
      highlightKey = highlightKey === k ? null : k;
      if (soundOn) playEraSound(currentDecade, highlightKey);
      kick();
    });
    meterList.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        var row = e.target.closest(".meter-row");
        if (!row) return;
        e.preventDefault();
        var k = row.getAttribute("data-key");
        highlightKey = highlightKey === k ? null : k;
        if (soundOn) playEraSound(currentDecade, highlightKey);
        kick();
      }
    });
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && playing) {
      playing = false;
      if (playBtn) playBtn.textContent = "Play 1900 → 2020s";
    }
  });

  if (window.ResizeObserver && canvas) {
    new ResizeObserver(function () { renderDesk(currentPos); }).observe(canvas);
  }
  renderDesk(0);
  updateReadout(0);

  // --- Optional live CSV table explorer (first 25 matching rows) ---
  var decFilter = document.getElementById("filter-decade");
  var itemFilter = document.getElementById("filter-item");
  var tbody = document.getElementById("sample-tbody");
  var countNote = document.getElementById("explorer-count");
  var csvRows = null;

  function renderTable() {
    if (!tbody || !csvRows) return;
    var decVal = decFilter ? decFilter.value : "all";
    var itemVal = itemFilter ? itemFilter.value : "all";
    var matched = csvRows.filter(function (r) {
      if (decVal !== "all" && String(r.decade) !== decVal) return false;
      if (itemVal !== "all" && r[itemVal] !== "1") return false;
      return true;
    });
    if (countNote) {
      countNote.textContent = "Showing " + Math.min(20, matched.length) + " of " + matched.length + " matching photographs";
    }
    tbody.innerHTML = "";
    matched.slice(0, 20).forEach(function (r) {
      var tr = document.createElement("tr");
      var onDesk = D.itemKeys.filter(function (k) { return r[k] === "1"; }).map(function (k) { return D.labels[k] || k; }).join(", ") || "clear desk";
      tr.innerHTML =
        '<td class="tnum">' + r.year + "</td>" +
        "<td>" + escapeHtml(r.place || "—") + "</td>" +
        "<td>" + escapeHtml(onDesk) + "</td>" +
        '<td><a href="' + escapeHtml(r.url) + '" target="_blank" rel="noopener">' + escapeHtml((r.credit || r.collection || "Source").slice(0, 44)) + "</a></td>";
      tbody.appendChild(tr);
    });
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  function parseCsv(text) {
    var rows = [];
    var row = [];
    var cur = "";
    var inQ = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (inQ) {
        if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; }
        else if (ch === '"') inQ = false;
        else cur += ch;
      } else {
        if (ch === '"') inQ = true;
        else if (ch === ",") { row.push(cur); cur = ""; }
        else if (ch === "\n" || ch === "\r") {
          if (ch === "\r" && text[i + 1] === "\n") i++;
          row.push(cur); cur = "";
          if (row.length > 1) rows.push(row);
          row = [];
        } else cur += ch;
      }
    }
    if (cur || row.length) { row.push(cur); if (row.length > 1) rows.push(row); }
    var head = rows[0] || [];
    return rows.slice(1).map(function (cols) {
      var o = {};
      head.forEach(function (h, idx) { o[h] = cols[idx] || ""; });
      return o;
    });
  }

  if (tbody && window.fetch) {
    fetch("desks.csv").then(function (r) { return r.ok ? r.text() : null; }).then(function (txt) {
      if (!txt) return;
      csvRows = parseCsv(txt);
      renderTable();
    }).catch(function () {});
    if (decFilter) decFilter.addEventListener("change", renderTable);
    if (itemFilter) itemFilter.addEventListener("change", renderTable);
  }

  // --- Colophon Office Noun (whole, flat, integer-scaled pixel grid) ---
  var nounCanvas = document.getElementById("colophon-noun-canvas");
  if (nounCanvas && window.OfficeNoun && window.OFFICE_TRAITS) {
    var noun = window.OfficeNoun.forDay(26);
    if (noun && noun.grid) {
      var scale = 2; // exact whole-number 2x -> 64x64
      nounCanvas.width = 32 * scale;
      nounCanvas.height = 32 * scale;
      var ng = nounCanvas.getContext("2d");
      ng.imageSmoothingEnabled = false;
      noun.grid.forEach(function (row, y) {
        row.forEach(function (col, x) {
          if (col) {
            ng.fillStyle = col;
            ng.fillRect(x * scale, y * scale, scale, scale);
          }
        });
      });
    }
  }
})();
