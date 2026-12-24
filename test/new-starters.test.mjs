import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { OPENS, badges, fill, film, photo, staffData } from "../scripts/new-starters.mjs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const data = JSON.parse(read("data/starters.json")), staff = staffData(read("public/billion/data.js")), page = read("public/new-starters/index.html");

test("twelve people, in the file's order, with their words", () => {
  assert.deepEqual(data.people.map((p) => p.name), ["the waves", "the joy of cooking", "the good earth", "as time goes by", "city lights", "all of me", "up a lazy river", "dr. jekyll and mr. hyde", "dracula", "frankenstein", "minnie the moocher", "the public enemy"]);
  assert.deepEqual(data.people.slice(5, 8).map((p) => p.job), ["full time.", "part time.", "job share."]);
  for (const p of data.people) { assert.match(p.url, /^https:\/\/en\.wikipedia\.org\/wiki\//, p.name); assert.ok(["read", "watch", "play"].includes(p.verb)); }
  for (const name of ["dr. jekyll and mr. hyde", "dracula", "frankenstein"]) assert.match(data.people.find((p) => p.name === name).url, /1931/, name);
});

test("a badge each: whole Noun, name, job, what and when, and a link in a new tab", () => {
  const html = badges(data, staff);
  assert.equal((html.match(/class="badge"/g) || []).length, 12);
  assert.equal((html.match(/target="_blank" rel="noopener"/g) || []).length, 12);
  assert.ok(html.includes("a book by virginia woolf, 1931") && html.includes("it&#39;s the doctor&#39;s name. he&#39;ll tell you."));
  for (const p of data.people) assert.ok(photo(staff, p).includes("<path"), p.name);
  assert.equal((html.match(/viewBox="0 0 64 32"/g) || []).length, 1, "two share one badge");
});

test("nothing but the line until january 1", () => {
  assert.equal(OPENS, Date.parse("2027-01-01T08:00:00Z"));
  const before = fill(page, data, staff, "", OPENS - 1), after = fill(page, data, staff, "", OPENS);
  assert.ok(before.includes('class="early"') && before.includes('content="noindex"') && before.includes("they start on january 1."));
  assert.ok(!after.includes('class="early"') && !after.includes("noindex"));
  assert.ok(page.includes('"2027-01-01T00:00:00-08:00"') && page.includes("early=1"));
  assert.equal((read("src/index.template.html").match(/data-from="2027-01-01T00:00:00-08:00"[^>]*new-starters/g) || []).length, 2);
});

test("the film is in when it's there, and not when it isn't", () => {
  const dir = mkdtempSync(path.join(tmpdir(), "starters-"));
  try {
    assert.equal(film(dir), "");
    writeFileSync(path.join(dir, "film.mp4"), "x");
    assert.ok(film(dir).includes("<video") && !film(dir).includes("poster"));
    writeFileSync(path.join(dir, "film.jpg"), "x");
    assert.ok(film(dir).includes('poster="film.jpg"') && film(dir).includes("muted") && film(dir).includes("twelve people walk in"));
  } finally { rmSync(dir, { recursive: true, force: true }); }
  assert.ok(statSync(new URL("../public/new-starters/card.jpg", import.meta.url)).size < 250_000);
});

test("the words", () => {
  assert.ok(page.includes("please welcome our new starters.") && page.includes("somebody show them where the kettle is."));
  assert.ok(page.includes("in the us, all twelve belong to everybody from january 1, 2027. other countries have their own rules, and recordings and later versions have their own clocks."));
  assert.ok(!/—|\bcoins?\b/i.test(page + JSON.stringify(data)));
});
