/* clubs · rules · CC0. A club is a public Loom room. Everything that counts in it is a sentence
   signed by a pocket, so this file can rebuild the club from the room and anybody can check it.
   No network and no page code in here. */
(function (root) {
  "use strict";
  var LIST = "#clubs", SEEN_BY = 2, DAYS = 7, DAY = 864e5, TAG = "pocket:";
  var SLUG = /^[a-z0-9][a-z0-9-]{1,22}[a-z0-9]$/, ADDR = /^tz1[1-9A-HJ-NP-Za-km-z]{33}$/, ID = /^m_[a-z0-9]{6,20}$/;
  function plain(s, n) { return String(s || "").replace(/[^\x20-\x7e]/g, "").replace(/\s+/g, " ").trim().slice(0, n); }
  function slugOf(name) { var s = plain(name, 60).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24).replace(/^-+|-+$/g, ""); return SLUG.test(s) ? s : null; }
  function room(slug) { return "#club-" + slug; }
  function httpsUrl(s) { try { var u = new URL(String(s).trim()); return u.protocol === "https:" && !u.username && !u.password && u.href.length <= 400 && /^[\x21-\x7e]+$/.test(u.href) ? u.href : null; } catch (e) { return null; } }

  function xPost(s) { var m = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{5,25})$/.exec(String(s)); return m && { handle: m[1], id: m[2] }; }
  /* sentences. each names its club, so a note from one club can't be replayed in another. */
  var FIELDS = {
    found: { name: function (v) { return !!v && plain(v, 40) === v; }, about: function (v) { return !!v && plain(v, 120) === v; }, door: function (v) { return v === "open" || v === "list"; }, by: person },
    join: { by: person }, admit: { who: function (v) { return ADDR.test(v); } }, leave: {},
    made: { url: function (v) { return httpsUrl(v) === v; }, what: function (v) { return !!v && plain(v, 80) === v; } },
    x: { handle: function (v) { return /^[A-Za-z0-9_]{1,15}$/.test(v); }, post: function (v) { return !!xPost(v); } },
    seen: { it: id }, motion: { ask: function (v) { return !!v && plain(v, 160) === v; } },
    vote: { on: id, say: function (v) { return v === "yes" || v === "no"; } }
  };
  function person(v) { return !!v && plain(v, 24) === v; }
  function id(v) { return ID.test(v); }
  function write(act, club, o) {
    var f = FIELDS[act]; if (!f || !SLUG.test(club)) throw new Error("bad-act");
    return ["club: " + club, "do: " + act].concat(Object.keys(f).map(function (k) { if (!f[k](o[k])) throw new Error("bad-" + k); return k + ": " + o[k]; })).join("\n");
  }
  function readBody(text, club) {
    var lines = String(text).split("\n"), m = /^do: ([a-z]+)$/.exec(lines[1] || ""), f = m && FIELDS[m[1]], o = {}, keys, i, p;
    if (lines[0] !== "club: " + club || !f) return null;
    keys = Object.keys(f); if (lines.length !== keys.length + 2) return null;
    for (i = 0; i < keys.length; i++) { p = keys[i] + ": "; if (lines[i + 2].indexOf(p) !== 0) return null; o[keys[i]] = lines[i + 2].slice(p.length); if (!f[keys[i]](o[keys[i]])) return null; }
    o.act = m[1]; return o;
  }
  function pack(s) { return btoa(JSON.stringify([s.text, s.pub, s.sig])).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  /* a readable line for the room, then the signed note */
  function note(line, s) { return line + "\n\n" + TAG + pack(s); }
  function unnote(body) {
    var m = /\n\npocket:([A-Za-z0-9_-]{100,2400})\s*$/.exec(String(body || "")); if (!m) return null;
    try { var a = JSON.parse(atob(m[1].replace(/-/g, "+").replace(/_/g, "/"))); return Array.isArray(a) && a.length === 3 ? { text: a[0], pub: a[1], sig: a[2] } : null; } catch (e) { return null; }
  }

  /* room messages in, club out. verify is OfficePocket.verify. */
  async function build(slug, messages, verify, site, now) {
    var c = { slug: slug, name: null, about: "", door: "open", members: {}, asking: {}, blooms: [], made: [], motions: [], skipped: 0 }, used = {}, list = messages.slice().sort(function (a, b) { return a.seq - b.seq; });
    for (var i = 0; i < list.length; i++) {
      var msg = list[i], s = unnote(msg.body), p, at = Date.parse(msg.at), o, me, x;
      if (!s || msg.hidden) continue;
      p = await verify(s, { site: site });
      /* signed within a day of being posted, and counted once */
      if (!p || p.chain !== "tezos" || used[p.nonce] || Math.abs(at - Date.parse(p.at)) > (p.use === "certificate" ? Infinity : DAY)) { c.skipped++; continue; }
      used[p.nonce] = 1; me = c.members[p.address];
      if (p.use === "certificate") {
        x = /^certificate no\. (\d{6})\nto: .*\nplant: ([a-z]{2,12}), generation (\d{1,4})(?:, grown from no\. (\d{6}))?\nseven good days:\n((?:20\d\d-\d\d-\d\d .+\n){7})no cash value\.$/.exec(p.body);
        if (!x || !me || c.blooms.some(function (b) { return b.no === x[1]; })) { c.skipped++; continue; }
        c.blooms.push({ no: x[1], plant: x[2], gen: +x[3], from: x[4] || null, by: p.address, at: at }); me.blooms++; continue;
      }
      o = p.use === "club" ? readBody(p.body, slug) : null;
      if (!o) { c.skipped++; continue; }
      if (o.act === "found") { if (c.name) { c.skipped++; continue; } c.name = o.name; c.about = o.about; c.door = o.door; c.since = at; add(p.address, o.by, at); continue; }
      if (!c.name) { c.skipped++; continue; }
      if (o.act === "join") { if (me) continue; if (c.door === "open") add(p.address, o.by, at); else c.asking[p.address] = { name: o.by, at: at }; continue; }
      if (!me) { c.skipped++; continue; }
      if (o.act === "admit") { x = c.asking[o.who]; if (x) { delete c.asking[o.who]; add(o.who, x.name, at, p.address); } }
      /* a claim only. the page asks pointcast whether that post, by that handle, holds this address */
      else if (o.act === "x") me.x = { handle: o.handle, post: o.post };
      else if (o.act === "leave") delete c.members[p.address];
      else if (o.act === "made") c.made.push({ id: msg.id, url: o.url, what: o.what, by: p.address, at: at, seen: [] });
      else if (o.act === "seen") { x = find(c.made, o.it); if (x && x.by !== p.address && x.seen.indexOf(p.address) < 0) { x.seen.push(p.address); if (x.seen.length === SEEN_BY && c.members[x.by]) c.members[x.by].patches++; } }
      else if (o.act === "motion") c.motions.push({ id: msg.id, ask: o.ask, by: p.address, at: at, ends: at + DAYS * DAY, roll: Object.keys(c.members), votes: {} });
      else if (o.act === "vote") { x = find(c.motions, o.on); if (x && at < x.ends && x.roll.indexOf(p.address) >= 0) x.votes[p.address] = o.say; }
    }
    c.motions.forEach(function (m) { m.yes = count(m.votes, "yes"); m.no = count(m.votes, "no"); m.state = now < m.ends ? "open" : m.yes > m.no && (m.yes + m.no) * 2 >= m.roll.length ? "passed" : "didn't pass"; });
    c.size = Object.keys(c.members).length;
    /* seeds that went from one member to another inside the club */
    c.passed = c.blooms.filter(function (b) { var q = b.from && c.blooms.find(function (y) { return y.no === b.from; }); return q && q.by !== b.by; }).length;
    return c;
    function add(a, name, at, via) { c.members[a] = { name: name, at: at, via: via || null, blooms: 0, patches: 0 }; }
  }
  function find(a, i) { return a.find(function (x) { return x.id === i; }); }
  function count(v, w) { return Object.keys(v).filter(function (k) { return v[k] === w; }).length; }
  /* most blooms, then most seeds passed on, then the older club. nothing on it can be bought. */
  function rank(clubs) { return clubs.slice().sort(function (a, b) { return b.blooms.length - a.blooms.length || b.passed - a.passed || a.since - b.since; }); }
  root.OfficeClub = { LIST: LIST, SEEN_BY: SEEN_BY, DAYS: DAYS, slugOf: slugOf, room: room, write: write, note: note, unnote: unnote, build: build, rank: rank, httpsUrl: httpsUrl, xPost: xPost, plain: plain, isSlug: function (s) { return SLUG.test(s); } };
})(typeof window === "undefined" ? globalThis : window);
