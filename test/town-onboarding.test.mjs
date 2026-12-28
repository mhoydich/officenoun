import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

import * as Badge from "../live-lib/open/badge.js";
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

test("Reverse Magic Link (mailto: Knock) verifies aligned DKIM and unlocks single-use", async () => {
  const store = new Map();
  const kv = {
    get: async (k) => (store.has(k) ? store.get(k) : null),
    put: async (k, v) => { store.set(k, v); },
    delete: async (k) => { store.delete(k); },
  };
  const env = { TOWN_KNOCK_KV: kv, TOWN_COOKIE_SECRET: "super-secret-knock-hmac-key", TOWN_DOOR_EMAIL: "door@officenoun.xyz" };
  const now = 1_800_000_000;

  // Cross-origin POST refused
  const csrf = await knockPost({
    request: new Request("https://officenoun.xyz/auth/knock", { method: "POST", headers: { origin: "https://evil.example" } }),
    env,
  });
  assert.equal(csrf.status, 403);

  // Same-origin POST starts knock session
  const start = await knockPost(
    { request: new Request("https://officenoun.xyz/auth/knock", { method: "POST", headers: { origin: "https://officenoun.xyz" } }), env },
    { nowSec: now },
  );
  assert.equal(start.status, 200);
  const startJson = await start.json();
  assert.equal(startJson.ok, true);
  assert.match(startJson.code, /^[a-z]+-\d{4}$/);
  assert.ok(startJson.mailto.startsWith("mailto:door@officenoun.xyz?subject=knock%20"));
  const knockCookie = cookiePairFrom(start.headers.get("set-cookie"), Knock.KNOCK_COOKIE);

  // GET before email arrives -> pending
  const p1 = await knockGet(
    { request: new Request("https://officenoun.xyz/auth/knock", { headers: { cookie: knockCookie } }), env },
    { nowSec: now + 5 },
  );
  assert.equal((await p1.json()).status, "pending");

  // Spoofed/unaligned DKIM email is rejected
  const spoof = await Knock.handleIncomingKnockEmail(
    {
      from: "mike@gmail.com",
      headers: new Headers({
        subject: `knock ${startJson.code}`,
        "authentication-results": "mx.cloudflare.net; dkim=pass header.d=attacker.evil",
      }),
    },
    { kv, nowSec: now + 10 },
  );
  assert.equal(spoof.ok, false);
  assert.equal(spoof.reason, "dkim-unaligned");

  // Legitimate aligned DKIM=pass email unlocks the session
  const goodMail = await Knock.handleIncomingKnockEmail(
    {
      from: "Mike@Gmail.com",
      headers: new Headers({
        subject: `Re: knock ${startJson.code}`,
        "authentication-results": "mx.cloudflare.net; spf=pass; dkim=pass header.d=gmail.com header.s=20230601",
      }),
    },
    { kv, nowSec: now + 12 },
  );
  assert.deepEqual(goodMail, { ok: true, code: startJson.code, email: "mike@gmail.com" });

  // GET now returns unlocked and consumes the knock (single-use)
  const u1 = await knockGet(
    { request: new Request("https://officenoun.xyz/auth/knock", { headers: { cookie: knockCookie } }), env },
    { nowSec: now + 15 },
  );
  assert.equal(u1.status, 200);
  assert.deepEqual(await u1.json(), { ok: true, status: "unlocked", email: "mike@gmail.com", domain: "gmail.com", level: "L2" });

  // Replaying the same cookie fails (single-use consumed!)
  const u2 = await knockGet(
    { request: new Request("https://officenoun.xyz/auth/knock", { headers: { cookie: knockCookie } }), env },
    { nowSec: now + 16 },
  );
  assert.equal(u2.status, 410);

  // Tampered cookie fails HMAC verification
  const tampered = await knockGet(
    { request: new Request("https://officenoun.xyz/auth/knock", { headers: { cookie: `${knockCookie}x` } }), env },
    { nowSec: now + 16 },
  );
  assert.equal(tampered.status, 404);
});
