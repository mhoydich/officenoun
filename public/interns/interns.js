// Preview your whole Office Noun inside the empty intern wall frame.
// Lazy-loads badge-traits.json only when someone submits a name; nothing is sent off-device.
import { LINES, PHOTOS, composeGrid, hashHandle, normalizeHandle, picks } from "../kit/office-badge.js";

const SVG_NS = "http://www.w3.org/2000/svg";
let traitsPromise = null;

function loadTraits() {
  if (!traitsPromise) {
    traitsPromise = fetch("../kit/badge-traits.json").then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    });
  }
  return traitsPromise;
}

export function buildPortraitNode(doc, grid, bg, label) {
  const svg = doc.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 32 32");
  svg.setAttribute("width", "224");
  svg.setAttribute("height", "224");
  svg.setAttribute("shape-rendering", "crispEdges");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", label);

  const backdrop = doc.createElementNS(SVG_NS, "rect");
  backdrop.setAttribute("width", "32");
  backdrop.setAttribute("height", "32");
  backdrop.setAttribute("fill", bg);
  svg.appendChild(backdrop);

  for (let y = 0; y < 32; y++) {
    for (let x = 0; x < 32; ) {
      const c = grid[y][x];
      if (!c) { x++; continue; }
      let e = x + 1;
      while (e < 32 && grid[y][e] === c) e++;
      const rect = doc.createElementNS(SVG_NS, "rect");
      rect.setAttribute("x", String(x));
      rect.setAttribute("y", String(y));
      rect.setAttribute("width", String(e - x));
      rect.setAttribute("height", "1");
      rect.setAttribute("fill", c);
      svg.appendChild(rect);
      x = e;
    }
  }
  return svg;
}

export async function previewHandle(raw, traits) {
  const handle = normalizeHandle(raw);
  if (!handle) return null;
  const p = picks(await hashHandle(handle), traits);
  const grid = composeGrid(p, traits);
  const bg = PHOTOS[p.photo];
  const dept = traits.heads[p.head][0].replace(/-/g, " ");
  const line = LINES[p.line];
  return { handle, grid, bg, dept, line };
}

function mount() {
  if (typeof document === "undefined") return;
  const form = document.getElementById("try-form");
  const input = document.getElementById("handle-input");
  const slot = document.getElementById("empty-slot");
  const nameEl = document.getElementById("plate-name");
  const deptEl = document.getElementById("plate-dept");
  const lineEl = document.getElementById("plate-line");
  const noteEl = document.getElementById("try-note");
  if (!form || !input || !slot || !nameEl || !deptEl || !lineEl || !noteEl) return;

  async function render(raw) {
    const clean = normalizeHandle(raw);
    if (!clean) return;
    deptEl.textContent = "framing your noun...";
    try {
      const traits = await loadTraits();
      const out = await previewHandle(clean, traits);
      if (!out) return;
      const label = `Whole Office Noun for @${out.handle}, ${out.dept} department`;
      const svg = buildPortraitNode(document, out.grid, out.bg, label);
      slot.replaceChildren(svg);
      nameEl.textContent = `@${out.handle}`;
      deptEl.textContent = `${out.dept} dept`;
      lineEl.textContent = out.line;

      noteEl.textContent = "Same Noun as your full badge: ";
      const a = document.createElement("a");
      a.href = `/badge/?h=${encodeURIComponent(out.handle)}`;
      a.textContent = "print the badge";
      noteEl.appendChild(a);
      noteEl.appendChild(document.createTextNode(". Ship one small PR to hang it on this wall."));
    } catch {
      deptEl.textContent = "could not load traits here";
      lineEl.textContent = "you can still pick a job below and open a pull request.";
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    void render(input.value);
  });

  try {
    const initial = new URLSearchParams(location.search).get("h");
    if (initial) {
      input.value = initial.slice(0, 40);
      void render(initial);
    }
  } catch {
    // ignore malformed URL state
  }
}

mount();
