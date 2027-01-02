import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const home = readFileSync(new URL("../src/index.template.html", import.meta.url), "utf8"), nav = home.match(/<nav class="start-here"[\s\S]*?<\/nav>/)[0], cards = [...nav.matchAll(/<a class="now" hidden data-from="([^"]+)" data-to="([^"]+)" href="\{\{ASSET_PREFIX\}\}\/([^"]+)\/"><b>([^<]+)<\/b><span>([^<]+)<\/span><\/a>/g)].map(([, from, to, path, name, say]) => ({ from: Date.parse(from), to: Date.parse(to), path, name, say }));
const on = (t) => cards.filter((c) => c.from <= Date.parse(t) && Date.parse(t) < c.to).map((c) => c.path), first = nav.indexOf("/welcome/");

test("the thing for today is the first thing on the front page, every day of January", () => {
  for (const c of cards) { assert.ok(c.from < c.to, c.path); assert.ok(c.say.length < 110 && !/—|\$[A-Z]{4,}/.test(c.name + c.say), c.path); }
  const top = cards.filter((c) => nav.indexOf(`/${c.path}/"`) < first); assert.equal(top.length, 78); for (const c of top) assert.ok(existsSync(new URL(`../public/${c.path}/index.html`, import.meta.url)), `${c.path} is a page`); for (let i = 1; i < top.length; i++) assert.ok(top[i].from >= top[i - 1].from, "in order");
  assert.deepEqual(on("2026-12-31T09:00:00-08:00").slice(0, 6), ["drawer", "porch", "up", "grapes", "order-up", "last-meeting"]); /* on the night they're all in the drawer */ assert.deepEqual(on("2026-12-31T20:30:00-08:00").slice(0, 3), ["drawer", "porch", "credits"]); assert.ok(!["up", "grapes", "order-up", "early", "handshake", "pan"].some((p) => on("2026-12-31T20:30:00-08:00").includes(p))); assert.ok(!["up", "grapes", "order-up"].some((p) => on("2027-01-01T06:30:00-08:00").includes(p))); for (const d of ["01", "04", "08"]) assert.ok(on(`2027-01-${d}T09:00:00-08:00`).includes("practice"), d);
  assert.deepEqual(on("2027-01-01T09:00:00-08:00").slice(0, 5), ["not-today", "vision-board", "one-cake", "sunset", "thats-one"]); for (const d of ["02", "03"]) assert.deepEqual(on(`2027-01-${d}T09:00:00-08:00`).slice(0, 3), ["vision-board", "sunset", "thats-one"], d); const want = { 1: "concert", 2: "concert", 3: "concert", 4: "concert", 14: "all-hands", 15: "picture-day", 17: "picture-day", 19: "pop-quiz", 23: "pop-quiz", 25: "spill", 28: "spill", 30: "copy-that", 31: "end-of-the-world" }; for (const [d, p] of Object.entries(want)) assert.ok(on(`2027-01-${String(d).padStart(2, "0")}T12:00:00-08:00`).includes(p), `${d} ${p}`);
  for (let d = 1; d <= 31; d++) assert.ok(top.some((c) => on(`2027-01-${String(d).padStart(2, "0")}T12:00:00-08:00`).includes(c.path)) || [9, 12, 13].includes(d), `January ${d}`);
});
