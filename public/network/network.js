(function (root) {
  "use strict";
  /* the thread for a stop: the directory drops the slash at the end, so both sides do */
  function key(u) { return String(u || "").replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[#?].*$/, "").replace(/\/+$/, "").toLowerCase(); }
  function fresh(logs, now) { var m = {}; (Array.isArray(logs) ? logs : []).forEach(function (l) { if (l && l.kind === "url" && now - Date.parse(l.updatedAt) < 864e5) m[key(l.address)] = Math.max(1, l.count | 0); }); return m; }
  var CAR = ["first", "second", "third", "fourth", "fifth", "sixth"], SEAT = ["window seat on the left", "middle seat", "window seat on the right"];
  function seat(i) { return CAR[Math.floor(i / 3)] + " car, " + SEAT[i % 3]; }
  var api = { key: key, fresh: fresh, seat: seat }; if (typeof module === "object" && module.exports) { module.exports = api; return; }

  var $ = function (i) { return document.getElementById(i); }, all = function (q) { return [].slice.call(document.querySelectorAll(q)); }, T = root.TellTwo, me = document.createElement("canvas"), sheet = new Image(), cells = null, seq = 0, said = $("said"), first = said.textContent; me.width = me.height = 32;
  /* riders are only known by what they look like. a handle is turned into its Noun and the two pictures are compared */
  function cut() { if (cells) return cells; var n = Math.floor(sheet.width / 32), c = document.createElement("canvas"), g; c.width = sheet.width; c.height = 32; g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(sheet, 0, 0); cells = []; for (var i = 0; i < n; i++) cells.push(g.getImageData(i * 32, 0, 32, 32).data); return cells; }
  function same(a, b) { for (var i = 0; i < a.length; i += 4) { if (a[i + 3] !== b[i + 3]) return false; if (a[i + 3] && (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2])) return false; } return true; }
  function clear() { all(".dim").forEach(function (e) { e.classList.remove("dim"); }); all(".here").forEach(function (e) { e.classList.remove("here"); }); all(".guest").forEach(function (e) { e.remove(); }); all("#seat, .seat").forEach(function (s) { s.style.display = ""; }); }
  function sit(url) { all("#seat, .seat").forEach(function (s) { var b = s.querySelector("path").getAttribute("d").match(/^M([\d.]+) ([\d.]+)/), im = document.createElementNS("http://www.w3.org/2000/svg", "image"); im.setAttribute("href", url); im.setAttribute("x", b[1] - 21); im.setAttribute("y", b[2] - 17); im.setAttribute("width", 111); im.setAttribute("height", 111); im.setAttribute("class", "guest here"); im.style.imageRendering = "pixelated"; s.style.display = "none"; s.parentNode.appendChild(im); }); }
  function look() {
    var n = T.plain($("who").value), s = ++seq; if (!n) { clear(); said.textContent = first; return; }
    T.nounFor(n, me, function () { return s === seq; }).then(function () {
      if (s !== seq) return; clear(); var d = me.getContext("2d").getImageData(0, 0, 32, 32).data, i = cut().findIndex(function (c) { return same(c, d); });
      if (i >= 0) { all('[data-rider="' + i + '"]').forEach(function (e) { e.classList.add("here"); }); all(".map, .cars").forEach(function (e) { e.classList.add("dim"); }); said.textContent = "There you are. " + seat(i).replace(/^./, function (c) { return c.toUpperCase(); }) + "."; }
      else { sit(me.toDataURL()); said.textContent = "Not yet, but that's you in the empty seat. Say something to @officenoun and we'll draw you in."; }
    });
  }
  $("form").addEventListener("submit", function (e) { e.preventDefault(); $("who").blur(); }); $("who").addEventListener("input", look); sheet.onload = function () { if ($("who").value) look(); }; sheet.src = "riders.png";

  if (root.fetch) fetch("https://pointcast.xyz/api/loom?view=links&compact=1").then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    var m = fresh(d && d.logs, Date.now()); all("[data-stop]").forEach(function (e) { var n = m[key(e.getAttribute("data-stop"))]; if (!n) return; e.classList.add("on"); var t = e.querySelector(".talk"); if (t) t.textContent = n + (n === 1 ? " note" : " notes"); });
  }).catch(function () { /* the map works without it */ });
})(typeof window === "undefined" ? globalThis : window);
