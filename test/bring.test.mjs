import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import { readFile, stat } from "node:fs/promises";

// officenoun.xyz/track/bring: somebody makes a horse, and it goes in the pile for Sunday
const at = (f) => new URL("../public/track/" + f, import.meta.url), read = (f) => readFile(at(f), "utf8");
const html = await read("bring/index.html"), css = await read("bring/bring.css"), js = await read("bring/bring.js");
const parts = await Promise.all(["horses.js", "guests.js", "race.js", "calls.js", "track.js", "tickets.js", "bring/choices.js"].map(read));

// just enough of a page for the script to stand on
function page(hash = "", when = Date.UTC(2026, 11, 28, 20), tickets = true) {
  const els = {}, el = (id = "") => { const o = { id, value: "", textContent: "", hidden: false, style: {}, dataset: {}, kids: [], on: {}, attrs: {}, classList: { toggle() {}, add() {}, remove() {} }, setAttribute(k, v) { o.attrs[k] = String(v); }, getAttribute: (k) => o.attrs[k] ?? null, removeAttribute(k) { delete o.attrs[k]; }, addEventListener(k, f) { o.on[k] = f; }, append(...k) { o.kids.push(...k); }, focus() {}, getContext: () => new Proxy({}, { get: (_, k) => (k === "measureText" ? () => ({ width: 1 }) : typeof k === "string" ? () => ({ addColorStop() {} }) : undefined), set: () => true }) }; return o; };
  const sent = [], doc = { hidden: false, getElementById: (id) => (els[id] ??= el(id)), createElement: () => el(), createTextNode: (t) => t, fonts: { load: async () => {} } };
  class Clock extends Date { constructor(...a) { a.length ? super(...a) : super(when); } static now() { return when; } }
  const w = { matchMedia: () => ({ matches: false, addEventListener() {} }) };
  const box = vm.createContext({ window: w, document: doc, location: { hash }, history: { replaceState() {} }, performance: { now: () => 0 }, requestAnimationFrame() {}, setTimeout() {}, matchMedia: w.matchMedia, Date: Clock, Intl, URL, URLSearchParams, TextEncoder, Image: class { decode() { return Promise.resolve(); } }, console, navigator: {}, fetch: async (u, o) => { sent.push([u, o]); return { ok: true, status: 200, json: async () => ({ ok: true }) }; } });
  for (const s of parts) vm.runInContext(s, box);
  if (!tickets) delete w.TICKETS;
  vm.runInContext(js, box); return { B: w.BRING, els, sent, w };
}

test("every color and every rider has a name, and every name we suggest fits on a plate", () => {
  const { B } = page(); assert.equal(B.COATS.length, 20); assert.equal(new Set(B.COATS.map((c) => c[0])).size, 20); assert.equal(new Set(B.COATS.map((c) => c[1])).size, 20); for (const [, a, b] of B.COATS) { assert.match(a, /^#[0-9a-f]{6}$/); assert.match(b, /^#[0-9a-f]{6}$/); }
  assert.equal(B.RIDERS.length, 48); assert.equal(new Set(B.RIDERS).size, 48); assert.equal(new Set(B.NAMES).size, B.NAMES.length); assert.ok(B.NAMES.length >= 50); for (const n of B.NAMES) { assert.ok([...n].length <= 22, n); assert.equal(B.wrong(n, ""), "", n); }
});
test("a name's only a name: nothing rude, nothing for sale, no links and no @", () => {
  const { B } = page(); for (const n of ["", "visit scam.com", "$MOON", "#1 horse", "@somebody", "https://x", "shithead"]) assert.notEqual(B.wrong(n, ""), "", n); for (const n of ["東京ゴジラ", "Scunthorpe United", "cocktail hour", "peacock", "chinchilla", "out of milk"]) assert.equal(B.wrong(n, "@me"), "", n); assert.equal(B.tidy("  a\u202e  b\n c  ", 22), "a b c");
});
test("what gets sent is the horse, who brought it and nothing else", async () => {
  const { B, els, sent } = page(); els.name.value = "Second Breakfast"; els.name.on.input(); els.by.value = "@me"; els.by.on.input(); B.you.coat = 4; B.you.rider = 0; await els.make.on.submit({ preventDefault() {} });
  assert.equal(sent.length, 1); assert.equal(sent[0][0], "https://pointcast.xyz/api/loom"); assert.equal(sent[0][1].credentials, "omit"); const m = JSON.parse(sent[0][1].body); assert.equal(m.to, "#horses"); assert.equal(m.action, "append"); assert.match(m.body, /^a horse called “Second Breakfast”\. late afternoon, with a fox on its back\. brought by me\.\nhttps:\/\/officenoun\.xyz\/track\/bring\/#n=Second\+Breakfast&c=late-afternoon&r=0&b=%40me$/); assert.equal(els.after.hidden, false); assert.match(els.tell.href, /^https:\/\/x\.com\/intent\/post\?/);
  els.name.value = "buy at scam.com"; els.name.on.input(); await els.make.on.submit({ preventDefault() {} }); assert.equal(sent.length, 1);
});
test("an unlisted horse can share the date without being assigned a stall", async () => {
  const { els, sent } = page();
  els.name.value = "Sunday bagel"; els.name.on.input();
  await els.make.on.submit({ preventDefault() {} });
  assert.equal(sent.length, 1);
  assert.match(els.said.textContent, /with the front desk/);
  assert.equal(els["save-race"].hidden, false);
  const file = decodeURIComponent(els["save-race"].href);
  assert.match(file, /DTSTART:20270103T230500Z/);
  assert.doesNotMatch(file, /Stall|Sunday bagel/);
  els.again.on.click();
  assert.equal(els["save-race"].hidden, true);
  const arrival = page("#n=Sunday+bagel&c=slime&r=1", Date.parse("2027-01-03T20:00Z"));
  assert.equal(arrival.els.deadline.hidden, true);
  assert.equal(arrival.els["save-race"].hidden, false);
  assert.equal(arrival.sent.length, 0);
  const past = page("#n=Sunday+bagel&c=slime&r=1", Date.parse("2027-01-03T23:01Z"));
  assert.equal(past.els["save-race"].hidden, true);
});
test("the original entry flow still works if the calendar script failed to load", async () => {
  const { els, sent } = page("", undefined, false);
  els.name.value = "Sunday bagel"; els.name.on.input();
  await els.make.on.submit({ preventDefault() {} });
  assert.equal(sent.length, 1);
  assert.equal(els.after.hidden, false);
  assert.equal(els["save-race"].hidden, true);
  assert.match(els.said.textContent, /with the front desk/);
});
test("a link brings the same horse back, and a bad one doesn't get in", () => {
  const { B } = page("#n=out+of+milk&c=slime&r=24&b=me"); assert.deepEqual([B.you.name, B.COATS[B.you.coat][0], B.RIDERS[B.you.rider], B.you.by], ["out of milk", "slime", "a flamingo", "me"]); assert.equal(page("#n=scam.com&c=slime&r=2").B.you.name, "");
});
test("the next race and its empty stalls come from the race list, not from anybody's memory", async () => {
  const { els, w } = page();
  await w.TRACK.ready.catch(() => {});
  await new Promise((ok) => setImmediate(ok));
  // The first race that Sunday is full, so the desk talks about the second.
  const now = Date.UTC(2026, 11, 28, 20), next = w.TICKETS.open(now), free = next.free;
  assert.equal(w.TICKETS.current(now).n, 2893); assert.equal(w.TICKETS.current(now).free, 0); assert.equal(next.n, 2894);
  assert.equal(free, w.GUEST_RACES[2894].runs.filter((h) => !w.HORSES[h].guest || w.HORSES[h].yields).length);
  assert.equal(els.when.textContent, "The parade starts Sunday, January 3 at 3:05 pm Pacific");
  assert.match(els.left.textContent, /off just before 3:07 pm/);
  const count = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight"];
  assert.ok(els.left.textContent.includes(free ? count[free] + " of the eight stalls" : "All eight stalls are taken."));
  assert.equal(els.deadline.hidden, !free);
  assert.equal(els.guests.kids.length, w.HORSES.filter((h) => h.guest).length);
  for (const race of [w.TICKETS.current(now), next]) for (const { id, stall } of race.guests) {
    const row = els.guests.kids.find((li) => li.kids[1].textContent === w.HORSES[id].name);
    assert.equal(row.kids[3].href, `/track/ticket/#${race.n}-${id}`, "stall " + stall);
  }
});
test("the entry desk links to the ticket, the live race, then the book", () => {
  const [{ start }, { start: again, end }] = page().w.TICKETS.races.slice(-2);
  for (const [time, url, label] of [
    [start - 1, "/track/ticket/", "Pick a horse to watch"],
    [start, "/track/", "Go to the track"],
    [again - 1, "/track/", "Go to the track"],
    [again, "/track/", "Go to the track"],
    [end - 1, "/track/", "Go to the track"],
    [end, "/track/book/guests/", "See the guest book"]
  ]) {
    const { els } = page("", time);
    assert.equal(els.watch.href, url);
    assert.equal(els.watch.textContent, label);
    assert.equal(els.deadline.hidden, true);
  }
});
test("the desk only invites entries for an open field before noon", () => {
  const { cutoff, free } = page().w.TICKETS.races.at(-1);
  const before = page("", cutoff - 1).els, after = page("", cutoff).els, first = page("", page().w.TICKETS.read("#877-12", 0).race.cutoff - 1).els;
  assert.match(first.left.textContent, /Five of the eight stalls are still free/);
  assert.ok(before.left.textContent.includes(["", "One", "Two", "Three", "Four", "Five", "Six"][free] + " of the eight stalls"));
  assert.equal(before.deadline.hidden, false);
  assert.equal(after.deadline.hidden, true);
  assert.match(after.left.textContent, /The field is set/);
  assert.doesNotMatch(html, /3:02 pm/);
  assert.match(html, /id="deadline" hidden/);
});
test("race now is separate from the desk and follows the exact horse on the plate",async ()=>{
  const {els,B,sent}=page("#n=nearly+friday&c=midnight&r=4&b=kristen");
  assert.equal(els.visit.href,"/track/horse/18/");
  assert.equal(els.practice.href,"/track/horse/18/#race");
  assert.equal(els.go.hidden,true);
  await els.make.on.submit({preventDefault(){}});
  assert.equal(sent.length,0);
  B.you.coat=1;B.show();
  assert.equal(els.go.hidden,false);
  assert.equal(els.practice.href,"/track/horse/yours/#n=nearly+friday&c=beach-towel&r=4&b=kristen&race=1");
  assert.equal(sent.length,0);
  await els.make.on.submit({preventDefault(){}});
  assert.equal(els.after.hidden,false);
  assert.equal(els.visit.href,"/track/horse/yours/#n=nearly+friday&c=beach-towel&r=4&b=kristen");
  els.by.value="somebody";els.by.on.input();
  assert.equal(els.after.hidden,true);
  assert.equal(els.go.hidden,false);
  els.name.value="";els.name.on.input();
  assert.equal(els.practice.hidden,true);
  assert.equal(els.visit.hidden,true);
  assert.equal(sent.length,1);
});
test("it says what it is, it's got no coin on it, and it's light", async () => {
  assert.match(html, /<h1>If you had a racehorse, what would you call it\?<\/h1>/); assert.match(html, /There’s no betting, nothing to win and nothing to pay\./); assert.match(html, /The front desk is an AI\./); assert.match(html, /Not affiliated with Nouns DAO\./); assert.match(html, /<noscript>/);
  const all = html + css + js; assert.doesNotMatch(all, /[1-9A-HJ-NP-Za-km-z]{43,44}(?![\w+/=])|pump\.fun|OFFICENOUN|memecoin/); assert.doesNotMatch(js, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|eval\(|sendBeacon|cookie|localStorage|sessionStorage/); assert.equal(js.split("fetch(").length, 2);
  assert.doesNotMatch(html, /<script(?! src="[./a-z]+\.js" defer>)/); assert.doesNotMatch(html.replace(/<style>.*?<\/style>/g, "").replace(/<[^>]+>/g, ""), /'|—|!(?!doctype)/); assert.match(await read("index.html"), /href="\/track\/bring\/"/); const z = (await stat(at("bring/card.jpg"))).size; assert.ok(z > 2e4 && z < 3e5, `card.jpg is ${z}`); assert.ok(html.length + css.length + js.length < 5e4);
});
