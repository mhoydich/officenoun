(function () {
  "use strict";
  var HOME = "https://live.officenoun.pages.dev/live/", AIR = HOME + "office.m3u8", START = Date.UTC(2026, 11, 22, 12) / 1000, T = 360, $ = function (i) { return document.getElementById(i); }, tv = $("tv"), hls = null, rows = [], SHOW = [], asked = 0, sig = "";
  function mark(s) { return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); }
  function el(t, s, lang) { var e = document.createElement(t); if (s != null) e.textContent = s; if (lang && lang !== "en") e.lang = lang; return e; }
  /* what's on comes from the channel itself: this show, its parts, and what's on after it */
  function guide(d) {
    if (!d || !Array.isArray(d.chapters) || !d.chapters.length) return; T = d.T || T; SHOW = d.chapters.map(function (c) { return [c.at, String(c.name), String(c.line || "")]; });
    var k = JSON.stringify([d.title, d.chapters, d.guide]); if (k === sig) return; sig = k; rows = []; $("guide").textContent = ""; $("title").textContent = d.title || "the office channel"; $("title").lang = d.lang || "en";
    SHOW.forEach(function (c) { var li = el("li"); li.append(el("time", mark(c[0])), el("b", c[1], d.lang), el("span", c[2], d.lang)); $("guide").append(li); rows.push(li); });
    var L = Array.isArray(d.guide) ? d.guide : [], now = Date.now(); $("day").textContent = "";
    L.forEach(function (g, i) { var li = el("li"), at = new Date(g.at), on = at.getTime() <= now && !(L[i + 1] && Date.parse(L[i + 1].at) <= now); if (isNaN(at)) return; li.append(el("time", on ? "now" : at.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })), el("b", String(g.title), g.lang)); if (on) li.className = "on"; $("day").append(li); });
    $("today").hidden = L.length < 2;
  }
  function ask() { asked = Date.now(); fetch(HOME + "now").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(guide).catch(function () { }); }
  /* the moment being watched, which runs a little behind the clock */
  function moment() { var d = hls ? hls.playingDate : tv.getStartDate && !isNaN(tv.getStartDate()) ? new Date(tv.getStartDate().getTime() + tv.currentTime * 1000) : null; return d ? d.getTime() / 1000 : null; }
  function tick() {
    if (!document.hidden && Date.now() - asked > 60000) ask();
    var m = moment(); if (m === null || tv.paused || !SHOW.length) return; var t = ((m - START) % T + T) % T, i = SHOW.length - 1; while (i && SHOW[i][0] > t) i--;
    var n = SHOW[(i + 1) % SHOW.length], left = Math.ceil(((n[0] - t) % T + T) % T); $("on").textContent = SHOW[i][1]; $("next").textContent = "next: " + n[1] + " in " + mark(left) + "."; rows.forEach(function (r, j) { r.classList.toggle("on", j === i); });
  }
  function off(why) { $("on").textContent = "Off the air for a moment"; $("next").textContent = why; }
  function go() { var p = tv.play(); if (p && p.catch) p.catch(function () { $("sound").textContent = "press to play"; }); }
  if (window.Hls && window.Hls.isSupported()) {
    hls = new window.Hls({ liveSyncDurationCount: 4, maxBufferLength: 40 }); hls.loadSource(AIR); hls.attachMedia(tv); hls.on(window.Hls.Events.MANIFEST_PARSED, go);
    hls.on(window.Hls.Events.ERROR, function (e, d) { if (!d.fatal) return; if (d.type === "mediaError") return hls.recoverMediaError(); off("trying again in a few seconds."); setTimeout(function () { hls.loadSource(AIR); }, 6000); });
  } else if (tv.canPlayType("application/vnd.apple.mpegurl")) { tv.src = AIR; tv.addEventListener("loadedmetadata", go); tv.addEventListener("error", function () { off("reload the page to try again."); }); }
  else off("this browser can't play it. try another one.");
  $("sound").addEventListener("click", function () { if (tv.paused) go(); tv.muted = !tv.muted; this.textContent = tv.muted ? "turn the sound on" : "turn the sound off"; });
  $("copy").addEventListener("click", function () { var b = this, say = function (t) { b.textContent = t; setTimeout(function () { b.textContent = "copy address"; }, 1800); }; if (!navigator.clipboard) return say("select and copy it"); navigator.clipboard.writeText(AIR).then(function () { say("copied"); }, function () { say("select and copy it"); }); });
  ask(); setInterval(tick, 500);
})();
