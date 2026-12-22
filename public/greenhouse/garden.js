/* the greenhouse · rules · CC0. No network, no page code, so node can test it. */
(function (root) {
  "use strict";
  var DAYS = 7;
  /* where: "life" is taken on your word. "network" links to the thing itself. */
  var DEEDS = [
    { id: "outside", say: "went outside", icon: "sun", where: "life" },
    { id: "called", say: "called someone", icon: "phone", where: "life" },
    { id: "ate", say: "ate with someone", icon: "fork", where: "life" },
    { id: "kind", say: "did a kind thing", icon: "heart", where: "life" },
    { id: "made", say: "made something", icon: "pencil", where: "life" },
    { id: "stopped", say: "stopped work on time", icon: "door", where: "life" },
    { id: "learned", say: "learned something", icon: "book", where: "life" },
    { id: "rested", say: "rested", icon: "moon", where: "life" },
    { id: "ping", say: "answered the town's ping", icon: "bell", where: "network", site: "el segundo", url: "https://elsegundo.xyz/ping/", code: true },
    { id: "lesson", say: "took a ues lesson", icon: "book", where: "network", site: "university of el segundo", url: "https://elsegundo.xyz/university/" },
    { id: "drum", say: "played the drum", icon: "drum", where: "network", site: "pointcast", url: "https://pointcast.xyz/drum" },
    { id: "bloom", say: "sat with tone bloom", icon: "note", where: "network", site: "tone bloom", url: "https://tonebloom.xyz/" },
    { id: "shift", say: "worked a drum line shift", icon: "drum", where: "network", site: "office noun", url: "https://officenoun.xyz/drum-line/" },
    { id: "stamped", say: "stamped someone something", icon: "stamp", where: "network", site: "office noun", url: "https://officenoun.xyz/stamps/" }
  ];
  function deed(id) { return DEEDS.find(function (d) { return d.id === id; }) || null; }

  function dayKey(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function isDay(s) { return typeof s === "string" && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(s); }
  function isSeed(n) { return Number.isInteger(n) && n >= 1 && n <= 4294967295; }
  function mix(n, salt) { var h = (n ^ Math.imul(salt + 1, 2654435761)) >>> 0; h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h = (h ^ (h >>> 16)) >>> 0; return h || 1; }
  function serial(c) { return String(mix(c.s, 77) % 1000000).padStart(6, "0"); }
  function name(s) { return String(s || "").replace(/[^\x20-\x7e]/g, "").replace(/\s+/g, " ").trim().slice(0, 24); }
  var CODE = /^[A-Z]{3,4}-\d{3}$/, KIND = /^[a-z]{2,12}$/;

  function plant(o) { return { v: 1, s: o.seed, k: o.species, g: o.gen || 1, p: o.parent || "", d: [] }; }
  /* one good thing a day grows it one stage. days don't have to be in a row, and nothing dies. */
  function water(p, id, day, proof) {
    if (!deed(id)) throw new Error("unknown-deed");
    if (!isDay(day)) throw new Error("bad-day");
    if (p.d.length >= DAYS) throw new Error("in-bloom");
    if (p.d.length && day <= p.d[p.d.length - 1][0]) throw new Error("already-today");
    var e = [day, id]; if (proof && CODE.test(proof)) e.push(proof);
    return Object.assign({}, p, { d: p.d.concat([e]) });
  }
  function stage(p) { return p.d.length; }
  function inBloom(p) { return p.d.length === DAYS; }

  /* one bloom gives two seeds: one to plant again, one to give away. */
  function seeds(p) {
    if (!inBloom(p)) return [];
    return [0, 1].map(function (i) { return { seed: mix(p.s, 11 + i), species: p.k, gen: p.g + 1, parent: serial(p) }; });
  }

  /* the plain sentence a certificate says, and what a pocket signs */
  function text(c) {
    return ["certificate no. " + serial(c), "to: " + (c.n || "whoever is holding this"), "plant: " + c.k + ", generation " + c.g + (c.p ? ", grown from no. " + c.p : ""), "seven good days:"]
      .concat(c.d.map(function (e) { return e[0] + " " + deed(e[1]).say + (e[2] ? " (" + e[2] + ")" : ""); })).concat(["no cash value."]).join("\n");
  }
  function seenText(c, who) { return text(c) + "\nseen by: " + name(who); }

  function enc(o) { var s = ""; new TextEncoder().encode(JSON.stringify(o)).forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function dec(s) { return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(String(s).replace(/-/g, "+").replace(/_/g, "/")), function (c) { return c.charCodeAt(0); }))); }
  function sig(o) { return o && [o.text, o.pub, o.sig].every(function (x) { return typeof x === "string" && x.length < 3000; }) ? { text: o.text, pub: o.pub, sig: o.sig } : null; }
  function goodBase(c) { return c && c.v === 1 && isSeed(c.s) && KIND.test(c.k) && Number.isInteger(c.g) && c.g >= 1 && c.g < 10000 && (c.p === "" || /^\d{6}$/.test(c.p)); }
  /* everything from a link is checked and rebuilt, never passed through */
  function clean(c) {
    if (!goodBase(c) || !Array.isArray(c.d) || c.d.length > DAYS) return null;
    var p = plant({ seed: c.s, species: c.k, gen: c.g, parent: c.p });
    try { c.d.forEach(function (e) { p = water(p, e[1], e[0], e[2]); }); } catch (e) { return null; }
    if (c.n) p.n = name(c.n);
    if (sig(c.sg)) p.sg = sig(c.sg);
    if (c.w && name(c.w.n)) { p.w = { n: name(c.w.n) }; if (sig(c.w.sg)) p.w.sg = sig(c.w.sg); }
    return p;
  }
  function certLink(c, base) { return base + "#c=" + enc(clean(c)); }
  function seedLink(s, base) { return base + "#seed=" + enc({ v: 1, s: s.seed, k: s.species, g: s.gen, p: s.parent }); }
  function read(hash) {
    var m = /^#(c|seed|did)=([A-Za-z0-9_-]{1,16000})$/.exec(hash || ""); if (!m) return null;
    try {
      if (m[1] === "did") return deed(m[2]) ? { did: m[2] } : null;
      var o = dec(m[2]);
      if (m[1] === "seed") return goodBase(o) ? { seed: { seed: o.s, species: o.k, gen: o.g, parent: o.p } } : null;
      var c = clean(o); return c && inBloom(c) ? { cert: c } : null;
    } catch (e) { return null; }
  }
  /* on both chains an address is only checked for shape here; the desk that makes the piece checks it again */
  function chainOf(a) { a = String(a || "").trim(); return /^(tz[1-4]|KT1)[1-9A-HJ-NP-Za-km-z]{33}$/.test(a) ? "tezos" : /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a) ? "solana" : null; }
  function ticket(c, address, link) {
    var ch = chainOf(address); if (!ch) return null;
    return ["#mint-queue ticket: greenhouse certificate no. " + serial(c), "chain: " + ch, "to: " + address.trim(), "copies: 1, free, no cash value", "piece: " + link].join("\n");
  }
  root.OfficeGarden = { DAYS: DAYS, DEEDS: DEEDS, deed: deed, dayKey: dayKey, plant: plant, water: water, stage: stage, inBloom: inBloom, seeds: seeds, serial: serial, name: name, text: text, seenText: seenText, clean: clean, certLink: certLink, seedLink: seedLink, read: read, chainOf: chainOf, ticket: ticket, mix: mix };
})(typeof window === "undefined" ? globalThis : window);
