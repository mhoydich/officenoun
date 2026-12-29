import { formatPolicyText, formatShiftReceipt, shiftTitle, tallyShift } from "./rules.js";

const dataNode = document.getElementById("desk-data");
const data = dataNode ? JSON.parse(dataNode.textContent) : null;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

function text(el, value) {
  if (el) el.textContent = value;
}

/* ---- 1. Interactive 9-to-5 shift simulator ---- */
if (data) {
  const staticList = document.getElementById("shift-static");
  const liveBox = document.getElementById("shift-live");
  const tabsWrap = document.getElementById("clock-tabs");
  const nounSlot = document.getElementById("stage-noun");
  const kickerEl = document.getElementById("stage-kicker");
  const titleEl = document.getElementById("stage-title");
  const sceneEl = document.getElementById("stage-scene");
  const choicesEl = document.getElementById("stage-choices");
  const feedbackEl = document.getElementById("stage-feedback");
  const outcomeEl = document.getElementById("stage-outcome");
  const ruleEl = document.getElementById("stage-rule");
  const nextBtn = document.getElementById("stage-next");
  const tabCard = document.getElementById("tab-card");
  const tabTitle = document.getElementById("tab-title");
  const tabLine = document.getElementById("tab-line");
  const tabScores = document.getElementById("tab-scores");
  const tabCopy = document.getElementById("tab-copy");
  const tabRestart = document.getElementById("tab-restart");
  const tabStatus = document.getElementById("tab-status");
  const progressEl = document.getElementById("shift-progress");

  const meters = {
    audit: { val: document.getElementById("m-audit"), bar: document.getElementById("b-audit") },
    velocity: { val: document.getElementById("m-velocity"), bar: document.getElementById("b-velocity") },
    sanity: { val: document.getElementById("m-sanity"), bar: document.getElementById("b-sanity") }
  };

  if (staticList) staticList.hidden = true;
  if (liveBox) liveBox.hidden = false;

  const steps = data.shift;
  const picks = new Array(steps.length).fill(null);
  let current = 0;

  function updateMeters() {
    const scores = tallyShift(steps, picks);
    for (const key of ["audit", "velocity", "sanity"]) {
      text(meters[key].val, `${scores[key]}/100`);
      if (meters[key].bar) meters[key].bar.style.width = `${scores[key]}%`;
    }
    text(progressEl, `Call ${Math.min(current + 1, steps.length)} of ${steps.length} · ${scores.completed} decided`);
    return scores;
  }

  function renderTabs() {
    if (!tabsWrap) return;
    tabsWrap.replaceChildren();
    steps.forEach((step, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = step.time;
      if (picks[idx] !== null) btn.classList.add("done");
      if (idx === current) btn.setAttribute("aria-current", "step");
      btn.addEventListener("click", () => {
        current = idx;
        renderStep();
      });
      tabsWrap.appendChild(btn);
    });
    const reset = document.createElement("button");
    reset.type = "button";
    reset.className = "reset-shift";
    reset.textContent = "Start over";
    reset.addEventListener("click", () => {
      picks.fill(null);
      current = 0;
      text(tabStatus, "");
      renderStep();
    });
    tabsWrap.appendChild(reset);
  }

  function syncNoun(stepIndex) {
    if (!nounSlot) return;
    const sourceSvg = document.querySelector(`#shift-static li[data-step="${stepIndex}"] svg.noun`);
    nounSlot.replaceChildren();
    if (sourceSvg) nounSlot.appendChild(sourceSvg.cloneNode(true));
  }

  function renderStep() {
    const scores = updateMeters();
    renderTabs();
    const step = steps[current];
    syncNoun(current);
    text(kickerEl, `${step.time} · ${step.room}`);
    text(titleEl, step.title);
    text(sceneEl, step.scene);

    if (choicesEl) {
      choicesEl.replaceChildren();
      const picked = picks[current];
      step.choices.forEach((choice, idx) => {
        const li = document.createElement("li");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = choice.label;
        btn.setAttribute("aria-pressed", String(picked === idx));
        btn.disabled = picked !== null;
        btn.addEventListener("click", () => {
          picks[current] = idx;
          renderStep();
        });
        li.appendChild(btn);
        choicesEl.appendChild(li);
      });
    }

    const chosenIdx = picks[current];
    if (chosenIdx !== null) {
      const chosen = step.choices[chosenIdx];
      const net = (chosen.delta.audit || 0) + (chosen.delta.velocity || 0) + (chosen.delta.sanity || 0);
      if (feedbackEl) {
        feedbackEl.hidden = false;
        feedbackEl.classList.toggle("warn", net < 0);
      }
      text(outcomeEl, chosen.outcome);
      text(ruleEl, `2027 desk rule: ${step.rule}`);
      if (nextBtn) {
        const nextOpen = picks.findIndex((p, i) => p === null && i > current);
        const anyOpen = picks.findIndex((p) => p === null);
        if (nextOpen !== -1) {
          nextBtn.hidden = false;
          nextBtn.textContent = `Next: ${steps[nextOpen].time}`;
          nextBtn.onclick = () => { current = nextOpen; renderStep(); };
        } else if (anyOpen !== -1) {
          nextBtn.hidden = false;
          nextBtn.textContent = `Finish ${steps[anyOpen].time}`;
          nextBtn.onclick = () => { current = anyOpen; renderStep(); };
        } else {
          nextBtn.hidden = true;
        }
      }
    } else if (feedbackEl) {
      feedbackEl.hidden = true;
    }

    const done = scores.completed === steps.length;
    if (tabCard) {
      tabCard.hidden = !done;
      if (done) {
        const verdict = shiftTitle(scores);
        text(tabTitle, verdict.title);
        text(tabLine, verdict.line);
        text(tabScores, `Audit trail ${scores.audit}/100 · Cash velocity ${scores.velocity}/100 · Desk sanity ${scores.sanity}/100`);
        if (!reduced) tabCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
    }
  }

  if (tabCopy) {
    tabCopy.addEventListener("click", () => {
      const scores = tallyShift(steps, picks);
      const plain = formatShiftReceipt(scores, new Date().toISOString().slice(0, 10));
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(plain).then(
          () => text(tabStatus, "Copied shift receipt."),
          () => text(tabStatus, "Clipboard blocked here. Print or select the card instead.")
        );
      } else {
        text(tabStatus, "Clipboard unavailable here.");
      }
    });
  }

  if (tabRestart) {
    tabRestart.addEventListener("click", () => {
      picks.fill(null);
      current = 0;
      text(tabStatus, "");
      renderStep();
    });
  }

  renderStep();
}

/* ---- 2. Interactive AI guardrails policy builder ---- */
if (data) {
  const controls = document.getElementById("policy-controls");
  const teamInput = document.getElementById("team-name");
  const output = document.getElementById("policy-output");
  const copyBtn = document.getElementById("policy-copy");
  const printBtn = document.getElementById("policy-print");
  const status = document.getElementById("policy-status");
  const checks = Array.from(document.querySelectorAll("input[data-guard]"));

  if (controls) controls.hidden = false;

  function renderPolicy() {
    const enabled = new Set(checks.filter((c) => c.checked).map((c) => c.dataset.guard));
    const dated = new Date().toISOString().slice(0, 10);
    text(output, formatPolicyText(data.guardrails, enabled, teamInput ? teamInput.value : "Finance Desk", dated));
    text(status, "");
  }

  for (const box of checks) box.addEventListener("change", renderPolicy);
  if (teamInput) teamInput.addEventListener("input", renderPolicy);

  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      const plain = output ? output.textContent : "";
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(plain).then(
          () => text(status, "Copied one-page AI guardrails policy."),
          () => text(status, "Clipboard blocked here. Print or select the text instead.")
        );
      } else {
        text(status, "Clipboard unavailable here.");
      }
    });
  }

  if (printBtn) {
    printBtn.addEventListener("click", () => window.print());
  }

  renderPolicy();
}
