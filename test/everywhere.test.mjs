import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { everywherePage } from "../scripts/everywhere.mjs";

const places = JSON.parse(readFileSync(new URL("../data/everywhere.json", import.meta.url), "utf8"));
const site = "https://officenoun.xyz";

test("every place has what the page needs", () => {
  assert.equal(new Set(places.map((p) => p.name)).size, places.length);
  for (const p of places) {
    assert.ok(p.name && p.handle && p.what, p.name);
    assert.match(p.url, /^https:\/\//);
    assert.match(p.colour, /^#[0-9a-f]{6}$/);
    assert.ok(p.state === "live" || p.state === "coming", p.name);
  }
});

test("live places are linked, coming ones leave no trace", () => {
  const html = everywherePage([
    { name: "here", handle: "@a", url: "https://example.com/a", what: "x", colour: "#ff5f3f", state: "live" },
    { name: "not yet", handle: "@zzz", url: "https://example.com/zzz", what: "secret", colour: "#79d3bd", state: "coming" }
  ], site);
  assert.match(html, /href="https:\/\/example\.com\/a"/);
  assert.doesNotMatch(html, /zzz|not yet|secret|coming/);
  const real = everywherePage(places, site);
  assert.equal(real.match(/<li /g).length, places.filter((p) => p.state === "live").length);
  for (const p of places.filter((q) => q.state === "coming")) assert.ok(!real.includes(`href="${p.url}"`), p.name);
  assert.doesNotMatch(real, /<script|—/);
});
