(function (root) {
  "use strict";
  var ROOM = "#office-board", API = "https://pointcast.xyz/api/loom", HIDE = [], MIN = 6e4;
  function squash(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).trim() + "…" : s; }
  /* a row's status is only ever the clock: nothing here claims a post went out */
  function status(at, now) { var d = at - now; return d > 15 * MIN ? "on time" : d > 0 ? "boarding" : d > -15 * MIN ? "departing" : "departed"; }
  /* two that have gone, then what's next. when the timetable runs out, the last eight */
  function window8(rows, now) { var i = rows.findIndex(function (r) { return r.t > now; }); if (i < 0) i = rows.length; var s = Math.max(0, Math.min(i - 2, rows.length - 8)); return rows.slice(s, s + 8); }
  /* one line per thing somebody told us. a desk can carry one over from X: "From @name on X: the bell is too loud. https://x.com/..." */
  var FROM = /^\s*from\s+(@?[^\s:]{1,40})\s+on x:\s*([\s\S]+?)\s*(https:\/\/x\.com\/\S+)?\s*$/i, DONE = /^\s*(fixing|fixed|noted|no)\b[\s:,.]*([\s\S]*)$/i;
  function arrivals(messages) {
    var by = {}, out = [];
    (Array.isArray(messages) ? messages : []).filter(Boolean).sort(function (a, b) { return a.seq - b.seq; }).forEach(function (m) {
      if (!m || !m.from || m.hidden || m.via || !m.body || HIDE.indexOf(m.id) >= 0 || m.from.kind === "robot") return;
      if (m.parent) { var d = m.from.kind === "agent" && DONE.exec(m.body), p = by[m.parent]; if (d && p) { p.state = d[1].toLowerCase(); p.note = squash(d[2], 160); } return; }
      var f = m.from.kind === "agent" && FROM.exec(m.body), r = { id: m.id, name: squash(f ? f[1] : m.from.name, 40), text: squash(f ? f[2] : m.body, 180), at: m.at, state: "open", note: "", x: !!f, bot: m.from.kind === "agent" && !f };
      if (r.name && r.text) { by[m.id] = r; out.push(r); }
    });
    return out;
  }
  function doublings(cap, goal) { return cap > 0 ? Math.log(goal / cap) / Math.LN2 : NaN; }
  var api = { status: status, window8: window8, arrivals: arrivals, doublings: doublings, squash: squash }; if (typeof module === "object" && module.exports) { module.exports = api; return; }

  var $ = function (i) { return document.getElementById(i); }, T = root.TellTwo, still = matchMedia("(prefers-reduced-motion:reduce)").matches, rows = [], seen = {}, list = [], first = true;
  function el(t, c, s) { var e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }
  function clock(t) { return new Date(t).toLocaleTimeString("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" }).replace(/\s?[AP]M/i, ""); }
  function day(t) { var o = { timeZone: "America/Los_Angeles", weekday: "short" }, a = new Date(t).toLocaleDateString("en-US", o); return new Date(t).toLocaleDateString("en-US", { timeZone: "America/Los_Angeles" }) === new Date().toLocaleDateString("en-US", { timeZone: "America/Los_Angeles" }) ? "" : a.toLowerCase(); }
  /* the letters turn over one at a time, the way they do in a station */
  function flap(s, w) {
    var b = el("span", "flap"), txt = String(s), i; b.setAttribute("aria-hidden", "true"); while (txt.length < (w || 0)) txt += " ";
    for (i = 0; i < txt.length; i++) { var c = el("i", txt[i] === " " ? "gap" : "", txt[i] === " " ? "" : txt[i]); if (!still) c.style.animationDelay = (i * 34) + "ms"; b.appendChild(c); }
    return b;
  }
  function out() {
    var now = Date.now(), box = $("out"), w = window8(rows, now); box.textContent = "";
    w.forEach(function (r) {
      var li = el("li", "row " + status(r.t, now)), a = el("a"), d = day(r.t); a.href = r.href; a.appendChild(el("span", "sr", clock(r.t) + " " + d + ", " + r.kind + ": ")); var t = el("span", "when"); t.appendChild(flap(clock(r.t), 5)); if (d) t.appendChild(el("em", "", d)); a.appendChild(t);
      a.appendChild(el("span", "kind k-" + r.kind.replace(/\W/g, ""), r.kind)); a.appendChild(el("b", "", r.line)); a.appendChild(el("span", "st", status(r.t, now))); li.appendChild(a); box.appendChild(li);
    });
  }
  function come() {
    var box = $("in"), done = list.filter(function (r) { return r.state === "fixed"; }).length; box.textContent = "";
    if (!list.length) box.appendChild(el("li", "none", "Nothing yet. The first line is yours."));
    list.slice().reverse().slice(0, 14).forEach(function (r) {
      var li = el("li", "row in " + r.state), c = document.createElement("canvas"), t = el("span", "say"); c.width = c.height = 32; c.setAttribute("aria-hidden", "true"); if (T) T.nounFor(r.name, c);
      t.appendChild(el("em", "", r.name + (r.x ? ", on x" : r.bot ? ", a bot" : ""))); t.appendChild(el("b", "", r.text)); if (r.note) t.appendChild(el("span", "did", r.note)); li.appendChild(c); li.appendChild(t); li.appendChild(el("span", "st", r.state === "no" ? "not this one" : r.state)); box.appendChild(li);
    });
    $("n-in").textContent = list.length ? list.length + (list.length === 1 ? " line in" : " lines in") + (done ? ", " + done + " fixed" : "") : "";
  }
  function pull() {
    return fetch(API + "?to=" + encodeURIComponent(ROOM)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { list = arrivals(d.messages); come(); }).catch(function () { if (first) { $("in").textContent = ""; $("in").appendChild(el("li", "none", "The Loom isn't answering right now. Give it a minute.")); } }).then(function () { first = false; });
  }
  fetch("timetable.json").then(function (r) { return r.json(); }).then(function (d) { rows = d.rows.map(function (r) { return { t: Date.parse(r.at), kind: r.kind, line: r.line, href: r.href }; }).sort(function (a, b) { return a.t - b.t; }); out(); setInterval(out, MIN); }).catch(function () { });
  pull(); setInterval(function () { if (!document.hidden) pull(); }, 45000);

  var form = $("tell"), who = $("who"), what = $("what"), msg = $("msg"), me = $("me");
  function nobody() { var g = me.getContext("2d"); g.clearRect(0, 0, 32, 32); g.fillStyle = "#e9cf97"; g.fillRect(9, 8, 15, 13); g.fillRect(9, 21, 14, 11); }
  nobody();
  who.addEventListener("input", function () { var n = T.plain(who.value); if (!n) { nobody(); return; } T.nounFor(n, me, function () { return T.plain(who.value) === n; }); });
  form.addEventListener("submit", function (e) {
    e.preventDefault(); var name = squash(who.value, 40).replace(/^@+/, ""), text = squash(what.value, 180), b = $("send"); msg.textContent = "";
    if (!name) { msg.textContent = "What should we call you? A nickname is fine."; who.focus(); return; }
    if (text.length < 4) { msg.textContent = "One thing. It can be small."; what.focus(); return; }
    b.disabled = true; b.textContent = "sending";
    fetch(API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ to: ROOM, from: { name: name, kind: "human" }, kind: "note", body: text }) }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || j.ok === false) throw new Error(j.error === "rate_limited" ? "That's a lot at once. Try again in " + (j.retryAfterSec || 60) + " seconds." : "The Loom didn't take it. Try again in a minute."); return j; }); })
      .then(function (j) { list.push({ id: j.message.id, name: name, text: text, at: new Date().toISOString(), state: "open", note: "", x: false, bot: false }); come(); what.value = ""; msg.textContent = "It's on the board. Come back and see what happened to it."; $("arrivals").scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); })
      .catch(function (x) { msg.textContent = x.message === "Failed to fetch" ? "The Loom isn't answering. Try again in a minute." : x.message; }).then(function () { b.disabled = false; b.textContent = "put it on the board"; });
  });
  fetch("https://api.dexscreener.com/latest/dex/tokens/8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu").then(function (r) { return r.json(); }).then(function (d) {
    var p = (d.pairs || []).filter(function (x) { return x.chainId === "solana" && x.marketCap > 0; }).sort(function (a, b) { return (b.liquidity ? b.liquidity.usd : 0) - (a.liquidity ? a.liquidity.usd : 0); })[0]; if (!p) return;
    $("cap").textContent = "Right now it's about $" + (Math.round(p.marketCap / 100) * 100).toLocaleString("en-US") + ", so that's " + doublings(p.marketCap, 1e9).toFixed(1) + " doublings away.";
  }).catch(function () { });
})(typeof window === "undefined" ? globalThis : window);
