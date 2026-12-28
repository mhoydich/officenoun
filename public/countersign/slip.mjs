// Office Noun · Countersign — Standalone Triplicate Signing Slip & Archival Certificate Exporter
// Exports a self-contained offline HTML certificate in authentic Triplicate style:
// White (Master Terms) · Canary (Consideration & Proof Schedule) · Pink (Cryptographic Tezos Seal & Chain)

import { nounDataUri, renderNotarySealSvg } from "./noun-seal.mjs";

function escSlip(s) {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildTriplicateSlipHtml(deal, state, verifyReport) {
  const { terms } = state;
  const sealColor =
    state.status === "SETTLED"
      ? "#1b5e43"
      : state.status === "EXECUTED"
      ? "#1e4ed8"
      : "#c9382b";
  const sealSvg = renderNotarySealSvg({
    label: state.status,
    serial: terms.serial,
    hashShort: state.tipHash.slice(0, 8),
    color: sealColor,
  });

  const partiesHtml = state.partyScale
    .map(({ party, signed, staleSignature }) => {
      const avatar = nounDataUri(party.tz1 || party.name, { size: 48 });
      const sigBadge = signed
        ? `<span class="badge ok">INKED · ${escSlip(state.currentSignatures[party.id]?.edsig?.slice(0, 14) || "")}…</span>`
        : staleSignature
        ? `<span class="badge warn">STALE SIG (RE-SIGN NEEDED)</span>`
        : `<span class="badge pending">UNSIGNED</span>`;
      return `<div class="party">
        <img src="${avatar}" alt="${escSlip(party.name)}" width="48" height="48" class="noun"/>
        <div>
          <div class="p-name">${escSlip(party.name)} <span class="p-role">${escSlip(party.role)}</span></div>
          <div class="mono small">${escSlip(party.tz1)}</div>
          <div style="margin-top:4px">${sigBadge}</div>
        </div>
      </div>`;
    })
    .join("");

  const obligationsHtml = state.obligations
    .map((ob) => {
      const fromName = state.partyMap.get(ob.fromPartyId)?.name || ob.fromPartyId;
      const toName = state.partyMap.get(ob.toPartyId)?.name || ob.toPartyId;
      const verName = state.partyMap.get(ob.verifierPartyId || ob.toPartyId)?.name || toName;
      const latestDel = ob.deliveries[ob.deliveries.length - 1];
      const proofLine = latestDel?.artifactSha256
        ? `<div class="mono small">Sealed Proof: ${escSlip(latestDel.artifactName || "artifact")} · sha256:${escSlip(latestDel.artifactSha256.slice(0, 24))}…${latestDel.evalReceipt ? ` · ${escSlip(latestDel.evalReceipt.summary)}` : ""}</div>`
        : "";
      const rulingLine = ob.ruling
        ? `<div class="mono small">Arbiter Ruling: ${escSlip(ob.ruling.decision.toUpperCase())} (${(ob.ruling.makerBps / 100).toFixed(1)}%) — ${escSlip(ob.ruling.rationale)}</div>`
        : "";
      return `<tr>
        <td class="mono"><b>${escSlip(ob.code)}</b></td>
        <td>
          <b>${escSlip(ob.title)}</b> <span class="pill">${escSlip(ob.kind)}</span>
          <div class="desc">${escSlip(ob.description)}</div>
          ${ob.licenseScope ? `<div class="small"><b>License / Guardrail:</b> ${escSlip(ob.licenseScope)}</div>` : ""}
          ${proofLine}
          ${rulingLine}
        </td>
        <td class="small">${escSlip(fromName)} → ${escSlip(toName)}<br/><span class="muted">Confirms: ${escSlip(verName)}</span></td>
        <td class="mono">${ob.amount ? `${escSlip(ob.amount)} ${escSlip(ob.currency)}` : "Non-cash"}</td>
        <td><span class="pill st-${escSlip(ob.status.toLowerCase())}">${escSlip(ob.status)}</span></td>
      </tr>`;
    })
    .join("");

  const chainHtml = (deal.events || [])
    .map((ev, idx) => {
      const chk = verifyReport?.results?.[idx];
      const who = state.partyMap.get(ev.actorPartyId)?.name || ev.actorPartyId;
      return `<tr>
        <td class="mono">#${ev.seq}</td>
        <td class="mono"><b>${escSlip(ev.kind)}</b></td>
        <td>${escSlip(who)}<div class="mono tiny">${escSlip(ev.signerTz1)}</div></td>
        <td class="mono tiny">${escSlip(ev.at)}</td>
        <td class="mono tiny">sig: ${escSlip(ev.edsig.slice(0, 18))}…<br/>hash: ${escSlip(ev.eventHash.slice(0, 18))}…</td>
        <td class="mono">${chk?.ok ? "✓ VALID" : "✗ INVALID"}</td>
      </tr>`;
    })
    .join("");

  const embeddedJson = JSON.stringify(deal).replace(/<\//g, "<\\/");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escSlip(terms.serial)} · ${escSlip(terms.title)} — Office Noun Countersign Slip</title>
<style>
  :root{--ink:#171614;--muted:#5c584f;--rule:#cfc7b6;--white:#fffdf8;--canary:#fdf7dc;--pink:#fcebe8;--green:#1b5e43;--red:#c9382b;--blue:#1e4ed8}
  *{box-sizing:border-box}
  body{margin:0;padding:24px;background:#ece6d8;color:var(--ink);font:14px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
  .mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
  .small{font-size:12px}.tiny{font-size:10.5px}.muted{color:var(--muted)}
  .sheet{max-width:900px;margin:0 auto 20px;border:1.5px solid var(--ink);padding:26px 28px;box-shadow:0 10px 30px -20px rgba(0,0,0,.35);position:relative}
  .sheet.white{background:var(--white)}
  .sheet.canary{background:var(--canary)}
  .sheet.pink{background:var(--pink)}
  .strip{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid var(--ink);padding-bottom:8px;margin-bottom:18px;font:700 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.12em;text-transform:uppercase}
  .head{display:flex;justify-content:space-between;gap:20px;align-items:flex-start}
  h1{margin:0 0 6px;font:800 30px/1.05 Georgia,"Times New Roman",serif;letter-spacing:-.02em}
  h2{margin:0 0 12px;font:800 17px/1.2 Georgia,"Times New Roman",serif}
  .parties{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:12px;margin-top:16px}
  .party{display:flex;gap:12px;align-items:center;border:1px solid var(--rule);background:rgba(255,255,255,.7);padding:10px}
  .noun{image-rendering:pixelated;border:1px solid var(--ink);flex:none}
  .p-name{font-weight:700}.p-role{font-size:11px;color:var(--muted);font-weight:500;margin-left:4px}
  .badge{display:inline-block;padding:2px 6px;font:700 10px/1.2 ui-monospace,Menlo,monospace;border:1px solid currentColor}
  .badge.ok{color:var(--green)}.badge.warn{color:var(--red)}.badge.pending{color:var(--muted)}
  table{width:100%;border-collapse:collapse;margin-top:10px}
  th,td{border:1px solid var(--rule);padding:8px 9px;text-align:left;vertical-align:top}
  th{background:rgba(23,22,20,.06);font:700 10.5px/1.2 ui-monospace,Menlo,monospace;text-transform:uppercase;letter-spacing:.08em}
  .desc{font-size:12.5px;color:#35322c;margin-top:3px}
  .pill{display:inline-block;padding:1px 6px;border:1px solid var(--ink);font:700 10px/1.3 ui-monospace,Menlo,monospace;text-transform:uppercase}
  .st-confirmed,.st-vested,.st-resolved{background:#dcfce7;border-color:var(--green);color:var(--green)}
  .st-disputed,.st-cure_requested{background:#fee2e2;border-color:var(--red);color:var(--red)}
  .st-delivered,.st-funded{background:#dbeafe;border-color:var(--blue);color:var(--blue)}
  .actions{max-width:900px;margin:0 auto 14px;display:flex;gap:10px;justify-content:flex-end}
  button{padding:8px 14px;border:1.5px solid var(--ink);background:var(--white);font:700 12px/1 ui-monospace,Menlo,monospace;cursor:pointer}
  button.primary{background:var(--ink);color:var(--white)}
  .sheet.pink td,.sheet.pink th{padding:4.5px 7px;line-height:1.3}
  @media print{
    body{background:#fff;padding:0}
    .actions{display:none}
    .sheet{box-shadow:none;margin:0 0 12px}
    .sheet.canary,.sheet.pink{page-break-before:always}
  }
</style>
</head>
<body>
<div class="actions">
  <button class="primary" onclick="window.print()">Print Triplicate / Save PDF</button>
  <button onclick="downloadJson()">Download Signed .countersign.json</button>
</div>

<section class="sheet white">
  <div class="strip"><span>COPY 1 · WHITE · MASTER AGREEMENT</span><span>OFFICE NOUN COUNTERSIGN · ${escSlip(terms.serial)}</span></div>
  <div class="head">
    <div>
      <h1>${escSlip(terms.title)}</h1>
      <div class="muted">${escSlip(terms.subtitle)}</div>
      <p style="margin:12px 0 0">${escSlip(terms.summary)}</p>
      ${terms.linkedVoteHash ? `<div class="mono small" style="margin-top:8px"><b>Linked OSFD Vote:</b> ${escSlip(terms.linkedVoteHash)}</div>` : ""}
      <div class="mono small" style="margin-top:6px"><b>Terms SHA-256:</b> ${escSlip(state.currentTermsHash)} · <b>Cure Window:</b> ${terms.cureWindowHours}h</div>
    </div>
    <div style="flex:none">${sealSvg}</div>
  </div>
  <h2 style="margin-top:20px">Parties &amp; Tezos Seals</h2>
  <div class="parties">${partiesHtml}</div>
  <p class="small muted" style="margin-top:16px">${escSlip(terms.governingNote)}</p>
</section>

<section class="sheet canary">
  <div class="strip"><span>COPY 2 · CANARY · CONSIDERATION &amp; PROOF SCHEDULE</span><span>${state.completedCount}/${state.totalObligations} OBLIGATIONS FINALIZED</span></div>
  <h2>Exchange of Consideration &amp; Confirmation Gates</h2>
  <table>
    <thead><tr><th>Code</th><th>Obligation &amp; Verification Proof</th><th>Flow &amp; Confirmer</th><th>Value</th><th>Status</th></tr></thead>
    <tbody>${obligationsHtml}</tbody>
  </table>
  ${
    terms.splits?.length
      ? `<h2 style="margin-top:18px">Codified Tezos Revenue Split</h2><div class="mono small">${terms.splits
          .map((s) => `${escSlip(s.label)}: ${(s.bps / 100).toFixed(2)}% (${s.bps} bps)`)
          .join(" · ")}</div>`
      : ""
  }
</section>

<section class="sheet pink">
  <div class="strip"><span>COPY 3 · PINK · TEZOS ED25519 HASH-CHAINED AUDIT TRAIL</span><span>CHAIN: ${verifyReport?.ok ? "VERIFIED INTACT" : "CHECK FAILED"}</span></div>
  <h2>Cryptographic Event Log (${deal.events.length} Signed Events)</h2>
  <table>
    <thead><tr><th>Seq</th><th>Action</th><th>Signer (tz1)</th><th>UTC Timestamp</th><th>Tezos edsig &amp; Chain Hash</th><th>Audit</th></tr></thead>
    <tbody>${chainHtml}</tbody>
  </table>
  <p class="mono tiny muted" style="margin-top:14px">Every event packs a Micheline 0x0501 string, hashes with Blake2b-256, and signs with WebCrypto Ed25519 (verifiable via Taquito &amp; Tezos nodes). Re-import this file's embedded JSON into Office Noun Countersign to continue signing or inspect.</p>
</section>

<script id="countersign-bundle" type="application/json">${embeddedJson}</script>
<script>
function downloadJson(){
  const raw=document.getElementById("countersign-bundle").textContent;
  const blob=new Blob([raw],{type:"application/json"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download=${JSON.stringify(`${terms.serial.toLowerCase()}.countersign.json`)};
  a.click();
}
</script>
</body>
</html>`;
}
