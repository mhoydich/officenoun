import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

// data/replies.json is what PointCast's X desk sends from @officenoun, one at a time.
// Merging a line here is the approval, so the line has to be right before it's merged.
const q = JSON.parse(await readFile(new URL("../data/replies.json", import.meta.url), "utf8"));
const stop = JSON.parse(await readFile(new URL("../data/replies-stop.json", import.meta.url), "utf8"));
const plain = (t) => t.normalize("NFKC").replaceAll("。", ".");

test("every reply answers one post, once", () => {
  assert.equal(typeof q.paused, "boolean");
  assert.equal(new Set(q.items.map((r) => r.id)).size, q.items.length, "an id is used twice");
  assert.equal(new Set(q.items.map((r) => r.to ?? "after " + r.after)).size, q.items.length, "a post is answered twice");
  assert.equal(new Set(q.items.map((r) => r.text)).size, q.items.length, "the same words twice");
  for (const r of q.items) {
    assert.match(r.id, /^[a-zA-Z0-9._:-]{1,80}$/);
    /* a longer answer: its next part goes under the part before it, and only that */
    if (r.after) { const first = q.items.find((x) => x.id === r.after); assert.ok(first && r.after !== r.id && r.to === undefined && first.who === r.who, r.id + " has nothing to go after"); } else assert.match(r.to, /^\d{15,19}$/, r.id);
    assert.match(r.who, /^[A-Za-z0-9_]{1,15}$/, r.id);
  }
});

test("replies fit, carry a picture with words for it, and have no links or wallet addresses", () => {
  for (const r of q.items) {
    // x counts every link as 23, however short it is, and the sender won't send one that's over
    const links = r.text.match(/\b(?:[a-z0-9-]+\.)+(?:com|org|net|xyz|dev|art|page)\b(?:\/\S*)?/gi) ?? [];
    const wide = [...r.text].reduce((n, c) => n + (c.codePointAt(0) > 4351 && !/[\u2000-\u200d\u2010-\u201f\u2032-\u2037]/.test(c) ? 2 : 1), 0) + links.reduce((n, l) => n + Math.max(0, 23 - l.length), 0);
    assert.ok(wide <= 280, `${r.id} is ${wide}`);
    assert.match(r.picture, /^https:\/\/(live\.officenoun\.pages\.dev|officenoun\.xyz)\/[\w./-]+\.(png|jpe?g|gif)$/, r.id);
    assert.ok(r.alt && r.alt.length <= 1000, r.id);
    if (!r.allow_link) assert.doesNotMatch(plain(r.text), /:\/\/|\bwww\.|[\p{L}\p{N}-]\.\p{L}{2,}/u, `${r.id} has something shaped like a link`);
    assert.doesNotMatch(r.text, /\b[1-9A-HJ-NP-Za-km-z]{32,}\b/, `${r.id} has an address in it`);
    assert.ok((r.text.match(/@\w+/g) ?? []).length <= 1, r.id);
  }
});

test("nobody who asked us to stop is on the list", () => {
  const no = new Set(stop.handles.map((h) => h.toLowerCase().replace(/^@/, "")));
  for (const r of q.items) assert.ok(!no.has(r.who.toLowerCase()), r.id);
});
