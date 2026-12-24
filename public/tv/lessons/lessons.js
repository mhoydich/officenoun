// the school, by the clock: a slide, what it is, something to try. half a minute, then the next one
(function () {
  "use strict";
  var C = window.CHANNELS, $ = function (i) { return document.getElementById(i); }, hall = $("hall"), L = null, was = "", loud = false, AC = null, fan = null;
  function fit() { hall.style.setProperty("--s", Math.min(innerWidth / 1280, innerHeight / 720)); } addEventListener("resize", fit); fit();
  function clunk() {
    if (!loud || !AC) return; [[0, 2200, .03, .10], [.055, 420, .09, .16], [.1, 3000, .02, .07]].forEach(function (k) {
      var n = AC.sampleRate * k[2] | 0, b = AC.createBuffer(1, n, AC.sampleRate), x = b.getChannelData(0); for (var i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2); var s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); f.type = "bandpass"; f.frequency.value = k[1]; f.Q.value = .8; g.gain.value = k[3]; s.buffer = b; s.connect(f); f.connect(g); g.connect(AC.destination); s.start(AC.currentTime + k[0]);
    });
  }
  function hum(on) {
    if (on && !fan) { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); var n = AC.sampleRate * 3, b = AC.createBuffer(1, n, AC.sampleRate), x = b.getChannelData(0), y = 0; for (var i = 0; i < n; i++) { y += .05 * (Math.random() * 2 - 1 - y); x[i] = y; } for (i = 0; i < 4000; i++) { var q = i / 4000; x[i] = x[i] * q + x[n - 4000 + i] * (1 - q); } fan = AC.createBufferSource(); var g = AC.createGain(); g.gain.value = .11; fan.buffer = b; fan.loop = true; fan.loopEnd = (n - 4000) / AC.sampleRate; fan.connect(g); g.connect(AC.destination); fan.start(); }
    else if (!on && fan) { fan.stop(); fan = null; }
  }
  window.tvSound = function (on) { if (on !== undefined && on !== loud) { loud = on; hum(on); } return loud; };
  function words(t, lead) { var e = $("words"); e.textContent = ""; if (lead) { var b = document.createElement("b"); b.textContent = lead; e.append(b); } e.append(t); }
  function tick() {
    if (!L) return; var s = C.lesson(Date.now(), L.length), x = L[s.i], k = s.i + "." + s.part; if (k === was) return; var turn = was.split(".")[0] !== String(s.i); was = k;
    if (turn) {
      hall.classList.add("dark"); clunk(); var i = new Image(); i.onload = i.onerror = function () { setTimeout(function () { $("slide").src = i.src; hall.classList.remove("dark"); }, 110); }; i.src = "cards/" + x.card; new Image().src = "cards/" + L[(s.i + 1) % L.length].card;
      $("which").textContent = "lesson " + (s.i + 1) + " of " + L.length; $("title").textContent = x.title; $("when").textContent = x.when; $("next").textContent = "next: " + L[(s.i + 1) % L.length].title; hall.classList.toggle("small", x.title.length > 26 || x.try.length > 170);
    }
    if (s.part === 0) words(""); else if (s.part === 1) words(x.short); else words(x.try, "try this");
  }
  fetch("lessons.json").then(function (r) { return r.json(); }).then(function (d) { L = d.lessons; tick(); setInterval(tick, 250); }).catch(function () { $("title").textContent = "no school today."; });
})();
