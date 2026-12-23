(function (root) {
  "use strict";
  /* A name's Noun, the same one the show's credits give it: sha-256 of the name seeds a Mersenne Twister, which picks each part. */
  function twister(seed) {
    var N = 624, s = new Uint32Array(N), i, k, p = N, m = Math.imul;
    s[0] = 19650218; for (i = 1; i < N; i++) s[i] = (m(1812433253, s[i - 1] ^ (s[i - 1] >>> 30)) + i) >>> 0;
    i = 1; for (k = N; k; k--) { s[i] = ((s[i] ^ m(s[i - 1] ^ (s[i - 1] >>> 30), 1664525)) + seed) >>> 0; if (++i >= N) { s[0] = s[N - 1]; i = 1; } }
    for (k = N - 1; k; k--) { s[i] = ((s[i] ^ m(s[i - 1] ^ (s[i - 1] >>> 30), 1566083941)) - i) >>> 0; if (++i >= N) { s[0] = s[N - 1]; i = 1; } }
    s[0] = 0x80000000;
    return function (bits) {
      if (p >= N) { for (var q = 0; q < N; q++) { var y = (s[q] & 0x80000000) | (s[(q + 1) % N] & 0x7fffffff); s[q] = (s[(q + 397) % N] ^ (y >>> 1) ^ (y & 1 ? 0x9908b0df : 0)) >>> 0; } p = 0; }
      var z = s[p++]; z ^= z >>> 11; z ^= (z << 7) & 0x9d2c5680; z ^= (z << 15) & 0xefc60000; z ^= z >>> 18; return (z >>> 0) >>> (32 - bits);
    };
  }
  function picks(seed, sizes) { var r = twister(seed); return sizes.map(function (n) { var b = 32 - Math.clz32(n), v = r(b); while (v >= n) v = r(b); return v; }); }
  function clean(s) { return String(s || "").replace(/[\u0000-\u001f\u007f<>"]/g, "").replace(/\s+/g, " ").trim().slice(0, 24); }
  function plain(s) { return clean(s).replace(/^@+/, ""); }
  /* #round.from.name: which round this person is in, who told them, and their name */
  function read(hash) {
    var p = String(hash || "").replace(/^#/, "").split("."), r = parseInt(p[0], 10), un = function (x) { try { return clean(decodeURIComponent(x || "")); } catch (e) { return ""; } };
    return r >= 1 && r <= 99 ? { round: r, from: un(p[1]), name: un(p[2]) } : { round: 1, from: "", name: "" };
  }
  function enc(s) { return encodeURIComponent(clean(s)).replace(/\./g, "%2E"); }
  function link(round, from, name) { return "https://officenoun.xyz/two/#" + round + "." + enc(from) + "." + enc(name); }
  var api = { picks: picks, read: read, link: link, clean: clean, plain: plain }; if (typeof module === "object" && module.exports) { module.exports = api; return; } root.TellTwo = api;

  var D = root.OfficeStaffData, KINDS = [D.images.bodies, D.images.accessories, D.images.heads, D.images.glasses], $ = function (i) { return document.getElementById(i); }, me = read(location.hash), inp = [0, 1, 2].map(function (i) { return $("i" + i); }), can = [0, 1, 2].map(function (i) { return $("n" + i); }), NUM = new Intl.NumberFormat("en-US");
  function paint(c, idx) {
    var g = c.getContext("2d"), im = g.createImageData(32, 32), o = im.data; g.clearRect(0, 0, 32, 32); if (!idx) return;
    idx.forEach(function (n, kind) {
      var h = KINDS[kind][n][1], b = function (i) { return parseInt(h.slice(i * 2, i * 2 + 2), 16); }, right = b(2), left = b(4), x = left, y = b(1), i, run, col, q, len = h.length / 2;
      for (i = 5; i < len; i += 2) { run = b(i); col = b(i + 1); while (run-- > 0) { if (col) { var p = D.palette[col]; q = (y * 32 + x) * 4; o[q] = parseInt(p.slice(0, 2), 16); o[q + 1] = parseInt(p.slice(2, 4), 16); o[q + 2] = parseInt(p.slice(4, 6), 16); o[q + 3] = 255; } if (++x >= right) { x = left; y++; } } }
    });
    g.putImageData(im, 0, 0);
  }
  /* before anybody types, a quiet outline of who could be there */
  function empty(c, col) { var g = c.getContext("2d"); g.clearRect(0, 0, 32, 32); g.fillStyle = col; g.fillRect(9, 8, 15, 13); g.fillRect(9, 21, 14, 11); }
  function nounFor(n, c, still) {
    return crypto.subtle.digest("SHA-256", new TextEncoder().encode(plain(n).toLowerCase())).then(function (d) {
      if (still && !still()) return; var p = picks(new DataView(d).getUint32(0), KINDS.map(function (k) { return k.length; }));
      if (KINDS[2][p[2]][0] === "void") p[2] = (p[2] + 1) % KINDS[2].length; /* that one is a dotted outline, and it looks like glasses on their own */ paint(c, p);
    });
  }
  api.nounFor = nounFor; if (!inp[0]) return; /* other pages borrow the Nouns and stop here */
  function draw(i) { var n = plain(inp[i].value); if (!n) return empty(can[i], ["#f2d9a6", "#62bda7", "#ef8b9d"][i]); nounFor(n, can[i], function () { return plain(inp[i].value) === n; }); }
  function names() { return inp.map(function (e) { return clean(e.value); }); }
  function tell() {
    var n = names(), r = me.round, all = n[0] && n[1] && n[2]; $("btns").hidden = !all;
    if (!all) { $("round").textContent = n[0] ? n[0] + ", you're in round " + r + ". Who are your two?" : "Type three names. A name always gets the same Noun."; return; }
    $("round").textContent = "You're in round " + r + ". " + n[1] + " and " + n[2] + " will be round " + (r + 1) + ". " + (r >= 30 ? "That's everybody. Tell them anyway." : "If everybody so far told two, that round is " + NUM.format(Math.pow(2, r + 1)) + " people.");
    $("s1").textContent = "send " + n[1] + " their link"; $("s2").textContent = "send " + n[2] + " their link";
  }
  function flash(b, t) { var was = b.textContent; b.textContent = t; setTimeout(function () { b.textContent = was; tell(); }, 1900); }
  function copy(b, t) { if (!navigator.clipboard) return flash(b, "couldn't copy"); navigator.clipboard.writeText(t).then(function () { flash(b, "copied, now send it"); }, function () { flash(b, "couldn't copy"); }); }
  function send(i) {
    var n = names(), u = link(me.round + 1, n[0], n[i]), words = n[i] + ", i told you. you get a noun, then you tell two.", b = $("s" + i);
    if (navigator.share && matchMedia("(pointer:coarse)").matches) navigator.share({ text: words, url: u }).catch(function (e) { if (e && e.name !== "AbortError") copy(b, words + " " + u); }); else copy(b, words + " " + u);
  }
  function fit(g, t, w, size, weight) { do { g.font = weight + " " + size + "px Jost, Futura, sans-serif"; size -= 2; } while (g.measureText(t).width > w && size > 18); }
  function picture() {
    return Promise.all([document.fonts.load("700 60px Jost"), document.fonts.load("500 40px Jost")]).then(function () {
      var c = document.createElement("canvas"), g, n = names(), I = "#13204d"; c.width = 1200; c.height = 1500; g = c.getContext("2d"); g.fillStyle = "#ffb81f"; g.fillRect(0, 0, 1200, 1500);
      g.fillStyle = I; g.fillRect(50, 250, 1100, 1040); g.fillStyle = "#ffeecb"; g.fillRect(66, 266, 1068, 540); g.fillStyle = "#79d3bd"; g.fillRect(66, 822, 526, 452); g.fillStyle = "#ff9fb0"; g.fillRect(608, 822, 526, 452);
      g.imageSmoothingEnabled = false; g.drawImage(can[0], 392, 296, 416, 416); g.drawImage(can[1], 185, 868, 288, 288); g.drawImage(can[2], 727, 868, 288, 288);
      g.fillStyle = I; g.fillRect(66, 712, 1068, 94); g.fillRect(66, 1156, 526, 118); g.fillRect(608, 1156, 526, 118); g.textAlign = "center"; g.fillStyle = "#ffeecb"; fit(g, n[0], 1000, 62, 700); g.fillText(n[0], 600, 780); fit(g, n[1], 480, 56, 700); g.fillText(n[1], 329, 1234); fit(g, n[2], 480, 56, 700); g.fillText(n[2], 871, 1234);
      g.textAlign = "left"; g.fillStyle = I; g.font = "700 190px Jost, Futura, sans-serif"; g.fillText("tell two.", 44, 196); g.textAlign = "right"; g.font = "700 60px Jost, Futura, sans-serif"; g.fillText("round " + me.round, 1150, 190);
      g.textAlign = "left"; g.font = "700 74px Jost, Futura, sans-serif"; g.fillText("officenoun.xyz/two", 50, 1390); g.font = "500 38px Jost, Futura, sans-serif"; g.fillText("you get a noun. they each get a noun. then they tell two.", 52, 1448);
      return new Promise(function (ok) { c.toBlob(ok, "image/png"); });
    });
  }
  function save(blob) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "tell-two.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }
  $("s1").addEventListener("click", function () { send(1); }); $("s2").addEventListener("click", function () { send(2); });
  $("pic").addEventListener("click", function () { var b = this; picture().then(function (p) { save(p); flash(b, "saved"); }); });
  $("post").addEventListener("click", function () { var n = names(); open("https://x.com/intent/post?text=" + encodeURIComponent("i told " + n[1] + " and " + n[2] + ". that's round " + me.round + " of 30.\n\ntell two people: officenoun.xyz/two"), "_blank", "noopener"); });
  $("form").addEventListener("submit", function (e) { e.preventDefault(); });
  inp.forEach(function (e, i) { e.addEventListener("input", function () { draw(i); tell(); }); e.addEventListener("keydown", function (k) { if (k.key === "Enter" && inp[i + 1]) { k.preventDefault(); inp[i + 1].focus(); } }); });
  function start() { me = read(location.hash); inp[0].value = me.name; if (me.from) { var L = $("lead"), b = document.createElement("b"); b.textContent = me.from; L.textContent = ""; L.append(b, " told you, so you're in round " + me.round + ". " + (me.name ? "That's your Noun. " : "") + "Now tell two."); } [0, 1, 2].forEach(draw); tell(); }
  addEventListener("hashchange", start); start();
})(typeof window === "undefined" ? globalThis : window);
