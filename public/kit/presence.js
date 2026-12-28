/* Town Presence · v1 · CC0 · one classic script, zero dependencies.
   <div data-town-presence data-room="/open"></div>

   Ambient WebSocket co-presence across federated sites (PointCast, Office Noun, El Segundo,
   Passportz, Nouns Money, Tone Bloom, Thasher, and any peer town):
   - Compatible with wss://pointcast.xyz/api/presence today ({ humans, agents, sessions, agentsSummary, tug })
     and with the federated v1 handshake (hello -> badge/auth, state, pulse, away, rooms).
   - Tokens and signatures only ever go inside the socket after hello, never in URLs.
   - Falls back to HTTP snapshot polling if WebSockets are blocked.
   - Respects visibilitychange (no ghost tabs) and never inserts untrusted data as HTML. */
(function (root) {
  "use strict";

  var VERSION = "1.0.0";
  var DEFAULT_HUB = "wss://pointcast.xyz/api/presence";
  var DEFAULT_SNAPSHOT = "https://pointcast.xyz/api/presence/snapshot";
  var PULSE_KINDS = { wave: 1, lamp: 1, drum: 1, tug: 1, note: 1 };
  var VISIBILITY_MODES = { noun: 1, name: 1, badge: 1 };
  var SID_KEY = "town:presence:sid";
  var MIN_PULSE_MS = 400;
  var FLOOR_WAVE_MS = 2600; // PointCast allows four waves per rolling ten seconds.

  function cleanText(raw, max) {
    return String(raw == null ? "" : raw).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  }

  function safeWsUrl(raw) {
    if (typeof raw !== "string" || !raw.trim()) return "";
    try {
      var u = new URL(raw.trim());
      var pageHost = (root.location && root.location.hostname) || "";
      var local = pageHost === "localhost" || pageHost === "127.0.0.1";
      if (u.protocol === "wss:" || (u.protocol === "ws:" && local)) return u.href;
    } catch (e) { /* invalid */ }
    return "";
  }

  function safeHttpsUrl(raw) {
    if (typeof raw !== "string" || !raw.trim()) return "";
    try {
      var u = new URL(raw.trim());
      var pageHost = (root.location && root.location.hostname) || "";
      var local = pageHost === "localhost" || pageHost === "127.0.0.1";
      if (u.protocol === "https:" || (u.protocol === "http:" && local)) return u.href;
    } catch (e) { /* invalid */ }
    return "";
  }

  function getSid() {
    try {
      var s = root.sessionStorage.getItem(SID_KEY);
      if (s && /^[A-Za-z0-9-]{8,64}$/.test(s)) return s;
      s = (root.crypto && typeof root.crypto.randomUUID === "function")
        ? root.crypto.randomUUID()
        : "tp-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
      root.sessionStorage.setItem(SID_KEY, s);
      return s;
    } catch (e) {
      return "tp-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
    }
  }

  function clampCount(n) {
    var v = Number(n);
    return Number.isFinite(v) && v >= 0 && v <= 1_000_000 ? Math.floor(v) : 0;
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== "object") return null;
    var sessions = Array.isArray(raw.sessions)
      ? raw.sessions.slice(0, 200).map(function (s) {
          if (!s || typeof s !== "object") return null;
          return {
            nounId: Number.isInteger(s.nounId) ? s.nounId : null,
            kind: s.kind === "agent" ? "agent" : s.kind === "wallet" ? "wallet" : "human",
            name: cleanText(s.name, 32) || null,
            verified: s.verified === true,
            mood: cleanText(s.mood, 24) || null,
            activity: cleanText(s.activity, 40) || null,
            currentPath: cleanText(s.currentPath || s.room, 80) || "/",
            site: cleanText(s.site, 80) || null,
            country: cleanText(s.country, 8) || null,
            deviceClass: cleanText(s.deviceClass, 16) || null,
            joinedAt: typeof s.joinedAt === "string" ? s.joinedAt : null,
          };
        }).filter(Boolean)
      : [];

    var rooms = Array.isArray(raw.rooms)
      ? raw.rooms.slice(0, 50).map(function (r) {
          if (!r || typeof r !== "object") return null;
          var site = cleanText(r.site, 80);
          var room = cleanText(r.room || r.path, 80) || "/";
          if (!site) return null;
          return {
            site: site,
            room: room,
            label: cleanText(r.label, 48) || site + room,
            humans: clampCount(r.humans),
            agents: clampCount(r.agents),
            url: safeHttpsUrl(r.url || ("https://" + site + (room.charAt(0) === "/" ? room : "/" + room))),
          };
        }).filter(Boolean)
      : [];

    return {
      humans: clampCount(raw.humans),
      agents: clampCount(raw.agents != null ? raw.agents : raw.agentsSummary && raw.agentsSummary.total),
      sessions: sessions,
      rooms: rooms,
      tug: raw.tug && typeof raw.tug === "object"
        ? { humanPulls: clampCount(raw.tug.humanPulls), machinePulls: clampCount(raw.tug.machinePulls), knot: Number(raw.tug.knot) || 0 }
        : null,
      updatedAt: Date.now(),
    };
  }

  function formatLine(st, opts) {
    if (!st) return "quiet right now";
    var o = opts || {};
    var total = st.humans + st.agents;
    var parts = [];
    if (total === 0) {
      parts.push("quiet right now");
    } else {
      parts.push(st.humans === 1 ? "1 person here" : st.humans + " people here");
      if (st.agents > 0) parts.push(st.agents === 1 ? "1 agent on shift" : st.agents + " agents on shift");
    }
    if (o.room && st.rooms && st.rooms.length) {
      var here = st.rooms.find(function (r) { return r.room === o.room && (!o.site || r.site === o.site); });
      if (here && here.humans + here.agents > 0) {
        parts.push((here.humans + here.agents) + " in " + (here.label || o.room));
      }
    }
    return parts.join(" · ");
  }

  function connect(opts) {
    var o = opts || {};
    // The office floor is a separate room. A town-wide snapshot would give the wrong headcount.
    var floor = o.floor === true;
    var hub = floor ? "wss://pointcast.xyz/api/room" : safeWsUrl(o.hub || DEFAULT_HUB);
    var snapshotUrl = floor ? "" : safeHttpsUrl(o.snapshot || DEFAULT_SNAPSHOT);
    var site = cleanText(o.site || (root.location && root.location.hostname) || "officenoun.xyz", 80);
    var room = cleanText(o.room || (root.location && root.location.pathname) || "/", 80) || "/";
    var kind = o.kind === "agent" ? "agent" : o.kind === "wallet" ? "wallet" : "human";
    var sid = floor ? (root.crypto.randomUUID?.() ||
      Array.from(root.crypto.getRandomValues(new Uint8Array(16)), function (x) { return x.toString(16).padStart(2, "0"); }).join("")) : o.sid || getSid();
    var nounId = floor ? Math.floor(Math.random() * 1000) + 1 : null;
    var joined = 0, latestWave = 0, replyTo = null;
    var beat = null, timeout = null, epoch = 0;
    var WsCtor = o.WebSocket || root.WebSocket;
    var fetcher = o.fetch || (typeof root.fetch === "function" ? root.fetch.bind(root) : null);
    var pollMs = Math.max(5000, Number(o.pollMs) || 30000);
    var ws = null;
    var closed = false;
    var retries = 0;
    var retryTimer = null;
    var pollTimer = null;
    var lastPulseAt = -FLOOR_WAVE_MS;
    var currentState = null;
    var desired = { visible: "noun" };
    var stateListeners = [];
    var pulseListeners = [];
    var mode = "idle"; // "ws" | "poll" | "closed"

    function notifyState(st) {
      currentState = st;
      stateListeners.slice().forEach(function (fn) { try { fn(st, mode); } catch (e) { /* ignore */ } });
      if (typeof root.dispatchEvent === "function" && typeof CustomEvent === "function") {
        try { root.dispatchEvent(new CustomEvent("town:presence", { detail: { state: st, mode: mode, site: site, room: room } })); } catch (e) { /* ignore */ }
      }
    }

    function notifyPulse(p) {
      pulseListeners.slice().forEach(function (fn) { try { fn(p); } catch (e) { /* ignore */ } });
      if (typeof root.dispatchEvent === "function" && typeof CustomEvent === "function") {
        try { root.dispatchEvent(new CustomEvent("town:presence-pulse", { detail: p })); } catch (e) { /* ignore */ }
      }
    }

    function send(obj) {
      if (ws && ws.readyState === 1) {
        try { ws.send(JSON.stringify(obj)); return true; } catch (e) { return false; }
      }
      return false;
    }

    async function handleHello(msg, socket) {
      var nonce = typeof msg.nonce === "string" ? msg.nonce : "";
      if (floor || !nonce || nonce.length > 256) return;
      try {
        if (typeof o.authProvider === "function") {
          var frame = await o.authProvider({ site: site, room: room, nonce: nonce });
          if (ws === socket && frame && (frame.type === "auth" || frame.type === "badge")) send(frame);
        }
      } catch (e) { /* stay L0 anonymous */ }
    }

    function buildWsUrl() {
      var u = new URL(hub);
      u.searchParams.set("sid", sid);
      if (floor) {
        u.searchParams.set("url", "/officenoun/floor");
        return u.href;
      }
      u.searchParams.set("kind", kind);
      u.searchParams.set("site", site);
      u.searchParams.set("room", room);
      return u.href;
    }

    async function pollOnce() {
      if (!snapshotUrl || !fetcher || closed || hidden()) return null;
      var turn = epoch;
      try {
        var r = await fetcher(snapshotUrl, { credentials: "omit", cache: "no-store", headers: { accept: "application/json" } });
        if (!r.ok) return null;
        var st = normalizeState(await r.json());
        if (st && !closed && !hidden() && epoch === turn && mode !== "ws") notifyState(st);
        return st;
      } catch (e) {
        return null;
      }
    }

    function startPolling() {
      if (pollTimer || closed || !snapshotUrl || !fetcher) return;
      mode = "poll";
      pollOnce();
      pollTimer = setInterval(function () {
        if (typeof document !== "undefined" && document.hidden) return;
        pollOnce();
      }, pollMs);
    }

    function stopPolling() {
      if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    }

    function hidden() { return typeof document !== "undefined" && document.hidden; }
    function status(value) {
      mode = value;
      if (typeof o.onStatus === "function") o.onStatus(value);
    }
    function disconnect() {
      epoch++;
      stopPolling();
      clearInterval(beat);
      clearTimeout(timeout);
      clearTimeout(retryTimer);
      var old = ws;
      ws = beat = timeout = retryTimer = currentState = null;
      replyTo = null;
      if (old) { try { old.close(); } catch (e) { /* already closed */ } }
    }
    function retry() {
      disconnect();
      if (closed || hidden()) return;
      status("retry");
      if (++retries >= 3) startPolling();
      retryTimer = setTimeout(function () {
        retryTimer = null;
        openSocket();
      }, Math.min(30000, 1000 * Math.pow(2, Math.min(retries, 5))));
    }
    function openSocket() {
      if (closed || hidden() || ws || retryTimer) return;
      if (!hub || typeof WsCtor !== "function") {
        if (floor) status("offline");
        else startPolling();
        return;
      }
      try {
        var socket = ws = new WsCtor(buildWsUrl());
      } catch (e) {
        if (floor) status("offline");
        else startPolling();
        return;
      }
      if (floor) timeout = setTimeout(retry, 12000);
      ws.addEventListener("open", function () {
        if (ws !== socket) return;
        mode = "ws";
        stopPolling();
        if (floor) {
          joined = Date.now();
          send({ type: "identify", nounId: nounId, kind: "human", currentPath: "/kit/passport/", where: "officenoun" });
          beat = setInterval(function () { send({ type: "ping" }); }, 30000);
          return;
        }
        if (Object.keys(desired).length) send(Object.assign({ type: "state" }, desired));
      });
      ws.addEventListener("message", function (ev) {
        if (ws !== socket) return;
        var data;
        try { data = JSON.parse(String(ev.data)); } catch (e) { return; }
        if (!data || typeof data !== "object") return;
        if (floor) {
          if (!Number.isInteger(data.humans) || data.humans < 0 || !Array.isArray(data.sessions)) return;
          clearTimeout(timeout);
          retries = 0;
          var state = normalizeState(data);
          state.nounId = nounId;
          var peers = data.sessions.slice(0, 200).filter(function (s) {
            return s && s.kind === "human" && Number.isInteger(s.nounId) &&
              s.nounId > 0 && s.nounId <= 1000 && s.nounId !== nounId;
          }).map(function (s) { return s.nounId; });
          // A snapshot repeats recent waves. Accept only new ones from a present visitor to this Noun.
          var waves = Array.isArray(data.waves) ? data.waves.slice(-20) : [];
          waves.forEach(function (w) {
            if (!w || w.toNoun !== nounId || !peers.includes(w.fromNoun) ||
                !Number.isSafeInteger(w.at) || w.at < joined || w.at <= latestWave || w.at > Date.now() + 8000) return;
            latestWave = w.at;
            replyTo = w.fromNoun;
            notifyPulse({ kind: "wave", nounId: replyTo });
          });
          state.peer = peers.includes(replyTo) ? replyTo : peers[0];
          notifyState(state);
          return;
        }
        if (data.type === "hello") {
          handleHello(data, socket);
          return;
        }
        if (data.type === "pulse" && Object.hasOwn(PULSE_KINDS, data.kind)) {
          notifyPulse({ kind: data.kind, value: data.value, from: cleanText(data.from, 32) || null, nounId: Number.isInteger(data.nounId) ? data.nounId : null });
          return;
        }
        if (typeof data.humans === "number" || Array.isArray(data.sessions) || Array.isArray(data.rooms)) {
          var st = normalizeState(data);
          if (st) { retries = 0; notifyState(st); }
        }
      });
      ws.addEventListener("close", function () {
        if (ws === socket) retry();
      });
      ws.addEventListener("error", function () {
        /* close event handles fallback/retry */
      });
    }

    function onVisibility() {
      if (closed || o.autoConnect === false) return;
      if (hidden()) { disconnect(); status("away"); }
      else openSocket();
    }

    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", onVisibility);
    }

    if (o.autoConnect !== false) openSocket();

    return {
      getState: function () { return currentState; },
      getMode: function () { return mode; },
      onState: function (fn) {
        stateListeners.push(fn);
        if (currentState) fn(currentState, mode);
        return function () { var i = stateListeners.indexOf(fn); if (i >= 0) stateListeners.splice(i, 1); };
      },
      onPulse: function (fn) {
        pulseListeners.push(fn);
        return function () { var i = pulseListeners.indexOf(fn); if (i >= 0) pulseListeners.splice(i, 1); };
      },
      setState: function (patch) {
        if (floor || !patch || typeof patch !== "object") return false;
        var next = {};
        if (patch.mood != null) next.mood = cleanText(patch.mood, 24);
        if (patch.activity != null) next.activity = cleanText(patch.activity, 40);
        if (Number.isInteger(patch.seat) && patch.seat >= 0 && patch.seat <= 999) next.seat = patch.seat;
        if (typeof patch.done === "boolean") next.done = patch.done;
        if (Object.hasOwn(VISIBILITY_MODES, patch.visible)) next.visible = patch.visible;
        Object.assign(desired, next);
        return send(Object.assign({ type: "state" }, next));
      },
      pulse: function (pulseKind, value) {
        if (!Object.hasOwn(PULSE_KINDS, pulseKind)) return false;
        if (floor && (pulseKind !== "wave" || !currentState?.peer)) return false;
        var now = Date.now();
        if (now - lastPulseAt < (floor ? FLOOR_WAVE_MS : MIN_PULSE_MS)) return false;
        var frame = floor ? { type: "wave", to: currentState.peer, emoji: "👋" } :
          { type: "pulse", kind: pulseKind, value: typeof value === "number" && Number.isFinite(value) ? value : 1 };
        if (!send(frame)) return false;
        lastPulseAt = now;
        return true;
      },
      refresh: pollOnce,
      close: function () {
        closed = true;
        mode = "closed";
        disconnect();
        if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
          document.removeEventListener("visibilitychange", onVisibility);
        }
      },
    };
  }

  /* ---- Calm Neighborhood Bar widget: <div data-town-presence data-room="/open"></div> ---- */
  function mk(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function mount(el, opts) {
    if (!el || el.__townPresenceMounted) return null;
    el.__townPresenceMounted = true;
    el.classList.add("town-presence");
    var site = el.getAttribute("data-site") || (root.location && root.location.hostname) || "officenoun.xyz";
    var room = el.getAttribute("data-room") || (root.location && root.location.pathname) || "/";
    var floor = opts?.floor === true;
    var dot = mk("span", "tpr-dot");
    dot.setAttribute("aria-hidden", "true");
    var summary = mk("span", "tpr-summary", "looking around...");
    var waveBtn = mk("button", "tpr-wave", "wave");
    waveBtn.hidden = true;
    var client = connect({
      hub: el.getAttribute("data-hub") || DEFAULT_HUB,
      snapshot: el.getAttribute("data-snapshot") || DEFAULT_SNAPSHOT,
      site: site,
      room: room,
      floor: floor,
      onStatus: function (mode) {
        dot.dataset.mode = mode;
        waveBtn.hidden = true;
        summary.textContent = mode === "offline" ? "room unavailable. you can still take a desk." :
          mode === "away" ? "away" : "room disconnected. trying again…";
      },
    });
    var resetWave;
    function waveLabel() {
      var peer = client.getState()?.peer;
      return floor && peer ? "wave to № " + peer : "wave";
    }
    waveBtn.type = "button";
    waveBtn.addEventListener("click", function () {
      if (!client.pulse("wave", 1)) return;
      waveBtn.textContent = "wave sent";
      waveBtn.disabled = true;
      resetWave = setTimeout(function () { waveBtn.textContent = waveLabel(); waveBtn.disabled = false; }, floor ? FLOOR_WAVE_MS : 1800);
    });
    var list = mk("ul", "tpr-rooms");
    list.hidden = true;

    el.textContent = "";
    el.appendChild(dot);
    el.appendChild(summary);
    el.appendChild(waveBtn);
    el.appendChild(list);

    client.onState(function (st, mode) {
      dot.dataset.mode = mode;
      waveBtn.hidden = mode !== "ws" || (floor && !st.peer);
      if (!waveBtn.disabled) waveBtn.textContent = waveLabel();
      summary.textContent = formatLine(st, { site: site, room: room }) + (floor ? " · you’re № " + st.nounId : "");
      list.textContent = "";
      if (st && st.rooms && st.rooms.length) {
        list.hidden = false;
        st.rooms.slice(0, 8).forEach(function (r) {
          var li = mk("li");
          if (r.url) {
            var a = mk("a", "", r.label + " (" + (r.humans + r.agents) + ")");
            a.href = r.url;
            a.rel = "noopener noreferrer";
            li.appendChild(a);
          } else {
            li.textContent = r.label + " (" + (r.humans + r.agents) + ")";
          }
          list.appendChild(li);
        });
      } else {
        list.hidden = true;
      }
    });

    var close = client.close;
    client.close = function () {
      close();
      clearTimeout(resetWave);
      el.textContent = "";
      delete el.__townPresenceMounted;
    };
    return client;
  }

  if (typeof document !== "undefined") {
    var boot = function () {
      var nodes = document.querySelectorAll("[data-town-presence]:not([data-manual])");
      for (var i = 0; i < nodes.length; i++) mount(nodes[i]);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }

  root.TownPresence = {
    version: VERSION,
    connect: connect,
    mount: mount,
    formatLine: formatLine,
    _test: {
      normalizeState: normalizeState,
      safeWsUrl: safeWsUrl,
      safeHttpsUrl: safeHttpsUrl,
    },
  };
})(typeof window === "undefined" ? globalThis : window);
