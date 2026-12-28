// Office Noun · Countersign — Main Interactive Application (CC0)
// 100% offline, zero external runtime dependencies, real Tezos Ed25519 WebCrypto signing.

import {
  exportEncryptedKey,
  generateTezosKeypair,
  importEncryptedKey,
  sha256BytesHex,
  verifyEventChain,
} from "./crypto.mjs";
import { evaluateAcceptanceFile, generateSampleEvalFile } from "./evaluator.mjs";
import {
  appendDealEvent,
  computeTermsHash,
  CONSIDERATION_KINDS,
  createSignedDeal,
  deriveDealState,
  extractTermsSnapshot,
  mergeDealBundles,
  ROLE_TYPES,
} from "./engine.mjs";
import { BLUEPRINT_CATEGORIES, BLUEPRINTS, buildSignedStories, instantiateBlueprint } from "./blueprints.mjs";
import { nounDataUri, renderNotarySealSvg } from "./noun-seal.mjs";
import { generateSmartPyContract } from "./smartpy.mjs";
import { buildTriplicateSlipHtml } from "./slip.mjs";

const STORAGE_KEY = "office-noun-countersign-saved-v1";
const enc = new TextEncoder();

// ---- HTML Escaping ----
function esc(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shortHash(h, n = 12) {
  const s = String(h || "");
  return s.length > n ? `${s.slice(0, n)}…` : s;
}

function shortTz(tz) {
  const s = String(tz || "");
  return s.length > 14 ? `${s.slice(0, 7)}…${s.slice(-5)}` : s;
}

function fmtDate(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return String(iso);
  }
}

// ---- Subtle Tactile Web Audio Desk Sounds (Off by default) ----
class DeskAudio {
  constructor() {
    this.enabled = false;
    this.ctx = null;
  }
  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx && typeof AudioContext !== "undefined") this.ctx = new AudioContext();
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  }
  stamp() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.09);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }
  bell() {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime;
    [880, 1760, 2637].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.12 / (i + 1), now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.85);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.9);
    });
  }
}

const audio = new DeskAudio();

// ---- App State ----
const appState = {
  tab: "desk", // desk | sheet | execute | vault
  category: "All",
  search: "",
  stories: [],
  activeDeal: null,
  activeState: null,
  activeKeypairs: {}, // partyId -> keypair (Tabletop Sandbox OR Personal Pocket key)
  activeActorId: null,
  verifyReport: null,
  tamperResult: null,
  editing: false,
  editDraft: null,
  stagedDeliveries: {}, // obligationId -> { fileName, fileSha256, fileSize, evalReceipt, note }
  recheckMatches: {}, // obligationId -> { ok, fileName, hash }
  cureOpenFor: null,
  escalateOpenFor: null,
  arbiterSlider: {}, // obligationId -> bps
  savedDeals: [],
  personalPocket: null, // { keypair, seed }
  modal: null, // null | "pocket" | "drawer"
  stampPop: false,
  serialCounter: 401,
};

let toastTimer = null;
function showToast(msg) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 4200);
}

function downloadFile(fileName, content, mime = "application/octet-stream") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function loadSavedDeals() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    appState.savedDeals = Array.isArray(parsed) ? parsed : [];
  } catch {
    appState.savedDeals = [];
  }
}

function persistActiveDeal() {
  if (!appState.activeDeal) return;
  try {
    const idx = appState.savedDeals.findIndex((d) => d.id === appState.activeDeal.id);
    const entry = {
      id: appState.activeDeal.id,
      serial: appState.activeState?.terms?.serial || appState.activeDeal.id,
      title: appState.activeState?.terms?.title || "Untitled Deal",
      status: appState.activeState?.status || "DRAFT",
      updatedAt: new Date().toISOString(),
      deal: appState.activeDeal,
    };
    if (idx >= 0) appState.savedDeals[idx] = entry;
    else appState.savedDeals.unshift(entry);
    appState.savedDeals = appState.savedDeals.slice(0, 24);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState.savedDeals));
  } catch {
    // Ignore storage quota errors in private browsing
  }
}

async function refreshActiveDeal(deal, keypairs = appState.activeKeypairs, options = {}) {
  appState.activeDeal = deal;
  appState.activeKeypairs = keypairs || {};
  appState.activeState = deriveDealState(deal);
  appState.tamperResult = null;
  if (!appState.activeActorId || !appState.activeState.partyMap.has(appState.activeActorId)) {
    appState.activeActorId = appState.activeState.terms.parties[0]?.id || null;
  }
  appState.verifyReport = await verifyEventChain(deal);
  if (options.stampPop) {
    appState.stampPop = true;
    setTimeout(() => {
      appState.stampPop = false;
    }, 500);
  }
  persistActiveDeal();
  render();
}

async function openBlueprint(key) {
  appState.serialCounter += 1;
  const { draft, keypairs } = await instantiateBlueprint(key, appState.serialCounter);
  const creatorId = draft.parties[0].id;
  const deal = await createSignedDeal({ draft, creatorPartyId: creatorId, keypair: keypairs[creatorId] });
  appState.activeActorId = creatorId;
  appState.editing = false;
  appState.stagedDeliveries = {};
  appState.recheckMatches = {};
  appState.tab = "sheet";
  await refreshActiveDeal(deal, keypairs);
  showToast(`Loaded "${draft.title}" with live Tezos Ed25519 Tabletop keys.`);
}

async function openBlankDeal() {
  appState.serialCounter += 1;
  const kpA = appState.personalPocket?.keypair || (await generateTezosKeypair("Party A"));
  const kpB = await generateTezosKeypair("Party B");
  const kpArb = await generateTezosKeypair("Neutral Arbiter");
  const serial = `CS-2026-${String(appState.serialCounter).padStart(4, "0")}`;
  const draft = {
    id: `custom-${Date.now().toString(36)}`,
    serial,
    title: "Custom Mutual Agreement",
    subtitle: "Define parties, consideration, confirmation gates & conditional rights",
    category: "Custom",
    summary: "Both parties record their mutual exchange of consideration, verification proof, and settlement rules.",
    governingNote: "Signed off-chain with Tezos Ed25519 keys. Export to SmartPy for on-chain escrow.",
    cureWindowHours: 48,
    linkedVoteHash: "",
    parties: [
      { id: "partyA", name: kpA.label || "Party A (Principal)", role: "Principal", roleType: "principal", tz1: kpA.tz1, edpk: kpA.edpk, mustSign: true },
      { id: "partyB", name: "Party B (Maker)", role: "Maker", roleType: "maker", tz1: kpB.tz1, edpk: kpB.edpk, mustSign: true },
      { id: "arbiter", name: "Neutral Arbiter", role: "Arbiter", roleType: "arbiter", tz1: kpArb.tz1, edpk: kpArb.edpk, mustSign: false },
    ],
    obligations: [
      {
        id: "ob-1",
        code: "M1",
        title: "Initial Deposit",
        kind: "payment",
        fromPartyId: "partyA",
        toPartyId: "partyB",
        verifierPartyId: "partyB",
        description: "Upfront deposit to initiate work.",
        amount: 100,
        currency: "XTZ",
        dueDate: "2027-01-10",
        dependsOn: [],
        acceptanceCriteria: ["Deposit reference confirmed"],
      },
      {
        id: "ob-2",
        code: "M2",
        title: "Primary Deliverable",
        kind: "deliverable",
        fromPartyId: "partyB",
        toPartyId: "partyA",
        verifierPartyId: "partyA",
        description: "Deliver sealed work artifact with SHA-256 fingerprint.",
        amount: null,
        currency: "",
        dueDate: "2027-01-20",
        dependsOn: ["ob-1"],
        acceptanceCriteria: ["Deliverable SHA-256 matches agreed spec"],
      },
    ],
    splits: [],
  };
  const keypairs = { partyA: kpA, partyB: kpB, arbiter: kpArb };
  const deal = await createSignedDeal({ draft, creatorPartyId: "partyA", keypair: kpA });
  appState.activeActorId = "partyA";
  appState.editing = true;
  appState.editDraft = structuredClone(draft);
  appState.tab = "sheet";
  await refreshActiveDeal(deal, keypairs);
}

async function openStory(storyId) {
  const story = appState.stories.find((s) => s.id === storyId);
  if (!story) return;
  appState.editing = false;
  appState.stagedDeliveries = {};
  appState.recheckMatches = {};
  // Place user directly into the most interesting actor hat for live stories!
  if (storyId === "story-osfd-live") {
    appState.activeActorId = "steward";
    appState.tab = "execute";
  } else if (storyId === "story-arbiter-live") {
    appState.activeActorId = "arbiter";
    appState.tab = "execute";
  } else {
    appState.activeActorId = story.deal.events[0]?.actorPartyId || null;
    appState.tab = "sheet";
  }
  await refreshActiveDeal(structuredClone(story.deal), { ...story.keypairs });
  showToast(`Opened signed story: "${story.headline}"`);
}

// ---- Signing & Execution Actions ----

function getActiveKeypair() {
  const kp = appState.activeKeypairs[appState.activeActorId];
  if (!kp) {
    showToast("No private signing key loaded for this party. Switch to a Tabletop seat or bind your Personal Tezos Pocket Key.");
    return null;
  }
  return kp;
}

async function handleSignTerms() {
  const kp = getActiveKeypair();
  if (!kp || !appState.activeDeal) return;
  try {
    const wasExecuted = appState.activeState.allSigned;
    const next = await appendDealEvent({
      deal: appState.activeDeal,
      kind: "SIGN",
      actorPartyId: appState.activeActorId,
      payload: { termsHash: appState.activeState.currentTermsHash },
      keypair: kp,
    });
    const nextState = deriveDealState(next);
    if (!wasExecuted && nextState.allSigned) {
      audio.bell();
      showToast("ALL REQUIRED PARTIES COUNTERSIGNED — DEAL IS NOW EXECUTED!");
    } else {
      audio.stamp();
      const who = appState.activeState.partyMap.get(appState.activeActorId)?.name;
      showToast(`${who} inked Tezos Ed25519 signature onto current terms.`);
    }
    await refreshActiveDeal(next, appState.activeKeypairs, { stampPop: true });
  } catch (err) {
    showToast(`Sign blocked: ${err.message}`);
  }
}

async function handleSignAllTabletop() {
  if (!appState.activeDeal) return;
  let deal = appState.activeDeal;
  let st = deriveDealState(deal);
  let count = 0;
  try {
    for (const p of st.requiredSigners) {
      if (st.signedPartyIds.has(p.id)) continue;
      const kp = appState.activeKeypairs[p.id];
      if (!kp) continue;
      deal = await appendDealEvent({
        deal,
        kind: "SIGN",
        actorPartyId: p.id,
        payload: { termsHash: st.currentTermsHash },
        keypair: kp,
      });
      st = deriveDealState(deal);
      count += 1;
    }
    if (count > 0) {
      audio.bell();
      showToast(`Signed ${count} remaining seat(s) with real Tezos Ed25519 keys — Deal Executed!`);
      appState.tab = "execute";
      await refreshActiveDeal(deal, appState.activeKeypairs, { stampPop: true });
    }
  } catch (err) {
    showToast(`Error signing all: ${err.message}`);
  }
}

async function handleSaveAmendment() {
  const kp = getActiveKeypair();
  if (!kp || !appState.editDraft || !appState.activeDeal) return;
  try {
    const snapshot = extractTermsSnapshot(appState.editDraft);
    const termsHash = await computeTermsHash(snapshot);
    if (termsHash === appState.activeState.currentTermsHash) {
      appState.editing = false;
      render();
      showToast("No changes to amend.");
      return;
    }
    const next = await appendDealEvent({
      deal: appState.activeDeal,
      kind: "AMEND",
      actorPartyId: appState.activeActorId,
      payload: { terms: snapshot, termsHash, note: "Terms revised during negotiation" },
      keypair: kp,
    });
    appState.editing = false;
    appState.editDraft = null;
    audio.stamp();
    showToast("Amendment signed onto hash chain. All parties must sign the new Terms SHA-256.");
    await refreshActiveDeal(next, appState.activeKeypairs, { stampPop: true });
  } catch (err) {
    showToast(`Amendment failed: ${err.message}`);
  }
}

async function handleFund(obligationId, formEl) {
  const kp = getActiveKeypair();
  if (!kp) return;
  const ref = formEl.querySelector('[name="reference"]')?.value?.trim() || `sim-ref-${Date.now().toString(36)}`;
  const note = formEl.querySelector('[name="note"]')?.value?.trim() || "";
  const ob = appState.activeState.obligationMap.get(obligationId);
  try {
    const next = await appendDealEvent({
      deal: appState.activeDeal,
      kind: "FUND",
      actorPartyId: appState.activeActorId,
      payload: { obligationId, amount: ob.amount, currency: ob.currency, reference: ref, note },
      keypair: kp,
    });
    audio.stamp();
    showToast(`Recorded funding (${ob.amount} ${ob.currency}) for ${ob.code}. Awaiting recipient confirmation.`);
    await refreshActiveDeal(next);
  } catch (err) {
    showToast(`Funding error: ${err.message}`);
  }
}

async function handleStageFile(obligationId, fileName, bytes) {
  const ob = appState.activeState.obligationMap.get(obligationId);
  if (!ob) return;
  const rawBytes = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const sha = await sha256BytesHex(rawBytes);
  let evalReceipt = null;
  if (ob.evalSpec) {
    evalReceipt = await evaluateAcceptanceFile({ fileName, bytes: rawBytes, spec: ob.evalSpec });
  }
  appState.stagedDeliveries[obligationId] = {
    ...(appState.stagedDeliveries[obligationId] || {}),
    fileName,
    fileSha256: sha,
    fileSize: rawBytes.length,
    evalReceipt,
  };
  render();
  if (evalReceipt) {
    showToast(evalReceipt.passed ? `Automated Gate PASSED: ${evalReceipt.summary}` : `Automated Gate FAILED: ${evalReceipt.summary}`);
  } else {
    showToast(`Computed SHA-256 for ${fileName} (${shortHash(sha, 14)}) — ready to seal delivery.`);
  }
}

async function handleDeliver(obligationId, noteText) {
  const kp = getActiveKeypair();
  if (!kp) return;
  const ob = appState.activeState.obligationMap.get(obligationId);
  const staged = appState.stagedDeliveries[obligationId] || {};
  let artifactSha256 = staged.fileSha256 || "";
  let artifactName = staged.fileName || "";
  let artifactSize = staged.fileSize || 0;
  if (!artifactSha256 && noteText) {
    artifactSha256 = await sha256BytesHex(enc.encode(`${obligationId}:${noteText}`));
    artifactName = "signed-attestation.txt";
    artifactSize = enc.encode(noteText).length;
  }
  try {
    const next = await appendDealEvent({
      deal: appState.activeDeal,
      kind: "DELIVER",
      actorPartyId: appState.activeActorId,
      payload: {
        obligationId,
        note: noteText || "Submitted deliverable for confirmation",
        artifactName,
        artifactSha256,
        artifactSize,
        evalReceipt: staged.evalReceipt || null,
      },
      keypair: kp,
    });
    delete appState.stagedDeliveries[obligationId];
    audio.stamp();
    showToast(`Sealed delivery for ${ob.code} onto Tezos hash chain.`);
    await refreshActiveDeal(next);
  } catch (err) {
    showToast(`Delivery blocked: ${err.message}`);
  }
}

async function handleConfirm(obligationId, noteText) {
  const kp = getActiveKeypair();
  if (!kp) return;
  const ob = appState.activeState.obligationMap.get(obligationId);
  const latestDel = ob.deliveries?.[ob.deliveries.length - 1];
  try {
    const prevVested = appState.activeState.obligations.filter((o) => o.status === "VESTED").length;
    const next = await appendDealEvent({
      deal: appState.activeDeal,
      kind: "CONFIRM",
      actorPartyId: appState.activeActorId,
      payload: {
        obligationId,
        note: noteText || "Confirmed against agreed acceptance criteria",
        verifiedSha256: latestDel?.artifactSha256 || "",
      },
      keypair: kp,
    });
    const nextState = deriveDealState(next);
    const nowVested = nextState.obligations.filter((o) => o.status === "VESTED").length;
    if (nowVested > prevVested) {
      audio.bell();
      showToast(`Confirmed ${ob.code} — conditional Rights/IP obligation AUTO-VESTED!`);
    } else {
      audio.stamp();
      showToast(`Confirmed ${ob.code}! Dependent milestones are now unlocked.`);
    }
    await refreshActiveDeal(next, appState.activeKeypairs, { stampPop: nowVested > prevVested });
  } catch (err) {
    showToast(`Confirmation blocked: ${err.message}`);
  }
}

async function handleRequestCure(obligationId, reason) {
  const kp = getActiveKeypair();
  if (!kp) return;
  const hours = appState.activeState.terms.cureWindowHours || 48;
  const deadline = new Date(Date.now() + hours * 3600 * 1000).toISOString();
  try {
    const next = await appendDealEvent({
      deal: appState.activeDeal,
      kind: "REQUEST_CURE",
      actorPartyId: appState.activeActorId,
      payload: { obligationId, reason, deadline },
      keypair: kp,
    });
    appState.cureOpenFor = null;
    audio.stamp();
    showToast(`Issued formal Cure Notice (${hours}h window). Maker may submit a revised deliverable.`);
    await refreshActiveDeal(next);
  } catch (err) {
    showToast(`Cure notice error: ${err.message}`);
  }
}

async function handleEscalate(obligationId, reason) {
  const kp = getActiveKeypair();
  if (!kp) return;
  try {
    const next = await appendDealEvent({
      deal: appState.activeDeal,
      kind: "ESCALATE",
      actorPartyId: appState.activeActorId,
      payload: { obligationId, reason: reason || "Escalated to designated arbiter for binding determination" },
      keypair: kp,
    });
    appState.escalateOpenFor = null;
    audio.stamp();
    showToast("Dispute escalated to Designated Arbiter.");
    await refreshActiveDeal(next);
  } catch (err) {
    showToast(`Escalation error: ${err.message}`);
  }
}

async function handleArbiterRule(obligationId, decision, makerBps, rationale) {
  const kp = getActiveKeypair();
  if (!kp) return;
  try {
    const next = await appendDealEvent({
      deal: appState.activeDeal,
      kind: "ARBITER_RULING",
      actorPartyId: appState.activeActorId,
      payload: {
        obligationId,
        decision,
        makerBps: Number(makerBps),
        rationale: rationale || `Arbiter issued ${decision.toUpperCase()} ruling`,
      },
      keypair: kp,
    });
    audio.bell();
    showToast(`Arbiter ruling (${decision.toUpperCase()}) sealed onto hash chain!`);
    await refreshActiveDeal(next, appState.activeKeypairs, { stampPop: true });
  } catch (err) {
    showToast(`Arbiter ruling error: ${err.message}`);
  }
}

async function handleCloseDeal() {
  const kp = getActiveKeypair();
  if (!kp) return;
  try {
    const next = await appendDealEvent({
      deal: appState.activeDeal,
      kind: "CLOSE",
      actorPartyId: appState.activeActorId,
      payload: { note: "All consideration exchanged, confirmed, and settled." },
      keypair: kp,
    });
    audio.bell();
    showToast("DEAL SEALED AS SETTLED! Export your Triplicate Certificate or SmartPy contract.");
    await refreshActiveDeal(next, appState.activeKeypairs, { stampPop: true });
  } catch (err) {
    showToast(`Close blocked: ${err.message}`);
  }
}

// ---- Tamper-Test Security Lab (Runs strictly on a scratch clone!) ----
async function runTamperTest(mode) {
  if (!appState.activeDeal) return;
  const clone = structuredClone(appState.activeDeal);
  let attackLabel = "";

  if (mode === "amount") {
    attackLabel = "Altered a past payment obligation amount by +500 without re-signing";
    const ev = clone.events[0];
    const payOb = ev?.payload?.terms?.obligations?.find((o) => o.kind === "payment") || ev?.payload?.terms?.obligations?.[0];
    if (payOb) payOb.amount = (Number(payOb.amount) || 100) + 500;
  } else if (mode === "hash") {
    attackLabel = "Swapped a sealed deliverable's SHA-256 fingerprint (or genesis title) after signing";
    const delEv = clone.events.find((e) => e.kind === "DELIVER");
    if (delEv) {
      delEv.payload.artifactSha256 = "deadbeef".repeat(8);
    } else {
      clone.events[0].payload.terms.title += " [ALTERED]";
    }
  } else if (mode === "drop") {
    attackLabel = "Deleted an intermediate event from the middle of the hash chain";
    if (clone.events.length > 2) {
      clone.events.splice(1, 1);
    } else {
      clone.events[clone.events.length - 1].prevHash = "0000000000000000";
    }
  }

  const report = await verifyEventChain(clone);
  appState.tamperResult = { mode, attackLabel, report };
  render();
  document.getElementById("tamper-report")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  showToast(`Tamper test detected ${report.results.filter((r) => !r.ok).length} broken event(s) immediately.`);
}

// ---- Import / Merge Deal Bundle (.json OR exported Triplicate .html!) ----
async function handleImportFile(file) {
  try {
    const text = await file.text();
    let incoming;
    if (file.name.toLowerCase().endsWith(".html") || text.trim().startsWith("<!doctype") || text.includes("countersign-bundle")) {
      const m = /<script id="countersign-bundle" type="application\/json">([\s\S]*?)<\/script>/i.exec(text);
      if (!m) throw new Error("HTML file does not contain an embedded Countersign bundle");
      incoming = JSON.parse(m[1].replace(/<\\\//g, "</"));
    } else {
      incoming = JSON.parse(text);
    }
    if (incoming?.version !== "countersign/v1" || !Array.isArray(incoming.events)) {
      throw new Error("Not a valid Countersign v1 deal bundle");
    }

    const res = await mergeDealBundles(appState.activeDeal?.id === incoming.id ? appState.activeDeal : null, incoming);
    if (res.status === "INVALID_INCOMING") {
      showToast(`REJECTED: ${res.message}`);
      return;
    }
    if (res.status === "FORK_CONFLICT") {
      showToast(`FORK CONFLICT: ${res.message}`);
      return;
    }
    const dealToLoad = res.deal || incoming;
    // Keep personal pocket key mapped if it matches any party
    const nextKeys = { ...appState.activeKeypairs };
    if (appState.personalPocket) {
      const st = deriveDealState(dealToLoad);
      for (const p of st.terms.parties) {
        if (p.tz1 === appState.personalPocket.keypair.tz1) nextKeys[p.id] = appState.personalPocket.keypair;
      }
    }
    appState.tab = "sheet";
    await refreshActiveDeal(dealToLoad, nextKeys);
    showToast(res.message || `Imported verified deal (${dealToLoad.events.length} signed events).`);
  } catch (err) {
    showToast(`Import failed: ${err.message}`);
  }
}

// ---- Personal Real Tezos Pocket Key ----
async function createPersonalPocket(label = "My Office Pocket") {
  const seed = new Uint8Array(32);
  globalThis.crypto.getRandomValues(seed);
  const { keypairFromSeed } = await import("./crypto.mjs");
  const keypair = await keypairFromSeed(seed, label);
  appState.personalPocket = { keypair, seed };
  render();
  showToast(`Created real Tezos key ${shortTz(keypair.tz1)} in memory. Back it up with a passphrase!`);
}

async function bindPocketToSeat(partyId) {
  if (!appState.personalPocket || !appState.activeDeal) return;
  if (appState.activeState.status === "EXECUTED" || appState.activeState.status === "SETTLED") {
    showToast("Cannot rebind party Tezos addresses after mutual execution.");
    return;
  }
  const kp = getActiveKeypair() || appState.personalPocket.keypair;
  const draft = extractTermsSnapshot(appState.activeState.terms);
  const p = draft.parties.find((x) => x.id === partyId);
  if (!p) return;
  p.tz1 = appState.personalPocket.keypair.tz1;
  p.edpk = appState.personalPocket.keypair.edpk;
  const termsHash = await computeTermsHash(draft);
  const nextKeys = { ...appState.activeKeypairs, [partyId]: appState.personalPocket.keypair };
  // Sign amendment with current actor (or new pocket if rebinding own seat)
  const actorId = appState.activeActorId || partyId;
  const signerKp = actorId === partyId ? appState.personalPocket.keypair : kp;
  const next = await appendDealEvent({
    deal: appState.activeDeal,
    kind: "AMEND",
    actorPartyId: actorId,
    payload: { terms: draft, termsHash, note: `Bound real Tezos key ${p.tz1} to ${p.name}` },
    keypair: signerKp,
  });
  appState.activeActorId = partyId;
  appState.modal = null;
  await refreshActiveDeal(next, nextKeys, { stampPop: true });
  showToast(`Bound your real Tezos key (${shortTz(p.tz1)}) to ${p.name}!`);
}

// ============================================================================
// RENDERERS
// ============================================================================

function renderMasthead() {
  const brandNoun = nounDataUri("office-noun-countersign-desk", { size: 38 });
  return `<header class="masthead">
    <div class="masthead-inner">
      <button class="brand" data-action="go-desk" aria-label="Countersign Home">
        <img src="${brandNoun}" alt="" width="38" height="38" class="brand-mark"/>
        <div>
          <div class="brand-title">Countersign</div>
          <div class="brand-sub">Office Noun · Deal Desk &amp; Tezos Escrow</div>
        </div>
      </button>
      <div class="mast-actions">
        <a href="../" class="btn btn-sm btn-ghost" style="text-decoration:none">← Office Noun</a>
        <span class="pill pill-green" title="All hashing, Ed25519 signing, and CSV/JSON evaluation run locally with zero network calls">● 100% Offline · Tezos Ed25519</span>
        <button class="btn btn-sm" data-action="open-pocket" aria-label="Personal Tezos Key">
          ${appState.personalPocket ? `Key: ${esc(shortTz(appState.personalPocket.keypair.tz1))}` : "My Tezos Key"}
        </button>
        <button class="btn btn-sm" data-action="open-drawer">Saved (${appState.savedDeals.length})</button>
        <button class="btn btn-sm" data-action="trigger-import">Import / Merge</button>
        <button class="btn btn-sm btn-ghost" data-action="toggle-sound" aria-pressed="${audio.enabled}">${audio.enabled ? "Sound On" : "Sound Off"}</button>
      </div>
    </div>
    <nav class="nav-bar" aria-label="Workspace views">
      <div class="nav-inner" role="tablist">
        <button class="nav-tab" role="tab" aria-selected="${appState.tab === "desk"}" data-tab="desk">01 · Blueprints &amp; Stories</button>
        <button class="nav-tab" role="tab" aria-selected="${appState.tab === "sheet"}" data-tab="sheet" ${!appState.activeDeal ? "disabled" : ""}>
          02 · Deal Sheet &amp; Scale
          ${appState.activeState ? `<span class="nav-count">${appState.activeState.signedPartyIds.size}/${appState.activeState.requiredSigners.length}</span>` : ""}
        </button>
        <button class="nav-tab" role="tab" aria-selected="${appState.tab === "execute"}" data-tab="execute" ${!appState.activeDeal ? "disabled" : ""}>
          03 · Execution &amp; Proof Lab
          ${appState.activeState ? `<span class="nav-count">${appState.activeState.completedCount}/${appState.activeState.totalObligations}</span>` : ""}
        </button>
        <button class="nav-tab" role="tab" aria-selected="${appState.tab === "vault"}" data-tab="vault" ${!appState.activeDeal ? "disabled" : ""}>
          04 · Tezos SmartPy &amp; Audit
          ${appState.activeDeal ? `<span class="nav-count">${appState.activeDeal.events.length}</span>` : ""}
        </button>
      </div>
    </nav>
  </header>`;
}

function renderRoleBar() {
  const st = appState.activeState;
  if (!st) return "";
  const activeParty = st.partyMap.get(appState.activeActorId);
  const hats = st.terms.parties
    .map((p) => {
      const signed = st.signedPartyIds.has(p.id);
      const active = p.id === appState.activeActorId;
      const hasKey = Boolean(appState.activeKeypairs[p.id]);
      const avatar = nounDataUri(p.tz1 || p.name, { size: 26 });
      return `<button class="hat-btn" data-action="switch-actor" data-party="${esc(p.id)}" aria-pressed="${active}" title="${esc(p.role)} · ${esc(p.tz1)}">
        <img src="${avatar}" alt="" width="26" height="26"/>
        <span>${esc(p.name)}</span>
        <span class="hat-dot ${signed ? "signed" : ""}" title="${signed ? "Signed latest terms" : "Not yet signed"}"></span>
        ${!hasKey ? `<span class="tiny" style="opacity:.65">(read-only)</span>` : ""}
      </button>`;
    })
    .join("");

  return `<div class="role-bar" role="region" aria-label="Tabletop party role switcher">
    <div>
      <div class="role-bar-label">Tabletop Signing Hat · Acting As</div>
      <div class="mono small" style="margin-top:2px">
        <b>${esc(activeParty?.name || "None")}</b> · ${esc(activeParty?.role || "")} · <span style="opacity:.8">${esc(shortTz(activeParty?.tz1))}</span>
      </div>
    </div>
    <div class="role-hats">${hats}</div>
  </div>`;
}

function renderDeskTab() {
  const filteredBps = BLUEPRINTS.filter((bp) => {
    if (appState.category !== "All" && bp.category !== appState.category) return false;
    if (appState.search.trim()) {
      const q = appState.search.trim().toLowerCase();
      return `${bp.title} ${bp.subtitle} ${bp.category} ${bp.badge} ${bp.summary}`.toLowerCase().includes(q);
    }
    return true;
  });

  const storiesHtml = appState.stories
    .map((story) => {
      const st = deriveDealState(story.deal);
      const avatars = st.terms.parties
        .map((p) => `<img src="${nounDataUri(p.tz1 || p.name, { size: 30 })}" alt="${esc(p.name)}" title="${esc(p.name)} (${esc(p.role)})"/>`)
        .join("");
      const pillClass =
        st.status === "SETTLED" ? "pill-green" : st.disputedCount > 0 ? "pill-red" : "pill-blue";
      return `<article class="story-card">
        <div>
          <div class="row-flex between">
            <span class="pill ${pillClass}">${esc(story.tag)}</span>
            <span class="mono tiny muted">${story.deal.events.length} signed events</span>
          </div>
          <h3>${esc(story.headline)}</h3>
          <p class="small muted" style="margin:0">${esc(story.blurb)}</p>
        </div>
        <div class="row-flex between" style="padding-top:8px;border-top:1px dashed var(--rule)">
          <div class="story-avatars">${avatars}</div>
          <button class="btn btn-sm btn-primary" data-action="open-story" data-story="${esc(story.id)}">Open Story →</button>
        </div>
      </article>`;
    })
    .join("");

  const chipsHtml = BLUEPRINT_CATEGORIES.map(
    (cat) => `<button class="chip" data-action="filter-cat" data-cat="${esc(cat)}" aria-pressed="${appState.category === cat}">${esc(cat)}</button>`
  ).join("");

  const bpHtml = filteredBps
    .map(
      (bp) => `<article class="bp-card">
      <div>
        <div class="row-flex between">
          <span class="pill">${esc(bp.category)}</span>
          <span class="mono tiny" style="color:var(--blue);font-weight:700">${esc(bp.badge)}</span>
        </div>
        <h3>${esc(bp.title)}</h3>
        <p>${esc(bp.subtitle)}</p>
        <div class="mono tiny muted" style="margin-top:8px">${bp.parties.length} parties · ${bp.obligations.length} obligations · ${bp.cureWindowHours}h cure window</div>
      </div>
      <div style="margin-top:6px">
        <button class="btn btn-sm" style="width:100%" data-action="open-blueprint" data-key="${esc(bp.key)}">Draft From Blueprint →</button>
      </div>
    </article>`
    )
    .join("");

  return `
    <section class="hero">
      <div>
        <div class="hero-kicker"><span>● FORM CS-2026</span><span>·</span><span>MULTI-PARTY AGREEMENTS &amp; PROOF OF RESULT</span></div>
        <h1>Put the deal on paper.<br/><em>Verify the work on Tezos.</em></h1>
        <p>Draft multi-party agreements with clear <b>exchange of consideration</b>, lock IP &amp; payouts behind <b>SHA-256 artifact seals</b> and <b>automated CSV/JSON proof gates</b>, handle cure windows &amp; arbiter rulings, and compile straight to a <b>Tezos SmartPy escrow contract</b>.</p>
        <div class="hero-cta">
          <button class="btn btn-primary" data-action="open-story" data-story="story-osfd-live">Try Live OSFD Grant →</button>
          <button class="btn" data-action="open-blank">+ Custom Blank Deal</button>
          <button class="btn btn-ghost" data-action="trigger-import">Import Signed File</button>
        </div>
      </div>
      <div class="hero-visual" aria-label="Triplicate architecture overview">
        <div class="mono tiny muted" style="text-transform:uppercase;letter-spacing:.1em">In Triplicate · Zero Middlemen</div>
        <div class="triplicate-mini w"><span>COPY 1 · WHITE</span><span>TERMS + NOUN SEALS</span></div>
        <div class="triplicate-mini c"><span>COPY 2 · CANARY</span><span>CONSIDERATION + EVAL PROOF</span></div>
        <div class="triplicate-mini p"><span>COPY 3 · PINK</span><span>TEZOS EDSIG HASH CHAIN</span></div>
        <div class="mono tiny muted" style="margin-top:4px">Runs 100% offline. Every signature is real Micheline-packed Ed25519 verifiable by Taquito &amp; SmartPy.</div>
      </div>
    </section>

    <div class="section-head">
      <div>
        <h2>Step Inside a Live Signed Deal</h2>
        <div class="small muted">Real WebCrypto Ed25519 Tezos signatures. Switch party hats to inspect, confirm, cure, or arbitrate.</div>
      </div>
    </div>
    <section class="stories-grid" aria-label="Interactive signed walkthrough stories">${storiesHtml}</section>

    <div class="section-head">
      <div>
        <h2>${BLUEPRINTS.length} Modern Agreement Blueprints</h2>
        <div class="small muted">Engineered for AI commissions, DAO grants, conditional IP transfers, co-creation splits, rights consent &amp; P2P swaps.</div>
      </div>
      <input class="search-input" type="search" placeholder="Search blueprints…" value="${esc(appState.search)}" data-action="search-bp" aria-label="Search blueprints"/>
    </div>
    <div class="filter-bar">
      <div class="chips" role="group" aria-label="Filter blueprints by category">${chipsHtml}</div>
      <span class="mono tiny muted">${filteredBps.length} of ${BLUEPRINTS.length} shown</span>
    </div>
    <section class="blueprints-grid" aria-label="Modern agreement blueprints">${bpHtml}</section>
  `;
}

function renderConsiderationScale(st) {
  const totalsTiles = [
    `<div class="stat-tile"><div class="k">Obligations Finalized</div><div class="v">${st.completedCount} / ${st.totalObligations}</div></div>`,
    `<div class="stat-tile"><div class="k">Required Signatures</div><div class="v">${st.signedPartyIds.size} / ${st.requiredSigners.length}</div></div>`,
    ...st.considerationTotals.map(
      (t) => `<div class="stat-tile">
        <div class="k">${esc(t.currency)} Consideration</div>
        <div class="v">${t.confirmed} <span class="tiny muted">/ ${t.promised}</span></div>
        <div class="mono tiny muted">Funded: ${t.funded}${t.refunded ? ` · Refunded: ${t.refunded}` : ""}</div>
      </div>`
    ),
  ].join("");

  const partyCards = st.partyScale
    .map(({ party, giving, receiving, signed, staleSignature }) => {
      const avatar = nounDataUri(party.tz1 || party.name, { size: 52 });
      const roleMeta = ROLE_TYPES[party.roleType] || { label: party.role, color: "#171614" };
      const sigPill = signed
        ? `<span class="pill pill-green">✓ Inked</span>`
        : staleSignature
        ? `<span class="pill pill-red">Stale Sig · Re-Sign</span>`
        : party.mustSign
        ? `<span class="pill pill-amber">Awaiting Sign</span>`
        : `<span class="pill">Observer</span>`;

      const renderItems = (list) =>
        list.length
          ? list
              .map((ob) => {
                const done = ["CONFIRMED", "VESTED", "RESOLVED"].includes(ob.status);
                const warn = ["CURE_REQUESTED", "DISPUTED"].includes(ob.status);
                const kindMeta = CONSIDERATION_KINDS[ob.kind] || { icon: "•" };
                const amt = ob.amount ? ` (${ob.amount} ${ob.currency})` : "";
                return `<li class="scale-item ${done ? "done" : warn ? "warn" : ""}">
                  <span class="mono tiny"><b>${esc(ob.code)}</b> ${kindMeta.icon}</span> ${esc(ob.title)}${esc(amt)}
                  <div class="mono tiny muted">${esc(ob.status)}</div>
                </li>`;
              })
              .join("")
          : `<li class="tiny muted">No direct items</li>`;

      return `<article class="party-card">
        <div class="party-top">
          <img src="${avatar}" alt="${esc(party.name)}" width="52" height="52" class="party-noun"/>
          <div style="min-width:0;flex:1">
            <div class="row-flex between" style="gap:6px">
              <b>${esc(party.name)}</b>
              ${sigPill}
            </div>
            <div class="tiny" style="color:${roleMeta.color};font-weight:700">${esc(party.role)}</div>
            <div class="mono tiny muted" style="word-break:break-all">${esc(party.tz1)}</div>
          </div>
        </div>
        <div class="scale-cols">
          <div>
            <div class="mono tiny muted" style="text-transform:uppercase;letter-spacing:.06em">Puts In →</div>
            <ul class="scale-list">${renderItems(giving)}</ul>
          </div>
          <div>
            <div class="mono tiny muted" style="text-transform:uppercase;letter-spacing:.06em">← Receives</div>
            <ul class="scale-list">${renderItems(receiving)}</ul>
          </div>
        </div>
      </article>`;
    })
    .join("");

  let splitSection = "";
  if (st.terms.splits?.length) {
    const colors = ["#145940", "#1d4ed8", "#c43628", "#9a5b08", "#5b21b6"];
    const barSegs = st.terms.splits
      .map((s, i) => {
        const pct = (Number(s.bps) / 100).toFixed(1);
        return `<div class="split-seg" style="width:${pct}%;background:${colors[i % colors.length]}" title="${esc(s.label)}: ${pct}%">${esc(pct)}%</div>`;
      })
      .join("");
    const legend = st.terms.splits
      .map((s, i) => `<span class="mono tiny"><span style="color:${colors[i % colors.length]}">■</span> ${esc(s.label)} (${(s.bps / 100).toFixed(2)}% / ${s.bps} bps)</span>`)
      .join(" &nbsp;·&nbsp; ");
    splitSection = `<div style="margin-top:16px;padding-top:14px;border-top:1px dashed var(--rule)">
      <div class="row-flex between">
        <span class="mono small"><b>Codified Tezos Revenue Split</b></span>
        <span class="pill ${st.splitTotalBps === 10000 ? "pill-green" : "pill-red"}">${(st.splitTotalBps / 100).toFixed(2)}% (${st.splitTotalBps} / 10000 bps)</span>
      </div>
      <div class="split-bar">${barSegs}</div>
      <div>${legend}</div>
    </div>`;
  }

  return `<section class="sheet sheet-canary">
    <div class="sheet-strip"><span>COPY 2 · CANARY · EXCHANGE OF CONSIDERATION SCALE</span><b>BALANCED MUTUAL PROMISES</b></div>
    <div class="totals-ribbon">${totalsTiles}</div>
    <div class="scale-grid">${partyCards}</div>
    ${splitSection}
  </section>`;
}

function renderInlineEditor() {
  const d = appState.editDraft;
  if (!d) return "";

  const partyRows = d.parties
    .map(
      (p, idx) => `<div class="form-grid" style="padding:10px;border:1px solid var(--rule);background:var(--paper-soft);margin-bottom:8px">
      <div class="field"><label>Party Name</label><input data-ed="party" data-idx="${idx}" data-field="name" value="${esc(p.name)}"/></div>
      <div class="field"><label>Role Label</label><input data-ed="party" data-idx="${idx}" data-field="role" value="${esc(p.role)}"/></div>
      <div class="field"><label>Role Type</label>
        <select data-ed="party" data-idx="${idx}" data-field="roleType">
          ${Object.entries(ROLE_TYPES)
            .map(([k, v]) => `<option value="${k}" ${p.roleType === k ? "selected" : ""}>${esc(v.label)}</option>`)
            .join("")}
        </select>
      </div>
      <div class="field"><label>Must Sign / Remove</label>
        <div class="row-flex" style="margin-top:4px">
          <label class="small" style="text-transform:none"><input type="checkbox" data-ed="party-chk" data-idx="${idx}" ${p.mustSign ? "checked" : ""}/> Required Signer</label>
          ${d.parties.length > 2 ? `<button class="btn btn-sm btn-ghost" data-action="ed-del-party" data-idx="${idx}">Remove</button>` : ""}
        </div>
      </div>
    </div>`
    )
    .join("");

  const obRows = d.obligations
    .map((o, idx) => {
      const partyOpts = (selectedId) =>
        d.parties.map((p) => `<option value="${esc(p.id)}" ${p.id === selectedId ? "selected" : ""}>${esc(p.name)}</option>`).join("");
      const depChecks = d.obligations
        .filter((other) => other.id !== o.id)
        .map(
          (other) =>
            `<label class="small" style="text-transform:none;margin-right:10px"><input type="checkbox" data-ed="ob-dep" data-idx="${idx}" data-dep="${esc(other.id)}" ${(o.dependsOn || []).includes(other.id) ? "checked" : ""}/> ${esc(other.code)}</label>`
        )
        .join("");

      return `<div style="padding:12px;border:1.5px solid var(--ink);background:var(--paper);margin-bottom:10px">
        <div class="row-flex between" style="margin-bottom:8px">
          <span class="mono small"><b>${esc(o.code)}</b> · Obligation #${idx + 1}</span>
          ${d.obligations.length > 1 ? `<button class="btn btn-sm btn-ghost" data-action="ed-del-ob" data-idx="${idx}">Remove</button>` : ""}
        </div>
        <div class="form-grid">
          <div class="field"><label>Code</label><input data-ed="ob" data-idx="${idx}" data-field="code" value="${esc(o.code)}"/></div>
          <div class="field"><label>Title</label><input data-ed="ob" data-idx="${idx}" data-field="title" value="${esc(o.title)}"/></div>
          <div class="field"><label>Consideration Type</label>
            <select data-ed="ob" data-idx="${idx}" data-field="kind">
              ${Object.entries(CONSIDERATION_KINDS)
                .map(([k, v]) => `<option value="${k}" ${o.kind === k ? "selected" : ""}>${esc(v.label)}</option>`)
                .join("")}
            </select>
          </div>
          <div class="field"><label>From Party (Delivers/Pays)</label><select data-ed="ob" data-idx="${idx}" data-field="fromPartyId">${partyOpts(o.fromPartyId)}</select></div>
          <div class="field"><label>To Party (Receives)</label><select data-ed="ob" data-idx="${idx}" data-field="toPartyId">${partyOpts(o.toPartyId)}</select></div>
          <div class="field"><label>Appointed Confirmer / Verifier</label><select data-ed="ob" data-idx="${idx}" data-field="verifierPartyId">${partyOpts(o.verifierPartyId || o.toPartyId)}</select></div>
          <div class="field"><label>Amount (Optional)</label><input type="number" step="any" data-ed="ob" data-idx="${idx}" data-field="amount" value="${o.amount ?? ""}"/></div>
          <div class="field"><label>Currency</label><input data-ed="ob" data-idx="${idx}" data-field="currency" value="${esc(o.currency || "")}" placeholder="XTZ, USD, UNITS"/></div>
          <div class="field"><label>Due Date</label><input type="date" data-ed="ob" data-idx="${idx}" data-field="dueDate" value="${esc(o.dueDate || "")}"/></div>
        </div>
        <div class="field" style="margin-top:8px"><label>Description</label><textarea data-ed="ob" data-idx="${idx}" data-field="description">${esc(o.description)}</textarea></div>
        <div class="form-grid" style="margin-top:8px">
          <div class="field"><label>Locked Until Upstream Gates Confirm</label><div style="padding-top:4px">${depChecks || `<span class="tiny muted">None</span>`}</div></div>
          <div class="field"><label>Conditional Rights / License Scope</label><input data-ed="ob" data-idx="${idx}" data-field="licenseScope" value="${esc(o.licenseScope || "")}" placeholder="e.g. Full IP vests upon final payment"/></div>
          <div class="field"><label>Auto-Vest Rule</label><label class="small" style="text-transform:none;padding-top:6px"><input type="checkbox" data-ed="ob-autovest" data-idx="${idx}" ${o.autoVestOnDependencies ? "checked" : ""}/> Auto-vest when upstream dependencies confirm</label></div>
        </div>
      </div>`;
    })
    .join("");

  return `<section class="sheet" style="border-color:var(--blue);border-width:2px">
    <div class="sheet-strip"><span>NEGOTIATION &amp; AMENDMENT COMPOSER</span><b>SAVING APPENDS A SIGNED AMENDMENT EVENT</b></div>
    <div class="form-grid">
      <div class="field"><label>Deal Title</label><input data-ed="root" data-field="title" value="${esc(d.title)}"/></div>
      <div class="field"><label>Subtitle</label><input data-ed="root" data-field="subtitle" value="${esc(d.subtitle)}"/></div>
      <div class="field"><label>Cure Window (Hours)</label><input type="number" min="1" max="720" data-ed="root" data-field="cureWindowHours" value="${esc(d.cureWindowHours)}"/></div>
      <div class="field"><label>Linked OSFD / Roll Call Vote Hash (Optional)</label><input data-ed="root" data-field="linkedVoteHash" value="${esc(d.linkedVoteHash || "")}"/></div>
    </div>
    <div class="field" style="margin-top:10px"><label>Executive Summary</label><textarea data-ed="root" data-field="summary">${esc(d.summary)}</textarea></div>

    <h3 class="serif" style="margin:18px 0 8px">Parties (${d.parties.length})</h3>
    ${partyRows}
    <button class="btn btn-sm" data-action="ed-add-party">+ Add Party (Generates Real Tezos tz1 Key)</button>

    <h3 class="serif" style="margin:18px 0 8px">Obligations &amp; Gates (${d.obligations.length})</h3>
    ${obRows}
    <button class="btn btn-sm" data-action="ed-add-ob">+ Add Obligation</button>

    <div class="row-flex" style="margin-top:18px;padding-top:14px;border-top:1.5px solid var(--ink)">
      <button class="btn btn-blue" data-action="save-amendment">Sign &amp; Record Amendment</button>
      <button class="btn btn-ghost" data-action="cancel-edit">Cancel</button>
      <span class="small muted">Amending terms invalidates prior signatures until every required party signs the updated SHA-256 hash.</span>
    </div>
  </section>`;
}

function renderSheetTab() {
  const st = appState.activeState;
  if (!st) return "";
  const sealColor = st.status === "SETTLED" ? "#145940" : st.status === "EXECUTED" ? "#1d4ed8" : "#c43628";
  const sealSvg = renderNotarySealSvg({
    label: st.status,
    serial: st.terms.serial,
    hashShort: st.tipHash.slice(0, 8),
    color: sealColor,
  });

  const actor = st.partyMap.get(appState.activeActorId);
  const actorSigned = st.signedPartyIds.has(appState.activeActorId);
  const canAmend = st.status !== "EXECUTED" && st.status !== "SETTLED";

  return `
    ${renderRoleBar()}
    <section class="sheet">
      <div class="sheet-strip">
        <span>COPY 1 · WHITE · MASTER AGREEMENT · ${esc(st.terms.serial)}</span>
        <b>TERMS SHA-256: ${esc(shortHash(st.currentTermsHash, 16))}${st.revisionCount ? ` · REV ${st.revisionCount}` : ""}</b>
      </div>
      <div class="deal-header">
        <div style="flex:1;min-width:260px">
          <div class="row-flex" style="margin-bottom:6px">
            <span class="pill ${st.status === "SETTLED" || st.status === "EXECUTED" ? "pill-green" : "pill-amber"}">${esc(st.status)}</span>
            <span class="pill">${esc(st.terms.category)}</span>
            <span class="pill">Cure Window: ${st.terms.cureWindowHours}h</span>
            ${st.terms.linkedVoteHash ? `<span class="pill pill-blue">OSFD Vote Linked</span>` : ""}
          </div>
          <h1>${esc(st.terms.title)}</h1>
          <div class="muted">${esc(st.terms.subtitle)}</div>
          <p style="margin:12px 0 8px">${esc(st.terms.summary)}</p>
          ${st.terms.linkedVoteHash ? `<div class="mono tiny" style="color:var(--blue)">Linked Vote Digest: ${esc(st.terms.linkedVoteHash)}</div>` : ""}
          <div class="small muted" style="margin-top:6px">${esc(st.terms.governingNote)}</div>
        </div>
        <div class="seal-box ${appState.stampPop ? "stamp-pop" : ""}">${sealSvg}</div>
      </div>

      <div class="row-flex" style="margin-top:16px;padding-top:14px;border-top:1.5px solid var(--ink)">
        ${
          !st.allSigned
            ? `
              <button class="btn btn-green" data-action="sign-terms" ${actorSigned || !appState.activeKeypairs[appState.activeActorId] ? "disabled" : ""}>
                ${actorSigned ? `✓ ${esc(actor?.name)} Signed` : `✎ Countersign as ${esc(actor?.name)}`}
              </button>
              <button class="btn btn-primary" data-action="sign-all-tabletop">Sign All Remaining Seats (Tabletop)</button>
            `
            : `<button class="btn btn-primary" data-tab="execute">Go to Execution &amp; Proof Lab →</button>`
        }
        ${canAmend ? `<button class="btn" data-action="toggle-edit">${appState.editing ? "Close Editor" : "✎ Edit / Amend Terms"}</button>` : ""}
        <button class="btn btn-ghost" data-tab="vault">Tezos SmartPy &amp; Export</button>
      </div>
    </section>

    ${appState.editing ? renderInlineEditor() : ""}
    ${renderConsiderationScale(st)}
  `;
}

function renderEvalTable(receipt) {
  if (!receipt) return "";
  const rows = (receipt.ruleResults || [])
    .map(
      (r) => `<tr>
      <td><b>${esc(r.label)}</b></td>
      <td class="mono">${esc(r.expected)}</td>
      <td class="mono">${esc(r.actual)}</td>
      <td class="mono" style="color:${r.passed ? "var(--green)" : "var(--red)"};font-weight:700">${r.passed ? "✓ PASS" : "✕ FAIL"}</td>
    </tr>`
    )
    .join("");
  return `<div style="margin-top:8px;padding:10px;border:1.5px solid ${receipt.passed ? "var(--green)" : "var(--red)"};background:${receipt.passed ? "var(--green-bg)" : "var(--red-bg)"}">
    <div class="row-flex between">
      <span class="mono small" style="font-weight:700;color:${receipt.passed ? "var(--green)" : "var(--red)"}">${esc(receipt.summary)}</span>
      <span class="mono tiny muted">${esc(receipt.fileName)} · sha256:${esc(shortHash(receipt.fileSha256, 12))}</span>
    </div>
    <table class="eval-table">
      <thead><tr><th>Rule</th><th>Expected</th><th>Observed</th><th>Gate</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
  </div>`;
}

function renderObligationCard(ob, st) {
  const fromParty = st.partyMap.get(ob.fromPartyId);
  const toParty = st.partyMap.get(ob.toPartyId);
  const verParty = st.partyMap.get(ob.verifierPartyId || ob.toPartyId);
  const kindMeta = CONSIDERATION_KINDS[ob.kind] || { label: ob.kind, icon: "•" };
  const actorId = appState.activeActorId;
  const isFinal = ["CONFIRMED", "VESTED", "RESOLVED"].includes(ob.status);
  const depCodes = (ob.dependsOn || []).map((id) => st.obligationMap.get(id)?.code || id);

  const statusPillClass = isFinal
    ? "pill-green"
    : ["CURE_REQUESTED", "DISPUTED"].includes(ob.status)
    ? "pill-red"
    : ["DELIVERED", "FUNDED"].includes(ob.status)
    ? "pill-blue"
    : "pill";

  const latestDel = ob.deliveries?.[ob.deliveries.length - 1];
  const latestCure = ob.cureNotices?.[ob.cureNotices.length - 1];
  const staged = appState.stagedDeliveries[ob.id];
  const recheck = appState.recheckMatches[ob.id];

  // Build role-contextual action controls
  let actionHtml = "";
  if (!st.allSigned) {
    actionHtml = `<div class="small muted">Waiting for all required parties to countersign the Deal Sheet before execution begins.</div>`;
  } else if (!ob.unlocked) {
    actionHtml = `<div class="mono small muted">🔒 LOCKED — Automatically unlocks when upstream gate(s) confirm: <b>${esc(depCodes.join(", "))}</b></div>`;
  } else if (ob.status === "VESTED") {
    actionHtml = `<div class="mono small" style="color:var(--green)">✓ AUTOMATICALLY VESTED — Upstream gates (${esc(depCodes.join(", "))}) confirmed! ${esc(ob.licenseScope)}</div>`;
  } else if (ob.status === "CONFIRMED") {
    actionHtml = `<div class="mono small" style="color:var(--green)">✓ CONFIRMED by ${esc(st.partyMap.get(ob.confirmation?.actorPartyId)?.name)} · ${esc(fmtDate(ob.confirmation?.at))}${ob.confirmation?.note ? ` — "${esc(ob.confirmation.note)}"` : ""}</div>`;
  } else if (ob.status === "RESOLVED" && ob.ruling) {
    actionHtml = `<div class="mono small" style="color:var(--purple)">⚖ ARBITER RULING (${esc(ob.ruling.decision.toUpperCase())} · ${(ob.ruling.makerBps / 100).toFixed(1)}% to maker) by ${esc(st.partyMap.get(ob.ruling.actorPartyId)?.name)} — "${esc(ob.ruling.rationale)}"</div>`;
  } else {
    // Active unlocked step!
    const parts = [];

    // 1. Payer funding payment
    if (ob.kind === "payment" && (ob.status === "PENDING" || ob.status === "CURE_REQUESTED")) {
      if (actorId === ob.fromPartyId) {
        parts.push(`<form class="action-panel" data-form="fund" data-ob="${esc(ob.id)}">
          <div class="mono small"><b>Record Payment / Escrow Funding</b> (${esc(ob.amount)} ${esc(ob.currency)})</div>
          <div class="form-grid">
            <div class="field"><label>Payment / Tezos Op Reference</label><input name="reference" placeholder="e.g. oo7f3c91... or Wire #4021" required/></div>
            <div class="field"><label>Note</label><input name="note" placeholder="Optional memo"/></div>
          </div>
          <div><button type="submit" class="btn btn-blue btn-sm">✎ Sign Funding Record</button></div>
        </form>`);
      } else {
        parts.push(`<div class="action-panel"><div class="row-flex between">
          <span class="small">Waiting for <b>${esc(fromParty?.name)}</b> to fund ${esc(ob.amount)} ${esc(ob.currency)}.</span>
          ${appState.activeKeypairs[ob.fromPartyId] ? `<button class="btn btn-sm" data-action="switch-actor" data-party="${esc(ob.fromPartyId)}">Switch to ${esc(fromParty?.name)}</button>` : ""}
        </div></div>`);
      }
    }

    // 2. Maker delivering artifact / eval gate / access / covenant
    if (ob.kind !== "payment" && (ob.status === "PENDING" || ob.status === "CURE_REQUESTED")) {
      if (actorId === ob.fromPartyId) {
        parts.push(`<div class="action-panel">
          <div class="mono small"><b>${ob.status === "CURE_REQUESTED" ? "Submit Revised Cure Delivery" : "Seal Delivery & Proof of Result"}</b></div>
          <div class="dropzone" data-dropzone="${esc(ob.id)}">
            <div class="mono small"><b>Drop ANY real file here to compute SHA-256${ob.evalSpec ? " & run automated JSON/CSV acceptance check" : ""}</b></div>
            <div class="tiny muted" style="margin-top:4px">File stays 100% local in your browser — only its cryptographic SHA-256 fingerprint${ob.evalSpec ? " + gate counts" : ""} enter the deal ledger.</div>
            <div class="row-flex" style="justify-content:center;margin-top:10px">
              <label class="btn btn-sm">Choose File<input type="file" class="sr-only" data-file-ob="${esc(ob.id)}"/></label>
              ${
                ob.evalSpec
                  ? `<button type="button" class="btn btn-sm btn-red" data-action="gen-eval" data-ob="${esc(ob.id)}" data-pass="0">Test Failing Sample</button>
                     <button type="button" class="btn btn-sm btn-green" data-action="gen-eval" data-ob="${esc(ob.id)}" data-pass="1">Test Passing Sample</button>`
                  : `<button type="button" class="btn btn-sm" data-action="gen-sample-artifact" data-ob="${esc(ob.id)}">Generate Sample File Hash</button>`
              }
            </div>
          </div>
          ${
            staged
              ? `<div class="mono tiny" style="padding:8px;background:var(--paper);border:1px solid var(--ink);word-break:break-all">
                  Staged Artifact: <b>${esc(staged.fileName)}</b> (${staged.fileSize} bytes) · sha256:<code>${esc(staged.fileSha256)}</code>
                 </div>`
              : ""
          }
          ${staged?.evalReceipt ? renderEvalTable(staged.evalReceipt) : ""}
          <div class="field">
            <label>Delivery Note</label>
            <input id="del-note-${esc(ob.id)}" placeholder="Describe what was delivered or fixed…"/>
          </div>
          <div class="row-flex">
            <button class="btn btn-blue btn-sm" data-action="submit-delivery" data-ob="${esc(ob.id)}">✎ Sign &amp; Seal Delivery</button>
          </div>
        </div>`);
      } else {
        parts.push(`<div class="action-panel"><div class="row-flex between">
          <span class="small">Waiting for <b>${esc(fromParty?.name)}</b> to seal delivery for ${esc(ob.code)}.</span>
          ${appState.activeKeypairs[ob.fromPartyId] ? `<button class="btn btn-sm" data-action="switch-actor" data-party="${esc(ob.fromPartyId)}">Switch to ${esc(fromParty?.name)}</button>` : ""}
        </div></div>`);
      }
    }

    // 3. Verifier / Recipient confirmation OR Cure Request OR Escalation
    if (ob.status === "DELIVERED" || ob.status === "FUNDED") {
      const verifierId = ob.verifierPartyId || ob.toPartyId;
      if (actorId === verifierId) {
        parts.push(`<div class="action-panel">
          <div class="mono small"><b>Inspection &amp; Confirmation Desk (${esc(verParty?.name)})</b></div>
          ${
            latestDel?.artifactSha256
              ? `<div class="row-flex">
                  <label class="btn btn-sm btn-ghost">Verify Received File Hash<input type="file" class="sr-only" data-recheck-ob="${esc(ob.id)}"/></label>
                  ${
                    recheck
                      ? `<span class="pill ${recheck.ok ? "pill-green" : "pill-red"}">${recheck.ok ? `✓ Exact SHA-256 Match (${esc(recheck.fileName)})` : `✕ Hash Mismatch! File differs from sealed delivery`}</span>`
                      : `<span class="tiny muted">Optionally drop the file you received to verify bit-for-bit SHA-256 match.</span>`
                  }
                </div>`
              : ""
          }
          <div class="field"><label>Confirmation Note</label><input id="conf-note-${esc(ob.id)}" placeholder="Verified against agreed acceptance criteria"/></div>
          <div class="row-flex">
            <button class="btn btn-green btn-sm" data-action="confirm-ob" data-ob="${esc(ob.id)}">✓ Confirm &amp; Stamp ${esc(ob.code)}</button>
            <button class="btn btn-red btn-sm" data-action="open-cure" data-ob="${esc(ob.id)}">✕ Request Cure</button>
            ${st.arbiterParty ? `<button class="btn btn-sm btn-ghost" data-action="open-escalate" data-ob="${esc(ob.id)}">⚖ Escalate to Arbiter</button>` : ""}
          </div>
          ${
            appState.cureOpenFor === ob.id
              ? `<div style="padding-top:8px;border-top:1px dashed var(--red);display:grid;gap:8px">
                  <div class="field"><label>Specific Defect / Cure Requirement (${st.terms.cureWindowHours}h Cure Window)</label><textarea id="cure-reason-${esc(ob.id)}" placeholder="Explain exactly what failed acceptance criteria and must be fixed…"></textarea></div>
                  <div class="row-flex">
                    <button class="btn btn-red btn-sm" data-action="submit-cure" data-ob="${esc(ob.id)}">✎ Sign Cure Notice</button>
                    <button class="btn btn-sm btn-ghost" data-action="close-inline">Cancel</button>
                  </div>
                </div>`
              : ""
          }
          ${
            appState.escalateOpenFor === ob.id
              ? `<div style="padding-top:8px;border-top:1px dashed var(--purple);display:grid;gap:8px">
                  <div class="field"><label>Reason for Arbiter Escalation</label><textarea id="esc-reason-${esc(ob.id)}" placeholder="Summarize the deadlock for ${esc(st.arbiterParty?.name)}…"></textarea></div>
                  <div class="row-flex">
                    <button class="btn btn-sm btn-primary" data-action="submit-escalate" data-ob="${esc(ob.id)}">⚖ Sign Escalation</button>
                    <button class="btn btn-sm btn-ghost" data-action="close-inline">Cancel</button>
                  </div>
                </div>`
              : ""
          }
        </div>`);
      } else {
        parts.push(`<div class="action-panel"><div class="row-flex between">
          <span class="small">Submitted! Waiting for appointed verifier <b>${esc(verParty?.name)}</b> to inspect and confirm ${esc(ob.code)}.</span>
          ${appState.activeKeypairs[verifierId] ? `<button class="btn btn-sm btn-green" data-action="switch-actor" data-party="${esc(verifierId)}">Switch to ${esc(verParty?.name)} →</button>` : ""}
        </div></div>`);
      }
    }

    // 4. Arbiter Determination Console
    if ((ob.status === "DISPUTED" || ob.status === "CURE_REQUESTED") && st.arbiterParty) {
      if (actorId === st.arbiterParty.id) {
        const bps = appState.arbiterSlider[ob.id] ?? 8000;
        parts.push(`<div class="action-panel" style="border-color:var(--purple);background:var(--purple-bg)">
          <div class="mono small" style="color:var(--purple)"><b>⚖ Arbiter Determination Desk (${esc(st.arbiterParty.name)})</b></div>
          ${ob.escalation ? `<div class="small"><b>Escalation Note:</b> ${esc(ob.escalation.reason)}</div>` : ""}
          <div class="field">
            <label>Custom Split Percentage to Maker (${(bps / 100).toFixed(0)}% Maker / ${(100 - bps / 100).toFixed(0)}% Refund)</label>
            <input type="range" min="0" max="10000" step="500" value="${bps}" data-action="arb-slider" data-ob="${esc(ob.id)}"/>
          </div>
          <div class="field"><label>Signed Determination Rationale</label><textarea id="arb-note-${esc(ob.id)}" placeholder="State the findings and fair settlement terms…">Verified 80/100 high-craft cards delivered; awarding proportional 80% settlement.</textarea></div>
          <div class="row-flex">
            <button class="btn btn-green btn-sm" data-action="arb-rule" data-ob="${esc(ob.id)}" data-dec="release">Release 100%</button>
            <button class="btn btn-blue btn-sm" data-action="arb-rule" data-ob="${esc(ob.id)}" data-dec="split">Rule Split (${(bps / 100).toFixed(0)}%)</button>
            <button class="btn btn-red btn-sm" data-action="arb-rule" data-ob="${esc(ob.id)}" data-dec="refund">Refund 100%</button>
          </div>
        </div>`);
      } else if (ob.status === "DISPUTED") {
        parts.push(`<div class="action-panel" style="border-color:var(--purple)"><div class="row-flex between">
          <span class="small">Disputed — waiting for Designated Arbiter <b>${esc(st.arbiterParty.name)}</b> to rule.</span>
          ${appState.activeKeypairs[st.arbiterParty.id] ? `<button class="btn btn-sm btn-primary" data-action="switch-actor" data-party="${esc(st.arbiterParty.id)}">Switch to ${esc(st.arbiterParty.name)} →</button>` : ""}
        </div></div>`);
      }
    }

    actionHtml = parts.join("");
  }

  return `<article class="ob-card ${!ob.unlocked ? "locked" : ""} ${ob.status.toLowerCase()}">
    <div class="ob-top">
      <div>
        <span class="ob-code">${esc(ob.code)}</span>
        <h3 class="ob-title">${esc(ob.title)}</h3>
      </div>
      <div class="row-flex">
        <span class="pill">${kindMeta.icon} ${esc(kindMeta.label)}</span>
        ${ob.amount ? `<span class="pill pill-ink">${esc(ob.amount)} ${esc(ob.currency)}</span>` : ""}
        <span class="pill ${statusPillClass}">${esc(ob.status)}</span>
      </div>
    </div>

    <div class="ob-meta">
      <span>From: <b>${esc(fromParty?.name)}</b></span>
      <span>→ To: <b>${esc(toParty?.name)}</b></span>
      <span>· Confirms: <b>${esc(verParty?.name)}</b></span>
      ${ob.dueDate ? `<span>· Due: ${esc(ob.dueDate)}</span>` : ""}
      ${depCodes.length ? `<span>· Gate: requires ${esc(depCodes.join(" + "))}</span>` : ""}
    </div>

    <p style="margin:6px 0">${esc(ob.description)}</p>
    ${ob.licenseScope ? `<div class="mono tiny" style="color:var(--amber);font-weight:700">§ Scope: ${esc(ob.licenseScope)}</div>` : ""}
    ${ob.acceptanceCriteria?.length ? `<ul class="criteria-list">${ob.acceptanceCriteria.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}

    ${
      ob.funding
        ? `<div class="mono tiny" style="margin-top:8px;padding:7px 9px;background:var(--blue-bg);border:1px solid var(--blue)">
            Funding Logged: <b>${esc(ob.funding.amount)} ${esc(ob.funding.currency)}</b> · Ref: <code>${esc(ob.funding.reference)}</code>${ob.funding.note ? ` — ${esc(ob.funding.note)}` : ""}
           </div>`
        : ""
    }

    ${
      latestCure
        ? `<div class="mono tiny" style="margin-top:8px;padding:8px 10px;background:var(--red-bg);border:1px solid var(--red)">
            <b>CURE NOTICE (#${latestCure.seq}):</b> ${esc(latestCure.reason)} ${latestCure.deadline ? `(Deadline: ${esc(fmtDate(latestCure.deadline))})` : ""}
           </div>`
        : ""
    }

    ${
      latestDel
        ? `<div style="margin-top:8px;padding:8px 10px;background:var(--paper-soft);border:1px solid var(--rule)">
            <div class="mono tiny"><b>Latest Sealed Delivery (#${latestDel.seq} · ${ob.deliveries.length} attempt${ob.deliveries.length > 1 ? "s" : ""}):</b> ${esc(latestDel.artifactName || "attestation")} · sha256:<code>${esc(shortHash(latestDel.artifactSha256, 20))}</code></div>
            ${latestDel.note ? `<div class="small" style="margin-top:3px">${esc(latestDel.note)}</div>` : ""}
            ${latestDel.evalReceipt ? renderEvalTable(latestDel.evalReceipt) : ""}
           </div>`
        : ""
    }

    ${actionHtml}
  </article>`;
}

function renderExecuteTab() {
  const st = appState.activeState;
  if (!st) return "";

  const cards = st.obligations.map((ob) => renderObligationCard(ob, st)).join("");

  return `
    ${renderRoleBar()}
    <section class="sheet">
      <div class="sheet-strip">
        <span>EXECUTION PIPELINE &amp; CONFIRMATION LAB</span>
        <b>${st.completedCount} / ${st.totalObligations} FINALIZED · STATUS: ${esc(st.status)}</b>
      </div>
      ${
        !st.allSigned
          ? `<div style="padding:14px;background:var(--amber-bg);border:1.5px solid var(--amber);margin-bottom:14px" class="row-flex between">
              <span class="small"><b>Signatures Incomplete:</b> All required parties must countersign the Deal Sheet before milestones unlock.</span>
              <button class="btn btn-sm btn-primary" data-action="sign-all-tabletop">Sign All Seats &amp; Execute →</button>
             </div>`
          : ""
      }
      ${
        st.readyToSettle && st.status !== "SETTLED"
          ? `<div style="padding:14px;background:var(--green-bg);border:1.5px solid var(--green);margin-bottom:14px" class="row-flex between">
              <span class="small"><b>Every obligation is finalized!</b> Stamp the final settlement seal onto the Tezos hash chain.</span>
              <button class="btn btn-green btn-sm" data-action="close-deal">★ Stamp Final Settlement (CLOSE)</button>
             </div>`
          : ""
      }
      <div class="pipeline">${cards}</div>
    </section>
  `;
}

function renderVaultTab() {
  const deal = appState.activeDeal;
  const st = appState.activeState;
  const vr = appState.verifyReport;
  if (!deal || !st) return "";

  const smartPyCode = generateSmartPyContract(st);

  const chainRows = deal.events
    .map((ev, idx) => {
      const check = vr?.results?.[idx];
      const who = st.partyMap.get(ev.actorPartyId)?.name || ev.actorPartyId;
      return `<div class="chain-row ${check?.ok ? "" : "bad"}">
        <div class="mono"><b>#${ev.seq}</b></div>
        <div><span class="pill ${check?.ok ? "pill-green" : "pill-red"}">${esc(ev.kind)}</span></div>
        <div style="min-width:0">
          <div><b>${esc(who)}</b> <span class="mono tiny muted">${esc(ev.signerTz1)}</span></div>
          <div class="mono tiny muted" style="word-break:break-all">prev:${esc(shortHash(ev.prevHash, 14))} → hash:${esc(shortHash(ev.eventHash, 14))} · edsig:${esc(shortHash(ev.edsig, 16))}</div>
          ${check?.issues?.length ? `<div class="mono tiny" style="color:var(--red)">${esc(check.issues.join(" · "))}</div>` : ""}
        </div>
        <div class="mono tiny" style="color:${check?.ok ? "var(--green)" : "var(--red)"};font-weight:700">${check?.ok ? "✓ VALID" : "✕ BROKEN"}</div>
      </div>`;
    })
    .join("");

  let tamperHtml = "";
  if (appState.tamperResult) {
    const tr = appState.tamperResult;
    const broken = tr.report.results.filter((r) => !r.ok);
    tamperHtml = `<div id="tamper-report" style="margin-top:12px;padding:12px;background:var(--red-bg);border:1.5px solid var(--red)">
      <div class="mono small" style="color:var(--red);font-weight:700">✕ TAMPER DETECTED — ${broken.length} EVENT(S) INVALIDATED (Original deal untouched)</div>
      <div class="small" style="margin:4px 0 8px">Simulated Attack: <b>${esc(tr.attackLabel)}</b></div>
      ${broken
        .map((b) => `<div class="mono tiny" style="margin-top:4px"><b>Event #${b.seq} (${esc(b.kind)}):</b> ${esc(b.issues.join(" · "))}</div>`)
        .join("")}
    </div>`;
  }

  return `
    <section class="sheet">
      <div class="sheet-strip"><span>TRIPLICATE EXPORT &amp; PORTABLE HANDOFF</span><b>ZERO SERVER · SHAREABLE OFFLINE FILES</b></div>
      <div class="row-flex">
        <button class="btn btn-primary" data-action="export-json">⬇ Download .countersign.json</button>
        <button class="btn btn-green" data-action="export-slip">⬇ Export Triplicate Slip (.html)</button>
        <button class="btn" data-action="print-slip">🖨 Print Triplicate / PDF</button>
        <button class="btn btn-blue" data-action="download-smartpy">⬇ Download SmartPy (.py)</button>
      </div>
      <p class="small muted" style="margin:10px 0 0">Send the <code>.countersign.json</code> or standalone Triplicate <code>.html</code> slip to a counterparty. They can import it into Countersign to inspect every hash, add their own signature, and pass it back with automatic fork detection.</p>
    </section>

    <section class="sheet sheet-pink">
      <div class="sheet-strip">
        <span>COPY 3 · PINK · CRYPTOGRAPHIC TEZOS ED25519 HASH CHAIN</span>
        <b>${vr?.ok ? `✓ ALL ${vr.eventCount} SIGNATURES &amp; HASH LINKS INTACT` : "✕ VERIFICATION FAILED"}</b>
      </div>
      <div class="chain-list">${chainRows}</div>

      <div style="margin-top:18px;padding-top:14px;border-top:1.5px dashed var(--ink)">
        <div class="mono small"><b>Interactive "Try to Tamper!" Security Lab</b></div>
        <div class="small muted" style="margin:4px 0 10px">Test what happens if someone secretly edits the JSON file after signing. Runs on an isolated clone without touching your real deal.</div>
        <div class="row-flex">
          <button class="btn btn-sm btn-red" data-action="tamper" data-mode="amount">Tamper: Inflate Payment +500</button>
          <button class="btn btn-sm btn-red" data-action="tamper" data-mode="hash">Tamper: Swap Artifact SHA-256</button>
          <button class="btn btn-sm btn-red" data-action="tamper" data-mode="drop">Tamper: Delete Middle Event</button>
        </div>
        ${tamperHtml}
      </div>
    </section>

    <section class="sheet">
      <div class="sheet-strip">
        <span>TAILORED TEZOS SMARTPY v0.25 ESCROW &amp; SPLIT CONTRACT</span>
        <b>COMPILABLE MICHELSON BLUEPRINT + @sp.add_test()</b>
      </div>
      <div class="row-flex between" style="margin-bottom:10px">
        <span class="small muted">Dynamically generated from <b>${esc(st.terms.title)}</b> (${st.obligations.length} milestones, ${st.terms.cureWindowHours}h cure timer${st.terms.splits?.length ? `, ${st.terms.splits.length}-way bps split` : ""}).</span>
        <div class="row-flex">
          <button class="btn btn-sm" data-action="copy-smartpy">Copy Python</button>
          <button class="btn btn-sm btn-blue" data-action="download-smartpy">Download .py</button>
        </div>
      </div>
      <pre class="code-box" tabindex="0" aria-label="Generated SmartPy Tezos contract source"><code>${esc(smartPyCode)}</code></pre>
    </section>
  `;
}

function renderModal() {
  if (!appState.modal) return "";
  if (appState.modal === "drawer") {
    const items = appState.savedDeals.length
      ? appState.savedDeals
          .map(
            (s) => `<div class="row-flex between" style="padding:10px;border:1px solid var(--rule);margin-bottom:8px;background:var(--paper-soft)">
              <div>
                <b>${esc(s.title)}</b> <span class="pill">${esc(s.status)}</span>
                <div class="mono tiny muted">${esc(s.serial)} · ${s.deal?.events?.length || 0} events · ${esc(fmtDate(s.updatedAt))}</div>
              </div>
              <button class="btn btn-sm btn-primary" data-action="load-saved" data-id="${esc(s.id)}">Open</button>
            </div>`
          )
          .join("")
      : `<p class="muted small">No saved deals in this browser yet. Open any blueprint or story to start.</p>`;

    return `<div class="modal-backdrop" data-action="close-modal-bg">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Saved deals drawer">
        <div class="row-flex between" style="margin-bottom:12px">
          <h2 class="serif" style="margin:0">My Local Desk Drawer</h2>
          <button class="btn btn-sm btn-ghost" data-action="close-modal">Close</button>
        </div>
        ${items}
      </div>
    </div>`;
  }

  if (appState.modal === "pocket") {
    const pk = appState.personalPocket;
    const seatButtons =
      pk && appState.activeState && appState.activeState.status !== "EXECUTED" && appState.activeState.status !== "SETTLED"
        ? `<div style="margin-top:12px;padding-top:10px;border-top:1px dashed var(--rule)">
            <div class="mono tiny muted" style="margin-bottom:6px">BIND YOUR REAL TEZOS KEY TO A SEAT ON CURRENT DRAFT:</div>
            <div class="row-flex">${appState.activeState.terms.parties
              .map((p) => `<button class="btn btn-sm" data-action="bind-pocket" data-party="${esc(p.id)}">Claim "${esc(p.name)}"</button>`)
              .join("")}</div>
          </div>`
        : "";

    return `<div class="modal-backdrop" data-action="close-modal-bg">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Personal Tezos Pocket Key">
        <div class="row-flex between" style="margin-bottom:12px">
          <h2 class="serif" style="margin:0">Personal Tezos Signing Key</h2>
          <button class="btn btn-sm btn-ghost" data-action="close-modal">Close</button>
        </div>
        <p class="small muted">Generate your own real Ed25519 Tezos <code>tz1</code> keypair locally in WebCrypto to countersign real collaborator files, or restore an encrypted backup. Never leaves your browser.</p>
        ${
          pk
            ? `<div style="padding:12px;border:1.5px solid var(--green);background:var(--green-bg);margin-bottom:12px" class="row-flex">
                <img src="${nounDataUri(pk.keypair.tz1, { size: 48 })}" width="48" height="48" style="border:1px solid var(--ink);image-rendering:pixelated" alt="Your Noun Seal"/>
                <div style="min-width:0;flex:1">
                  <div class="mono small"><b>${esc(pk.keypair.tz1)}</b></div>
                  <div class="mono tiny muted" style="word-break:break-all">edpk: ${esc(pk.keypair.edpk)}</div>
                </div>
              </div>
              <div class="form-grid">
                <div class="field"><label>Backup Passphrase (min 8 chars)</label><input type="password" id="pk-pass" placeholder="Enter passphrase to encrypt backup"/></div>
              </div>
              <div class="row-flex" style="margin-top:10px">
                <button class="btn btn-sm btn-primary" data-action="backup-pocket">⬇ Download Encrypted Key Backup</button>
              </div>
              ${seatButtons}`
            : `<button class="btn btn-primary" data-action="create-pocket">Generate Fresh Tezos tz1 Keypair</button>`
        }
        <div style="margin-top:16px;padding-top:12px;border-top:1px solid var(--rule)">
          <div class="mono tiny muted" style="margin-bottom:6px">RESTORE ENCRYPTED KEY BACKUP (.key.json):</div>
          <div class="form-grid">
            <div class="field"><label>Passphrase</label><input type="password" id="pk-restore-pass" placeholder="Backup passphrase"/></div>
            <div class="field"><label>Backup File</label><input type="file" id="pk-restore-file" accept=".json"/></div>
          </div>
          <button class="btn btn-sm" style="margin-top:8px" data-action="restore-pocket">Unlock &amp; Restore Key</button>
        </div>
      </div>
    </div>`;
  }
  return "";
}

function render() {
  const root = document.getElementById("app");
  if (!root) return;
  let body = "";
  if (appState.tab === "desk") body = renderDeskTab();
  else if (appState.tab === "sheet") body = renderSheetTab();
  else if (appState.tab === "execute") body = renderExecuteTab();
  else if (appState.tab === "vault") body = renderVaultTab();

  root.innerHTML = `
    ${renderMasthead()}
    <main class="shell">${body}</main>
    ${renderModal()}
  `;
}

// ============================================================================
// EVENT DELEGATION
// ============================================================================

document.addEventListener("click", async (e) => {
  const tabBtn = e.target.closest("[data-tab]");
  if (tabBtn && !tabBtn.disabled) {
    appState.tab = tabBtn.dataset.tab;
    render();
    window.scrollTo({ top: 0, behavior: "instant" });
    return;
  }

  const btn = e.target.closest("[data-action]");
  if (!btn || btn.disabled) return;
  const action = btn.dataset.action;

  if (action === "go-desk") {
    appState.tab = "desk";
    render();
  } else if (action === "toggle-sound") {
    audio.enabled = !audio.enabled;
    if (audio.enabled) audio.stamp();
    render();
  } else if (action === "trigger-import") {
    document.getElementById("global-import-input")?.click();
  } else if (action === "open-drawer") {
    appState.modal = "drawer";
    render();
  } else if (action === "open-pocket") {
    appState.modal = "pocket";
    render();
  } else if (action === "close-modal" || (action === "close-modal-bg" && e.target === btn)) {
    appState.modal = null;
    render();
  } else if (action === "filter-cat") {
    appState.category = btn.dataset.cat;
    render();
  } else if (action === "open-blueprint") {
    await openBlueprint(btn.dataset.key);
  } else if (action === "open-blank") {
    await openBlankDeal();
  } else if (action === "open-story") {
    await openStory(btn.dataset.story);
  } else if (action === "switch-actor") {
    appState.activeActorId = btn.dataset.party;
    render();
  } else if (action === "sign-terms") {
    await handleSignTerms();
  } else if (action === "sign-all-tabletop") {
    await handleSignAllTabletop();
  } else if (action === "toggle-edit") {
    appState.editing = !appState.editing;
    if (appState.editing) appState.editDraft = extractTermsSnapshot(appState.activeState.terms);
    render();
  } else if (action === "cancel-edit") {
    appState.editing = false;
    appState.editDraft = null;
    render();
  } else if (action === "save-amendment") {
    await handleSaveAmendment();
  } else if (action === "ed-add-party") {
    const idx = appState.editDraft.parties.length + 1;
    const kp = await generateTezosKeypair(`Party ${idx}`);
    const id = `party_${Date.now().toString(36)}`;
    appState.activeKeypairs[id] = kp;
    appState.editDraft.parties.push({
      id,
      name: `New Party ${idx}`,
      role: "Contributor",
      roleType: "co_creator",
      tz1: kp.tz1,
      edpk: kp.edpk,
      mustSign: true,
    });
    render();
  } else if (action === "ed-del-party") {
    const idx = Number(btn.dataset.idx);
    appState.editDraft.parties.splice(idx, 1);
    render();
  } else if (action === "ed-add-ob") {
    const n = appState.editDraft.obligations.length + 1;
    const p0 = appState.editDraft.parties[0]?.id || "";
    const p1 = appState.editDraft.parties[1]?.id || p0;
    appState.editDraft.obligations.push({
      id: `ob-${Date.now().toString(36)}`,
      code: `M${n}`,
      title: `Milestone ${n}`,
      kind: "deliverable",
      fromPartyId: p1,
      toPartyId: p0,
      verifierPartyId: p0,
      description: "Describe the deliverable or exchange of consideration.",
      amount: null,
      currency: "",
      dueDate: "2027-01-30",
      dependsOn: [],
      acceptanceCriteria: ["Agreed acceptance criteria met"],
      autoVestOnDependencies: false,
    });
    render();
  } else if (action === "ed-del-ob") {
    const idx = Number(btn.dataset.idx);
    const removed = appState.editDraft.obligations.splice(idx, 1)[0];
    if (removed) {
      for (const o of appState.editDraft.obligations) {
        o.dependsOn = (o.dependsOn || []).filter((id) => id !== removed.id);
      }
    }
    render();
  } else if (action === "gen-eval") {
    const ob = appState.activeState.obligationMap.get(btn.dataset.ob);
    if (!ob?.evalSpec) return;
    const sample = generateSampleEvalFile(ob.evalSpec, btn.dataset.pass === "1");
    await handleStageFile(ob.id, sample.fileName, enc.encode(sample.text));
  } else if (action === "gen-sample-artifact") {
    const ob = appState.activeState.obligationMap.get(btn.dataset.ob);
    const content = `Office Noun Countersign Sample Artifact\nObligation: ${ob.code} - ${ob.title}\nGenerated: ${new Date().toISOString()}\n`;
    await handleStageFile(ob.id, `${ob.code.toLowerCase()}-proof-artifact.txt`, enc.encode(content));
  } else if (action === "submit-delivery") {
    const note = document.getElementById(`del-note-${btn.dataset.ob}`)?.value?.trim() || "";
    await handleDeliver(btn.dataset.ob, note);
  } else if (action === "confirm-ob") {
    const note = document.getElementById(`conf-note-${btn.dataset.ob}`)?.value?.trim() || "";
    await handleConfirm(btn.dataset.ob, note);
  } else if (action === "open-cure") {
    appState.cureOpenFor = btn.dataset.ob;
    appState.escalateOpenFor = null;
    render();
  } else if (action === "open-escalate") {
    appState.escalateOpenFor = btn.dataset.ob;
    appState.cureOpenFor = null;
    render();
  } else if (action === "close-inline") {
    appState.cureOpenFor = null;
    appState.escalateOpenFor = null;
    render();
  } else if (action === "submit-cure") {
    const reason = document.getElementById(`cure-reason-${btn.dataset.ob}`)?.value?.trim() || "";
    await handleRequestCure(btn.dataset.ob, reason);
  } else if (action === "submit-escalate") {
    const reason = document.getElementById(`esc-reason-${btn.dataset.ob}`)?.value?.trim() || "";
    await handleEscalate(btn.dataset.ob, reason);
  } else if (action === "arb-rule") {
    const obId = btn.dataset.ob;
    const dec = btn.dataset.dec;
    const bps = dec === "release" ? 10000 : dec === "refund" ? 0 : appState.arbiterSlider[obId] ?? 8000;
    const rationale = document.getElementById(`arb-note-${obId}`)?.value?.trim() || "";
    await handleArbiterRule(obId, dec, bps, rationale);
  } else if (action === "close-deal") {
    await handleCloseDeal();
  } else if (action === "tamper") {
    await runTamperTest(btn.dataset.mode);
  } else if (action === "export-json") {
    const name = `${appState.activeState.terms.serial.toLowerCase()}.countersign.json`;
    downloadFile(name, JSON.stringify(appState.activeDeal, null, 2), "application/json");
    showToast(`Downloaded signed bundle: ${name}`);
  } else if (action === "export-slip") {
    const html = buildTriplicateSlipHtml(appState.activeDeal, appState.activeState, appState.verifyReport);
    const name = `${appState.activeState.terms.serial.toLowerCase()}-triplicate-slip.html`;
    downloadFile(name, html, "text/html");
    showToast(`Exported standalone Triplicate Signing Slip: ${name}`);
  } else if (action === "print-slip") {
    const html = buildTriplicateSlipHtml(appState.activeDeal, appState.activeState, appState.verifyReport);
    const blobUrl = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const win = window.open(blobUrl, "_blank", "noopener");
    if (!win) {
      URL.revokeObjectURL(blobUrl);
      window.print();
    } else {
      setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    }
  } else if (action === "copy-smartpy") {
    const code = generateSmartPyContract(appState.activeState);
    await navigator.clipboard?.writeText(code).catch(() => {});
    showToast("Copied tailored SmartPy v0.25 contract to clipboard.");
  } else if (action === "download-smartpy") {
    const code = generateSmartPyContract(appState.activeState);
    const name = `${appState.activeState.terms.serial.toLowerCase()}_escrow.py`;
    downloadFile(name, code, "text/x-python");
    showToast(`Downloaded SmartPy contract: ${name}`);
  } else if (action === "load-saved") {
    const found = appState.savedDeals.find((s) => s.id === btn.dataset.id);
    if (found?.deal) {
      appState.modal = null;
      appState.tab = "sheet";
      // Re-attach matching story keypairs if present
      const matchedStory = appState.stories.find((st) => st.deal.id === found.deal.id);
      await refreshActiveDeal(structuredClone(found.deal), matchedStory ? { ...matchedStory.keypairs } : appState.activeKeypairs);
      showToast(`Loaded "${found.title}" from local drawer.`);
    }
  } else if (action === "create-pocket") {
    await createPersonalPocket();
  } else if (action === "backup-pocket") {
    const pass = document.getElementById("pk-pass")?.value || "";
    try {
      const json = await exportEncryptedKey(appState.personalPocket.seed, pass, {
        tz1: appState.personalPocket.keypair.tz1,
        label: appState.personalPocket.keypair.label,
      });
      downloadFile(`countersign-${appState.personalPocket.keypair.tz1.slice(0, 10)}.key.json`, json, "application/json");
      showToast("Downloaded AES-GCM encrypted Tezos key backup.");
    } catch (err) {
      showToast(`Backup failed: ${err.message}`);
    }
  } else if (action === "restore-pocket") {
    const pass = document.getElementById("pk-restore-pass")?.value || "";
    const file = document.getElementById("pk-restore-file")?.files?.[0];
    if (!file) return showToast("Choose a .key.json backup file first.");
    try {
      const restored = await importEncryptedKey(await file.text(), pass);
      appState.personalPocket = restored;
      render();
      showToast(`Restored personal Tezos key ${shortTz(restored.keypair.tz1)}!`);
    } catch (err) {
      showToast(`Restore failed: ${err.message}`);
    }
  } else if (action === "bind-pocket") {
    await bindPocketToSeat(btn.dataset.party);
  }
});

document.addEventListener("submit", async (e) => {
  const form = e.target.closest('[data-form="fund"]');
  if (form) {
    e.preventDefault();
    await handleFund(form.dataset.ob, form);
  }
});

document.addEventListener("input", (e) => {
  const el = e.target;
  if (el.dataset.action === "search-bp") {
    appState.search = el.value;
    const pos = el.selectionStart;
    render();
    const nextInput = document.querySelector('[data-action="search-bp"]');
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(pos, pos);
    }
    return;
  }
  if (el.dataset.action === "arb-slider") {
    appState.arbiterSlider[el.dataset.ob] = Number(el.value);
    render();
    return;
  }
  if (appState.editDraft && el.dataset.ed) {
    const mode = el.dataset.ed;
    if (mode === "root") {
      appState.editDraft[el.dataset.field] = el.type === "number" ? Number(el.value) : el.value;
    } else if (mode === "party") {
      appState.editDraft.parties[Number(el.dataset.idx)][el.dataset.field] = el.value;
    } else if (mode === "ob") {
      const val = el.type === "number" ? (el.value === "" ? null : Number(el.value)) : el.value;
      appState.editDraft.obligations[Number(el.dataset.idx)][el.dataset.field] = val;
    }
  }
});

document.addEventListener("change", async (e) => {
  const el = e.target;
  if (el.id === "global-import-input" && el.files?.[0]) {
    await handleImportFile(el.files[0]);
    el.value = "";
    return;
  }
  if (el.dataset.fileOb && el.files?.[0]) {
    const f = el.files[0];
    const bytes = new Uint8Array(await f.arrayBuffer());
    await handleStageFile(el.dataset.fileOb, f.name, bytes);
    return;
  }
  if (el.dataset.recheckOb && el.files?.[0]) {
    const f = el.files[0];
    const bytes = new Uint8Array(await f.arrayBuffer());
    const hash = await sha256BytesHex(bytes);
    const ob = appState.activeState.obligationMap.get(el.dataset.recheckOb);
    const latestDel = ob?.deliveries?.[ob.deliveries.length - 1];
    const ok = Boolean(latestDel?.artifactSha256 && latestDel.artifactSha256 === hash);
    appState.recheckMatches[el.dataset.recheckOb] = { ok, fileName: f.name, hash };
    render();
    showToast(ok ? "Exact SHA-256 bit-for-bit match!" : "WARNING: File SHA-256 does NOT match the sealed delivery!");
    return;
  }
  if (appState.editDraft && el.dataset.ed === "party-chk") {
    appState.editDraft.parties[Number(el.dataset.idx)].mustSign = el.checked;
  } else if (appState.editDraft && el.dataset.ed === "ob-autovest") {
    appState.editDraft.obligations[Number(el.dataset.idx)].autoVestOnDependencies = el.checked;
  } else if (appState.editDraft && el.dataset.ed === "ob-dep") {
    const ob = appState.editDraft.obligations[Number(el.dataset.idx)];
    const depId = el.dataset.dep;
    ob.dependsOn = ob.dependsOn || [];
    if (el.checked && !ob.dependsOn.includes(depId)) ob.dependsOn.push(depId);
    else if (!el.checked) ob.dependsOn = ob.dependsOn.filter((x) => x !== depId);
  }
});

document.addEventListener("dragover", (e) => {
  const dz = e.target.closest("[data-dropzone]");
  if (dz) {
    e.preventDefault();
    dz.classList.add("drag");
  }
});

document.addEventListener("dragleave", (e) => {
  const dz = e.target.closest("[data-dropzone]");
  if (dz) dz.classList.remove("drag");
});

document.addEventListener("drop", async (e) => {
  const dz = e.target.closest("[data-dropzone]");
  if (!dz) return;
  e.preventDefault();
  dz.classList.remove("drag");
  const file = e.dataTransfer?.files?.[0];
  if (file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    await handleStageFile(dz.dataset.dropzone, file.name, bytes);
  }
});

// ---- Boot ----
async function init() {
  loadSavedDeals();
  appState.stories = await buildSignedStories();
  // Pre-load the first live story so tabs work immediately if user inspects
  const defaultStory = appState.stories[0];
  if (defaultStory) {
    appState.activeDeal = structuredClone(defaultStory.deal);
    appState.activeKeypairs = { ...defaultStory.keypairs };
    appState.activeState = deriveDealState(appState.activeDeal);
    appState.activeActorId = appState.activeState.terms.parties[0]?.id || null;
    appState.verifyReport = await verifyEventChain(appState.activeDeal);
  }
  render();
}

init();
