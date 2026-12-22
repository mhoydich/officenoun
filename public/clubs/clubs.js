/* the clubs page. Reads and writes public Loom rooms. Every note is signed by the visitor's own pocket after a click. */
(function () {
  "use strict";
  var C = window.OfficeClub, W = window.OfficePocket, G = window.OfficeGarden, SP = window.OfficeSpecies;
  var LOOM = "https://pointcast.xyz/api/loom", SITE = location.origin, $ = function (id) { return document.getElementById(id); };
  var pocket = null, turn = 0;
  function mk(t, cls, text) { var e = document.createElement(t); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function btn(text, fn, two) { var b = mk("button", "btn" + (two ? " two" : ""), text); b.type = "button"; b.addEventListener("click", function () { fn(b); }); return b; }
  function say(t) { $("msg").textContent = t; }
  function n(x, one, many) { return x + " " + (x === 1 ? one : many); }
  async function read(room) {
    var r = await fetch(LOOM + "?to=" + encodeURIComponent(room), { credentials: "omit" }); if (!r.ok) throw new Error("loom");
    var j = await r.json(); return Array.isArray(j.messages) ? j.messages : [];
  }
  function load(slug) { return read(C.room(slug)).then(function (m) { return C.build(slug, m, W.verify, SITE, Date.now()); }); }
  async function post(room, who, body) {
    var r = await fetch(LOOM, { method: "POST", credentials: "omit", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "append", to: room, from: { name: who, kind: "human" }, kind: "note", body: body }) });
    var j = await r.json().catch(function () { return {}; });
    if (r.status === 429) throw new Error("the loom is busy. give it ten minutes."); if (!r.ok || !j.ok) throw new Error("the loom didn't take it. nothing was changed."); return j;
  }
  async function act(slug, who, line, name, o) {
    var s = await W.sign({ chain: "tezos", use: "club", body: C.write(name, slug, o) });
    return post(C.room(slug), who, C.note(line, s));
  }
  function run(b, work, slug) {
    b.disabled = true; var was = b.textContent; b.textContent = "one moment...";
    work().then(function () { return slug ? open(slug) : null; }).catch(function (e) { b.disabled = false; b.textContent = was; var p = mk("p", "warn", /^bad-/.test(e.message) ? "that has something in it the club can't write down. plain letters and an https link work." : e.message === "no-pocket" ? "you need a pocket first." : e.message); if (b.parentNode.querySelector(".warn")) b.parentNode.querySelector(".warn").remove(); b.parentNode.appendChild(p); });
  }

  /* x. one public post holding the pocket's address, and the pocket signing the handle. no x sign-in. */
  var XKEY = "officenoun.x.v1";
  function myX() { try { var v = JSON.parse(localStorage.getItem(XKEY) || "null"); return v && pocket && v.address === pocket.tezos && C.xPost(v.post) ? v : null; } catch (e) { return null; } }
  async function proof(post, address) {
    var r = await fetch("https://pointcast.xyz/api/x-proof?post=" + encodeURIComponent(post) + "&address=" + encodeURIComponent(address), { credentials: "omit" }), j = await r.json().catch(function () { return {}; });
    if (!r.ok || !j.ok) throw new Error("couldn't reach x to check. try again in a minute."); return j;
  }
  function xText() { return "hello from the office. this pocket is mine: " + pocket.tezos + " officenoun.xyz/clubs"; }

  async function listing() {
    $("one").hidden = true; $("all").hidden = false; document.title = "Clubs · Office Noun"; var me = ++turn, ol = $("board"); ol.textContent = ""; say("reading the room...");
    try {
      var seen = {}, slugs = (await read(C.LIST)).map(function (m) { var x = /^new club: ([a-z0-9-]{3,24})\n/.exec(m.body || ""); return x && !m.hidden && C.isSlug(x[1]) ? x[1] : null; }).filter(function (s) { return s && !seen[s] && (seen[s] = 1); }).slice(-24);
      var got = await Promise.all(slugs.map(function (s) { return load(s).catch(function () { return null; }); })); if (me !== turn) return;
      got = C.rank(got.filter(function (c) { return c && c.name; })); say("");
      if (!got.length) { ol.appendChild(mk("li", "empty", "no clubs yet. the first one gets the top spot by showing up.")); return; }
      got.forEach(function (c) {
        var li = mk("li"), a = mk("a"), d = mk("div"); a.href = "#" + c.slug; d.append(mk("b", "", c.name), mk("small", "", c.about + ". " + n(c.size, "member", "members") + (c.door === "list" ? ", guest list" : "")));
        a.append(d, mk("span", "f", n(c.blooms.length, "bloom", "blooms"))); li.appendChild(a); ol.appendChild(li);
      });
    } catch (e) { if (me === turn) say("couldn't reach the loom. try again in a minute."); }
  }

  async function open(slug) {
    var me = ++turn, el = $("one"); $("all").hidden = true; el.hidden = false; if (!el.firstChild) el.appendChild(mk("p", "msg", "opening the door..."));
    var c; try { c = await load(slug); } catch (e) { if (me === turn) { el.textContent = ""; el.append(back(), mk("p", "msg", "couldn't reach the loom. try again in a minute.")); } return; }
    if (me !== turn) return; el.textContent = ""; el.appendChild(back());
    if (!c.name) { el.appendChild(mk("p", "msg", "there's no club here yet.")); return; }
    document.title = c.name + " · Clubs"; var mine = pocket && c.members[pocket.tezos], who = mine ? mine.name : "";
    el.append(mk("h1", "", c.name), mk("p", "lede", c.about));
    var bed = mk("div", "bed"); c.blooms.slice(-40).forEach(function (b) { var i = mk("img"); i.width = 240; i.height = 320; i.alt = "bloom no. " + b.no; i.src = "data:image/svg+xml," + encodeURIComponent((SP[b.plant] || SP.daisy).draw(7, +b.no + 1)); bed.appendChild(i); });
    if (!c.blooms.length) bed.appendChild(mk("p", "", "nothing in bloom yet. it takes seven days.")); el.appendChild(bed);
    el.appendChild(mk("p", "sub", n(c.blooms.length, "bloom", "blooms") + ", " + n(c.passed, "seed", "seeds") + " passed between members. " + (c.door === "list" ? "guest list." : "open door.")));

    if (!pocket) { var b0 = box("join", "you join with a pocket, a small wallet made in your browser. it's free."), a = mk("a", "btn", "make a pocket"); a.href = "/pocket/"; b0.appendChild(a); }
    else if (c.asking[pocket.tezos]) box("you've asked to join", "a member lets you in from this page. send one of them the link.");
    else if (!mine) form(c.door === "list" ? "ask to join" : "join", "your name and your pocket's address go on the public list.", [["your name", 24]], c.door === "list" ? "ask" : "join", function (v) { var nm = C.plain(v[0], 24); return act(slug, nm, nm + (c.door === "list" ? " would like to join." : " joined."), "join", { by: nm }); });
    else {
      var shelf = []; try { shelf = JSON.parse(localStorage.getItem("officenoun.greenhouse.v1") || "{}").shelf || []; } catch (e) { shelf = []; }
      shelf = (Array.isArray(shelf) ? shelf : []).map(G.clean).filter(function (x) { return x && G.inBloom(x) && !c.blooms.some(function (b) { return b.no === G.serial(x); }); });
      var bb = box("bring a bloom", shelf.length ? "it goes in the club's bed. its seven days are public." : "none to bring yet. grow one in the greenhouse."), row = mk("div", "row");
      shelf.slice(0, 6).forEach(function (x) { row.appendChild(btn("bring no. " + G.serial(x), function (b) { run(b, async function () { return post(C.room(slug), who, C.note(who + " brought bloom no. " + G.serial(x) + ".", await W.sign({ chain: "tezos", use: "certificate", body: G.text(x) }))); }, slug); })); });
      if (!shelf.length) { var ga = mk("a", "btn two", "to the greenhouse"); ga.href = "/greenhouse/"; row.appendChild(ga); } bb.appendChild(row);
      form("show something you made", "a link to a picture, a post, a page. two members seeing it makes a patch.", [["what is it", 80], ["https link", 400]], "show the club", function (v) { var u = C.httpsUrl(v[1]), w = C.plain(v[0], 80); return act(slug, who, who + " made something: " + w, "made", { url: u, what: w }); });
      var have = myX();
      if (!mine.x && have) box("wear @" + have.handle + " here", "you've linked it already. this shows it next to your name in this club.").appendChild(btn("show @" + have.handle, function (b) { run(b, function () { return act(slug, who, who + " is @" + have.handle + " on x.", "x", { handle: have.handle, post: have.post }); }, slug); }));
      else if (!mine.x) {
        var xd = box("link your x", "post one line that holds your pocket's address, then paste the post's link here. we never touch your account."), pr = mk("a", "btn", "write the post"); pr.href = "https://x.com/intent/post?text=" + encodeURIComponent(xText()); pr.target = "_blank"; pr.rel = "noopener noreferrer"; xd.appendChild(pr);
        var xf = mk("form"), xl = mk("label", "", "link to the post"), xi = mk("input"), xb = mk("button", "btn", "check it"); xi.required = true; xi.maxLength = 200; xi.autocomplete = "off"; xi.placeholder = "https://x.com/you/status/..."; xb.type = "submit"; xb.style.marginTop = "12px"; xl.appendChild(xi); xf.append(xl, xb); xd.appendChild(xf);
        xf.addEventListener("submit", function (e) { e.preventDefault(); run(xb, async function () {
          var m = /^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{5,25})/.exec(xi.value.trim()); if (!m) throw new Error("that isn't a link to an x post.");
          var j = await proof("https://x.com/" + m[1] + "/status/" + m[2], pocket.tezos); if (!j.proven) throw new Error(j.reason === "address-not-in-post" ? "that post doesn't hold this pocket's address." : j.reason === "different-author" ? "that post belongs to another handle." : "x says there's no public post there.");
          try { localStorage.setItem(XKEY, JSON.stringify({ address: pocket.tezos, handle: j.handle, post: j.post })); } catch (x) { /* it still works for this club */ }
          return act(slug, who, who + " is @" + j.handle + " on x.", "x", { handle: j.handle, post: j.post });
        }, slug); });
      }
      form("ask the club", "one vote each, open for seven days.", [["should we...", 160]], "put it to a vote", function (v) { var q = C.plain(v[0], 160); return act(slug, who, who + " asks: " + q, "motion", { ask: q }); });
    }
    if (mine) Object.keys(c.asking).forEach(function (k) { var x = c.asking[k], d = box(x.name + " would like to join", k.slice(0, 7) + "..." + k.slice(-4)); d.appendChild(btn("let them in", function (b) { run(b, function () { return act(slug, who, who + " let " + x.name + " in.", "admit", { who: k }); }, slug); })); });

    if (c.motions.length) el.appendChild(mk("h2", "", "votes"));
    c.motions.slice().reverse().slice(0, 12).forEach(function (m) {
      var d = mk("div", "box"), t = mk("div", "tally"); d.append(mk("div", "q", m.ask), mk("p", "", n(m.yes, "yes", "yes") + ", " + m.no + " no, of " + m.roll.length + ". " + (m.state === "open" ? "open until " + new Date(m.ends).toLocaleDateString() + "." : m.state + ".")));
      if (mine && m.state === "open" && m.roll.indexOf(pocket.tezos) >= 0) ["yes", "no"].forEach(function (s) { t.appendChild(btn(m.votes[pocket.tezos] === s ? "you said " + s : s, function (b) { run(b, function () { return act(slug, who, who + " voted.", "vote", { on: m.id, say: s }); }, slug); }, s === "no")); });
      d.appendChild(t); el.appendChild(d);
    });
    if (c.made.length) el.appendChild(mk("h2", "", "things we made"));
    c.made.slice().reverse().slice(0, 20).forEach(function (x) {
      var d = mk("div", "box"), a = mk("a", "q", x.what), t = mk("div", "tally"); a.href = x.url; a.target = "_blank"; a.rel = "noopener noreferrer nofollow ugc";
      d.append(a, mk("p", "", (c.members[x.by] ? c.members[x.by].name : "a former member") + ". " + new URL(x.url).hostname + ". " + (x.seen.length >= C.SEEN_BY ? "patch earned." : "seen by " + x.seen.length + " of " + C.SEEN_BY + ".")));
      if (mine && x.by !== pocket.tezos && x.seen.indexOf(pocket.tezos) < 0) t.appendChild(btn("i've seen it", function (b) { run(b, function () { return act(slug, who, who + " saw it.", "seen", { it: x.id }); }, slug); })); d.appendChild(t); el.appendChild(d);
    });
    el.appendChild(mk("h2", "", n(c.size, "member", "members"))); var ul = mk("ul", "people");
    Object.keys(c.members).sort(function (a, b) { return c.members[b].blooms - c.members[a].blooms || c.members[a].at - c.members[b].at; }).forEach(function (k) { var x = c.members[k], li = mk("li"); li.append(mk("b", "", x.name), mk("small", "", n(x.blooms, "bloom", "blooms") + ", " + n(x.patches, "patch", "patches") + (x.via && c.members[x.via] ? ". let in by " + c.members[x.via].name : ""))); ul.appendChild(li);
      if (x.x) proof(x.x.post, k).then(function (j) { if (!j.proven || j.handle.toLowerCase() !== x.x.handle.toLowerCase()) return; var a = mk("a", "", "@" + j.handle); a.href = j.post; a.target = "_blank"; a.rel = "noopener noreferrer"; li.appendChild(a); }).catch(function () {});
    }); el.appendChild(ul);
    var r = mk("div", "row"); r.append(btn("copy the club's link", function (b) { navigator.clipboard.writeText(SITE + "/clubs/#" + slug).then(function () { b.textContent = "copied"; }, function () { b.textContent = SITE + "/clubs/#" + slug; }); }));
    var l = mk("a", "btn two", "read the notes"); l.href = "https://pointcast.xyz/loom?to=" + encodeURIComponent(C.room(slug)); l.target = "_blank"; l.rel = "noopener"; r.appendChild(l);
    if (mine) r.appendChild(btn("leave", function (b) { if (b.dataset.sure) run(b, function () { return act(slug, who, who + " left.", "leave", {}); }, slug); else { b.dataset.sure = 1; b.textContent = "leave the club?"; } }, true)); el.appendChild(r);

    function box(h, p) { var d = mk("div", "box"); d.append(mk("div", "q", h), mk("p", "", p)); el.appendChild(d); return d; }
    function form(h, p, fields, go, work) {
      var d = box(h, p), f = mk("form"), ins = fields.map(function (x) { var l = mk("label", "", x[0]), i = mk("input"); i.maxLength = x[1]; i.required = true; i.autocomplete = "off"; l.appendChild(i); f.appendChild(l); return i; }), b = mk("button", "btn", go); b.type = "submit"; b.style.marginTop = "12px"; f.appendChild(b); d.appendChild(f);
      f.addEventListener("submit", function (e) { e.preventDefault(); run(b, function () { return Promise.resolve().then(function () { return work(ins.map(function (i) { return i.value; })); }); }, slug); });
    }
  }
  function back() { var a = mk("a", "back", "all clubs"); a.href = "#"; return a; }

  $("start").addEventListener("submit", function (e) {
    e.preventDefault(); var b = this.querySelector("button"), name = C.plain($("cname").value, 40), slug = C.slugOf(name), by = C.plain($("cby").value, 24), about = C.plain($("cabout").value, 120).replace(/\.+$/, ""), door = this.elements.door.value;
    run(b, async function () {
      if (!pocket) throw new Error("no-pocket"); if (!slug) throw new Error("the name needs three letters or more."); if ((await load(slug)).name) throw new Error("there's already a club with that name.");
      await act(slug, by, by + " started " + name + ".", "found", { name: name, about: about, door: door, by: by });
      await post(C.LIST, by, "new club: " + slug + "\n" + name + ". " + about + "."); location.hash = slug;
    });
  });
  function route() { var s = location.hash.slice(1); $("one").textContent = ""; if (C.isSlug(s)) open(s); else listing(); }
  window.addEventListener("hashchange", route);
  W.open().then(function (p) { pocket = p; route(); });
})();
