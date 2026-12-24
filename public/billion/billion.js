(function () {
  "use strict";
  var S = window.OfficeStaff, $ = function (i) { return document.getElementById(i); }, wall = $("wall"), g = wall.getContext("2d"), still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  var CELL = 104, NOUN = 96, ROW = 116, cols = 0, rows = 0, dpr = 1, off = 0, base = 1, walking = !still, cache = new Map(), now = null, turn = 0, last = 0;
  function fmt(n) { return n.toLocaleString("en-US"); }
  function parse(v) { var s = String(v).replace(/[,\s_.]/g, ""); return /^\d{1,10}$/.test(s) ? Number(s) : NaN; }
  function sprite(n) {
    var c = cache.get(n); if (c) return c;
    c = document.createElement("canvas"); c.width = c.height = 32; c.getContext("2d").putImageData(new ImageData(S.pixels(n), 32, 32), 0, 0);
    if (cache.size > 900) cache.delete(cache.keys().next().value); cache.set(n, c); return c;
  }
  function size() { dpr = Math.min(2, devicePixelRatio || 1); var r = wall.getBoundingClientRect(); wall.width = Math.round(r.width * dpr); wall.height = Math.round(r.height * dpr); cols = Math.ceil(r.width / CELL) + 1; rows = Math.max(1, Math.floor(r.height / ROW)); paint(); pace(); }
  function numAt(c, r) { return base + c * rows + r; }
  function paint() {
    var h = wall.height / dpr, pad = (h - rows * ROW) / 2, r, c, n; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = "#2b6fe0"; g.fillRect(0, 0, wall.width, h);
    for (r = 0; r < rows; r++) { g.fillStyle = "#17408c"; g.fillRect(0, pad + r * ROW + NOUN + 8, wall.width, 7); for (c = 0; c < cols; c++) { n = numAt(c, r); if (S.ok(n)) g.drawImage(sprite(n), Math.round(c * CELL - off) + 4, pad + r * ROW + 8, NOUN, NOUN); } }
    $("where").textContent = "passing no. " + fmt(Math.min(base, S.MAX));
  }
  function pace() { var s = rows * (60 / CELL), y = S.MAX / s / 31557600; $("pace").textContent = "at this pace it takes " + (y < 10 ? y.toFixed(1) : Math.round(y)) + " years to meet everyone, without lunch."; }
  function step(t) {
    var dt = Math.min(60, t - last); last = t;
    if (walking && !document.hidden) { off += dt * .06; while (off >= CELL) { off -= CELL; base += rows; } if (base > S.MAX) base = 1; paint(); }
    requestAnimationFrame(step);
  }
  function mark() { $("walk").textContent = walking ? "stop walking" : "keep walking"; }
  $("walk").addEventListener("click", function () { walking = !walking; mark(); });
  $("floor").addEventListener("input", function () { base = Math.max(1, Math.min(S.MAX - 200, Math.round(this.value / 10000 * S.MAX))); off = 0; paint(); });
  wall.addEventListener("click", function (e) { var b = wall.getBoundingClientRect(), pad = (b.height - rows * ROW) / 2, r = Math.floor((e.clientY - b.top - pad) / ROW), c = Math.floor((e.clientX - b.left + off) / CELL); if (r >= 0 && r < rows && S.ok(numAt(c, r))) open(numAt(c, r)); });
  wall.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(Math.min(base, S.MAX)); } });

  function lines(c, text, w) { var out = [""]; text.split(" ").forEach(function (x) { var t = (out[out.length - 1] + " " + x).trim(); if (c.measureText(t).width > w && out[out.length - 1]) out.push(x); else out[out.length - 1] = t; }); return out; }
  function draw(f) {
    var k = $("card"), c = k.getContext("2d"), W = 1200, H = 675, font = function (z) { return "800 " + z + 'px "Avenir Next",Avenir,"Nunito Sans","Segoe UI",system-ui,sans-serif'; }, y = 158, z;
    c.fillStyle = f.fold[0]; c.fillRect(0, 0, W, H); c.fillStyle = f.fold[1]; c.fillRect(60, 38, 560, 80); c.fillRect(40, 92, W - 80, H); c.fillStyle = "#fffdf6"; c.fillRect(76, 128, W - 152, H);
    c.fillStyle = "#1b1030"; c.textBaseline = "middle"; c.font = font(32); c.fillText("employee no. " + f.no, 84, 68); c.fillStyle = f.fold[2]; c.fillRect(106, 158, 480, H); c.imageSmoothingEnabled = false; c.drawImage(sprite(f.n), 122, H - 448, 448, 448);
    c.textBaseline = "top"; [["desk", f.desk], ["known for", f.known], ["last seen", f.seen], ["file note", f.note]].forEach(function (p) { c.font = font(21); c.fillStyle = "#6b5a34"; c.fillText(p[0], 626, y); c.font = font(33); c.fillStyle = "#1b1030"; z = lines(c, p[1], W - 76 - 626 - 24); z.forEach(function (l, i) { c.fillText(l, 626, y + 27 + i * 39); }); y += 43 + 39 * z.length; });
    k.setAttribute("aria-label", "Employee number " + f.no + ", a whole Noun. Head: " + f.head + ". Glasses: " + f.glasses + ". Desk: " + f.desk + ". Known for " + f.known + ". Last seen " + f.seen + ". File note: " + f.note);
  }
  async function open(n, quiet) {
    var me = ++turn, f = await S.file(n); if (me !== turn) return; now = n; draw(f); $("file").hidden = false; $("fileh").textContent = "employee no. " + f.no; $("n").value = fmt(n); $("msg").textContent = "";
    history.replaceState(null, "", "#" + n); $("prev").disabled = n === 1; $("next").disabled = n === S.MAX;
    $("seat").href = "/desks/#" + n;
    $("post").href = "https://x.com/intent/post?" + new URLSearchParams({ text: "employee no. " + f.no + " of one billion. known for " + f.known + ".", url: n <= 500 ? location.origin + "/payroll/file/" + n + "/" : location.origin + "/billion/#" + n });
    if (!quiet) $("file").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
  }
  $("go").addEventListener("submit", function (e) { e.preventDefault(); var n = parse($("n").value); if (S.ok(n)) open(n); else $("msg").textContent = n > S.MAX ? "we stop at one billion. it seemed like enough." : "numbers from 1 to 1,000,000,000."; });
  $("any").addEventListener("click", function () { var a = new Uint32Array(1), lim = 4000000000; do crypto.getRandomValues(a); while (a[0] >= lim); open(a[0] % S.MAX + 1); });
  $("prev").addEventListener("click", function () { open(now - 1, true); }); $("next").addEventListener("click", function () { open(now + 1, true); });
  $("save").addEventListener("click", function () { $("card").toBlob(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "employee-" + now + ".png"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }); });
  function fromHash() { var n = parse(location.hash.slice(1)); if (S.ok(n) && n !== now) open(n); }
  addEventListener("hashchange", fromHash); addEventListener("resize", size); mark(); size(); requestAnimationFrame(step); fromHash();
})();
