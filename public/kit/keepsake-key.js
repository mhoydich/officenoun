/* Town Keepsake-as-Key · v1 · CC0 · zero dependencies.
   Embeds an encrypted Ed25519 badge seed inside any standard PNG file (ancillary tEXt chunk
   "town-passport"). Invisible to viewers, valid PNG everywhere, never uploads anything.
   Uses PBKDF2-SHA256 (600,000 rounds) + AES-256-GCM with AAD = "town-keepsake-v1". */
(function (root) {
  "use strict";

  var VERSION = 1;
  var CHUNK_KEY = "town-passport";
  var AAD_STR = "town-keepsake-v1";
  var DEFAULT_ROUNDS = 600000;
  var MIN_ROUNDS = 100000;
  var MAX_ROUNDS = 2000000;
  var MIN_PASS = 8;
  var MAX_BYTES = 8 * 1024 * 1024;
  var PNG_SIG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  var enc = new TextEncoder();
  var dec = new TextDecoder();

  /* ---- IEEE 802.3 CRC-32 for PNG chunks ---- */
  var CRC_TABLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xffffffff;
    for (var i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }

  function b64u(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function un64u(str) {
    if (typeof str !== "string" || !/^[A-Za-z0-9_-]+$/.test(str)) throw new Error("bad-b64u");
    var pad = str.length % 4 === 0 ? "" : "=".repeat(4 - (str.length % 4));
    var bin = atob(str.replace(/-/g, "+").replace(/_/g, "/") + pad);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function isPng(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 33) return false;
    for (var i = 0; i < 8; i++) if (bytes[i] !== PNG_SIG[i]) return false;
    return true;
  }

  function readChunks(bytes) {
    if (!isPng(bytes)) throw new Error("not-a-png");
    if (bytes.length > MAX_BYTES) throw new Error("picture-too-large");
    var view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    var pos = 8;
    var chunks = [];
    while (pos + 12 <= bytes.length) {
      var len = view.getUint32(pos, false);
      if (pos + 12 + len > bytes.length) throw new Error("corrupt-png");
      var type = String.fromCharCode(bytes[pos + 4], bytes[pos + 5], bytes[pos + 6], bytes[pos + 7]);
      if (chunks.length >= 4096 || (!chunks.length && (type !== "IHDR" || len !== 13))) throw new Error("corrupt-png");
      if ((type === "IEND" && len !== 0) || view.getUint32(pos + 8 + len, false) !== crc32(bytes.subarray(pos + 4, pos + 8 + len))) throw new Error("corrupt-png");
      var data = bytes.subarray(pos + 8, pos + 8 + len);
      chunks.push({ type: type, data: data, raw: bytes.subarray(pos, pos + 12 + len) });
      pos += 12 + len;
      if (type === "IEND") break;
    }
    if (pos !== bytes.length || !chunks.some(function (c) { return c.type === "IDAT"; }) || chunks[chunks.length - 1].type !== "IEND") throw new Error("corrupt-png");
    return chunks;
  }

  function buildChunk(type, data) {
    var out = new Uint8Array(12 + data.length);
    var view = new DataView(out.buffer);
    view.setUint32(0, data.length, false);
    for (var i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)), false);
    return out;
  }

  function buildTextChunk(keyword, value) {
    var k = enc.encode(keyword);
    var v = enc.encode(value);
    var data = new Uint8Array(k.length + 1 + v.length);
    data.set(k, 0);
    data[k.length] = 0;
    data.set(v, k.length + 1);
    return buildChunk("tEXt", data);
  }

  function findKeepsakeEnvelope(bytes) {
    var chunks = readChunks(bytes);
    var envelope = null;
    for (var i = 0; i < chunks.length; i++) {
      var ch = chunks[i];
      if (ch.type !== "tEXt") continue;
      var nul = ch.data.indexOf(0);
      if (nul !== CHUNK_KEY.length) continue;
      var key = dec.decode(ch.data.subarray(0, nul));
      if (key !== CHUNK_KEY) continue;
      if (envelope || ch.data.length > 4096) throw new Error("bad-keepsake");
      try {
        var parsed = JSON.parse(dec.decode(ch.data.subarray(nul + 1)));
        if (!parsed || parsed.kind !== "town-keepsake" || parsed.v !== VERSION) return null;
        envelope = parsed;
      } catch (e) {
        return null;
      }
    }
    return envelope;
  }

  async function deriveAesKey(passphrase, salt, rounds, usage) {
    var base = await root.crypto.subtle.importKey("raw", enc.encode(passphrase), "PBKDF2", false, ["deriveKey"]);
    return root.crypto.subtle.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: rounds },
      base,
      { name: "AES-GCM", length: 256 },
      false,
      [usage],
    );
  }

  /* Embed an encrypted badge seed into a PNG Uint8Array. Returns a new valid PNG Uint8Array. */
  async function embed(pngBytes, badge, passphrase, opts) {
    var bytes = pngBytes instanceof Uint8Array ? pngBytes : new Uint8Array(pngBytes);
    var chunks = readChunks(bytes);
    if (!badge || !(badge.seed instanceof Uint8Array) || badge.seed.length !== 32) throw new Error("bad-seed");
    if (typeof passphrase !== "string" || passphrase.length < MIN_PASS) throw new Error("pass-short");

    var o = opts || {};
    var rounds = Number.isInteger(o.rounds) ? o.rounds : DEFAULT_ROUNDS;
    if (rounds < MIN_ROUNDS || rounds > MAX_ROUNDS) throw new Error("bad-rounds");

    var salt = root.crypto.getRandomValues(new Uint8Array(16));
    var iv = root.crypto.getRandomValues(new Uint8Array(12));
    var aes = await deriveAesKey(passphrase, salt, rounds, "encrypt");
    var secret = {
      name: String(badge.name || "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 32),
      seed: b64u(badge.seed),
      address: typeof badge.address === "string" ? badge.address : "",
      handle: typeof badge.handle === "string" ? badge.handle.slice(0, 120) : null,
      issuer: typeof badge.issuer === "string" ? badge.issuer.slice(0, 120) : null,
    };
    var cipher = new Uint8Array(
      await root.crypto.subtle.encrypt(
        { name: "AES-GCM", iv: iv, additionalData: enc.encode(AAD_STR) },
        aes,
        enc.encode(JSON.stringify(secret)),
      ),
    );

    var envelope = {
      kind: "town-keepsake",
      v: VERSION,
      made: new Date().toISOString(),
      address: secret.address || null,
      rounds: rounds,
      salt: b64u(salt),
      iv: b64u(iv),
      ct: b64u(cipher),
    };

    var newChunk = buildTextChunk(CHUNK_KEY, JSON.stringify(envelope));
    var parts = [PNG_SIG];
    for (var i = 0; i < chunks.length; i++) {
      var ch = chunks[i];
      if (ch.type === "tEXt") {
        var nul = ch.data.indexOf(0);
        if (nul > 0 && dec.decode(ch.data.subarray(0, nul)) === CHUNK_KEY) continue;
      }
      if (ch.type === "IEND") parts.push(newChunk);
      parts.push(ch.raw);
    }

    var total = 0;
    for (var j = 0; j < parts.length; j++) total += parts[j].length;
    if (total > MAX_BYTES || parts.length > 4097) throw new Error("picture-too-large");
    var out = new Uint8Array(total);
    var offset = 0;
    for (var k = 0; k < parts.length; k++) { out.set(parts[k], offset); offset += parts[k].length; }
    return out;
  }

  /* Peek at a PNG without decrypting: returns { hasKeepsake, v, address, made } or null. */
  function inspect(pngBytes) {
    try {
      var bytes = pngBytes instanceof Uint8Array ? pngBytes : new Uint8Array(pngBytes);
      var env = findKeepsakeEnvelope(bytes);
      if (!env) return null;
      return { hasKeepsake: true, v: env.v, address: env.address || null, made: env.made || null };
    } catch (e) {
      return null;
    }
  }

  /* Decrypt and return { name, seed (Uint8Array 32), address, handle, issuer } from a keepsake PNG. */
  async function extract(pngBytes, passphrase) {
    var bytes = pngBytes instanceof Uint8Array ? pngBytes : new Uint8Array(pngBytes);
    var env = findKeepsakeEnvelope(bytes);
    if (!env) throw new Error("no-keepsake");
    if (typeof passphrase !== "string" || passphrase.length < MIN_PASS) throw new Error("wrong-pass");
    if (!Number.isInteger(env.rounds) || env.rounds < MIN_ROUNDS || env.rounds > MAX_ROUNDS) throw new Error("bad-keepsake");

    var salt, iv, ct;
    try {
      salt = un64u(env.salt);
      iv = un64u(env.iv);
      ct = un64u(env.ct);
    } catch (e) {
      throw new Error("bad-keepsake");
    }
    if (salt.length !== 16 || iv.length !== 12 || ct.length < 32) throw new Error("bad-keepsake");

    var aes = await deriveAesKey(passphrase, salt, env.rounds, "decrypt");
    var plain;
    try {
      var buf = await root.crypto.subtle.decrypt({ name: "AES-GCM", iv: iv, additionalData: enc.encode(AAD_STR) }, aes, ct);
      plain = JSON.parse(dec.decode(new Uint8Array(buf)));
    } catch (e) {
      throw new Error("wrong-pass");
    }
    var seed = un64u(plain.seed);
    if (seed.length !== 32) throw new Error("bad-keepsake");
    if (env.address && plain.address && env.address !== plain.address) throw new Error("wrong-pass");
    return {
      name: String(plain.name || "").slice(0, 32),
      seed: seed,
      address: String(plain.address || ""),
      handle: plain.handle || null,
      issuer: plain.issuer || null,
    };
  }

  root.TownKeepsake = {
    version: "1.0.0",
    CHUNK_KEY: CHUNK_KEY,
    MIN_PASS: MIN_PASS,
    MAX_BYTES: MAX_BYTES,
    embed: embed,
    inspect: inspect,
    extract: extract,
    _test: { crc32: crc32, isPng: isPng, readChunks: readChunks },
  };
})(typeof window === "undefined" ? globalThis : window);
