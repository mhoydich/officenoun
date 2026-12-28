// Office Noun · Countersign — Deterministic Pixel Noun Portrait & Ink Seal Generator (CC0)
// Uses Office Noun's RLE trait tables (globalThis.OFFICE_TRAITS) so every Tezos tz1 address
// renders a crisp, deterministic 32x32 Office Noun avatar.

const BG_PALETTE = [
  "#e6e1d3",
  "#dde5e0",
  "#ebe0d6",
  "#dde2eb",
  "#eae3cf",
  "#e3dce8",
];

function fnv1a(str) {
  let h = 0x811c9dc5;
  const s = String(str || "office-noun");
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paintTrait(grid, trait, palette) {
  if (!trait?.data || trait.data.length < 12) return;
  const hex = trait.data.slice(2);
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  const top = bytes[1];
  const right = bytes[2];
  const left = bytes[4];
  let x = left;
  let y = top;
  for (let i = 5; i + 1 < bytes.length; i += 2) {
    const run = bytes[i];
    const colorIdx = bytes[i + 1];
    const color = colorIdx && palette[colorIdx] ? palette[colorIdx] : null;
    for (let n = 0; n < run; n += 1) {
      if (color && y >= 0 && y < 32 && x >= 0 && x < 32) {
        grid[y][x] = color;
      }
      x += 1;
      if (x >= right) {
        x = left;
        y += 1;
      }
    }
  }
}

export function renderNounSvg(seedKey, options = {}) {
  const traits = globalThis.OFFICE_TRAITS;
  const size = options.size || 64;
  const hash = fnv1a(seedKey);
  const rand = mulberry32(hash);
  const bg = options.background || BG_PALETTE[hash % BG_PALETTE.length];

  if (!traits || !traits.heads) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><rect width="32" height="32" fill="${bg}"/><rect x="8" y="8" width="16" height="16" fill="#171614"/></svg>`;
  }

  const pick = (pool) => pool[Math.floor(rand() * pool.length)];
  const head = pick(traits.heads);
  const body = pick(traits.bodies);
  const accessory = pick(traits.accessories);
  const glasses = pick(traits.glasses);

  const grid = Array.from({ length: 32 }, () => new Array(32).fill(null));
  [body, accessory, head, glasses].forEach((t) => paintTrait(grid, t, traits.palette));

  let rects = `<rect width="320" height="320" fill="${bg}"/>`;
  for (let y = 0; y < 32; y += 1) {
    let x = 0;
    while (x < 32) {
      const color = grid[y][x];
      let end = x + 1;
      while (color && end < 32 && grid[y][end] === color) end += 1;
      if (color) {
        rects += `<rect x="${x * 10}" y="${y * 10}" width="${(end - x) * 10}" height="10" fill="${color}"/>`;
      }
      x = end;
    }
  }

  const title = `${head.label}, ${glasses.label}`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges" role="img" aria-label="${title}"><title>${title}</title>${rects}</svg>`;
}

export function nounDataUri(seedKey, options = {}) {
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(renderNounSvg(seedKey, options));
}

export function renderNotarySealSvg({ label = "EXECUTED", serial = "CS-001", hashShort = "00000000", color = "#1b5e43" }) {
  const safeLabel = String(label).replace(/[<>&"]/g, "");
  const safeSerial = String(serial).replace(/[<>&"]/g, "");
  const safeHash = String(hashShort).replace(/[<>&"]/g, "");
  return `<svg viewBox="0 0 132 132" width="108" height="108" xmlns="http://www.w3.org/2000/svg" aria-label="${safeLabel} notary stamp">
    <circle cx="66" cy="66" r="61" fill="none" stroke="${color}" stroke-width="2.5" stroke-dasharray="4 3"/>
    <circle cx="66" cy="66" r="53" fill="none" stroke="${color}" stroke-width="1.5"/>
    <circle cx="66" cy="66" r="48" fill="${color}" fill-opacity="0.06"/>
    <text x="66" y="39" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="7.5" font-weight="700" letter-spacing="1.6" fill="${color}">OFFICE NOUN</text>
    <line x1="25" y1="48" x2="107" y2="48" stroke="${color}" stroke-width="1.2"/>
    <text x="66" y="71" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="13.5" font-weight="800" letter-spacing="1.2" fill="${color}">${safeLabel}</text>
    <line x1="25" y1="81" x2="107" y2="81" stroke="${color}" stroke-width="1.2"/>
    <text x="66" y="96" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="7.5" font-weight="600" letter-spacing="1" fill="${color}">${safeSerial}</text>
    <text x="66" y="108" text-anchor="middle" font-family="ui-monospace, Menlo, monospace" font-size="7" fill="${color}" opacity="0.8">#${safeHash}</text>
  </svg>`;
}
