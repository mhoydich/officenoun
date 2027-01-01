// Two small file writers, so nothing has to leave the browser: a looping GIF with a clear background, and a plain zip.
(() => {
  // frames: [{ data: RGBA bytes }], all the same size. Anything under half clear is clear.
  function gif(frames, w, h, delay = 8) {
    const colors = new Map(), table = [[0, 0, 0]], out = [];
    const u16 = n => out.push(n & 255, n >> 8 & 255);
    const near = (r, g, b) => {
      let best = 1, d = Infinity;
      for (let i = 1; i < table.length; i++) { const [x, y, z] = table[i], q = (x-r)**2 + (y-g)**2 + (z-b)**2; if (q < d) { d = q; best = i; } }
      return best;
    };
    const indexed = frames.map(({ data }) => {
      const px = new Uint8Array(w * h);
      for (let i = 0; i < px.length; i++) {
        if (data[i*4+3] < 128) continue;
        const [r, g, b] = [data[i*4], data[i*4+1], data[i*4+2]], key = r << 16 | g << 8 | b;
        if (!colors.has(key)) {
          if (table.length < 256) { colors.set(key, table.length); table.push([r, g, b]); }
          else colors.set(key, near(r, g, b));
        }
        px[i] = colors.get(key);
      }
      return px;
    });
    let bits = 2; while (1 << bits < table.length) bits++;
    out.push(...[..."GIF89a"].map(c => c.charCodeAt(0)));
    u16(w); u16(h); out.push(0xf0 | bits - 1, 0, 0);
    for (let i = 0; i < 1 << bits; i++) out.push(...(table[i] || [0, 0, 0]));
    out.push(0x21, 0xff, 11, ...[..."NETSCAPE2.0"].map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0);
    for (const px of indexed) {
      out.push(0x21, 0xf9, 4, 9); u16(delay); out.push(0, 0);
      out.push(0x2c); u16(0); u16(0); u16(w); u16(h); out.push(0, bits);
      const bytes = pack(px, bits);
      for (let i = 0; i < bytes.length; i += 255) { const part = bytes.slice(i, i + 255); out.push(part.length, ...part); }
      out.push(0);
    }
    out.push(0x3b);
    return new Uint8Array(out);
  }
  function pack(px, bits) {
    const clear = 1 << bits, bytes = [];
    let size, next, seen, hold = 0, held = 0;
    const put = code => { hold |= code << held; held += size; while (held >= 8) { bytes.push(hold & 255); hold >>>= 8; held -= 8; } };
    const reset = () => { size = bits + 1; next = clear + 2; seen = new Map(); };
    reset(); put(clear);
    let was = px[0];
    for (let i = 1; i < px.length; i++) {
      const key = was << 8 | px[i];
      if (seen.has(key)) { was = seen.get(key); continue; }
      put(was);
      if (next < 4096) { if (next === 1 << size) size++; seen.set(key, next++); }
      else { put(clear); reset(); }
      was = px[i];
    }
    put(was);
    if (next === 1 << size && size < 12) size++;
    put(clear + 1);
    if (held) bytes.push(hold & 255);
    return bytes;
  }

  const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  const crc = data => { let c = 0xffffffff; for (const b of data) c = CRC[(c ^ b) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; };
  // files: [{ name, data }]. Stored as they are, since pictures are already packed.
  function zip(files) {
    const parts = [], index = []; let at = 0;
    const block = fields => {
      const v = new DataView(new ArrayBuffer(fields.reduce((n, [s]) => n + s, 0))); let o = 0;
      for (const [s, x] of fields) { s === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); o += s; }
      return new Uint8Array(v.buffer);
    };
    for (const { name, data } of files) {
      const label = new TextEncoder().encode(name), sum = crc(data);
      const same = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x5d9c], [4, sum], [4, data.length], [4, data.length], [2, label.length], [2, 0]];
      const head = block([[4, 0x04034b50], ...same]);
      parts.push(head, label, data);
      index.push(block([[4, 0x02014b50], [2, 20], ...same, [2, 0], [2, 0], [2, 0], [4, 0], [4, at]]), label);
      at += head.length + label.length + data.length;
    }
    const size = index.reduce((n, p) => n + p.length, 0);
    const all = [...parts, ...index, block([[4, 0x06054b50], [2, 0], [2, 0], [2, files.length], [2, files.length], [4, size], [4, at], [2, 0]])];
    const out = new Uint8Array(all.reduce((n, p) => n + p.length, 0)); let o = 0;
    for (const p of all) { out.set(p, o); o += p.length; }
    return out;
  }
  window.FILES = { gif, zip, crc };
})();
