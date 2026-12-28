/* Town Passport · v1 · CC0 · one classic script, zero dependencies.
   <div data-town-passport data-issuer="https://pointcast.xyz"></div>

   Unifies every identity a visitor brings onto any federated site:
   - L0: remembered name in localStorage["officenoun.me"]
   - L1: Ed25519 did:key badge in IndexedDB ("officenoun" / "people", shared with /open/me.js)
   - Optional issuer claims when a relying site explicitly enables its own /auth routes.
   - Social handles and connected addresses are local hints, never verified proofs.

   Never inserts untrusted data as HTML. Never sends keys off the device. */
(function (root) {
  "use strict";

  var VERSION = "1.0.0";
  var HINT_KEY = "officenoun.me";
  var DB_NAME = "officenoun";
  var STORE_NAME = "people";
  var DEFAULT_ISSUER = "https://pointcast.xyz";
  var LETTERS = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  var ED_PREFIX = [0xed, 0x01];
  var PKCS8_PREFIX = [0x30, 0x2e, 2, 1, 0, 0x30, 5, 6, 3, 0x2b, 0x65, 0x70, 4, 0x22, 4, 0x20];
  var enc = new TextEncoder();
  var dec = new TextDecoder();

  var state = {
    local: null,       // { name, address, keys, seed, far, on, days, last }
    federated: null,   // verified passport from /auth/session
    wallets: {},       // { tezos, solana, evm }
    sources: [],
    checkedSession: false,
  };
  var listeners = [];
  var drawerPromise = null;
  var stored = new WeakSet();
  var channel = null;

  var WALLET_RE = {
    tezos: /^tz[1-4][1-9A-HJ-NP-Za-km-z]{33}$/,
    solana: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
    evm: /^0x[0-9a-fA-F]{40}$/,
  };

  function broadcastSync(kind) {
    if (!channel) return;
    try { channel.postMessage({ kind: kind, at: Date.now() }); } catch (e) { /* ignore */ }
  }

  /* ---- encoding & did:key (wire-compatible with live-lib/open/badge.js) ---- */
  function b58(bytes) {
    var n = 0n, s = "";
    for (var i = 0; i < bytes.length; i++) n = n * 256n + BigInt(bytes[i]);
    while (n > 0n) { s = LETTERS[Number(n % 58n)] + s; n /= 58n; }
    return s;
  }
  function un58(s) {
    var n = 0n;
    for (var i = 0; i < s.length; i++) {
      var idx = LETTERS.indexOf(s[i]);
      if (idx < 0) return [];
      n = n * 58n + BigInt(idx);
    }
    var out = [];
    while (n > 0n) { out.unshift(Number(n & 255n)); n >>= 8n; }
    return out;
  }
  function b64u(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function un64u(s) {
    if (typeof s !== "string" || !/^[A-Za-z0-9_-]+$/.test(s)) throw new Error("bad-b64u");
    var pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
    var bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function addressOf(raw) {
    return "did:key:z" + b58(ED_PREFIX.concat(Array.from(raw)));
  }

  function keyOf(did) {
    var hit = /^did:key:z(6Mk[1-9A-HJ-NP-Za-km-z]{44})$/.exec(did || "");
    if (!hit) return null;
    var all = un58(hit[1]);
    return all.length === 34 && all[0] === ED_PREFIX[0] && all[1] === ED_PREFIX[1] ? Uint8Array.from(all.slice(2)) : null;
  }

  async function makeBadge(seed) {
    if (seed !== undefined && (!(seed instanceof Uint8Array) || seed.length !== 32)) throw new Error("bad-seed");
    var s = seed ? Uint8Array.from(seed) : root.crypto.getRandomValues(new Uint8Array(32));
    var der = Uint8Array.from(PKCS8_PREFIX.concat(Array.from(s)));
    var ed = { name: "Ed25519" };
    var open = await root.crypto.subtle.importKey("pkcs8", der, ed, true, ["sign"]);
    var jwk = await root.crypto.subtle.exportKey("jwk", open);
    var priv = await root.crypto.subtle.importKey("pkcs8", der, ed, false, ["sign"]);
    der.fill(0);
    return { keys: { privateKey: priv }, address: addressOf(un64u(jwk.x)), seed: s };
  }

  /* 12-char proof code matching live-lib/open/badge.js pass() */
  async function pass(did, on, who) {
    if (!keyOf(did) || !on || !who) return "";
    var msg = ["office noun badge 1", did, String(on).toLowerCase(), String(who).toLowerCase()].join("\n");
    var digest = new Uint8Array(await root.crypto.subtle.digest("SHA-256", enc.encode(msg)));
    return b58(digest).slice(-12);
  }

  /* Sign a Loom note body (wire-compatible with live-lib/open/badge.js) */
  async function signLoom(keys, room, name, said, now) {
    var minute = Math.floor((now || Date.now()) / 60000).toString(36);
    var payload = enc.encode(["office noun badge 1", room, name, said, minute].join("\n"));
    var sig = new Uint8Array(await root.crypto.subtle.sign("Ed25519", keys.privateKey, payload));
    return said + "\nsigned " + minute + " " + b64u(sig);
  }

  /* Sign a federated WebSocket presence challenge: "town presence 1\n<site>\n<room>\n<nonce>" */
  async function signPresence(keys, site, room, nonce) {
    if (!keys || !keys.privateKey || !site || !room || !nonce) throw new Error("bad-presence-challenge");
    var payload = enc.encode(["town presence 1", String(site), String(room), String(nonce)].join("\n"));
    var sig = new Uint8Array(await root.crypto.subtle.sign("Ed25519", keys.privateKey, payload));
    return b64u(sig);
  }

  async function verifyPresence(did, site, room, nonce, sigB64u) {
    var raw = keyOf(did);
    if (!raw || !site || !room || !nonce || typeof sigB64u !== "string") return false;
    try {
      var sig = un64u(sigB64u);
      if (sig.length !== 64) return false;
      var key = await root.crypto.subtle.importKey("raw", raw, { name: "Ed25519" }, false, ["verify"]);
      var payload = enc.encode(["town presence 1", String(site), String(room), String(nonce)].join("\n"));
      return await root.crypto.subtle.verify("Ed25519", key, sig, payload);
    } catch (e) {
      return false;
    }
  }

  /* ---- IndexedDB + localStorage["officenoun.me"] (shared with /open/me.js) ---- */
  function openDb() {
    if (!root.indexedDB) return Promise.reject(new Error("no-idb"));
    if (!drawerPromise) {
      drawerPromise = new Promise(function (ok, no) {
        var req = root.indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () {
          if (!req.result.objectStoreNames.contains(STORE_NAME)) {
            req.result.createObjectStore(STORE_NAME, { keyPath: "address" });
          }
        };
        req.onsuccess = function () { ok(req.result); };
        req.onerror = function () { no(req.error); };
        req.onblocked = function () { no(new Error("storage-blocked")); };
      });
    }
    return drawerPromise;
  }

  async function idbUse(mode, fn) {
    var db = await openDb();
    return new Promise(function (ok, no) {
      var tx = db.transaction(STORE_NAME, mode);
      var req = fn(tx.objectStore(STORE_NAME));
      tx.oncomplete = function () { ok(req && req.result); };
      tx.onerror = tx.onabort = function () { no(tx.error); };
    });
  }

  function cleanName(raw) {
    var s = String(raw == null ? "" : raw).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim();
    return s.slice(0, 32);
  }

  function readHint() {
    try {
      var v = JSON.parse(root.localStorage.getItem(HINT_KEY) || "null");
      var name = cleanName(v && v.name);
      return name ? { name: name } : null;
    } catch (e) {
      return null;
    }
  }

  function writeHint(name) {
    var n = cleanName(name);
    if (!n) return;
    try { root.localStorage.setItem(HINT_KEY, JSON.stringify({ name: n })); } catch (e) { /* private window */ }
  }

  async function loadLocal() {
    var all = [];
    try {
      all = (await idbUse("readonly", function (s) { return s.getAll(); })) || [];
    } catch (e) { /* private window or unsupported */ }
    var valid = all
      .filter(function (p) { return p && cleanName(p.name) && (!p.address || keyOf(p.address)); })
      .sort(function (a, b) { return (Number(b.last) || 0) - (Number(a.last) || 0); });
    if (valid.length) {
      state.local = valid[0];
      stored.add(state.local);
      return state.local;
    }
    var hint = readHint();
    state.local = hint ? { name: hint.name, address: "", keys: null, seed: null, far: false, on: [], days: [], last: 0 } : null;
    return state.local;
  }

  // Preserve the latest local history and PointCast preference across a rename or a legacy restore.
  async function storeBadge(p, existing) {
    var written = false;
    await idbUse("readwrite", function (s) {
      var read = s.get(p.address);
      read.onsuccess = function () {
        var current = read.result;
        if (existing && !current) return;
        delete p.pointcast;
        if (current) {
          p.days = current.days || [];
          p.on = current.on || [];
          if (current.pointcast) p.pointcast = current.pointcast;
        }
        s.put(Object.assign({}, p));
        written = true;
      };
    });
    if (!written) throw new Error("badge-removed");
  }

  async function saveName(rawName) {
    var name = cleanName(rawName);
    if (!name) throw new Error("bad-name");
    if (!state.local) await loadLocal();
    var existing = stored.has(state.local);
    var p = state.local && state.local.address
      ? Object.assign({}, state.local, { name: name, last: Date.now() })
      : { name: name, address: "", keys: null, seed: null, far: false, on: [], days: [], last: Date.now() };
    if (!p.address && root.crypto && root.crypto.subtle) {
      try {
        var b = await makeBadge();
        p.address = b.address;
        p.keys = b.keys;
        p.seed = b.seed;
      } catch (e) { /* older browser: keep name only */ }
    }
    if (p.address) {
      try {
        await storeBadge(p, existing);
        stored.add(p);
      } catch (e) {
        if (existing) { await loadLocal(); emit(); throw e; }
      }
    }
    state.local = p;
    writeHint(name);
    emit();
    broadcastSync("local");
    return snapshot();
  }

  /* ---- Legacy passkey restore only. Never enroll new credentials with a secret in a user handle. ---- */
  async function unpackPasskey(bytes) {
    if (!bytes || bytes.length < 33 || bytes.length > 64) return null;
    var name = cleanName(dec.decode(bytes.slice(32)));
    if (!name) return null;
    var b = await makeBadge(bytes.slice(0, 32));
    return { name: name, address: b.address, keys: b.keys, seed: b.seed, far: true, on: [], days: [], last: Date.now() };
  }

  async function canPasskey() {
    try {
      return !!(root.PublicKeyCredential && await root.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
    } catch (e) {
      return false;
    }
  }

  async function restorePasskey() {
    if (!root.navigator || !root.navigator.credentials) throw new Error("no-passkey");
    var cred = await root.navigator.credentials.get({
      publicKey: { challenge: root.crypto.getRandomValues(new Uint8Array(32)), userVerification: "required" },
    });
    var handle = new Uint8Array((cred && cred.response && cred.response.userHandle) || []);
    var p = await unpackPasskey(handle);
    if (!p) throw new Error("bad-passkey");
    await storeBadge(p, false);
    stored.add(p);
    state.local = p;
    writeHint(p.name);
    emit();
    broadcastSync("local");
    return snapshot();
  }

  /* ---- Bridges: OfficePocket, TezosDoor, and multi-chain wallets (Tezos / Solana / EVM) ---- */
  function linkWallet(chain, address) {
    var c = String(chain || "").toLowerCase();
    var a = String(address || "").trim();
    if (!WALLET_RE[c] || !WALLET_RE[c].test(a)) throw new Error("bad-wallet");
    state.wallets[c] = a;
    emit();
    broadcastSync("wallet");
    return snapshot();
  }

  function unlinkWallet(chain) {
    var c = String(chain || "").toLowerCase();
    if (WALLET_RE[c]) {
      delete state.wallets[c];
      emit();
      broadcastSync("wallet");
    }
    return snapshot();
  }

  async function syncPocket() {
    if (!root.OfficePocket || typeof root.OfficePocket.open !== "function") return;
    try {
      var p = await root.OfficePocket.open();
      if (p && p.tezos) state.wallets.tezos = state.wallets.tezos || p.tezos;
      if (p && p.solana) state.wallets.solana = state.wallets.solana || p.solana;
    } catch (e) { /* ignore */ }
  }

  function installWalletBridges() {
    if (typeof root.addEventListener !== "function") return;
    root.addEventListener("tezosdoor:connect", function (ev) {
      var addr = ev && ev.detail && ev.detail.address;
      if (typeof addr === "string" && WALLET_RE.tezos.test(addr)) {
        state.wallets.tezos = addr;
        emit();
      }
    });
    root.addEventListener("tezosdoor:signin", function (ev) {
      var addr = ev && ev.detail && ev.detail.address;
      if (typeof addr === "string" && WALLET_RE.tezos.test(addr)) {
        state.wallets.tezos = addr;
        emit();
      }
    });
    root.addEventListener("tezosdoor:disconnect", function () {
      delete state.wallets.tezos;
      emit();
    });
    root.addEventListener("storage", function (ev) {
      if (!ev || ev.key !== HINT_KEY) return;
      loadLocal().then(emit);
    });
    if (typeof root.BroadcastChannel === "function") {
      try {
        channel = new root.BroadcastChannel("town:passport");
        channel.addEventListener("message", function (ev) {
          var kind = ev && ev.data && ev.data.kind;
          if (kind === "signout") {
            state.federated = null;
            loadLocal().then(emit);
          } else if (kind === "session" && state.checkedSession) {
            checkSession();
          } else {
            loadLocal().then(emit);
          }
        });
      } catch (e) { /* ignore */ }
    }
  }

  /* ---- Federated Home Town SSO (PKCE + optional FedCM) ---- */
  function safeHttpsOrigin(raw) {
    try {
      var u = new URL(String(raw || "").trim());
      return u.protocol === "https:" && !u.username && !u.password && u.pathname === "/" && !u.search && !u.hash ? u.origin : "";
    } catch (e) {
      return "";
    }
  }

  function localEndpoint(raw, fallback) {
    var u = new URL(raw || fallback, root.location.origin);
    if (u.origin !== root.location.origin || u.username || u.password || u.search || u.hash ||
        u.pathname.startsWith("//")) throw new Error("bad-endpoint");
    return u.pathname;
  }

  async function checkSession(endpoint) {
    var url = localEndpoint(endpoint, "/auth/session");
    try {
      var r = await root.fetch(url, { credentials: "same-origin", redirect: "error", cache: "no-store", headers: { accept: "application/json" } });
      state.checkedSession = true;
      if (!r.ok) {
        state.federated = null;
        emit();
        return snapshot();
      }
      var j = await r.json();
      if (j && j.ok && j.passport) {
        state.federated = j.passport;
      } else {
        state.federated = null;
      }
    } catch (e) {
      state.federated = null;
      state.checkedSession = true;
    }
    emit();
    return snapshot();
  }

  async function tryFedCM(issuerOrigin, sessionEndpoint) {
    if (!root.IdentityCredential || !root.navigator || !root.navigator.credentials) return null;
    try {
      var endpoint = localEndpoint(sessionEndpoint, "/auth/session");
      var start = await root.fetch(endpoint, {
        method: "POST", credentials: "same-origin", redirect: "error",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "fedcm_begin", issuer: issuerOrigin }),
      });
      if (!start.ok) return null;
      var tx = await start.json();
      if (!tx || !tx.ok || typeof tx.nonce !== "string" || !/^[\w-]{32}$/.test(tx.nonce)) return null;
      var config = new URL(tx.configURL);
      if (config.origin !== issuerOrigin || config.username || config.password || config.hash) return null;
      var clientId = root.location.origin + "/.well-known/town.json";
      var cred = await root.navigator.credentials.get({
        identity: { providers: [{ configURL: config.href, clientId: clientId, params: { nonce: tx.nonce } }] },
      });
      if (!cred || !cred.token) return null;
      var res = await root.fetch(endpoint, {
        method: "POST",
        credentials: "same-origin", redirect: "error",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "fedcm", issuer: issuerOrigin, token: cred.token }),
      });
      if (!res.ok) return null;
      var j = await res.json();
      if (j && j.ok && j.passport) {
        state.federated = j.passport;
        emit();
        return snapshot();
      }
    } catch (e) {
      // Closing the browser prompt must not open a second sign-in page.
      if (e?.name === "NotAllowedError" || e?.name === "AbortError") return snapshot();
    }
    return null;
  }

  async function signIn(issuer, opts) {
    var o = opts || {};
    var origin = safeHttpsOrigin(issuer || DEFAULT_ISSUER);
    if (!origin) throw new Error("bad-issuer");
    if (o.fedcm !== false) {
      var fed = await tryFedCM(origin, o.sessionEndpoint);
      if (fed) return fed;
    }
    var startUrl = localEndpoint(o.startEndpoint, "/auth/start") +
      "?issuer=" + encodeURIComponent(origin) +
      "&returnTo=" + encodeURIComponent(o.returnTo || root.location.pathname);
    if (typeof o.navigate === "function") o.navigate(startUrl);
    else root.location.assign(startUrl);
    return null;
  }

  async function signOut(opts) {
    var o = opts || {};
    state.federated = null;
    try {
      await root.fetch(localEndpoint(o.sessionEndpoint, "/auth/session"), {
        method: "POST",
        credentials: "same-origin", redirect: "error",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      });
    } catch (e) { /* ignore */ }
    if (o.forgetLocal) {
      var prev = state.local;
      state.local = null;
      try { root.localStorage.removeItem(HINT_KEY); } catch (e) { /* ignore */ }
      if (prev && prev.address) {
        try { await idbUse("readwrite", function (s) { return s.delete(prev.address); }); } catch (e) { /* ignore */ }
      }
    }
    emit();
    broadcastSync("signout");
    return snapshot();
  }

  /* ---- Unified view ---- */
  function snapshot() {
    var f = state.federated;
    var l = state.local;
    var proofs = f && Array.isArray(f.proofs) ? f.proofs.slice() : [];
    var level = l && l.address && l.keys && l.keys.privateKey ? "L1" : "L0";
    if (f) level = ["L0", "L1", "L2", "L3"].includes(f.level) ? f.level : "L0";

    var sources = [];
    if (l && l.address) sources.push("local-badge");
    else if (l && l.name) sources.push("local-name");
    if (f && f.iss) sources.push("federated:" + f.iss);
    if (state.wallets.tezos) sources.push("tezos");
    if (state.wallets.solana) sources.push("solana");
    if (state.wallets.evm) sources.push("evm");

    return {
      level: level,
      kind: (f && f.kind) || "human",
      name: (f && f.name) || (l && l.name) || "",
      handle: (f && f.handle) || null,
      issuer: (f && f.iss) || null,
      sub: (f && f.sub) || (l && l.address) || "",
      nounId: (f && f.nounId != null) ? f.nounId : null,
      badge: l && l.address ? { address: l.address, far: !!l.far, hasKey: !!(l.keys && l.keys.privateKey) } : null,
      proofs: proofs,
      wallets: Object.assign({}, state.wallets),
      sources: sources,
    };
  }

  function emit() {
    var snap = snapshot();
    listeners.slice().forEach(function (fn) { try { fn(snap); } catch (e) { /* ignore */ } });
    if (typeof root.dispatchEvent === "function" && typeof CustomEvent === "function") {
      try { root.dispatchEvent(new CustomEvent("town:passport", { detail: snap })); } catch (e) { /* ignore */ }
    }
  }

  function onChange(fn) {
    listeners.push(fn);
    return function () {
      var i = listeners.indexOf(fn);
      if (i >= 0) listeners.splice(i, 1);
    };
  }

  async function signPresenceFor(site, room, nonce) {
    if (!state.local) await loadLocal();
    var p = state.local;
    if (!p || !p.keys || !p.address) return null;
    if (stored.has(p)) {
      try {
        if (await idbUse("readonly", function (s) { return s.getKey(p.address); }) !== p.address) {
          await loadLocal(); emit(); return null;
        }
      } catch (e) { return null; }
    }
    var sig = await signPresence(p.keys, site, room, nonce);
    return state.local === p ? { type: "badge", did: p.address, name: p.name || "", sig: sig } : null;
  }

  /* ---- Calm drop-in widget: <div data-town-passport data-issuer="https://pointcast.xyz"></div> ---- */
  function mk(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function mount(el) {
    if (!el || el.__townPassportMounted) return;
    el.__townPassportMounted = true;
    var issuer = safeHttpsOrigin(el.getAttribute("data-issuer"));
    var sessionEndpoint = el.getAttribute("data-session") || "/auth/session";
    var startEndpoint = el.getAttribute("data-start") || "/auth/start";
    el.classList.add("town-passport");

    function render(snap) {
      el.textContent = "";
      var line = mk("p", "tp-status");
      var actions = mk("div", "tp-actions");
      if (!issuer) {
        line.textContent = snap.badge ? "badge · " + snap.badge.address.slice(-8) : "you can start without a badge.";
      } else if (snap.issuer) {
        line.textContent = "hi " + (snap.name || snap.handle) + " · " + snap.handle + " (" + snap.level + ")";
        var outBtn = mk("button", "tp-btn tp-quiet", "sign out");
        outBtn.type = "button";
        outBtn.addEventListener("click", function () { signOut({ sessionEndpoint: sessionEndpoint }); });
        actions.appendChild(outBtn);
      } else if (snap.name) {
        line.textContent = "hi " + snap.name + " · on this device (" + snap.level + ")";
        var linkBtn = mk("button", "tp-btn", "connect passport");
        linkBtn.type = "button";
        linkBtn.addEventListener("click", function () { signIn(issuer, { startEndpoint: startEndpoint, sessionEndpoint: sessionEndpoint }); });
        actions.appendChild(linkBtn);
      } else {
        line.textContent = "no account needed. sign in if you want your badge everywhere.";
        var inBtn = mk("button", "tp-btn", "continue with pointcast");
        inBtn.type = "button";
        inBtn.addEventListener("click", function () { signIn(issuer, { startEndpoint: startEndpoint, sessionEndpoint: sessionEndpoint }); });
        actions.appendChild(inBtn);
      }
      el.appendChild(line);
      el.appendChild(actions);
    }

    onChange(render);
    init({ checkSession: !!issuer && el.getAttribute("data-check-session") === "true", sessionEndpoint: sessionEndpoint }).then(render);
  }

  async function init(opts) {
    var o = opts || {};
    await loadLocal();
    if (o.syncPocket === true) await syncPocket();
    if (o.checkSession) await checkSession(o.sessionEndpoint);
    else emit();
    return snapshot();
  }

  installWalletBridges();

  if (typeof document !== "undefined") {
    var boot = function () {
      var nodes = document.querySelectorAll("[data-town-passport]");
      for (var i = 0; i < nodes.length; i++) mount(nodes[i]);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
    else boot();
  }

  root.TownPassport = {
    version: VERSION,
    init: init,
    get: snapshot,
    onChange: onChange,
    saveName: saveName,
    linkWallet: linkWallet,
    unlinkWallet: unlinkWallet,
    signIn: signIn,
    signOut: signOut,
    checkSession: checkSession,
    canPasskey: canPasskey,
    restorePasskey: restorePasskey,
    makeBadge: makeBadge,
    keyOf: keyOf,
    addressOf: addressOf,
    pass: pass,
    signLoom: signLoom,
    signPresence: signPresence,
    verifyPresence: verifyPresence,
    signPresenceFor: signPresenceFor,
    mount: mount,
    _test: {
      unpackPasskey: unpackPasskey,
      cleanName: cleanName,
      reset: function () {
        state.local = null;
        state.federated = null;
        state.wallets = {};
        state.checkedSession = false;
        listeners.length = 0;
        drawerPromise = null;
      },
    },
  };
})(typeof window === "undefined" ? globalThis : window);
