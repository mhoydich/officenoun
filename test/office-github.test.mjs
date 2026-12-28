import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as B from "../public/open/copied/badge.js";
import { HIDE, ROOM, seats } from "../public/open/copied/seats.js";
import { checkBio } from "../public/open/github-check.js";
import { validLogin, matches } from "../public/open/github.js";
import { linkTo } from "../public/open/rules.js";
import { onRequestGet as check } from "../functions/open/post.js";

const profile = { on: "github", who: "paper-clip", id: "bio" };
const owner = { login: "Paper-Clip", type: "User" };

test("profile input accepts only a single GitHub handle or profile, and responses must match", () => {
  for (const raw of ["@Paper-Clip", "  paper-clip ", "github.com/paper-clip/", "https://github.com/Paper-Clip"]) {
    assert.equal(validLogin(raw), profile.who);
  }
  for (const raw of ["", "-", "a--b", "bad!", "foo.bar", "a b", "example.com/paper-clip", "github.com/u/repo",
      "https://github.com@elsewhere.test/paper-clip", "https://github.com/u?x", "-a", "a-", "a".repeat(40), null]) {
    assert.equal(validLogin(raw), "", String(raw));
  }
  assert.equal(matches({ ok: true, ...profile }, profile.who), true);
  for (const answer of [null, {}, { ok: false }, { ok: true, ...profile, on: "x" },
    { ok: true, ...profile, who: "other" }, { ok: true, ...profile, id: "other" }]) {
    assert.equal(matches(answer, profile.who), false);
  }
  assert.equal(B.page(profile), "https://github.com/paper-clip");
});

test("a browser bio check sends only the username to GitHub with no cookies, referrer or redirects", async () => {
  const a = await B.make(), url = linkTo("", await B.pass(a.address, "github", profile.who));
  const calls = [];
  const query = (body, status = 200, headers = {}) => checkBio(profile.who, a.address, async (path, init) => {
    calls.push([path, init]);
    return Response.json(body, { status, headers });
  });
  assert.deepEqual(await query({ ...owner, bio: url }), { ok: true, ...profile });
  const [path, init] = calls[0];
  assert.equal(path, "https://api.github.com/users/paper-clip");
  assert.equal(init.credentials, "omit");
  assert.equal(init.referrerPolicy, "no-referrer");
  assert.equal(init.cache, "no-store");
  assert.equal(init.redirect, "manual");
  assert.deepEqual(init.headers, { accept: "application/json" });
  assert.equal(init.body, undefined);
  assert.equal((await query({}, 429)).why, "limited");
  assert.equal((await query({}, 403, { "x-ratelimit-remaining": "0" })).why, "limited");
  assert.equal((await query({ ...owner, bio: url }, 302, { location: "https://example.org" })).ok, false);
  for (const name of ["owner/page", "https://example.net", "@somebody", ""]) {
    const result = await checkBio(name, a.address, () => calls.push("unexpected"));
    assert.equal(result.ok, false);
  }
  assert.equal(calls.length, 4);
});

test("the checker binds the exact bio link to this account and badge without following redirects", async t => {
  const a = await B.make(), b = await B.make();
  const proof = linkTo("", await B.pass(a.address, "github", profile.who));
  assert.match(proof, /^https:\/\/officenoun\.xyz\/open\/\?me=[a-z0-9]{12}$/i);
  const lookup = async (changes = {}) => {
    const q = new URLSearchParams({ ...profile, badge: a.address, ...changes });
    const response = await check({ request: new Request("https://officenoun.pages.dev/open/post?" + q) });
    return response.json();
  };
  let data = { ...owner, bio: "hello\n" + proof }, calls = 0, status = 200;
  const mock = t.mock.method(globalThis, "fetch", async () => {
    calls++;
    return Response.json(data, { status });
  });
  assert.deepEqual(await lookup(), { ...profile, ok: true });
  const [url, init] = mock.mock.calls[0].arguments;
  assert.equal(url, "https://api.github.com/users/paper-clip");
  assert.equal(init.redirect, "manual");
  assert.equal((await lookup({ badge: b.address })).ok, false);
  for (const change of [{ login: "not-me" }, { type: "Organization" }, { bio: proof + "x" },
      { bio: "https://outside.example/next?url=" + proof }, { bio: "x".repeat(40000) + " " + proof }, { bio: null }]) {
    data = { ...owner, bio: proof, ...change };
    assert.equal((await lookup()).ok, false);
  }
  data = { ...owner, bio: proof };
  for (status of [301, 302, 307, 308, 403]) {
    const before = calls;
    assert.equal((await lookup()).why, "busy");
    assert.equal(calls, before + 1);
  }
  status = 404;
  assert.equal((await lookup()).why, "gone");
  const count = calls;
  for (const change of [{ who: "foo--bar" }, { who: "other/name" }, { id: "not-a-gist" }, { badge: "" }])
    assert.equal((await lookup(change)).ok, false);
  assert.equal(calls, count);
  status = 200;
  const id = "a".repeat(32);
  data = { id, public: true, owner, files: { "link.txt": { content: proof } } };
  assert.deepEqual(await lookup({ id }), { ...profile, id, ok: true });
  assert.equal(mock.mock.calls.at(-1).arguments[0], "https://api.github.com/gists/" + id);
  data.owner = { ...owner, login: "someone-else" };
  assert.equal((await lookup({ id })).ok, false);
  data.owner = owner;
  data.public = false;
  assert.equal((await lookup({ id })).ok, false);
});

test("the room reads a GitHub bio alongside two signed posts, never from unsigned notes", async () => {
  const p = await B.make(), t = Date.now();
  const profiles = [{ on: "x", who: "paperclip", id: "2140000000000000001" },
    { on: "bluesky", who: "paperclip.bsky.social", id: "3n5lzkxux722e" }, profile];
  const body = ["in writing", ...profiles.map(B.claim)].join("\n");
  assert.deepEqual(B.claims(body), profiles);
  assert.deepEqual(B.claims("in writing\ni'm ../malformed on github, public bio"), []);
  const list = async note => {
    const messages = [{ id: "in", seq: 1, from: { name: "ana", kind: "human", address: p.address },
      body: note, at: new Date(t).toISOString() }];
    return seats(messages, t / 1000 + 1, HIDE, await B.proofs(messages, ROOM));
  };
  assert.deepEqual((await list(await B.sign(p.keys, ROOM, "ana", body, t)))[0].on, profiles);
  assert.equal((await list(body))[0].on?.length || 0, 0);
  const [plain] = await list(await B.sign(p.keys, ROOM, "ana", "in writing", t));
  assert.equal(plain.badge, p.address);
  assert.equal(plain.on, undefined);
});

test("sit, share, hide and share again within one minute are distinct from replaying a note", async () => {
  const p = await B.make(), t = Math.floor(Date.now() / 60000) * 60000;
  const notes = [], from = { name: "ana", kind: "human", address: p.address };
  for (const show of [false, true, false, true, false]) {
    const seq = notes.length + 1;
    const move = B.deskUpdate("in writing" + (show ? "\n" + B.claim(profile) : ""));
    const body = await B.sign(p.keys, ROOM, from.name, move, t);
    notes.push({ id: "note-" + seq, seq, from, body, at: new Date(t + seq).toISOString() });
    const proofs = await B.proofs(notes, ROOM);
    assert.equal(proofs.size, seq);
    const [person] = seats(notes, t / 1000 + 1, HIDE, proofs);
    assert.equal(person.badge, p.address);
    assert.deepEqual(person.on, show ? [profile] : undefined);
  }
  notes.push({ ...notes[1], id: "replay", seq: 6, at: new Date(t + 6).toISOString() });
  const proofs = await B.proofs(notes, ROOM);
  assert.equal(proofs.has("replay"), false);
  assert.equal(seats(notes, t / 1000 + 1, HIDE, proofs).some(p => p.on), false);
});

test("the profile module keeps check and share separate, with no account or browser storage access", async () => {
  const source = await readFile(new URL("../public/open/github.js", import.meta.url), "utf8");
  const html = await readFile(new URL("../public/open/index.html", import.meta.url), "utf8");
  assert.doesNotMatch(source, /innerHTML|insertAdjacentHTML|document\.write|localStorage|indexedDB|cookie|fetch\(/);
  for (const id of [...source.matchAll(/\$\("([\w-]+)"\)/g)].map(m => m[1]))
    assert.ok(html.includes('id="' + id + '"'), id);
  assert.match(html, /id="gh-show">show on this visit/);
  assert.match(html, /the note stays public/i);
});
