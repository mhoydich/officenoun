import { findById, formatIntroNote, formatSprintPlan } from "./rules.js";

const dataNode = document.getElementById("pathways-data");
const data = dataNode ? JSON.parse(dataNode.textContent) : null;

function text(el, value) {
  if (el) el.textContent = value;
}

/* ---- 1. Interactive 14-day Track x Global Region Builder ---- */
if (data) {
  const staticTracks = document.getElementById("static-tracks");
  const liveBoard = document.getElementById("sprint-live");
  const trackBtns = Array.from(document.querySelectorAll("button[data-track]"));
  const regionBtns = Array.from(document.querySelectorAll("button[data-region]"));
  const nounSlot = document.getElementById("track-noun");
  const kicker = document.getElementById("sprint-kicker");
  const title = document.getElementById("sprint-title");
  const d1 = document.getElementById("sprint-d1");
  const d2 = document.getElementById("sprint-d2");
  const d3 = document.getElementById("sprint-d3");
  const regHead = document.getElementById("reg-head");
  const regOverlap = document.getElementById("reg-overlap");
  const regEdge = document.getElementById("reg-edge");
  const regSpecial = document.getElementById("reg-special");
  const regComp = document.getElementById("reg-comp");
  const copySprint = document.getElementById("sprint-copy");
  const printSprint = document.getElementById("sprint-print");
  const sprintStatus = document.getElementById("sprint-status");

  if (staticTracks) staticTracks.hidden = true;
  if (liveBoard) liveBoard.hidden = false;

  let activeTrack = data.tracks[0].id;
  let activeRegion = data.regions[0].id;

  function renderSprint() {
    const track = findById(data.tracks, activeTrack);
    const region = findById(data.regions, activeRegion);
    for (const b of trackBtns) b.setAttribute("aria-pressed", String(b.dataset.track === track.id));
    for (const b of regionBtns) b.setAttribute("aria-pressed", String(b.dataset.region === region.id));
    if (nounSlot) {
      const src = document.querySelector(`#static-tracks [data-track-svg="${track.id}"] svg.noun`);
      nounSlot.replaceChildren();
      if (src) nounSlot.appendChild(src.cloneNode(true));
    }
    text(kicker, `${track.name} · ${region.name} (${region.tz})`);
    text(title, track.tagline);
    text(d1, track.days1);
    text(d2, track.days2);
    text(d3, track.days3);
    text(regHead, `${region.name} · ${region.tz}`);
    text(regOverlap, region.overlap);
    text(regEdge, region.edge);
    text(regSpecial, region.special);
    text(regComp, region.compliance);
    text(sprintStatus, "");
  }

  for (const b of trackBtns) {
    b.addEventListener("click", () => { activeTrack = b.dataset.track; renderSprint(); });
  }
  for (const b of regionBtns) {
    b.addEventListener("click", () => { activeRegion = b.dataset.region; renderSprint(); });
  }
  if (copySprint) {
    copySprint.addEventListener("click", () => {
      const track = findById(data.tracks, activeTrack);
      const region = findById(data.regions, activeRegion);
      const plain = formatSprintPlan(track, region, new Date().toISOString().slice(0, 10));
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(plain).then(
          () => text(sprintStatus, "Copied your 14-day global sprint plan."),
          () => text(sprintStatus, "Clipboard blocked here. Print or select the plan instead.")
        );
      } else {
        text(sprintStatus, "Clipboard unavailable here.");
      }
    });
  }
  if (printSprint) printSprint.addEventListener("click", () => window.print());
  renderSprint();

  /* ---- 2. Interactive Auth & Stack Picker ---- */
  const stackTabs = document.getElementById("stack-tabs");
  const stackSpot = document.getElementById("stack-spot");
  if (stackTabs && stackSpot) {
    stackTabs.hidden = false;
    stackSpot.hidden = false;
    const btns = Array.from(stackTabs.querySelectorAll("button[data-stack]"));
    const sTitle = document.getElementById("s-title");
    const sAuth = document.getElementById("s-auth");
    const sHost = document.getElementById("s-host");
    const sData = document.getElementById("s-data");
    const sChain = document.getElementById("s-chain");
    const sPay = document.getElementById("s-pay");
    const sWhy = document.getElementById("s-why");

    function pickStack(id) {
      const st = findById(data.stacks, id);
      for (const b of btns) b.setAttribute("aria-pressed", String(b.dataset.stack === st.id));
      text(sTitle, st.name);
      text(sAuth, st.auth);
      text(sHost, st.hosting);
      text(sData, st.data);
      text(sChain, st.chain);
      text(sPay, st.payments);
      text(sWhy, st.why);
    }
    for (const b of btns) b.addEventListener("click", () => pickStack(b.dataset.stack));
    pickStack(data.stacks[0].id);
  }

  /* ---- 3. Interactive First-Contribution Intro Builder ---- */
  const form = document.getElementById("intro-form");
  const out = document.getElementById("intro-output");
  const copyIntro = document.getElementById("intro-copy");
  const introStatus = document.getElementById("intro-status");
  if (form && out) {
    form.hidden = false;
    const fTrack = document.getElementById("f-track");
    const fRegion = document.getElementById("f-region");
    const fHobby = document.getElementById("f-hobby");
    const fHandle = document.getElementById("f-handle");
    const fAi = document.getElementById("f-ai");
    const fIdea = document.getElementById("f-idea");

    function renderIntro() {
      text(out, formatIntroNote({
        track: fTrack.value,
        region: fRegion.value,
        hobby: fHobby.value,
        handle: fHandle.value,
        aiTool: fAi.value,
        idea: fIdea.value
      }, data.tracks, data.regions, data.hobbies));
      text(introStatus, "");
    }
    for (const el of [fTrack, fRegion, fHobby, fHandle, fAi, fIdea]) {
      el.addEventListener("input", renderIntro);
      el.addEventListener("change", renderIntro);
    }
    if (copyIntro) {
      copyIntro.addEventListener("click", () => {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(out.textContent).then(
            () => text(introStatus, "Copied intro note."),
            () => text(introStatus, "Clipboard blocked here. Select the text instead.")
          );
        } else {
          text(introStatus, "Clipboard unavailable here.");
        }
      });
    }
    renderIntro();
  }
}
