import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { CALLS, CARDS, STAYS, called, isAddress, tidy, wall } from "../public/poach/cards.js";
import { LINKS } from "../public/poach/links.js";
import { SCENES, ballAt, manAt, overNet } from "../public/poach/court.js";

const at = (f) => new URL(`../public/poach/${f}`, import.meta.url), text = (f) => readFileSync(at(f), "utf8");
const html = text("index.html"), js = ["page.js", "cards.js", "court.js", "links.js"].map(text).join("\n");

test("the page is plain, safe and has nothing for sale on it", () => {
  assert.equal(html.match(/<h1/g).length, 1); assert.doesNotMatch(html + js, /\u2014|style="|onclick|innerHTML/); assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html + text("cards.js") + text("links.js"), /\$[A-Z]{3,}|pump|\bbuy\b|\bprice\b|solana/i);
  for (const s of ["isn’t part of Nouns DAO", "Midjourney", "a nickname’s fine", "without your name", "No blowing on the ball"]) assert.ok(html.includes(s), s);
  assert.match(text("poach.css"), /overflow-x:clip/); assert.match(text("poach.css") + js, /prefers-reduced-motion/);
});

test("five cards, and every picture's there and not too heavy", () => {
  assert.deepEqual(CARDS.map((c) => c.id), SCENES.map((s) => s.id)); assert.equal(CARDS.length, 5);
  for (const c of CARDS) { for (const f of [`${c.id}.jpg`, `${c.id}-s.webp`, `court-${c.id}.webp`]) assert.ok(existsSync(at(f)), f); assert.ok(statSync(at(`court-${c.id}.webp`)).size < 3e5, c.id); assert.ok(c.say.length < 190 && c.alt.length > 60, c.id); }
  for (const f of ["share.jpg", "code.svg", "code-early.svg", "nouns.png", "icon.png", "fonts/OFL.txt"]) assert.ok(existsSync(at(f)), f);
});

test("the pickleball's legal", () => {
  for (const s of SCENES) {
    const hero = s.who.find((p) => p.hero), shots = s.shots; assert.ok(hero, s.id);
    for (const z of overNet(s)) assert.ok(z > 3, `${s.id}: the ball's only ${z.toFixed(2)} ft up at the net`);
    for (let i = 1; i < shots.length; i++) { assert.deepEqual(shots[i].a, shots[i - 1].b, `${s.id}: the ball doesn't jump`); assert.equal(shots[i].t0, shots[i - 1].t1); }
    /* a serve and a return both bounce before anybody hits them */
    shots.forEach((q, i) => { if (q.n === 1 || q.n === 2) { assert.equal(q.b[2], 0, `${s.id}: shot ${q.n} bounces`); assert.ok(!shots[i + 1].n); } });
    /* whoever takes it out of the air is behind the kitchen line, seven feet back */
    shots.forEach((q, i) => { if (q.n > 2 && i && shots[i - 1].b[2] > 0 && shots[i - 1].n) for (const p of s.who) if (p.hit.includes(q.t0)) assert.ok(Math.abs(manAt(p, q.t0)[1]) >= 7.5, `${s.id}: ${p.n} is in the kitchen`); });
    const last = shots.filter((q) => q.n).pop(); assert.ok(hero.hit.includes(last.t0), `${s.id}: the one with the card hits the last shot`); assert.ok(last.b[1] < 0 && Math.abs(last.b[0]) < 10 && last.b[1] > -22, `${s.id}: it's in`);
    assert.ok(ballAt(s, last.t0)); assert.equal(ballAt(s, 999), null);
  }
  const lazy = SCENES.find((s) => s.id === "lazy").shots.filter((q) => q.n === 5)[0]; assert.ok(lazy.b[1] > -7, "the lazy one lands in the kitchen");
});

test("names are tidied, and only real addresses go up", () => {
  assert.equal(tidy("  <b>Dave</b>  "), "bDaveb"); assert.equal(tidy("José O’Brien"), "José O’Brien"); assert.equal(tidy("https://x.com/abc"), "httpsx.comabc"); assert.ok(tidy("a".repeat(90)).length <= 18); assert.equal(tidy(null), "");
  assert.ok(isAddress(" tz1QUMmgeZiPqULEiWDzoW6nB3P58HPy5UoH ")); for (const s of ["", "tz1", "dave@example.com", "0x1234", "tz1QUMmgeZiPqULEiWDzoW6nB3P58HPy5Uo0"]) assert.ok(!isAddress(s), s);
});

test("the wall only shows people who called one", () => {
  const w = wall([{ from: { name: "Dave" }, body: called(CARDS[2]) }, { from: { name: "Collator" }, body: "Welcome to the Loom." }, { from: { name: "Ann" }, body: called(CARDS[0]) }, { from: { name: "dave" }, body: called(CARDS[4]) }, { from: { name: "x" }, body: "Mine. I called Everything." }, null]);
  assert.deepEqual(w.map((p) => [p.name, p.card.id, p.no]), [["dave", "fake", 1], ["Ann", "centerfield", 2]]); assert.deepEqual(wall(undefined), []);
});

test("people can only say court things, and only once they're on the wall", () => {
  const t = Date.parse("2027-01-02T00:10:00Z"), at = (ago) => new Date(t - ago).toISOString(), m = (name, body, ago = 1000) => ({ id: name + body, at: at(ago), from: { name }, body });
  const say = (...list) => wall(list, t).map((p) => [p.name, p.say]);
  assert.equal(CALLS.length, 8); assert.equal(new Set(CALLS).size, 8);
  assert.deepEqual(say(m("Dave", called(CARDS[3])), m("Dave", "Out."), m("dave", "One more?")), [["Dave", "One more?"]]);
  assert.deepEqual(say(m("Ann", "Out."), m("Ann", called(CARDS[0]))), [["Ann", undefined]], "you have to be on the wall first");
  assert.deepEqual(say(m("Dave", called(CARDS[3])), m("Dave", "read my blog"), m("Dave", "Out. And another thing")), [["Dave", undefined]]);
  assert.deepEqual(say(m("Dave", called(CARDS[3]), STAYS * 2), m("Dave", "Got next.", STAYS + 1)), [["Dave", undefined]], "it doesn't hang there all night");
  assert.deepEqual(wall([m("Dave", called(CARDS[3])), m("Dave", "Out."), m("Dave", called(CARDS[1]))], t).map((p) => [p.card.id, p.say, p.no]), [["simple", "Out.", 1]]);
  const bots = JSON.parse(text("calls.json")); assert.deepEqual(bots.then.say, CALLS); assert.deepEqual(bots.first.cards, CARDS.map((c) => c.name)); assert.equal(bots.first.say, called(CARDS[2]));
});

test("the links go somewhere safe", () => {
  assert.equal(new Set(LINKS.map((l) => l.url)).size, LINKS.length); for (const l of LINKS) { assert.match(l.url, /^https:\/\/[a-z0-9.-]+\//); assert.ok(l.name && l.say); }
});
