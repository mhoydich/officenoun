import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import * as R from "../public/counter/rules.js";
import { buildCounter, counterPage, rows } from "../scripts/counter.mjs";

const root = new URL("..", import.meta.url).pathname;
const read = (p) => readFileSync(path.join(root, p), "utf8");
const list = Array.from({ length: 60 }, (_, i) => ({ n: i + 1, name: `p${i + 1}`, at: 1798000000 + i * 60, wait: i < 10 ? 99999 : 600 + i, tx: "x".repeat(88), note: "n", line: i + 2 }));

test("the usual wait is the middle of the last 20, and twelve go up newest first", () => {
  const d = R.counterData(list, { items: [{}, {}] }, { waiting: 3, checked: "2026-12-23T22:31:00Z" });
  assert.equal(d.served, 60); assert.equal(d.next, 61); assert.equal(d.waiting, 3); assert.equal(d.replies.written, 2);
  assert.equal(d.usualWaitMin, 11); assert.equal(d.openSince, new Date(1798000000000).toISOString());
  assert.deepEqual(d.last.map((r) => r.n), [60, 59, 58, 57, 56, 55, 54, 53, 52, 51, 50, 49]);
  assert.deepEqual(Object.keys(d.last[0]), ["n", "name", "at", "wait"]);
  assert.equal(R.counterData([{ ...list[0], wait: null }], null, null).usualWaitMin, null);
});

test("the line at the door, for none, one and many", () => {
  assert.equal(R.waitingLine(0), "nobody's waiting."); assert.equal(R.waitingLine(1), "one person's waiting."); assert.equal(R.waitingLine(2), "two people are waiting."); assert.equal(R.waitingLine(12), "twelve people are waiting."); assert.equal(R.waitingLine(13), "13 people are waiting.");
});

test("a name with html in it stays text", () => {
  const d = R.counterData([{ ...list[0], name: '<img src=x onerror="a()">{{CLERK}}' }], { items: [] }, {});
  const html = counterPage("{{ROWS}}|{{LASTWHO}}", d, "PICTURE");
  assert.doesNotMatch(html, /<img|PICTURE/); assert.match(html, /&lt;img src=x/);
  assert.doesNotMatch(rows(d.last), /<img/); assert.doesNotMatch(read("public/counter/counter.js"), /innerHTML|insertAdjacentHTML/);
});

test("replies sent is only said when the desk can say it", () => {
  const ok = { connected: true, last24h: {}, results: [] };
  assert.equal(R.sentLine(ok), "0 sent so far.");
  assert.equal(R.sentLine({ ...ok, results: [{ state: "sent" }, { state: "refused" }] }), "1 sent so far.");
  assert.equal(R.sentLine({ ...ok, last24h: { sent: 25 }, results: Array(20).fill({ state: "sent" }) }), "25 sent in the last day.");
  for (const bad of [null, {}, { error: "unavailable" }, { ...ok, connected: false }]) assert.equal(R.sentLine(bad), "");
});

test("the built page reads right without javascript, and nothing private gets into counter.json", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "counter-")); t.after(() => rm(dir, { recursive: true, force: true }));
  const data = await buildCounter(root, dir);
  const html = await readFile(path.join(dir, "counter/index.html"), "utf8"), json = await readFile(path.join(dir, "counter/counter.json"), "utf8");
  assert.deepEqual(JSON.parse(json), data);
  assert.deepEqual(Object.keys(data), ["served", "next", "waiting", "checked", "openSince", "usualWaitMin", "last", "replies"]);
  assert.doesNotMatch(json, /@|0x[0-9a-f]{40}|[1-9A-HJ-NP-Za-km-z]{32,}|balance|wallet|"tx"|"who"/i);
  assert.equal(R.nameOf("@somehandle"), "somebody"); assert.equal(R.nameOf("8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu"), "somebody");
  assert.doesNotMatch(html, /\{\{[A-Z]+\}\}/);
  for (const s of [R.waitingLine(data.waiting), `<b id="next">${data.next}</b>`, `${data.replies.written}</span> written.`, "we never message you first", "they promise nothing", "2135829870655705510", "/special/", `/receipts/${data.served}/`]) assert.ok(html.includes(s), s);
  assert.doesNotMatch(html, /[—!]\s|\bbuy\b|\binvest/i);
  assert.ok(statSync(path.join(root, "public/counter/card.jpg")).size < 250000);
  assert.match(read("src/index.template.html"), /\/counter\/">/);
});
