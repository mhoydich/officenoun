/* one billion employees · CC0. Any number from 1 to 1,000,000,000 gives the same file every time.
   Numbers 1 and up match the wall at /payroll. Nothing is stored and nothing is fetched. */
(function (root) {
  "use strict";
  var D = root.OfficeStaffData, MAX = 1000000000;
  var DEPT = ["corner office", "trenches", "launch radar", "corkboard", "currency desk", "message board", "night class", "payroll window"];
  var RGB = D.palette.map(function (h) { return h ? [0, 2, 4].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }) : null; });
  function ok(n) { return Number.isInteger(n) && n >= 1 && n <= MAX; }
  function roll(n) {
    var s = (Math.imul(n, 2654435761) ^ 0x9E3779B9) >>> 0, r = [], t, i;
    for (i = 0; i < 5; i++) { s = (s + 0x6D2B79F5) >>> 0; t = s; t = Math.imul(t ^ (t >>> 15), t | 1) >>> 0; t = (t ^ (t + Math.imul(t ^ (t >>> 7), t | 61))) >>> 0; r.push(((t ^ (t >>> 14)) >>> 0) / 4294967296); }
    return r;
  }
  function traits(n) { var r = roll(n), m = D.images; return { parts: [m.bodies, m.accessories, m.heads, m.glasses].map(function (a, i) { return a[Math.floor(r[i] * a.length)]; }), desk: DEPT[Math.floor(r[4] * 8)] }; }
  /* a whole Noun, 32 by 32, as rgba bytes */
  function pixels(n) {
    var out = new Uint8ClampedArray(4096);
    traits(n).parts.forEach(function (p) {
      var h = p[1], b = function (i) { return parseInt(h.slice(i * 2, i * 2 + 2), 16); }, right = b(2), left = b(4), x = left, y = b(1), i, k, run, c, o, len = h.length / 2;
      for (i = 5; i + 1 < len; i += 2) { run = b(i); c = b(i + 1); c = c ? RGB[c] : null; for (k = 0; k < run; k++) { if (c && x < 32 && y < 32) { o = (y * 32 + x) * 4; out[o] = c[0]; out[o + 1] = c[1]; out[o + 2] = c[2]; out[o + 3] = 255; } if (++x >= right) { x = left; y++; } } }
    });
    return out;
  }
  async function pick(n, a, s) { var h = new Uint8Array(await root.crypto.subtle.digest("SHA-256", new TextEncoder().encode(n + ":" + s))); return a[((h[0] * 16777216) + (h[1] << 16) + (h[2] << 8) + h[3]) % a.length]; }
  async function file(n) {
    if (!ok(n)) throw new Error("no such employee"); var t = traits(n);
    return { n: n, no: n < 1000 ? String(n).padStart(3, "0") : n.toLocaleString("en-US"), desk: t.desk, head: t.parts[2][0], glasses: t.parts[3][0], known: await pick(n, D.known, "k"), seen: await pick(n, D.seen, "s"), note: await pick(n, D.note, "n"), fold: await pick(n, D.fold, "c") };
  }
  root.OfficeStaff = { MAX: MAX, ok: ok, traits: traits, pixels: pixels, file: file };
})(typeof window === "undefined" ? globalThis : window);
