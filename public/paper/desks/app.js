(function () {
  "use strict";

  var D = window.DESK_DATA;
  if (!D) return;

  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var soundOn = false;
  var audioCtx = null;

  // --- Silent-until-first-touch tactile Web Audio ---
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
        g.gain.setValueAtTime(0.16, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
        src.connect(bp).connect(g).connect(ctx.destination);
        src.start(now);
      } else if (itemKey === "telephone" || (!itemKey && decade >= 1950 && decade <= 1980)) {
        var o1 = ctx.createOscillator();
        var o2 = ctx.createOscillator();
        var gn = ctx.createGain();
        o1.frequency.value = 920;
        o2.frequency.value = 1384;
        gn.gain.setValueAtTime(0.0001, now);
        gn.gain.linearRampToValueAtTime(0.055, now + 0.005);
        gn.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
        o1.connect(gn);
        o2.connect(gn);
        gn.connect(ctx.destination);
        o1.start(now);
        o2.start(now);
        o1.stop(now + 0.17);
        o2.stop(now + 0.17);
      } else if (itemKey === "computer" || (!itemKey && decade >= 1990)) {
        var o = ctx.createOscillator();
        var g2 = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(520, now);
        o.frequency.exponentialRampToValueAtTime(160, now + 0.028);
        g2.gain.setValueAtTime(0.075, now);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        o.connect(g2).connect(ctx.destination);
        o.start(now);
        o.stop(now + 0.032);
      } else {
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
        g3.gain.value = 0.085;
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

  // --- Full-Width Photographic Cut-Out Century Desk ---
  var stage = document.getElementById("desk-stage");
  var blotterEl = document.getElementById("desk-blotter");
  var watermarkEl = document.getElementById("desk-watermark");
  var slider = document.getElementById("decade-slider");
  var playBtn = document.getElementById("play-timeline");
  var yearEl = document.getElementById("decade-year");
  var nEl = document.getElementById("decade-n");
  var capEl = document.getElementById("decade-caption");
  var meterList = document.getElementById("meter-list");

  var decades = D.decades;
  var currentPos = 0;
  var targetPos = 0;
  var currentDecade = decades[0];
  var playing = false;
  var highlightKey = null;
  var rafId = null;
  var lastTime = 0;

  var cutoutNodes = stage ? Array.prototype.slice.call(stage.querySelectorAll(".desk-cutout")) : [];
  var meterRows = meterList ? Array.prototype.slice.call(meterList.querySelectorAll(".meter-row")) : [];

  function interpPct(key, pos) {
    var i0 = Math.max(0, Math.min(decades.length - 1, Math.floor(pos)));
    var i1 = Math.min(decades.length - 1, i0 + 1);
    var t = pos - i0;
    var p0 = D.series[key][i0] || 0;
    var p1 = D.series[key][i1] || 0;
    return p0 + (p1 - p0) * t;
  }

  function lerpRgb(a, b, t) {
    return "rgb(" +
      Math.round(a[0] + (b[0] - a[0]) * t) + "," +
      Math.round(a[1] + (b[1] - a[1]) * t) + "," +
      Math.round(a[2] + (b[2] - a[2]) * t) + ")";
  }

  function renderStage(pos) {
    var idx = Math.max(0, Math.min(decades.length - 1, Math.round(pos)));
    var dec = decades[idx];
    var tNorm = pos / Math.max(1, decades.length - 1);
    var yearApprox = 1900 + pos * 10;

    if (dec !== currentDecade) {
      currentDecade = dec;
      if (soundOn) playEraSound(dec, highlightKey);
    }

    // Shift desk wood gently from dark walnut (1900) to oak (1950) to pale birch (2020s)
    if (stage) {
      var wood = tNorm < 0.55
        ? lerpRgb([124, 90, 62], [156, 118, 82], tNorm / 0.55)
        : lerpRgb([156, 118, 82], [202, 184, 154], (tNorm - 0.55) / 0.45);
      stage.style.backgroundColor = wood;
    }

    // Fade desk blotter in proportion to real blotter prevalence across the century
    if (blotterEl && D.blotterSeries) {
      var i0 = Math.max(0, Math.min(decades.length - 1, Math.floor(pos)));
      var i1 = Math.min(decades.length - 1, i0 + 1);
      var f = pos - i0;
      var bp = (D.blotterSeries[i0] || 0) * (1 - f) + (D.blotterSeries[i1] || 0) * f;
      blotterEl.style.opacity = Math.max(0.14, Math.min(0.95, bp / 42)).toFixed(2);
    }

    if (watermarkEl) {
      watermarkEl.textContent = "c. " + Math.round(yearApprox / 5) * 5;
    }
    if (yearEl) yearEl.textContent = dec + "s";
    if (nEl) nEl.textContent = D.decadeCounts[idx] + " verified desk photographs";

    if (capEl) {
      if (highlightKey && D.specimenCredits && D.specimenCredits[highlightKey]) {
        var hpct = Math.round(interpPct(highlightKey, pos));
        capEl.textContent = D.labels[highlightKey] + " in the " + dec + "s: " + hpct + "% of photographed desks · Cut-out: " + D.specimenCredits[highlightKey] + " (tap again to show all).";
      } else if (D.decadeNotes && D.decadeNotes[idx]) {
        capEl.textContent = D.decadeNotes[idx];
      }
    }

    cutoutNodes.forEach(function (node) {
      var k = node.getAttribute("data-key");
      var rot = parseFloat(node.getAttribute("data-rot") || "0");
      var pct = interpPct(k, pos);
      var peak = Math.max(6, D.peaks[k] || 20);
      var rel = pct / peak;

      // Swap era-specific real cut-outs where two exist (computer: CRT -> laptop after 2010; telephone: 1916 -> 1971 after 1945)
      var img = node.querySelector("img");
      if (img) {
        var earlySrc = node.getAttribute("data-img-early");
        var lateSrc = node.getAttribute("data-img-late");
        var swapYear = parseFloat(node.getAttribute("data-swap-year") || "0");
        if (earlySrc && lateSrc && swapYear) {
          var want = yearApprox >= swapYear ? lateSrc : earlySrc;
          if (img.getAttribute("src") !== want) img.setAttribute("src", want);
        }
      }

      var pctNode = node.querySelector(".desk-cutout-pct");
      if (pctNode) pctNode.textContent = Math.round(pct) + "%";

      var isActive = highlightKey === k;
      var visible = pct >= 2.5 || isActive;

      if (!visible) {
        node.setAttribute("data-hidden", "true");
        node.setAttribute("data-active", "false");
        node.setAttribute("data-dim", "false");
        node.style.opacity = "0";
        node.style.transform = "translate(-50%, -50%) scale(0.84) rotate(" + rot + "deg)";
      } else {
        node.setAttribute("data-hidden", "false");
        node.setAttribute("data-active", isActive ? "true" : "false");
        node.setAttribute("data-dim", (highlightKey && !isActive) ? "true" : "false");
        var sc = isActive ? 1.12 : (0.86 + 0.22 * Math.min(1, rel));
        var op = isActive ? 1 : Math.min(1, 0.56 + 0.44 * Math.pow(Math.min(1, rel * 1.1), 0.7));
        node.style.opacity = op.toFixed(2);
        node.style.transform = "translate(-50%, -50%) scale(" + sc.toFixed(3) + ") rotate(" + (isActive ? 0 : rot) + "deg)";
      }
    });

    meterRows.forEach(function (row) {
      var k = row.getAttribute("data-key");
      var pct = interpPct(k, pos);
      var pctEl = row.querySelector(".meter-pct");
      var fillEl = row.querySelector(".meter-fill");
      if (pctEl) pctEl.textContent = Math.round(pct) + "%";
      if (fillEl) fillEl.style.width = Math.min(100, pct) + "%";
      row.setAttribute("data-active", highlightKey === k ? "true" : "false");
    });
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
      targetPos += dt * 0.82;
      if (targetPos >= decades.length - 1) {
        targetPos = decades.length - 1;
        playing = false;
        if (playBtn) playBtn.textContent = "Replay 1900 → 2020s";
      }
      if (slider) slider.value = targetPos.toFixed(2);
    }

    var diff = targetPos - currentPos;
    if (reducedMotion || Math.abs(diff) < 0.005) {
      currentPos = targetPos;
    } else {
      currentPos += diff * Math.min(1, dt * 11);
    }

    renderStage(currentPos);

    if (playing || Math.abs(targetPos - currentPos) >= 0.005) {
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

  function toggleHighlight(k) {
    highlightKey = highlightKey === k ? null : k;
    if (soundOn) playEraSound(currentDecade, highlightKey);
    kick();
  }

  if (slider) {
    slider.min = "0";
    slider.max = String(decades.length - 1);
    slider.step = "0.05";
    slider.value = "4"; // Open on 1940s/1950s peak desk richness so stranger gets it in 2 seconds!
    currentPos = 4;
    targetPos = 4;
    currentDecade = decades[4];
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
      if (targetPos >= decades.length - 1.05 || targetPos === 4) {
        targetPos = 0;
        currentPos = 0;
        if (slider) slider.value = "0";
      }
      playing = true;
      playBtn.textContent = "Pause";
      kick();
    });
  }

  if (stage) {
    stage.addEventListener("click", function (e) {
      var btn = e.target.closest(".desk-cutout");
      if (btn) {
        toggleHighlight(btn.getAttribute("data-key"));
      } else if (highlightKey) {
        toggleHighlight(highlightKey);
      }
    });
  }

  if (meterList) {
    meterList.addEventListener("click", function (e) {
      var row = e.target.closest(".meter-row");
      if (row) toggleHighlight(row.getAttribute("data-key"));
    });
    meterList.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        var row = e.target.closest(".meter-row");
        if (!row) return;
        e.preventDefault();
        toggleHighlight(row.getAttribute("data-key"));
      }
    });
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && playing) {
      playing = false;
      if (playBtn) playBtn.textContent = "Play 1900 → 2020s";
    }
  });

  renderStage(currentPos);

  // --- Live filterable CSV table explorer ---
  var decFilter = document.getElementById("filter-decade");
  var itemFilter = document.getElementById("filter-item");
  var tbody = document.getElementById("sample-tbody");
  var countNote = document.getElementById("explorer-count");
  var csvRows = null;

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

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
        '<td class="tnum">' + escapeHtml(r.year) + "</td>" +
        "<td>" + escapeHtml(r.place || "—") + "</td>" +
        "<td>" + escapeHtml(onDesk) + "</td>" +
        '<td><a href="' + escapeHtml(r.url) + '" target="_blank" rel="noopener">' + escapeHtml((r.credit || r.collection || "Source").slice(0, 44)) + "</a></td>";
      tbody.appendChild(tr);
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

  // --- Colophon Office Noun (whole, flat, integer-scaled 2x pixel grid) ---
  var nounCanvas = document.getElementById("colophon-noun-canvas");
  if (nounCanvas && window.OfficeNoun && window.OFFICE_TRAITS) {
    var noun = window.OfficeNoun.forDay(26);
    if (noun && noun.grid) {
      var scale = 2;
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
