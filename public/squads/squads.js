import { formatSquadCharter, needsDaoCheck } from "./rules.js";

const dataEl = document.getElementById("squads-data");
if (dataEl) {
  const data = JSON.parse(dataEl.textContent);
  const byId = (id) => document.getElementById(id);

  // ---- 1. Interactive 6-session reading room ----
  const live = byId("seminar-live");
  const staticList = byId("static-sessions");
  const sessionButtons = [...document.querySelectorAll("[data-session]")];
  const svgCache = new Map();
  if (staticList) {
    for (const art of staticList.querySelectorAll("[data-session-svg]")) {
      const svg = art.querySelector("svg.noun");
      if (svg) svgCache.set(art.dataset.sessionSvg, svg);
    }
  }

  let sessionIndex = 0;
  function renderSession(index) {
    sessionIndex = (index + data.sessions.length) % data.sessions.length;
    const s = data.sessions[sessionIndex];
    for (const btn of sessionButtons) {
      btn.setAttribute("aria-pressed", String(btn.dataset.session === s.id));
    }
    const nounHost = byId("session-noun");
    const svg = svgCache.get(s.id);
    if (nounHost && svg) nounHost.replaceChildren(svg.cloneNode(true));
    byId("session-kicker").textContent = `${s.code} · ${s.author} (${s.year})`;
    byId("session-title").textContent = s.title;
    byId("session-thesis").textContent = s.thesis;
    byId("session-now").textContent = s.in2027;
    byId("session-prompt").textContent = s.question;

    const readingHost = byId("session-reading");
    if (readingHost) {
      const lead = document.createElement("span");
      const label = document.createElement("b");
      label.textContent = "Primary reading: ";
      lead.append(label, document.createTextNode(s.readingLabel));
      const link = document.createElement("a");
      link.href = s.readingUrl;
      link.rel = "noopener";
      link.textContent = "Read original essay";
      readingHost.replaceChildren(lead, link);
    }
  }

  if (live && staticList && sessionButtons.length) {
    live.hidden = false;
    staticList.hidden = true;
    for (const btn of sessionButtons) {
      btn.addEventListener("click", () => {
        const idx = data.sessions.findIndex((s) => s.id === btn.dataset.session);
        if (idx >= 0) renderSession(idx);
      });
    }
    const prevBtn = byId("session-prev");
    const nextBtn = byId("session-next");
    if (prevBtn) prevBtn.addEventListener("click", () => renderSession(sessionIndex - 1));
    if (nextBtn) nextBtn.addEventListener("click", () => renderSession(sessionIndex + 1));
    renderSession(0);
  }

  // ---- 2. Interactive "Find Your Squad Goals" Markdown Charter Builder ----
  const form = byId("charter-form");
  const out = byId("charter-output");
  const verdictTitle = byId("verdict-title");
  const verdictWhy = byId("verdict-why");
  const copyBtn = byId("charter-copy");
  const printBtn = byId("charter-print");
  const status = byId("charter-status");

  if (form && out) {
    form.hidden = false;
    const fields = {
      name: byId("c-name"),
      size: byId("c-size"),
      rhythm: byId("c-rhythm"),
      rail: byId("c-rail"),
      obsession: byId("c-obsession")
    };

    const currentInput = () => ({
      name: fields.name.value,
      size: fields.size.value,
      rhythm: fields.rhythm.value,
      rail: fields.rail.value,
      obsession: fields.obsession.value
    });

    function updateCharter() {
      const input = currentInput();
      const check = needsDaoCheck(input.size, input.rail);
      if (verdictTitle) verdictTitle.textContent = check.verdict;
      if (verdictWhy) verdictWhy.textContent = check.why;
      out.textContent = formatSquadCharter(input, data.charterOptions, data.checked);
    }

    for (const el of Object.values(fields)) {
      el.addEventListener("input", updateCharter);
      el.addEventListener("change", updateCharter);
    }

    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(out.textContent);
          status.textContent = "Markdown charter copied.";
        } catch {
          status.textContent = "Select the Markdown charter to copy.";
        }
      });
    }
    if (printBtn) printBtn.addEventListener("click", () => window.print());
    updateCharter();
  }
}
