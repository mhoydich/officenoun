// the train, by the clock. the pieces are plain files, so there's nobody to ask and it's the same train for everybody
(function () {
  "use strict";
  var C = window.CHANNELS, tv = document.getElementById("tv"), off = document.getElementById("off"), hls = null, away = 0;
  function say(t) { off.textContent = t || ""; off.hidden = !t; }
  function go() { var p = tv.play(); if (p && p.catch) p.catch(function () { tv.muted = true; tv.play().catch(function () { }); }); }
  function board() {
    var t = C.trip(Date.now()); if (hls) hls.destroy(); hls = new window.Hls({ startPosition: t.at, maxBufferLength: 40, backBufferLength: 20 });
    hls.loadSource(URL.createObjectURL(new Blob([C.pieces(t.i)], { type: "application/vnd.apple.mpegurl" }))); hls.attachMedia(tv); hls.on(window.Hls.Events.MANIFEST_PARSED, go); hls.on(window.Hls.Events.FRAG_BUFFERED, function () { say(""); });
    hls.on(window.Hls.Events.ERROR, function (e, d) { if (!d.fatal) return; if (d.type === "mediaError") return hls.recoverMediaError(); say("we’re being held at a signal."); setTimeout(board, 6000); });
  }
  tv.addEventListener("ended", board); tv.addEventListener("pause", function () { away = Date.now(); }); tv.addEventListener("play", function () { if (hls && away && Date.now() - away > 45000) { away = 0; board(); } });
  window.tvSound = function (on) { if (on !== undefined) { tv.muted = !on; if (tv.paused) go(); } return !tv.muted; };
  if (window.Hls && window.Hls.isSupported()) board(); else say("this browser can’t play it. try another one.");
  tv.addEventListener("click", function () { window.tvSound(tv.muted); });
})();
