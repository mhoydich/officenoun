// what's on the television. nothing in here touches the page: seven channels, the train's timetable and the school's
(function (root) {
  "use strict";
  var S = 1000, REEL = 360, LIVE = "https://live.officenoun.pages.dev/live/";

  /* the last train home. twenty reels of six minutes, so there's one out of tokyo every two hours, by the clock, for everybody */
  var TRIP = [[102, "tokyo"], [101, "the sea"], [104, "seoul"], [103, "the hills"], [105, "shanghai"], [107, "a commercial for hype kills"], [106, "taipei"], [108, "manila"], [109, "hong kong"], [120, "the south sea"],
    [110, "hanoi"], [111, "bangkok"], [112, "kolkata"], [113, "mumbai"], [114, "istanbul"], [115, "athens"], [116, "paris"], [117, "lisbon"], [118, "new york"], [119, "el segundo"]];
  var BETWEEN = /^(the sea|the hills|the south sea|a commercial)/, ROUND = TRIP.length * REEL;
  function trip(ms) {
    var t = ((ms / S) % ROUND + ROUND) % ROUND, i = Math.floor(t / REEL), at = t - i * REEL, k = i, here = TRIP[i][1];
    do k = (k + 1) % TRIP.length; while (BETWEEN.test(TRIP[k][1]));
    return { i: i, reel: TRIP[i][0], here: here, stop: !BETWEEN.test(here), at: at, next: TRIP[k][1], wait: ((k - i + TRIP.length) % TRIP.length) * REEL - at };
  }
  /* a list for the player: from this reel right round to where it started */
  function pieces(i) {
    var o = ["#EXTM3U", "#EXT-X-VERSION:3", "#EXT-X-TARGETDURATION:6", "#EXT-X-MEDIA-SEQUENCE:0", "#EXT-X-PLAYLIST-TYPE:VOD"];
    for (var k = 0; k < TRIP.length; k++) { if (k) o.push("#EXT-X-DISCONTINUITY"); for (var p = 0; p < 60; p++) o.push("#EXTINF:6.000,", LIVE + "r" + TRIP[(i + k) % TRIP.length][0] + "/" + String(p).padStart(3, "0") + ".ts"); }
    return o.concat("#EXT-X-ENDLIST", "").join("\n");
  }

  /* the school. a slide, what it is, and something to try: half a minute, then the next one */
  var PARTS = [9, 14, 9], EACH = PARTS[0] + PARTS[1] + PARTS[2];
  function lesson(ms, n) {
    var t = ((ms / S) % (n * EACH) + n * EACH) % (n * EACH), i = Math.floor(t / EACH), at = t - i * EACH, p = 0, a = at;
    while (p < 2 && a >= PARTS[p]) a -= PARTS[p++];
    return { i: i, part: p, at: at, since: a, left: PARTS[p] - a };
  }

  /* the plant. one leaf a day since the office opened, the new one at midnight in el segundo */
  var FIRST = Date.UTC(2026, 7, 24), DAY = 864e5;
  function plant(ms) {
    var f = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric", hourCycle: "h23" }).formatToParts(new Date(ms)), v = {};
    f.forEach(function (p) { v[p.type] = +p.value; });
    return { leaves: Math.round((Date.UTC(v.year, v.month - 1, v.day) - FIRST) / DAY) + 1, hour: v.hour + v.minute / 60 + v.second / 3600, left: 86400 - v.hour * 3600 - v.minute * 60 - v.second };
  }

  function long(s) { s = Math.max(0, Math.ceil(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? h + " h " + m + " min" : m ? m + " min" : s + " s"; }

  /* the window's on for two days, and after that the second one comes round again every day. the times are the ones on its own page */
  var OVER = Date.UTC(2026, 11, 26, 8), TWO = [[1798159740, "the sun goes down"], [1798161120, "cows"], [1798171200, "carols"], [1798185180, "a sleigh"], [1798185600, "one snowflake"], [1798216200, "the box gets opened"], [1798228800, "the plant gets watered"], [1798246200, "the sun, again"], [1798247520, "cows, again"], [1798272000, "lights off"]];
  /* once it's over, what second of the last day it is */
  function again(ms, end) { var s = ms / 1000; return s < end ? s : end - 86400 + (s - end) % 86400; }
  function coming(ms) { var s = again(ms, OVER / 1000), k = 0; while (k < TWO.length - 1 && TWO[k][0] <= s) k++; return TWO[k][1] + ", in " + long(TWO[k][0] - s); }
  var LIST = [
    { n: 1, id: "office", name: "the office", what: "the main channel. a new show every six minutes, all day.", page: "/live/", glow: "#4d62c9" },
    { n: 2, id: "window", name: "the window", what: "two days of the beach, from the couch. it's on till midnight on friday.", page: "/window/", glow: "#e79a63", until: OVER, then: { id: "again", what: "christmas day at the beach, from the couch. it's a rerun, and it's on every day.", src: "again/" } },
    { n: 3, id: "track", name: "the track", what: "a horse race every five minutes. it doesn't close.", page: "/track/", glow: "#57ad5d" },
    { n: 4, id: "stable", name: "the stable", what: "where the horses live. twelve stalls and a lantern.", page: "/stable/", glow: "#a8762f" },
    { n: 5, id: "train", name: "the last train home", what: "there's one out of tokyo every two hours. it gets in at el segundo.", src: "train/", page: "", glow: "#f0764a" },
    { n: 6, id: "school", name: "the university", what: "picture lessons, half a minute each. no exams.", src: "lessons/", page: "https://elsegundo.xyz/university/noun-school/", glow: "#cdb98a" },
    { n: 7, id: "plant", name: "the plant", what: "it grows one leaf a day. we like to be here for it.", src: "plant/", page: "/plant/", glow: "#4fae86" }
  ];
  /* channel n as it is today */
  function get(n, ms) { var c = LIST[n - 1]; if (!c || !c.until || ms < c.until) return c; var o = {}; [c, c.then].forEach(function (x) { for (var k in x) o[k] = x[k]; }); return o; }
  /* up from seven is the guide, up from the guide is one */
  function step(n, by) { var k = LIST.length + 1; return ((n + by) % k + k) % k; }
  function find(hash) { var m = /^#?([0-9])$/.exec(hash || ""), n = m ? +m[1] : NaN; return n >= 0 && n <= LIST.length ? n : null; }

  /* what's on right now, in a line. the television and the live page both say these */
  function train(ms) { var t = trip(ms); return (t.stop ? "in " + t.here : t.here === "a commercial for hype kills" ? t.here : "by " + t.here) + (t.next === "tokyo" ? ", the last stop" : ". next stop, " + t.next); }
  function leaves(ms) { var p = plant(ms); return p.leaves + " leaves. the next one’s in " + long(p.left); }
  function race(ms) { var s = ((ms - Date.UTC(2026, 11, 24, 22)) / 1000 % 300 + 300) % 300, n = Math.floor((ms - Date.UTC(2026, 11, 24, 22)) / 3e5) + 1; return s < 115 ? "race " + n + " goes in " + long(115 - s) : s < 200 ? "race " + n + "’s on" : "race " + (n + 1) + " goes in " + long(415 - s); }
  /* they're away from 88 seconds in till 190. the stable's own page says the same */
  function home(ms) { var s = ((ms - Date.UTC(2026, 11, 24, 22)) / 1000 % 300 + 300) % 300; return s >= 88 && s < 190 ? "eight of them are at the track" : "everybody’s in"; }

  /* what to put away on a page so that only its picture's left, 1280 by 720 */
  var NARROW = "html,body{margin:0!important;padding:0!important;background:#05070f!important;overflow:hidden!important;width:1280px;height:720px}header,footer,noscript{display:none!important}";
  var CSS = { film: NARROW + ".now,.guide,.more,.list{display:none!important}main,.set{display:block!important;margin:0!important;padding:0!important;width:1280px!important;height:720px!important;max-width:none!important}#tv{display:block!important;width:1280px!important;height:720px!important;max-width:none!important;max-height:none!important;object-fit:contain!important;border:0!important;border-radius:0!important;box-shadow:none!important;margin:0!important}", track: NARROW + ".say,.under,.who,.how,.twelve{display:none!important}main,.top{margin:0!important;padding:0!important;width:1280px!important}#track{display:block!important;width:1280px!important;height:720px!important;margin:0!important;max-width:none!important}", stable: NARROW + "main{margin:0!important;padding:0!important;width:1280px!important;max-width:none!important}main>:not(.barn):not(.yard),.back-btn{display:none!important}.barn{border:0!important;padding:14px!important;margin:0!important;width:1280px;height:720px}.stalls{grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:14px!important;height:692px;grid-auto-rows:1fr}body:has(#yard:not([hidden])) .barn{display:none}.yard{margin:0!important;border:0!important;width:1280px;height:720px}#yard-name{font-size:54px!important}.yard-from{font-size:26px!important}.yard-line{font-size:32px!important;margin-top:10px!important}.yard-habit{font-size:27px!important}.yard-bar{padding:22px 40px!important}" };

  root.CHANNELS = { LIST: LIST, TRIP: TRIP, ROUND: ROUND, PARTS: PARTS, EACH: EACH, LIVE: LIVE, trip: trip, pieces: pieces, lesson: lesson, plant: plant, long: long, coming: coming, again: again, TWO: TWO, get: get, step: step, find: find, train: train, leaves: leaves, race: race, home: home, CSS: CSS };
})(typeof window === "undefined" ? globalThis : window);
