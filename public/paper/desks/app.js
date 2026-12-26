(function () {
  "use strict";

  var D = window.DESK_DATA;
  if (!D) return;

  var reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var soundOn = false;
  var audioCtx = null;

  // --- Silent-until-first-touch era foley Web Audio ---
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

  function playEraSound(decade) {
    var ctx = ensureAudio();
    if (!ctx) return;
    var now = ctx.currentTime;
    try {
      if (decade <= 1920) {
        // Fountain pen scratch on paper
        var b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.08), ctx.sampleRate);
        var d = b.getChannelData(0);
        for (var i = 0; i < d.length; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.sin((Math.PI * i) / d.length) * 0.6;
        }
        var s = ctx.createBufferSource();
        s.buffer = b;
        var hp = ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 1800;
        var g = ctx.createGain();
        g.gain.value = 0.09;
        s.connect(hp).connect(g).connect(ctx.destination);
        s.start(now);
      } else if (decade <= 1950) {
        // Mechanical typewriter clack
        var b2 = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.036), ctx.sampleRate);
        var d2 = b2.getChannelData(0);
        for (var j = 0; j < d2.length; j++) {
          d2[j] = (Math.random() * 2 - 1) * Math.exp(-j / (ctx.sampleRate * 0.005));
        }
        var s2 = ctx.createBufferSource();
        s2.buffer = b2;
        var bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = 1850;
        bp.Q.value = 1.8;
        var g2 = ctx.createGain();
        g2.gain.setValueAtTime(0.16, now);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.036);
        s2.connect(bp).connect(g2).connect(ctx.destination);
        s2.start(now);
      } else if (decade <= 1970) {
        // Rotary telephone brass bell ping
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
      } else {
        // Keyboard / laptop key tap
        var o = ctx.createOscillator();
        var g3 = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(decade <= 2000 ? 780 : 480, now);
        o.frequency.exponentialRampToValueAtTime(160, now + 0.028);
        g3.gain.setValueAtTime(0.08, now);
        g3.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        o.connect(g3).connect(ctx.destination);
        o.start(now);
        o.stop(now + 0.032);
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
      if (soundOn) playEraSound(currentDecade);
    });
  }

  // --- 13-Photograph Registered Morphing Century Desk ---
  var stage = document.getElementById("morph-stage");
  var overlaySvg = document.getElementById("morph-overlay");
  var labelsBox = document.getElementById("morph-labels");
  var creditEl = document.getElementById("desk-credit-text");
  var linkEl = document.getElementById("desk-credit-link");
  var slider = document.getElementById("decade-slider");
  var playBtn = document.getElementById("play-timeline");
  var yearEl = document.getElementById("decade-year");
  var nEl = document.getElementById("decade-n");
  var capEl = document.getElementById("decade-caption");
  var meterList = document.getElementById("meter-list");
  var meterTitle = document.getElementById("meter-title");
  var meterToggle = document.getElementById("meter-toggle");

  var decades = D.decades;
  var photos = stage ? Array.prototype.slice.call(stage.querySelectorAll(".morph-photo")) : [];
  // Only the opening decade is visible until the timeline is used.
  // The film is below the findings and specimen tables. Reserve its existing
  // 9:16 box, but fetch its poster only as that section approaches the screen.
  var film = document.querySelector("video[data-poster]");
  if (film) {
    var showPoster = function () { film.poster = film.dataset.poster; delete film.dataset.poster; };
    if ("IntersectionObserver" in window) {
      var filmObserver = new IntersectionObserver(function (entries) {
        if (entries.some(function (entry) { return entry.isIntersecting; })) {
          showPoster(); filmObserver.disconnect();
        }
      }, { rootMargin: "300px" });
      filmObserver.observe(film);
    } else showPoster();
  }
  var photosPending = false;
  var photosPrepared = false;
  function preparePhotos() {
    if (photosPrepared) return;
    photosPrepared = true;
    photosPending = true;
    photos.forEach(function (photo) {
      if (photo.dataset.src) { photo.src = photo.dataset.src; delete photo.dataset.src; }
    });
    Promise.all(photos.map(function (photo) { return photo.decode().catch(function () {}); }))
      .then(function () { photosPending = false; });
  }
  [slider, playBtn].filter(Boolean).forEach(function (control) {
    control.addEventListener("pointerenter", preparePhotos, { once: true });
    control.addEventListener("pointerdown", preparePhotos, { once: true });
    control.addEventListener("focus", preparePhotos, { once: true });
    control.addEventListener("input", preparePhotos, { once: true });
    control.addEventListener("click", preparePhotos, { once: true });
  });
  var currentPos = 5; // Open on 1950s (ashtray peak 24%, inkwell 19%, desk lamp 11%)
  var targetPos = 5;
  var currentDecade = decades[5];
  var playing = false;
  var showAllMeters = false;
  var lastRenderedDecadeIdx = -1;
  var rafId = null;
  var lastTime = 0;

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c];
    });
  }

  var activeCalloutNodes = [];

  function layoutCallouts() {
    if (!stage || !activeCalloutNodes.length) return;
    var sr = stage.getBoundingClientRect();
    var sw = sr.width;
    var sh = sr.height;
    if (sw < 40 || sh < 40) return;
    var pad = 6;

    // Reset to natural coordinates before measuring
    var boxes = activeCalloutNodes.map(function (n) {
      n.pill.style.left = n.c.lx + "%";
      n.pill.style.top = n.c.ly + "%";
      var r = n.pill.getBoundingClientRect();
      return {
        node: n,
        cx: (n.c.lx / 100) * sw,
        cy: (n.c.ly / 100) * sh,
        hw: r.width / 2,
        hh: r.height / 2
      };
    });

    function clampBox(b) {
      var minX = pad + b.hw;
      var maxX = sw - pad - b.hw;
      var minY = pad + b.hh;
      var maxY = sh - pad - b.hh;
      b.cx = minX <= maxX ? Math.max(minX, Math.min(maxX, b.cx)) : sw / 2;
      b.cy = minY <= maxY ? Math.max(minY, Math.min(maxY, b.cy)) : sh / 2;
    }

    boxes.forEach(clampBox);

    // Iteratively separate any overlapping pills while keeping inside stage bounds
    var gap = 6;
    for (var iter = 0; iter < 18; iter++) {
      var moved = false;
      for (var i = 0; i < boxes.length; i++) {
        for (var j = i + 1; j < boxes.length; j++) {
          var a = boxes[i];
          var b = boxes[j];
          var ox = (a.hw + b.hw + gap) - Math.abs(a.cx - b.cx);
          var oy = (a.hh + b.hh + gap) - Math.abs(a.cy - b.cy);
          if (ox > 0 && oy > 0) {
            moved = true;
            if (oy <= ox * 0.85) {
              var dy = oy / 2 + 1;
              if (a.cy <= b.cy) { a.cy -= dy; b.cy += dy; }
              else { a.cy += dy; b.cy -= dy; }
            } else {
              var dx = ox / 2 + 1;
              if (a.cx <= b.cx) { a.cx -= dx; b.cx += dx; }
              else { a.cx += dx; b.cx -= dx; }
            }
            clampBox(a);
            clampBox(b);
          }
        }
      }
      if (!moved) break;
    }

    boxes.forEach(function (b) {
      var px = (b.cx / sw) * 100;
      var py = (b.cy / sh) * 100;
      b.node.pill.style.left = px.toFixed(2) + "%";
      b.node.pill.style.top = py.toFixed(2) + "%";
      b.node.halo.setAttribute("x2", px.toFixed(2) + "%");
      b.node.halo.setAttribute("y2", py.toFixed(2) + "%");
      b.node.line.setAttribute("x2", px.toFixed(2) + "%");
      b.node.line.setAttribute("y2", py.toFixed(2) + "%");
    });
  }

  function renderCallouts(idx, clarity) {
    if (!overlaySvg || !labelsBox || !D.heroCallouts) return;
    var items = D.heroCallouts[idx] || [];
    var ns = "http://www.w3.org/2000/svg";
    if (lastRenderedDecadeIdx !== idx) {
      overlaySvg.innerHTML = "";
      labelsBox.innerHTML = "";
      activeCalloutNodes = [];
      items.forEach(function (c) {
        var halo = document.createElementNS(ns, "line");
        halo.setAttribute("x1", c.tx + "%");
        halo.setAttribute("y1", c.ty + "%");
        halo.setAttribute("x2", c.lx + "%");
        halo.setAttribute("y2", c.ly + "%");
        halo.setAttribute("stroke", "rgba(20,16,12,0.58)");
        halo.setAttribute("stroke-width", "3");
        overlaySvg.appendChild(halo);

        var line = document.createElementNS(ns, "line");
        line.setAttribute("x1", c.tx + "%");
        line.setAttribute("y1", c.ty + "%");
        line.setAttribute("x2", c.lx + "%");
        line.setAttribute("y2", c.ly + "%");
        line.setAttribute("stroke", "#fbf8f1");
        line.setAttribute("stroke-width", "1.3");
        overlaySvg.appendChild(line);

        var dot = document.createElementNS(ns, "circle");
        dot.setAttribute("cx", c.tx + "%");
        dot.setAttribute("cy", c.ty + "%");
        dot.setAttribute("r", "4");
        dot.setAttribute("fill", "#fbf8f1");
        dot.setAttribute("stroke", "#9b3922");
        dot.setAttribute("stroke-width", "2");
        overlaySvg.appendChild(dot);

        var pill = document.createElement("div");
        pill.className = "callout-pill";
        pill.style.left = c.lx + "%";
        pill.style.top = c.ly + "%";
        pill.innerHTML = "<strong>" + escapeHtml(c.obj) + "</strong>, " + escapeHtml(c.stat);
        labelsBox.appendChild(pill);
        activeCalloutNodes.push({ c: c, halo: halo, line: line, pill: pill });
      });
      layoutCallouts();
    }
    var op = clarity.toFixed(2);
    overlaySvg.style.opacity = op;
    labelsBox.style.opacity = op;
  }

  window.addEventListener("resize", layoutCallouts);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(layoutCallouts);
  }

  function renderMeters(idx) {
    if (!meterList) return;
    var ranked = D.itemKeys.map(function (k) {
      return { key: k, label: D.labels[k], kind: D.kinds[k], pct: D.series[k][idx] || 0 };
    }).sort(function (a, b) {
      return b.pct - a.pct || a.label.localeCompare(b.label);
    });

    var common = ranked.filter(function (it) { return it.pct >= 10; });
    var shown = showAllMeters ? ranked : common;

    if (meterTitle) {
      meterTitle.textContent = showAllMeters
        ? "All 17 counted objects in the " + decades[idx] + "s, most common first"
        : "On at least one desk in ten in the " + decades[idx] + "s (" + common.length + " of 17 objects)";
    }
    if (meterToggle) {
      meterToggle.textContent = showAllMeters ? "Show common only (≥ 10%)" : "Show all 17 objects";
      meterToggle.setAttribute("aria-expanded", String(showAllMeters));
    }

    meterList.innerHTML = shown.map(function (it) {
      var p = Math.round(it.pct);
      return '<li class="meter-row" data-kind="' + it.kind + '">' +
        '<span class="meter-name">' + escapeHtml(it.label) + "</span>" +
        '<span class="meter-pct">' + p + "%</span>" +
        '<span class="meter-track"><span class="meter-fill" style="width:' + Math.min(100, it.pct).toFixed(1) + '%"></span></span>' +
        "</li>";
    }).join("");
  }

  function renderPos(pos) {
    var i0 = Math.max(0, Math.min(decades.length - 1, Math.floor(pos)));
    var i1 = Math.min(decades.length - 1, i0 + 1);
    var frac = pos - i0;
    var nearest = Math.max(0, Math.min(decades.length - 1, Math.round(pos)));
    var dec = decades[nearest];

    if (dec !== currentDecade) {
      currentDecade = dec;
      if (soundOn) playEraSound(dec);
    }

    // Cross-fade adjacent registered photographs cleanly
    photos.forEach(function (img, idx) {
      if (idx === i0 && i0 === i1) {
        img.style.opacity = "1";
        img.style.zIndex = "2";
      } else if (idx === i0) {
        img.style.opacity = "1";
        img.style.zIndex = "1";
      } else if (idx === i1) {
        img.style.opacity = frac.toFixed(3);
        img.style.zIndex = "2";
      } else {
        img.style.opacity = "0";
        img.style.zIndex = "0";
      }
    });

    // Callouts appear crisply when settled near a decade, fading out gently during mid-morph
    var dist = Math.abs(pos - nearest);
    var clarity = Math.max(0, Math.min(1, 1 - dist * 2.8));
    renderCallouts(nearest, clarity);

    if (lastRenderedDecadeIdx !== nearest) {
      lastRenderedDecadeIdx = nearest;
      if (yearEl) yearEl.textContent = dec + "s";
      if (nEl) nEl.textContent = D.decadeCounts[nearest] + " verified desk photographs";
      if (capEl && D.decadeNotes && D.decadeNotes[nearest]) capEl.textContent = D.decadeNotes[nearest];
      if (D.heroCredits && D.heroCredits[nearest]) {
        if (creditEl) creditEl.textContent = "Photograph: " + D.heroCredits[nearest].text;
        if (linkEl) {
          linkEl.href = D.heroCredits[nearest].url;
          linkEl.textContent = "Archive source";
        }
      }
      renderMeters(nearest);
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

    if (photosPending) { rafId = requestAnimationFrame(step); return; }

    if (playing) {
      targetPos += dt * 0.72; // ~17 seconds across all 13 photographs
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
      currentPos += diff * Math.min(1, dt * 12);
    }

    renderPos(currentPos);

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

  function syncSliderAria(idx) {
    if (slider) {
      slider.setAttribute("aria-valuetext", decades[idx] + "s");
    }
  }

  if (slider) {
    slider.min = "0";
    slider.max = String(decades.length - 1);
    slider.step = "0.02";
    slider.value = String(currentPos);
    syncSliderAria(Math.round(currentPos));
    slider.addEventListener("input", function () {
      playing = false;
      if (playBtn) playBtn.textContent = "Play 1900 → 2020s";
      targetPos = parseFloat(slider.value) || 0;
      syncSliderAria(Math.max(0, Math.min(decades.length - 1, Math.round(targetPos))));
      kick();
    });
    slider.addEventListener("keydown", function (e) {
      var curIdx = Math.max(0, Math.min(decades.length - 1, Math.round(targetPos)));
      var nextIdx = null;
      if (e.key === "ArrowRight" || e.key === "ArrowUp") nextIdx = Math.min(decades.length - 1, curIdx + 1);
      else if (e.key === "ArrowLeft" || e.key === "ArrowDown") nextIdx = Math.max(0, curIdx - 1);
      else if (e.key === "PageUp") nextIdx = Math.min(decades.length - 1, curIdx + 2);
      else if (e.key === "PageDown") nextIdx = Math.max(0, curIdx - 2);
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = decades.length - 1;
      if (nextIdx !== null) {
        e.preventDefault();
        playing = false;
        if (playBtn) playBtn.textContent = "Play 1900 → 2020s";
        targetPos = nextIdx;
        slider.value = String(nextIdx);
        syncSliderAria(nextIdx);
        kick();
      }
    });
  }

  if (playBtn) {
    playBtn.addEventListener("click", function () {
      if (playing) {
        playing = false;
        playBtn.textContent = "Play 1900 → 2020s";
        return;
      }
      if (targetPos >= decades.length - 1.05 || targetPos === 5) {
        targetPos = 0;
        currentPos = 0;
        if (slider) slider.value = "0";
      }
      playing = true;
      playBtn.textContent = "Pause";
      kick();
    });
  }

  if (meterToggle) {
    meterToggle.addEventListener("click", function () {
      showAllMeters = !showAllMeters;
      renderMeters(Math.max(0, Math.min(decades.length - 1, Math.round(currentPos))));
    });
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && playing) {
      playing = false;
      if (playBtn) playBtn.textContent = "Play 1900 → 2020s";
    }
  });

  renderPos(currentPos);

  // --- Live filterable CSV table explorer ---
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
    if (!matched.length) {
      var emptyTr = document.createElement("tr");
      emptyTr.innerHTML = '<td colspan="4" style="font-style:italic;color:var(--ink-soft);">No photographs match that combination.</td>';
      tbody.appendChild(emptyTr);
      return;
    }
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
