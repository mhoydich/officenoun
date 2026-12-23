(function () {
  "use strict";
  var CA = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu", INK = "#13204d", RED = "#c92c12", $ = function (i) { return document.getElementById(i); }, T = window.TellTwo, W = 1200, H = 1500, M = 63;
  var roof = new Image(), me = document.createElement("canvas"), F = ["to", "from", "re", "a", "b", "c"], who = "", turn = 0; me.width = me.height = 32; roof.src = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAYAAABzenr0AAABl0lEQVR4XmNgGAWjYIABIyH7zx9a/Z+QGmKAoV0oVruYiNFMS8BCjOGa0qwoyq4//Y0iBuK3tznhNKqyah9OOaIcALKAVoAoB2ALAXRH4fMlPkCUA7CFALKjsEUJujwuQJQDQIYtuc6BYsbZTxCuMd9nhrOfeOF8COAA80FyhABRDoCEAAdDsrc72DxGRkiOmrNlB9hxIMtwyYEAvjSE1wFztuz4D/MpLoAeMsgAn8UwQLAcAAWjWV4gTgfEaP7AKQcKHfQEjA6IioK/CxYxMEDjHB3AogcbICYEiCqKbfpqGCamTMRqSf6cfLxyIHCkqAVnUYwTRDnZ/wdhUF3AHaD+3+n/BjANw7j4MHEQDWPjq08IpgFkYL6+E4xhAJlNLiDJAScDyzHsodQRONMAKPhBtpU25DCA0gAlAF8awJkLlu07CHZcaUPO/1PCPJTYz/ALj26isuGv+AqKHIAPEMyGIIAtFYspGzNISyuB5Z8+vcfw6u5ZDHtwtYKQAUmJkBaAJAcQ4yNSAUkOoAUYdcBoCAx4CAAABW2rJlC2WMsAAAAASUVORK5CYII=";
  /* memos that are true on any day */
  var IDEAS = [
    ["everybody", "meetings", "this could have been a memo.", "now it is.", "you're free to go."],
    ["whoever keeps fixing the clock", "the clock", "it was fine.", "now it's an hour ahead.", "thank you for the early lunch."],
    ["the group chat", "the group chat", "there are three of them now.", "nobody knows which is the real one.", "the good stuff is in the fourth."],
    ["a friend", "nothing much", "i thought of you today.", "there's no reason.", "call me whenever."],
    ["the printer", "what you did", "i only needed one copy.", "you know what you made.", "we'll keep it between us."],
    ["my neighbor", "the light you left on", "i noticed it.", "it looks nice.", "leave it."],
    ["all staff", "fridays", "still the best one.", "no changes planned.", "see you thursday, just in case."],
    ["me, from yesterday", "tomorrow", "you said tomorrow.", "it's tomorrow.", "nice try."],
    ["anybody new", "the first day", "you're doing fine.", "nobody knows where the good pens are.", "lunch is when you're hungry."],
    ["the fridge", "the yogurt", "it isn't yours.", "it isn't mine either.", "somebody should talk to the yogurt."],
    ["the plant", "your progress", "new leaf. we saw it.", "nobody helped you.", "very good."],
    ["everybody", "the weekend", "it's coming.", "that's all we have.", "hold the door."]
  ];
  function val(i) { return $(i).value.replace(/\s+/g, " ").trim() || $(i).placeholder; }
  function mine() { var v = $("from").value.replace(/\s+/g, " ").trim(); return v || "the front desk"; }
  function font(g, w, s, f) { g.font = w + " " + s + "px " + (f || "Jost") + ", " + (f ? "ui-monospace, monospace" : "Futura, sans-serif"); }
  function lines(g, t, w) { var o = [], l = ""; t.split(" ").forEach(function (x) { while (g.measureText(x).width > w) { var n = x.length; while (n > 1 && g.measureText(x.slice(0, n)).width > w) n--; if (l) { o.push(l); l = ""; } o.push(x.slice(0, n)); x = x.slice(n); } var y = l ? l + " " + x : x; if (g.measureText(y).width > w && l) { o.push(l); l = x; } else l = y; }); if (l) o.push(l); return o; }
  function one(g, t, x, y, w, size, weight) { do { font(g, weight, size); size -= 1; } while (g.measureText(t).width > w && size > 20); g.fillText(t, x, y); }
  function draw() {
    var c = $("memo"), g = c.getContext("2d"), i, addr = $("addr").checked; g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = false; g.textBaseline = "alphabetic";
    g.fillStyle = "rgba(19,32,77,.3)"; for (i = 0; i < 36; i++) { g.beginPath(); g.arc((i * 7919 + 131) % 1170 + 15, (i * 5563 + 77) % 1470 + 15, 1 + (i % 4) * 0.45, 0, 7); g.fill(); } /* it went through the copier once */
    if (roof.complete) g.drawImage(roof, 50, 40, 128, 128); g.fillStyle = INK; g.textAlign = "left"; font(g, 700, 80); g.fillText("office noun", 196, 132); g.fillStyle = RED; g.textAlign = "right"; g.fillText("memo", W - M, 132);
    g.fillStyle = INK; g.fillRect(M, 168, W - 2 * M, 9); g.textAlign = "left"; [["to", val("to")], ["from", mine()], ["re", val("re")]].forEach(function (r, k) { font(g, 600, 32, "Plex"); g.fillText(r[0], M, 236 + k * 51); one(g, r[1], 196, 237 + k * 51, W - M - 196, 40, k === 2 ? 700 : 500); }); g.fillRect(M, 372, W - 2 * M, 3);
    ["a", "b", "c"].forEach(function (id, k) {
      var y = 408 + k * 262, w = W - M - 172 - (k === 2 ? 270 : 0), s = 72, l; do { font(g, 700, s); l = lines(g, val(id), w); s -= 3; } while ((l.length > 3 || l.length * (s + 3) * 1.08 > 236) && s > 26); s += 3;
      g.fillStyle = INK; g.beginPath(); g.arc(M + 38, y + 44, 38, 0, 7); g.fill(); g.fillStyle = "#fbf8f0"; g.textAlign = "center"; font(g, 700, 48); g.fillText(String(k + 1), M + 38, y + 61); g.textAlign = "left"; g.fillStyle = INK; font(g, 700, s); l.forEach(function (t, j) { g.fillText(t, 172, y + 44 + s * 0.35 + j * s * 1.08); });
    });
    g.drawImage(me, W - M - 262, 978, 256, 256); g.fillStyle = INK; g.fillRect(M, 1234, W - 2 * M, 9);
    if (addr) { font(g, 700, 47); g.fillText("$OFFICENOUN", M, 1302); g.textAlign = "right"; font(g, 600, 27, "Plex"); g.fillText(CA, W - M, 1299); g.textAlign = "left"; font(g, 500, 26); g.fillText("where the office lives on solana. a memecoin, it promises nothing. no airdrop, no claim page.", M + 2, 1348); }
    g.fillStyle = RED; font(g, 700, 44); g.fillText("officenoun.xyz/memo", M, addr ? 1430 : 1320); g.fillStyle = INK; g.textAlign = "right"; font(g, 500, 30); g.fillText("write your own", W - M, addr ? 1428 : 1318);
  }
  function words() { return "memo: " + val("re") + "\n\n1. " + val("a") + "\n2. " + val("b") + "\n3. " + val("c") + "\n\nofficenoun.xyz/memo"; }
  function redraw() { var m = mine(); if (m !== who) { who = m; T.nounFor(m, me, function () { return mine() === m; }).then(draw); } draw(); }
  function say(t) { $("said").textContent = t; }
  function blob() { return new Promise(function (ok) { $("memo").toBlob(ok, "image/png"); }); }
  function save(b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "memo.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); say("Saved as memo.png."); }
  F.concat("addr").forEach(function (i) { $(i).addEventListener("input", redraw); });
  $("form").addEventListener("submit", function (e) { e.preventDefault(); }); $("idea").addEventListener("click", function () { turn = (turn + 1) % IDEAS.length; ["to", "re", "a", "b", "c"].forEach(function (i, k) { $(i).value = IDEAS[turn][k]; }); redraw(); });
  $("save").addEventListener("click", function () { blob().then(save); });
  $("share").addEventListener("click", function () { blob().then(function (b) { var f = new File([b], "memo.png", { type: "image/png" }); if (navigator.canShare && navigator.canShare({ files: [f] })) navigator.share({ files: [f], text: words() }).catch(function (e) { if (e && e.name !== "AbortError") save(b); }); else { save(b); say("Saved. This browser can't open a share menu, so attach it yourself."); } }); });
  $("copy").addEventListener("click", function () { if (!navigator.clipboard) return say("This browser won't let us copy. Select the words instead."); navigator.clipboard.writeText(words()).then(function () { say("Copied."); }, function () { say("That didn't copy. Try again."); }); });
  $("post").addEventListener("click", function () { say("Attach the picture in the window that opened."); open("https://x.com/intent/post?text=" + encodeURIComponent(words()), "_blank", "noopener"); });
  roof.onload = draw; Promise.all([document.fonts.load("700 60px Jost"), document.fonts.load("500 40px Jost"), document.fonts.load("600 30px Plex")]).then(redraw, redraw);
})();
