import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const home = readFileSync(new URL("../src/index.template.html", import.meta.url), "utf8");
const script = home.match(/<script id="opening-times">([\s\S]*?)<\/script>/)[1];

test("a tab left open through New Year keeps the invitations and permanent links in step", () => {
  const subjects = ["annual-report", "2027", "returns", "new-starters", "straight-line", "cabinet", "agree"];
  const links = [...home.matchAll(/<a [^>]*data-from="([^"]+)"(?: data-to="([^"]+)")? href="[^"]*\/([\w-]+)\/"/g)]
    .filter(([, , , path]) => subjects.includes(path))
    .map(([, from, to, path]) => ({ dataset: { from, to }, path, hidden: true }));
  const visible = path => links.filter(a => a.path === path && !a.hidden).length;
  let now = Date.parse("2026-12-28T12:00Z"), resume, due, tick;
  const document = {
    querySelectorAll(selector) { assert.equal(selector, "a[data-from]"); return links; },
    addEventListener(event, fn) { if (event === "visibilitychange") resume = fn; }
  };
  runInNewContext(script, {
    document, Date: class extends Date { static now() { return now; } },
    setTimeout(fn, ms) {
      assert.ok(ms > 0 && ms <= 86400000);
      assert.equal(tick, undefined);
      due = now + ms; tick = fn; return 1;
    },
    clearTimeout(id) { if (id === 1) tick = undefined; }
  });
  const advance = time => {
    const end = Date.parse(time);
    while (tick && due <= end) {
      now = due;
      const run = tick; tick = undefined; run();
    }
    now = end;
  };
  advance("2026-12-30T07:59:59.999Z");
  assert.equal(visible("annual-report"), 0);
  advance("2026-12-30T08:00Z");
  assert.equal(visible("annual-report"), 2);
  assert.equal(visible("new-starters"), 0);
  assert.equal(visible("returns"), 1);
  advance("2027-01-01T08:00Z");
  assert.equal(visible("new-starters"), 2);
  assert.equal(visible("straight-line"), 2);
  assert.equal(visible("returns"), 0);
  assert.equal(visible("2027"), 1);
  // A suspended tab returns after several openings and closings.
  now = Date.parse("2027-01-09T08:00Z"); resume();
  assert.equal(visible("2027"), 0);
  assert.equal(visible("annual-report"), 1);
  assert.equal(visible("new-starters"), 1);
  assert.equal(visible("cabinet"), 2);
  advance("2027-02-01T08:00Z");
  assert.equal(visible("straight-line"), 1);
  assert.equal(visible("cabinet"), 1);
  assert.equal(visible("agree"), 1);
  assert.equal(tick, undefined);
});
