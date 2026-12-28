import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

import * as Badge from "../live-lib/open/badge.js";
import * as Auth from "../functions/_lib/town-auth.js";
import { onRequestGet as authStart } from "../functions/auth/start.js";
import { onRequestGet as authCallback } from "../functions/auth/callback.js";
import { onRequestGet as authSessionGet, onRequestPost as authSessionPost } from "../functions/auth/session.js";
import { onRequestGet as postCheck } from "../functions/open/post.js";

async function makeEd25519JwkPair(kid = "k1") {
  const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const pubJwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  return {
    privateKey: pair.privateKey,
    jwks: { keys: [{ kty: "OKP", crv: "Ed25519", use: "sig", kid, x: pubJwk.x }] },
    kid,
  };
}

function cookiePairFrom(setCookieHeader, name) {
  const match = new RegExp(`(?:^|,\\s*)${name}=([^;]+)`).exec(setCookieHeader || "");
  return match ? `${name}=${match[1]}` : "";
}

test("public/.well-known/town.json declares the federated town manifest", async () => {
  const doc = JSON.parse(await readFile(new URL("../public/.well-known/town.json", import.meta.url), "utf8"));
  assert.equal(doc.schema, "pointcast.town/v1");
  assert.equal(doc.site, "https://officenoun.xyz");
  assert.ok(doc.redirect_uris.includes("https://officenoun.xyz/auth/callback"));
  assert.equal(doc.auth.default_issuer, "https://pointcast.xyz");
  assert.equal(doc.presence.hub, "wss://pointcast.xyz/api/presence");
  assert.ok(Array.isArray(doc.presence.rooms) && doc.presence.rooms.length >= 3);
});

test("safeIssuer and safeReturnTo block SSRF and open redirects", () => {
  assert.equal(Auth.safeIssuer("https://pointcast.xyz/"), "https://pointcast.xyz");
  assert.equal(Auth.safeIssuer("https://ELSE-NOPE.evil.com"), "");
  assert.equal(Auth.safeIssuer("https://evil.example", ["*"]), "https://evil.example");
  for (const bad of ["http://pointcast.xyz", "https://localhost", "https://127.0.0.1", "https://10.0.0.1", "https://a.local", "https://u:p@pointcast.xyz", "https://pointcast.xyz:8443", "javascript:alert(1)"]) {
    assert.equal(Auth.safeIssuer(bad, ["*"]), "", bad);
  }
  assert.equal(Auth.safeReturnTo("/open/?me=1#top"), "/open/?me=1#top");
  for (const bad of ["//evil.com", "https://evil.com/x", "/\\evil.com", "javascript:alert(1)", ""]) {
    assert.equal(Auth.safeReturnTo(bad, "/"), "/", bad);
  }
});

test("Ed25519 Passport JWT verifies valid claims and rejects alg tricks, tampering, and expiry", async () => {
  const { privateKey, jwks, kid } = await makeEd25519JwkPair("pc-2027");
  const now = 1_800_000_000;
  const claims = {
    iss: "https://pointcast.xyz",
    aud: "https://officenoun.xyz",
    sub: "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
    handle: "mike@pointcast.xyz",
    name: "mike",
    nounId: 453,
    kind: "human",
    level: "L2",
    proofs: ["x:mhoydich", "tezos:tz1UWibBbQXvuSkThsLUGAaL4R5j7X3PSCKj", "bad proof with spaces"],
    iat: now,
    exp: now + 3600,
  };
  const jwt = await Auth.signPassportJwt(claims, privateKey, { kid });
  const ok = await Auth.verifyPassportJwt(jwt, jwks, {
    expectedIssuer: "https://pointcast.xyz",
    expectedAudience: "https://officenoun.xyz",
    nowSec: now + 10,
  });
  assert.equal(ok.name, "mike");
  assert.equal(ok.handle, "mike@pointcast.xyz");
  assert.equal(ok.nounId, 453);
  assert.deepEqual(ok.proofs, ["x:mhoydich", "tezos:tz1UWibBbQXvuSkThsLUGAaL4R5j7X3PSCKj"]);

  // Tampered payload fails
  const parts = jwt.split(".");
  const forgedPayload = Auth.b64uEncode(new TextEncoder().encode(JSON.stringify({ ...claims, name: "admin" })));
  await assert.rejects(Auth.verifyPassportJwt(`${parts[0]}.${forgedPayload}.${parts[2]}`, jwks, { nowSec: now }), /bad-signature/);

  // alg=none fails
  const noneHeader = Auth.b64uEncode(new TextEncoder().encode(JSON.stringify({ alg: "none", typ: "JWT" })));
  await assert.rejects(Auth.verifyPassportJwt(`${noneHeader}.${parts[1]}.${parts[2]}`, jwks, { nowSec: now }), /unsupported-alg/);

  // Wrong audience, wrong issuer, and expired token fail
  await assert.rejects(Auth.verifyPassportJwt(jwt, jwks, { expectedAudience: "https://other.xyz", nowSec: now }), /audience-mismatch/);
  await assert.rejects(Auth.verifyPassportJwt(jwt, jwks, { expectedIssuer: "https://other.xyz", nowSec: now }), /issuer-mismatch/);
  await assert.rejects(Auth.verifyPassportJwt(jwt, jwks, { nowSec: now + 4000 }), /token-expired/);
});

test("full stateless PKCE round-trip: /auth/start -> /auth/callback -> /auth/session -> logout", async () => {
  Auth.clearJwksCache();
  const { privateKey, jwks, kid } = await makeEd25519JwkPair("pc-1");
  const now = Math.floor(Date.now() / 1000);
  let seenChallenge = "";
  let seenVerifier = "";

  const mockFetch = async (url, init = {}) => {
    const href = String(url);
    if (href === "https://pointcast.xyz/.well-known/town.json") {
      return Response.json({
        issuer: {
          authorization_endpoint: "https://pointcast.xyz/oauth/authorize",
          token_endpoint: "https://pointcast.xyz/oauth/token",
          jwks_uri: "https://pointcast.xyz/.well-known/jwks.json",
        },
      });
    }
    if (href === "https://pointcast.xyz/oauth/token") {
      const form = new URLSearchParams(init.body);
      assert.equal(form.get("client_id"), "https://officenoun.xyz/.well-known/town.json");
      assert.equal(form.get("code"), "abc-code-123");
      seenVerifier = form.get("code_verifier");
      assert.equal(await Auth.pkceChallenge(seenVerifier), seenChallenge);
      const jwt = await Auth.signPassportJwt(
        {
          iss: "https://pointcast.xyz",
          aud: "https://officenoun.xyz",
          sub: "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
          handle: "mike@pointcast.xyz",
          name: "mike",
          nounId: 453,
          kind: "human",
          level: "L2",
          proofs: ["x:mhoydich"],
          iat: now,
          exp: now + 3600,
        },
        privateKey,
        { kid },
      );
      return Response.json({ passport_token: jwt });
    }
    if (href === "https://pointcast.xyz/.well-known/jwks.json") {
      return Response.json(jwks);
    }
    return new Response("not found", { status: 404 });
  };

  // 1. Start PKCE
  const startRes = await authStart(
    { request: new Request("https://officenoun.xyz/auth/start?issuer=https://pointcast.xyz&returnTo=/open/") },
    { fetcher: mockFetch },
  );
  assert.equal(startRes.status, 302);
  const authz = new URL(startRes.headers.get("location"));
  assert.equal(authz.origin + authz.pathname, "https://pointcast.xyz/oauth/authorize");
  assert.equal(authz.searchParams.get("client_id"), "https://officenoun.xyz/.well-known/town.json");
  assert.equal(authz.searchParams.get("code_challenge_method"), "S256");
  seenChallenge = authz.searchParams.get("code_challenge");
  const state = authz.searchParams.get("state");
  const txCookie = cookiePairFrom(startRes.headers.get("set-cookie"), Auth.TX_COOKIE);
  assert.ok(txCookie.startsWith("town_tx="));
  assert.match(startRes.headers.get("set-cookie"), /HttpOnly/);
  assert.match(startRes.headers.get("set-cookie"), /SameSite=Lax/);

  // 2. Callback rejects wrong state
  const badState = await authCallback(
    { request: new Request("https://officenoun.xyz/auth/callback?code=abc-code-123&state=wrong", { headers: { cookie: txCookie } }) },
    { fetcher: mockFetch, nowSec: now },
  );
  assert.equal(badState.status, 400);

  // 3. Callback succeeds and sets first-party HttpOnly session cookie
  const cbRes = await authCallback(
    { request: new Request(`https://officenoun.xyz/auth/callback?code=abc-code-123&state=${encodeURIComponent(state)}`, { headers: { cookie: txCookie } }) },
    { fetcher: mockFetch, nowSec: now },
  );
  assert.equal(cbRes.status, 302);
  assert.equal(cbRes.headers.get("location"), "/open/");
  const setCookies = cbRes.headers.getSetCookie ? cbRes.headers.getSetCookie().join(", ") : cbRes.headers.get("set-cookie");
  const sessionCookie = cookiePairFrom(setCookies, Auth.SESSION_COOKIE);
  assert.ok(sessionCookie.startsWith("town_passport="));

  // 4. GET /auth/session statelessly verifies cookie
  const sessRes = await authSessionGet(
    { request: new Request("https://officenoun.xyz/auth/session", { headers: { cookie: sessionCookie } }) },
    { fetcher: mockFetch, nowSec: now + 5 },
  );
  assert.equal(sessRes.status, 200);
  const sessJson = await sessRes.json();
  assert.equal(sessJson.ok, true);
  assert.equal(sessJson.passport.handle, "mike@pointcast.xyz");
  assert.equal(sessJson.passport.name, "mike");

  // 5. POST /auth/session logout blocks cross-origin CSRF, succeeds same-origin
  const csrfRes = await authSessionPost({
    request: new Request("https://officenoun.xyz/auth/session", {
      method: "POST",
      headers: { origin: "https://evil.example", "content-type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }),
  });
  assert.equal(csrfRes.status, 403);

  const outRes = await authSessionPost({
    request: new Request("https://officenoun.xyz/auth/session", {
      method: "POST",
      headers: { origin: "https://officenoun.xyz", "content-type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }),
  });
  assert.equal(outRes.status, 200);
  assert.match(outRes.headers.get("set-cookie"), /Max-Age=0/);
});

test("POST /auth/session accepts a verified FedCM token", async () => {
  Auth.clearJwksCache();
  const { privateKey, jwks, kid } = await makeEd25519JwkPair("fed-1");
  const now = Math.floor(Date.now() / 1000);
  const jwt = await Auth.signPassportJwt(
    {
      iss: "https://pointcast.xyz",
      aud: "https://officenoun.xyz",
      sub: "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
      handle: "mike@pointcast.xyz",
      name: "mike",
      kind: "human",
      level: "L2",
      iat: now,
      exp: now + 3600,
    },
    privateKey,
    { kid },
  );
  const fetcher = async (url) => {
    if (String(url).endsWith("/.well-known/town.json")) return Response.json({ issuer: { jwks_uri: "https://pointcast.xyz/.well-known/jwks.json" } });
    if (String(url).endsWith("/.well-known/jwks.json")) return Response.json(jwks);
    return new Response("", { status: 404 });
  };
  const res = await authSessionPost(
    {
      request: new Request("https://officenoun.xyz/auth/session", {
        method: "POST",
        headers: { origin: "https://officenoun.xyz", "content-type": "application/json" },
        body: JSON.stringify({ action: "fedcm", issuer: "https://pointcast.xyz", token: jwt }),
      }),
    },
    { fetcher, nowSec: now },
  );
  assert.equal(res.status, 200);
  assert.match(res.headers.get("set-cookie"), /town_passport=/);
  const body = await res.json();
  assert.equal(body.passport.handle, "mike@pointcast.xyz");
});

test("functions/open/post.js verifies keyless github and personal site proofs", async () => {
  const b = await Badge.make();
  const ghCode = await Badge.pass(b.address, "github", "mhoydich");
  const siteCode = await Badge.pass(b.address, "site", "mike.example.com");
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u === "https://api.github.com/users/mhoydich") return Response.json({ bio: `office noun https://officenoun.xyz/open/?me=${ghCode}` });
    if (u === "https://mike.example.com/.well-known/officenoun.txt") return new Response(`officenoun.xyz/open/?me=${siteCode}\n`);
    return new Response("", { status: 404 });
  };
  try {
    const ghRes = await (await postCheck({ request: new Request(`https://officenoun.pages.dev/open/post?on=github&who=mhoydich&badge=${encodeURIComponent(b.address)}`) })).json();
    assert.deepEqual(ghRes, { ok: true, on: "github", who: "mhoydich", id: "bio" });

    const siteRes = await (await postCheck({ request: new Request(`https://officenoun.pages.dev/open/post?on=site&who=mike.example.com&badge=${encodeURIComponent(b.address)}`) })).json();
    assert.deepEqual(siteRes, { ok: true, on: "site", who: "mike.example.com", id: "well-known" });

    const badLocal = await (await postCheck({ request: new Request(`https://officenoun.pages.dev/open/post?on=site&who=127.0.0.1&badge=${encodeURIComponent(b.address)}`) })).json();
    assert.equal(badLocal.ok, false);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("public/kit/passport.js stays wire-compatible with badge.js, bridges TezosDoor, and signs presence", async () => {
  const code = await readFile(new URL("../public/kit/passport.js", import.meta.url), "utf8");
  assert.doesNotMatch(code, /innerHTML|insertAdjacentHTML|document\.write|\beval\(/);

  const storage = new Map();
  const rows = new Map();
  const target = new EventTarget();
  const sandbox = {
    crypto,
    TextEncoder,
    TextDecoder,
    URL,
    CustomEvent,
    btoa,
    atob,
    Uint8Array,
    Array,
    BigInt,
    Date,
    Math,
    Number,
    String,
    Object,
    JSON,
    Promise,
    encodeURIComponent,
    location: { origin: "https://officenoun.xyz", pathname: "/open/", search: "", hash: "" },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    indexedDB: {
      open() {
        const req = {};
        queueMicrotask(() => {
          req.result = {
            objectStoreNames: { contains: () => true },
            transaction() {
              const t = {
                objectStore: () => ({
                  getAll: () => ({ result: Array.from(rows.values()) }),
                  put: (v) => { rows.set(v.address, v); return {}; },
                  delete: (k) => { rows.delete(k); return {}; },
                }),
              };
              queueMicrotask(() => t.oncomplete());
              return t;
            },
          };
          req.onsuccess();
        });
        return req;
      },
    },
    addEventListener: target.addEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
    fetch: async () => new Response("{}", { status: 401 }),
  };
  sandbox.window = sandbox;
  vm.runInNewContext(code, sandbox);
  const P = sandbox.TownPassport;

  // Wire compatibility with live-lib/open/badge.js
  const seed = crypto.getRandomValues(new Uint8Array(32));
  const fromKit = await P.makeBadge(seed);
  const fromBadge = await Badge.make(seed);
  assert.equal(fromKit.address, fromBadge.address);
  assert.equal(await P.pass(fromKit.address, "x", "mhoydich"), await Badge.pass(fromBadge.address, "x", "mhoydich"));

  // Passkey binary packing matches /open/me.js
  const packed = P._test.packPasskey(seed, "mike");
  const unpacked = await P._test.unpackPasskey(packed);
  assert.equal(unpacked.name, "mike");
  assert.equal(unpacked.address, fromBadge.address);

  // saveName creates badge + writes officenoun.me + signs presence challenge
  const snap = await P.saveName("mike");
  assert.equal(snap.name, "mike");
  assert.equal(snap.level, "L1");
  assert.equal(JSON.parse(storage.get("officenoun.me")).name, "mike");
  const frame = await P.signPresenceFor("officenoun.xyz", "/open", "nonce-123");
  assert.equal(frame.type, "badge");
  assert.equal(await P.verifyPresence(frame.did, "officenoun.xyz", "/open", "nonce-123", frame.sig), true);
  assert.equal(await P.verifyPresence(frame.did, "officenoun.xyz", "/open", "other-nonce", frame.sig), false);

  // TezosDoor connect event upgrades level to L3 and attaches proof
  target.dispatchEvent(new CustomEvent("tezosdoor:connect", { detail: { address: "tz1UWibBbQXvuSkThsLUGAaL4R5j7X3PSCKj" } }));
  const afterWallet = P.get();
  assert.equal(afterWallet.level, "L3");
  assert.ok(afterWallet.proofs.includes("tezos:tz1UWibBbQXvuSkThsLUGAaL4R5j7X3PSCKj"));
});

test("public/kit/passport/ showcase page uses safe scripts and mounts both kits", async () => {
  const html = await readFile(new URL("../public/kit/passport/index.html", import.meta.url), "utf8");
  const demo = await readFile(new URL("../public/kit/passport/demo.js", import.meta.url), "utf8");
  assert.match(html, /data-town-passport/);
  assert.match(html, /data-town-presence/);
  assert.match(html, /href="\/\.well-known\/town\.json"/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/);
  assert.doesNotMatch(demo, /innerHTML|insertAdjacentHTML|document\.write|\beval\(/);
});
