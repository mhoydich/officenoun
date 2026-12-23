/* the meeting · the line between screens · CC0.
   When somebody walks in late, every open copy of the page hears it. Two whole numbers travel and nothing else:
   who walked in (1 to a billion) and which excuse they used (its place in lines.js). No text, no names, nothing kept.
   In a Claude artifact it uses that page's own room. On officenoun.xyz it uses a PointCast room, with the same small
   "signal" the yee choir uses. Anywhere else, or when the line is down, the page works alone. */
(function (root) {
  "use strict";
  var MAX = 1000000000, EXCUSES = 200, GAP = 3000, LINE = "wss://pointcast.xyz/api/room?url=" + encodeURIComponent("/officenoun/meeting");

  function whole(v, lo, hi) { return typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi; }
  function ok(n, e) { return whole(n, 1, MAX) && whole(e, 0, EXCUSES - 1); }
  /* the room takes an event name of up to 48 letters, digits, colons and dashes, so the two numbers ride in the name */
  function pack(n, e) { return ok(n, e) ? "late:" + n + ":" + e : null; }
  function unpack(s) { var m = typeof s === "string" ? /^late:([1-9]\d{0,9}):(0|[1-9]\d{0,2})$/.exec(s) : null, n = m ? +m[1] : 0, e = m ? +m[2] : -1; return ok(n, e) ? { n: n, e: e } : null; }

  /* a doorman: at most `most` people every `ms`, and the same one no sooner than `gap` */
  function door(most, ms, gap) {
    var times = [], last = new Map();
    return function (who, now) {
      times = times.filter(function (t) { return now - t < ms; });
      if (times.length >= most || (last.has(who) && now - last.get(who) < gap)) return false;
      times.push(now); last.delete(who); last.set(who, now); if (last.size > 200) last.delete(last.keys().next().value);
      return true;
    };
  }

  /* one update from the PointCast room: how many people, and every signal of the last five seconds, our own included */
  function read(text, mine, seen) {
    var out = { here: null, late: [] }, d;
    if (typeof text !== "string" || text.length > 200000) return out;
    try { d = JSON.parse(text); } catch (x) { return out; }
    if (!d || typeof d !== "object") return out;
    if (whole(d.humans, 0, 10000000)) out.here = d.humans;
    (Array.isArray(d.signals) ? d.signals.slice(-80) : []).forEach(function (s) {
      if (!s || typeof s.id !== "string" || s.id.length > 80 || seen.has(s.id)) return;
      seen.add(s.id); if (seen.size > 300) seen.delete(seen.values().next().value);
      var v = s.sid === mine ? null : unpack(s.event); if (v) out.late.push({ n: v.n, e: v.e, by: String(s.sid) });
    });
    return out;
  }

  function name(w) {
    var a = new Uint8Array(16), i; try { w.crypto.getRandomValues(a); } catch (x) { for (i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256); }
    return Array.from(a, function (b) { return (b % 36).toString(36); }).join("");
  }
  function clock(w) { return typeof w.now === "function" ? w.now() : Date.now(); }

  function artifact(w, say) {
    return Promise.resolve(w.claude.use("room")).then(function (room) {
      if (!room) return null;
      var open = true, may = true, last = -1, comeIn = door(8, 10000, 2500), goOut = door(1, GAP, GAP), off = [];
      function dead() { may = false; }
      off.push(room.on("late", function (m) {
        var d = m && m.data; if (!open || !m || m.sameTab || !d || !ok(d.n, d.e) || !comeIn(String(m.peer), clock(w))) return;
        say("late", { n: d.n, e: d.e });
      }, dead));
      off.push(room.onPeers(function (c) {
        var n = (c && Array.isArray(c.peers) ? c.peers : []).filter(function (p) { return p && p.kind !== "agent"; }).length;
        if (open && n !== last) { last = n; say("here", n); }
      }, dead));
      return {
        kind: "artifact",
        late: function (n, e) {
          if (!open || !may || !ok(n, e) || !goOut("me", clock(w))) return false;
          try { Promise.resolve(room.emit("late", { n: n, e: e })).catch(function (x) { if (x && x.code === "not_permitted") may = false; }); } catch (x) { return false; }
          return true;
        },
        close: function () { open = false; off.forEach(function (f) { try { f(); } catch (x) { /* already gone */ } }); }
      };
    }).catch(function () { return null; });
  }

  function site(w, say) {
    return new Promise(function (ready) {
      var sid = name(w), mine = sid.slice(0, 8), seen = new Set(), comeIn = door(8, 10000, 2500), goOut = door(1, GAP, GAP);
      var ws = null, up = false, over = false, asleep = false, told = false, tries = 0, last = -1, beat = 0, again = 0, nap = 0, wait = 0, doc = w.document;
      var api = {
        kind: "site",
        late: function (n, e) { var ev = pack(n, e); if (!up || !ev || !goOut("me", clock(w))) return false; return send({ type: "signal", event: ev }); },
        close: function () { over = true; w.clearTimeout(again); w.clearTimeout(nap); w.clearTimeout(wait); if (doc && doc.removeEventListener) doc.removeEventListener("visibilitychange", look); hang(); }
      };
      function tell(v) { if (told) return; told = true; w.clearTimeout(wait); if (!v) api.close(); ready(v); }
      function send(o) { try { ws.send(JSON.stringify(o)); return true; } catch (x) { return false; } }
      function here(n) { if (n !== last) { last = n; say("here", n); } }
      function hang() { var s = ws; ws = null; up = false; w.clearInterval(beat); if (s) { try { s.close(); } catch (x) { /* already closed */ } } }
      function lost() {
        if (over || asleep) return; tries++; if (told) here(1); else if (tries >= 3) return tell(null);
        w.clearTimeout(again); again = w.setTimeout(dial, Math.min(60000, 1000 * Math.pow(2, tries - 1)) * (0.75 + Math.random() / 2));
      }
      function dial() {
        if (over || asleep || ws) return; var s, since = 0;
        try { s = ws = new w.WebSocket(LINE + "&sid=" + sid); } catch (x) { ws = null; return lost(); }
        s.onopen = function () { if (s !== ws) return; up = true; since = clock(w); w.clearInterval(beat); beat = w.setInterval(function () { send({ type: "ping" }); }, 30000); tell(api); };
        s.onmessage = function (m) {
          if (s !== ws) return; var r = read(m && m.data, mine, seen); if (r.here !== null) here(Math.max(1, r.here));
          r.late.forEach(function (x) { if (comeIn(x.by, clock(w))) say("late", { n: x.n, e: x.e }); });
        };
        s.onclose = s.onerror = function () { if (s !== ws) return; if (since && clock(w) - since > 20000) tries = 0; hang(); lost(); };
      }
      /* a tab nobody is looking at hangs up after a minute and calls back when it's looked at */
      function look() {
        w.clearTimeout(nap); if (over) return;
        if (doc.hidden) { nap = w.setTimeout(function () { asleep = true; w.clearTimeout(again); hang(); }, 60000); return; }
        if (asleep) { asleep = false; tries = 0; dial(); }
      }
      if (doc && doc.addEventListener) doc.addEventListener("visibilitychange", look);
      wait = w.setTimeout(function () { tell(null); }, 9000); dial();
    });
  }

  /* handlers: late({ n, e }) when somebody else walks in, here(count) when the number of open screens changes */
  function connect(handlers, env) {
    var w = env || root, h = handlers || {};
    function say(k, v) { try { if (typeof h[k] === "function") h[k](v); } catch (x) { /* the page's problem, not the line's */ } }
    try {
      if (w.claude && typeof w.claude.use === "function") return artifact(w, say);
      if (w.WebSocket && /^(www\.)?officenoun\.xyz$/.test((w.location && w.location.hostname) || "")) return site(w, say);
    } catch (x) { /* works alone */ }
    return Promise.resolve(null);
  }

  var api = { connect: connect, ok: ok, pack: pack, unpack: unpack, door: door, read: read, LINE: LINE };
  if (typeof module === "object" && module.exports) { module.exports = api; return; }
  root.MeetingBus = { connect: connect };
})(typeof window === "undefined" ? globalThis : window);
