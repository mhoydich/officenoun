(function () {
  "use strict";
  var HOME = "https://live.officenoun.pages.dev/live/", AIR = HOME + "office.m3u8", START = Date.UTC(2026, 11, 22, 12) / 1000, T = 360, $ = function (i) { return document.getElementById(i); }, tv = $("tv"), hls = null, rows = [], open = false, SHOW = [], asked = 0, sig = "";
  /* two channels. the office's is this one; the second is the owl walking past everything we've collected */
  var WALLS = "https://walls-tv.officenoun.pages.dev/", CH = { office: AIR, walls: WALLS + "walls.m3u8" }, ch = "office", saw = 0, piece = "";
  function mark(s) { return Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0"); }
  function el(t, s, lang) { var e = document.createElement(t); if (s != null) e.textContent = s; if (lang && lang !== "en") e.lang = lang; return e; }
  /* the day, without the scenery: a train is its stops, twelve parts are one show, and a commercial that keeps coming back gets one line */
  var BETWEEN = /^(the sea|the hills|the south sea)$/, AD = /^a commercial for /;
  function clock(g) { return new Date(g.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
  function timetable(L) {
    var now = Date.now(), day = $("day"), ads = {}, out = [], prev = ""; day.textContent = ""; L = L.filter(function (g) { return !isNaN(new Date(g.at)); });
    L.forEach(function (g, i) {
      var cut = String(g.title).indexOf(": "), show = cut < 0 ? String(g.title).replace(/, part \d+ of \d+$/, "") : g.title.slice(0, cut), part = cut < 0 ? "" : g.title.slice(cut + 2), on = Date.parse(g.at) <= now && !(L[i + 1] && Date.parse(L[i + 1].at) <= now);
      if (AD.test(part)) { (ads[part] = ads[part] || []).push(on ? "now" : clock(g)); if (on) out.push([g, "now", part, "", on]); }
      else if (BETWEEN.test(part)) { if (on) { var n = L.slice(i + 1).find(function (x) { var c = x.title.indexOf(": "), p = c < 0 ? "" : x.title.slice(c + 2); return c > 0 && !BETWEEN.test(p) && !AD.test(p); }); out.push([g, "now", "on the train", n ? "next stop, " + n.title.slice(n.title.indexOf(": ") + 2) : "", on]); } }
      else if (part) out.push([g, on ? "now" : clock(g), part, show, on]);
      else if (show !== prev || on) { if (show === prev && on) out.pop(); out.push([g, on ? "now" : clock(g), show, "", on]); }
      prev = show;
    });
    out.forEach(function (r, i) { var li = el("li"); li.append(el("time", r[1]), el("b", r[2], r[0].lang)); if (r[3] === "the last train home" || r[2] === "on the train") li.className = "stop"; if (r[3] && !(i && out[i - 1][3] === r[3])) li.append(el("span", r[3], r[0].lang)); if (r[4]) li.classList.add("on"); if (i > 13) li.hidden = !open; day.append(li); });
    $("rest").hidden = open || out.length < 15; $("ads").textContent = Object.keys(ads).map(function (k) { var on = ads[k][0] === "now", t = on ? ads[k].slice(1) : ads[k], more = t.length - 6; return k + (on ? " is on now" + (t.length ? ", and again at " : "") : " comes round at ") + t.slice(0, 6).join(", ") + (more > 0 ? ", and " + more + (more > 1 ? " more times" : " more time") : "") + "."; }).join(" "); $("today").hidden = out.length < 2;
  }
  /* what's on comes from the channel itself: this show, its parts, and what's on after it */
  function guide(d) {
    if (!d || !Array.isArray(d.chapters) || !d.chapters.length) return; T = d.T || T; SHOW = d.chapters.map(function (c) { return [c.at, String(c.name), String(c.line || "")]; });
    var k = JSON.stringify([d.title, d.chapters, d.guide]); if (k === sig) return; sig = k; rows = []; $("guide").textContent = ""; $("title").textContent = d.title || "the office channel"; $("title").lang = d.lang || "en";
    SHOW.forEach(function (c) { var li = el("li"); li.append(el("time", mark(c[0])), el("b", c[1], d.lang), el("span", c[2], d.lang)); $("guide").append(li); rows.push(li); });
    timetable(Array.isArray(d.guide) ? d.guide : []);
  }
  function ask() { asked = Date.now(); fetch(HOME + "now").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(guide).catch(function () { }); }
  /* the moment being watched, which runs a little behind the clock */
  function moment() { var d = hls ? hls.playingDate : tv.getStartDate && !isNaN(tv.getStartDate()) ? new Date(tv.getStartDate().getTime() + tv.currentTime * 1000) : null; return d ? d.getTime() / 1000 : null; }
  /* on channel two it says whose picture's up, and the name's a link to it */
  function wall(m) {
    if (document.hidden || Date.now() - saw < 3000) return; saw = Date.now(); var here = ch;
    fetch(WALLS + "now?at=" + Math.floor(m)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      if (ch !== here) return; var p = d.now, n = d.next; $("next").textContent = (p ? "by " + p.by + ". " : "") + (n ? "next: " + n.name + " by " + n.by + "." : ""); if (!p) { piece = ""; $("on").textContent = "The walls"; return; } if (p.slug === piece) return; piece = p.slug;
      var a = el("a", p.name); a.href = "/piece/" + p.slug + "/"; $("on").textContent = ""; $("on").append(a);
    }).catch(function () { });
  }
  function tune(name) {
    if (!CH[name] || name === ch) return; ch = name; saw = 0; piece = ""; $("on").textContent = name === "walls" ? "The walls" : "On the air"; $("next").textContent = name === "walls" ? "everything we've collected, one at a time." : "around the clock.";
    ["office", "walls"].forEach(function (k) { $("ch-" + k).setAttribute("aria-pressed", String(k === ch)); }); rows.forEach(function (r) { r.classList.toggle("on", false); });
    if (hls) hls.loadSource(CH[ch]); else { tv.src = CH[ch]; go(); }
    try { history.replaceState(null, "", ch === "office" ? location.pathname : "#" + ch); } catch (e) { /* the address stays as it was */ }
  }
  function tick() {
    if (ch === "walls") { var w = moment(); if (w !== null && !tv.paused) wall(w); return; }
    if (!document.hidden && Date.now() - asked > 60000) ask();
    var m = moment(); if (m === null || tv.paused || !SHOW.length) return; var t = ((m - START) % T + T) % T, i = SHOW.length - 1; while (i && SHOW[i][0] > t) i--;
    var n = SHOW[(i + 1) % SHOW.length], left = Math.ceil(((n[0] - t) % T + T) % T); $("on").textContent = SHOW[i][1]; $("next").textContent = "next: " + n[1] + " in " + mark(left) + "."; rows.forEach(function (r, j) { r.classList.toggle("on", j === i); });
  }
  function off(why) { $("on").textContent = "Off the air for a moment"; $("next").textContent = why; }
  function go() { var p = tv.play(); if (p && p.catch) p.catch(function () { $("sound").textContent = "press to play"; }); }
  if (window.Hls && window.Hls.isSupported()) {
    hls = new window.Hls({ liveSyncDurationCount: 4, maxBufferLength: 40 }); hls.loadSource(AIR); hls.attachMedia(tv); hls.on(window.Hls.Events.MANIFEST_PARSED, go);
    hls.on(window.Hls.Events.ERROR, function (e, d) { if (!d.fatal) return; if (d.type === "mediaError") return hls.recoverMediaError(); off("trying again in a few seconds."); setTimeout(function () { hls.loadSource(CH[ch]); }, 6000); });
  } else if (tv.canPlayType("application/vnd.apple.mpegurl")) { tv.src = AIR; tv.addEventListener("loadedmetadata", go); tv.addEventListener("error", function () { off("reload the page to try again."); }); }
  else off("this browser can't play it. try another one.");
  $("sound").addEventListener("click", function () { if (tv.paused) go(); tv.muted = !tv.muted; this.textContent = tv.muted ? "turn the sound on" : "turn the sound off"; });
  function copies(id, what) { $(id).addEventListener("click", function () { var b = this, say = function (t) { b.textContent = t; setTimeout(function () { b.textContent = "copy address"; }, 1800); }; if (!navigator.clipboard) return say("select and copy it"); navigator.clipboard.writeText(what).then(function () { say("copied"); }, function () { say("select and copy it"); }); }); }
  copies("copy", "https://officenoun.xyz/tv.m3u"); copies("copy1", AIR); copies("copy2", CH.walls);
  ["office", "walls"].forEach(function (k) { $("ch-" + k).addEventListener("click", function () { tune(k); }); });
  /* an iphone, an ipad or a mac can hand it to a television itself. the television wants the plain address, so it gets that first */
  if (tv.webkitShowPlaybackTargetPicker && tv.canPlayType("application/vnd.apple.mpegurl")) { $("cast").hidden = false; $("cast").addEventListener("click", function () { if (hls) { hls.destroy(); hls = null; tv.disableRemotePlayback = false; tv.src = CH[ch]; go(); } tv.webkitShowPlaybackTargetPicker(); }); }
  $("rest").addEventListener("click", function () { open = true; this.hidden = true; $("day").querySelectorAll("li[hidden]").forEach(function (li) { li.hidden = false; }); });
  ask(); setInterval(tick, 500);
  if (typeof location !== "undefined" && location.hash === "#walls") tune("walls");
})();
