/* the pocket · office noun's own small wallet · v1 · CC0
   One random seed, two keys: one tezos (tz1) address, one solana address.
   - Keys are Ed25519, made by the browser and stored non-extractable in IndexedDB.
     Page code can ask them to sign. It cannot read them out.
   - The seed exists only while the pocket is being made or opened from a backup.
     It is never stored in the clear and never leaves the browser.
   - v1 signs sentences: certificates and hellos. It cannot build, sign or send a
     transaction, and sign() refuses anything that isn't in the office's own format.
   - It is for free keepsakes. Don't keep money in it.
   No network calls anywhere in this file. */
(function (root) {
  "use strict";
  var DB = "office-pocket", STORE = "keys", ROW = "v1";
  var HEAD = "office noun pocket. this is a sentence, not a transaction.";
  var ROUNDS = 600000, MIN_PASS = 12, MAX_BODY = 1200;
  var subtle = root.crypto && root.crypto.subtle;
  var enc = new TextEncoder(), dec = new TextDecoder();

  /* ---- bytes ---- */
  function concat() {
    var n = 0, i, o = 0; for (i = 0; i < arguments.length; i++) n += arguments[i].length;
    var out = new Uint8Array(n); for (i = 0; i < arguments.length; i++) { out.set(arguments[i], o); o += arguments[i].length; }
    return out;
  }
  function hex(b) { return Array.from(b, function (x) { return x.toString(16).padStart(2, "0"); }).join(""); }
  function b64(b) { var s = ""; b.forEach(function (x) { s += String.fromCharCode(x); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function unb64(s) {
    if (typeof s !== "string" || !/^[A-Za-z0-9_-]*$/.test(s)) throw new Error("bad base64url");
    return Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), function (c) { return c.charCodeAt(0); });
  }

  /* ---- base58 (bitcoin alphabet, both chains use it) ---- */
  var A58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  function b58(bytes) {
    var d = [], z = 0, i, j, c;
    while (z < bytes.length && bytes[z] === 0) z++;
    for (i = z; i < bytes.length; i++) {
      c = bytes[i];
      for (j = 0; j < d.length; j++) { c += d[j] << 8; d[j] = c % 58; c = (c / 58) | 0; }
      while (c) { d.push(c % 58); c = (c / 58) | 0; }
    }
    return "1".repeat(z) + d.reverse().map(function (x) { return A58[x]; }).join("");
  }
  async function b58check(prefix, bytes) {
    var body = concat(Uint8Array.from(prefix), bytes);
    var h = new Uint8Array(await subtle.digest("SHA-256", await subtle.digest("SHA-256", body)));
    return b58(concat(body, h.slice(0, 4)));
  }

  /* ---- blake2b, unkeyed (RFC 7693), because WebCrypto has none and tezos needs it ---- */
  var M64 = (1n << 64n) - 1n;
  var IV = ["6a09e667f3bcc908", "bb67ae8584caa73b", "3c6ef372fe94f82b", "a54ff53a5f1d36f1", "510e527fade682d1", "9b05688c2b3e6c1f", "1f83d9abfb41bd6b", "5be0cd19137e2179"].map(function (x) { return BigInt("0x" + x); });
  var SIG = [
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], [14, 10, 4, 8, 9, 15, 13, 6, 1, 12, 0, 2, 11, 7, 5, 3],
    [11, 8, 12, 0, 5, 2, 15, 13, 10, 14, 3, 6, 7, 1, 9, 4], [7, 9, 3, 1, 13, 12, 11, 14, 2, 6, 5, 10, 4, 0, 15, 8],
    [9, 0, 5, 7, 2, 4, 10, 15, 14, 1, 11, 12, 6, 8, 3, 13], [2, 12, 6, 10, 0, 11, 8, 3, 4, 13, 7, 5, 15, 14, 1, 9],
    [12, 5, 1, 15, 14, 13, 4, 10, 0, 7, 6, 3, 9, 2, 8, 11], [13, 11, 7, 14, 12, 1, 3, 9, 5, 0, 15, 4, 8, 6, 2, 10],
    [6, 15, 14, 9, 11, 3, 0, 8, 12, 2, 13, 7, 1, 4, 10, 5], [10, 2, 8, 4, 7, 6, 1, 5, 15, 11, 9, 14, 3, 12, 13, 0]
  ];
  function rotr(x, n) { return ((x >> BigInt(n)) | (x << BigInt(64 - n))) & M64; }
  function blake2b(input, size) {
    var h = IV.slice(), off = 0, t = 0, len = input.length;
    h[0] ^= 0x01010000n ^ BigInt(size);
    do {
      var block = new Uint8Array(128), take = Math.min(128, len - off), m = [], v, i, r, s;
      block.set(input.subarray(off, off + take)); off += take; t += take;
      var last = off >= len, view = new DataView(block.buffer);
      for (i = 0; i < 16; i++) m.push(view.getBigUint64(i * 8, true));
      v = h.concat(IV); v[12] ^= BigInt(t); if (last) v[14] ^= M64;
      var g = function (a, b, c, d, x, y) {
        v[a] = (v[a] + v[b] + x) & M64; v[d] = rotr(v[d] ^ v[a], 32); v[c] = (v[c] + v[d]) & M64; v[b] = rotr(v[b] ^ v[c], 24);
        v[a] = (v[a] + v[b] + y) & M64; v[d] = rotr(v[d] ^ v[a], 16); v[c] = (v[c] + v[d]) & M64; v[b] = rotr(v[b] ^ v[c], 63);
      };
      for (r = 0; r < 12; r++) {
        s = SIG[r % 10];
        g(0, 4, 8, 12, m[s[0]], m[s[1]]); g(1, 5, 9, 13, m[s[2]], m[s[3]]); g(2, 6, 10, 14, m[s[4]], m[s[5]]); g(3, 7, 11, 15, m[s[6]], m[s[7]]);
        g(0, 5, 10, 15, m[s[8]], m[s[9]]); g(1, 6, 11, 12, m[s[10]], m[s[11]]); g(2, 7, 8, 13, m[s[12]], m[s[13]]); g(3, 4, 9, 14, m[s[14]], m[s[15]]);
      }
      for (i = 0; i < 8; i++) h[i] ^= v[i] ^ v[i + 8];
    } while (off < len);
    var out = new Uint8Array(64), ov = new DataView(out.buffer);
    h.forEach(function (x, i) { ov.setBigUint64(i * 8, x, true); });
    return out.slice(0, size);
  }

  /* ---- keys ---- */
  var PKCS8 = Uint8Array.from([0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04, 0x20]);
  async function chainSeed(seed, chain) {
    var k = await subtle.importKey("raw", seed, "HKDF", false, ["deriveBits"]);
    return new Uint8Array(await subtle.deriveBits({ name: "HKDF", hash: "SHA-256", salt: enc.encode("officenoun.xyz/pocket/v1"), info: enc.encode(chain) }, k, 256));
  }
  async function keyFor(secret) {
    var der = concat(PKCS8, secret);
    var open = await subtle.importKey("pkcs8", der, { name: "Ed25519" }, true, ["sign"]);
    var pub = unb64((await subtle.exportKey("jwk", open)).x);
    var key = await subtle.importKey("pkcs8", der, { name: "Ed25519" }, false, ["sign"]);
    der.fill(0);
    return { key: key, pub: pub };
  }
  async function tezosAddress(pub) { return b58check([6, 161, 159], blake2b(pub, 20)); }
  async function addressFor(chain, pub) {
    if (!(pub instanceof Uint8Array) || pub.length !== 32) throw new Error("bad public key");
    if (chain === "tezos") return tezosAddress(pub);
    if (chain === "solana") return b58(pub);
    throw new Error("unknown chain");
  }
  async function rowFrom(seed) {
    var t = await chainSeed(seed, "tezos"), s = await chainSeed(seed, "solana");
    var tk = await keyFor(t), sk = await keyFor(s);
    t.fill(0); s.fill(0);
    return {
      v: 1, made: new Date().toISOString(),
      tezos: { key: tk.key, pub: tk.pub, address: await tezosAddress(tk.pub) },
      solana: { key: sk.key, pub: sk.pub, address: b58(sk.pub) }
    };
  }

  /* ---- storage ---- */
  function db() {
    return new Promise(function (ok, no) {
      var r = root.indexedDB.open(DB, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(STORE); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); };
    });
  }
  async function tx(mode, work) {
    var d = await db();
    try {
      return await new Promise(function (ok, no) {
        var t = d.transaction(STORE, mode), req = work(t.objectStore(STORE));
        t.oncomplete = function () { ok(req && req.result); }; t.onerror = t.onabort = function () { no(t.error); };
      });
    } finally { d.close(); }
  }
  function load() { return tx("readonly", function (s) { return s.get(ROW); }); }
  function show(row) { return row ? { made: row.made, tezos: row.tezos.address, solana: row.solana.address } : null; }

  /* ---- backup file ---- */
  function passOk(p) { return typeof p === "string" && p.length >= MIN_PASS; }
  async function wrapKey(pass, salt, rounds, use) {
    var k = await subtle.importKey("raw", enc.encode(pass.normalize("NFKC")), "PBKDF2", false, ["deriveKey"]);
    return subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: rounds }, k, { name: "AES-GCM", length: 256 }, false, [use]);
  }
  async function lock(seed, pass, who) {
    if (!passOk(pass)) throw new Error("pass-short");
    var salt = root.crypto.getRandomValues(new Uint8Array(16)), iv = root.crypto.getRandomValues(new Uint8Array(12));
    var file = { kind: "office-pocket-backup", v: 1, tezos: who.tezos, solana: who.solana, kdf: "PBKDF2-SHA256", rounds: ROUNDS, salt: b64(salt), iv: b64(iv) };
    var box = await subtle.encrypt({ name: "AES-GCM", iv: iv, additionalData: enc.encode(who.tezos + "|" + who.solana) }, await wrapKey(pass, salt, ROUNDS, "encrypt"), seed);
    file.box = b64(new Uint8Array(box));
    return JSON.stringify(file, null, 2);
  }
  async function unlock(text, pass) {
    var f;
    try { f = JSON.parse(text); } catch (e) { throw new Error("not-a-backup"); }
    if (!f || f.kind !== "office-pocket-backup" || f.v !== 1) throw new Error("not-a-backup");
    /* the file can't talk us into weak or endless work */
    if (!Number.isInteger(f.rounds) || f.rounds < ROUNDS || f.rounds > 5000000) throw new Error("not-a-backup");
    var seed;
    try {
      var salt = unb64(f.salt), iv = unb64(f.iv);
      seed = new Uint8Array(await subtle.decrypt({ name: "AES-GCM", iv: iv, additionalData: enc.encode(f.tezos + "|" + f.solana) }, await wrapKey(pass, salt, f.rounds, "decrypt"), unb64(f.box)));
    } catch (e) { throw new Error("wrong-pass"); }
    if (seed.length !== 32) throw new Error("not-a-backup");
    return { seed: seed, file: f };
  }

  /* ---- sentences ---- */
  function compose(o) {
    var body = String(o.body || "");
    if (!body || body.length > MAX_BODY || /[^\x0a\x20-\x7e]/.test(body)) throw new Error("bad-body");
    if (!/^[a-z]{3,20}$/.test(o.use || "")) throw new Error("bad-use");
    return [HEAD, "site: " + o.site, "use: " + o.use, "chain: " + o.chain, "address: " + o.address, "at: " + o.at, "nonce: " + o.nonce, "", body].join("\n");
  }
  function parse(text) {
    var m = /^(.+)\nsite: (https?:\/\/[a-z0-9.:-]+)\nuse: ([a-z]{3,20})\nchain: (tezos|solana)\naddress: ([1-9A-HJ-NP-Za-km-z]{32,44})\nat: (\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z)\nnonce: ([0-9a-f]{32})\n\n([\x0a\x20-\x7e]{1,1200})$/.exec(String(text));
    if (!m || m[1] !== HEAD) return null;
    return { site: m[2], use: m[3], chain: m[4], address: m[5], at: m[6], nonce: m[7], body: m[8] };
  }
  /* what the key actually signs. tezos wallets sign the blake2b hash of a packed string
     (0x05 marks data, never an operation); solana wallets sign the text itself. */
  function bytesFor(chain, text) {
    var raw = enc.encode(text);
    if (chain === "solana") return raw;
    var head = new Uint8Array(6); head[0] = 5; head[1] = 1; new DataView(head.buffer).setUint32(2, raw.length);
    return blake2b(concat(head, raw), 32);
  }
  async function sign(o) {
    var row = await load(); if (!row) throw new Error("no-pocket");
    var chain = o.chain === "solana" ? "solana" : "tezos", k = row[chain];
    var text = compose({
      body: o.body, use: o.use, chain: chain, address: k.address, site: root.location.origin,
      at: new Date().toISOString(), nonce: hex(root.crypto.getRandomValues(new Uint8Array(16)))
    });
    if (!parse(text)) throw new Error("bad-body");
    var sig = new Uint8Array(await subtle.sign({ name: "Ed25519" }, k.key, bytesFor(chain, text)));
    return { text: text, pub: b64(k.pub), sig: b64(sig) };
  }
  /* returns the parsed sentence if the signature is real and the key owns the address, else null */
  async function verify(s, want) {
    try {
      var p = parse(s.text); if (!p) return null;
      if (want && ((want.site && p.site !== want.site) || (want.use && p.use !== want.use))) return null;
      var pub = unb64(s.pub), sig = unb64(s.sig);
      if (sig.length !== 64 || await addressFor(p.chain, pub) !== p.address) return null;
      var key = await subtle.importKey("raw", pub, { name: "Ed25519" }, false, ["verify"]);
      return await subtle.verify({ name: "Ed25519" }, key, sig, bytesFor(p.chain, s.text)) ? p : null;
    } catch (e) { return null; }
  }

  root.OfficePocket = {
    MIN_PASS: MIN_PASS,
    supported: async function () {
      try { if (!subtle || !root.indexedDB) return false; await subtle.generateKey({ name: "Ed25519" }, false, ["sign", "verify"]); return true; } catch (e) { return false; }
    },
    open: async function () { try { return show(await load()); } catch (e) { return null; } },
    /* makes a pocket and returns the locked backup. never replaces one that is already here. */
    create: async function (pass) {
      if (await load()) throw new Error("already-here");
      if (!passOk(pass)) throw new Error("pass-short");
      var seed = root.crypto.getRandomValues(new Uint8Array(32));
      try {
        var row = await rowFrom(seed), who = show(row), backup = await lock(seed, pass, who);
        await tx("readwrite", function (s) { return s.add(row, ROW); });
        try { if (root.navigator.storage && root.navigator.storage.persist) await root.navigator.storage.persist(); } catch (e) { /* fine without */ }
        return { pocket: who, backup: backup };
      } finally { seed.fill(0); }
    },
    restore: async function (text, pass) {
      if (await load()) throw new Error("already-here");
      var u = await unlock(text, pass);
      try {
        var row = await rowFrom(u.seed), who = show(row);
        if (who.tezos !== u.file.tezos || who.solana !== u.file.solana) throw new Error("not-a-backup");
        await tx("readwrite", function (s) { return s.add(row, ROW); });
        return who;
      } finally { u.seed.fill(0); }
    },
    /* the way out: the two keys in the shapes other wallets import. */
    takeout: async function (text, pass) {
      var u = await unlock(text, pass);
      try {
        var t = await chainSeed(u.seed, "tezos"), s = await chainSeed(u.seed, "solana"), sk = await keyFor(s);
        var out = { tezos: { address: u.file.tezos, secret: await b58check([13, 15, 58, 7], t) }, solana: { address: b58(sk.pub), secret: b58(concat(s, sk.pub)) } };
        t.fill(0); s.fill(0); return out;
      } finally { u.seed.fill(0); }
    },
    forget: function () { return tx("readwrite", function (s) { return s.delete(ROW); }); },
    sign: sign, verify: verify, parse: parse,
    _test: { blake2b: blake2b, b58: b58, hex: hex, bytesFor: bytesFor, compose: compose, HEAD: HEAD }
  };
})(typeof window === "undefined" ? globalThis : window);
