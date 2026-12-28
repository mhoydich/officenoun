/* Town Doors Vouch · v1 · CC0 · zero dependencies.
   Two zero-server web-of-trust onboarding handshakes built on Ed25519 did:key badges:
   1. Open-Door Pass (single QR/link): Host signs a short-lived invite; Guest scans it and
      countersigns with their own did:key. Any verifier checks BOTH signatures + expiry.
   2. Direct Vouch: Host explicitly signs an introduction naming a Guest's did:key.
   Introductions are social receipts. They grant no access and shared links can have multiple guests. */
(function (root) {
  "use strict";

  var VERSION = "1.0.0";
  var LETTERS = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
  var ED_PREFIX = [0xed, 0x01];
  var MAX_INVITE_TTL = 15 * 60;
  var MAX_VOUCH_TTL = 30 * 24 * 60 * 60;
  var enc = new TextEncoder();
  var dec = new TextDecoder();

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

  function keyOf(did) {
    if (typeof did !== "string") return null;
    var hit = /^did:key:z(6Mk[1-9A-HJ-NP-Za-km-z]{44})$/.exec(did || "");
    if (!hit) return null;
    var all = un58(hit[1]);
    return all.length === 34 && all[0] === ED_PREFIX[0] && all[1] === ED_PREFIX[1] ? Uint8Array.from(all.slice(2)) : null;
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

  function clean(raw, max) {
    return String(raw == null ? "" : raw).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  }

  async function edSign(privateKey, lines) {
    var sig = new Uint8Array(await root.crypto.subtle.sign("Ed25519", privateKey, enc.encode(lines.join("\n"))));
    return b64u(sig);
  }

  async function edVerify(did, lines, sigB64u) {
    var raw = keyOf(did);
    if (!raw || typeof sigB64u !== "string") return false;
    try {
      var sig = un64u(sigB64u);
      if (sig.length !== 64) return false;
      var key = await root.crypto.subtle.importKey("raw", raw, { name: "Ed25519" }, false, ["verify"]);
      return await root.crypto.subtle.verify("Ed25519", key, sig, enc.encode(lines.join("\n")));
    } catch (e) {
      return false;
    }
  }

  function inviteLines(p) {
    var lines = ["town door invite 1", p.site, p.room, p.host, p.hostName, p.nonce, String(p.iat), String(p.exp)];
    if (p.job !== undefined) lines.push("job " + p.job);
    return lines;
  }

  function claimLines(p) {
    var lines = ["town door claim 1", p.site, p.room, p.host, p.guest, p.guestName, p.nonce, String(p.iat), String(p.exp)];
    if (p.job !== undefined) lines.push("job " + p.job);
    return lines;
  }

  function vouchLines(v) {
    return ["town vouch 1", v.site, v.room, v.host, v.hostName, v.guest, v.guestName, v.nonce, String(v.iat), String(v.exp)];
  }

  function inScope(p, o, maxSeconds) {
    var now = Number.isInteger(o.nowSec) ? o.nowSec : Math.floor(Date.now() / 1000);
    return !!p && p.v === 1 && keyOf(p.host) &&
      typeof p.site === "string" && /^[a-z0-9.-]{1,80}(:[0-9]{1,5})?$/i.test(p.site) &&
      typeof p.room === "string" && /^\/[A-Za-z0-9._/-]{0,79}$/.test(p.room) &&
      (!o.site || p.site === o.site) && (!o.room || p.room === o.room) &&
      typeof p.hostName === "string" && p.hostName === clean(p.hostName, 32) &&
      (p.job === undefined || (typeof p.job === "string" && p.job && p.job === clean(p.job, 32))) &&
      typeof p.nonce === "string" && /^[a-z0-9_-]{16}$/i.test(p.nonce) &&
      Number.isSafeInteger(p.iat) && Number.isSafeInteger(p.exp) && p.iat <= now &&
      now < p.exp && p.exp - p.iat <= maxSeconds;
  }

  async function verifyDoorPass(pass, opts) {
    if (!inScope(pass, opts || {}, MAX_INVITE_TTL) || typeof pass.hostSig !== "string" || pass.hostSig.length !== 86) return false;
    return edVerify(pass.host, inviteLines(pass), pass.hostSig);
  }

  /* ---- 1. Open-Door Pass: Host opens the door for 2 minutes; Guest scans QR & countersigns ---- */
  async function createDoorPass(host, opts) {
    var o = opts || {};
    if (!host || !keyOf(host.address) || !host.keys || !host.keys.privateKey) throw new Error("bad-host");
    var now = Number.isInteger(o.nowSec) ? o.nowSec : Math.floor(Date.now() / 1000);
    var ttl = Math.floor(Math.max(30, Math.min(MAX_INVITE_TTL, Number(o.ttlSeconds) || 120)));
    var pass = {
      v: 1,
      site: clean(o.site || "officenoun.xyz", 80),
      room: clean(o.room || "/open", 80) || "/",
      host: host.address,
      hostName: clean(host.name, 32),
      nonce: b64u(root.crypto.getRandomValues(new Uint8Array(12))),
      iat: now,
      exp: now + ttl,
    };
    if (o.job !== undefined) pass.job = o.job;
    if (!inScope(pass, o, MAX_INVITE_TTL)) throw new Error("bad-scope");
    pass.hostSig = await edSign(host.keys.privateKey, inviteLines(pass));
    return pass;
  }

  function encodeDoorPass(pass) {
    return b64u(enc.encode(JSON.stringify(pass)));
  }

  function decodeDoorPass(str) {
    try {
      if (typeof str !== "string" || str.length > 1600) return null;
      var raw = String(str || "").replace(/^#?(?:vouch|door)=/, "").trim();
      var p = JSON.parse(dec.decode(un64u(raw)));
      if (!p || p.v !== 1 || !keyOf(p.host) || typeof p.hostSig !== "string" ||
          Object.keys(p).some(function (k) { return !["v","host","hostName","site","room","nonce","iat","exp","hostSig","job"].includes(k); })) return null;
      return p;
    } catch (e) {
      return null;
    }
  }

  async function claimDoorPass(pass, guest, opts) {
    var o = opts || {};
    var now = Number.isInteger(o.nowSec) ? o.nowSec : Math.floor(Date.now() / 1000);
    if (!pass || !keyOf(pass.host) || typeof pass.hostSig !== "string") throw new Error("bad-invite");
    if (!guest || !keyOf(guest.address) || !guest.keys || !guest.keys.privateKey) throw new Error("bad-guest");
    if (pass.host === guest.address) throw new Error("self-vouch-refused");
    if (now >= pass.exp) throw new Error("invite-expired");
    var validHost = await verifyDoorPass(pass, o);
    if (!validHost) throw new Error("bad-invite-signature");

    var claim = {
      v: 1,
      kind: "door-pass-claim",
      site: pass.site,
      room: pass.room,
      host: pass.host,
      hostName: pass.hostName,
      guest: guest.address,
      guestName: clean(guest.name, 32),
      nonce: pass.nonce,
      iat: pass.iat,
      exp: pass.exp,
      hostSig: pass.hostSig,
    };
    if (pass.job !== undefined) claim.job = pass.job;
    claim.guestSig = await edSign(guest.keys.privateKey, claimLines(claim));
    return claim;
  }

  async function verifyDoorPassClaim(claim, opts) {
    var o = opts || {};
    var now = Number.isInteger(o.nowSec) ? o.nowSec : Math.floor(Date.now() / 1000);
    if (!claim || claim.kind !== "door-pass-claim" || claim.v !== 1) return null;
    if (!keyOf(claim.host) || !keyOf(claim.guest) || claim.host === claim.guest) return null;
    if (o.site && claim.site !== o.site) return null;
    if (o.room && claim.room !== o.room) return null;
    if (typeof claim.guestName !== "string" || claim.guestName !== clean(claim.guestName, 32)) return null;

    var hostOk = await verifyDoorPass(claim, { ...o, nowSec: now });
    if (!hostOk) return null;
    var guestOk = await edVerify(claim.guest, claimLines(claim), claim.guestSig);
    if (!guestOk) return null;

    return {
      verified: true,
      level: "L1.5",
      host: claim.host,
      hostName: clean(claim.hostName, 32),
      guest: claim.guest,
      guestName: clean(claim.guestName, 32),
      job: claim.job,
      site: claim.site,
      room: claim.room,
      nonce: claim.nonce,
      exp: claim.exp,
    };
  }

  /* ---- 2. Direct Vouch: Host explicitly vouches for a specific Guest did:key ---- */
  async function createVouch(host, guestDid, opts) {
    var o = opts || {};
    if (!host || !keyOf(host.address) || !host.keys || !host.keys.privateKey) throw new Error("bad-host");
    if (!keyOf(guestDid)) throw new Error("bad-guest");
    if (host.address === guestDid) throw new Error("self-vouch-refused");
    var now = Number.isInteger(o.nowSec) ? o.nowSec : Math.floor(Date.now() / 1000);
    var ttl = Math.floor(Math.max(60, Math.min(MAX_VOUCH_TTL, Number(o.ttlSeconds) || 7 * 24 * 60 * 60)));
    var v = {
      v: 1,
      kind: "direct-vouch",
      site: clean(o.site || "officenoun.xyz", 80),
      room: clean(o.room || "/open", 80) || "/",
      host: host.address,
      hostName: clean(host.name, 32),
      guest: guestDid,
      guestName: clean(o.guestName || "", 32),
      nonce: b64u(root.crypto.getRandomValues(new Uint8Array(12))),
      iat: now,
      exp: now + ttl,
    };
    v.sig = await edSign(host.keys.privateKey, vouchLines(v));
    return v;
  }

  async function verifyVouch(v, opts) {
    var o = opts || {};
    var now = Number.isInteger(o.nowSec) ? o.nowSec : Math.floor(Date.now() / 1000);
    if (!v || v.kind !== "direct-vouch" || v.v !== 1) return null;
    if (!keyOf(v.host) || !keyOf(v.guest) || v.host === v.guest) return null;
    if (!inScope(v, { ...o, nowSec: now }, MAX_VOUCH_TTL) || v.guestName !== clean(v.guestName, 32)) return null;
    var ok = await edVerify(v.host, vouchLines(v), v.sig);
    if (!ok) return null;
    return {
      verified: true,
      level: "L1.5",
      host: v.host,
      hostName: clean(v.hostName, 32),
      guest: v.guest,
      guestName: clean(v.guestName, 32),
      site: v.site,
      room: v.room,
      nonce: v.nonce,
      exp: v.exp,
    };
  }

  root.TownVouch = {
    version: VERSION,
    createDoorPass: createDoorPass,
    encodeDoorPass: encodeDoorPass,
    decodeDoorPass: decodeDoorPass,
    verifyDoorPass: verifyDoorPass,
    claimDoorPass: claimDoorPass,
    verifyDoorPassClaim: verifyDoorPassClaim,
    createVouch: createVouch,
    verifyVouch: verifyVouch,
  };
})(typeof window === "undefined" ? globalThis : window);
