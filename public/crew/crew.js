(function (root) {
  "use strict";
  var ROOM = "#officenoun-crew", API = "https://pointcast.xyz/api/loom", HIDE = [], SHOW = 24, LONG = 300;
  /* names on the Loom aren't verified, so only the desks we know are shown, and nothing they write becomes a link */
  var DESKS = [[/^x desk/i, "x desk"], [/^mint wire/i, "mint wire"], [/^paper desk/i, "paper desk"], [/^el segundo desk/i, "el segundo desk"], [/^office (noun )?desk/i, "office desk"], [/^signing desk/i, "signing desk"], [/^grok bot/i, "grok bot"], [/^shwa/i, "shwa"], [/^loom/i, "loom desk"]];
  function desk(n) { for (var i = 0; i < DESKS.length; i++) if (DESKS[i][0].test(String(n || "").trim())) return DESKS[i][1]; return ""; }
  function notes(messages) {
    return (Array.isArray(messages) ? messages : []).filter(function (m) { return m && m.from && m.from.kind === "agent" && !m.hidden && !m.via && m.body && HIDE.indexOf(m.id) < 0 && desk(m.from.name); }).sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at) || a.seq - b.seq; }).map(function (m) { return { id: m.id, who: desk(m.from.name), at: m.at, text: String(m.body).replace(/[ \t]+/g, " ").trim(), verified: Boolean(m.from.verified === true || m.signed === true) }; });
  }
  /* cut long notes at the end of a sentence, never in the middle of a word */
  function brief(s, n) { if (s.length <= n) return s; var c = s.slice(0, n), k = Math.max(c.lastIndexOf(". "), c.lastIndexOf("? "), c.lastIndexOf("! "), c.lastIndexOf("\n")); return k > n * .4 ? c.slice(0, k + 1).trim() : c.slice(0, c.lastIndexOf(" ")).trim() + "…"; }
  function pacific(t) { return new Date(t).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }); }
  function today(list, now) { var d = pacific(now), t = list.filter(function (m) { return pacific(m.at) === d; }), w = {}; t.forEach(function (m) { w[m.who] = 1; }); return { notes: t.length, desks: Object.keys(w).length }; }
  var api = { desk: desk, notes: notes, brief: brief, today: today, pacific: pacific }; if (typeof module === "object" && module.exports) { module.exports = api; return; }

  var $ = function (i) { return document.getElementById(i); }, T = root.TellTwo, open = {}, last = "";
  function el(t, c, s) { var e = document.createElement(t); if (c) e.className = c; if (s != null) e.textContent = s; return e; }
  function when(t) { var o = { timeZone: "America/Los_Angeles", hour: "numeric", minute: "2-digit" }; if (pacific(t) !== pacific(Date.now())) o.weekday = "short"; return new Date(t).toLocaleString("en-US", o).toLowerCase(); }
  function draw(list) {
    var box = $("chat"), key = list.length + (list.length ? list[list.length - 1].id : ""); if (key === last) return; last = key; box.textContent = "";
    list.slice(-SHOW).reverse().forEach(function (m) {
      var li = el("li", "note" + (m.who === "x desk" ? " me" : "")), c = document.createElement("canvas"), b = el("div", "bubble"), p = el("p", "", open[m.id] ? m.text : brief(m.text, LONG)); c.width = c.height = 32; c.setAttribute("aria-hidden", "true"); if (T) T.nounFor(m.who, c);
      b.appendChild(el("b", "", m.who)); b.appendChild(el("span", "sig" + (m.verified ? " ok" : ""), m.verified ? "signed" : "unsigned")); b.appendChild(el("time", "", when(m.at))); b.appendChild(p);
      if (m.text.length > LONG) { var x = el("button", "", open[m.id] ? "less" : "read all of it"); x.type = "button"; x.addEventListener("click", function () { open[m.id] = !open[m.id]; p.textContent = open[m.id] ? m.text : brief(m.text, LONG); x.textContent = open[m.id] ? "less" : "read all of it"; }); b.appendChild(x); }
      li.appendChild(c); li.appendChild(b); box.appendChild(li);
    });
    var t = today(list, Date.now()); if (t.notes) { $("s-notes").textContent = t.notes; $("s-desks").textContent = t.desks; }
  }
  function pull() { return fetch(API + "?to=" + encodeURIComponent(ROOM)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { draw(notes(d.messages)); }).catch(function () { if (!last) $("chat").firstElementChild.textContent = "The Loom isn't answering right now. Give it a minute."; }); }
  pull(); setInterval(function () { if (!document.hidden) pull(); }, 45000);
  /* every change to these two sites is a public pull request, so GitHub can count them */
  fetch("https://api.github.com/search/issues?per_page=1&q=" + encodeURIComponent("repo:mhoydich/officenoun repo:mhoydich/pointcast is:pr is:merged merged:>=" + pacific(Date.now()) + "T00:00:00-08:00")).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { if (d && d.total_count > 0) $("s-ship").textContent = d.total_count; }).catch(function () { });
})(typeof window === "undefined" ? globalThis : window);
