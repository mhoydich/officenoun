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

export function drawNounOn(ctx, day, x, y, size, flipX = false) {
  if (typeof globalThis.OfficeNoun?.forDay !== 'function') return;
  const person = globalThis.OfficeNoun.forDay(day);
  const scale = size / 32;
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  if (flipX) {
    ctx.translate(x + size, y);
    ctx.scale(-1, 1);
  } else {
    ctx.translate(x, y);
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
