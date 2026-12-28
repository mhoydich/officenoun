import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const trustedClient = { TOWN_CLIENT_ORIGIN: "https://officenoun.xyz", TOWN_ALLOWED_ISSUERS: "https://pointcast.xyz" };

import * as Badge from "../public/open/copied/badge.js";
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

test("the draft fixture declares the proposed federated town manifest", async () => {
  const doc = JSON.parse(await readFile(new URL("../docs/town-client.example.json", import.meta.url), "utf8"));
  assert.equal(doc.schema, "pointcast.town/v1");
  assert.equal(doc.site, "https://officenoun.xyz");
  assert.ok(doc.redirect_uris.includes("https://officenoun.xyz/auth/callback"));
  assert.equal(doc.auth.default_issuer, "https://pointcast.xyz");
  assert.equal(doc.presence.hub, "wss://pointcast.xyz/api/presence");
  assert.ok(Array.isArray(doc.presence.rooms) && doc.presence.rooms.length >= 3);
});

test("safeIssuer and safeReturnTo block SSRF and open redirects", () => {
  assert.equal(Auth.safeIssuer("https://pointcast.xyz/"), "");
  assert.equal(Auth.safeIssuer("https://pointcast.xyz/", ["https://PointCast.xyz"]), "https://pointcast.xyz");
  assert.equal(Auth.safeIssuer("https://pointcast.xyz/other", ["https://pointcast.xyz"]), "");
  assert.equal(Auth.safeIssuer("https://ELSE-NOPE.evil.com"), "");
  assert.equal(Auth.safeIssuer("https://evil.example", ["*"]), "");
  for (const bad of ["http://pointcast.xyz", "https://localhost", "https://127.0.0.1", "https://10.0.0.1", "https://a.local", "https://u:p@pointcast.xyz", "https://pointcast.xyz:8443", "javascript:alert(1)"]) {
    assert.equal(Auth.townOrigin(bad), "", bad);
  }
  assert.equal(Auth.safeReturnTo("/open/?me=1#top"), "/open/?me=1#top");
  for (const bad of ["//evil.com", "/foo/..//evil.com", "https://evil.com/x", "/\\evil.com", "javascript:alert(1)", ""]) {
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

  await assert.rejects(Auth.verifyPassportJwt(jwt, jwks, { expectedNonce: "required", nowSec: now }), /nonce-mismatch/);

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

test("full stateless PKCE round-trip: /auth/start -> /auth/callback -> /auth/session -> logout", async (t) => {
  Auth.clearJwksCache();
  const { privateKey, jwks, kid } = await makeEd25519JwkPair("pc-1");
  // Start reads Date.now() after discovery. Keep it on the callback's clock across second boundaries.
  const now = 1_800_000_000;
  t.mock.method(Date, "now", () => now * 1000);
  let seenChallenge = "";
  let seenVerifier = "";

  const mockFetch = async (url, init = {}) => {
    const href = String(url);
    if (href === "https://pointcast.xyz/.well-known/town.json") {
      return Response.json({
        schema: "pointcast.town/v1", site: "https://pointcast.xyz",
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
          nonce: authz.searchParams.get("nonce"),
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
    { env: trustedClient, request: new Request("https://officenoun.xyz/auth/start?issuer=https://pointcast.xyz&returnTo=/open/") },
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
  assert.ok(txCookie.startsWith("__Host-town_tx="));
  assert.match(startRes.headers.get("set-cookie"), /HttpOnly/);
  assert.match(startRes.headers.get("set-cookie"), /SameSite=Lax/);

  // 2. Callback rejects wrong state
  const badState = await authCallback(
    { env: trustedClient, request: new Request("https://officenoun.xyz/auth/callback?code=abc-code-123&state=wrong", { headers: { cookie: txCookie } }) },
    { fetcher: mockFetch, nowSec: now },
  );
  assert.equal(badState.status, 400);

  // 3. Callback succeeds and sets first-party HttpOnly session cookie
  const cbRes = await authCallback(
    { env: trustedClient, request: new Request(`https://officenoun.xyz/auth/callback?code=abc-code-123&state=${encodeURIComponent(state)}`, { headers: { cookie: txCookie } }) },
    { fetcher: mockFetch, nowSec: now },
  );
  assert.equal(cbRes.status, 302);
  assert.equal(cbRes.headers.get("location"), "/open/");
  const setCookies = cbRes.headers.getSetCookie ? cbRes.headers.getSetCookie().join(", ") : cbRes.headers.get("set-cookie");
  const sessionCookie = cookiePairFrom(setCookies, Auth.SESSION_COOKIE);
  assert.ok(sessionCookie.startsWith("__Host-town_passport="));

  // 4. GET /auth/session statelessly verifies cookie
  const sessRes = await authSessionGet(
    { env: trustedClient, request: new Request("https://officenoun.xyz/auth/session", { headers: { cookie: sessionCookie } }) },
    { fetcher: mockFetch, nowSec: now + 5 },
  );
  assert.equal(sessRes.status, 200);
  const sessJson = await sessRes.json();
  assert.equal(sessJson.ok, true);
  assert.equal(sessJson.passport.handle, "mike@pointcast.xyz");
  assert.equal(sessJson.passport.name, "mike");

  // 5. POST /auth/session logout blocks cross-origin CSRF, succeeds same-origin
  const csrfRes = await authSessionPost({ env: trustedClient,
    request: new Request("https://officenoun.xyz/auth/session", {
      method: "POST",
      headers: { origin: "https://evil.example", "content-type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }),
  });
  assert.equal(csrfRes.status, 403);

  const outRes = await authSessionPost({ env: trustedClient,
    request: new Request("https://officenoun.xyz/auth/session", {
      method: "POST",
      headers: { origin: "https://officenoun.xyz", "content-type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    }),
  });
  assert.equal(outRes.status, 200);
  assert.match(outRes.headers.get("set-cookie"), /Max-Age=0/);
});

test("a FedCM assertion needs the nonce issued to this browser and the configured provider", async () => {
  Auth.clearJwksCache();
  const { privateKey, jwks, kid } = await makeEd25519JwkPair("fed-1");
  const now = Math.floor(Date.now() / 1000);
  const origin = trustedClient.TOWN_CLIENT_ORIGIN, issuer = trustedClient.TOWN_ALLOWED_ISSUERS;
  const fetcher = async url => {
    if (url === issuer + "/.well-known/town.json") return Response.json({
      schema: "pointcast.town/v1", site: issuer, issuer: { jwks_uri: issuer + "/keys", fedcm_config: issuer + "/fedcm.json" },
    });
    if (url === issuer + "/keys") return Response.json(jwks);
    throw Error("unexpected issuer endpoint");
  };
  const post = (action, cookie = "", token = "", nowSec = now) => authSessionPost({
    env: trustedClient, request: new Request(origin + "/auth/session", {
      method: "POST", headers: { origin, cookie, "content-type": "application/json" },
      body: JSON.stringify({ action, issuer, token }),
    }),
  }, { fetcher, nowSec });
  const start = await post("fedcm_begin"), tx = await start.json();
  assert.equal(tx.configURL, issuer + "/fedcm.json");
  const cookie = cookiePairFrom(start.headers.get("set-cookie"), Auth.FEDCM_COOKIE);
  assert.match(cookie, /^__Host-town_fedcm=/);
  const mint = nonce => Auth.signPassportJwt({
    iss: issuer, aud: origin, sub: "mike", handle: "mike@pointcast.xyz", iat: now, exp: now + 3600, nonce,
  }, privateKey, { kid });
  const jwt = await mint(tx.nonce);
  assert.equal((await post("fedcm", "", jwt)).status, 400);
  assert.equal((await post("fedcm", cookie, jwt, now + Auth.TX_TTL_SECONDS)).status, 400);
  assert.equal((await post("fedcm", cookie, await mint("different"))).status, 401);
  assert.equal((await post("fedcm", cookie, await mint(undefined))).status, 401);
  const res = await post("fedcm", cookie, jwt);
  assert.equal(res.status, 200);
  const headers = res.headers.getSetCookie();
  assert.match(headers[0], /^__Host-town_fedcm=;.*Max-Age=0/);
  assert.match(headers[1], /^__Host-town_passport=.+; Path=\/; SameSite=Lax; Max-Age=3600; HttpOnly; Secure$/);
  assert.equal((await res.json()).passport.handle, "mike@pointcast.xyz");
});

test("functions/open/post.js verifies keyless github and personal site proofs", async () => {
  const b = await Badge.make();
  const ghCode = await Badge.pass(b.address, "github", "mhoydich");
  const siteCode = await Badge.pass(b.address, "site", "mike.example.com");
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u === "https://api.github.com/users/mhoydich") return Response.json({ login: "mhoydich", type: "User", bio: `office noun https://officenoun.xyz/open/?me=${ghCode}` });
    if (u === "https://mike.example.com/.well-known/officenoun.txt") return new Response(`officenoun.xyz/open/?me=${siteCode}\n`);
    return new Response("", { status: 404 });
  };
  try {
    const ghRes = await (await postCheck({ request: new Request(`https://officenoun.pages.dev/open/post?on=github&who=mhoydich&badge=${encodeURIComponent(b.address)}`) })).json();
    assert.deepEqual(ghRes, { ok: true, on: "github", who: "mhoydich", id: "bio" });

    const blocked = await postCheck({ request: new Request(`https://officenoun.pages.dev/open/post?on=site&who=mike.example.com&badge=${encodeURIComponent(b.address)}`) });
    assert.equal((await blocked.json()).ok, false);
    const siteRes = await (await postCheck({ env: { TOWN_PROOF_SITES: "mike.example.com" }, request: new Request(`https://officenoun.pages.dev/open/post?on=site&who=mike.example.com&badge=${encodeURIComponent(b.address)}`) })).json();
    assert.deepEqual(siteRes, { ok: true, on: "site", who: "mike.example.com", id: "well-known" });

    const badLocal = await (await postCheck({ request: new Request(`https://officenoun.pages.dev/open/post?on=site&who=127.0.0.1&badge=${encodeURIComponent(b.address)}`) })).json();
    assert.equal(badLocal.ok, false);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("an unconfigured preview advertises local badges and never attempts issuer discovery", async () => {
  const doc = JSON.parse(await readFile(new URL("../public/.well-known/town.json", import.meta.url), "utf8"));
  assert.equal(doc.auth.mode, "local");
  assert.deepEqual(doc.redirect_uris, []);
  let calls = 0;
  for (const env of [{}, { TOWN_ALLOWED_ISSUERS: "*" }]) {
    const r = await authStart({ env, request: new Request("https://officenoun.xyz/auth/start") },
      { fetcher: async () => { calls++; return new Response(); } });
    assert.equal(r.status, 503);
    assert.equal(r.headers.get("set-cookie"), null);
  }
  assert.equal(calls, 0);
});
