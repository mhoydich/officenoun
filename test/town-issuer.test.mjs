import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const trustedClient = { TOWN_CLIENT_ORIGIN: "https://officenoun.xyz", TOWN_ALLOWED_ISSUERS: "https://pointcast.xyz" };

import * as Badge from "../public/open/copied/badge.js";
import * as Auth from "../functions/_lib/town-auth.js";
import * as Issuer from "../functions/_lib/town-issuer.js";
import { onRequestGet as authStart } from "../functions/auth/start.js";
import { onRequestGet as authCallback } from "../functions/auth/callback.js";
import { onRequestGet as authSessionGet } from "../functions/auth/session.js";

function cookiePairFrom(header, name) {
  const m = new RegExp(`(?:^|,\\s*)${name}=([^;]+)`).exec(header || "");
  return m ? `${name}=${m[1]}` : "";
}

test("verifyClientMetadata validates URL Client IDs and blocks unregistered redirects or SSRF", async () => {
  const townJson = JSON.parse(await readFile(new URL("../docs/town-client.example.json", import.meta.url), "utf8"));
  const fetcher = async (url) => {
    if (String(url) === "https://officenoun.xyz/.well-known/town.json") return Response.json(townJson);
    return new Response("", { status: 404 });
  };
  const trustedOrigins = ["https://officenoun.xyz"];
  const ok = await Issuer.verifyClientMetadata(
    "https://officenoun.xyz/.well-known/town.json",
    "https://officenoun.xyz/auth/callback",
    { fetcher, trustedOrigins },
  );
  assert.equal(ok.site, "https://officenoun.xyz");
  assert.equal(ok.name, "Office Noun");
  assert.equal(ok.trusted, true);

  await assert.rejects(
    Issuer.verifyClientMetadata("https://officenoun.xyz/.well-known/town.json", "https://officenoun.xyz/evil", { fetcher, trustedOrigins }),
    /redirect-not-allowed/,
  );
  await assert.rejects(
    Issuer.verifyClientMetadata("https://officenoun.xyz/.well-known/town.json", "https://evil.com/auth/callback", { fetcher, trustedOrigins }),
    /redirect-origin-mismatch/,
  );
  await assert.rejects(
    Issuer.verifyClientMetadata("https://127.0.0.1/.well-known/town.json", "https://127.0.0.1/auth/callback", { fetcher, trustedOrigins }),
    /bad-client-id/,
  );
  await assert.rejects(
    Issuer.verifyClientMetadata("https://officenoun.xyz/other.json", "https://officenoun.xyz/auth/callback", { fetcher, trustedOrigins }),
    /bad-client-id/,
  );
});

test("the issuer and room never contact a peer without explicit trust", async () => {
  const client = "https://officenoun.xyz";
  const issuer = "https://pointcast.xyz";
  const kp = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const token = await Issuer.mintPassport({ sub: "example" },
    { issuer, audience: client, privateKey: kp.privateKey, nonce: "hello-nonce" });
  let requests = 0;
  const fetcher = async () => { requests++; return new Response("", { status: 404 }); };
  for (const policy of [undefined, null, ["*"], [], ["https://other.example"]]) {
    await assert.rejects(Issuer.verifyClientMetadata(client + "/.well-known/town.json", client + "/auth/callback",
      { fetcher, trustedOrigins: policy }), /bad-client-id/);
    assert.equal(await Issuer.verifyPresenceHandshake({ type: "auth", token },
      { site: "officenoun.xyz", room: "/open", nonce: "hello-nonce", fetcher, allowedIssuers: policy }), null);
  }
  assert.equal(requests, 0);
});

test("stateless Email Magic Link + 6-digit OTP verifies both paths and rejects wrong/expired codes", async () => {
  const secret = "a-long-random-hmac-secret-for-email-otp";
  const now = 1_800_000_000;
  const ch = await Issuer.createEmailChallenge("  Mike@Example.COM ", secret, { nowSec: now });
  assert.equal(ch.email, "mike@example.com");
  assert.match(ch.code, /^\d{6}$/);
  assert.ok(ch.magic.length >= 30);

  // 6-digit code works (even with spaces pasted from subject line)
  const spaced = ch.code.slice(0, 3) + " " + ch.code.slice(3);
  assert.deepEqual(await Issuer.verifyEmailChallenge("mike@example.com", { code: spaced }, ch.sealed, secret, { nowSec: now + 30 }), {
    ok: true,
    email: "mike@example.com",
    via: "code",
  });

  // One-tap magic link token works too
  assert.deepEqual(await Issuer.verifyEmailChallenge("mike@example.com", { magic: ch.magic }, ch.sealed, secret, { nowSec: now + 30 }), {
    ok: true,
    email: "mike@example.com",
    via: "magic",
  });

  // Wrong code, wrong email, expired challenge all fail
  assert.equal((await Issuer.verifyEmailChallenge("mike@example.com", { code: "000000" === ch.code ? "111111" : "000000" }, ch.sealed, secret, { nowSec: now + 30 })).ok, false);
  assert.equal((await Issuer.verifyEmailChallenge("other@example.com", { code: ch.code }, ch.sealed, secret, { nowSec: now + 30 })).ok, false);
  assert.equal((await Issuer.verifyEmailChallenge("mike@example.com", { code: ch.code }, ch.sealed, secret, { nowSec: now + 700 })).reason, "expired");
});

test("end-to-end two-town federation with PKCE, nonce binding, and live JWKS key rotation", async (t) => {
  Auth.clearJwksCache();
  const townJson = JSON.parse(await readFile(new URL("../docs/town-client.example.json", import.meta.url), "utf8"));
  const key1 = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const key2 = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  let activeKey = { pair: key1, kid: "pc-k1" };
  let activeJwks = await Issuer.exportPublicJwks(key1.publicKey, "pc-k1");
  // Start reads Date.now() for itself, so keep it on the callback's clock if a second goes by in between.
  const now = Math.floor(Date.now() / 1000);
  t.mock.method(Date, "now", () => now * 1000);
  const pendingCodes = new Map();

  const network = async (url, init = {}) => {
    const href = String(url);
    if (href === "https://officenoun.xyz/.well-known/town.json") return Response.json(townJson);
    if (href === "https://pointcast.xyz/.well-known/town.json") {
      return Response.json({
        schema: "pointcast.town/v1",
        site: "https://pointcast.xyz",
        issuer: {
          authorization_endpoint: "https://pointcast.xyz/oauth/authorize",
          token_endpoint: "https://pointcast.xyz/oauth/token",
          jwks_uri: "https://pointcast.xyz/.well-known/jwks.json",
          fedcm_config: "https://pointcast.xyz/fedcm.json",
        },
      });
    }
    if (href === "https://pointcast.xyz/.well-known/jwks.json") return Response.json(activeJwks);
    if (href === "https://pointcast.xyz/oauth/token") {
      const form = new URLSearchParams(init.body);
      const entry = pendingCodes.get(form.get("code"));
      if (!entry) return new Response("bad code", { status: 400 });
      const okPkce = await Issuer.verifyPkce(form.get("code_verifier"), entry.challenge);
      if (!okPkce) return new Response("bad pkce", { status: 400 });
      const token = await Issuer.mintPassport(
        {
          sub: "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
          handle: "mike@pointcast.xyz",
          name: "mike",
          nounId: 453,
          kind: "human",
          level: "L2",
          proofs: ["x:mhoydich", "email:verified"],
        },
        {
          issuer: "https://pointcast.xyz",
          audience: entry.site,
          privateKey: activeKey.pair.privateKey,
          kid: activeKey.kid,
          nonce: entry.nonce,
          nowSec: now,
        },
      );
      return Response.json({ passport_token: token });
    }
    return new Response("not found", { status: 404 });
  };

  // Step 1: officenoun.xyz starts PKCE + nonce transaction
  const startRes = await authStart(
    { env: trustedClient, request: new Request("https://officenoun.xyz/auth/start?issuer=https://pointcast.xyz&returnTo=/kit/passport/") },
    { fetcher: network },
  );
  assert.equal(startRes.status, 302);
  const authz = new URL(startRes.headers.get("location"));
  const txCookie = cookiePairFrom(startRes.headers.get("set-cookie"), Auth.TX_COOKIE);

  // Step 2: Home Town (pointcast.xyz) verifies URL Client ID and issues auth code
  const client = await Issuer.verifyClientMetadata(
    authz.searchParams.get("client_id"),
    authz.searchParams.get("redirect_uri"),
    { fetcher: network, trustedOrigins: ["https://officenoun.xyz"] },
  );
  assert.equal(client.trusted, true);
  pendingCodes.set("code-rot-1", {
    site: client.site,
    challenge: authz.searchParams.get("code_challenge"),
    nonce: authz.searchParams.get("nonce"),
  });

  // Step 3: Callback completes exchange and sets first-party HttpOnly cookie
  const cbRes = await authCallback(
    { env: trustedClient,
      request: new Request(
        `https://officenoun.xyz/auth/callback?code=code-rot-1&state=${encodeURIComponent(authz.searchParams.get("state"))}`,
        { headers: { cookie: txCookie } },
      ),
    },
    { fetcher: network, nowSec: now },
  );
  assert.equal(cbRes.status, 302);
  assert.equal(cbRes.headers.get("location"), "/kit/passport/");
  const sessionCookie = cookiePairFrom(cbRes.headers.getSetCookie().join(", "), Auth.SESSION_COOKIE);

  // Step 4: Verify session works with k1 (warms JWKS cache)
  const s1 = await authSessionGet(
    { env: trustedClient, request: new Request("https://officenoun.xyz/auth/session", { headers: { cookie: sessionCookie } }) },
    { fetcher: network, nowSec: now + 5 },
  );
  assert.equal(s1.status, 200);
  assert.equal(s1.headers.get("vary"), "Cookie");

  // Step 5: Rotate Home Town signing key to k2 while k1 is still cached; a new k2 token MUST still verify via auto-refresh!
  activeKey = { pair: key2, kid: "pc-k2" };
  activeJwks = await Issuer.exportPublicJwks(key2.publicKey, "pc-k2");
  const k2Token = await Issuer.mintPassport(
    { sub: "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK", handle: "mike@pointcast.xyz", name: "mike", level: "L2" },
    { issuer: "https://pointcast.xyz", audience: "https://officenoun.xyz", privateKey: key2.privateKey, kid: "pc-k2", nowSec: now + 10 },
  );
  const s2 = await authSessionGet(
    { env: trustedClient, request: new Request("https://officenoun.xyz/auth/session", { headers: { cookie: `${Auth.SESSION_COOKIE}=${k2Token}` } }) },
    { fetcher: network, nowSec: now + 15 },
  );
  assert.equal(s2.status, 200);
  assert.equal((await s2.json()).passport.handle, "mike@pointcast.xyz");

  // Step 6: Mismatched nonce is rejected during callback
  pendingCodes.set("code-bad-nonce", {
    site: client.site,
    challenge: authz.searchParams.get("code_challenge"),
    nonce: "wrong-nonce",
  });
  const badNonceRes = await authCallback(
    { env: trustedClient,
      request: new Request(
        `https://officenoun.xyz/auth/callback?code=code-bad-nonce&state=${encodeURIComponent(authz.searchParams.get("state"))}`,
        { headers: { cookie: txCookie } },
      ),
    },
    { fetcher: network, nowSec: now },
  );
  assert.equal(badNonceRes.status, 401);
  assert.equal((await badNonceRes.json()).reason, "nonce-mismatch");
});

test("verifyPresenceHandshake authenticates both keyless did:key badges and federated Passport JWTs", async () => {
  Auth.clearJwksCache();
  // Path A: keyless did:key badge (L1)
  const b = await Badge.make();
  const payload = new TextEncoder().encode(["town presence 1", "officenoun.xyz", "/open", "hello-nonce-1"].join("\n"));
  const sig = Auth.b64uEncode(new Uint8Array(await crypto.subtle.sign("Ed25519", b.keys.privateKey, payload)));

  const badgeOk = await Issuer.verifyPresenceHandshake(
    { type: "badge", did: b.address, name: "mike", sig },
    { site: "officenoun.xyz", room: "/open", nonce: "hello-nonce-1" },
  );
  assert.equal(badgeOk.verified, true);
  assert.equal(badgeOk.level, "L1");
  assert.equal(badgeOk.sub, b.address);
  assert.equal(badgeOk.name, "mike");

  // Wrong room or wrong nonce fails
  assert.equal(
    await Issuer.verifyPresenceHandshake(
      { type: "badge", did: b.address, name: "mike", sig },
      { site: "officenoun.xyz", room: "/other", nonce: "hello-nonce-1" },
    ),
    null,
  );

  // Path B: federated Passport JWT (L2)
  const kp = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const jwks = await Issuer.exportPublicJwks(kp.publicKey, "pres-1");
  const now = Math.floor(Date.now() / 1000);
  const jwt = await Issuer.mintPassport(
    { sub: b.address, handle: "mike@pointcast.xyz", name: "mike", nounId: 453, level: "L2", proofs: ["x:mhoydich"] },
    { issuer: "https://pointcast.xyz", audience: "https://officenoun.xyz", privateKey: kp.privateKey, kid: "pres-1", nonce: "hello-nonce-2", nowSec: now },
  );
  const fetcher = async (url) => {
    if (String(url).endsWith("/.well-known/town.json")) return Response.json({ schema: "pointcast.town/v1", site: "https://pointcast.xyz", issuer: { jwks_uri: "https://pointcast.xyz/.well-known/jwks.json" } });
    if (String(url).endsWith("/.well-known/jwks.json")) return Response.json(jwks);
    return new Response("", { status: 404 });
  };
  const allowedIssuers = ["https://pointcast.xyz"];
  const jwtOk = await Issuer.verifyPresenceHandshake(
    { type: "auth", token: jwt },
    { site: "officenoun.xyz", room: "/open", nonce: "hello-nonce-2", fetcher, allowedIssuers, nowSec: now + 1 },
  );
  assert.equal(await Issuer.verifyPresenceHandshake(
    { type: "auth", token: jwt },
    { site: "officenoun.xyz", room: "/open", nonce: "other-nonce", fetcher, allowedIssuers, nowSec: now + 1 },
  ), null);
  assert.equal(jwtOk.verified, true);
  assert.equal(jwtOk.level, "L2");
  assert.equal(jwtOk.handle, "mike@pointcast.xyz");
  assert.equal(jwtOk.nounId, 453);
});

test("FedCM config and strict CSP headers for /kit/passport/ are in place", async () => {
  const cfg = Issuer.fedcmConfig("https://pointcast.xyz", { name: "PointCast" });
  assert.equal(cfg.accounts_endpoint, "https://pointcast.xyz/api/fedcm/accounts");
  assert.equal(cfg.id_assertion_endpoint, "https://pointcast.xyz/api/fedcm/id-assertion");

  const headers = await readFile(new URL("../public/_headers", import.meta.url), "utf8");
  const html = await readFile(new URL("../public/kit/passport/index.html", import.meta.url), "utf8");
  assert.match(headers, /\/kit\/passport\/\*\n\s+Content-Security-Policy: default-src 'none'; script-src 'self'; style-src 'self';/);
  assert.doesNotMatch(html, /<style\b/i);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/i);
});
