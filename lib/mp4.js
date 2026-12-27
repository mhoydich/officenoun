/* a stretch of the film as an mp4 you can save and post · CC0
   the picture and the sound are taken out of one kind of box and put into another. nothing's encoded again, so it's quick
   and it looks exactly the same. it only knows our own film: one h.264 frame in each packet of video, no b-frames, and
   aac sound at 48,000 a second. */
const FPS = 30, RATE = 48000, AAC = 1024;

/* pull the frames out of one thirty-second piece. n is the frame's number since the reel began. */
export function open(b, piece) {
  const pids = { 256: [], 257: [] }, cur = {};
  const flush = (pid) => { const c = cur[pid]; if (c) pids[pid].push(c); cur[pid] = null; };
  for (let o = 0; o + 188 <= b.length; o += 188) {
    const pid = ((b[o + 1] & 31) << 8) | b[o + 2]; if (!(pid in pids)) continue;
    let p = o + 4; const kind = (b[o + 3] >> 4) & 3; if (kind & 2) p += 1 + b[p]; if (!(kind & 1)) continue;
    if (b[o + 1] & 0x40) {
      flush(pid); const head = p + 9 + b[p + 8], s = p + 9;
      const pts = ((b[s] >> 1) & 7) * 2 ** 30 + ((b[s + 1] << 7) | (b[s + 2] >> 1)) * 2 ** 15 + ((b[s + 3] << 7) | (b[s + 4] >> 1));
      cur[pid] = { pts, parts: [[head, o + 188]], size: o + 188 - head };
    } else if (cur[pid]) { cur[pid].parts.push([p, o + 188]); cur[pid].size += o + 188 - p; }
  }
  flush(256); flush(257);
  const join = (c) => { const out = new Uint8Array(c.size); let at = 0; for (const [f, t] of c.parts) { out.set(b.subarray(f, t), at); at += t - f; } return out; };
  const zero = pids[256][0].pts - piece * 30 * 90000, video = [], audio = []; let sps, pps, asc;
  for (const c of pids[256]) {
    const u = join(c), nals = []; let key = false, start = -1;
    for (let i = u.indexOf(1, 2); i >= 0; i = u.indexOf(1, i + 1)) if (u[i - 1] === 0 && u[i - 2] === 0) { if (start >= 0) nals.push([start, u[i - 3] === 0 ? i - 3 : i - 2]); start = i + 1; }
    nals.push([start, u.length]); let size = 0; const keep = [];
    for (const [f, t] of nals) { const k = u[f] & 31; if (k === 7) sps ??= u.slice(f, t); else if (k === 8) pps ??= u.slice(f, t); else if (k === 1 || k === 5) { keep.push([f, t]); size += 4 + t - f; if (k === 5) key = true; } }
    const d = new Uint8Array(size); let at = 0; for (const [f, t] of keep) { new DataView(d.buffer).setUint32(at, t - f); d.set(u.subarray(f, t), at + 4); at += 4 + t - f; }
    video.push({ n: Math.round((c.pts - zero) / 3000), key, d });
  }
  for (const c of pids[257]) {
    const u = join(c); let i = 0, k = 0;
    while (i + 7 <= u.length && u[i] === 0xff && (u[i + 1] & 0xf0) === 0xf0) {
      const len = ((u[i + 3] & 3) << 11) | (u[i + 4] << 3) | (u[i + 5] >> 5), h = u[i + 1] & 1 ? 7 : 9; if (len <= h || i + len > u.length) break;
      asc ??= [(((u[i + 2] >> 6) + 1) << 3) | ((u[i + 2] >> 3) & 7), ((u[i + 2] << 5) & 0x80) | ((u[i + 2] & 1) << 5) | ((u[i + 3] >> 3) & 0x18)];
      audio.push({ t: (c.pts - zero) / 90000 + (k * AAC) / RATE, d: u.subarray(i + h, i + len) }); i += len; k++;
    }
  }
  return { video, audio, sps, pps, asc };
}

const u32 = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255], u16 = (n) => [(n >> 8) & 255, n & 255], str = (s) => [...s].map((c) => c.charCodeAt(0));
const flat = (a) => { let n = 0; for (const x of a) n += typeof x === "number" ? 1 : x.length; const o = new Uint8Array(n); let p = 0; for (const x of a) if (typeof x === "number") o[p++] = x; else { o.set(x, p); p += x.length; } return o; };
const box = (name, ...kids) => { const d = flat(kids); return flat([u32(d.length + 8), str(name), d]); }, full = (name, v, f, ...kids) => box(name, [v, (f >> 16) & 255, (f >> 8) & 255, f & 255], ...kids);
const MATRIX = [65536, 0, 0, 0, 65536, 0, 0, 0, 0x40000000].flatMap(u32), many = (a, f) => flat(a.map(f));

/* frames in, mp4 out. everything a player needs to know comes first, so it can start before it's all arrived. */
export function box4({ video, audio, sps, pps, asc, w = 1280, h = 720 }) {
  const secs = Math.ceil(video.length / FPS), chunks = [];
  for (let s = 0; s < secs; s++) chunks.push({ v: video.slice(s * FPS, (s + 1) * FPS), a: audio.slice(Math.round((s * RATE) / AAC), s === secs - 1 ? undefined : Math.round(((s + 1) * RATE) / AAC)) });
  const runs = (key) => { const out = []; chunks.forEach((c, i) => { if (!out.length || out.at(-1)[1] !== c[key].length) out.push([i + 1, c[key].length]); }); return out; };
  const table = (kind, frames, delta, offsets, entry) => box("stbl", full("stsd", 0, 0, u32(1), entry), full("stts", 0, 0, u32(1), u32(frames.length), u32(delta)),
    ...(kind === "v" ? [full("stss", 0, 0, u32(frames.filter((f) => f.key).length), many(frames.map((f, i) => (f.key ? i + 1 : 0)).filter(Boolean), u32))] : []),
    full("stsc", 0, 0, u32(runs(kind).length), many(runs(kind), ([a, n]) => [...u32(a), ...u32(n), ...u32(1)])), full("stsz", 0, 0, u32(0), u32(frames.length), many(frames, (f) => u32(f.d.length))), full("stco", 0, 0, u32(offsets.length), many(offsets, u32)));
  const trak = (id, kind, scale, frames, delta, offsets, entry) => {
    const ms = Math.round((frames.length * delta * 1000) / scale);
    return box("trak", full("tkhd", 0, 3, u32(0), u32(0), u32(id), u32(0), u32(ms), u32(0), u32(0), u16(0), u16(0), u16(kind === "a" ? 256 : 0), u16(0), MATRIX, u32(kind === "v" ? w * 65536 : 0), u32(kind === "v" ? h * 65536 : 0)),
      box("mdia", full("mdhd", 0, 0, u32(0), u32(0), u32(scale), u32(frames.length * delta), u16(0x55c4), u16(0)), full("hdlr", 0, 0, u32(0), str(kind === "v" ? "vide" : "soun"), u32(0), u32(0), u32(0), str("office noun"), 0),
        box("minf", kind === "v" ? full("vmhd", 0, 1, u32(0), u32(0)) : full("smhd", 0, 0, u32(0)), box("dinf", full("dref", 0, 0, u32(1), full("url ", 0, 1))), table(kind, frames, delta, offsets, entry))));
  };
  const avc1 = box("avc1", u32(0), u16(0), u16(1), u32(0), u32(0), u32(0), u32(0), u16(w), u16(h), u32(0x480000), u32(0x480000), u32(0), u16(1), new Uint8Array(32), u16(24), u16(0xffff),
    box("avcC", [1, sps[1], sps[2], sps[3], 0xff, 0xe1], u16(sps.length), sps, 1, u16(pps.length), pps, sps[1] >= 100 ? [0xfd, 0xf8, 0xf8, 0] : []), box("colr", str("nclx"), u16(1), u16(1), u16(1), 0));
  const mp4a = box("mp4a", u32(0), u16(0), u16(1), u32(0), u32(0), u16(2), u16(16), u32(0), u32(RATE * 65536),
    full("esds", 0, 0, [3, 25], u16(2), 0, [4, 17, 0x40, 0x15], [0, 0, 0], u32(128000), u32(96000), [5, 2], asc, [6, 1, 2]));
  const ftyp = box("ftyp", str("isom"), u32(512), str("isomiso2avc1mp41"));
  const moov = (vo, ao) => box("moov", full("mvhd", 0, 0, u32(0), u32(0), u32(1000), u32(Math.round((video.length * 1000) / FPS)), u32(0x10000), u16(256), new Uint8Array(10), MATRIX, new Uint8Array(24), u32(3)), trak(1, "v", FPS, video, 1, vo, avc1), trak(2, "a", RATE, audio, AAC, ao, mp4a));
  const none = chunks.map(() => 0), head = ftyp.length + moov(none, none).length + 8, vo = [], ao = [], data = []; let at = head;
  for (const c of chunks) { vo.push(at); for (const f of c.v) { data.push(f.d); at += f.d.length; } ao.push(at); for (const f of c.a) { data.push(f.d); at += f.d.length; } }
  const out = new Uint8Array(at); out.set(ftyp, 0); out.set(moov(vo, ao), ftyp.length); out.set(flat([u32(at - head + 8), str("mdat")]), head - 8); let p = head; for (const d of data) { out.set(d, p); p += d.length; } return out;
}

/* one picture's film: it starts with the lamp just on, and stops with the lamp off. twenty seconds. */
export const SPAN = (k) => ({ from: 8 + 22 * k + 2, to: 8 + 22 * k + 22 });
export const needs = (k) => { const { from, to } = SPAN(k), a = Math.floor(from / 30), b = Math.floor((to - 0.01) / 30); return a === b ? [a] : [a, b]; };
export function clip(k, pieces) {
  const { from, to } = SPAN(k), all = pieces.map(({ piece, b }) => open(b, piece));
  return box4({ video: all.flatMap((p) => p.video).filter((f) => f.n >= from * FPS && f.n < to * FPS), audio: all.flatMap((p) => p.audio).filter((f) => f.t >= from - 0.005 && f.t < to - 0.005), sps: all[0].sps, pps: all[0].pps, asc: all[0].asc });
}
