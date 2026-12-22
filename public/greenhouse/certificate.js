/* draws the icons and the certificate · CC0 */
(function (root) {
  "use strict";
  var P = {
    sun: '<circle cx="12" cy="12" r="4.500"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    phone: '<path d="M6 3h3l2 5-2.500 2a12 12 0 0 0 5.500 5.500l2-2.500 5 2v3a3 3 0 0 1-3 3C10 20.500 3.500 14 3 6a3 3 0 0 1 3-3Z"/>',
    fork: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21V3c-3 1-4 5-4 9h4"/>',
    heart: '<path d="M12 20S3 14.500 3 8.500A4.500 4.500 0 0 1 12 7a4.500 4.500 0 0 1 9 1.500C21 14.500 12 20 12 20Z"/>',
    pencil: '<path d="M4 20l1-5L16 4l4 4L9 19l-5 1ZM14 6l4 4"/>',
    door: '<path d="M5 21V3h11v18M3 21h18M13 12h.01"/>',
    book: '<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2ZM12 6v14"/>',
    moon: '<path d="M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10Z"/>',
    bell: '<path d="M5 17h14l-2-3V10a5 5 0 0 0-10 0v4l-2 3ZM10 20h4M12 5V3"/>',
    drum: '<ellipse cx="12" cy="9" rx="9" ry="4"/><path d="M3 9v7c0 2 4 4 9 4s9-2 9-4V9M7 12.500V19M17 12.500V19"/>',
    note: '<circle cx="7" cy="18" r="3"/><circle cx="17" cy="16" r="3"/><path d="M10 18V6l10-2v12"/>',
    stamp: '<path d="M9 13V9a4 4 0 1 1 6 0v4h4v4H5v-4ZM5 21h14"/>'
  };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  function icon(id) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[id] || P.sun) + "</svg>"; }
  function inner(svg) { return svg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, ""); }
  /* a whole Noun, from the office pool, picked by the seed. past day 10 they are always drawn from parts. */
  function noun(seed) { return root.OfficeNoun.forDay(11 + seed % 100000); }
  var F = "font-family=\"'Avenir Next',Avenir,'Nunito Sans','Segoe UI',sans-serif\"";
  function t(x, y, size, w, fill, s, more) { return "<text x=\"" + x + '" y="' + y + '" font-size="' + size + '" font-weight="' + w + '" fill="' + fill + '" ' + F + " " + (more || "") + ">" + esc(s) + "</text>"; }
  function svg(c, proof) {
    var G = root.OfficeGarden, sp = root.OfficeSpecies[c.k] || root.OfficeSpecies.daisy, no = G.serial(c), i, a, o = "", ink = "#12261c", leaf = "#1f7a4a";
    var tint = ["#ffc531", "#ff9db8", "#bfe3f2", "#c9bdf7", "#ffb27a"][G.mix(c.s, 5) % 5];
    o += '<rect width="1200" height="1500" fill="#fbfffc"/><rect x="36" y="36" width="1128" height="1428" fill="none" stroke="' + leaf + '" stroke-width="10"/>';
    /* leaf border */
    var leafAt = function (x, y, r) { return '<path transform="translate(' + x + " " + y + ") rotate(" + r + ')" d="M0 0C8-16 26-16 36 0 26 12 8 12 0 0Z" fill="' + leaf + '"/>'; };
    for (i = 0; i < 24; i++) { a = 84 + i * 44; o += leafAt(a, 76, i % 2 ? 24 : -24) + leafAt(a, 1424, i % 2 ? -24 : 24); }
    for (i = 0; i < 30; i++) { a = 104 + i * 44; o += leafAt(76, a, i % 2 ? 114 : 66) + leafAt(1124, a, i % 2 ? 66 : 114); }
    o += t(600, 205, 92, 800, ink, "it bloomed", 'text-anchor="middle" letter-spacing="-4"');
    o += t(600, 262, 32, 600, "#42594c", (c.n ? "for " + c.n + ", and " : "") + "seven good days", 'text-anchor="middle"');
    /* the picture: a window, a bench, the plant, and whoever turned up */
    o += '<rect x="130" y="310" width="940" height="620" fill="' + tint + '"/><path d="M365 310V930M600 310V930M835 310V930M130 560H1070" stroke="#fbfffc" stroke-width="9" opacity=".75"/><rect x="130" y="886" width="940" height="44" fill="#b9774a"/><rect x="130" y="918" width="940" height="12" fill="#8f5631"/>';
    o += '<svg x="150" y="292" width="450" height="600" viewBox="0 0 240 320">' + inner(sp.draw(7, c.s)) + "</svg>";
    var n = noun(G.mix(c.s, 21)), raw = root.OfficeNoun.svg(n);
    if (raw) o += '<svg x="580" y="386" width="500" height="500" viewBox="0 0 320 320" shape-rendering="crispEdges">' + inner(raw).replace(/<rect width="100%" height="100%"[^>]*>/, "") + "</svg>";
    /* seven days */
    c.d.forEach(function (e, j) {
      var d = G.deed(e[1]), x = 130 + (j % 4) * 238, y = 972 + Math.floor(j / 4) * 128, w = d.say.split(" "), l1 = "", l2 = "";
      w.forEach(function (q) { if (!l2 && (l1 + " " + q).trim().length <= 10) l1 = (l1 + " " + q).trim(); else l2 = (l2 + " " + q).trim(); });
      o += '<circle cx="' + (x + 30) + '" cy="' + (y + 40) + '" r="30" fill="' + leaf + '"/><svg x="' + (x + 12) + '" y="' + (y + 22) + '" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#fbfffc" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">' + P[d.icon] + "</svg>";
      o += t(x + 72, y + 28, 27, 700, ink, l1) + (l2 ? t(x + 72, y + 57, 27, 700, ink, l2) : "") + t(x + 72, y + (l2 ? 86 : 58), 23, 500, "#42594c", e[2] || e[0]);
    });
    o += '<path d="M130 1240H1070" stroke="' + leaf + '" stroke-width="4"/>';
    o += t(130, 1296, 36, 800, ink, "no. " + no) + t(130, 1334, 24, 500, "#42594c", sp.name + ", generation " + c.g + (c.p ? ", grown from no. " + c.p : ""));
    o += t(1070, 1296, 26, 700, ink, proof && proof.seen ? "seen by " + proof.seen : c.w ? "seen by " + c.w.n : "", 'text-anchor="end"');
    o += t(1070, 1334, 24, 500, "#42594c", proof && proof.signed ? "signed " + proof.signed.slice(0, 7) + "..." + proof.signed.slice(-4) : "", 'text-anchor="end"');
    o += t(600, 1384, 21, 500, "#42594c", "officenoun.xyz/greenhouse. free, cc0, no cash value.", 'text-anchor="middle"');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1500" width="1200" height="1500">' + o + "</svg>";
  }
  root.OfficeCertificate = { svg: svg, icon: icon, uri: function (s) { return "data:image/svg+xml," + encodeURIComponent(s); } };
})(typeof window === "undefined" ? globalThis : window);
