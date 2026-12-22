/* the greenhouse page. Saves to this browser only. The one network call is a ping code check, when asked. */
(function () {
  "use strict";
  var G = window.OfficeGarden, C = window.OfficeCertificate, W = window.OfficePocket, SP = window.OfficeSpecies;
  var KEY = "officenoun.greenhouse.v1", BASE = location.origin + "/greenhouse/";
  var $ = function (id) { return document.getElementById(id); };
  var st = load(), incoming = G.read(location.hash), hint = null, viewing = null;

  function load() {
    var s; try { s = JSON.parse(localStorage.getItem(KEY) || "null"); } catch (e) { s = null; }
    s = s && typeof s === "object" ? s : {};
    return { now: s.now ? G.clean(s.now) : null, shelf: Array.isArray(s.shelf) ? s.shelf.map(G.clean).filter(function (c) { return c && G.inBloom(c); }) : [] };
  }
  var saved = true;
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); saved = true; } catch (e) { saved = false; } }
  function mk(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, fn, two) { var b = mk("button", "btn" + (two ? " two" : ""), text); b.type = "button"; b.addEventListener("click", fn); return b; }
  function art(id) { var d = new DOMParser().parseFromString(C.icon(id), "image/svg+xml"); return document.importNode(d.documentElement, true); }
  function clear(e) { e.textContent = ""; return e; }
  function species(k) { return SP[k] || SP.daisy; }
  function pic(k, stage, seed) { return C.uri(species(k).draw(stage, seed)); }
  function newSeed() { return (crypto.getRandomValues(new Uint32Array(1))[0] || 1); }
  function today() { return G.dayKey(new Date()); }
  function doneToday() { var p = st.now; return !!(p && p.d.length && p.d[p.d.length - 1][0] >= today()); }
  async function copy(text, say) { try { await navigator.clipboard.writeText(text); $("status").textContent = say; return true; } catch (e) { return false; } }

  function sky() { var h = new Date().getHours(); document.querySelector(".house").dataset.sky = h >= 20 || h < 6 ? "night" : h >= 17 ? "dusk" : "day"; }

  function begin(seed) {
    if (st.now) return;
    st.now = G.plant(seed); save(); draw();
    $("today").scrollIntoView({ block: "start" });
  }
  function grow(id, proof) {
    var p; try { p = G.water(st.now, id, today(), proof); } catch (e) { draw(); return; }
    st.now = p; hint = null;
    if (G.inBloom(p)) { st.shelf.push(p); st.now = null; viewing = p; }
    save(); draw();
    var im = $("plant"); im.classList.remove("grew"); void im.offsetWidth; im.classList.add("grew");
    (viewing ? $("cert") : document.querySelector(".house")).scrollIntoView({ block: "start" });
  }

  function draw() {
    var p = st.now, s = p ? G.stage(p) : viewing ? 7 : 0, show = p || viewing, days = clear($("days")), acts = clear($("acts")), i;
    $("plant").src = show ? pic(show.k, s, show.s) : pic("daisy", 7, 3);
    $("plant").alt = show ? species(show.k).name + ", " + (s === 7 ? "in bloom" : s + " of 7 days grown") : "a mug daisy in bloom";
    days.hidden = !p;
    for (i = 0; i < 7 && p; i++) {
      var li = mk("li", p.d[i] ? "on" : "");
      if (p.d[i]) { li.appendChild(art(G.deed(p.d[i][1]).icon)); li.setAttribute("aria-label", p.d[i][0] + ", " + G.deed(p.d[i][1]).say); } else li.textContent = i + 1;
      days.appendChild(li);
    }
    var msg = "";
    if (p) msg = doneToday() ? "that's today done. it'll be here tomorrow, or whenever." : s === 0 ? "it's in the soil." : (7 - s) + (s === 6 ? " more day." : " more days, any days.");
    if (!saved) msg = "this browser won't save the plant. it'll be gone when you close the page.";
    $("status").textContent = msg;
    if (!p && incoming && incoming.seed) {
      $("lede").textContent = "someone grew a plant for seven days and gave you its seed. " + species(incoming.seed.species).name + ", grown from no. " + incoming.seed.parent + ".";
      $("plant").src = pic(incoming.seed.species, 1, incoming.seed.seed);
      acts.appendChild(btn("plant it", function () { var sd = incoming.seed; incoming = null; viewing = null; history.replaceState(null, "", location.pathname); begin(sd); }));
    } else if (p && incoming && incoming.seed) $("status").textContent = "you were sent a seed. finish this plant first, and keep the link.";
    $("pick").hidden = !!(p || viewing || (incoming && incoming.seed));
    $("today").hidden = !p || doneToday();
    drawDeeds(); drawShelf(); drawCert();
  }

  function drawKinds() {
    var box = clear($("kinds"));
    Object.keys(SP).forEach(function (k) {
      var b = mk("button", "kind"), im = mk("img"); b.type = "button"; im.src = pic(k, 7, k.length * 13 + 2); im.alt = ""; im.width = 240; im.height = 320;
      b.append(im, mk("b", "", SP[k].name), mk("span", "", SP[k].note));
      b.addEventListener("click", function () { viewing = null; if (location.hash) history.replaceState(null, "", location.pathname); begin({ seed: newSeed(), species: k }); });
      box.appendChild(b);
    });
  }
  function drawDeeds() {
    var life = clear($("life")), net = clear($("network"));
    G.DEEDS.forEach(function (d) {
      var b = mk("button", "deed" + (hint === d.id ? " hint" : "")); b.type = "button"; b.appendChild(art(d.icon));
      var w = mk("span", "", d.say); if (d.site) w.appendChild(mk("small", "", d.site)); b.appendChild(w);
      b.addEventListener("click", function () { if (d.code) { $("code").hidden = false; $("codein").focus(); $("codemsg").textContent = "no code? that's fine too."; if (!$("nocode")) { var n = btn("grow without a code", function () { grow("ping"); }, true); n.id = "nocode"; $("code").querySelector("div").appendChild(n); } } else grow(d.id); });
      if (d.where === "life") { life.appendChild(b); return; }
      var r = mk("div", "net"), a = mk("a", "", "go"); a.href = d.url; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-label", "open " + d.site); r.append(b, a); net.appendChild(r);
    });
  }
  $("code").addEventListener("submit", async function (e) {
    e.preventDefault();
    var code = $("codein").value.trim().toUpperCase(), m = $("codemsg");
    if (!/^[A-Z]{3,4}-\d{3}$/.test(code)) { m.textContent = "codes look like KELP-417."; return; }
    m.textContent = "checking with the town...";
    /* the ping keeps los angeles days */
    var la = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    try {
      var r = await fetch("https://elsegundo.xyz/api/v1/ping/check/" + encodeURIComponent(code) + "?day=" + la, { credentials: "omit", referrerPolicy: "no-referrer" }), j = await r.json();
      if (j && j.confirmed === true) grow("ping", code); else m.textContent = "the town doesn't have that code for today.";
    } catch (err) { m.textContent = "couldn't reach the town. try again, or grow without a code."; }
  });

  function drawShelf() {
    var pots = clear($("pots")); $("shelf").hidden = !st.shelf.length;
    st.shelf.forEach(function (c) {
      var b = mk("button"), im = mk("img"); b.type = "button"; im.src = pic(c.k, 7, c.s); im.alt = species(c.k).name; im.width = 240; im.height = 320;
      b.append(im, mk("span", "", "no. " + G.serial(c)));
      b.addEventListener("click", function () { viewing = c; draw(); $("cert").scrollIntoView({ block: "start" }); });
      pots.appendChild(b);
    });
  }

  /* only a signature that checks out is shown as one */
  async function proofOf(c) {
    var out = { signed: null, seen: null, seenBy: null }, p;
    if (c.sg) { p = await W.verify(c.sg, { use: "certificate" }); if (p && p.body === G.text(c)) out.signed = p.address; }
    if (c.w) { out.seen = c.w.n; if (c.w.sg) { p = await W.verify(c.w.sg, { use: "countersign" }); if (p && p.body === G.seenText(c, c.w.n)) out.seenBy = p.address; } }
    return out;
  }
  function mine(c) { return st.shelf.some(function (x) { return x.s === c.s && x.k === c.k; }); }
  function keep(c) { st.shelf = st.shelf.map(function (x) { return x.s === c.s && x.k === c.k ? c : x; }); viewing = c; save(); draw(); }
  function part(title, text) { var d = mk("div"); d.append(mk("h3", "", title), mk("p", "", text)); $("panel").appendChild(d); return d; }
  function field(ph, label) { var i = mk("input"); i.placeholder = ph; i.setAttribute("aria-label", label); i.autocomplete = "off"; i.spellcheck = false; return i; }

  var turn = 0;
  async function drawCert() {
    var c = viewing, me = ++turn; $("cert").hidden = !c; if (!c) return;
    var own = mine(c), pf = await proofOf(c), pocket = await W.open(); if (me !== turn) return;
    $("certimg").src = C.uri(C.svg(c, pf)); $("certimg").alt = G.text(c);
    $("certh").textContent = own ? "it bloomed" : "someone's plant bloomed";
    $("certsub").textContent = own ? "seven good days, on paper. it's yours." : "you're looking at certificate no. " + G.serial(c) + ". they did this. say so.";
    var panel = clear($("panel")), d, r, inp, f;

    if (!own) {
      if (!c.w) {
        d = part("countersign it", "put your name on it and send it back. that's the whole ceremony.");
        f = mk("form"); inp = field("your name", "your name"); inp.maxLength = 24; f.append(inp, (function () { var b = mk("button", "btn", "countersign"); b.type = "submit"; return b; })()); d.appendChild(f);
        f.addEventListener("submit", async function (e) {
          e.preventDefault(); var n = G.name(inp.value); if (!n) { inp.focus(); return; }
          var w = { n: n }; if (pocket) try { w.sg = await W.sign({ chain: "tezos", use: "countersign", body: G.seenText(c, n) }); } catch (x) { /* a name is enough */ }
          viewing = G.clean(Object.assign({}, c, { w: w })); history.replaceState(null, "", G.certLink(viewing, location.pathname)); drawCert();
        });
      } else {
        d = part("seen by " + c.w.n, pf.seenBy ? "signed with the pocket " + pf.seenBy.slice(0, 7) + "..." + pf.seenBy.slice(-4) + "." : "send them this link so they can keep the countersigned one.");
        d.appendChild(btn("copy the link", function () { link(this, G.certLink(c, BASE)); }));
      }
      d = part("grow your own", "takes seven days and one good thing at a time."); d.appendChild(btn("pick a plant", function () { viewing = null; incoming = null; history.replaceState(null, "", location.pathname); draw(); ($("pick").hidden ? $("today") : $("pick")).scrollIntoView(); }, true));
      return;
    }

    d = part("two seeds", "one is yours. the other only works if you give it away.");
    var sd = G.seeds(c); r = mk("div", "row");
    r.append(btn("copy the seed to give", function () { link(this, G.seedLink(sd[1], BASE)); }));
    if (!st.now) r.append(btn("plant mine", function () { viewing = null; begin(sd[0]); }, true), btn("grow something else", function () { viewing = null; draw(); $("pick").scrollIntoView(); }, true));
    d.appendChild(r);

    d = part("a friend's name on it", c.w ? "seen by " + c.w.n + "." : "send the link. they countersign and send it back.");
    r = mk("div", "row"); r.append(btn("copy the link", function () { link(this, G.certLink(c, BASE)); }), btn("save the picture", function () { png(c, pf); }, true)); d.appendChild(r);

    d = part("sign it", pf.signed ? "" : pocket ? "your pocket signs the seven days, so the link proves it's yours." : "optional. a pocket is a small wallet that lives in your browser.");
    if (pf.signed) { d.lastChild.className = "ok"; d.lastChild.textContent = "signed by " + pf.signed.slice(0, 7) + "..." + pf.signed.slice(-4); }
    else if (pocket) {
      r = mk("div", "row"); ["tezos", "solana"].forEach(function (ch, i) { r.appendChild(btn("sign with " + ch, async function () { try { var x = Object.assign({}, c); delete x.w; x.sg = await W.sign({ chain: ch, use: "certificate", body: G.text(c) }); if (c.w) x.w = c.w; keep(G.clean(x)); } catch (e) { this.textContent = "couldn't sign"; } }, i)); }); d.appendChild(r);
    } else { var a = mk("a", "btn two", "make a pocket"); a.href = "/pocket/"; d.appendChild(a); }

    d = part("put it on a chain", "one copy, free. the office's minting desk makes them by hand on tezos. solana ones wait in line until that desk opens.");
    f = mk("form"); inp = field("tz1... or a solana address", "your tezos or solana address"); if (pocket) inp.value = pocket.tezos; var go = mk("button", "btn", "write the ticket"); go.type = "submit"; f.append(inp, go); d.appendChild(f);
    r = mk("div", "row"); r.style.marginTop = "10px";
    if (pocket) r.append(btn("use my solana pocket", function () { inp.value = pocket.solana; }, true));
    var ph = window.phantom && window.phantom.solana;
    if (ph && ph.isPhantom) r.append(btn("use phantom", async function () { try { inp.value = (await ph.connect()).publicKey.toString(); } catch (e) { this.textContent = "phantom said no"; } }, true));
    if (r.children.length) d.appendChild(r);
    var out = mk("div"); d.appendChild(out);
    f.addEventListener("submit", function (e) {
      e.preventDefault(); clear(out); var t = G.ticket(c, inp.value, G.certLink(c, BASE));
      if (!t) { out.appendChild(mk("p", "", "that isn't a tezos or solana address.")); return; }
      out.append(mk("pre", "ticket", t), mk("p", "", "this is public once you post it: your address and the seven days."));
      var rr = mk("div", "row"), l = mk("a", "btn two", "open the mint queue"); l.href = "https://pointcast.xyz/loom?to=%23mint-queue"; l.target = "_blank"; l.rel = "noopener";
      rr.append(btn("copy the ticket", async function () { this.textContent = await copy(t, "") ? "copied" : "select the text above and copy it"; }), l); out.appendChild(rr);
    });
  }
  async function link(b, url) { if (await copy(url, "")) b.textContent = "copied. send it to someone."; else { var p = mk("pre", "ticket", url); b.parentNode.after(p); } }
  function png(c, pf) {
    var im = new Image(); im.onload = function () {
      var k = document.createElement("canvas"); k.width = 1200; k.height = 1500; k.getContext("2d").drawImage(im, 0, 0, 1200, 1500);
      k.toBlob(function (b) { var a = mk("a"); a.href = URL.createObjectURL(b); a.download = "greenhouse-" + G.serial(c) + ".png"; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }, "image/png");
    }; im.src = C.uri(C.svg(c, pf));
  }

  function arrive() {
    if (!incoming) return;
    if (incoming.did) { hint = incoming.did; if (st.now && !doneToday()) setTimeout(function () { var h = document.querySelector(".deed.hint"); if (h) h.scrollIntoView({ block: "center" }); }, 60); }
    if (incoming.cert) {
      var c = incoming.cert, own = st.shelf.find(function (x) { return x.s === c.s && x.k === c.k && G.text(x) === G.text(c); });
      /* your own certificate coming home countersigned */
      if (own && c.w && !own.w) { own = G.clean(Object.assign({}, own, { w: c.w })); st.shelf = st.shelf.map(function (x) { return x.s === own.s && x.k === own.k ? own : x; }); save(); }
      viewing = own || c;
    }
  }
  window.addEventListener("hashchange", function () { incoming = G.read(location.hash); viewing = null; arrive(); draw(); });
  document.addEventListener("visibilitychange", function () { if (!document.hidden) { sky(); if (st.now && !viewing) draw(); } });

  sky(); arrive(); drawKinds(); draw();
  if (viewing) $("cert").scrollIntoView({ block: "start" });
  /* guest species: add a file, then its name to species/guests.json */
  fetch("species/guests.json").then(function (r) { return r.json(); }).then(function (g) {
    g.guests.filter(function (n) { return /^[a-z]{2,12}$/.test(n); }).forEach(function (n) {
      var s = document.createElement("script"); s.src = "species/" + n + ".js"; s.onload = function () { if (SP[n]) { drawKinds(); draw(); } }; document.head.appendChild(s);
    });
  }).catch(function () {});
})();
