import test from "node:test";
import vm from "node:vm";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as Badge from "../public/open/copied/badge.js";
import { jobs, suggestedJob, deskPath, restorePath } from "../public/open/arrival.js";
import { deskName, openPicture, sealPicture, rememberBadge } from "../public/open/backup.js";
import { readTune } from "../public/kit/passport/knock.js";
import "../public/kit/doors-vouch.js";

const K = globalThis.TownKeepsake, V = globalThis.TownVouch;
const png = Uint8Array.from(Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=", "base64"));
const phrase = "sample words here for testing";
const file = name => readFile(new URL("../public/" + name, import.meta.url), "utf8");
const badge = async name => ({ ...await Badge.make(), name, days: [], on: [] });

test("a shared picture remains clean and the private copy signs a real office note as the original badge", async () => {
  const person = await badge("zora"), start = png.slice();
  const copy = await sealPicture(png, person, phrase);
  assert.deepEqual(png, start);
  assert.equal(K.inspect(png), null);
  assert.equal(K.inspect(copy).address, person.address);
  assert.equal(Buffer.from(copy).includes(Buffer.from(person.seed)), false);
  assert.equal(Buffer.from(copy).includes(phrase), false);
  await assert.rejects(openPicture(copy, "different sample words"), /wrong-pass/);
  const back = await openPicture(copy, phrase);
  assert.equal(back.address, person.address);
  assert.equal(back.name, person.name);
  assert.equal(back.keys.privateKey.extractable, false);
  const now = Date.now(), room = "#open-office";
  const note = { id: "visit", from: { name: back.name, address: person.address },
    at: new Date(now).toISOString(), body: await Badge.sign(back.keys, room, back.name, "!in writing", now) };
  assert.equal((await Badge.proofs([note], room)).get("visit"), person.address);
  await assert.rejects(rememberBadge(back), /storage-unavailable/); // no browser storage in Node
});

test("bad labels, mismatched keys, broken pictures and ambiguous metadata are refused", async () => {
  assert.equal(deskName("desk 7"), "");
  assert.equal(deskName("a much longer name"), "");
  const a = await badge("ari"), b = await badge("lee");
  await assert.rejects(sealPicture(png, a, "    short    "), /short/);
  await assert.rejects(sealPicture(png, { ...a, seed: b.seed }, phrase), /no-badge/);
  await assert.rejects(openPicture(await K.embed(png, { ...a, seed: b.seed }, phrase), phrase), /bad-keepsake/);
  await assert.rejects(openPicture(await K.embed(png, { ...a, name: "desk 7" }, phrase), phrase), /bad-name/);
  const copy = await sealPicture(png, a, phrase);
  const broken = copy.slice();
  broken[28] ^= 1;
  const first = Buffer.from(copy).indexOf("tEXt") - 4;
  const twice = new Uint8Array([...copy.slice(0, -12), ...copy.slice(first)]);
  for (const bad of [png, broken, twice, copy.slice(0, -1), new Uint8Array(K.MAX_BYTES + 1)]) {
    await assert.rejects(openPicture(bad, phrase));
  }
});

test("invitations bind both badges to one origin, room, and a time window with an exclusive end", async () => {
  const host = await badge("pat"), guest = await badge("jules");
  const scope = { nowSec: 1000, site: "officenoun.xyz", room: "/open" };
  const pass = await V.createDoorPass(host, scope);
  const link = V.encodeDoorPass(pass);
  const decoded = V.decodeDoorPass("#door=" + link);
  assert.deepEqual(decoded, pass);
  assert.equal(V.decodeDoorPass(V.encodeDoorPass({ ...pass, extra: "x" })), null);
  assert.equal(V.decodeDoorPass("a".repeat(1700)), null);
  assert.equal(await V.verifyDoorPass(decoded, scope), true);
  const offer = await V.createDoorPass(host, { ...scope, job: "one email" });
  const shared = await V.claimDoorPass(offer, guest, scope);
  assert.equal((await V.verifyDoorPassClaim(shared, scope)).job, "one email");
  assert.equal(await V.verifyDoorPass({ ...offer, job: "taxes" }, scope), false);
  assert.equal(await V.verifyDoorPass({ ...pass, job: "taxes" }, scope), false);
  assert.equal(await V.verifyDoorPassClaim({ ...shared, job: undefined }, scope), null);
  assert.equal(await V.verifyDoorPass({ ...pass, hostName: "new" }, scope), false);
  await assert.rejects(V.claimDoorPass(pass, host, scope), /self-vouch/);
  const claim = await V.claimDoorPass(pass, guest, scope);
  assert.equal((await V.verifyDoorPassClaim(claim, scope)).guest, guest.address);
  assert.equal(await V.verifyDoorPassClaim({ ...claim, guestName: "other" }, scope), null);
  for (const change of [{ nowSec: 999 }, { nowSec: 1120 }, { site: "elsewhere.example" }, { room: "/other" }]) {
    const wrong = { ...scope, ...change };
    assert.equal(await V.verifyDoorPass(pass, wrong), false);
    await assert.rejects(V.claimDoorPass(pass, guest, wrong));
    assert.equal(await V.verifyDoorPassClaim(claim, wrong), null);
  }
});

test("a prepared desk accepts exactly one listed job and the tune cannot hold a badge", async () => {
  const doc = JSON.parse(await file("open/desk.json"));
  assert.deepEqual(doc.jobs, jobs);
  for (const job of jobs) {
    const u = new URL(deskPath(job), "https://officenoun.xyz");
    assert.equal(u.href, doc.template.replace("{job}", encodeURIComponent(job)));
    assert.equal(suggestedJob(u.hash), job);
    assert.equal(restorePath(job), "/kit/passport/#restore=" + encodeURIComponent(job));
  }
  for (const hash of ["#desk=writing&name=pat", "#desk=writing&desk=code", "#desk=notes", "#desk=%", "#desk=//example.org", "", null]) {
    assert.equal(suggestedJob(hash), "");
  }
  assert.throws(() => deskPath("new job"), /unknown-job/);
  assert.deepEqual(readTune('{"job":"writing","notes":"1134","name":"pat"}'), { job: "writing", notes: "1134" });
  for (const raw of ['{"job":"code","notes":"0123"}', '{"job":"private","notes":"1234"}', "{}", "bad"]) assert.equal(readTune(raw), null);
});

test("the public desk keeps presence manual and provides only local sign-in", async () => {
  const page = await file("kit/passport/index.html");
  const manifest = JSON.parse(await file("kit/passport/town.json"));
  assert.equal(manifest.auth.mode, "local");
  assert.deepEqual(manifest.redirect_uris, []);
  assert.equal(manifest.presence.opt_in, true);
  assert.match(page, /data-town-presence data-manual/);
  assert.doesNotMatch(page, /data-issuer|data-check-session|<script(?![^>]*\bsrc=)|<script[^>]+src="https?:/);
  for (const script of ["open/me.js", "kit/passport.js", "kit/passport/demo.js", "open/backup.js", "kit/passport/invites.js"]) {
    assert.doesNotMatch(await file(script), /credentials\.create|innerHTML|insertAdjacentHTML|\beval\(/);
  }
});

/* Two module instances use the same records, without broadcast or storage events. */
function badgeStorage(rows, storage) {
  return {
    localStorage: {
      getItem: k => storage.get(k) ?? null,
      setItem: (k, value) => storage.set(k, String(value)),
      removeItem: k => storage.delete(k),
    },
    indexedDB: {
      open() {
        const req = {};
        queueMicrotask(() => {
          req.result = {
            objectStoreNames: { contains: () => true },
            transaction() {
              let read;
              const tx = {
                objectStore: () => ({
                  getAll: () => read = { result: structuredClone([...rows.values()]) },
                  get: k => read = { result: structuredClone(rows.get(k)) },
                  getKey: k => read = { result: rows.has(k) ? k : undefined },
                  put: v => { rows.set(v.address, structuredClone(v)); return { result: v.address }; },
                  delete: k => { rows.delete(k); return {}; },
                }),
              };
              queueMicrotask(() => { read?.onsuccess?.(); tx.oncomplete(); });
              return tx;
            },
          };
          req.onsuccess();
        });
        return req;
      },
    },
  };
}

function installDrawer(t) {
  const storage = new Map(), rows = new Map();
  for (const [key, value] of Object.entries(badgeStorage(rows, storage))) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => { if (old) Object.defineProperty(globalThis, key, old); else delete globalThis[key]; });
  }
  return { storage, rows };
}

test("PointCast shortcuts require a choice, cannot replace another badge, and stay out of copies and stale writes", async t => {
  const { storage, rows } = installDrawer(t);
  const desk = await import("../public/open/me.js?pointcast-desk");
  const passport = await import("../public/open/me.js?pointcast-passport");
  const shortcut = "a".repeat(64), other = "b".repeat(64);
  const first = await desk.rememberBadge(await badge("lee"));
  const second = await desk.rememberBadge(await badge("lee"));
  const stale = (await desk.everybody()).find(p => p.address === first.address);
  assert.equal(stale.pointcast, undefined);
  const chosen = (await passport.everybody()).find(p => p.address === first.address);
  const linked = await passport.rememberBadge(chosen, {pointcast: shortcut});
  assert.equal(linked.pointcast, shortcut);
  assert.deepEqual(JSON.parse(storage.get("officenoun.me")), {name: "lee"});
  await assert.rejects(desk.rememberBadge(second, {pointcast: shortcut}), /badge-changed/);
  await assert.rejects(passport.rememberBadge(linked, {pointcast: other}), /badge-changed/);
  await assert.rejects(passport.rememberBadge(linked, {pointcast: "pc_raw"}), /invalid-shortcut/);
  await assert.rejects(desk.rememberBadge(stale, {pointcast: ""}), /badge-changed/);
  assert.equal(rows.get(second.address).pointcast, undefined);
  stale.days = ["2026-12-21"];
  assert.equal(await desk.keep(stale), true);
  assert.equal(rows.get(first.address).pointcast, shortcut);
  const copy = await openPicture(await sealPicture(png, linked, phrase), phrase);
  assert.equal(copy.pointcast, undefined);
  assert.equal((await passport.rememberBadge(copy)).pointcast, shortcut);
  const preview = (await desk.everybody()).find(p => p.pointcast === shortcut);
  assert.equal(preview.address, first.address);
  assert.equal(await passport.forgetPointCast(linked), true);
  assert.equal(await passport.forgetPointCast(linked), false);
  assert.deepEqual(rows.get(first.address).days, stale.days);
  await assert.rejects(desk.rememberBadge(preview, {pointcast: ""}), /badge-changed/);
  assert.equal(await desk.keep(preview), true);
  assert.equal((await desk.rememberBadge(preview)).pointcast, undefined);
  assert.equal(rows.get(first.address).pointcast, undefined);
  const next = await desk.rememberBadge(second, {pointcast: shortcut});
  assert.equal(await desk.forget(next), true);
  await assert.rejects(desk.rememberBadge(next, {pointcast: shortcut}), /badge-removed/);
  assert.equal((await desk.everybody()).some(p => p.pointcast), false);
});

test("an old tab cannot bring back a removed badge by saving or choosing it", async t => {
  const { storage, rows } = installDrawer(t);
  const desk = await import("../public/open/me.js?desk");
  const passport = await import("../public/open/me.js?passport");
  const first = await passport.rememberBadge(await badge("lee"));
  const second = await passport.rememberBadge(await badge("lee"));
  const stale = (await desk.everybody()).find(p => p.address === first.address);
  assert.equal(await desk.stillHere(stale), true);
  assert.equal(await desk.keep(stale), true);
  assert.equal(await passport.forget(first), true);
  assert.equal(await desk.stillHere(stale), false);
  assert.equal(await desk.keep(stale), false);
  assert.equal(await desk.forget(stale), false);
  await assert.rejects(desk.rememberBadge(stale), /badge-removed/);
  assert.equal(storage.has("officenoun.me"), false);
  assert.deepEqual([...rows.keys()], [second.address]);
  // A deliberate restore with the original private picture is still possible.
  const picture = await sealPicture(png, first, phrase);
  const back = await desk.rememberBadge(await openPicture(picture, phrase));
  assert.equal(back.address, first.address);
  assert.equal(rows.size, 2);
  assert.equal(await passport.forget(back), true);
  assert.equal(await desk.keep(back), false);
  assert.equal(await passport.keep(second), true);
  assert.deepEqual([...rows.keys()], [second.address]);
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
    ...badgeStorage(rows, storage),
    addEventListener: target.addEventListener.bind(target),
    dispatchEvent: target.dispatchEvent.bind(target),
    fetch: async () => new Response("{}", { status: 401 }),
  };
  sandbox.window = sandbox;
  vm.runInNewContext(code, sandbox);
  const P = sandbox.TownPassport;
  await assert.rejects(P.checkSession("https://other.example/session"), /bad-endpoint/);
  await assert.rejects(P.signIn("https://issuer.example", {
    startEndpoint: "//other.example/start", fedcm: false,
  }), /bad-endpoint/);

  // Wire compatibility with the office signing code
  const seed = crypto.getRandomValues(new Uint8Array(32));
  const fromKit = await P.makeBadge(seed);
  const fromBadge = await Badge.make(seed);
  assert.equal(fromKit.address, fromBadge.address);
  assert.equal(await P.pass(fromKit.address, "x", "mhoydich"), await Badge.pass(fromBadge.address, "x", "mhoydich"));

  // Passkey binary packing matches /open/me.js
  const packed = Uint8Array.from([...seed, ...new TextEncoder().encode("mike")]);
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

  // A connected wallet may be displayed but is never treated as a verified proof.
  target.dispatchEvent(new CustomEvent("tezosdoor:connect", { detail: { address: "tz1UWibBbQXvuSkThsLUGAaL4R5j7X3PSCKj" } }));
  const afterWallet = P.get();
  assert.equal(afterWallet.level, "L1");
  assert.equal(afterWallet.wallets.tezos, "tz1UWibBbQXvuSkThsLUGAaL4R5j7X3PSCKj");
  assert.equal(afterWallet.proofs.length, 0);

  // The standalone kit must also refuse stale writes and challenge signatures.
  rows.get(snap.badge.address).pointcast = "a".repeat(64);
  assert.equal((await P.saveName("sam")).badge.address, snap.badge.address);
  assert.equal(rows.get(snap.badge.address).pointcast, "a".repeat(64));
  assert.equal(JSON.stringify(P.get()).includes("a".repeat(64)), false);
  delete rows.get(snap.badge.address).pointcast;
  await P.saveName("sam");
  assert.equal(rows.get(snap.badge.address).pointcast, undefined);
  rows.clear(); storage.clear();
  await assert.rejects(P.saveName("pat"), /badge-removed/);
  assert.equal(rows.size, 0);
  const again = await P.saveName("sam");
  assert.notEqual(again.badge.address, snap.badge.address);
  rows.clear(); storage.clear();
  assert.equal(await P.signPresenceFor("officenoun.xyz", "/open", "nonce-456"), null);
  assert.equal(P.get().badge, null);
});

test("public/kit/passport/ showcase page uses safe scripts and mounts both kits", async () => {
  const html = await readFile(new URL("../public/kit/passport/index.html", import.meta.url), "utf8");
  const demo = await readFile(new URL("../public/kit/passport/demo.js", import.meta.url), "utf8");
  assert.match(html, /data-town-passport/);
  assert.match(html, /data-town-presence/);
  assert.match(html, /href="\/kit\/passport\/town\.json"/);
  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)/);
  assert.doesNotMatch(demo, /innerHTML|insertAdjacentHTML|document\.write|\beval\(/);
});
