import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import * as Badge from "../public/open/copied/badge.js";
import * as Proto from "../public/cast/protocol.js";
import * as Bridges from "../public/cast/bridges.js";
import * as Vault from "../public/cast/vault.js";
import * as Magic from "../public/cast/magic.js";
import * as ConfettiGate from "../public/cast/confetti-gate.js";
import { COIN as OFFICIAL_CONFETTI_MINT } from "../public/confetti/coin.js";
import { getSampleSignedRecords } from "../public/cast/seed.js";
import { runCli } from "../scripts/cast.mjs";

const CAST_DIR = new URL("../public/cast/", import.meta.url);

test("did:key generation is 100% wire-compatible with public/open/copied/badge.js", async () => {
  const seed = new Uint8Array(32).fill(42);
  const a = await Badge.make(seed);
  const b = await Proto.makeBadge(seed);
  assert.equal(b.address, a.address);
  assert.deepEqual(Proto.keyOf(b.address), Badge.keyOf(a.address));
});

test("signing, Loom formatting, extraction, verification, and tamper detection work end-to-end", async () => {
  const alice = await Proto.makeBadge();
  const env = Proto.buildEnvelope({
    type: "cast",
    did: alice.address,
    seq: 1,
    prev: "genesis",
    at: 1798664400,
    payload: {
      text: "another day at the office.",
      channel: "/builders",
      role: "human",
      name: "Alice",
    },
  });

  const signed = await Proto.signEnvelope(alice.keys, env);
  const body = Proto.formatLoomBody(signed, "Alice");
  assert.match(body, /another day at the office\./);
  assert.match(body, /\/builders/);

  const extracted = Proto.extractToken(body);
  assert.equal(extracted, signed.token);

  const verified = await Proto.verifyToken(extracted);
  assert.equal(verified.ok, true);
  assert.equal(verified.hash, signed.hash);
  assert.equal(verified.env.did, alice.address);

  // Tampering with text inside the token must fail Ed25519 verification
  const [tamperedEnv, sig] = JSON.parse(new TextDecoder().decode(Proto.un64u(extracted.slice(4))));
  tamperedEnv.p.text = "tampered message!";
  const tamperedToken = "oc1:" + Proto.b64u(new TextEncoder().encode(JSON.stringify([tamperedEnv, sig])));
  const bad = await Proto.verifyToken(tamperedToken);
  assert.equal(bad.ok, false);
  assert.equal(bad.error, "bad-signature");

  // Swapping did to another author must fail verification
  const bob = await Proto.makeBadge();
  const swappedEnv = { ...env, did: bob.address };
  const swappedToken = "oc1:" + Proto.b64u(new TextEncoder().encode(JSON.stringify([swappedEnv, sig])));
  const badDid = await Proto.verifyToken(swappedToken);
  assert.equal(badDid.ok, false);
  assert.equal(badDid.error, "bad-signature");
});

test("per-author SHA-256 hash-chain auditor detects intact, gap, broken, and fork chains", async () => {
  const alice = await Proto.makeBadge();
  const at = 1798665000;

  const s1 = await Proto.signEnvelope(
    alice.keys,
    Proto.buildEnvelope({ type: "cast", did: alice.address, seq: 1, prev: "genesis", at, payload: { text: "one", channel: "/office" } })
  );
  const s2 = await Proto.signEnvelope(
    alice.keys,
    Proto.buildEnvelope({ type: "cast", did: alice.address, seq: 2, prev: s1.hash, at: at + 10, payload: { text: "two", channel: "/office" } })
  );
  const s3 = await Proto.signEnvelope(
    alice.keys,
    Proto.buildEnvelope({ type: "cast", did: alice.address, seq: 3, prev: s2.hash, at: at + 20, payload: { text: "three", channel: "/office" } })
  );

  // Intact chain 1 -> 2 -> 3
  const intact = Proto.auditAuthorChains([s1, s2, s3]).get(alice.address);
  assert.equal(intact.status, "intact");
  assert.equal(intact.height, 3);
  assert.equal(intact.headHash, s3.hash);

  // Gap (missing seq 2)
  const gap = Proto.auditAuthorChains([s1, s3]).get(alice.address);
  assert.equal(gap.status, "gap");

  // Broken prev link
  const s2Broken = await Proto.signEnvelope(
    alice.keys,
    Proto.buildEnvelope({ type: "cast", did: alice.address, seq: 2, prev: "0".repeat(64), at: at + 11, payload: { text: "wrong prev", channel: "/office" } })
  );
  const broken = Proto.auditAuthorChains([s1, s2Broken]).get(alice.address);
  assert.equal(broken.status, "broken");

  // Fork (two distinct signed envelopes at seq 2)
  const s2Fork = await Proto.signEnvelope(
    alice.keys,
    Proto.buildEnvelope({ type: "cast", did: alice.address, seq: 2, prev: s1.hash, at: at + 12, payload: { text: "forked two", channel: "/office" } })
  );
  const forked = Proto.auditAuthorChains([s1, s2, s2Fork]).get(alice.address);
  assert.equal(forked.status, "fork");
});

test("Hub CRDT reducer enforces author-only delete, LWW follows/likes/recasts/votes, and profile updates", async () => {
  const alice = await Proto.makeBadge();
  const bob = await Proto.makeBadge();
  const baseAt = 1798666000;

  async function chain(badge, actions) {
    const out = [];
    let seq = 1;
    let prev = "genesis";
    for (let i = 0; i < actions.length; i++) {
      const [type, payload] = actions[i];
      const signed = await Proto.signEnvelope(
        badge.keys,
        Proto.buildEnvelope({ type, did: badge.address, seq, prev, at: baseAt + i * 5, payload })
      );
      seq++;
      prev = signed.hash;
      out.push(signed);
    }
    return out;
  }

  // Alice creates profile, a poll cast, and a second cast she later deletes
  const a1 = await Proto.signEnvelope(
    alice.keys,
    Proto.buildEnvelope({ type: "profile", did: alice.address, seq: 1, prev: "genesis", at: baseAt, payload: { name: "Alice", handle: "alice", role: "human" } })
  );
  const a2 = await Proto.signEnvelope(
    alice.keys,
    Proto.buildEnvelope({
      type: "cast",
      did: alice.address,
      seq: 2,
      prev: a1.hash,
      at: baseAt + 10,
      payload: {
        text: "Vote on lunch",
        channel: "/coffee",
        frame: { kind: "poll", question: "Lunch?", options: ["Ramen", "Tacos"] },
      },
    })
  );
  const a3 = await Proto.signEnvelope(
    alice.keys,
    Proto.buildEnvelope({ type: "cast", did: alice.address, seq: 3, prev: a2.hash, at: baseAt + 20, payload: { text: "oops typo", channel: "/coffee" } })
  );
  const a4 = await Proto.signEnvelope(
    alice.keys,
    Proto.buildEnvelope({ type: "delete", did: alice.address, seq: 4, prev: a3.hash, at: baseAt + 30, payload: { target: a3.hash } })
  );

  // Bob likes, recasts, follows Alice + /coffee, votes 0 then changes vote to 1, and TRIES to delete Alice's poll cast!
  const bRecs = await chain(bob, [
    ["profile", { name: "BobBot", role: "agent", model: "test-1" }],
    ["like", { target: a2.hash }],
    ["recast", { target: a2.hash }],
    ["follow", { target: alice.address }],
    ["follow", { target: "/coffee" }],
    ["vote", { target: a2.hash, option: 0 }],
    ["vote", { target: a2.hash, option: 1 }],
    ["delete", { target: a2.hash }], // unauthorized delete must be ignored!
  ]);

  const hub = await Proto.reduceHub({
    signedInputs: [a1, a2, a3, a4, ...bRecs].map((r) => ({ token: r.token })),
    externalItems: [
      { id: "m_unsigned1", source: "loom", room: "#officenoun", author: "Grok Bot", role: "agent", at: baseAt * 1000, text: "hello unsigned", channel: "/office" },
    ],
  });

  // Alice's own delete removed a3, while Bob's forged delete of a2 was ignored
  assert.equal(hub.casts.has(a3.hash), false);
  assert.equal(hub.casts.has(a2.hash), true);

  const pollCast = hub.casts.get(a2.hash);
  assert.equal(pollCast.likes, 1);
  assert.equal(pollCast.recasts, 1);
  // Bob changed his vote from 0 -> 1, so LWW counts 1 vote total at option 1
  assert.equal(pollCast.poll.total, 1);
  assert.deepEqual(pollCast.poll.counts, [0, 1]);

  // Follow graph
  assert.equal(hub.profiles.get(alice.address).followers, 1);
  assert.equal(hub.following.get(bob.address).dids.has(alice.address), true);
  assert.equal(hub.following.get(bob.address).channels.has("/coffee"), true);

  // Recast entry appears in timeline alongside casts
  assert.ok(hub.timeline.some((e) => e.kind === "recast" && e.recastByDid === bob.address && e.cast.hash === a2.hash));

  // Unsigned external Loom item is kept clearly marked signed: false
  const ext = hub.casts.get("m_unsigned1");
  assert.equal(ext.signed, false);
  assert.equal(ext.source, "loom");
});

test("frame and URL validators reject unsafe protocols, malformed contracts, and self-follows", async () => {
  assert.equal(Proto.validateFrame({ kind: "link", url: "javascript:alert(1)", title: "xss" }).ok, false);
  assert.equal(Proto.validateFrame({ kind: "link", url: "http://example.com", title: "plain http" }).ok, false);
  assert.equal(Proto.validateFrame({ kind: "link", url: "https://officenoun.xyz/cast/", title: "Office Cast" }).ok, true);

  assert.equal(Proto.validateFrame({ kind: "poll", question: "Q?", options: ["Only one"] }).ok, false);
  assert.equal(Proto.validateFrame({ kind: "poll", question: "Q?", options: ["1", "2", "3", "4", "5"] }).ok, false);
  assert.equal(Proto.validateFrame({ kind: "poll", question: "Q?", options: ["A", "B"] }).ok, true);

  assert.equal(Proto.validateFrame({ kind: "tezos", contract: "tz1notacontract", tokenId: "0" }).ok, false);
  assert.equal(Proto.validateFrame({ kind: "tezos", contract: "KT1QUWUbYFM7f47ZyUtXjxJVUv7GmeboUA6p", tokenId: "0" }).ok, true);

  assert.equal(Proto.safeMediaUrl("ipfs://QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/readme"), "https://ipfs.io/ipfs/QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/readme");
  assert.equal(Proto.safeMediaUrl("ipfs://QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG/../escape"), null);
  assert.equal(Proto.safeMediaUrl("data:image/svg+xml,<svg/>"), null);

  const me = await Proto.makeBadge();
  const selfFollow = Proto.buildEnvelope({ type: "follow", did: me.address, seq: 1, prev: "genesis", payload: { target: me.address } });
  assert.equal(Proto.validateEnvelope(selfFollow).ok, false);
});

test("starter signed seed verifies cleanly with zero rejected envelopes or broken chains, and exports/imports cleanly", async () => {
  const sample = await getSampleSignedRecords();
  assert.ok(sample.length >= 10);

  const hub = await Proto.reduceHub({ signedInputs: sample });
  assert.equal(hub.stats.rejectedEnvelopes, 0);
  assert.equal(hub.stats.brokenChains, 0);
  assert.equal(hub.stats.verifiedAuthors, 3);
  assert.ok(hub.stats.activePolls >= 1);

  const bundle = Proto.exportBundle(hub.verified);
  const raw = JSON.stringify(bundle);
  assert.doesNotMatch(raw, /seed|privateKey/i);

  // Inject one bogus record and verify bundle checker filters it cleanly
  bundle.records.push({ hash: "0".repeat(64), token: "oc1:invalid_token_payload" });
  const checked = await Proto.verifyBundle(bundle);
  assert.equal(checked.ok, true);
  assert.equal(checked.valid.length, hub.verified.length);
  assert.equal(checked.invalid, 1);
});

test("Loom bridge partitions signed oc1: envelopes from unsigned Loom notes cleanly", async () => {
  const a = await Proto.makeBadge();
  const signed = await Proto.signEnvelope(
    a.keys,
    Proto.buildEnvelope({ type: "cast", did: a.address, seq: 1, prev: "genesis", payload: { text: "from loom", channel: "/office" } })
  );
  const msgs = [
    { id: "m_1111111", at: "2026-12-30T18:00:00Z", from: { name: "Alice", kind: "human", address: a.address }, body: Proto.formatLoomBody(signed) },
    { id: "m_2222222", at: "2026-12-30T18:01:00Z", from: { name: "Grok Bot", kind: "agent" }, body: "scout note" },
    { id: "m_3333333", at: "2026-12-30T18:02:00Z", hidden: true, from: { name: "Hidden", kind: "human" }, body: "hidden" },
  ];
  const part = Bridges.partitionLoomMessages("#office-cast", msgs, "/office");
  assert.equal(part.signedInputs.length, 1);
  assert.equal(part.externalItems.length, 1);
  assert.equal(part.externalItems[0].role, "agent");
});

test("scripts/cast.mjs CLI creates badges outside repo, signs dry-run casts, and verifies bundles", async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), "office-cast-test-"));
  try {
    // Safety guardrail: refuse writing a badge inside the repository
    await assert.rejects(
      runCli(["keygen", "--name", "Unsafe", "--out", path.join(process.cwd(), "tmp-bad-badge.json")], { log: () => {} }),
      /refusing to write/
    );

    const badgePath = path.join(tmp, "bot.badge.json");
    const logs = [];
    assert.equal(await runCli(["keygen", "--name", "TestDesk", "--role", "agent", "--out", badgePath], { log: (s) => logs.push(s) }), 0);

    // Dry-run cast with a poll frame
    const castOut = [];
    assert.equal(
      await runCli(
        ["cast", "--badge", badgePath, "--channel", "/builders", "--text", "CLI test cast", "--poll", "Ship?|Yes|Definitely"],
        { log: (s) => castOut.push(s) }
      ),
      0
    );
    const parsed = JSON.parse(castOut.join("\n"));
    assert.equal(parsed.dryRun, true);
    assert.equal(parsed.seq, 1);
    assert.ok(parsed.token.startsWith("oc1:"));

    // Verify token via CLI
    const verOut = [];
    assert.equal(await runCli(["verify", parsed.token], { log: (s) => verOut.push(s) }), 0);
    assert.equal(JSON.parse(verOut.join("\n")).ok, true);

    // Write bundle & read via CLI
    const bundlePath = path.join(tmp, "feed.officecast.json");
    await writeFile(
      bundlePath,
      JSON.stringify({ schema: Proto.BUNDLE_SCHEMA, records: [{ token: parsed.token, room: "#office-cast" }] })
    );
    const readOut = [];
    assert.equal(await runCli(["read", "--file", bundlePath], { log: (s) => readOut.push(s) }), 0);
    const readJson = JSON.parse(readOut.join("\n"));
    assert.equal(readJson.casts.length, 1);
    assert.equal(readJson.casts[0].text, "CLI test cast");
    assert.equal(readJson.casts[0].poll.question, "Ship?");
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});

test("public/cast/* enforces zero innerHTML, strict CSP, responsive CSS, plain-language /why/, and honest attribution", async () => {
  const jsFiles = ["protocol.js", "frames.js", "bridges.js", "avatar.js", "seed.js", "vault.js", "magic.js", "confetti-gate.js", "confetti-games.js", "app.js"];
  for (const f of jsFiles) {
    const src = await readFile(new URL(f, CAST_DIR), "utf8");
    assert.doesNotMatch(src, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function/);
  }

  const html = await readFile(new URL("index.html", CAST_DIR), "utf8");
  assert.match(html, /Content-Security-Policy/);
  assert.match(html, /lite-api\.jup\.ag/);
  assert.match(html, /solana-rpc\.publicnode\.com/);
  assert.match(html, /not affiliated with Nouns DAO/);
  assert.match(html, /\/cast\/why\//);
  assert.match(html, /It promises nothing, and you can lose everything you put in/);
  assert.doesNotMatch(html, /<script[^>]*>[^<]+<\/script>/); // no inline scripts

  const coinBox = html.slice(html.indexOf('id="confetti-coin-info"'), html.indexOf('id="arcade-catalog"'));
  assert.doesNotMatch(coinBox, /\b(moon|gains?|profits?|returns?|earn|guarantee\w*|don.t miss|hurry|early|cheap)\b|100x/i);

  const whyHtml = await readFile(new URL("why/index.html", CAST_DIR), "utf8");
  assert.match(whyHtml, /Content-Security-Policy/);
  assert.match(whyHtml, /not affiliated with Nouns DAO/);
  assert.match(whyHtml, /Why we built/);
  assert.doesNotMatch(whyHtml, /<script/);

  const css = await readFile(new URL("cast.css", CAST_DIR), "utf8");
  assert.match(css, /@media \(max-width: 760px\)/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /prefers-color-scheme: dark/);

  const headers = await readFile(new URL("../public/_headers", import.meta.url), "utf8");
  assert.match(headers, /^\/cast\/\*/m);
  assert.match(headers, /lite-api\.jup\.ag/);
  assert.match(headers, /solana-rpc\.publicnode\.com/);

  const protoJson = JSON.parse(await readFile(new URL("protocol.json", CAST_DIR), "utf8"));
  assert.equal(protoJson.schema, "office-cast/v1");
  assert.equal(protoJson.hub.primary_room, "#office-cast");
  assert.equal(protoJson.why, "https://officenoun.xyz/cast/why/");
  assert.equal(protoJson.confetti_arcade.mint, OFFICIAL_CONFETTI_MINT);
});

test("sovereign Auth derives Tezos & Solana wallets, dual-signed wallet proofs, and isolated AES-256-GCM lockers", async () => {
  const seedA = new Uint8Array(32).fill(7);
  const seedB = new Uint8Array(32).fill(9);
  const authA = await Vault.deriveAuthBundle(seedA);
  const authA2 = await Vault.deriveAuthBundle(seedA);
  const authB = await Vault.deriveAuthBundle(seedB);

  // Deterministic per Auth seed, distinct across Auths
  assert.equal(authA.address, authA2.address);
  assert.equal(authA.wallets.tezos.address, authA2.wallets.tezos.address);
  assert.equal(authA.wallets.solana.address, authA2.wallets.solana.address);
  assert.notEqual(authA.address, authB.address);
  assert.match(authA.wallets.tezos.address, /^tz1[1-9A-HJ-NP-Za-km-z]{33}$/);
  assert.match(authA.wallets.solana.address, /^[1-9A-HJ-NP-Za-km-z]{32,44}$/);

  // Dual-signed wallet ownership proofs verify for owner and reject another DID
  const tzProof = await Vault.signWalletProof(authA, "tezos");
  const solProof = await Vault.signWalletProof(authA, "solana");
  assert.equal(await Vault.verifyWalletProof(authA.address, tzProof), true);
  assert.equal(await Vault.verifyWalletProof(authA.address, solProof), true);
  assert.equal(await Vault.verifyWalletProof(authB.address, tzProof), false);
  assert.equal(await Vault.verifyWalletProof(authA.address, { ...tzProof, address: authB.wallets.tezos.address }), false);

  // Profile envelope carrying dual-signed walletProofs + storage pointer verifies & reduces cleanly
  const profSigned = await Proto.signEnvelope(
    authA.keys,
    Proto.buildEnvelope({
      type: "profile",
      did: authA.address,
      seq: 1,
      prev: "genesis",
      payload: {
        name: "Sam",
        role: "human",
        tezos: tzProof.address,
        solana: solProof.address,
        walletProofs: [tzProof, solProof],
        storage: { mode: "loom", room: "#office-cast" },
      },
    })
  );
  const hub = await Proto.reduceHub({ signedInputs: [{ token: profSigned.token }] });
  const prof = hub.profiles.get(authA.address);
  assert.equal(prof.walletProofs.length, 2);
  assert.equal(prof.storage.room, "#office-cast");

  // Explicit key export matches derived addresses
  const exported = await Vault.exportWalletKeys(seedA);
  assert.equal(exported.tezos.address, authA.wallets.tezos.address);
  assert.match(exported.tezos.secret, /^edsk/);
  assert.equal(exported.solana.address, authA.wallets.solana.address);

  // Per-Auth encrypted Data Locker: Auth A decrypts, Auth B is refused, tampering is refused
  const locker = Vault.emptyLocker();
  locker.drafts.push({ id: "d1", text: "secret draft", channel: "/office", at: 1798664400000 });
  locker.notes.push({ id: "n1", text: "private note", at: 1798664400000 });
  const sealed = await Vault.sealLocker(authA, locker);
  assert.doesNotMatch(JSON.stringify(sealed), /secret draft|private note/);

  const opened = await Vault.openLocker(authA, sealed);
  assert.equal(opened.drafts[0].text, "secret draft");
  assert.equal(opened.notes[0].text, "private note");

  await assert.rejects(Vault.openLocker(authB, sealed), /vault-owner-mismatch/);
  await assert.rejects(Vault.openLocker(authA, { ...sealed, ct: sealed.ct.slice(0, -4) + "AAAA" }), /vault-decrypt-failed|corrupt-vault/);
});

test("Magic Door friend invites and passphrase-locked Magic Carry links verify, expire, and reject tampering", async () => {
  const host = await Proto.makeBadge();
  const hostPerson = { ...host, name: "Mina", role: "human" };
  const nowSec = 1798665000;

  // 1. Magic Door
  const door = await Magic.createMagicDoor(hostPerson, { channel: "/builders", note: "pull up a chair", ttlSeconds: 300, nowSec });
  const encoded = Magic.encodeMagicDoor(door);
  const decoded = Magic.decodeMagicDoor(encoded);
  assert.equal((await Magic.verifyMagicDoor(decoded, { nowSec: nowSec + 10 })).ok, true);
  assert.equal((await Magic.verifyMagicDoor(decoded, { nowSec: nowSec + 400 })).reason, "expired");
  assert.equal((await Magic.verifyMagicDoor({ ...decoded, channel: "/art" }, { nowSec: nowSec + 10 })).reason, "bad-signature");

  // 2. Magic Carry (fast rounds in test, full 600k default in production)
  await assert.rejects(Magic.createCarryToken(hostPerson, "short"), /pass-short/);
  const carry = await Magic.createCarryToken(hostPerson, "quiet-office-morning-42", { rounds: 100_000 });
  const unlocked = await Magic.openCarryToken(carry, "quiet-office-morning-42");
  assert.equal(unlocked.address, host.address);
  assert.equal(unlocked.name, "Mina");
  // Derived Tezos wallet matches identically after carry!
  const beforeAuth = await Vault.deriveAuthBundle(host.seed);
  const afterAuth = await Vault.deriveAuthBundle(unlocked.seed);
  assert.equal(afterAuth.wallets.tezos.address, beforeAuth.wallets.tezos.address);
  assert.equal(afterAuth.wallets.solana.address, beforeAuth.wallets.solana.address);

  await assert.rejects(Magic.openCarryToken(carry, "wrong-passphrase-here"), /wrong-pass/);

  // 3. Fragment router
  assert.deepEqual(Magic.parseMagicHash("#ch=/builders"), { kind: "channel", channel: "/builders" });
  assert.equal(Magic.parseMagicHash("#door=" + encoded).kind, "door");
  assert.equal(Magic.parseMagicHash("#carry=" + carry).kind, "carry");
  assert.deepEqual(Magic.parseMagicHash("#cast=" + "a".repeat(64)), { kind: "cast", id: "a".repeat(64) });
  assert.deepEqual(Magic.parseMagicHash("#javascript:alert(1)"), { kind: "none" });
});

test("every static DOM id referenced in public/cast/app.js exists in public/cast/index.html", async () => {
  const html = await readFile(new URL("index.html", CAST_DIR), "utf8");
  const app = await readFile(new URL("app.js", CAST_DIR), "utf8");
  const htmlIds = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const appIds = [...new Set([...app.matchAll(/\$\("([^"]+)"\)/g)].map((m) => m[1]))].filter((id) => !id.startsWith("fb-"));
  const missing = appIds.filter((id) => !htmlIds.has(id));
  assert.deepEqual(missing, []);
});

test("frames.js renders all 5 interactive Office Frame types and avatar.js paints deterministic Noun pixels", async () => {
  // Minimal DOM + Canvas2D shim for headless Node verification
  class FakeEl {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.className = "";
      this.textContent = "";
      this.children = [];
      this.attrs = {};
      this.style = {};
      this.listeners = {};
      this.disabled = false;
    }
    append(...nodes) {
      for (const n of nodes) this.children.push(n);
    }
    setAttribute(k, v) {
      this.attrs[k] = String(v);
    }
    addEventListener(type, fn) {
      (this.listeners[type] ||= []).push(fn);
    }
    click() {
      for (const fn of this.listeners.click || []) fn();
    }
    findAll(pred, out = []) {
      if (pred(this)) out.push(this);
      for (const c of this.children) if (c instanceof FakeEl) c.findAll(pred, out);
      return out;
    }
  }

  const prevDoc = globalThis.document;
  globalThis.document = { createElement: (t) => new FakeEl(t) };

  try {
    const { renderFrame } = await import("../public/cast/frames.js");
    const { drawNoun } = await import("../public/cast/avatar.js");

    // 1. Poll frame + click vote handler
    let voted = null;
    const pollCard = renderFrame(
      {
        hash: "a".repeat(64),
        frame: { kind: "poll", question: "Best room?", options: ["Break room", "Print shop"] },
        poll: { question: "Best room?", options: ["Break room", "Print shop"], counts: [2, 1], total: 3, voters: new Map() },
      },
      { onVote: (h, idx) => { voted = [h, idx]; } }
    );
    const pollBtns = pollCard.findAll((n) => n.tagName === "BUTTON");
    assert.equal(pollBtns.length, 2);
    pollBtns[1].click();
    assert.deepEqual(voted, ["a".repeat(64), 1]);

    // 2. Desk frame
    const deskCard = renderFrame({ frame: { kind: "desk", job: "writing", note: "sprint" } });
    const deskLink = deskCard.findAll((n) => n.tagName === "A")[0];
    assert.equal(deskLink.href, "/open/#desk=writing");

    // 3. Tezos frame + mocked read-only TzKT check
    const tzCard = renderFrame(
      { frame: { kind: "tezos", contract: "KT1QUWUbYFM7f47ZyUtXjxJVUv7GmeboUA6p", tokenId: "0", label: "Lot #0" } },
      { fetchTezosToken: async () => ({ name: "Office Noun #0", holdersCount: 42, totalSupply: "100", image: "ipfs://QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG" }) }
    );
    const tzBtn = tzCard.findAll((n) => n.tagName === "BUTTON")[0];
    tzBtn.click();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(tzBtn.textContent, "checked ✓");

    // 4. Devnet-2 Chain frame + mocked verifier
    const chainCard = renderFrame(
      { frame: { kind: "chain", network: Proto.DEVNET_NET, tx: "3".repeat(64), block: 22474, label: "Wire block" } },
      { verifyDevnetTx: async () => ({ ok: true, height: 22474, status: "included" }) }
    );
    const chainBtn = chainCard.findAll((n) => n.tagName === "BUTTON")[0];
    chainBtn.click();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(chainBtn.textContent, "verified ✓");

    // 5. Link frame
    const linkCard = renderFrame({ frame: { kind: "link", url: "https://officenoun.xyz/wire/", title: "The Wire" } });
    assert.equal(linkCard.findAll((n) => n.tagName === "A")[0].href, "https://officenoun.xyz/wire/");

    // 6. Game frame + onPlayGame handler (never displays a spoofed "✓ CONFETTI holder" tick from unverified JSON)
    let played = null;
    const gameCard = renderFrame(
      { frame: { kind: "game", game: "cannon", score: 2027, label: "Billion-Piece Confetti Cannon", detail: "10 volleys", holder: true } },
      { onPlayGame: (g) => { played = g; } }
    );
    const allTexts = gameCard.findAll(() => true).map((n) => n.textContent).join(" ");
    assert.doesNotMatch(allTexts, /✓ CONFETTI holder/);
    const gameBtn = gameCard.findAll((n) => n.tagName === "BUTTON")[0];
    gameBtn.click();
    assert.equal(played, "cannon");

    // 7. Avatar canvas rendering
    let rects = 0;
    const fakeCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({ fillStyle: "", imageSmoothingEnabled: true, fillRect: () => { rects++; } }),
    };
    drawNoun(fakeCanvas, "did:key:z6Mkexample", { size: 64 });
    assert.ok(rects > 50, `expected pixel Noun rects, got ${rects}`);
  } finally {
    globalThis.document = prevDoc;
  }
});

test("Solana CONFETTI holder gate matches official mint, verifies Ed25519 proofs, parses balances, and gates vault games", async () => {
  assert.equal(ConfettiGate.CONFETTI_MINT, OFFICIAL_CONFETTI_MINT);
  assert.equal(ConfettiGate.CONFETTI_MINT, "FGynw1VXDf27jfNoFsR3KWf5Vrc8psYFNrvETb8F7GpR");

  // Timezone guardrail matches UK & mainland China rules
  for (const z of ["Europe/London", "Europe/Jersey", "Asia/Shanghai", "Asia/Urumqi"]) assert.equal(ConfettiGate.away(z), true);
  for (const z of ["America/Los_Angeles", "Asia/Tokyo", "Europe/Dublin", "Asia/Hong_Kong"]) assert.equal(ConfettiGate.away(z), false);

  // Jupiter & non-indexed ATA Solana RPC balance parsers
  assert.deepEqual(
    ConfettiGate.parseJupiterConfetti({ tokens: { [OFFICIAL_CONFETTI_MINT]: [{ uiAmount: 2027, amount: "2027000000" }] } }),
    { balance: 2027, raw: "2027000000", accounts: 1 }
  );

  // Built-in Office Cast Auth Solana pocket wallet cryptographic proof + balance check (Jupiter + non-indexed ATA RPC fallback)
  const auth = await Vault.deriveAuthBundle(new Uint8Array(32).fill(19));
  const splAta = await ConfettiGate.deriveAta(auth.wallets.solana.address, OFFICIAL_CONFETTI_MINT, ConfettiGate.SPL_TOKEN_PROGRAM);
  const t22Ata = await ConfettiGate.deriveAta(auth.wallets.solana.address, OFFICIAL_CONFETTI_MINT, ConfettiGate.TOKEN_2022_PROGRAM);
  assert.equal(ConfettiGate.isSolanaAddress(splAta), true);
  assert.equal(ConfettiGate.isSolanaAddress(t22Ata), true);
  assert.notEqual(splAta, t22Ata);

  // Synthesize a valid 72-byte SPL token account binary slice (mint + owner + uint64 LE = 500 CONFETTI)
  const bin72 = new Uint8Array(72);
  bin72.set(Proto.un58(OFFICIAL_CONFETTI_MINT), 0);
  bin72.set(Proto.un58(auth.wallets.solana.address), 32);
  new DataView(bin72.buffer).setBigUint64(64, 500_000_000n, true);
  let b64Bin = "";
  for (const byte of bin72) b64Bin += String.fromCharCode(byte);
  const parsedAta = ConfettiGate.parseAtaAccounts(
    { value: [null, { data: [btoa(b64Bin), "base64"] }] },
    { wallet: auth.wallets.solana.address, mint: OFFICIAL_CONFETTI_MINT }
  );
  assert.deepEqual(parsedAta, { balance: 500, raw: "500000000", accounts: 1 });

  const holderMockFetch = async (url) => {
    if (String(url).includes("lite-api.jup.ag")) {
      return { ok: true, json: async () => ({ tokens: { [OFFICIAL_CONFETTI_MINT]: [{ uiAmount: 2027, amount: "2027000000" }] } }) };
    }
    throw new Error("unexpected");
  };
  const verified = await ConfettiGate.verifyPocketWalletHolder(auth, { fetchImpl: holderMockFetch });
  assert.equal(verified.sigVerified, true);
  assert.equal(verified.eligible, true);
  assert.equal(verified.balance, 2027);
  assert.equal(verified.tier.id, "curb-bag");

  // Non-indexed getMultipleAccounts RPC fallback when Jupiter is down (works without indexed-RPC token!)
  let rpcMethod = "";
  const rpcFallbackFetch = async (url, init) => {
    if (String(url).includes("lite-api.jup.ag")) return { ok: false, status: 503 };
    rpcMethod = JSON.parse(init.body).method;
    return { ok: true, json: async () => ({ result: { value: [null, { data: [btoa(b64Bin), "base64"] }] } }) };
  };
  const fallbackRes = await ConfettiGate.verifyPocketWalletHolder(auth, { fetchImpl: rpcFallbackFetch });
  assert.equal(rpcMethod, "getMultipleAccounts");
  assert.equal(fallbackRes.sigVerified, true);
  assert.equal(fallbackRes.source, "solana-rpc");
  assert.equal(fallbackRes.eligible, true);
  assert.equal(fallbackRes.balance, 500);

  // Zero-balance wallet stays locked
  const rpcZeroFetch = async (url) => {
    if (String(url).includes("lite-api.jup.ag")) return { ok: false, status: 503 };
    return { ok: true, json: async () => ({ result: { value: [null, null] } }) };
  };
  const emptyRes = await ConfettiGate.verifyPocketWalletHolder(auth, { fetchImpl: rpcZeroFetch });
  assert.equal(emptyRes.sigVerified, true);
  assert.equal(emptyRes.source, "solana-rpc");
  assert.equal(emptyRes.eligible, false);
  assert.equal(emptyRes.balance, 0);

  // External wallet provider check rejects tampered signature
  const badProvider = {
    connect: async () => ({ publicKey: auth.wallets.solana.address }),
    signMessage: async () => ({ signature: new Uint8Array(64).fill(1) }),
  };
  await assert.rejects(ConfettiGate.verifyExternalWalletHolder(badProvider, { fetchImpl: holderMockFetch }), /bad-wallet-signature/);

  // Game frame validation
  assert.equal(Proto.validateFrame({ kind: "game", game: "cannon", score: 1500, holder: true, wallet: auth.wallets.solana.address }).ok, true);
  assert.equal(Proto.validateFrame({ kind: "game", game: "unknown", score: 100 }).ok, false);
  assert.equal(Proto.validateFrame({ kind: "game", game: "sweep", score: -5 }).ok, false);
});

test("New Year's 2027 world clock, #confetti-street tally, Confetti research deck, and Vault game gate work cleanly", async () => {
  const world = JSON.parse(await readFile(new URL("../public/2027/world.json", import.meta.url), "utf8"));
  const before = ConfettiGate.worldMidnightStatus(world, Date.parse("2026-12-31T09:00:00Z"));
  assert.equal(before.beforeFirst, true);
  assert.equal(before.next.places[0], "kiritimati");

  const midday = ConfettiGate.worldMidnightStatus(world, Date.parse("2026-12-31T18:45:00Z"));
  assert.ok(midday.pctIn2027 > 50 && midday.pctIn2027 < 55);
  assert.equal(midday.next.places[0], "karachi");

  const after = ConfettiGate.worldMidnightStatus(world, Date.parse("2027-01-01T12:00:00Z"));
  assert.equal(after.allIn2027, true);
  assert.equal(after.pctIn2027, 100);

  // #confetti-street tally parser
  const tally = Bridges.tallyConfettiStreet([
    { id: "m1", from: { kind: "human" }, body: "confetti: 120\nhttps://officenoun.xyz/confetti/" },
    { id: "m2", from: { kind: "agent" }, body: "confetti: 999" }, // agents ignored like tally.js
    { id: "m3", from: { kind: "human" }, body: "confetti: 55" },
  ]);
  assert.deepEqual(tally, { sum: 175, who: 2 });

  // Research deck integrity (including verified Milan 1875 Enrico Mangili attribution)
  assert.equal(ConfettiGate.CONFETTI_RESEARCH.length, 12);
  const milan = ConfettiGate.CONFETTI_RESEARCH.find((r) => r.id === "milan-1875");
  assert.match(milan.fact, /Enrico Mangili/);
  assert.doesNotMatch(milan.fact, /Fenderl/i);
  for (const item of ConfettiGate.CONFETTI_RESEARCH) {
    assert.ok(item.title && item.fact && item.question && item.options.length === 3);
    assert.ok(item.answer >= 0 && item.answer < item.options.length);
  }

  // Magic fragment routes for New Year's board & Arcade games
  assert.deepEqual(Magic.parseMagicHash("#nye"), { kind: "surface", surface: "nye" });
  assert.deepEqual(Magic.parseMagicHash("#games"), { kind: "surface", surface: "arcade" });
  assert.deepEqual(Magic.parseMagicHash("#game=cannon"), { kind: "game", game: "cannon" });

  // Arcade engine blocks Vault games unless CONFETTI holder verified, and cleanly detaches keyboard listeners
  const prevDoc = globalThis.document;
  const prevWin = globalThis.window;
  let added = 0;
  let removed = 0;
  globalThis.window = {
    addEventListener: () => { added++; },
    removeEventListener: () => { removed++; },
  };
  globalThis.document = {
    createElement: () => ({
      className: "", textContent: "", children: [], style: {}, dataset: {},
      append(...n) { this.children.push(...n); },
      setAttribute() {}, addEventListener() {}, removeEventListener() {}, querySelectorAll: () => [],
      getContext: () => ({ fillStyle: "", strokeStyle: "", lineWidth: 1, font: "", textAlign: "", fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {}, stroke() {}, fillText() {}, save() {}, restore() {}, translate() {}, rotate() {} }),
    }),
  };
  try {
    const { createArcadeEngine } = await import("../public/cast/confetti-games.js");
    const stage = { textContent: "", children: [], append(...n) { this.children.push(...n); } };
    let unlocked = false;
    const engine = createArcadeEngine(stage, { isHolderVerified: () => unlocked });
    assert.equal(engine.launch("cannon").ok, false);
    assert.equal(engine.launch("crew-shift").ok, false);
    assert.equal(engine.launch("sweep").ok, true);
    engine.stop();
    assert.equal(engine.launch("midnights").ok, true);
    engine.stop();

    unlocked = true;
    assert.equal(engine.launch("cannon").ok, true);
    engine.stop();
    assert.equal(engine.launch("crew-shift").ok, true);
    engine.stop();
    assert.ok(added > 0 && added === removed, `expected all window listeners detached (${added} added vs ${removed} removed)`);
  } finally {
    globalThis.document = prevDoc;
    globalThis.window = prevWin;
  }
});
