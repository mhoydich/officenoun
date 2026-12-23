import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { copy } from "../public/phantom/phantom.js";
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8"), html = read("../public/phantom/index.html");
test("five steps, one place to get it, and nothing to type a secret into", () => {
  for (const s of ["Get it from one place", "Sign in", "Write down 24 words", "Copy your address", "Leave strays alone"]) assert.ok(html.includes(`>${s}</h2>`), s);
  for (const i of html.match(/<input[^>]*>/g)) assert.match(i, / readonly /);
  assert.doesNotMatch(html, /<form|<textarea|type="password"/);
  for (const [, host] of html.matchAll(/(?:href|value)="https?:\/\/([^/"]+)/g)) assert.ok(["officenoun.xyz", "phantom.com"].includes(host), host);
  assert.match(html, /Nobody ever needs those words/); assert.match(html, /holds some\. They promise nothing\./);
  assert.doesNotMatch(html, /buy now|guarantee|to the moon|\u2014|!(?!doctype)/i);
  assert.ok(statSync(new URL("../public/phantom/card.jpg", import.meta.url)).size < 3e5);
});
test("the two wallet pages point at each other", () => {
  assert.match(html, /href="\.\.\/wallet\/">got tezos instead\?/); assert.match(read("../public/wallet/index.html"), /href="\.\.\/phantom\/">got solana instead\?/);
  assert.match(read("../src/index.template.html"), /\/phantom\/">your first solana wallet, in five steps/);
});
test("copying falls back to selecting the text", async () => {
  let got = "", selected = false; const field = { value: "phantom.com/download", focus() {}, select() { selected = true; } };
  assert.equal(await copy(field, { writeText: async (v) => { got = v; } }), "copied"); assert.equal(got, field.value);
  assert.equal(await copy(field, undefined), "press copy"); assert.ok(selected);
});
