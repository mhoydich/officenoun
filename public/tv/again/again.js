// christmas day at the window, again. every day's the same day, and the sun still goes down at the right time
(function () {
  "use strict";
  var C = window.CHANNELS, W = C.LIVE + "w/", tv = document.getElementById("tv"), off = document.getElementById("off"), hls = null, away = 0, D = null, DAY = 86400;
  function say(t) { off.textContent = t || ""; off.hidden = !t; }
  function go() { var p = tv.play(); if (p && p.catch) p.catch(function () { tv.muted = true; tv.play().catch(function () { }); }); }
  /* which piece of the last day it is, and the forty after it, going round */
  function list(i) { var o = ["#EXTM3U", "#EXT-X-VERSION:3", "#EXT-X-TARGETDURATION:" + D.seg, "#EXT-X-MEDIA-SEQUENCE:0", "#EXT-X-PLAYLIST-TYPE:VOD"]; for (var k = 0; k < 40; k++) { if (k) o.push("#EXT-X-DISCONTINUITY"); for (var p = 0; p < D.n; p++) o.push("#EXTINF:" + D.seg + ".000,", W + D.day[(i + k) % D.day.length][1] + "/" + String(p).padStart(3, "0") + ".ts"); } return o.concat("#EXT-X-ENDLIST", "").join("\n"); }
  function put() {
    var t = C.again(Date.now(), D.end), i = Math.max(0, Math.min(D.day.length - 1, Math.floor((t - D.day[0][0]) / D.T))), at = Math.max(0, t - D.day[i][0]) % D.T; if (hls) hls.destroy(); hls = new window.Hls({ startPosition: at, maxBufferLength: 60, backBufferLength: 30 });
    hls.loadSource(URL.createObjectURL(new Blob([list(i)], { type: "application/vnd.apple.mpegurl" }))); hls.attachMedia(tv); hls.on(window.Hls.Events.MANIFEST_PARSED, go); hls.on(window.Hls.Events.FRAG_BUFFERED, function () { say(""); });
    hls.on(window.Hls.Events.ERROR, function (e, d) { if (!d.fatal) return; if (d.type === "mediaError") return hls.recoverMediaError(); say("the window’s stuck. somebody’s gone to push it."); setTimeout(put, 6000); });
  }
  function start() { fetch(C.LIVE + "window-times.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { D = d; D.day = d.reels.filter(function (r) { return r[0] >= d.end - DAY; }); if (!D.day.length) throw 0; put(); }).catch(function () { say("the window’s stuck. somebody’s gone to push it."); setTimeout(start, 8000); }); }
  tv.addEventListener("ended", put); tv.addEventListener("pause", function () { away = Date.now(); }); tv.addEventListener("play", function () { if (hls && away && Date.now() - away > 45000) { away = 0; put(); } });
  window.tvSound = function (on) { if (on !== undefined) { tv.muted = !on; if (tv.paused) go(); } return !tv.muted; };
  if (window.Hls && window.Hls.isSupported()) start(); else say("this browser can’t play it. try another one.");
  tv.addEventListener("click", function () { window.tvSound(tv.muted); });
})();
