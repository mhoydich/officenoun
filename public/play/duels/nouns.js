// Safe DOM builders and Office Noun pixel-portrait renderer. CC0.

export function el(tag, text, cls) {
  const node = document.createElement(tag);
  if (text !== undefined && text !== null) node.textContent = String(text);
  if (cls) node.className = cls;
  return node;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

// Days 1–10 are hand-drawn SVGs. Keep one local image per drawing and repaint
// each waiting canvas once, even if the game asks for it on every frame.
const illustrations = new Map();
function illustration(path) {
  if (illustrations.has(path)) return illustrations.get(path);
  const image = new Image();
  const waiting = new Map();
  image.onload = () => {
    for (const paint of waiting.values()) paint();
    waiting.clear();
  };
  image.onerror = () => waiting.clear();
  image.src = '/' + path;
  const entry = { image, waiting };
  illustrations.set(path, entry);
  return entry;
}

export function drawNounOn(ctx, day, x, y, size, flipX = false) {
  if (typeof globalThis.OfficeNoun?.forDay !== 'function') return;
  const person = globalThis.OfficeNoun.forDay(day);
  const art = person.svgPath ? illustration(person.svgPath) : null;
  if (art && !art.image.complete) {
    art.waiting.set(ctx, () => drawNounOn(ctx, day, x, y, size, flipX));
    return;
  }
  if (art ? !art.image.naturalWidth : !person.grid) return;
  const scale = size / 32;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (flipX) {
    ctx.translate(x + size, y);
    ctx.scale(-1, 1);
  } else {
    ctx.translate(x, y);
  }
  if (art) {
    ctx.drawImage(art.image, 0, 0, size, size);
    ctx.restore();
    return;
  }
  for (let row = 0; row < 32; row++) {
    const line = person.grid[row];
    for (let col = 0; col < 32; col++) {
      const color = line[col];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(Math.floor(col * scale), Math.floor(row * scale), Math.ceil(scale), Math.ceil(scale));
    }
  }
  ctx.restore();
}

export function nounCanvas(day, cls = 'noun-mini', flipX = false) {
  const canvas = el('canvas', undefined, cls);
  canvas.width = 32;
  canvas.height = 32;
  const person = typeof globalThis.OfficeNoun?.forDay === 'function' ? globalThis.OfficeNoun.forDay(day) : null;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', person ? person.description : `office noun day ${day}`);
  const ctx = canvas.getContext('2d');
  if (ctx) drawNounOn(ctx, day, 0, 0, 32, flipX);
  return canvas;
}

export function renderPips(container, score, target) {
  clear(container);
  for (let i = 0; i < target; i++) {
    const pip = el('span', undefined, i < score ? 'pip lit' : 'pip');
    pip.setAttribute('aria-hidden', 'true');
    container.appendChild(pip);
  }
  const label = el('span', `${score}/${target}`);
  container.appendChild(label);
}
