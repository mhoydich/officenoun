import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildIntakeBundle, detectCoinTerms, normalizeBrief, renderSlateSvg } from "../scripts/paid-wire-intake.mjs";
import { validateWire } from "../scripts/wire.mjs";
import { verifyReceiptObject } from "../public/wire/broadcast.js";

const root = path.resolve(import.meta.dirname, "..");
const paidWireData = JSON.parse(readFileSync(path.join(root, "data/paid-wire.json"), "utf8"));
const receiptsData = JSON.parse(readFileSync(path.join(root, "data/paid-wire-receipts.json"), "utf8"));
const phoneSvg = readFileSync(path.join(root, "public/nouns/phone.svg"), "utf8");

const baseBrief = () => ({
  schema: "officenoun.paid-wire-brief/v1",
  checkout: null,
  paymentsAccepted: false,
  package: { id: "thread-pack" },
  coinRelated: false,
  disclosure: "paid wire",
  creative: {
    sponsor: "Harbor Weather Co-op",
    headline: "Live fog bell schedule",
    tickerLine: "Check marine layer visibility at El Segundo pier before walking.",
    copy: "Updated every 15 minutes with no sign-up and no trackers.",
    link: "https://example.org/harbor-bell",
    hostNoun: "phone",
    crtAccent: "blue",
  },
  channels: [
    { id: "the-wire", state: "on" },
    { id: "x-thread", state: "on" },
    { id: "shortwave", state: "on" },
    { id: "pointcast-chain", state: "on" },
    { id: "linkedin", state: "on" },
  ],
});

test("intake builds valid wire entry, thread, linkedin draft, whole-noun slate, and receipt template", () => {
  const bundle = buildIntakeBundle(baseBrief(), paidWireData, phoneSvg, { now: "2026-12-28T22:00:00.000Z" });
  validateWire([bundle.wireEntry]);
  assert.equal(bundle.normalized.coinRelated, false);
  assert.equal(bundle.normalized.autoQuarantined, false);
  assert.equal(bundle.normalized.distribution, "all-eligible");
  assert.ok(bundle.linkedinDraft && bundle.linkedinBlockedReason === null);
  assert.match(bundle.slateSvg, /width="1280" height="720"/);
  assert.match(bundle.slateSvg, /viewBox="0 0 320 320"/);
  assert.match(bundle.slateSvg, /HARBOR WEATHER CO-OP/);
  assert.match(bundle.slateSvg, /BEFORE WALKING\./);
  assert.equal(bundle.receiptTemplate.paidUsd, 0);
  assert.equal(bundle.receiptTemplate.audienceMetrics, "not-measured-yet");
  assert.equal(verifyReceiptObject(bundle.receiptTemplate).ok, true);
  assert.equal(verifyReceiptObject(receiptsData.sampleReceipt).ok, true);
});

test("intake auto-quarantines hidden coin terms and blocks LinkedIn, Shortwave, chain, and Walls", () => {
  const sneaky = baseBrief();
  sneaky.creative.copy = "Check out $FOG on pump.fun before the curve fills.";
  assert.ok(detectCoinTerms(sneaky.creative.copy));
  const bundle = buildIntakeBundle(sneaky, paidWireData, phoneSvg, { now: "2026-12-28T22:00:00.000Z" });
  assert.equal(bundle.normalized.coinRelated, true);
  assert.equal(bundle.normalized.autoQuarantined, true);
  assert.equal(bundle.normalized.distribution, "wire-and-x");
  assert.equal(bundle.wireEntry.distribution, "wire-and-x");
  assert.equal(bundle.linkedinDraft, null);
  assert.ok(bundle.linkedinBlockedReason);
  const byId = new Map(bundle.normalized.channels.map((c) => [c.id, c.state]));
  for (const locked of ["shortwave", "pointcast-chain", "linkedin", "office-tv-break", "office-tv-chyron", "the-loom", "the-walls"]) {
    assert.equal(byId.get(locked), "blocked", `${locked} must be blocked`);
  }
  assert.equal(verifyReceiptObject(bundle.receiptTemplate).ok, true);
});

test("intake rejects bad checkout flags, unsafe URLs, missing disclosure, and escapes XML in SVG", () => {
  assert.throws(() => normalizeBrief({ ...baseBrief(), checkout: "stripe" }, paidWireData));
  assert.throws(() => normalizeBrief({ ...baseBrief(), disclosure: "hello world" }, paidWireData));
  const badUrl = baseBrief();
  badUrl.creative.link = "javascript:alert(1)";
  assert.throws(() => normalizeBrief(badUrl, paidWireData));

  const xss = baseBrief();
  xss.creative.sponsor = `A & B <script>alert(1)</script>`;
  const norm = normalizeBrief(xss, paidWireData);
  const svg = renderSlateSvg(norm, phoneSvg, { sample: true });
  assert.doesNotMatch(svg, /<script>alert\(1\)<\/script>/i);
  assert.match(svg, /&lt;SCRIPT&gt;|&amp;/i);
});

test("receipt verifier catches tampered coin leaks and bad URLs", () => {
  const leaked = structuredClone(receiptsData.sampleReceipt);
  leaked.coinRelated = true;
  leaked.distribution = "all-eligible";
  leaked.channels.push({ id: "shortwave", state: "on", proofUrl: "javascript:alert(1)" });
  const res = verifyReceiptObject(leaked);
  assert.equal(res.ok, false);
  assert.ok(res.checks.some((c) => c.label.includes("Coin quarantine") && !c.ok));
  assert.ok(res.checks.some((c) => c.label.includes("HTTPS") && !c.ok));
});

test("intake CLI runs dry-run and writes full draft bundle to --out", async (t) => {
  const dir = await mkdtemp(path.join(tmpdir(), "pw-intake-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const briefPath = path.join(dir, "brief.json");
  const outDir = path.join(dir, "bundle");
  await writeFile(briefPath, JSON.stringify(baseBrief()));
  const cli = path.join(root, "scripts/paid-wire-intake.mjs");

  const dry = JSON.parse(execFileSync(process.execPath, [cli, briefPath], { encoding: "utf8" }));
  assert.equal(dry.mode, "dry-run");
  assert.equal(dry.linkedinAllowed, true);

  const written = JSON.parse(execFileSync(process.execPath, [cli, briefPath, "--out", outDir], { encoding: "utf8" }));
  assert.equal(written.mode, "draft-bundle-written");
  for (const name of ["wire-entry.json", "x-thread.md", "linkedin-draft.json", "slate-1280x720.svg", "delivery-receipt.template.json"]) {
    assert.ok((await readFile(path.join(outDir, name), "utf8")).length > 20, name);
  }
});
