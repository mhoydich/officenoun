// Office Noun · Countersign — Multi-Party Deal State Machine & Consideration Engine
// Deterministically projects live status, conditional unlocks, cure windows, arbiter rulings,
// consideration balances, and fork-safe bundle merges from the hash-chained event log.

import { canonicalHash, createSignedEvent, verifyEventChain } from "./crypto.mjs";

export const CONSIDERATION_KINDS = {
  payment: { label: "Payment / Escrow", icon: "◈", accent: "#1b5e43" },
  deliverable: { label: "Deliverable / Artifact", icon: "◧", accent: "#1e4ed8" },
  rights: { label: "Rights / License / IP", icon: "§", accent: "#7c2d12" },
  eval_gate: { label: "Automated Proof / Eval", icon: "☑", accent: "#0f766e" },
  access: { label: "Access / FA2 Seat", icon: "◉", accent: "#6d28d9" },
  covenant: { label: "Covenant / Guardrail", icon: "⛨", accent: "#44403c" },
};

export const ROLE_TYPES = {
  principal: { label: "Principal / Client", color: "#123e35" },
  treasury: { label: "DAO Treasury", color: "#1e4ed8" },
  maker: { label: "Maker / Contractor", color: "#c9382b" },
  co_creator: { label: "Co-Creator", color: "#b45309" },
  verifier: { label: "Independent Verifier", color: "#0f766e" },
  arbiter: { label: "Designated Arbiter", color: "#6d28d9" },
};

export function extractTermsSnapshot(deal) {
  return {
    id: deal.id,
    serial: deal.serial,
    title: deal.title,
    subtitle: deal.subtitle || "",
    category: deal.category || "Custom",
    summary: deal.summary || "",
    governingNote: deal.governingNote || "",
    cureWindowHours: Number(deal.cureWindowHours || 48),
    linkedVoteHash: deal.linkedVoteHash || "",
    parties: (deal.parties || []).map((p) => ({
      id: p.id,
      name: p.name,
      role: p.role,
      roleType: p.roleType,
      tz1: p.tz1,
      edpk: p.edpk || "",
      mustSign: Boolean(p.mustSign),
    })),
    obligations: (deal.obligations || []).map((o) => ({
      id: o.id,
      code: o.code,
      title: o.title,
      kind: o.kind,
      fromPartyId: o.fromPartyId,
      toPartyId: o.toPartyId,
      verifierPartyId: o.verifierPartyId || "",
      description: o.description || "",
      amount: o.amount === "" || o.amount === null || o.amount === undefined ? null : Number(o.amount),
      currency: o.currency || "",
      dueDate: o.dueDate || "",
      dependsOn: Array.isArray(o.dependsOn) ? [...o.dependsOn] : [],
      acceptanceCriteria: Array.isArray(o.acceptanceCriteria) ? [...o.acceptanceCriteria] : [],
      evalSpec: o.evalSpec || null,
      licenseScope: o.licenseScope || "",
      autoVestOnDependencies: Boolean(o.autoVestOnDependencies),
    })),
    splits: (deal.splits || []).map((s) => ({
      partyId: s.partyId,
      label: s.label || "",
      bps: Number(s.bps || 0),
    })),
  };
}

export async function computeTermsHash(termsSnapshot) {
  return canonicalHash(termsSnapshot);
}

export async function createSignedDeal({ draft, creatorPartyId, keypair, at }) {
  const snapshot = extractTermsSnapshot(draft);
  const termsHash = await computeTermsHash(snapshot);
  const event = await createSignedEvent({
    dealId: snapshot.id,
    seq: 1,
    kind: "CREATE",
    prevHash: "GENESIS",
    actorPartyId: creatorPartyId,
    payload: { terms: snapshot, termsHash },
    keypair,
    at,
  });
  return {
    version: "countersign/v1",
    id: snapshot.id,
    events: [event],
  };
}

export function getTip(deal) {
  const evs = deal.events || [];
  return evs.length ? evs[evs.length - 1] : null;
}

export async function appendDealEvent({ deal, kind, actorPartyId, payload, keypair, at }) {
  const tip = getTip(deal);
  if (!tip) throw new Error("Deal has no CREATE genesis event");
  const state = deriveDealState(deal);
  const party = state.partyMap.get(actorPartyId);
  if (!party) throw new Error(`Unknown party: ${actorPartyId}`);
  if (party.tz1 && party.tz1 !== keypair.tz1) {
    throw new Error(`Key ${keypair.tz1} does not match ${party.name}'s bound address ${party.tz1}`);
  }

  validateAction({ state, kind, actorPartyId, payload });

  const nextEvent = await createSignedEvent({
    dealId: deal.id,
    seq: tip.seq + 1,
    kind,
    prevHash: tip.eventHash,
    actorPartyId,
    payload,
    keypair,
    at,
  });

  return {
    ...deal,
    events: [...deal.events, nextEvent],
  };
}

function validateAction({ state, kind, actorPartyId, payload }) {
  if (kind === "AMEND") {
    if (state.status === "EXECUTED" || state.status === "SETTLED") {
      throw new Error("Cannot amend base terms after mutual execution; open an addendum instead");
    }
    if (!payload?.terms || !payload?.termsHash) throw new Error("Amendment requires terms and termsHash");
    return;
  }

  if (kind === "SIGN") {
    if (payload?.termsHash !== state.currentTermsHash) {
      throw new Error("Signature must bind to the latest terms hash");
    }
    if (state.signedPartyIds.has(actorPartyId)) {
      throw new Error("This party has already signed the current terms");
    }
    return;
  }

  if (state.status !== "EXECUTED") {
    throw new Error(`Deal must be mutually executed before "${kind}" (current status: ${state.status})`);
  }

  if (kind === "CLOSE") {
    if (!state.readyToSettle) throw new Error("All active obligations must be confirmed, vested, or resolved before final close");
    return;
  }

  const ob = state.obligationMap.get(payload?.obligationId);
  if (!ob) throw new Error(`Unknown obligation: ${payload?.obligationId}`);

  if (kind === "FUND") {
    if (ob.kind !== "payment") throw new Error("Only payment obligations can be funded");
    if (ob.fromPartyId !== actorPartyId) throw new Error("Only the paying party can record funding");
    if (!ob.unlocked) throw new Error("Upstream dependencies must be confirmed before funding this step");
    if (ob.status === "CONFIRMED" || ob.status === "RESOLVED") throw new Error("Already settled");
    return;
  }

  if (kind === "DELIVER") {
    if (ob.fromPartyId !== actorPartyId) throw new Error("Only the obligated delivering party can submit delivery");
    if (!ob.unlocked) throw new Error("Upstream dependency gates are still locked");
    if (ob.status === "CONFIRMED" || ob.status === "VESTED" || ob.status === "RESOLVED") {
      throw new Error("Obligation is already finalized");
    }
    if (ob.autoVestOnDependencies) throw new Error("This conditional right auto-vests once dependencies confirm");
    return;
  }

  if (kind === "CONFIRM") {
    const allowedConfirmer = ob.verifierPartyId || ob.toPartyId;
    if (actorPartyId !== allowedConfirmer) {
      const who = state.partyMap.get(allowedConfirmer)?.name || allowedConfirmer;
      throw new Error(`Only ${who} can confirm this obligation (self-approval is blocked)`);
    }
    if (actorPartyId === ob.fromPartyId) throw new Error("A party cannot self-confirm their own obligation");
    if (!ob.unlocked) throw new Error("Upstream dependency gates are still locked");
    if (ob.kind === "payment" && ob.status !== "FUNDED" && ob.status !== "DELIVERED") {
      throw new Error("Payment must be reported as funded/sent before recipient confirmation");
    }
    if (ob.kind !== "payment" && ob.status !== "DELIVERED") {
      throw new Error("Obligation must be delivered before confirmation");
    }
    return;
  }

  if (kind === "REQUEST_CURE") {
    const allowedReviewer = ob.verifierPartyId || ob.toPartyId;
    if (actorPartyId !== allowedReviewer) {
      throw new Error("Only the recipient or appointed verifier can issue a Cure Notice");
    }
    if (ob.status !== "DELIVERED" && ob.status !== "FUNDED") {
      throw new Error("Can only request cure on a submitted delivery or payment claim");
    }
    if (!String(payload?.reason || "").trim()) throw new Error("Cure notice requires a specific defect description");
    return;
  }

  if (kind === "ESCALATE") {
    if (actorPartyId !== ob.fromPartyId && actorPartyId !== ob.toPartyId && actorPartyId !== ob.verifierPartyId) {
      throw new Error("Only an involved party can escalate to the arbiter");
    }
    if (!state.arbiterParty) throw new Error("No designated arbiter exists on this deal");
    if (ob.status === "CONFIRMED" || ob.status === "VESTED" || ob.status === "RESOLVED") {
      throw new Error("Cannot escalate an already finalized obligation");
    }
    return;
  }

  if (kind === "ARBITER_RULING") {
    if (!state.arbiterParty || actorPartyId !== state.arbiterParty.id) {
      throw new Error("Only the designated arbiter can issue a binding ruling");
    }
    if (ob.status !== "DISPUTED" && ob.status !== "CURE_REQUESTED") {
      throw new Error("Arbiter can only rule on a disputed or cure-stalled obligation");
    }
    if (!["release", "refund", "split"].includes(payload?.decision)) {
      throw new Error("Ruling decision must be release, refund, or split");
    }
    return;
  }

  throw new Error(`Unsupported event kind: ${kind}`);
}

// Pure deterministic projection of the entire deal from its hash-chained event log
export function deriveDealState(deal) {
  const events = Array.isArray(deal?.events) ? deal.events : [];
  if (events.length === 0) throw new Error("Deal contains no events");

  let terms = null;
  let currentTermsHash = "";
  let revisionCount = 0;
  let executedAt = null;
  let settledAt = null;
  const signaturesByHash = new Map(); // termsHash -> Map(partyId -> event)
  const obRuntime = new Map();

  const initObligations = (t) => {
    obRuntime.clear();
    for (const o of t.obligations || []) {
      obRuntime.set(o.id, {
        ...o,
        status: "PENDING", // PENDING | FUNDED | DELIVERED | CURE_REQUESTED | DISPUTED | CONFIRMED | VESTED | RESOLVED
        deliveries: [],
        cureNotices: [],
        confirmation: null,
        funding: null,
        ruling: null,
        escalation: null,
      });
    }
  };

  for (const ev of events) {
    if (ev.kind === "CREATE") {
      terms = ev.payload.terms;
      currentTermsHash = ev.payload.termsHash;
      signaturesByHash.set(currentTermsHash, new Map());
      initObligations(terms);
    } else if (ev.kind === "AMEND") {
      terms = ev.payload.terms;
      currentTermsHash = ev.payload.termsHash;
      revisionCount += 1;
      signaturesByHash.set(currentTermsHash, new Map());
      initObligations(terms);
    } else if (ev.kind === "SIGN") {
      const h = ev.payload.termsHash;
      if (!signaturesByHash.has(h)) signaturesByHash.set(h, new Map());
      signaturesByHash.get(h).set(ev.actorPartyId, ev);
      // Check if this completed mutual execution on current terms
      if (h === currentTermsHash && terms) {
        const required = terms.parties.filter((p) => p.mustSign).map((p) => p.id);
        const signed = signaturesByHash.get(h);
        if (required.length > 0 && required.every((id) => signed.has(id)) && !executedAt) {
          executedAt = ev.at;
        }
      }
    } else if (ev.kind === "FUND") {
      const rt = obRuntime.get(ev.payload.obligationId);
      if (rt) {
        rt.status = "FUNDED";
        rt.funding = {
          at: ev.at,
          seq: ev.seq,
          actorPartyId: ev.actorPartyId,
          amount: ev.payload.amount ?? rt.amount,
          currency: ev.payload.currency || rt.currency,
          reference: ev.payload.reference || "",
          note: ev.payload.note || "",
        };
      }
    } else if (ev.kind === "DELIVER") {
      const rt = obRuntime.get(ev.payload.obligationId);
      if (rt) {
        rt.status = "DELIVERED";
        rt.deliveries.push({
          at: ev.at,
          seq: ev.seq,
          actorPartyId: ev.actorPartyId,
          note: ev.payload.note || "",
          artifactName: ev.payload.artifactName || "",
          artifactSha256: ev.payload.artifactSha256 || "",
          artifactSize: ev.payload.artifactSize || 0,
          evalReceipt: ev.payload.evalReceipt || null,
        });
      }
    } else if (ev.kind === "REQUEST_CURE") {
      const rt = obRuntime.get(ev.payload.obligationId);
      if (rt) {
        rt.status = "CURE_REQUESTED";
        rt.cureNotices.push({
          at: ev.at,
          seq: ev.seq,
          actorPartyId: ev.actorPartyId,
          reason: ev.payload.reason,
          deadline: ev.payload.deadline || "",
        });
      }
    } else if (ev.kind === "CONFIRM") {
      const rt = obRuntime.get(ev.payload.obligationId);
      if (rt) {
        rt.status = "CONFIRMED";
        rt.confirmation = {
          at: ev.at,
          seq: ev.seq,
          actorPartyId: ev.actorPartyId,
          note: ev.payload.note || "",
          verifiedSha256: ev.payload.verifiedSha256 || "",
        };
      }
    } else if (ev.kind === "ESCALATE") {
      const rt = obRuntime.get(ev.payload.obligationId);
      if (rt) {
        rt.status = "DISPUTED";
        rt.escalation = {
          at: ev.at,
          seq: ev.seq,
          actorPartyId: ev.actorPartyId,
          reason: ev.payload.reason || "Requested arbiter review",
        };
      }
    } else if (ev.kind === "ARBITER_RULING") {
      const rt = obRuntime.get(ev.payload.obligationId);
      if (rt) {
        rt.status = "RESOLVED";
        rt.ruling = {
          at: ev.at,
          seq: ev.seq,
          actorPartyId: ev.actorPartyId,
          decision: ev.payload.decision,
          makerBps: ev.payload.makerBps ?? (ev.payload.decision === "release" ? 10000 : ev.payload.decision === "refund" ? 0 : 5000),
          rationale: ev.payload.rationale || "",
        };
      }
    } else if (ev.kind === "CLOSE") {
      settledAt = ev.at;
    }
  }

  const partyMap = new Map((terms?.parties || []).map((p) => [p.id, p]));
  const currentSigs = signaturesByHash.get(currentTermsHash) || new Map();
  const signedPartyIds = new Set(currentSigs.keys());
  const requiredSigners = (terms?.parties || []).filter((p) => p.mustSign);
  const allSigned = requiredSigners.length > 0 && requiredSigners.every((p) => signedPartyIds.has(p.id));
  const arbiterParty = (terms?.parties || []).find((p) => p.roleType === "arbiter") || null;

  // Compute dependency unlock & auto-vesting in fixed-point loop
  const isFinalOk = (status) => status === "CONFIRMED" || status === "VESTED" || status === "RESOLVED";
  let changed = true;
  while (changed) {
    changed = false;
    for (const rt of obRuntime.values()) {
      const deps = rt.dependsOn || [];
      const depsMet = deps.every((depId) => {
        const dep = obRuntime.get(depId);
        return dep && isFinalOk(dep.status);
      });
      rt.unlocked = allSigned && depsMet;
      if (rt.unlocked && rt.autoVestOnDependencies && rt.status === "PENDING") {
        rt.status = "VESTED";
        changed = true;
      }
    }
  }

  const obligations = Array.from(obRuntime.values());
  const obligationMap = new Map(obligations.map((o) => [o.id, o]));

  // Consideration Ledger Aggregation (per currency + per party)
  const moneyByCurrency = new Map();
  const partyScale = new Map();
  for (const p of terms?.parties || []) {
    partyScale.set(p.id, {
      party: p,
      giving: [],
      receiving: [],
      signed: signedPartyIds.has(p.id),
      staleSignature: !signedPartyIds.has(p.id) && events.some((e) => e.kind === "SIGN" && e.actorPartyId === p.id),
    });
  }

  for (const ob of obligations) {
    partyScale.get(ob.fromPartyId)?.giving.push(ob);
    partyScale.get(ob.toPartyId)?.receiving.push(ob);
    if (ob.kind === "payment" && Number.isFinite(ob.amount) && ob.amount > 0) {
      const cur = ob.currency || "XTZ";
      if (!moneyByCurrency.has(cur)) {
        moneyByCurrency.set(cur, { currency: cur, promised: 0, funded: 0, confirmed: 0, refunded: 0 });
      }
      const bucket = moneyByCurrency.get(cur);
      bucket.promised += ob.amount;
      if (ob.status === "FUNDED") bucket.funded += ob.funding?.amount ?? ob.amount;
      else if (ob.status === "CONFIRMED") {
        bucket.funded += ob.funding?.amount ?? ob.amount;
        bucket.confirmed += ob.amount;
      } else if (ob.status === "RESOLVED" && ob.ruling) {
        const released = Number(((ob.amount * ob.ruling.makerBps) / 10000).toFixed(6));
        bucket.confirmed += released;
        bucket.refunded += Number((ob.amount - released).toFixed(6));
      }
    }
  }

  const completedCount = obligations.filter((o) => isFinalOk(o.status)).length;
  const disputedCount = obligations.filter((o) => o.status === "DISPUTED").length;
  const cureCount = obligations.filter((o) => o.status === "CURE_REQUESTED").length;
  const readyToSettle = allSigned && obligations.length > 0 && completedCount === obligations.length;

  let status = "DRAFT";
  if (settledAt) status = "SETTLED";
  else if (allSigned) status = "EXECUTED";
  else if (revisionCount > 0) status = "AMENDED";
  else if (signedPartyIds.size > 0) status = "SIGNING";

  const splitTotalBps = (terms?.splits || []).reduce((acc, s) => acc + Number(s.bps || 0), 0);

  return {
    dealId: deal.id,
    terms,
    currentTermsHash,
    revisionCount,
    status,
    executedAt,
    settledAt,
    allSigned,
    signedPartyIds,
    currentSignatures: Object.fromEntries(currentSigs),
    requiredSigners,
    arbiterParty,
    partyMap,
    obligations,
    obligationMap,
    partyScale: Array.from(partyScale.values()),
    considerationTotals: Array.from(moneyByCurrency.values()),
    completedCount,
    totalObligations: obligations.length,
    disputedCount,
    cureCount,
    readyToSettle,
    splitTotalBps,
    tipHash: events[events.length - 1].eventHash,
  };
}

// Fork-safe cryptographic import & merge
export async function mergeDealBundles(localDeal, incomingDeal) {
  const verifyIncoming = await verifyEventChain(incomingDeal);
  if (!verifyIncoming.ok) {
    return {
      status: "INVALID_INCOMING",
      message: "Incoming file failed cryptographic verification",
      verification: verifyIncoming,
    };
  }
  if (!localDeal) {
    return { status: "IMPORTED", deal: incomingDeal, addedCount: incomingDeal.events.length };
  }
  if (localDeal.id !== incomingDeal.id || localDeal.events[0]?.eventHash !== incomingDeal.events[0]?.eventHash) {
    return {
      status: "DIFFERENT_DEAL",
      message: "Incoming file belongs to a different deal or genesis record",
    };
  }

  const localEvs = localDeal.events;
  const incEvs = incomingDeal.events;
  const minLen = Math.min(localEvs.length, incEvs.length);
  let divergeAt = -1;
  for (let i = 0; i < minLen; i += 1) {
    if (localEvs[i].eventHash !== incEvs[i].eventHash) {
      divergeAt = i + 1;
      break;
    }
  }

  if (divergeAt !== -1) {
    return {
      status: "FORK_CONFLICT",
      divergeAt,
      message: `Histories diverged at Event #${divergeAt}. Two offline copies recorded different events after Event #${divergeAt - 1}.`,
    };
  }

  if (incEvs.length === localEvs.length) {
    return { status: "IDENTICAL", deal: localDeal, addedCount: 0, message: "Both copies have the exact same signed history." };
  }

  if (incEvs.length < localEvs.length) {
    return {
      status: "STALE_INCOMING",
      deal: localDeal,
      behindBy: localEvs.length - incEvs.length,
      message: `Incoming file is an older copy (${localEvs.length - incEvs.length} events behind your current desk). Kept your newer history.`,
    };
  }

  return {
    status: "MERGED",
    deal: incomingDeal,
    addedCount: incEvs.length - localEvs.length,
    message: `Verified and merged ${incEvs.length - localEvs.length} new signed event(s).`,
  };
}
