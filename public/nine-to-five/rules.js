// Shared rules for /nine-to-five/. Used by the build, the browser and the tests.

export const START_SCORE = 70;

export function clampScore(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return START_SCORE;
  return Math.max(0, Math.min(100, n));
}

export function tallyShift(steps, picks = []) {
  const state = { audit: START_SCORE, velocity: START_SCORE, sanity: START_SCORE };
  const log = [];
  for (let i = 0; i < steps.length; i++) {
    const choiceIndex = picks[i];
    if (!Number.isInteger(choiceIndex)) continue;
    const choice = steps[i].choices?.[choiceIndex];
    if (!choice) continue;
    state.audit = clampScore(state.audit + (choice.delta?.audit ?? 0));
    state.velocity = clampScore(state.velocity + (choice.delta?.velocity ?? 0));
    state.sanity = clampScore(state.sanity + (choice.delta?.sanity ?? 0));
    log.push({ time: steps[i].time, title: steps[i].title, label: choice.label, outcome: choice.outcome });
  }
  return { ...state, completed: log.length, total: steps.length, log };
}

export function shiftTitle(scores) {
  const { audit, velocity, sanity } = scores;
  if (audit >= 85 && velocity >= 80 && sanity >= 80) {
    return {
      title: "Audit-Proof 2027 Desk Lead",
      line: "Clean controls, fast settlement, and you still made happy hour with your team on speaking terms."
    };
  }
  if (audit < 55) {
    return {
      title: "Audit Finding Pending",
      line: "Cash moved quickly, yet external audit is scheduling a Friday afternoon walkthrough next week."
    };
  }
  if (velocity < 55) {
    return {
      title: "Stuck Behind Friday Cutoff",
      line: "Your controls held, though the business is asking why the 2027 desk still feels like 2014."
    };
  }
  if (sanity < 55) {
    return {
      title: "Needs Two Rounds at 5:30",
      line: "The books balanced, yet desk friction ate your afternoon. Set clearer rules before Monday."
    };
  }
  return {
    title: "Steady Hand on Both Clocks",
    line: "Solid judgment across 9-to-5 controls and 24/7 rails. First drink at 5:30 is well earned."
  };
}

export function formatShiftReceipt(scores, dated = "2026-12-28") {
  const verdict = shiftTitle(scores);
  return [
    "OFFICE NOUN · 9-TO-5 DESK SHIFT RECEIPT (2027)",
    `Result: ${verdict.title}`,
    `Audit trail: ${scores.audit}/100 · Cash velocity: ${scores.velocity}/100 · Desk sanity: ${scores.sanity}/100`,
    `Calls completed: ${scores.completed}/${scores.total}`,
    verdict.line,
    `Dated: ${dated} · https://officenoun.xyz/nine-to-five/`
  ].join("\n");
}

export function formatPolicyText(guardrails, enabledIds, teamName = "Finance Desk", dated = "2026-12-28") {
  const cleanTeam = String(teamName ?? "").replace(/[\r\n\t]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "Finance Desk";
  const selected = guardrails.filter((g) => enabledIds.has(g.id));
  const byGroup = (group) => selected.filter((g) => g.group === group).map((g) => `- ${g.label}`);
  const sections = [
    ["AI MAY READ (READ-ONLY)", byGroup("read")],
    ["AI MAY DRAFT (UNPOSTED)", byGroup("draft")],
    ["HUMAN + DETERMINISTIC CODE REQUIRED", byGroup("gate")]
  ];
  const lines = [
    `OFFICE NOUN · 2027 AI GUARDRAILS POLICY (${cleanTeam.toUpperCase()})`,
    `Dated: ${dated} · https://officenoun.xyz/nine-to-five/`,
    ""
  ];
  for (const [heading, items] of sections) {
    lines.push(heading);
    lines.push(...(items.length ? items : ["- None selected"]));
    lines.push("");
  }
  return lines.join("\n").trim();
}
