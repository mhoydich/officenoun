// the office plant. as many leaves as there've been days, the light out of the window's the light in el segundo, and now and then somebody comes to look
(function () {
  "use strict";
  var C = window.CHANNELS, cv = document.getElementById("c"), g = cv.getContext("2d"), crew = new Image(), calm = matchMedia("(prefers-reduced-motion: reduce)"); crew.src = "../crew.png";
  function rnd(n) { var x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16; return (x >>> 0) / 4294967296; }
  function mix(a, b, k) { var p = function (h, i) { return parseInt(h.slice(i, i + 2), 16); }, o = "#"; for (var i = 1; i < 7; i += 2) o += Math.round(p(a, i) + (p(b, i) - p(a, i)) * k).toString(16).padStart(2, "0"); return o; }
  /* hour, top of the sky, bottom of it, the wall, how bright the room is */
  var DAY = [[0, "#0b1533", "#1c2d63", "#1b2550", 0], [5.6, "#13204d", "#33488f", "#202c5c", .05], [6.8, "#5b6fc4", "#ffb98f", "#4a5590", .5], [8.5, "#8fb4ff", "#ffe6c0", "#c9d3f5", .95], [15, "#7fb0ff", "#fff1d4", "#cfd8f6", 1], [16.3, "#6f8fe0", "#ffc27a", "#c3b6d6", .8], [16.9, "#4d57a8", "#ff7f50", "#7a6aa0", .45], [17.6, "#1f2f6c", "#8a5a9c", "#2d3468", .12], [19, "#0f1a40", "#1c2d63", "#1d2753", 0], [24, "#0b1533", "#1c2d63", "#1b2550", 0]];
  function light(h) { var i = 0; while (i < DAY.length - 2 && DAY[i + 1][0] <= h) i++; var a = DAY[i], b = DAY[i + 1], k = (h - a[0]) / (b[0] - a[0]); return { top: mix(a[1], b[1], k), low: mix(a[2], b[2], k), wall: mix(a[3], b[3], k), k: a[4] + (b[4] - a[4]) * k }; }
  var STEMS = 9, PX = 640, PY = 520;
  function stem(s, t) { var a = (s - (STEMS - 1) / 2) / ((STEMS - 1) / 2), sway = Math.sin(t / 2600 + s * 1.7) * 3, L = 372 - Math.abs(a) * 96 + rnd(s + 77) * 26; return { x1: PX + a * 34, y1: PY, cx: PX + a * 96, cy: PY - L * .62, x2: PX + a * 272 + sway, y2: PY - L * (1 - Math.abs(a) * .34) + Math.abs(sway) * .4 }; }
  function on(q, k) { var u = 1 - k; return [u * u * q.x1 + 2 * u * k * q.cx + k * k * q.x2, u * u * q.y1 + 2 * u * k * q.cy + k * k * q.y2, Math.atan2(2 * u * (q.cy - q.y1) + 2 * k * (q.y2 - q.cy), 2 * u * (q.cx - q.x1) + 2 * k * (q.x2 - q.cx))]; }
  function leaf(x, y, a, s, c, rib) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(s * .2, -s * .42, s * .72, -s * .4, s, 0); g.bezierCurveTo(s * .72, s * .3, s * .22, s * .34, 0, 0); g.fill(); g.strokeStyle = rib; g.lineWidth = 2; g.beginPath(); g.moveTo(s * .06, 0); g.lineTo(s * .84, 0); g.stroke(); g.restore(); }
  function paint(ms) {
    var p = C.plant(ms), l = light(p.hour), t = calm.matches ? 0 : ms, night = 1 - l.k;
    g.fillStyle = l.wall; g.fillRect(0, 0, 1280, 720);
    /* the window, with the sea in it */
    var s = g.createLinearGradient(0, 60, 0, 430); s.addColorStop(0, l.top); s.addColorStop(1, l.low); g.fillStyle = "#33488f"; g.fillRect(262, 34, 756, 506); g.fillStyle = s; g.fillRect(280, 52, 720, 470);
    if (night > .8) { g.fillStyle = "#ffeecb"; for (var i = 0; i < 26; i++) { g.globalAlpha = (night - .8) * 4 * (.4 + .5 * rnd(i + 9)); g.fillRect(290 + rnd(i) * 700, 62 + rnd(i + 200) * 260, 3, 3); } g.globalAlpha = 1; }
    g.fillStyle = mix("#1b2a5c", "#4f7fd6", l.k); g.fillRect(280, 430, 720, 92); g.fillStyle = mix("#182552", "#3f6cc4", l.k); g.fillRect(280, 470, 720, 52);
    g.fillStyle = "#33488f"; g.fillRect(632, 52, 16, 470); g.fillStyle = mix("#24367a", "#4a60ad", l.k); g.fillRect(150, 540, 980, 34); g.fillStyle = "#1c2a5e"; g.fillRect(150, 574, 980, 10);
    /* whoever's come to look. one every two minutes, for forty seconds */
    var v = Math.floor(ms / 12e4), q = ms / 1000 - v * 120, w = Math.floor(rnd(v) * 10), left = rnd(v + 5) < .5; if (!calm.matches && q < 44) { var go = q < 6 ? q / 6 : q > 38 ? 1 - (q - 38) / 6 : 1, home = left ? -200 : 1288, spot = left ? 172 : 916, x = home + (spot - home) * go, bob = go < 1 ? (Math.floor(q * 4) % 2 ? -4 : 0) : 0; g.imageSmoothingEnabled = false; g.drawImage(crew, w * 32, 0, 32, 32, Math.round(x), 540 - 192 + bob, 192, 192); g.imageSmoothingEnabled = true; }
    /* the plant */
    var n = p.leaves, levels = Math.ceil(n / STEMS), young = Math.min(1, (86400 - p.left) / 900), S = []; g.lineCap = "round"; for (i = 0; i < STEMS; i++) { S[i] = stem(i, t); g.strokeStyle = mix("#1b4a3c", "#2f7d5b", l.k); g.lineWidth = 7; g.beginPath(); g.moveTo(S[i].x1, S[i].y1); g.quadraticCurveTo(S[i].cx, S[i].cy, S[i].x2, S[i].y2); g.stroke(); }
    var GREEN = ["#2f8f6b", "#3aa57c", "#257a5a", "#57ad5d"]; for (i = 0; i < n; i++) { var k = Math.floor(i / STEMS), at = .16 + .84 * (levels > 1 ? k / (levels - 1) : 1), o = on(S[(i * 4) % STEMS], Math.min(1, at + rnd(i + 31) * .03)), side = (k + i) % 2 ? 1 : -1, newest = i === n - 1, size = (50 + rnd(i + 400) * 24) * (newest ? .3 + .42 * young : n - i < 6 ? .82 : 1), a = o[2] + side * (.62 + rnd(i + 90) * .62) * (at > .97 ? .35 : 1) + Math.sin(t / 1900 + i) * .025; leaf(o[0], o[1], a, size, mix(mix("#0d2b2c", "#0f3a35", .5), newest ? "#a9dd74" : GREEN[Math.floor(rnd(i + 7) * 4)], .34 + .66 * l.k), mix("#16413a", "#8fd0a8", .2 + .5 * l.k)); }
    /* the pot */
    g.fillStyle = mix("#6b2e25", "#d9653f", .3 + .7 * l.k); g.beginPath(); g.moveTo(560, 456); g.lineTo(720, 456); g.lineTo(700, 541); g.lineTo(580, 541); g.fill(); g.fillStyle = mix("#7d382b", "#ee7a50", .3 + .7 * l.k); g.fillRect(550, 440, 180, 30);
    /* the count */
    g.fillStyle = "#0b1533"; g.fillRect(0, 616, 1280, 104); g.fillStyle = "#ffeecb"; g.font = "700 46px Jost, sans-serif"; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(n + " leaves.", 64, 670); g.fillStyle = "#8fb4ff"; g.font = "500 32px Jost, sans-serif"; g.textAlign = "right"; g.fillText("the next one’s in " + C.long(p.left) + ".", 1216, 671);
  }
  window.tvSound = function () { return true; }; window.plantAt = paint;
  function run() { paint(Date.now()); } run(); setInterval(run, calm.matches ? 5000 : 80); if (document.fonts) document.fonts.load("700 46px Jost").then(run);
})();
