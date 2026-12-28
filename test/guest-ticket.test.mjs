import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { guestNumbers, rules } from "../scripts/form-book.mjs";

const read = (file) => readFile(new URL("../public/track/" + file, import.meta.url), "utf8");
const w = await rules();
vm.runInNewContext(await read("tickets.js"), { window: w, Intl, TextEncoder });
const cards = w.TICKETS, saved = JSON.parse(await read("ticket/numbers.json"));
const first = cards.read("#877-12", 0).race, second = cards.read("#2893-12", 0).race;

test("the ticket file is the guest subset of the published book, without any future numbers", async () => {
  const numbers = JSON.parse(await read("book/numbers.json")), totals = JSON.parse(await read("book/totals.json"));
  assert.deepEqual(saved, JSON.parse(JSON.stringify(guestNumbers(w, numbers, totals.last))));
  assert.deepEqual(guestNumbers(w, numbers, first.n - 1), {});
  assert.throws(() => guestNumbers(w, {}, first.n), /877/);
  assert.throws(() => guestNumbers(w, { 877: "bad" }, first.n), /877/);
});

test("the original tickets match all three printed finishes, even after a horse returns", () => {
  for (const [id, place, time] of [[12, "First", "1:05.77"], [13, "Second", "1:06.05"], [14, "Seventh", "1:07.07"]]) {
    const { guest } = cards.read("#877-" + id, second.end);
    assert.equal(cards.finish(saved, first, guest, first.end - 1), undefined);
    for (const now of [first.end, second.end]) {
      const finish = cards.finish(saved, first, guest, now);
      assert.equal(finish.place, place + " of eight");
      assert.equal(finish.time, time);
    }
  }
});

test("no borrowed results for a different race, number, field or horse", () => {
  const guest = first.guests[0], entry = saved[first.n];
  const changed = [...entry.runs];
  [changed[6], changed[7]] = [changed[7], changed[6]];
  for (const corrupt of [undefined, null, { ...entry, number: "bad" }, { ...entry, round: entry.round + 1 }, { ...entry, runs: changed }, { ...entry, runs: null }]) {
    assert.equal(cards.finish({ [first.n]: corrupt }, first, guest, second.end), undefined);
  }
  assert.equal(cards.finish(saved, first, { ...guest, stall: 2 }, first.end), undefined);
  const older = { [first.n]: entry };
  assert.equal(cards.finish(older, second, second.guests[0], second.end), undefined);
  assert.equal(cards.finish({ [second.n]: entry }, second, second.guests[0], second.end), undefined);
});

test("a returning horse gets its own dated ticket, then a live link, then no expired invitation", () => {
  const guest = first.guests[1];
  const before = cards.nextTicket(first.end, guest);
  assert.equal(before.href, "/track/ticket/#2893-13");
  assert.equal(before.label, "January 3 ticket ↗");
  assert.equal(before.until, second.start);
  assert.equal(cards.nextTicket(second.start - 1, guest).href, before.href);
  assert.equal(cards.nextTicket(second.start, guest).href, "/track/");
  assert.equal(cards.nextTicket(second.start, guest).until, second.end);
  assert.equal(cards.nextTicket(second.end - 1, guest).href, "/track/");
  assert.equal(cards.nextTicket(cards.races.at(-1).end, guest), undefined);
  assert.equal(cards.nextTicket(first.end, { id: 0, stall: guest.stall }), undefined);
});
