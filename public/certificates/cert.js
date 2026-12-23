/* office certificates · CC0. The engraving is drawn from the coin's contract address:
   the same address always gives the same pattern, and one changed letter gives another. */
(function (root) {
  "use strict";
  function seed(text) { var h = 1779033703 ^ text.length, i; for (i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return h >>> 0; }
  function dice(text) { var a = seed(text); return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function plan(address) { var r = dice(address), n = 7 + Math.floor(r() * 12), m = 3 + Math.floor(r() * 7); return { n: n, m: m, k: 2 + Math.floor(r() * 4), a: .1 + r() * .1, b: .05 + r() * .09, spin: r() * Math.PI, waves: 9 + Math.floor(r() * 9), rings: 5 + Math.floor(r() * 4) }; }
  function ring(cx, cy, R, n, amp, m, amp2, phase, rot) {
    var d = "", steps = 360, i, t, q;
    for (i = 0; i <= steps; i++) { t = i / steps * Math.PI * 2; q = R * (1 + amp * Math.cos(n * t + phase) + amp2 * Math.cos(m * t - phase)); d += (i ? "L" : "M") + (cx + q * Math.cos(t + rot)).toFixed(1) + " " + (cy + q * Math.sin(t + rot)).toFixed(1); }
    return d + "Z";
  }
  function rosette(address, cx, cy, R, inner) {
    var p = plan(address), out = "", j, k, lines = 14, f;
    for (j = 0; j < 3; j++) { f = [1, .81, .66][j] / (1 + p.a + p.b); for (k = 0; k < lines; k++) out += ring(cx, cy, R * f, p.n * (j === 1 ? 2 : 1) + j, p.a * (1 - j * .22), p.m + j * p.k, p.b, k / lines * Math.PI * 2, p.spin * (j + 1)); }
    return { d: out, disc: R * inner };
  }
  function border(address, W, H, pad, depth) {
    var p = plan(address), d = "", k, s, i, side, len, x, y, u, v, n;
    for (side = 0; side < 4; side++) {
      len = side % 2 ? H - pad * 2 : W - pad * 2; n = Math.round(p.waves * len / 400);
      for (k = 0; k < p.rings; k++) for (i = 0; i <= 260; i++) {
        s = i / 260; u = pad + s * len; v = pad + depth / 2 + Math.sin(s * Math.PI * n + k / p.rings * Math.PI * 2) * depth * .42 * Math.cos(s * Math.PI * 2 * p.k + k) ;
        x = side === 0 ? u : side === 2 ? u : side === 1 ? W - v : v; y = side === 0 ? v : side === 2 ? H - v : u;
        d += (i ? "L" : "M") + x.toFixed(1) + " " + y.toFixed(1);
      }
    }
    return d;
  }
  function wrap(text, max) { var out = [""]; text.split(" ").forEach(function (w) { var t = (out[out.length - 1] + " " + w).trim(); if (t.length > max && out[out.length - 1]) out.push(w); else out[out.length - 1] = t; }); return out; }
  function svg(c) {
    var W = 1600, H = 900, cx = 400, cy = 410, ro = rosette(c.mint, cx, cy, 306, .485), show = "font-family=\"OfficeUltra,Ultra,Rockwell,serif\"", mono = "font-family=\"OfficePlex,'IBM Plex Mono',ui-monospace,Menlo,monospace\" font-weight=\"600\"";
    var size = Math.min(118, c.fit || 118, Math.floor(1040 / Math.max(7, c.name.length))), art = "", y, o = [], z;
    o.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="Certificate ' + esc(c.no) + ", " + esc(c.name) + ', address ' + esc(c.mint) + '"><rect width="1600" height="900" fill="' + c.paper + '"/>');
    o.push('<path d="' + border(c.mint, W, H, 26, 44) + '" fill="none" stroke="' + c.ink + '" stroke-width="1.5"/><rect x="22" y="22" width="1556" height="856" fill="none" stroke="' + c.ink + '" stroke-width="4"/><rect x="76" y="76" width="1448" height="748" fill="none" stroke="' + c.ink + '" stroke-width="2.5"/>');
    o.push('<path d="' + ro.d + '" fill="none" stroke="' + c.ink + '" stroke-width="1.15"/><circle cx="' + cx + '" cy="' + cy + '" r="' + (ro.disc + 34).toFixed(0) + '" fill="' + c.tint + '" stroke="' + c.ink + '" stroke-width="5"/>');
    if (c.art) { z = Math.min(236 / c.h, 236 / c.w); art = '<image href="' + c.art + '" x="' + (cx - c.w * z / 2).toFixed(1) + '" y="' + (cy + 102 - c.h * z).toFixed(1) + '" width="' + (c.w * z).toFixed(1) + '" height="' + (c.h * z).toFixed(1) + '" style="image-rendering:pixelated"/>'; o.push(art + '<rect x="' + (cx - 135) + '" y="' + (cy + 102) + '" width="270" height="16" fill="' + c.ink + '"/>'); }
    else o.push("<text x=\"" + cx + '" y="' + (cy + 46) + '" text-anchor="middle" ' + show + ' font-size="140" fill="' + c.ink + '">?</text>');
    o.push("<text x=\"772\" y=\"152\" " + mono + ' font-size="28" fill="' + c.ink + '">certificate no. ' + esc(c.no) + "</text>");
    o.push('<text x="768" y="' + (180 + size) + '" ' + show + ' font-size="' + size + '" fill="' + c.ink + '">' + esc(c.name) + "</text>"); y = 236 + size;
    wrap(c.line, 40).forEach(function (l) { o.push('<text x="772" y="' + y + '" ' + mono + ' font-size="28" fill="' + c.ink + '">' + esc(l) + "</text>"); y += 40; });
    y = Math.max(y + 14, 410);
    [["made", c.made], ["how many", c.supply ? c.supply + ", and no more" : "unknown"], ["held by", c.holders ? c.holders + " wallets" : "unknown"], ["entitles you to", "nothing"]].forEach(function (r) {
      o.push('<path d="M772 ' + (y - 30) + 'H1484" stroke="' + c.ink + '" stroke-width="1.5"/><text x="772" y="' + (y + 4) + '" ' + mono + ' font-size="26" fill="' + c.ink + '">' + esc(r[0]) + '</text><text x="1484" y="' + (y + 4) + '" text-anchor="end" ' + mono + ' font-size="26" fill="' + c.ink + '">' + esc(r[1]) + "</text>"); y += 50;
    });
    o.push('<text x="772" y="' + (y + 4) + '" ' + mono + ' font-size="21" fill="' + c.ink + '">' + (!c.ticker ? 'drawn from the address below, and nothing else.' : c.counted ? 'counted ' + esc(c.counted) + '. the day before, some of the' : 'counted dec 22, 2026. on that day some of the') + '</text><text x="772" y="' + (y + 34) + '" ' + mono + ' font-size="21" fill="' + c.ink + '">' + (c.ticker ? 'trades were the office itself, on a timer.' : '') + '</text>');
    o.push('<rect x="100" y="738" width="1400" height="66" fill="' + c.ink + '"/><text x="800" y="783" text-anchor="middle" ' + mono + ' font-size="' + (c.ticker ? 34 : 38) + '" fill="' + c.paper + '">' + esc((c.ticker ? "$" + c.ticker + "  " : "") + c.mint) + "</text></svg>");
    return o.join("");
  }
  root.OfficeCertificate = { svg: svg, plan: plan };
})(typeof window === "undefined" ? globalThis : window);
