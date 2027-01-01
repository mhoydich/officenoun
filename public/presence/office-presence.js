/* Office Noun live presence — CC0.
   Connects to PointCast's shared Durable Object WebSocket room for officenoun.xyz
   so visitors see who else is in the office right now as little Office Noun avatars.
   Gracefully hides when offline, on unsupported hosts, or if the socket doesn't connect.
   Builds all DOM with createElement / textContent only (safe DOM APIs only). */
(function (root) {
  "use strict";

  var ROOM_URL = "wss://pointcast.xyz/api/room?url=" + encodeURIComponent("/officenoun/floor");
  var CANON = [
    "calendar",
    "calculator",
    "stapler",
    "coffee",
    "phone",
    "mailbox",
    "mouse",
    "mug",
    "pencil",
    "laptop"
  ];
  var MAX_VISIBLE = 12;
  var MAX_MSG_BYTES = 200000;
  var WAVE_GAP_MS = 2600; // At most four waves in the room's rolling ten-second window.
  var KEEPALIVE_MS = 30000;
  var HIBERNATE_MS = 60000;
  var INITIAL_TIMEOUT_MS = 8000;
  var SESSION_KEY = "on:presence:noun";
  var VISIT_KEY = "on:presence:visit";
  var TUCK_KEY = "on:presence:tucked";

  function whole(v, lo, hi) {
    return typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;
  }

  // on a phone it starts folded away, because open it covers half the page. on the channel's page too, because open it sits on the sound button
  function startsTucked(kept, width, path) {
    return kept === "1" || (kept !== "0" && (whole(width, 1, 700) || /^\/live(\/|$)/.test(path)));
  }

  function cleanPath(raw) {
    if (typeof raw !== "string") return "/";
    var p = raw.split(/[?#]/)[0].trim();
    if (!p.startsWith("/")) p = "/" + p;
    p = p.replace(/\/{2,}/g, "/");
    if (!/^\/[A-Za-z0-9/_.-]{0,79}$/.test(p)) return "/";
    return p;
  }

  function cleanCountry(raw) {
    return typeof raw === "string" && /^[A-Z]{2}$/.test(raw) ? raw : "";
  }

  function cleanKind(raw) {
    return raw === "agent" || raw === "wallet" ? raw : "human";
  }

  function normalizeNounId(v) {
    if (!whole(v, 1, 1199)) return 1;
    return v;
  }

  function canonSlug(nounId) {
    var n = normalizeNounId(nounId);
    return CANON[(n - 1) % CANON.length];
  }

  function avatarLabel(nounId) {
    var n = normalizeNounId(nounId);
    return canonSlug(n) + " #" + n;
  }

  function avatarSrc(nounId, assetRoot, officeNounApi, traitsLoaded) {
    var n = normalizeNounId(nounId);
    var base = typeof assetRoot === "string" ? assetRoot.replace(/\/+$/, "") : "";
    if (n <= CANON.length) {
      return base + "/nouns/" + CANON[n - 1] + ".svg";
    }
    if (officeNounApi && traitsLoaded && typeof officeNounApi.forDay === "function" && typeof officeNounApi.src === "function") {
      try {
        var rendered = officeNounApi.src(officeNounApi.forDay(n), base);
        if (typeof rendered === "string" && (rendered.startsWith("data:image/svg+xml,") || rendered.endsWith(".svg"))) {
          return rendered;
        }
      } catch (e) { /* fall back to canon svg */ }
    }
    return base + "/nouns/" + canonSlug(n) + ".svg";
  }

  function randomSid(w) {
    var bytes = new Uint8Array(16);
    try {
      w.crypto.getRandomValues(bytes);
    } catch (e) {
      for (var i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.from(bytes, function (b) { return (b % 36).toString(36); }).join("");
  }

  /* One number for one visit, so opening another page doesn't make you another person. It goes when the tab does. */
  function loadSid(w) {
    try {
      var kept = w.sessionStorage && w.sessionStorage.getItem(VISIT_KEY);
      if (typeof kept === "string" && /^[0-9a-z]{16}$/.test(kept)) return kept;
    } catch (e) { /* blocked storage */ }
    var fresh = randomSid(w);
    try {
      if (w.sessionStorage) w.sessionStorage.setItem(VISIT_KEY, fresh);
    } catch (e) { /* blocked storage */ }
    return fresh;
  }

  function pickNounId(w, exclude) {
    var n = 1;
    try {
      var arr = new Uint32Array(1);
      w.crypto.getRandomValues(arr);
      n = (arr[0] % 1000) + 1;
    } catch (e) {
      n = Math.floor(Math.random() * 1000) + 1;
    }
    if (exclude && n === exclude) n = (n % 1000) + 1;
    return n;
  }

  function loadNounId(w) {
    try {
      var raw = w.sessionStorage && w.sessionStorage.getItem(SESSION_KEY);
      var parsed = raw ? parseInt(raw, 10) : NaN;
      if (whole(parsed, 1, 1000)) return parsed;
    } catch (e) { /* blocked storage */ }
    var fresh = pickNounId(w, 0);
    saveNounId(w, fresh);
    return fresh;
  }

  function saveNounId(w, id) {
    try {
      if (w.sessionStorage) w.sessionStorage.setItem(SESSION_KEY, String(id));
    } catch (e) { /* blocked storage */ }
  }

  function allowedHost(w) {
    var host = (w && w.location && w.location.hostname) || "";
    if (/^(www\.)?officenoun\.xyz$/.test(host)) return true;
    if (/^([a-z0-9-]+\.)?officenoun\.pages\.dev$/.test(host)) return true;
    var search = (w && w.location && w.location.search) || "";
    if ((host === "localhost" || host === "127.0.0.1") && /(?:^\?|&)presence=live(?:&|$)/.test(search)) return true;
    return false;
  }

  /* Parse one PresenceRoom broadcast payload cleanly; untrusted JSON -> strict plain summary */
  function parseBroadcast(raw, myNounId) {
    if (typeof raw !== "string" || raw.length > MAX_MSG_BYTES) return null;
    var data;
    try {
      data = JSON.parse(raw);
    } catch (e) {
      return null;
    }
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;

    var humans = whole(data.humans, 0, 1000000) ? data.humans : 0;
    var agents = whole(data.agents, 0, 1000000) ? data.agents : 0;
    var sessions = [];
    var seen = new Set();

    if (Array.isArray(data.sessions)) {
      var list = data.sessions.slice(0, 64);
      for (var i = 0; i < list.length; i++) {
        var s = list[i];
        if (!s || typeof s !== "object") continue;
        var nid = normalizeNounId(typeof s.nounId === "number" ? Math.floor(s.nounId) : 1);
        var kind = cleanKind(s.kind);
        var p = cleanPath(s.currentPath);
        var country = cleanCountry(s.country);
        var key = kind + ":" + nid + ":" + p + ":" + i;
        if (seen.has(key)) continue;
        seen.add(key);
        sessions.push({
          nounId: nid,
          kind: kind,
          currentPath: p,
          country: country
        });
      }
    }

    var waves = [];
    if (Array.isArray(data.waves)) {
      var wlist = data.waves.slice(-20);
      for (var j = 0; j < wlist.length; j++) {
        var wv = wlist[j];
        if (!wv || typeof wv !== "object") continue;
        if (!whole(wv.fromNoun, 1, 1199) || !whole(wv.at, 1, 9e15)) continue;
        var toNoun = whole(wv.toNoun, 1, 1199) ? wv.toNoun : 0;
        waves.push({
          fromNoun: wv.fromNoun,
          toNoun: toNoun,
          emoji: "👋",
          at: wv.at
        });
      }
    }

    var total = Math.max(1, humans + agents, sessions.length);
    return {
      humans: Math.max(humans, sessions.length ? 0 : 1),
      agents: agents,
      total: total,
      sessions: sessions,
      waves: waves,
      myNounId: normalizeNounId(myNounId)
    };
  }

  function orderRoster(sessions, myNounId, myPath) {
    var me = {
      nounId: normalizeNounId(myNounId),
      kind: "human",
      currentPath: cleanPath(myPath),
      country: "",
      isYou: true
    };
    var others = [];
    var matchedMe = false;
    for (var i = 0; i < sessions.length; i++) {
      var s = sessions[i];
      if (!matchedMe && s.kind === "human" && s.nounId === me.nounId) {
        matchedMe = true;
        me.country = s.country || "";
        continue;
      }
      others.push({
        nounId: s.nounId,
        kind: s.kind,
        currentPath: s.currentPath,
        country: s.country,
        isYou: false
      });
    }
    return [me].concat(others);
  }

  function countLine(humans, agents, total) {
    var h = whole(humans, 0, 1000000) ? humans : 0;
    var a = whole(agents, 0, 1000000) ? agents : 0;
    if (a > 0 && h > 0) {
      return h + " in the office · " + a + (a === 1 ? " bot" : " bots");
    }
    if (a > 0 && h === 0) {
      return a + (a === 1 ? " bot" : " bots") + " in the office";
    }
    var n = Math.max(1, h, whole(total, 0, 1000000) ? total : 1);
    return n === 1 ? "1 in the office" : n + " in the office";
  }

  function peerTitle(peer) {
    var base = avatarLabel(peer.nounId);
    if (peer.isYou) {
      return base + " (you) · on " + peer.currentPath + " · click to switch noun";
    }
    var parts = [peer.kind === "agent" ? "bot · " + base : base, "on " + peer.currentPath];
    parts.push("click to wave");
    return parts.join(" · ");
  }

  function clock(w) {
    return typeof w.now === "function" ? w.now() : Date.now();
  }

  function connect(handlers, env) {
    var w = env || root;
    var h = handlers || {};
    function emit(k, v) {
      try {
        if (typeof h[k] === "function") h[k](v);
      } catch (e) { /* never crash bus from ui callback */ }
    }
    if (!allowedHost(w) || typeof w.WebSocket !== "function" || (h.abort && h.abort.aborted)) {
      return Promise.resolve(null);
    }

    return new Promise(function (ready) {
      var sid = loadSid(w);
      var myNounId = whole(h.nounId, 1, 1000) ? h.nounId : loadNounId(w);
      var myPath = cleanPath((w.location && w.location.pathname) || "/");
      var ws = null;
      var up = false;
      var over = false;
      var asleep = false;
      var told = false;
      var tries = 0;
      var beat = 0;
      var again = 0;
      var nap = 0;
      var wait = 0;
      var lastWaveAt = -WAVE_GAP_MS;
      var doc = w.document;

      function send(obj) {
        if (!ws || !up) return false;
        try {
          ws.send(JSON.stringify(obj));
          return true;
        } catch (e) {
          return false;
        }
      }

      function identify() {
        return send({
          type: "identify",
          nounId: myNounId,
          kind: "human",
          currentPath: myPath,
          where: "officenoun"
        });
      }

      function hang() {
        var s = ws;
        ws = null;
        up = false;
        if (s && !over) emit("offline");
        w.clearInterval(beat);
        if (s) {
          try { s.close(1000, "bye"); } catch (e) { /* already closed */ }
        }
      }

      var api = {
        getNounId: function () { return myNounId; },
        setNounId: function (nextId) {
          if (!whole(nextId, 1, 1000)) return false;
          myNounId = nextId;
          saveNounId(w, nextId);
          return identify();
        },
        wave: function (toNoun) {
          if (!up || !whole(toNoun, 1, 1199) || toNoun === myNounId) return false;
          var now = clock(w);
          if (now - lastWaveAt < WAVE_GAP_MS) return false;
          // PointCast reads "to" on a request and broadcasts "toNoun" in the room snapshot.
          if (!send({ type: "wave", to: toNoun, emoji: "👋" })) return false;
          lastWaveAt = now;
          return true;
        },
        // The long desk uses only these signals. No arbitrary text or pointer events.
        signal: function (event, fields) {
          if (typeof event !== "string" || event.length > 48) return false;
          if (/^unstamp:\d{1,12}$/.test(event)) return send({ type: "signal", event: event });
          if (!/^(?:fx:(?:bell|coffee|plane|lamp|copier|punch|lights)|(?:fx:stamp|wall):\d{1,4}:\d:\d{1,12})$/.test(event)) return false;
          if (!fields || !whole(fields.x, 0, 10000) || !whole(fields.y, 0, 10000) || !whole(fields.hue, 0, 359)) return false;
          return send({ type: "signal", event: event, x: fields.x, y: fields.y, hue: fields.hue });
        },
        close: function () {
          if (over) return;
          over = true;
          if (h.abort) h.abort.removeEventListener("abort", api.close);
          if (!told) { told = true; ready(null); }
          w.clearTimeout(again);
          w.clearTimeout(nap);
          w.clearTimeout(wait);
          if (doc && doc.removeEventListener) doc.removeEventListener("visibilitychange", onVisibility);
          if (w.removeEventListener) {
            w.removeEventListener("pagehide", onLeave);
            w.removeEventListener("pageshow", onReturn);
          }
          hang();
        }
      };

      function finish(val) {
        if (told) return;
        told = true;
        w.clearTimeout(wait);
        if (!val) api.close();
        ready(val);
      }

      function scheduleReconnect() {
        if (over || asleep) return;
        tries += 1;
        if (!told && tries >= 3) return finish(null);
        var delay = Math.min(30000, 1500 * Math.pow(2, Math.min(tries - 1, 4)));
        w.clearTimeout(again);
        again = w.setTimeout(dial, delay);
      }

      function dial() {
        if (over || asleep || ws) return;
        var s;
        var openedAt = 0;
        try {
          s = ws = new w.WebSocket(ROOM_URL + "&sid=" + sid);
        } catch (e) {
          ws = null;
          return scheduleReconnect();
        }
        s.onopen = function () {
          if (s !== ws) return;
          up = true;
          openedAt = clock(w);
          emit("open", { api: api, prefix: sid.slice(0, 8) });
          identify();
          w.clearInterval(beat);
          beat = w.setInterval(function () { send({ type: "ping" }); }, KEEPALIVE_MS);
          finish(api);
        };
        s.onmessage = function (ev) {
          if (s !== ws) return;
          // The home desk validates its own snapshot, including join times and recent effects.
          if (typeof h.packet === "function") {
            if (ev && typeof ev.data === "string" && ev.data.length <= MAX_MSG_BYTES) emit("packet", ev.data);
            return;
          }
          var parsed = parseBroadcast(ev && ev.data, myNounId);
          if (parsed) emit("state", parsed);
        };
        s.onclose = s.onerror = function () {
          if (s !== ws) return;
          if (openedAt && clock(w) - openedAt > 20000) tries = 0;
          hang();
          scheduleReconnect();
        };
      }

      function onVisibility() {
        w.clearTimeout(nap);
        if (over) return;
        if (doc && doc.hidden) {
          nap = w.setTimeout(function () {
            asleep = true;
            w.clearTimeout(again);
            hang();
          }, HIBERNATE_MS);
          return;
        }
        wake();
      }

      function start() {
        if (!told) wait = w.setTimeout(function () { finish(null); }, INITIAL_TIMEOUT_MS);
        dial();
      }

      function wake() {
        if (over || !asleep || (doc && doc.hidden)) return;
        asleep = false;
        tries = 0;
        start();
      }

      /* Say goodbye on the way out, or the room keeps your seat for another minute and a half. */
      function onLeave() {
        if (over) return;
        w.clearTimeout(nap);
        w.clearTimeout(again);
        w.clearTimeout(wait);
        asleep = true;
        hang();
      }

      /* The Back button can bring a page back exactly as it was, but without its connection. */
      function onReturn(ev) {
        if (ev && ev.persisted) wake();
      }

      if (h.abort) h.abort.addEventListener("abort", api.close, { once: true });
      if (doc && doc.addEventListener) doc.addEventListener("visibilitychange", onVisibility);
      if (w.addEventListener) {
        w.addEventListener("pagehide", onLeave);
        w.addEventListener("pageshow", onReturn);
      }
      if (doc && doc.hidden) asleep = true;
      else start();
    });
  }

  function detectAssetRoot(doc) {
    try {
      var cur = doc.currentScript;
      var src = cur && cur.getAttribute ? cur.getAttribute("src") : "";
      if (!src) {
        var scripts = doc.querySelectorAll ? doc.querySelectorAll('script[src*="office-presence.js"]') : [];
        if (scripts.length) src = scripts[scripts.length - 1].getAttribute("src") || "";
      }
      var idx = src.indexOf("/presence/office-presence.js");
      if (idx >= 0) return src.slice(0, idx);
    } catch (e) { /* default root */ }
    return "";
  }

  function mount(w) {
    // a page inside a page (the screens on /live/, the television) isn't another person
    try { if (w.top && w.self && w.top !== w.self) return null; } catch (e) { return null; }
    w = w || root;
    var doc = w.document;
    if (!doc || !doc.body || !allowedHost(w)) return;
    if (doc.getElementById("on-presence-dock")) return;

    var assetRoot = detectAssetRoot(doc);
    var myNounId = loadNounId(w);
    var myPath = cleanPath((w.location && w.location.pathname) || "/");
    var tucked = false;
    try {
      var kept = w.sessionStorage && w.sessionStorage.getItem(TUCK_KEY);
      tucked = startsTucked(kept, w.innerWidth, myPath);
    } catch (e) { /* ignore */ }

    var dock = doc.createElement("aside");
    dock.id = "on-presence-dock";
    dock.className = "on-presence";
    dock.setAttribute("aria-label", "Who is in the office now");
    dock.hidden = true;

    var card = doc.createElement("div");
    card.className = "on-presence__card";

    var top = doc.createElement("div");
    top.className = "on-presence__top";

    var status = doc.createElement("a");
    status.className = "on-presence__status";
    status.href = "/#long-desk";
    status.title = "Go to the long desk. Seats count visits, including separate tabs. Bots can identify themselves.";
    var dot = doc.createElement("span");
    dot.className = "on-presence__dot";
    dot.setAttribute("aria-hidden", "true");
    var countEl = doc.createElement("span");
    countEl.textContent = "1 in the office";
    status.appendChild(dot);
    status.appendChild(countEl);
    var deskLink = doc.createElement("span");
    deskLink.textContent = "desk ↗";
    status.appendChild(deskLink);

    var whisperEl = doc.createElement("span");
    whisperEl.className = "on-presence__whisper";
    whisperEl.setAttribute("aria-live", "polite");

    var tuckBtn = doc.createElement("button");
    tuckBtn.type = "button";
    tuckBtn.className = "on-presence__tuck";
    tuckBtn.setAttribute("aria-label", "Minimize office presence");
    tuckBtn.textContent = "–";

    top.appendChild(status);
    top.appendChild(whisperEl);
    top.appendChild(tuckBtn);

    var floor = doc.createElement("div");
    floor.className = "on-presence__floor";

    var rosterEl = doc.createElement("ul");
    rosterEl.className = "on-presence__roster";
    rosterEl.setAttribute("role", "list");

    var deskEl = doc.createElement("div");
    deskEl.className = "on-presence__desk";
    deskEl.setAttribute("aria-hidden", "true");

    floor.appendChild(rosterEl);
    floor.appendChild(deskEl);

    card.appendChild(top);
    card.appendChild(floor);

    var pill = doc.createElement("button");
    pill.type = "button";
    pill.className = "on-presence__pill";
    pill.setAttribute("aria-label", "Show who is in the office");
    var pillDot = doc.createElement("span");
    pillDot.className = "on-presence__dot";
    pillDot.setAttribute("aria-hidden", "true");
    var pillCount = doc.createElement("span");
    pillCount.textContent = "1";
    pill.appendChild(pillDot);
    pill.appendChild(pillCount);

    dock.appendChild(card);
    dock.appendChild(pill);
    doc.body.appendChild(dock);

    function syncTuck() {
      card.hidden = tucked;
      pill.hidden = !tucked;
      try {
        if (w.sessionStorage) w.sessionStorage.setItem(TUCK_KEY, tucked ? "1" : "0");
      } catch (e) { /* ignore */ }
    }
    syncTuck();

    tuckBtn.addEventListener("click", function () { tucked = true; syncTuck(); });
    pill.addEventListener("click", function () { tucked = false; syncTuck(); });

    var line = null;
    var lastState = null;
    var seenWaves = new Set();
    var waveMap = new Map();
    var whisperTimer = 0;

    function whisper(msg) {
      whisperEl.textContent = msg;
      w.clearTimeout(whisperTimer);
      if (msg) {
        whisperTimer = w.setTimeout(function () { whisperEl.textContent = ""; }, 4000);
      }
    }

    function render(state) {
      lastState = state;
      dock.hidden = false;
      var lineText = countLine(state.humans, state.agents, state.total);
      countEl.textContent = lineText;
      status.setAttribute("aria-label", lineText + ". Go to the long desk");
      pillCount.textContent = String(state.total);
      pill.title = lineText + " — click to see avatars";

      var now = clock(w);
      for (var wi = 0; wi < state.waves.length; wi++) {
        var wv = state.waves[wi];
        var wkey = wv.fromNoun + ":" + wv.toNoun + ":" + wv.at;
        if (!seenWaves.has(wkey)) {
          seenWaves.add(wkey);
          if (seenWaves.size > 120) seenWaves.delete(seenWaves.values().next().value);
          waveMap.set(wv.fromNoun, now + 2200);
          if (wv.fromNoun !== myNounId) {
            whisper(avatarLabel(wv.fromNoun) + (wv.toNoun === myNounId ? " waved at you" : " waved"));
          }
        }
      }

      var peers = orderRoster(state.sessions, myNounId, myPath);
      var visible = peers.slice(0, MAX_VISIBLE);
      var overflow = Math.max(0, state.total - visible.length);
      var traitsLoaded = Boolean(w.OFFICE_TRAITS);

      while (rosterEl.firstChild) rosterEl.removeChild(rosterEl.firstChild);

      for (var i = 0; i < visible.length; i++) {
        (function (peer) {
          var li = doc.createElement("li");
          li.className = "on-presence__peer";

          var btn = doc.createElement("button");
          btn.type = "button";
          btn.className = "on-presence__btn" +
            (peer.isYou ? " on-presence__btn--you" : "") +
            (peer.kind === "agent" ? " on-presence__btn--agent" : "");
          var titleText = peerTitle(peer);
          btn.title = titleText;
          btn.setAttribute("aria-label", titleText);

          var img = doc.createElement("img");
          img.className = "on-presence__img";
          img.width = 32;
          img.height = 32;
          img.alt = avatarLabel(peer.nounId);
          img.decoding = "async";
          img.src = avatarSrc(peer.nounId, assetRoot, w.OfficeNoun, traitsLoaded);
          btn.appendChild(img);

          if (peer.isYou) {
            var youTag = doc.createElement("span");
            youTag.className = "on-presence__tag on-presence__tag--you";
            youTag.textContent = "you";
            btn.appendChild(youTag);
            btn.addEventListener("click", function () {
              myNounId = pickNounId(w, myNounId);
              if (line) line.setNounId(myNounId);
              whisper("now " + avatarLabel(myNounId));
              if (lastState) render(lastState);
            });
          } else {
            if (peer.kind === "agent") {
              var botTag = doc.createElement("span");
              botTag.className = "on-presence__tag";
              botTag.textContent = "bot";
              btn.appendChild(botTag);
            }
            btn.addEventListener("click", function () {
              if (line && line.wave(peer.nounId)) {
                waveMap.set(peer.nounId, clock(w) + 2000);
                whisper("waved at " + avatarLabel(peer.nounId));
                if (lastState) render(lastState);
              }
            });
          }

          var until = waveMap.get(peer.nounId);
          if (until && until > now) {
            var bubble = doc.createElement("span");
            bubble.className = "on-presence__wave";
            bubble.setAttribute("aria-hidden", "true");
            bubble.textContent = "👋";
            li.appendChild(bubble);
            // A page can disable all animations. Keep the original expiry across redraws.
            w.setTimeout(function () { bubble.remove(); }, until - now);
          }

          li.appendChild(btn);
          rosterEl.appendChild(li);
        })(visible[i]);
      }

      if (overflow > 0) {
        var moreLi = doc.createElement("li");
        moreLi.className = "on-presence__peer";
        var moreEl = doc.createElement("span");
        moreEl.className = "on-presence__more";
        moreEl.textContent = "+" + overflow;
        moreEl.title = overflow + " more in the office";
        moreLi.appendChild(moreEl);
        rosterEl.appendChild(moreLi);
      }
    }

    connect({
      nounId: myNounId,
      state: render,
      offline: function () { dock.hidden = true; }
    }, w).then(function (connected) {
      if (!connected) {
        if (dock.parentNode) dock.parentNode.removeChild(dock);
        return;
      }
      line = connected;
      render({
        humans: 1,
        agents: 0,
        total: 1,
        sessions: [{ nounId: myNounId, kind: "human", currentPath: myPath, country: "" }],
        waves: [],
        myNounId: myNounId
      });
    });
  }

  var exported = {
    ROOM_URL: ROOM_URL,
    CANON: CANON,
    cleanPath: cleanPath,
    cleanCountry: cleanCountry,
    cleanKind: cleanKind,
    normalizeNounId: normalizeNounId,
    canonSlug: canonSlug,
    avatarLabel: avatarLabel,
    avatarSrc: avatarSrc,
    allowedHost: allowedHost,
    loadNounId: loadNounId,
    startsTucked: startsTucked,
    parseBroadcast: parseBroadcast,
    orderRoster: orderRoster,
    countLine: countLine,
    peerTitle: peerTitle,
    connect: connect,
    mount: mount
  };

  if (typeof module === "object" && module.exports) {
    module.exports = exported;
    return;
  }
  root.OfficePresence = exported;
  // a page that draws its visitors its own way borrows the room and leaves the dock: <script src="…" data-quiet>
  var tag = root.document && root.document.currentScript;
  if (root.document && !(tag && tag.hasAttribute && tag.hasAttribute("data-quiet"))) {
    if (root.document.readyState === "loading") {
      root.document.addEventListener("DOMContentLoaded", function () { mount(root); }, { once: true });
    } else {
      mount(root);
    }
  }
})(typeof window === "undefined" ? globalThis : window);
