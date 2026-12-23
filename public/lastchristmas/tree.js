(function (root) {
  "use strict";
  /* The tree. Every light is one piece of art that's free right now, read live from objkt, so a light goes out when a piece runs out.
     Givers are added here by hand, after somebody has looked at what they're giving. */
  var OFFICE = ["tz1UWibBbQXvuSkThsLUGAaL4R5j7X3PSCKj", "tz1QUMmgeZiPqULEiWDzoW6nB3P58HPy5UoH"];
  var GIVERS = [
    { id: "skllzarmy", name: "skllzrmy", handle: "skllzarmy", color: "#ff5f3f", word: "red", seller: ["tz1Qi77tcJn9foeHHP1QHj6UX1m1vLVLMbuY"], own: true, ask: "https://x.com/skllzarmy/status/2135462766467322288" },
    /* own: you ask the artist, and they send it. only: these pieces and no others, by contract, listed or not, since they send them by hand. pics: the artist's fine with us showing them here */
    { id: "paraxenod", name: "Christina", handle: "paraxenod", color: "#b79bff", word: "violet", seller: ["tz1bYbSpByuVfVkdjkvHXYcM1UcuLiiuxa67", "tz1NxEjghX2ATrTeKTDGKS1pUfde7vJA3Und"], only: { KT1RJ6PbjHpwc3M5rw5s2Nbmefwbuwbdxton: ["887828", "887827", "887896"], KT1FZMoaaQvaHZERTag3uKBBrmEUi7Gu8Lnb: ["39"], KT1T1nFpCnX5aMfNcLXWmg2c1RXr3yzzDfg9: ["429"], KT1XaCf6gkjFnKg3QmPfn6gep53moMvjkj1E: ["53498", "53499", "53500", "53501", "53502"] }, own: true, pics: true, ask: "https://x.com/officenoun/status/2135602295228551453", how: "Reply to our post with the name of this piece and your .tez name, and Christina sends it to you herself. It's free that way." },
    /* also: lights that aren't for taking. somebody asked for them, and they're just on. the giver's free listings, if there are any, light up in the same color */
    { id: "auro", name: "AuRo", handle: "AuRo404", color: "#2b4be0", word: "dark blue", seller: ["tz2Par94ss59B1Nsyw3FrAhABYgxbVa5ygAD"], also: [{ c: "for", i: "bigodes", name: "bigodes", set: "", from: "one of the kindest cats on tezos", note: "This one isn't for taking. It's just on.", pic: "bigodes.png" }] },
    { id: "nounsmoney", name: "Nouns Money", handle: "nounsmoneyxyz", color: "#ff9fb0", word: "pink", seller: OFFICE, sets: /^Nouns Money/ },
    { id: "office", name: "Office Noun", handle: "officenoun", color: "#ffb81f", word: "gold", seller: OFFICE }
  ];
  var END = Date.parse("2026-12-26T00:00:00-08:00"), API = "https://data.objkt.com/v3/graphql", LOOM = "https://pointcast.xyz/api/loom", ROOM = "#lastchristmas", HIDE = ["m_134h393553", "m_2m1u0g3s6l", "m_0w211n391g", "m_3c3u00076u", "m_1u566m664e", "m_1k3e5x1d5w", "m_734y5s3h22", "m_616s36351d", "m_356i423d67", "m_461k4c2k4u"]; /* HIDE: taken down, or already up on the tree */
  function rng(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
  /* four tiers, each a triangle with its top tucked under the one above. half the width at height y, both from 0 to 1 */
  var TIERS = [[0, .3, 0, .4], [.17, .52, .13, .62], [.36, .76, .24, .82], [.57, 1, .36, 1]];
  function half(y) { var w = -1; TIERS.forEach(function (t) { if (y >= t[0] && y <= t[1]) w = Math.max(w, t[2] + (t[3] - t[2]) * (y - t[0]) / (t[1] - t[0])); }); return w; }
  /* rows of lights hung in shallow curves. the gap between lights is whatever makes exactly n of them fit */
  function rows(s, asp) {
    var o = [], r = 0, y, x, h, i; for (y = .035; y < .985; y += s * .9, r++) { h = half(y) - .035; if (h <= 0) { if (h > -.03) o.push([0, y]); continue; } var n = Math.floor(2 * h * asp / s), off = (r % 2 ? .5 : 0); for (i = -Math.ceil(n / 2) - 1; i <= n / 2 + 1; i++) { x = (i + off) * s / asp; if (Math.abs(x) <= h) { var d = y + s * .55 * (1 - (x / h) * (x / h)); if (d < .99 && half(d) - .02 >= Math.abs(x)) o.push([x, d]); } } }
    return o;
  }
  function layout(n, asp) {
    asp = asp || .42; if (n < 1) return []; var lo = .002, hi = .4, i, p; for (i = 0; i < 40; i++) { var m = (lo + hi) / 2; if (rows(m, asp).length >= n) lo = m; else hi = m; }
    p = rows(lo, asp); var r = rng(n); while (p.length > n) p.splice(Math.floor(r() * p.length), 1); p.gap = lo; return p;
  }
  /* what objkt sends back, as lights: one per piece, no repeats, in an order that never depends on who gave it */
  function lights(byGiver) {
    var seen = {}, out = []; GIVERS.forEach(function (g) { (byGiver[g.id] || []).forEach(function (t) { var k = t.c + "/" + t.i; if (seen[k]) return; seen[k] = 1; var o = { g: g.id, c: t.c, i: t.i, name: t.name, set: t.set, h: hash(k) }; if (t.note) { o.note = t.note; o.pic = t.pic; o.from = t.from; } out.push(o); }); });
    return out.sort(function (a, b) { return a.h - b.h || (a.c + a.i < b.c + b.i ? -1 : 1); });
  }
  function picture(u) { u = String(u || ""); return /^ipfs:\/\//.test(u) ? "https://gateway.pinata.cloud/ipfs/" + u.slice(7).replace(/^ipfs\//, "") : /^https:\/\//.test(u) ? u : ""; }
  function squash(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).trim() + "…" : s; }
  function nolinks(s) { return squash(String(s || "").replace(/\b(?:https?:\/\/|www\.)\S+/gi, "").replace(/\b[a-z0-9-]+\.(?:com|xyz|io|net|org|app|art|gg|me|co|link|site|tez\.page)\b\/?\S*/gi, ""), 400); }
  /* the loom room holds two kinds of line: "giving: what, link" and "thanks to somebody: words". links are never shown from here */
  function mail(messages) {
    var give = [], note = []; (Array.isArray(messages) ? messages : []).filter(Boolean).sort(function (a, b) { return a.seq - b.seq; }).forEach(function (m) {
      if (!m.from || m.hidden || m.via || m.parent || !m.body || HIDE.indexOf(m.id) >= 0 || m.from.kind === "robot") return; var b = String(m.body), g = /^\s*giving:\s*([\s\S]+)$/i.exec(b), t = /^\s*thanks to\s+([^:]{1,40}):\s*([\s\S]+)$/i.exec(b), who = squash(m.from.name, 40);
      if (g && nolinks(g[1])) give.push({ id: m.id, name: who, text: squash(nolinks(g[1]), 160) }); else if (t && nolinks(t[2])) note.push({ id: m.id, name: who, to: squash(nolinks(t[1]), 40), text: squash(nolinks(t[2]), 220) });
    }); return { give: give, note: note };
  }
  var api = { GIVERS: GIVERS, half: half, layout: layout, lights: lights, picture: picture, nolinks: nolinks, mail: mail, rng: rng, END: END, TIERS: TIERS };
  if (typeof module === "object" && module.exports) { module.exports = api; return; } root.LastChristmas = api;

  var $ = function (i) { return document.getElementById(i); }, T = root.TellTwo, still = matchMedia("(prefers-reduced-motion:reduce)").matches, NUM = new Intl.NumberFormat("en-US"), cv = $("tree"), L = [], P = [], on = 0, hot = -1, over = Date.now() >= END, G = {}, FEW = {}, W = 0, H = 0, t0 = 0;
  GIVERS.forEach(function (g) { G[g.id] = g; });
  function el(t, c, s) { var e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }
  function gql(q) { return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: q }) }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { if (d.errors || !d.data) throw 0; return d.data; }); }
  function pull(where) {
    var all = []; function page(o) { return gql("{ listing_active(where:{" + where + "},limit:500,offset:" + o + ",order_by:{id:asc}){ token{ name token_id fa_contract fa{name} } } }").then(function (d) { var r = d.listing_active; r.forEach(function (x) { if (x.token) all.push({ c: x.token.fa_contract, i: x.token.token_id, name: x.token.name || "untitled", set: (x.token.fa || {}).name || "" }); }); return r.length === 500 && o < 6000 ? page(o + 500) : all; }); } return page(0);
  }
  function load() {
    var free = pull('price:{_eq:"0"},amount_left:{_gt:"0"},seller_address:{_in:' + JSON.stringify(OFFICE) + "}"), by = {};
    return Promise.all(GIVERS.filter(function (g) { return !(over && g.own); }).map(function (g) {
      var p = g.only ? Promise.all(Object.keys(g.only).map(function (c) { return gql('{ token(where:{fa_contract:{_eq:"' + c + '"},token_id:{_in:' + JSON.stringify(g.only[c]) + "},creators:{creator_address:{_in:" + JSON.stringify(g.seller) + "}}}){ name token_id fa_contract fa{name} } }").then(function (d) { return d.token.map(function (t) { return { c: t.fa_contract, i: t.token_id, name: t.name || "untitled", set: (t.fa || {}).name || "" }; }); }); })).then(function (a) { return [].concat.apply([], a); }) : g.own ? pull('amount_left:{_gt:"0"},seller_address:{_in:' + JSON.stringify(g.seller) + "},token:{creators:{creator_address:{_in:" + JSON.stringify(g.seller) + "}}}") : g.also ? pull('price:{_eq:"0"},amount_left:{_gt:"0"},seller_address:{_in:' + JSON.stringify(g.seller) + "}").catch(function () { return []; }).then(function (a) { return g.also.concat(a); }) : free.then(function (a) { return a.filter(function (t) { return g.sets ? g.sets.test(t.set) : true; }); });
      return p.catch(function () { return []; }).then(function (a) { by[g.id] = a; });
    })).then(function () { var l = lights(by); if (!l.length) throw 0; return l; });
  }

  /* drawing */
  function size() { var b = cv.getBoundingClientRect(), d = Math.min(2, root.devicePixelRatio || 1); W = b.width; H = b.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.getContext("2d").setTransform(d, 0, 0, d, 0, 0); }
  function box() { var top = H * .115, th = H * .8; return { top: top, h: th, w: Math.min(W * .485, th * .42), cx: W / 2 }; }
  var BOXES = [[-74, 26, 17, "#ff5f3f", "#ffeecb"], [-46, 15, 22, "#8fb4ff", "#ffeecb", 1], [-29, 18, 11, "#ffb81f", "#c92c12"], [12, 20, 20, "#ff9fb0", "#fbf8f0", 1], [35, 27, 13, "#ffeecb", "#ff5f3f"], [64, 14, 18, "#79d3bd", "#c92c12"]];
  function star(g, x, y, r) { var i, a; g.fillStyle = "#ffeecb"; g.beginPath(); for (i = 0; i < 16; i++) { a = i * Math.PI / 8 - Math.PI / 2; var q = i % 2 ? r * .2 : i % 4 ? r * .55 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); }
  function draw(now) {
    var g = cv.getContext("2d"), b = box(), r = Math.max(1.5, (P.gap || .02) * b.h * .3), tick = Math.floor(now / 420); g.clearRect(0, 0, W, H);
    var fl = b.top + b.h + H * .066, u = b.w * .01; g.fillStyle = "#0b1533"; g.fillRect(b.cx - b.w * 1.02, fl, b.w * 2.04, Math.max(3, H * .006)); g.fillStyle = "#a4552f"; g.fillRect(b.cx - 8 * u, b.top + b.h - 2, 16 * u, fl - b.top - b.h + 2);
    BOXES.forEach(function (q) { var x = b.cx + q[0] * u, w = q[1] * u, h = q[2] * u; g.fillStyle = q[3]; g.fillRect(x, fl - h, w, h); g.fillStyle = q[4]; g.fillRect(x + w * .42, fl - h, w * .16, h); if (q[5]) g.fillRect(x, fl - h * .62, w, h * .2); });
    TIERS.slice().reverse().forEach(function (t) { var y0 = b.top + t[0] * b.h, y1 = b.top + t[1] * b.h, a = t[2] * b.w, c = t[3] * b.w; [["#1c7a68", -1], ["#155f55", 1]].forEach(function (s) { g.fillStyle = s[0]; g.beginPath(); g.moveTo(b.cx, y0); g.lineTo(b.cx + s[1] * a, y0); g.lineTo(b.cx + s[1] * c, y1); g.lineTo(b.cx, y1); g.closePath(); g.fill(); }); });
    star(g, b.cx, b.top - H * .012, H * .082);
    for (var i = 0; i < P.length; i++) {
      var p = P[i], x = b.cx + p[0] * b.w, y = b.top + p[1] * b.h, lit = i >= P.length - on, l = L[p.k], c = l ? G[l.g].color : "#ffb81f"; if (lit && l && l.g === "office" && !still && ((l.h >>> 5) + tick) % 9 === 0) c = "#fff3c9";
      var big = lit && l && FEW[l.g] ? r * 2 : r; g.fillStyle = lit ? c : "#0f4a44"; g.beginPath(); g.arc(x, y, i === hot ? r * 2.6 : big, 0, 7); g.fill(); if (i === hot) { g.lineWidth = Math.max(2, r * .5); g.strokeStyle = "#fff"; g.stroke(); }
    }
  }
  function frame(now) { if (!t0) t0 = now; var k = still ? 1 : Math.min(1, (now - t0) / 2600); on = Math.round(P.length * (1 - Math.pow(1 - k, 2))); $("count").textContent = NUM.format(on); draw(now); if (k < 1) requestAnimationFrame(frame); else if (!still) setInterval(function () { if (!document.hidden) draw(performance.now()); }, 420); }
  function near(e) { var r = cv.getBoundingClientRect(), b = box(), mx = e.clientX - r.left, my = e.clientY - r.top, best = -1, d = Math.pow(Math.max(24, (P.gap || .02) * b.h * 1.6), 2); P.forEach(function (p, i) { var x = b.cx + p[0] * b.w - mx, y = b.top + p[1] * b.h - my, q = x * x + y * y; if (q < d) { d = q; best = i; } }); return best; }
  function hang(l) { L = l; P = layout(l.length); var o = l.map(function (_, i) { return i; }); P.forEach(function (p, i) { p.k = o[(i * 7919) % l.length]; }); P.sort(function (a, b) { return a[1] - b[1]; }); if (l.length % 7919 === 0) P.forEach(function (p, i) { p.k = i; }); }

  /* a gift */
  var dlg = $("gift"), cur = -1;
  function open(i) {
    if (i < 0 || !P[i]) return; cur = i; hot = i; var l = L[P[i].k], g = G[l.g], url = "https://objkt.com/tokens/" + l.c + "/" + l.i, im = $("g-pic"), left = $("g-left"), go = $("g-go"), see = $("g-see");
    $("g-name").textContent = l.name; $("g-from").textContent = "from " + g.name; dlg.style.setProperty("--c", g.color); im.removeAttribute("src"); im.hidden = true; left.textContent = ""; go.hidden = !!l.note;
    if (l.note) { $("g-from").textContent = l.from; left.textContent = l.note; see.hidden = true; im.src = l.pic; im.alt = l.name; im.hidden = false; if (!dlg.open) dlg.showModal(); draw(performance.now()); return; }
    if (g.own) { go.href = g.ask; go.textContent = g.how ? "ask for it" : "ask @" + g.handle + " for it"; left.textContent = g.how || "Reply to the post with a link to this piece and your .tez name."; see.hidden = false; see.href = url; } else { go.href = url; go.textContent = "it's free, go and get it"; left.textContent = "You collect it on objkt.com."; see.hidden = true; }
    if (!dlg.open) dlg.showModal(); draw(performance.now());
    gql('{ token(where:{fa_contract:{_eq:"' + l.c + '"},token_id:{_eq:"' + l.i + '"}},limit:1){ display_uri thumbnail_uri mime } listing_active(where:{amount_left:{_gt:"0"},seller_address:{_in:' + JSON.stringify(g.seller) + '},token:{fa_contract:{_eq:"' + l.c + '"},token_id:{_eq:"' + l.i + '"}}}){ amount_left } }').then(function (d) {
      if (cur !== i) return; var n = (d.listing_active || []).reduce(function (a, x) { return a + x.amount_left; }, 0), t = (d.token || [])[0] || {}, u = picture(t.display_uri) || picture(t.thumbnail_uri);
      if (!g.own) left.textContent = n ? NUM.format(n) + (n === 1 ? " copy" : " copies") + " left. You collect it on objkt.com." : "Somebody just took the last one. Try another light."; if (u && (!g.own || g.pics)) { im.onload = function () { if (cur === i) im.hidden = false; }; im.onerror = function () { var o = u.replace("gateway.pinata.cloud", "ipfs.io"); if (im.src !== o && cur === i) im.src = o; }; im.src = u; im.alt = l.name; }
    }).catch(function () { });
  }
  function any() { if (P.length) open(Math.floor(Math.random() * P.length)); }
  dlg.addEventListener("close", function () { hot = cur = -1; draw(performance.now()); }); dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
  $("g-x").onclick = function () { dlg.close(); }; $("g-more").onclick = any; $("pick").onclick = any;
  cv.addEventListener("click", function (e) { open(near(e)); }); cv.addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse" || dlg.open) return; var n = near(e); if (n === hot) return; hot = n; cv.style.cursor = hot < 0 ? "" : "pointer"; draw(e.timeStamp); }); cv.addEventListener("pointerleave", function () { if (!dlg.open) { hot = -1; draw(performance.now()); } });
  addEventListener("resize", function () { size(); draw(performance.now()); });

  function legend() { GIVERS.forEach(function (g) { var n = L.filter(function (l) { return l.g === g.id; }).length, e = $("n-" + g.id); if (e) e.textContent = n ? NUM.format(n) : ""; FEW[g.id] = n < 13; }); }
  /* somebody's name gives you one of theirs */
  document.querySelectorAll("[data-g]").forEach(function (b) { b.onclick = function () { var k = []; P.forEach(function (p, i) { if (L[p.k] && L[p.k].g === b.dataset.g) k.push(i); }); if (k.length) open(k[Math.floor(Math.random() * k.length)]); }; });
  if (over) { document.body.classList.add("over"); $("title").textContent = "that was last christmas."; $("lead").textContent = "It's over, and everybody went home. Whatever's still lit is still free."; }
  document.querySelectorAll("canvas[data-n]").forEach(function (c) { T.nounFor(c.dataset.n, c); });
  size(); draw(0);
  load().then(function (l) { hang(l); legend(); requestAnimationFrame(frame); }).catch(function () { $("count").textContent = ""; $("unit").textContent = "objkt isn't answering, so the lights are off. Give it a minute and come back."; $("pick").hidden = true; });

  /* the front desk */
  function cards(box, list, make, none) { box.textContent = ""; if (!list.length) { box.appendChild(el("li", "none", none)); return; } list.slice(-24).reverse().forEach(function (r) { var li = el("li"), c = document.createElement("canvas"); c.width = c.height = 32; c.setAttribute("aria-hidden", "true"); T.nounFor(r.name, c); li.appendChild(c); make(li, r); box.appendChild(li); }); }
  function show(m) {
    $("bringing").hidden = !m.give.length; cards($("give"), m.give, function (li, r) { li.appendChild(el("b", "", r.name)); li.appendChild(el("p", "", r.text)); }, "");
    cards($("notes"), m.note, function (li, r) { li.appendChild(el("p", "", r.text)); li.appendChild(el("b", "", "to " + r.to + ", from " + r.name)); }, "No notes yet. The first one goes here.");
  }
  function post() { return fetch(LOOM + "?to=" + encodeURIComponent(ROOM)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { show(mail(d.messages)); }).catch(function () { }); }
  show({ give: [], note: [] }); post(); setInterval(function () { if (!document.hidden) post(); }, 60000);
  function wire(form, build, ok) {
    form.addEventListener("submit", function (e) {
      e.preventDefault(); var b = form.querySelector("button"), msg = form.querySelector("[role=status]"), v = {}, was = b.textContent; form.querySelectorAll("input,textarea").forEach(function (i) { v[i.name] = i.value.trim(); }); msg.textContent = "";
      var miss = [].find.call(form.querySelectorAll("[required]"), function (i) { return !i.value.trim(); }); if (miss) { msg.textContent = miss.dataset.miss; miss.focus(); return; } b.disabled = true; b.textContent = "sending";
      fetch(LOOM, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: ROOM, from: { name: squash(v.who, 40).replace(/^@+/, ""), kind: "human" }, kind: "note", body: build(v) }) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.ok === false) throw new Error(j.error === "rate_limited" ? "That's a lot at once. Try again in " + (j.retryAfterSec || 60) + " seconds." : "It didn't go through. Try again in a minute."); }); })
        .then(function () { msg.textContent = ok; form.querySelectorAll("input:not([name=who]),textarea").forEach(function (i) { i.value = ""; }); return post(); }).catch(function (x) { msg.textContent = /fetch/i.test(x.message) ? "It didn't go through. Try again in a minute." : x.message; }).then(function () { b.disabled = false; b.textContent = was; });
    });
  }
  wire($("f-give"), function (v) { return "giving: " + squash(v.what, 300) + " " + squash(v.link, 300); }, "Got it. We'll open the link, and then your lights go on.");
  wire($("f-note"), function (v) { return "thanks to " + squash(v.to, 40).replace(/:/g, "") + ": " + squash(v.note, 220); }, "It's up.");
})(typeof window === "undefined" ? globalThis : window);
