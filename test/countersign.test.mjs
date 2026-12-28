import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

import {
  exportEncryptedKey,
  importEncryptedKey,
  isValidTz1,
  keypairFromSeed,
  signTezosMessage,
  verifyEventChain,
  verifyTezosMessage,
} from "../public/countersign/crypto.mjs";
import { evaluateAcceptanceFile, generateSampleEvalFile } from "../public/countersign/evaluator.mjs";
import {
  appendDealEvent,
  computeTermsHash,
  createSignedDeal,
  deriveDealState,
  extractTermsSnapshot,
  mergeDealBundles,
} from "../public/countersign/engine.mjs";
import { BLUEPRINTS, buildSignedStories, instantiateBlueprint } from "../public/countersign/blueprints.mjs";
import { generateSmartPyContract } from "../public/countersign/smartpy.mjs";
import { buildTriplicateSlipHtml } from "../public/countersign/slip.mjs";

const read = (p) => readFile(new URL("../" + p, import.meta.url), "utf8");
vm.runInThisContext(await read("public/office-traits.js"));

const enc = new TextEncoder();

test("countersign page stays offline, has strict CSP, and is wired into Office Noun discovery and links", async () => {
  const html = await read("public/countersign/index.html");
  const headers = await read("public/_headers");
  const build = await read("scripts/build.mjs");
  const links = await read("public/links/index.html");
  const search = JSON.parse(await read("data/search.json"));

  assert.doesNotMatch(html, /<script(?![^>]*\bsrc=)[^>]*>/i, "no inline scripts under strict CSP");
  assert.match(headers, /\/countersign\/\*\s+Content-Security-Policy:[^\n]*script-src 'self'[^\n]*connect-src 'none'/);
  assert.match(headers, /\/countersign\/\*[\s\S]*Referrer-Policy: no-referrer/);
  assert.match(build, /UNSEEN = new Set\(\[[\s\S]*"countersign"/);
  assert.match(build, /VISITS_SKIP = new Set\(\[[\s\S]*"countersign"/);
  assert.match(links, /href="\.\.\/countersign\/"/);
  assert.ok(search.pages["countersign/"]?.title.endsWith(" · Office Noun"));
});

test("countersign Tezos Ed25519 keys, Micheline signing, and AES-GCM encrypted key backup work offline", async () => {
  const seed = new Uint8Array(32).fill(9);
  const kp = await keypairFromSeed(seed, "Office Key");
  assert.ok(kp.tz1.startsWith("tz1"));
  assert.ok(kp.edpk.startsWith("edpk"));
  assert.equal(await isValidTz1(kp.tz1), true);

  const signed = await signTezosMessage(kp, "Tezos Signed Message: Office Noun Countersign");
  assert.ok(signed.edsig.startsWith("edsig"));
  assert.ok(signed.packedHex.startsWith("0501"));
  assert.equal((await verifyTezosMessage({ message: signed.message, edsig: signed.edsig, edpk: signed.edpk, expectedTz1: kp.tz1 })).ok, true);
  assert.equal((await verifyTezosMessage({ message: signed.message + "x", edsig: signed.edsig, edpk: signed.edpk, expectedTz1: kp.tz1 })).ok, false);

  const backup = await exportEncryptedKey(seed, "office-noun-backup", { tz1: kp.tz1, label: "Office Key" });
  const restored = await importEncryptedKey(backup, "office-noun-backup");
  assert.equal(restored.keypair.tz1, kp.tz1);
  await assert.rejects(() => importEncryptedKey(backup, "wrong-passphrase"));
});

test("countersign blueprints, stories, automated eval gates, conditional IP vesting, arbiter rulings, and SmartPy output all verify", async () => {
  assert.equal(BLUEPRINTS.length, 13);
  for (let i = 0; i < BLUEPRINTS.length; i += 1) {
    const bp = BLUEPRINTS[i];
    const { draft, keypairs } = await instantiateBlueprint(bp.key, i + 1);
    const deal = await createSignedDeal({ draft, creatorPartyId: draft.parties[0].id, keypair: keypairs[draft.parties[0].id] });
    assert.equal((await verifyEventChain(deal)).ok, true, bp.key);
    const st = deriveDealState(deal);
    const py = generateSmartPyContract(st);
    assert.match(py, /class CountersignEscrow\(sp\.Contract\):/);
    if (draft.splits.length > 0) assert.equal(st.splitTotalBps, 10000);
  }

  for (const bp of BLUEPRINTS.filter((b) => b.obligations.some((o) => o.evalSpec))) {
    const ob = bp.obligations.find((o) => o.evalSpec);
    const passFile = generateSampleEvalFile(ob.evalSpec, true);
    const failFile = generateSampleEvalFile(ob.evalSpec, false);
    assert.equal((await evaluateAcceptanceFile({ fileName: passFile.fileName, bytes: enc.encode(passFile.text), spec: ob.evalSpec })).passed, true);
    assert.equal((await evaluateAcceptanceFile({ fileName: failFile.fileName, bytes: enc.encode(failFile.text), spec: ob.evalSpec })).passed, false);
  }

  const stories = await buildSignedStories();
  assert.equal(stories.length, 3);
  for (const story of stories) {
    const vr = await verifyEventChain(story.deal);
    assert.equal(vr.ok, true, story.id);
    const slip = buildTriplicateSlipHtml(story.deal, deriveDealState(story.deal), vr);
    assert.ok(slip.includes('id="countersign-bundle"'));
  }

  // Verify amendment invalidates older sigs, self-approval blocked, and fork-safe merge catches forks
  const { draft, keypairs } = await instantiateBlueprint("freelance-conditional-ip", 901);
  let deal = await createSignedDeal({ draft, creatorPartyId: "client", keypair: keypairs.client });
  let st = deriveDealState(deal);
  deal = await appendDealEvent({ deal, kind: "SIGN", actorPartyId: "client", payload: { termsHash: st.currentTermsHash }, keypair: keypairs.client });
  const edited = extractTermsSnapshot(st.terms);
  edited.obligations[0].amount = 1000;
  const newHash = await computeTermsHash(edited);
  deal = await appendDealEvent({ deal, kind: "AMEND", actorPartyId: "dev", payload: { terms: edited, termsHash: newHash }, keypair: keypairs.dev });
  st = deriveDealState(deal);
  assert.equal(st.signedPartyIds.has("client"), false);
  deal = await appendDealEvent({ deal, kind: "SIGN", actorPartyId: "client", payload: { termsHash: newHash }, keypair: keypairs.client });
  deal = await appendDealEvent({ deal, kind: "SIGN", actorPartyId: "dev", payload: { termsHash: newHash }, keypair: keypairs.dev });
  deal = await appendDealEvent({ deal, kind: "FUND", actorPartyId: "client", payload: { obligationId: "ob-dep", amount: 1000, currency: "USD", reference: "ref-1" }, keypair: keypairs.client });
  await assert.rejects(() => appendDealEvent({ deal, kind: "CONFIRM", actorPartyId: "client", payload: { obligationId: "ob-dep" }, keypair: keypairs.client }));
  const shorter = { ...deal, events: deal.events.slice(0, 3) };
  assert.equal((await mergeDealBundles(shorter, deal)).status, "MERGED");
  assert.equal((await mergeDealBundles(deal, shorter)).status, "STALE_INCOMING");
});
