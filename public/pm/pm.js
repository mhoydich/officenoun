(function (root) {
  "use strict";
  var FLOORS = { L: ["https://officenoun.xyz/desk/", "The lobby. A memecoin lives down here. It promises nothing."], 1: ["https://elsegundo.xyz/", "Floor 1, El Segundo. The town it all comes from."], 2: ["https://pointcast.xyz/loom?to=%23officenoun", "Floor 2, the Loom. A message board, people and bots."], 3: ["https://pointcast.xyz/drum", "Floor 3, the drum. Tap it. Everybody there hears it."], 4: ["https://pointcast.xyz/pray/", "Floor 4, the prayer room. A fire, a bell, some quiet."], 5: ["https://elsegundo.xyz/university/", "Floor 5, the university. Short picture lessons in AI."], 6: ["https://nounsmoney.xyz/", "Floor 6, Nouns Money. Paper money you can print."] };
  function tidy(s) { return String(s || "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 18); }
  function hello(n) { return n ? "morning, " + n + "." : "what's your name?"; }
  var api = { FLOORS: FLOORS, tidy: tidy, hello: hello }; if (typeof module === "object" && module.exports) { module.exports = api; return; }

  var $ = function (i) { return document.getElementById(i); }, T = root.TellTwo, c = $("scene"), g = c.getContext("2d"), W = 1200, H = 900, INK = "#13204d", CREAM = "#ffeecb", you = document.createElement("canvas"), me = new Image(), seq = 0; you.width = you.height = 32;
  function font(w, s) { g.font = w + " " + s + "px Jost, Futura, sans-serif"; }
  function fit(t, x, y, w, size) { do { font(700, size); size -= 2; } while (g.measureText(t).width > w && size > 24); g.fillText(t, x, y); }
  /* the pm on the left, and whoever is typing on the right */
  function draw() {
    var n = tidy($("name").value), base = 792, bars = [[0, 170], [86, 300], [172, 235], [258, 390], [344, 210], [430, 330], [516, 450], [602, 260], [688, 360], [774, 190], [860, 300], [946, 420], [1032, 240], [1118, 330]];
    g.fillStyle = CREAM; g.fillRect(0, 0, W, H); g.fillStyle = "#f7d896"; bars.forEach(function (b) { g.fillRect(b[0] + 4, base - b[1], 76, b[1]); }); g.fillStyle = INK; g.fillRect(0, base, W, H - base); g.imageSmoothingEnabled = false;
    if (me.complete) g.drawImage(me, 20, base - 512, 512, 512);
    if (n) g.drawImage(you, 640, base - 512, 512, 512); else { g.save(); g.strokeStyle = INK; g.lineWidth = 6; g.setLineDash([16, 14]); g.strokeRect(784, base - 384, 240, 208); g.strokeRect(784, base - 176, 224, 173); g.restore(); font(700, 84); g.textAlign = "center"; g.fillStyle = INK; g.fillText("you?", 902, base - 254); }
    g.textAlign = "left"; font(700, 74); var say = hello(n), w = Math.min(720, g.measureText(say).width + 76); g.fillStyle = INK; g.fillRect(40, 40, w, 150); g.beginPath(); g.moveTo(270, 186); g.lineTo(270, 250); g.lineTo(344, 186); g.fill(); g.fillStyle = CREAM; fit(say, 78, 138, w - 74, 74);
    g.fillStyle = "#ffb81f"; fit("officenoun.xyz/pm", 40, 862, 460, 46); if (n) { g.fillStyle = CREAM; g.textAlign = "right"; fit(n + ", first day", 1160, 862, 600, 46); g.textAlign = "left"; } $("save").disabled = !n;
  }
  function type() { var n = tidy($("name").value), s = ++seq; if (!n) return draw(); T.nounFor(n, you, function () { return s === seq; }).then(function () { if (s === seq) draw(); }); }
  $("form").addEventListener("submit", function (e) { e.preventDefault(); $("name").blur(); }); $("name").addEventListener("input", type); me.onload = type; me.src = "pm.png"; if (document.fonts) document.fonts.load("700 74px Jost").then(type, type);
  $("save").addEventListener("click", function () { c.toBlob(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "first-day.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }); });

  /* four sounds, made on the spot */
  var ac = null;
  function on() { var A = root.AudioContext || root.webkitAudioContext; if (!A) return null; if (!ac) ac = new A(); if (ac.state === "suspended") ac.resume(); return ac; }
  function tone(type, from, to, len, vol) { var o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len * .7); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(ac.destination); o.start(t); o.stop(t + len); }
  function hiss(hz, len, vol) { var n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0), i, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(), t = ac.currentTime; for (i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; s.buffer = b; f.type = "highpass"; f.frequency.value = hz; v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(v).connect(ac.destination); s.start(t); }
  var HIT = { boom: function () { tone("sine", 150, 42, .42, .9); }, tss: function () { hiss(7000, .12, .4); }, clap: function () { hiss(1400, .2, .6); tone("triangle", 220, 120, .12, .3); }, bonk: function () { tone("square", 560, 540, .2, .18); tone("square", 845, 820, .16, .14); } };
  [].forEach.call(document.querySelectorAll(".pads button"), function (b) {
    function hit() { if (on()) HIT[b.dataset.hit](); b.classList.add("hit"); setTimeout(function () { b.classList.remove("hit"); }, 110); }
    b.addEventListener("pointerdown", function (e) { e.preventDefault(); hit(); }); b.addEventListener("click", function (e) { if (!e.detail) hit(); });
  });

  /* the elevator */
  var car = $("car"), img = $("floor"), keys = [].slice.call(document.querySelectorAll(".keys button")), busy = 0;
  function ride(k) {
    var f = FLOORS[k], turn = ++busy, next = new Image(); keys.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.f === k)); }); car.classList.add("shut");
    var shut = new Promise(function (r) { setTimeout(r, 460); }), got = new Promise(function (r) { next.onload = next.onerror = r; }); next.src = "f-" + k.toLowerCase() + ".png";
    Promise.all([shut, got]).then(function () { if (turn !== busy) return; img.src = next.src; img.alt = f[1]; $("out").href = f[0]; $("said").textContent = f[1]; car.classList.remove("shut"); if (on()) tone("sine", 880, 878, .5, .12); });
  }
  keys.forEach(function (b) { b.addEventListener("click", function () { ride(b.dataset.f); }); });
})(typeof window === "undefined" ? globalThis : window);
