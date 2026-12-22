(function () {
  "use strict";
  var AIR = "https://live.officenoun.pages.dev/live/office.m3u8", START = Date.UTC(2026, 11, 22, 12) / 1000, T = 360, $ = function (i) { return document.getElementById(i); }, tv = $("tv"), hls = null, rows = [];
  var SHOW = [[0, "the long nap", "38 quiet days, then somebody found the switch."], [24, "the lights", "every lit window is a note."], [96, "the hallway", "the staff walk by."], [144, "the 13th floor", "there was no button for this yesterday."], [228, "the credits", "the people who follow the office."], [288, "upstairs", "everything else in the building."], [324, "after hours", "the moon comes up."]];  function mark(s) { return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); }
  SHOW.forEach(function (c) { var li = document.createElement("li"), t = document.createElement("time"), b = document.createElement("b"), s = document.createElement("span"); t.textContent = mark(c[0]); b.textContent = c[1]; s.textContent = c[2]; li.append(t, b, s); $("guide").append(li); rows.push(li); });
  /* the moment being watched, which runs a little behind the clock */
  function moment() { var d = hls ? hls.playingDate : tv.getStartDate && !isNaN(tv.getStartDate()) ? new Date(tv.getStartDate().getTime() + tv.currentTime * 1000) : null; return d ? d.getTime() / 1000 : null; }
  function tick() {
    var m = moment(); if (m === null || tv.paused) return; var t = ((m - START) % T + T) % T, i = SHOW.length - 1; while (SHOW[i][0] > t) i--;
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
  setInterval(tick, 500);
})();
