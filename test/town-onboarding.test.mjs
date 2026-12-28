import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

import * as Badge from "../public/open/copied/badge.js";
import * as Knock from "../functions/_lib/town-knock.js";
import { onRequestGet as knockGet, onRequestPost as knockPost } from "../functions/auth/knock.js";

/* Minimal valid 1x1 transparent PNG (67 bytes) */
const TINY_PNG = Uint8Array.from(
  Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
    "base64",
  ),
);

async function loadKit(relPath) {
  const code = await readFile(new URL(relPath, import.meta.url), "utf8");
  assert.doesNotMatch(code, /innerHTML|insertAdjacentHTML|document\.write|\beval\(/);
  const sandbox = {
    crypto,
    TextEncoder,
    TextDecoder,
    Uint8Array,
    Uint32Array,
    DataView,
    Array,
    BigInt,
    Date,
    Math,
    Number,
    String,
    Object,
    JSON,
    Promise,
    btoa,
    atob,
  };
  sandbox.window = sandbox;
  vm.runInNewContext(code, sandbox);
  return sandbox;
}

function cookiePairFrom(header, name) {
  const m = new RegExp(`(?:^|,\\s*)${name}=([^;]+)`).exec(header || "");
  return m ? `${name}=${m[1]}` : "";
}

test("Keepsake-as-Key embeds, inspects, and extracts an encrypted badge inside a valid PNG", async () => {
  const { TownKeepsake: K } = await loadKit("../public/kit/keepsake-key.js");
  const mike = await Badge.make();
  assert.equal(K.inspect(TINY_PNG), null);

  // Use 100k rounds in unit test so it stays fast while still verifying real PBKDF2 + AES-GCM
  const png = await K.embed(
    TINY_PNG,
    { name: "mike", seed: mike.seed, address: mike.address, handle: "mike@pointcast.xyz" },
    "sunny kettle 42",
    { rounds: 100000 },
  );
  assert.equal(K._test.isPng(png), true);
  assert.equal(K._test.readChunks(png).at(-1).type, "IEND");

  // Inspect works without decrypting
  const meta = K.inspect(png);
  assert.equal(meta.hasKeepsake, true);
  assert.equal(meta.address, mike.address);

  // Extract recovers the exact seed and Ed25519 did:key
  const out = await K.extract(png, "sunny kettle 42");
  assert.equal(out.name, "mike");
  assert.equal(out.handle, "mike@pointcast.xyz");
  assert.equal((await Badge.make(out.seed)).address, mike.address);

  // Re-embedding replaces prior keepsake chunk instead of duplicating it
  const png2 = await K.embed(png, { name: "mikey", seed: mike.seed, address: mike.address }, "another phrase!", { rounds: 100000 });
  const textChunks = K._test.readChunks(png2).filter((c) => c.type === "tEXt");
  assert.equal(textChunks.length, 1);
  assert.equal((await K.extract(png2, "another phrase!")).name, "mikey");

  // Wrong passphrase, short passphrase, weak rounds, and non-PNGs fail cleanly
  await assert.rejects(K.extract(png, "wrong passphrase"), /wrong-pass/);
  await assert.rejects(K.embed(TINY_PNG, { name: "mike", seed: mike.seed }, "short", { rounds: 100000 }), /pass-short/);
  await assert.rejects(K.embed(TINY_PNG, { name: "mike", seed: mike.seed }, "good passphrase", { rounds: 10 }), /bad-rounds/);
  await assert.rejects(K.embed(new Uint8Array([1, 2, 3, 4]), { name: "mike", seed: mike.seed }, "good passphrase"), /not-a-png/);
});

test("Open-the-Door vouching verifies both single-QR door passes and direct vouches", async () => {
  const { TownVouch: V } = await loadKit("../public/kit/doors-vouch.js");
  const host = await Badge.make();
  const guest = await Badge.make();
  const now = 1_800_000_000;

  // 1. Open-Door Pass: Host opens door -> encodes link -> Guest decodes & countersigns
  const pass = await V.createDoorPass(
    { address: host.address, keys: host.keys, name: "mike" },
    { site: "officenoun.xyz", room: "/open", ttlSeconds: 120, nowSec: now },
  );
  const decoded = V.decodeDoorPass("#door=" + V.encodeDoorPass(pass));
  assert.equal(decoded.host, host.address);

  const claim = await V.claimDoorPass(decoded, { address: guest.address, keys: guest.keys, name: "ana" }, { nowSec: now + 10 });
  const verified = await V.verifyDoorPassClaim(claim, { site: "officenoun.xyz", room: "/open", nowSec: now + 20 });
  assert.equal(verified.verified, true);
  assert.equal(verified.level, "L1.5");
  assert.equal(verified.hostName, "mike");
  assert.equal(verified.guestName, "ana");

  // Rejects self-vouch, expiry, wrong room, and tampered signatures
  await assert.rejects(V.claimDoorPass(decoded, { address: host.address, keys: host.keys, name: "mike" }, { nowSec: now + 10 }), /self-vouch-refused/);
  await assert.rejects(V.claimDoorPass(decoded, { address: guest.address, keys: guest.keys, name: "ana" }, { nowSec: now + 200 }), /invite-expired/);
  assert.equal(await V.verifyDoorPassClaim(claim, { site: "officenoun.xyz", room: "/other", nowSec: now + 20 }), null);
  assert.equal(await V.verifyDoorPassClaim({ ...claim, guestName: "evil" }, { nowSec: now + 20 }), null);

  // 2. Direct Vouch: Host explicitly vouches for Guest did:key
  const vouch = await V.createVouch(
    { address: host.address, keys: host.keys, name: "mike" },
    guest.address,
    { site: "officenoun.xyz", room: "/open", guestName: "ana", nowSec: now },
  );
  const vOk = await V.verifyVouch(vouch, { site: "officenoun.xyz", nowSec: now + 60 });
  assert.equal(vOk.verified, true);
  assert.equal(vOk.guest, guest.address);
  assert.equal(await V.verifyVouch({ ...vouch, guest: (await Badge.make()).address }, { nowSec: now + 60 }), null);
});

test("inbound mail stays unavailable without explicit trust, storage and a strong cookie secret", async () => {
  const request = new Request("https://officenoun.xyz/auth/knock", { method: "POST", headers: { origin: "https://officenoun.xyz" } });
  const env = { TOWN_KNOCK_KV: {}, TOWN_COOKIE_SECRET: "too short" };
  const res = await knockPost({ request, env });
  assert.equal(res.status, 503);
  assert.equal(res.headers.get("set-cookie"), null);
  assert.equal((await knockGet({ request, env })).status, 503);
  await assert.rejects(Knock.sealKnockCookie({ code: "no" }, ""), /unconfigured/);
  assert.equal(await Knock.unsealKnockCookie("unsigned", ""), null);
  assert.equal((await Knock.handleIncomingKnockEmail({}, env)).ok, false);
});

test("verified inbound delivery requires an explicit same-origin claim and allows only one consumer", async () => {
  // These synchronously conditional mutations model the required atomic store contract.
  const records = new Map(), now = 1_800_000_000;
  const store = {
    begin(code, exp) {
      if (records.has(code)) return false;
      records.set(code, { status: "pending", exp });
      return true;
    },
    status(code, at) { const r = records.get(code); return r && r.exp > at ? r : null; },
    unlock(code, email, at) {
      const r = this.status(code, at);
      if (r?.status !== "pending") return false;
      records.set(code, { ...r, email, status: "unlocked" });
      return true;
    },
    take(code, at) {
      const r = this.status(code, at);
      if (r?.status === "unlocked") records.delete(code);
      return r;
    },
  };
  const origin = "https://officenoun.xyz", url = origin + "/auth/knock";
  const authenticatedDelivery = {};
  const env = {
    TOWN_CLIENT_ORIGIN: origin, TOWN_KNOCK_STORE: store, TOWN_COOKIE_SECRET: crypto.randomUUID(), TOWN_DOOR_EMAIL: "door@example.org",
    TOWN_INBOUND_VERIFIER: { verify: event => event === authenticatedDelivery ? event : null },
  };
  const post = (query = "", cookie = "", from = origin) => knockPost({
    request: new Request(url + query, { method: "POST", headers: { origin: from, cookie } }), env,
  }, { nowSec: now + 2 });
  const get = (cookie, at = now + 3) => knockGet({ request: new Request(url, { headers: { cookie } }), env }, { nowSec: at });
  assert.equal((await post("", "", "https://other.example")).status, 403);
  const start = await post();
  assert.equal(start.status, 200);
  const header = start.headers.get("set-cookie");
  assert.match(header, /^__Host-town_knock=/);
  for (const part of ["Secure", "HttpOnly", "SameSite=Strict", "Path=/"]) assert.ok(header.includes(part));
  const cookie = cookiePairFrom(header, Knock.KNOCK_COOKIE);
  const mail = new URL((await start.json()).mailto);
  const subject = mail.searchParams.get("subject");
  assert.match(subject, /^knock [a-zA-Z0-9_-]{32}$/);
  assert.equal(mail.pathname, env.TOWN_DOOR_EMAIL);
  assert.equal((await get(cookie + "x")).status, 404);
  assert.equal((await get(cookie, now + 2 + Knock.KNOCK_TTL_SECONDS)).status, 410);
  assert.equal((await (await get(cookie)).json()).status, "pending");

  // Header contents alone are never authoritative.
  const untrusted = { subject, to: env.TOWN_DOOR_EMAIL, email: "test@example.org",
    headers: new Headers({ subject, "authentication-results": "mx.example; dkim=pass header.d=example.org" }) };
  assert.equal((await Knock.handleIncomingKnockEmail(untrusted, env, now + 3)).ok, false);
  Object.assign(authenticatedDelivery, untrusted, { to: "another@example.org" });
  assert.equal((await Knock.handleIncomingKnockEmail(authenticatedDelivery, env, now + 3)).ok, false);
  authenticatedDelivery.to = env.TOWN_DOOR_EMAIL;
  assert.equal((await Knock.handleIncomingKnockEmail(authenticatedDelivery, env, now + 3)).ok, true);
  assert.equal((await Knock.handleIncomingKnockEmail(authenticatedDelivery, env, now + 3)).ok, false);
  assert.deepEqual(await (await get(cookie)).json(), { ok: true, status: "ready" });
  assert.equal((await post("?action=claim", cookie, "https://other.example")).status, 403);
  const receipts = await Promise.all([post("?action=claim", cookie), post("?action=claim", cookie)]);
  assert.deepEqual(receipts.map(r => r.status).sort(), [200, 410]);
  assert.deepEqual(await receipts.find(r => r.ok).json(), { ok: true, status: "received", email: "test@example.org" });
  assert.equal((await get(cookie)).status, 410);
});
