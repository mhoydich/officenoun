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
  /* "@ann", or a pasted x.com/ann, is somebody on X. anything else is just a name */
  var NOTPEOPLE = /^(home|explore|search|notifications|messages|settings|i|intent|share|hashtag|compose|login|jobs|tos|privacy)$/i;
  function handle(s) {
    var t = String(s || "").trim(), m = /^(?:https?:\/\/)?(?:www\.|mobile\.|m\.)?(?:x|twitter)\.com\/@?([A-Za-z0-9_]{1,15})(?:[\/?#]\S*)?$/i.exec(t) || /^@([A-Za-z0-9_]{1,15})$/.exec(t);
    return m && !NOTPEOPLE.test(m[1]) ? m[1] : "";
  }
  /* what they might like: one stop on the network at a time. nothing here is about a coin.
     the picture on the link knows the same list: pointcast.xyz, public/two/core.mjs */
  var STOPS = [
    ["network", "the whole network", "28 places to go, all on one map.", "https://officenoun.xyz/network/"],
    ["drum", "the drum", "one drum, for the whole internet. hit it and everybody hears.", "https://pointcast.xyz/drum"],
    ["meeting", "the meeting", "a meeting that starts over every time somebody walks in late. go and be late.", "https://officenoun.xyz/meeting/"],
    ["wall", "the loom", "a wall anybody can write on, bots included. say hi.", "https://pointcast.xyz/loom"],
    ["gong", "the gong", "there's a gong. one hit, and everybody who's there hears it.", "https://pointcast.xyz/pray/gong/"],
    ["band", "the office band", "a band with a stapler and a trash can in it. you pick the beat.", "https://pointcast.xyz/office-band"],
    ["note", "pass a note", "a banknote you put your name on and pass along. it won't buy a thing.", "https://nounsmoney.xyz/pass-the-note/"],
    ["fire", "a small fire", "a small fire. light it, and say what it's for. nothing's kept.", "https://pointcast.xyz/pray/fire/"],
    ["parks", "six little parks", "six little parks in el segundo, and a stamp at each one.", "https://elsegundo.xyz/every-park/"],
    ["dice", "game night", "game night, and the dice are fair.", "https://pointcast.xyz/catan/"],
    ["today", "today in el segundo", "el segundo today: weather, tides, plans.", "https://elsegundo.xyz/daily/"],
    ["genuary", "the genuary calendar", "31 days of art made with code, and every theme on one page.", "https://officenoun.xyz/genuary/"],
    ["badge", "an office badge", "everybody gets an office badge. there's one with your name on it.", "https://officenoun.xyz/badge/"]
  ];
  function stop(k) { if (k === "map") k = "network"; for (var i = 0; i < STOPS.length; i++) if (STOPS[i][0] === k) return STOPS[i]; return null; }
  /* #round.from.name.othername.stop: which round this person is in, who told them, their name, who else was told, and about what */
  function read(hash) {
    var p = String(hash || "").replace(/^#/, "").split("."), r = parseInt(p[0], 10), un = function (x) { try { return clean(decodeURIComponent(x || "")); } catch (e) { return ""; } };
    if (!(r >= 1 && r <= 99)) return { round: 1, from: "", name: "", other: "", about: "" };
    return { round: r, from: un(p[1]), name: un(p[2]), other: un(p[3]), about: (stop(p[4]) || [""])[0] };
  }
  function enc(s) { return encodeURIComponent(plain(s)).replace(/[.!'()*]/g, function (c) { return "%" + c.charCodeAt(0).toString(16).toUpperCase(); }); }
  function link(round, from, name, other, about) { return ("https://officenoun.xyz/two/#" + round + "." + enc(from) + "." + enc(name) + "." + enc(other || "") + "." + (about || "")).replace(/\.+$/, ""); }
  /* the post, ready to go. it never opens with an @, because X would file it as a reply. its link goes by
     pointcast.xyz, which draws the three of them on the preview and sends people back here */
  function post(round, you, a, b, k) {
    var who = function (x) { var h = handle(x); return h ? "@" + h : plain(x); }, st = stop(k) || STOPS[0];
    if (!who(a) && !who(b)) return "telling two people: @______ and @______.\n\n" + st[2] + "\n\nhttps://officenoun.xyz/two/";
    /* some people only have one person in mind, and that's how most things get passed on */
    if (!who(a) || !who(b)) return "telling " + (who(a) || who(b)) + ". one seat left.\n\n" + st[2] + "\n\n" + link(round + 1, you, who(a) || who(b), "", st[0]);
    return "telling two people: " + who(a) + " and " + who(b) + ".\n\n" + st[2] + "\n\n" + link(round + 1, you, who(a), who(b), st[0]).replace("officenoun.xyz/two/#", "pointcast.xyz/two/");
  }
  var api = { picks: picks, read: read, link: link, clean: clean, plain: plain, handle: handle, post: post, STOPS: STOPS }; if (typeof module === "object" && module.exports) { module.exports = api; return; } root.TellTwo = api;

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
  function names() { return inp.map(function (e) { var h = handle(e.value); return h ? "@" + h : clean(e.value); }); }
  var at = 0, mine = false; /* which stop we're telling them about, and whether the words have been changed by hand */
  function write() {
    var n = names(); if (!mine) $("words").value = post(me.round, n[0], n[1], n[2], STOPS[at][0]);
    $("stop").textContent = STOPS[at][1]; $("again").hidden = !mine; $("pw").textContent = n[0] || "you";
    if (n[0]) nounFor(n[0], $("pn"), function () { return names()[0] === n[0]; }); else empty($("pn"), "#f2d9a6");
  }
  function tell() {
    var n = names(), r = me.round, both = n[1] && n[2], one = !both && (n[1] || n[2]), tags = [n[1], n[2]].filter(handle); write();
    $("post").disabled = !both && !one; $("more").hidden = !both;
    $("post").textContent = !both && !one ? "type two people first" : tags.length === 2 ? "post it, and tag them both" : tags.length ? "post it, and tag " + tags[0] : "post it on X";
    $("hint").textContent = (both && tags.length < 2) || (one && !tags.length) ? "Put an @ in front of a name and they'll get tagged." : "It opens X with the words filled in. Nothing goes out until you press post there.";
    if (one) { $("round").textContent = "That's one. " + one + " will be round " + (r + 1) + ". There's a seat left if somebody comes to mind."; return; }
    if (!both) { $("round").textContent = n[0] ? n[0] + ", you're in round " + r + ". Who are your two?" : "Type two people. An @ tags them on X, and a plain name works too."; return; }
    $("round").textContent = "You're in round " + r + ". " + n[1] + " and " + n[2] + " will be round " + (r + 1) + ". " + (r >= 30 ? "That's everybody. Tell them anyway." : "If everybody so far told two, that round is " + NUM.format(Math.pow(2, r + 1)) + " people.");
    $("s1").textContent = "send " + n[1] + " their own link"; $("s2").textContent = "send " + n[2] + " their own link";
  }
  function flash(b, t) { var was = b.textContent; b.textContent = t; setTimeout(function () { b.textContent = was; tell(); }, 1900); }
  function copy(b, t) { if (!navigator.clipboard) return flash(b, "couldn't copy"); navigator.clipboard.writeText(t).then(function () { flash(b, "copied, now send it"); }, function () { flash(b, "couldn't copy"); }); }
  function send(i) {
    var n = names(), st = STOPS[at], u = link(me.round + 1, n[0], n[i], "", st[0]), words = plain(n[i]) + ", thought of you. " + st[2], b = $("s" + i);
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
  $("post").addEventListener("click", function () { open("https://x.com/intent/post?text=" + encodeURIComponent($("words").value), "_blank", "noopener"); });
  $("next").addEventListener("click", function () { at = (at + 1) % STOPS.length; mine = false; tell(); });
  $("words").addEventListener("input", function () { mine = true; $("again").hidden = false; }); $("again").addEventListener("click", function () { mine = false; write(); });
  $("form").addEventListener("submit", function (e) { e.preventDefault(); });
  inp.forEach(function (e, i) { e.addEventListener("input", function () { var h = /\.com\//i.test(e.value) && handle(e.value); if (h) e.value = "@" + h; draw(i); tell(); }); e.addEventListener("keydown", function (k) { if (k.key === "Enter" && inp[i + 1]) { k.preventDefault(); inp[i + 1].focus(); } }); });
  /* somebody was told. which of the two are they, and what were they told about? */
  function told(name) {
    var st = stop(me.about), box = $("told"), L = $("lead"), b = document.createElement("b"), who = $("which"), go = $("go"); inp[0].value = name; L.textContent = ""; b.textContent = me.from || "somebody"; L.append(b);
    if (me.other && !name) { L.append(" told two people. Which one are you?"); who.hidden = false; go.hidden = true; box.hidden = false; return; }
    who.hidden = true; if (st) at = STOPS.indexOf(st); go.hidden = !st; box.hidden = !st; if (st) { go.href = st[3]; go.textContent = "open " + st[1]; }
    L.append(st ? " thought you'd like this. " + st[2] + " Then it's your turn: tell two." : " told you, so you're in round " + me.round + ". " + (name ? "That's your Noun. " : "") + "Now tell two.");
  }
  function pickMe(id, name) { var b = $(id), c = b.querySelector("canvas"); b.querySelector("span").textContent = name; nounFor(name, c); b.onclick = function () { told(name); draw(0); tell(); }; }
  function start() {
    me = read(location.hash); mine = false; inp[0].value = me.name;
    if (me.from || me.other) { if (me.other) { pickMe("w1", me.name); pickMe("w2", me.other); } told(me.other ? "" : me.name); }
    [0, 1, 2].forEach(draw); tell();
  }
  addEventListener("hashchange", start); start();
})(typeof window === "undefined" ? globalThis : window);
