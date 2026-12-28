(function () {
  "use strict";
  var HOME = "https://live.officenoun.pages.dev/live/", AIR = HOME + "office.m3u8", START = Date.UTC(2026, 11, 22, 12) / 1000, T = 360, $ = function (i) { return document.getElementById(i); }, tv = $("tv"), hls = null, rows = [], open = false, SHOW = [], asked = 0, sig = "";
  /* Choose the feed before loading any media. The floor is independent of the office timetable. */
  var WALLS = "https://walls-tv.officenoun.pages.dev/";
  var CH = { office: AIR, walls: WALLS + "walls.m3u8", floor: HOME + "floor.m3u8" };
  var labels = { office: "The office channel", walls: "The walls", floor: "The trading floor" };
  var descriptions = { office: "around the clock. sound on.", walls: "everything we've collected, one at a time.", floor: "the office's own feed. prices and trades can be delayed." };
  var ch = selected() || landing(), saw = 0, piece = "", session = 0, offline = false;
  var pacific = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit", second: "2-digit" });
  function landing() { return /^\/live\/floor(?:\/(?:index\.html)?)?$/.test(location.pathname) ? "floor" : "office"; }
  function selected() {
    var hash = location.hash;
    if (hash === "") return landing();
    if (hash === "#office") return "office";
    if (hash === "#walls" || hash === "#floor") return hash.slice(1);
  }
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
  function ask() {
    var here = session, sent = asked = Date.now();
    fetch(HOME + "now").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      if (here === session && sent === asked) guide(d);
    }).catch(function () { });
  }
  /* the moment being watched, which runs a little behind the clock */
  function moment() {
    var d = hls ? hls.playingDate : tv.getStartDate && tv.getStartDate();
    if (!d || !isFinite(d.getTime())) return null;
    return d.getTime() / 1000 + (hls ? 0 : tv.currentTime);
  }
  /* on channel two it says whose picture's up, and the name's a link to it */
  function wall(m) {
    if (document.hidden || Date.now() - saw < 3000) return;
    var here = session, sent = saw = Date.now();
    fetch(WALLS + "now?at=" + Math.floor(m)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      if (here !== session || sent !== saw || offline) return;
      var p = d.now, n = d.next; $("next").textContent = (p ? "by " + p.by + ". " : "") + (n ? "next: " + n.name + " by " + n.by + "." : ""); if (!p) { piece = ""; $("on").textContent = "The walls"; return; } if (p.slug === piece) return; piece = p.slug;
      var a = el("a", p.name); a.href = "/piece/" + p.slug + "/"; $("on").textContent = ""; $("on").append(a);
    }).catch(function () { });
  }
  function identify() {
    saw = 0; piece = ""; offline = false;
    $("on").textContent = labels[ch];
    $("next").textContent = descriptions[ch];
  }
  function load() {
    session++;
    identify();
    document.title = (ch === "floor" ? "The trading floor" : "On the air") + " · Office Noun";
    tv.poster = ch === "floor" ? "/live/floor-poster.png" : "/live/poster.jpg";
    tv.setAttribute("aria-label", labels[ch]);
    $("office-guide").hidden = ch !== "office";
    $("floor-note").hidden = ch !== "floor";
    $("pump-page").hidden = ch !== "floor";
    Object.keys(CH).forEach(function (k) { $("ch-" + k).setAttribute("aria-pressed", String(k === ch)); });
    rows.forEach(function (r) { r.classList.toggle("on", false); });
    if (hls) hls.loadSource(CH[ch]);
    else if (tv.canPlayType("application/vnd.apple.mpegurl")) tv.src = CH[ch];
    else off("this browser can't play it. try another one.");
    if (ch === "office") ask();
  }
  function tune(name) {
    if (!name || name === ch) return;
    ch = name;
    load();
    try { history.replaceState(null, "", (ch === "floor" ? "/live/floor/" : "/live/") + location.search + (ch === "walls" ? "#walls" : "")); } catch (e) { /* the address stays as it was */ }
  }
  function tick() {
    if (document.hidden) return;
    if (ch === "office" && Date.now() - asked > 60000) ask();
    if (offline || tv.paused || tv.readyState < 2) return;
    var m = moment(); if (m === null) return;
    if (ch === "walls") return wall(m);
    if (ch === "floor") {
      $("next").textContent = "picture time · " + pacific.format(m * 1000).toLowerCase() + " Pacific";
      return;
    }
    if (!SHOW.length) return;
    var t = ((m - START) % T + T) % T, i = SHOW.length - 1; while (i && SHOW[i][0] > t) i--;
    var n = SHOW[(i + 1) % SHOW.length], left = Math.ceil(((n[0] - t) % T + T) % T); $("on").textContent = SHOW[i][1]; $("next").textContent = "next: " + n[1] + " in " + mark(left) + "."; rows.forEach(function (r, j) { r.classList.toggle("on", j === i); });
  }
  function off(why) { offline = true; $("on").textContent = "Off the air for a moment"; $("next").textContent = why; }
  function retry() {
    if (offline) return;
    off("trying again in a few seconds.");
    var here = session;
    setTimeout(function () { if (here === session && offline) load(); }, 6000);
  }
  function go() {
    var here = session, p = tv.play();
    if (p && p.catch) p.catch(function () { if (here === session) $("sound").textContent = "press to play"; });
  }
  function soundLabel() { $("sound").textContent = tv.muted ? "turn the sound on" : "turn the sound off"; }
  tv.addEventListener("playing", function () { if (offline) identify(); soundLabel(); });
  tv.addEventListener("loadedmetadata", function () { if (!hls) go(); });
  tv.addEventListener("error", function () { if (!hls) retry(); });
  if (window.Hls && window.Hls.isSupported()) {
    hls = new window.Hls({ liveSyncDurationCount: 4, maxBufferLength: 40 });
    hls.on(window.Hls.Events.MANIFEST_PARSED, go);
    hls.on(window.Hls.Events.ERROR, function (e, d) {
      if (!d.fatal) return;
      if (d.type === "mediaError") return hls.recoverMediaError();
      retry();
    });
    hls.attachMedia(tv);
  }
  $("sound").addEventListener("click", function () { if (tv.paused) go(); tv.muted = !tv.muted; soundLabel(); });
  function copies(id, what) {
    var b = $(id), label = b.textContent;
    function say(t) { b.textContent = t; setTimeout(function () { b.textContent = label; }, 1800); }
    b.addEventListener("click", function () {
      if (!navigator.clipboard) return say("select and copy it");
      navigator.clipboard.writeText(what).then(function () { say("copied"); }, function () { say("select and copy it"); });
    });
  }
  copies("copy", "https://officenoun.xyz/tv.m3u"); copies("copy1", AIR); copies("copy2", CH.walls);
  copies("copy-floor", CH.floor);
  copies("copy-watch", "https://officenoun.xyz/live/floor/");
  Object.keys(CH).forEach(function (k) { $("ch-" + k).addEventListener("click", function () { tune(k); }); });
  window.addEventListener("hashchange", function () { tune(selected()); });
  $("watch-floor").addEventListener("click", function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault(); tune("floor"); $("ch-floor").focus(); tv.scrollIntoView();
  });
  /* an iphone, an ipad or a mac can hand it to a television itself. the television wants the plain address, so it gets that first */
  if (tv.webkitShowPlaybackTargetPicker && tv.canPlayType("application/vnd.apple.mpegurl")) { $("cast").hidden = false; $("cast").addEventListener("click", function () { if (hls) { hls.destroy(); hls = null; tv.disableRemotePlayback = false; load(); } tv.webkitShowPlaybackTargetPicker(); }); }
  $("rest").addEventListener("click", function () { open = true; this.hidden = true; $("day").querySelectorAll("li[hidden]").forEach(function (li) { li.hidden = false; }); });
  load(); setInterval(tick, 500);
})();
