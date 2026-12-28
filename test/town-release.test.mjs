import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile } from "node:fs/promises";
import { onRequestGet as start } from "../functions/auth/start.js";
import { onRequestGet as callback } from "../functions/auth/callback.js";
import { onRequestGet as session, onRequestPost as post } from "../functions/auth/session.js";
import { onRequestGet as mail } from "../functions/auth/knock.js";
import * as auth from "../functions/_lib/town-auth.js";
import { exportPublicJwks, verifyClientMetadata } from "../functions/_lib/town-issuer.js";
import { readLimited } from "../functions/_lib/read-limited.js";

const site = "https://office.example", issuer = "https://home.example";
const env = { TOWN_ALLOWED_ISSUERS: issuer, TOWN_CLIENT_ORIGIN: site };
const doc = { site: issuer, schema: "pointcast.town/v1", issuer: {
  authorization_endpoint: issuer + "/authorize", token_endpoint: issuer + "/token", jwks_uri: issuer + "/keys",
} };
const get = (url, cookie = "") => ({ env, request: new Request(url, { headers: { cookie } }) });
const json = (body, origin = site) => ({ env, request: new Request(site + "/auth/session", {
  method: "POST", headers: { origin, "content-type": "application/json" }, body,
}) });

test("only a registered HTTPS deployment can contact a provider or set a first-party cookie", async () => {
  let count = 0;
  const fetcher = async () => { count++; return Response.json(doc); };
  for (const origin of [site, "http://office.example", "https://another.office.example", "https://preview.pages.dev"]) {
    for (const [route, handler] of [["start", start], ["callback", callback], ["knock", mail], ["session", session]]) {
      const ctx = get(origin + "/auth/" + route);
      if (origin === site) ctx.env = { TOWN_ALLOWED_ISSUERS: issuer };
      const r = await handler(ctx, { fetcher });
      assert.equal(r.status, 503);
      assert.equal(r.headers.has("set-cookie"), false);
      assert.match(r.headers.get("cache-control"), /no-store/);
      assert.equal(r.headers.get("referrer-policy"), "no-referrer");
    }
  }
  for (const choice of ["*", "http://home.example", "https://127.0.0.1", "", "https://home.example/login"]) {
    const r = await start({ ...get(site + "/auth/start"), env: { ...env, TOWN_ALLOWED_ISSUERS: choice } }, { fetcher });
    assert.equal(r.status, 503);
  }
  assert.equal((await post(json("a".repeat(8200)), { fetcher })).status, 400);
  assert.equal((await post(json("{}", "https://other.example"), { fetcher })).status, 403);
  assert.equal(count, 0);
});

test("failed or mismatched discovery never redirects or creates a transaction", async () => {
  for (const body of [null, {}, { ...doc, site: "https://other.example" },
    { ...doc, issuer: { ...doc.issuer, token_endpoint: "https://other.example/token" } },
    { ...doc, issuer: { ...doc.issuer, jwks_uri: "https://somebody@home.example/keys" } },
    { ...doc, issuer: { ...doc.issuer, authorization_endpoint: issuer + "/login#test" } },
    { ...doc, notes: "x".repeat(70000) }]) {
    const r = await start(get(site + "/auth/start"), {
      fetcher: async () => body ? Response.json(body) : new Response("not found", { status: 404 }),
    });
    assert.equal(r.status, 502);
    assert.equal(r.headers.has("location") || r.headers.has("set-cookie"), false);
  }
});

test("Pages fetch never follows a redirect for discovery, public keys or client registration", async () => {
  const calls = [];
  const fetcher = async (url, init) => {
    calls.push([url, init.redirect]);
    return Response.redirect("https://other.example/response", 307);
  };
  const meta = issuer + "/.well-known/town.json", keys = issuer + "/keys";
  await assert.rejects(auth.discoverIssuer(issuer, { fetcher }), /issuer-unavailable/);
  await assert.rejects(auth.fetchJwks(keys, { fetcher, forceRefresh: true }), /jwks-unavailable/);
  await assert.rejects(verifyClientMetadata(meta, issuer + "/auth/callback", {
    fetcher, trustedOrigins: [issuer],
  }), /client-metadata-unreachable/);
  assert.deepEqual(calls, [[meta, "manual"], [keys, "manual"], [meta, "manual"]]);
});

test("the callback pins the issuer, rejects mixed responses, and never accepts generic access tokens", async () => {
  const multi = { ...env, TOWN_ALLOWED_ISSUERS: issuer + ",https://other.example" };
  const calls = [], fetcher = async (url, init) => {
    calls.push(url);
    assert.equal(init.redirect, "manual");
    if (url === issuer + "/.well-known/town.json") return Response.json(doc);
    if (url === issuer + "/token") return Response.json({ access_token: "wrong-purpose" });
    throw Error("unexpected request");
  };
  const response = await start({ ...get(site + "/auth/start?issuer=" + issuer), env: multi }, { fetcher });
  const header = response.headers.get("set-cookie");
  assert.match(header, /^__Host-town_tx=.+; Path=\/; SameSite=Lax; Max-Age=600; HttpOnly; Secure$/);
  const cookie = header.split(";")[0], state = new URL(response.headers.get("location")).searchParams.get("state");
  const redeem = (extra, value = cookie) => callback({
    ...get(site + "/auth/callback?code=test&state=" + state + extra, value), env: multi,
  }, { fetcher });
  for (const extra of ["", "&iss=https://other.example", "&iss=" + issuer + "&code=second", "&iss=" + issuer + "&iss=" + issuer])
    assert.equal((await redeem(extra)).status, 400);
  assert.equal((await redeem("&iss=" + issuer, cookie + "; " + cookie)).status, 400);
  assert.equal(calls.length, 1);
  const wrong = await redeem("&iss=" + issuer);
  assert.equal(wrong.status, 502);
  assert.equal((await wrong.json()).reason, "missing-passport-token");
  assert.doesNotMatch(wrong.headers.get("set-cookie"), /town_passport/);
  assert.equal(calls.at(-1), issuer + "/token");
});

test("limited reads count actual bytes, preserve split Unicode and cancel a stream on excess", async () => {
  const bytes = new TextEncoder().encode("a👋b");
  const message = done => new Response(new ReadableStream({
    start(c) { c.enqueue(bytes.slice(0, 3)); c.enqueue(bytes.slice(3)); if (done) c.close(); },
    cancel() { cancelled = true; },
  }));
  let cancelled = false;
  assert.equal(await readLimited(message(true), 6), "a👋b");
  await assert.rejects(readLimited(message(false), 5), /body-too-large/);
  assert.equal(cancelled, true);
});

test("a token cannot silently extend its lifetime, borrow a different key ID or collapse two subjects", async () => {
  const pair = await crypto.subtle.generateKey("Ed25519", true, ["sign", "verify"]);
  const keys = await exportPublicJwks(pair.publicKey, "one"), nowSec = 1_800_000_000;
  const { kid, ...pub } = keys.keys[0];
  assert.equal(kid, "one");
  const base = { iss: issuer, aud: site, sub: "person", iat: nowSec, exp: nowSec + 30 };
  const check = async (change, jwks = keys) => auth.verifyPassportJwt(
    await auth.signPassportJwt({ ...base, ...change }, pair.privateKey, { kid: "one" }), jwks,
    { nowSec, expectedIssuer: issuer, expectedAudience: site },
  );
  assert.equal((await check({})).sub, "person");
  await assert.rejects(check({}, { keys: [pub] }), /no-matching-key/);
  await assert.rejects(check({}, { keys: [{ ...pub, kid, alg: "other" }] }), /no-matching-key/);
  await assert.rejects(check({ exp: nowSec }), /token-expired/);
  await assert.rejects(check({ exp: nowSec + auth.MAX_SESSION_SECONDS + 1 }), /bad-token-lifetime/);
  await assert.rejects(check({ sub: "a".repeat(161) }), /bad-claims/);
  await assert.rejects(check({ sub: " person" }), /bad-claims/);
});

test("the browser gets its challenge from the local session and dismissal ends the attempt", async () => {
  const src = await readFile(new URL("../public/kit/passport.js", import.meta.url), "utf8");
  const nonce = "n".repeat(32), calls = [], nav = [], providers = [];
  const sandbox = {
    crypto, btoa, atob, URL, TextEncoder, TextDecoder, setTimeout, clearTimeout,
    IdentityCredential: class {}, location: { origin: site, pathname: "/open/" },
    navigator: { credentials: { async get(opts) {
      providers.push(opts.identity.providers[0]);
      throw new DOMException("cancel", "NotAllowedError");
    } } },
    fetch: async (url, init) => {
      calls.push([url, JSON.parse(init.body), init.credentials]);
      return Response.json({ ok: true, nonce, configURL: issuer + "/fedcm.json" });
    },
  };
  sandbox.window = sandbox;
  vm.runInNewContext(src, sandbox);
  await sandbox.TownPassport.signIn(issuer, { navigate: url => nav.push(url) });
  assert.deepEqual(calls, [["/auth/session", { action: "fedcm_begin", issuer }, "same-origin"]]);
  assert.equal(providers[0].params.nonce, nonce);
  assert.equal(providers[0].clientId, site + "/.well-known/town.json");
  assert.deepEqual(nav, []);
});
