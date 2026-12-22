/* the house species · CC0. draw(stage 0-7, seed) returns an svg string, 240 by 320, soil at y=280.
   Same input, same picture. To add one, write a file like this and add its name to guests.json. */
(function (root) {
  "use strict";
  var S = root.OfficeSpecies = root.OfficeSpecies || {};
  var PETAL = ["#ef4b2f", "#ffc531", "#8f7bea", "#2e8bf0", "#ff7fa5", "#fff6df", "#ff8a1f"], LEAF = ["#1f7a4a", "#2f9354", "#12603f"], INK = "#12261c";
  function rng(s) { return function () { s = (s + 0x6d2b79f5) >>> 0; var t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function f(n) { return Math.round(n * 10) / 10; }
  function wrap(s) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 320" width="240" height="320">' + s + "</svg>"; }
  function el(x, y, rx, ry, a, c) { return '<ellipse cx="0" cy="0" rx="' + f(rx) + '" ry="' + f(ry) + '" transform="translate(' + f(x) + " " + f(y) + ") rotate(" + f(a) + ')" fill="' + c + '"/>'; }
  function leaf(x, y, l, w, a, c) { return '<g transform="translate(' + f(x) + " " + f(y) + ") rotate(" + f(a) + ')"><path d="M0 0C' + f(l * .3) + " " + f(-w) + " " + f(l * .75) + " " + f(-w * .8) + " " + f(l) + " 0C" + f(l * .75) + " " + f(w * .55) + " " + f(l * .3) + " " + f(w * .6) + ' 0 0Z" fill="' + c + '"/><path d="M4 0H' + f(l * .8) + '" stroke="' + INK + '" stroke-opacity=".28" stroke-width="1.6"/></g>'; }
  function flower(x, y, r, r0, n, c, c2) {
    var o = "", i, a; for (i = 0; i < n; i++) { a = i * 360 / n; o += '<ellipse cx="0" cy="' + f(-r * .62) + '" rx="' + f(Math.max(3, r * 2.1 / n)) + '" ry="' + f(r * .42) + '" transform="translate(' + f(x) + " " + f(y) + ") rotate(" + f(a) + ')" fill="' + c + '"/>'; }
    return o + '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r0) + '" fill="' + c2 + '"/><circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(r0 * .55) + '" fill="' + INK + '" fill-opacity=".16"/>';
  }
  function soil(x1, x2) { return '<ellipse cx="' + (x1 + x2) / 2 + '" cy="280" rx="' + (x2 - x1) / 2 + '" ry="5" fill="#4a2f22"/>'; }
  function mug(c) { return '<path d="M156 288h10a11 11 0 0 1 0 20h-12" fill="none" stroke="' + c + '" stroke-width="7"/><path d="M80 279h80l-5 34a6 6 0 0 1-6 5H91a6 6 0 0 1-6-5Z" fill="' + c + '"/><path d="M84 302h72l-1.500 10H85.500Z" fill="#fff" fill-opacity=".28"/>' + soil(80, 160); }
  function tray(c) { return '<path d="M62 279h116v39H62Z" fill="' + c + '"/><path d="M74 291h92v15H74Z" fill="#fffaf0"/><path d="M82 298.500h46" stroke="' + INK + '" stroke-width="2.500"/>' + soil(62, 178); }
  function tin(c) { return '<path d="M84 279h72v39H84Z" fill="' + c + '"/><path d="M84 288h72M84 309h72" stroke="' + INK + '" stroke-opacity=".25" stroke-width="2.500"/>' + soil(84, 156); }

  S.daisy = {
    name: "mug daisy", note: "grows in whatever mug nobody claimed.",
    draw: function (st, seed) {
      var r = rng(seed), pot = PETAL[Math.floor(r() * 5)], pc = PETAL.filter(function (x) { return x !== pot; })[Math.floor(r() * 6)], n = 9 + Math.floor(r() * 6), lean = (r() - .5) * 34, lc = LEAF[Math.floor(r() * 3)], cc = pc === "#ffc531" ? "#8a4a1c" : "#ffc531";
      var ls = []; for (var i = 0; i < 6; i++) ls.push([r(), r()]);
      var h = [0, 18, 52, 90, 126, 156, 180, 190][st], tx = 120 + lean * h / 190, ty = 280 - h, o = mug(pot);
      if (st > 0) {
        o = '<path d="M120 282Q' + f(120 - lean * .35) + " " + f(280 - h * .55) + " " + f(tx) + " " + f(ty) + '" fill="none" stroke="' + lc + '" stroke-width="7" stroke-linecap="round"/>' + o;
        if (st === 1) o += leaf(120, 266, 20, 8, -28, lc) + leaf(120, 266, 20, 8, -152, lc);
        for (i = 0; i < Math.min(5, st - 1); i++) { var u = (i + .9) * 30 / h; if (u < .93) { var side = i % 2 ? 1 : -1, x = 120 + (tx - 120) * u * u - lean * .35 * u * (1 - u), y = 280 - h * u; o += leaf(x, y, 40 + ls[i][0] * 18 - i * 3, 15, side > 0 ? -22 - ls[i][1] * 18 : -158 + ls[i][1] * 18, lc); } }
        if (st === 5) o += el(tx, ty - 6, 8, 12, lean / 3, lc);
        if (st === 6) o += el(tx, ty - 10, 13, 21, lean / 3, pc) + el(tx, ty + 2, 13, 11, lean / 3, lc);
        if (st === 7) o += flower(tx, ty, 58, 17, n, pc, cc);
      }
      return wrap(o);
    }
  };
  S.fern = {
    name: "filing fern", note: "bottom drawer. alphabetical by leaf.",
    draw: function (st, seed) {
      var r = rng(seed ^ 0x51ab), pot = PETAL[Math.floor(r() * 5)], lc = LEAF[Math.floor(r() * 3)], pc = PETAL.filter(function (x) { return x !== pot; })[Math.floor(r() * 6)], o = "", i, j;
      var count = [0, 1, 2, 3, 4, 5, 6, 7][st], order = [0, -1, 1, -2, 2, -3, 3], jig = order.map(function () { return [r(), r()]; });
      for (i = count - 1; i >= 0; i--) {
        var k = order[i], len = (st === 1 ? 34 : Math.min(88 + st * 10, 150 - Math.abs(k) * 22)) * (0.9 + jig[i][0] * .2), a = k * 19 + (jig[i][1] - .5) * 8, dx = Math.sin(a * Math.PI / 180), dy = -Math.cos(a * Math.PI / 180), dr = Math.abs(k) * 9 * Math.sign(k), ex = 120 + dx * len + dr, ey = 280 + dy * len + Math.abs(k) * 9, mx = 120 + dx * len * .5 - dr * .4, my = 280 + dy * len * .62;
        o += '<path d="M120 282Q' + f(mx) + " " + f(my) + " " + f(ex) + " " + f(ey) + '" fill="none" stroke="' + lc + '" stroke-width="4" stroke-linecap="round"/>';
        var m = Math.max(2, Math.floor(len / 15));
        for (j = 2; j <= m; j++) { var t = j / m, q = 1 - t, x = q * q * 120 + 2 * q * t * mx + t * t * ex, y = q * q * 282 + 2 * q * t * my + t * t * ey, w = (24 - 14 * t) * (st < 2 ? .6 : 1); o += leaf(x, y, w, 6, a - 90 + 52, lc) + leaf(x, y, w, 6, a - 90 - 52, lc); }
        if (st === 6 && i % 2 === 0) o += el(ex, ey - 4, 6, 8, a, pc);
        if (st === 7) o += flower(ex, ey - 3, 19, 6, 6, pc, pc === "#ffc531" ? "#8a4a1c" : "#ffc531");
      }
      return wrap(o + tray(pot));
    }
  };
  S.cactus = {
    name: "back office cactus", note: "asks for nothing. gets watered anyway.",
    draw: function (st, seed) {
      var r = rng(seed ^ 0x9c31), pot = PETAL[Math.floor(r() * 5)], pc = PETAL.filter(function (x) { return x !== pot; })[Math.floor(r() * 6)], lc = LEAF[Math.floor(r() * 3)], flip = r() < .5 ? -1 : 1, o = "", i, j;
      var pads = [[0, 246, 29, 40, 0], [-29, 196, 22, 33, -28], [27, 187, 23, 34, 26], [-8, 160, 21, 31, -6], [-54, 152, 17, 25, -30], [55, 140, 17, 26, 28], [4, 106, 17, 26, 8]].slice(0, Math.min(7, st));
      pads.forEach(function (p, n) {
        var nw = st === 1 ? .55 : n === st - 1 && st < 6 ? .78 : 1, x = 120 + p[0] * flip, a = p[4] * flip, y = p[1] + p[3] * (1 - nw) * .9;
        o += el(x, y, p[2] * nw, p[3] * nw, a, lc);
        for (j = 0; j < 7; j++) { var u = (r() - .5) * 1.2, v = (r() - .5) * 1.3, q = a * Math.PI / 180, px = u * p[2] * nw, py = v * p[3] * nw; o += '<path d="M' + f(x + px * Math.cos(q) - py * Math.sin(q)) + " " + f(y + px * Math.sin(q) + py * Math.cos(q)) + 'l3-4m-3 4l-3-4" stroke="#fff6df" stroke-width="1.700" stroke-linecap="round" fill="none"/>'; }
      });
      if (st >= 6) pads.slice(st === 6 ? 4 : 1).forEach(function (p) { var q = p[4] * flip * Math.PI / 180, x = 120 + p[0] * flip + Math.sin(q) * p[3], y = p[1] - Math.cos(q) * p[3]; o += st === 6 ? el(x, y - 3, 5, 8, p[4] * flip, pc) : flower(x, y - 5, 21, 6.5, 8, pc, pc === "#ffc531" ? "#8a4a1c" : "#ffc531"); });
      return wrap(o + tin(pot));
    }
  };
})(typeof window === "undefined" ? globalThis : window);
