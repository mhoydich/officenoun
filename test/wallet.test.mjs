import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { DAILY, MARK, ROOM, SAY, asked, kind, note, today } from "../public/wallet/wallet.js";
const html = readFileSync(new URL("../public/wallet/index.html", import.meta.url), "utf8"), css = readFileSync(new URL("../public/wallet/wallet.css", import.meta.url), "utf8"), A = "tz1aSkwEot3L2kmUvcoxzjMomb9mvBNuzFK6", B = "tz1VSUr8wwNhLAzempoch5d6hLRiTh8Cjcjb";
test("an address is an address, and secret words are never kept", () => {
  assert.equal(kind(A.slice(0, 35)), "no"); assert.equal(kind(` ${B} `), "ok"); assert.equal(kind(""), "empty"); assert.equal(kind("officenoun.tez"), "name"); assert.equal(kind("KT1QUWUbYFM7f47ZyUtXjxJVUv7GmeboUA6p"), "contract"); assert.equal(kind("8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu"), "other"); assert.equal(kind("0x" + "a".repeat(40)), "other");
  assert.equal(kind("one two three four five six seven eight nine ten eleven twelve"), "secret"); assert.equal(kind("edsk3" + "a".repeat(49)), "secret"); for (const k of ["empty", "secret", "contract", "name", "other", "no"]) assert.ok(SAY[k].length > 20);
});
test("one each, and the note says only the address", () => {
  const n = note(B), at = "2026-12-23T18:00:00Z", m = [{ body: n.body, at }, { body: "something else", at }]; assert.equal(n.to, ROOM); assert.ok(n.body.startsWith(MARK + B)); assert.ok(asked(m, B)); assert.ok(!asked(m, A)); assert.equal(today(m, Date.parse(at)), 1); assert.equal(today(m, Date.parse(at) + 864e5), 0); assert.ok(DAILY >= 20);
});
test("the page has five steps, one box, and never asks for a password", () => {
  for (const s of ["Open kukai.app", "Copy your address", "Pick up your noun", "It's yours", "The only rule"]) assert.ok(html.includes(`>${s}</h2>`), s);
  assert.equal((html.match(/<input/g) || []).length, 1); assert.doesNotMatch(html, /type="password"/); assert.match(html, /Nobody needs your password/); assert.match(html, /we write your address on/i);
  assert.doesNotMatch(html, /buy now|guarantee|\$OFFICENOUN|to the moon/i); assert.ok(statSync(new URL("../public/wallet/card.jpg", import.meta.url)).size < 3e5); assert.match(css, /max-width:820px/);
});
