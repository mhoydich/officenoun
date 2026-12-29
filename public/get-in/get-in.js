import { SAMPLE_SLIP, buildSlip, formatSlipText, kentoVerdict, matchesFilter } from "./rules.js";

const dataNode = document.getElementById("entries-data");
const data = dataNode ? JSON.parse(dataNode.textContent) : null;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

function text(el, value) {
  if (el) el.textContent = value;
}

/* ---- 1. Open doors filter + status mat ---- */
if (data) {
  const filters = document.getElementById("filters");
  const cells = Array.from(document.querySelectorAll(".door-cell[data-door]"));
  const matName = document.getElementById("mat-name");
  const matVenue = document.getElementById("mat-venue");
  const matSaid = document.getElementById("mat-said");
  const matEntry = document.getElementById("mat-entry");
  const matJump = document.getElementById("mat-jump");

  if (filters) filters.hidden = false;

  const bySlug = new Map(data.doors.map((d) => [d.slug, d]));

  function selectDoor(slug, focusCard = false) {
    const door = bySlug.get(slug);
    if (!door) return;
    for (const cell of cells) {
      cell.classList.toggle("on", cell.dataset.door === slug);
    }
    if (matName && matName.firstChild) matName.firstChild.textContent = door.name;
    text(matVenue, door.venue);
    text(matSaid, `${door.short} `);
    if (matJump) {
      matJump.href = `#${door.slug}`;
      matJump.textContent = "Read full brief";
      matJump.hidden = false;
      if (matSaid) matSaid.appendChild(matJump);
    }
    text(matEntry, door.entry);
    if (focusCard) {
      const card = document.getElementById(door.slug);
      if (card) {
        if (card.tagName === "DETAILS") card.open = true;
        card.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      }
    }
  }

  for (const cell of cells) {
    const link = cell.querySelector("a");
    if (!link) continue;
    link.addEventListener("click", (event) => {
      const slug = cell.dataset.door;
      if (!cell.classList.contains("on")) {
        event.preventDefault();
        selectDoor(slug, false);
      } else {
        const card = document.getElementById(slug);
        if (card && card.tagName === "DETAILS") card.open = true;
      }
    });
  }

  if (filters) {
    const buttons = Array.from(filters.querySelectorAll("button[data-filter]"));
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.filter;
        for (const b of buttons) b.setAttribute("aria-pressed", String(b === btn));
        let firstMatch = null;
        for (const cell of cells) {
          const door = bySlug.get(cell.dataset.door);
          const ok = matchesFilter(door, id);
          cell.classList.toggle("dim", !ok);
          if (ok && !firstMatch) firstMatch = door.slug;
        }
        const activeCell = cells.find((c) => c.classList.contains("on"));
        if (firstMatch && (!activeCell || activeCell.classList.contains("dim"))) {
          selectDoor(firstMatch, false);
        }
      });
    });
  }
}

/* ---- 2. Two calls on five Kento cards ---- */
const kentoBox = document.getElementById("kento-box");
if (kentoBox) {
  kentoBox.classList.remove("no-js");
  const picks = Array.from(kentoBox.querySelectorAll(".kcard"));
  const question = document.getElementById("kento-q");
  const note = document.getElementById("kento-note");
  const keepOut = document.getElementById("kento-keep");
  const sellOut = document.getElementById("kento-sell");
  const resetBtn = document.getElementById("kento-reset");
  if (resetBtn) resetBtn.hidden = false;

  let wall = null;
  let market = null;

  function renderKento(shouldFocus = false) {
    const done = Boolean(market);
    kentoBox.classList.toggle("revealed", done);
    text(keepOut, wall ? wall.dataset.name : "None yet");
    text(sellOut, market ? market.dataset.name : "None yet");
    for (const btn of picks) {
      const isWall = btn === wall;
      const isMarket = btn === market;
      btn.toggleAttribute("data-picked", isWall || isMarket);
      btn.disabled = done;
      const rarity = btn.querySelector(".rarity");
      const flag = btn.querySelector(".flag");
      text(rarity, done ? btn.dataset.rank : isWall ? "Pick again" : "Select");
      text(flag, isWall && isMarket ? "Both picks" : isWall ? "Your wall" : isMarket ? "Market pick" : "");
    }
    const copy = kentoVerdict(
      wall ? { name: wall.dataset.name, rank: wall.dataset.rank } : null,
      market ? { name: market.dataset.name, rank: market.dataset.rank } : null
    );
    text(question, copy.heading);
    text(note, copy.note);
    if (shouldFocus && question) question.focus({ preventScroll: true });
  }

  for (const btn of picks) {
    btn.disabled = false;
    btn.addEventListener("click", () => {
      if (!wall) wall = btn;
      else if (!market) market = btn;
      renderKento(true);
    });
  }
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      wall = null;
      market = null;
      renderKento(true);
    });
  }
  renderKento(false);
}

/* ---- 3. Dated scout slip builder ---- */
const slipForm = document.getElementById("slip-form");
if (slipForm) {
  slipForm.hidden = false;
  const trackEl = document.getElementById("slip-track");
  const subjectEl = document.getElementById("slip-subject");
  const callEl = document.getElementById("slip-call");
  const horizonEl = document.getElementById("slip-horizon");
  const confEl = document.getElementById("slip-conf");
  const confOut = document.getElementById("slip-conf-out");
  const copyBtn = document.getElementById("slip-copy");
  const printBtn = document.getElementById("slip-print");
  const resetSlipBtn = document.getElementById("slip-reset");
  const statusEl = document.getElementById("slip-status");

  const outTrack = document.getElementById("out-track");
  const outSubject = document.getElementById("out-subject");
  const outCall = document.getElementById("out-call");
  const outHorizon = document.getElementById("out-horizon");
  const outConf = document.getElementById("out-conf");
  const outDated = document.getElementById("out-dated");

  function currentInput() {
    return {
      track: trackEl.value,
      subject: subjectEl.value,
      call: callEl.value,
      horizon: horizonEl.value,
      confidence: confEl.value,
      dated: new Date().toISOString().slice(0, 10)
    };
  }

  function updateSlip() {
    const slip = buildSlip(currentInput());
    text(confOut, `${slip.confidence}%`);
    text(outTrack, slip.trackLabel);
    text(outSubject, slip.subject);
    text(outCall, slip.call);
    text(outHorizon, slip.horizonLabel);
    text(outConf, `${slip.confidence}%`);
    text(outDated, slip.dated);
    text(statusEl, "");
  }

  for (const el of [trackEl, subjectEl, callEl, horizonEl, confEl]) {
    el.addEventListener("input", updateSlip);
    el.addEventListener("change", updateSlip);
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", () => {
      const plain = formatSlipText(currentInput());
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(plain).then(
          () => text(statusEl, "Copied plain-text scout slip."),
          () => text(statusEl, "Clipboard blocked in this browser. Print or select the slip instead.")
        );
      } else {
        text(statusEl, "Clipboard unavailable here. Print or select the slip instead.");
      }
    });
  }

  if (printBtn) {
    printBtn.addEventListener("click", () => window.print());
  }

  if (resetSlipBtn) {
    resetSlipBtn.addEventListener("click", () => {
      trackEl.value = SAMPLE_SLIP.track;
      subjectEl.value = SAMPLE_SLIP.subject;
      callEl.value = SAMPLE_SLIP.call;
      horizonEl.value = SAMPLE_SLIP.horizon;
      confEl.value = String(SAMPLE_SLIP.confidence);
      updateSlip();
      text(statusEl, "Restored example slip.");
    });
  }

  updateSlip();
}
