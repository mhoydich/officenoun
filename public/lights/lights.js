(function () {
  "use strict";
  var P = window.OfficeLights, S = window.OfficeStaff, NS = "http://www.w3.org/2000/svg", $ = function (i) { return document.getElementById(i); }, tower = $("tower"), win = [], lit = 0, seen = null, picked = null;
  var rank = []; P.order.forEach(function (w, i) { rank[w] = i + 1; });
  function el(name, at, parent) { var e = document.createElementNS(NS, name); Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); }); (parent || tower).appendChild(e); return e; }
  function build() {
    var y = 200, k = 0; el("image", { href: P.roof, x: 550, y: 0, width: 200, height: 200, style: "image-rendering:pixelated" });
    [[16, 10], [26, 15], [30, 15]].forEach(function (t) {
      var w = t[0] * 40 + 44, x = 650 - w / 2, h = t[1] * 17 + 16, r, c; el("rect", { x: x, y: y, width: w, height: h + 2, fill: "#13204d" });
      for (r = 0; r < t[1]; r++) for (c = 0; c < t[0]; c++) { win[k] = el("rect", { x: x + 28 + c * 40, y: y + 12 + r * 17, width: 28, height: 11, "class": "w", "data-w": k }); k++; }
      y += h;
    });
  }
  function set(count, fresh) {
    count = Math.max(0, Math.min(1000, count)); var i, e;
    for (i = 0; i < 1000; i++) { e = win[P.order[i]]; var on = i < count; if (on !== e.classList.contains("on")) { e.classList.toggle("on", on); if (on && fresh) (function (q) { q.classList.add("new"); setTimeout(function () { q.classList.remove("new"); }, 6000); })(e); } }
    lit = count; $("n").textContent = count.toLocaleString("en-US");
  }
  function clock(d) { return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); }
  async function look() {
    if (document.hidden) return;
    try {
      var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 9000), r = await fetch("https://lite-api.jup.ag/tokens/v2/search?query=" + P.mint, { signal: ac.signal, cache: "no-store" }); clearTimeout(t);
      var x = (await r.json()).find(function (q) { return q.id === P.mint; }), n = x && x.holderCount; if (!Number.isInteger(n) || n < 1) throw new Error("no count");
      var was = seen; set(n, was !== null); seen = n; $("when").textContent = was === null || n === was ? "live. counted at " + clock(new Date()) + "." : n > was ? (n - was === 1 ? "somebody just came in." : (n - was) + " people just came in.") : (was - n === 1 ? "somebody went home." : (was - n) + " people went home.");
    } catch (e) { if (seen === null) $("when").textContent = "the counter isn't answering. this is the count from " + new Date(P.lastAt).toLocaleDateString("en-US", { month: "long", day: "numeric" }) + "."; }
    share();
  }
  function share() { $("share").href = "https://x.com/intent/post?" + new URLSearchParams({ text: lit + " lights are on at the office. one window for every holder, and the building has 1,000.", url: "https://officenoun.xyz/lights/" }); }
  function sky() { var h = Number(new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", hourCycle: "h23" })); document.body.dataset.sky = h >= 6 && h < 9 ? "dawn" : h >= 9 && h < 16 ? "day" : h >= 16 && h < 18 ? "sunset" : "night"; }
  tower.addEventListener("click", async function (e) {
    var w = e.target.dataset && e.target.dataset.w; if (w === undefined || !e.target.classList.contains("on")) return; var n = rank[Number(w)], f = await S.file(n), c = $("face").getContext("2d");
    if (picked) picked.classList.remove("pick"); picked = e.target; picked.classList.add("pick");
    c.clearRect(0, 0, 32, 32); c.putImageData(new ImageData(S.pixels(n), 32, 32), 0, 0); $("face").setAttribute("aria-label", "A whole Noun with a " + f.head + " head"); $("who").textContent = "window " + n; $("what").textContent = "desk: " + f.desk + ". known for " + f.known + "."; $("file").href = n <= 500 ? "/payroll/file/" + n + "/" : "/billion/#" + n; $("room").hidden = false; $("room").scrollIntoView({ block: "nearest" });
  });
  $("play").addEventListener("click", function () { var on = window.OfficeSong.toggle(win, function (k) { return rank[k] <= lit; }); this.textContent = on ? "stop" : "play the building"; this.setAttribute("aria-pressed", String(on)); });
  $("knock").addEventListener("click", function () { if (lit) win[P.order[Math.floor(Math.random() * lit)]].dispatchEvent(new MouseEvent("click", { bubbles: true })); });
  $("copy").addEventListener("click", function () { var b = this, say = function (t) { b.textContent = t; setTimeout(function () { b.textContent = "copy address"; }, 1800); }; if (!navigator.clipboard) return say("select and copy it"); navigator.clipboard.writeText(P.mint).then(function () { say("copied"); }, function () { say("select and copy it"); }); });
  /* /lights/?stream fills the screen with the building and plays by itself, for a live stream */
  if (new URLSearchParams(location.search).has("stream")) { document.body.classList.add("stream"); document.title = "the lights, live"; setTimeout(function () { $("play").click(); }, 400); document.addEventListener("click", function (e) { if (e.isTrusted && window.OfficeSong.wake) window.OfficeSong.wake(); }); }
  build(); set(P.last, false); sky(); share(); look(); setInterval(look, 60000); setInterval(sky, 60000); document.addEventListener("visibilitychange", look);
})();
