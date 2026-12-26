import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
const at = (p) => new URL("../public/manual/" + p, import.meta.url), page = readFileSync(at("index.html"), "utf8");
test("nine pages, each with words for people who can't see them", () => { for (let i = 1; i <= 9; i++) { assert.ok(statSync(at(`p${i}.jpg`)).size > 20000); assert.match(page, new RegExp(`src="p${i}(?:\\.jpg|-(?:480|768)\\.webp)"[^>]*alt="Page ${i}[,:]`)); } });
test("the pdf is there and not huge", () => { const s = statSync(at("office-noun-identity-manual.pdf")).size; assert.ok(s > 100000 && s < 9e6, String(s)); });
test("six colors, each once, and they match their labels", () => { const c = [...page.matchAll(/data-c="(#[0-9a-f]{6})">[^<]+<span>(#[0-9a-f]{6})</g)]; assert.equal(c.length, 6); for (const m of c) assert.equal(m[1], m[2]); assert.equal(new Set(c.map((m) => m[1])).size, 6); });
test("it says what's free and promises nothing about the coin", () => { assert.match(page, /cc0/); assert.match(page, /Open Font License/); assert.match(page, /it promises nothing/); assert.match(page, /We don't own any of them/); });
