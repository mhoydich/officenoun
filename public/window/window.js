(function () {
  "use strict";
  /* the pieces are plain files and the timetable is one small list, so everybody watching sees the same thing at the same time and nobody has to ask a server what's on */
  var LIVE = "https://live.officenoun.pages.dev/live/", AIR = LIVE + "window.m3u8", $ = function (i) { return document.getElementById(i); }, tv = $("tv"), hls = null, D = null, left = 0, HOME_ZONE = "America/Los_Angeles";
  function say(t) { $("on").textContent = t; }
  function two(n) { return String(n).padStart(3, "0"); }
  /* a list for the player: this reel and the next forty, which is four hours */
  function list(i) {
    var o = ["#EXTM3U", "#EXT-X-VERSION:3", "#EXT-X-TARGETDURATION:" + D.seg, "#EXT-X-MEDIA-SEQUENCE:0", "#EXT-X-PLAYLIST-TYPE:VOD"];
    D.reels.slice(i, i + 40).forEach(function (r, k) { if (k) o.push("#EXT-X-DISCONTINUITY"); for (var p = 0; p < D.n; p++) o.push("#EXTINF:" + D.seg + ".000,", LIVE + "w/" + r[1] + "/" + two(p) + ".ts"); });
    return o.concat("#EXT-X-ENDLIST", "").join("\n");
  }
  function go() { var p = tv.play(); if (p && p.catch) p.catch(function () { $("sound").textContent = "press to play"; }); }
  function tune() {
    var now = Date.now() / 1000; if (!D) return; if (now >= D.end) return over();
    var i = Math.min(D.reels.length - 1, Math.max(0, Math.floor((now - D.reels[0][0]) / D.T))), at = Math.max(0, now - D.reels[i][0]) % D.T;
    if (hls) hls.destroy(); hls = new window.Hls({ startPosition: at, maxBufferLength: 60, backBufferLength: 30 });
    var url = URL.createObjectURL(new Blob([list(i)], { type: "application/vnd.apple.mpegurl" })); hls.loadSource(url); hls.attachMedia(tv);
    hls.on(window.Hls.Events.MANIFEST_PARSED, function () { go(); clocks(); });
    hls.on(window.Hls.Events.ERROR, function (e, d) { if (!d.fatal) return; if (d.type === "mediaError") return hls.recoverMediaError(); say("the window's stuck. trying again in a few seconds."); setTimeout(tune, 6000); });
  }
  function over() { if (hls) { hls.destroy(); hls = null; } tv.removeAttribute("src"); say("that was the two days. thanks for sitting with us."); $("sound").hidden = $("big").hidden = true; }
  function start() {
    fetch(LIVE + "window-times.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      if (!d || !Array.isArray(d.reels) || !d.reels.length) throw 0; D = d; places(d.places);
      if (window.Hls && window.Hls.isSupported()) tune(); else if (tv.canPlayType("application/vnd.apple.mpegurl")) { tv.src = AIR; tv.addEventListener("loadedmetadata", go); } else say("this browser can't play it. try another one.");
    }).catch(function () { say("the window's stuck. trying again in a few seconds."); setTimeout(start, 8000); });
  }
  /* where else it's on, when it is */
  function places(p) {
    if (!Array.isArray(p) || !p.length) return; var e = $("else"); e.textContent = "It's also on at "; p.forEach(function (x, i) { if (!/^https:\/\//.test(x.url)) return; var a = document.createElement("a"); a.href = x.url; a.rel = "noopener"; a.textContent = x.name; if (i) e.append(i === p.length - 1 ? " and " : ", "); e.append(a); }); e.append("."); e.hidden = false;
  }
  /* the list, with your own clock next to ours if you're somewhere else */
  function clocks() {
    var now = Date.now(), rows = [].slice.call(document.querySelectorAll("li[data-at]")), next = rows.find(function (li) { return li.dataset.at * 1000 > now; }), f = function (ms, z) { return new Intl.DateTimeFormat("en-US", { timeZone: z, weekday: "short", hour: "numeric", minute: "2-digit" }).format(ms); };
    rows.forEach(function (li) { var ms = li.dataset.at * 1000, here = f(ms), s = li.querySelector("small"); if (here !== f(ms, HOME_ZONE)) { if (!s) { s = document.createElement("small"); li.append(s); } s.textContent = here.replace(/\s?([AP])M/, function (m, a) { return " " + a.toLowerCase() + "m"; }) + " where you are"; } li.classList.toggle("gone", ms < now - 36e4); li.classList.toggle("next", li === next); });
    if (next && D && hls) { var m = Math.ceil((next.dataset.at * 1000 - now) / 6e4), h = Math.floor(m / 60); say("next: " + next.querySelector("b").textContent + ", in " + (h ? h + (h > 1 ? " hours" : " hour") + (m % 60 ? " and " : "") : "") + (m % 60 || !h ? m % 60 + (m % 60 === 1 ? " minute" : " minutes") : "") + "."); }
    if (D && now / 1000 >= D.end + 5 && hls) over();
  }
  tv.addEventListener("ended", tune);
  tv.addEventListener("pause", function () { left = Date.now(); }); tv.addEventListener("play", function () { if (hls && left && Date.now() - left > 45000) { left = 0; tune(); } });
  $("sound").addEventListener("click", function () { if (tv.paused) go(); tv.muted = !tv.muted; this.textContent = tv.muted ? "sound on" : "sound off"; });
  $("big").addEventListener("click", function () { if (tv.requestFullscreen) tv.requestFullscreen(); else if (tv.webkitEnterFullscreen) tv.webkitEnterFullscreen(); });
  $("copy").addEventListener("click", function () { var b = this, tell = function (t) { b.textContent = t; setTimeout(function () { b.textContent = "copy address"; }, 1800); }; if (!navigator.clipboard) return tell("select and copy it"); navigator.clipboard.writeText(AIR).then(function () { tell("copied"); }, function () { tell("select and copy it"); }); });
  clocks(); setInterval(clocks, 15000); start();
})();
