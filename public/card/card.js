(function (root) {
  "use strict";
  var OURS = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu", MONTH = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
  function tidy(s) { return String(s || "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, "").replace(/\s+/g, " ").trim(); }
  function isAddress(s) { return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s); }
  function day(iso) { var d = new Date(iso); return isNaN(d) ? "" : MONTH[d.getUTCMonth()] + " " + d.getUTCDate() + ", " + d.getUTCFullYear(); }
  function today() { var d = new Date(); return MONTH[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear(); }
  function amount(n) { if (!(n > 0)) return ""; var u = [[1e12, "trillion"], [1e9, "billion"], [1e6, "million"], [1e3, "thousand"]], i; for (i = 0; i < 4; i++) if (n >= u[i][0] * 0.9995) { var v = n / u[i][0]; return "about " + (v >= 100 ? Math.round(v) : Math.round(v * 10) / 10) + " " + u[i][1]; } return String(Math.round(n)); }
  /* what the chain says, in plain words. anything the lookup didn't give is said to be unknown, never guessed */
  function facts(t) {
    var a = t.audit || {}, made = day((t.firstPool || {}).createdAt), more = a.mintAuthorityDisabled === true ? "nobody can make more." : a.mintAuthorityDisabled === false ? "the maker can still make more." : "we couldn't tell if more can be made.";
    return { made: made ? made + (t.launchpad ? ", on " + tidy(t.launchpad).slice(0, 18) : "") : "we couldn't find a date.", supply: (amount(t.totalSupply) || "supply unknown") + ". " + more, warn: a.freezeAuthorityDisabled === false ? "the maker can freeze it." : "", holders: t.holderCount > 0 ? t.holderCount.toLocaleString("en-US") + " holders" : "" };
  }
  var api = { isAddress: isAddress, facts: facts, amount: amount, tidy: tidy, day: day }; if (typeof module === "object" && module.exports) { module.exports = api; return; }

  var $ = function (i) { return document.getElementById(i); }, T = root.TellTwo, W = 1200, H = 1500, M = 63, INK = "#13204d", RED = "#c92c12", PAPER = "#fbf8f0", TILE = ["#13204d", "#79d3bd", "#ffd994", "#ff5f3f", "#33488f", "#fff3d6", "#ff9fb0"], coin = null, seq = 0, crew = TILE.map(function () { var c = document.createElement("canvas"); c.width = c.height = 32; return c; }), SAY = ["what", "by", "us", "no", "l1", "w1", "l2", "w2", "l3", "w3", "l4", "w4"];
  function v(i) { return tidy($(i).value); }
  function font(g, w, s, f) { g.font = w + " " + s + "px " + (f || "Jost") + ", " + (f ? "ui-monospace, monospace" : "Futura, sans-serif"); }
  function put(g, t, x, y, w, size, weight, f) { do { font(g, weight, size, f); size -= 1; } while (g.measureText(t).width > w && size > 16); g.fillText(t, x, y); return size + 1; }
  function draw() {
    if (!coin) return; var c = $("card"), g = c.getContext("2d"), w = W - 2 * M, y, i, f = facts(coin), q = w / 7, tick = "$" + tidy(coin.symbol).replace(/^\$+/, "").slice(0, 16), rows, links;
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H); g.imageSmoothingEnabled = false; g.textBaseline = "alphabetic"; g.textAlign = "right"; g.fillStyle = RED; font(g, 700, 63); g.fillText("calling card", W - M, 122); g.textAlign = "left"; g.fillStyle = INK; put(g, tidy(coin.name).slice(0, 32) || tick, M, 122, w - 400, 75, 700); g.fillRect(M, 153, w, 9);
    put(g, tick, M - 3, 298, w, 150, 700); g.fillRect(M, 336, w, 74); g.fillStyle = "#ffb81f"; g.textAlign = "center"; put(g, coin.id, W / 2, 386, w - 30, 39, 600, "Plex"); g.textAlign = "left"; g.fillStyle = INK; put(g, v("what") || "they didn't say what it is.", M, 459, w, 43, 500);
    for (i = 0; i < 7; i++) { g.fillStyle = TILE[i]; g.fillRect(M + i * q, 489, i < 6 ? q - 7 : q, 192); g.drawImage(crew[i], Math.round(M + i * q + (q - 7 - 147) / 2), 534, 147, 147); } g.fillStyle = INK; g.fillRect(M, 681, w, 9);
    rows = [["made", f.made], ["supply", f.supply, /still make more/.test(f.supply)], f.warn ? ["careful", f.warn] : null, ["people", f.holders ? f.holders + " on " + today() : ""], ["by", v("by") || "they didn't say.", !v("by")], ["us", v("us") || "they didn't say what they hold.", !v("us")], ["beware", v("no") || "they didn't say.", !v("no")]].filter(function (r) { return r && r[1]; });
    y = 748; rows.forEach(function (r) { g.fillStyle = RED; font(g, 600, 28, "Plex"); g.fillText(r[0], M, y - 1); g.fillStyle = r[2] || r[0] === "careful" ? RED : INK; put(g, r[1], M + 164, y, w - 164, 34, r[2] || r[0] === "careful" ? 700 : 500); y += 50; });
    g.fillStyle = INK; g.fillRect(M, y - 18, w, 3); y += 40; links = [1, 2, 3, 4].map(function (n) { return [v("l" + n).replace(/^https?:\/\//i, "").replace(/\/$/, ""), v("w" + n)]; }).filter(function (l) { return l[0]; });
    if (!links.length) { g.fillStyle = RED; put(g, "they didn't say where to go.", M, y + 8, w, 40, 700); }
    links.forEach(function (l, n) { var X = M + (n % 2) * (w / 2 + 10), Y = y + Math.floor(n / 2) * 100; g.fillStyle = RED; put(g, l[0], X, Y + 8, w / 2 - 24, 41, 700); g.fillStyle = INK; if (l[1]) put(g, l[1], X, Y + 46, w / 2 - 24, 31, 500); });
    g.fillStyle = INK; g.fillRect(M, H - 122, w, 9); font(g, 700, 32); g.fillText("made at officenoun.xyz/card", M, H - 66); font(g, 500, 25); g.fillText("made, supply and people were looked up. the rest is what they typed, and nobody checked it.", M, H - 28);
  }
  function words() { var tick = "$" + tidy(coin.symbol).replace(/^\$+/, ""), l = [1, 2, 3, 4].map(function (n) { return [v("l" + n), v("w" + n)]; }).filter(function (x) { return x[0]; }); return "calling card: " + tidy(coin.name) + "\n\n" + tick + " " + coin.id + "\n\n" + l.map(function (x, n) { return (n + 1) + ". " + (x[1] ? x[1] + ": " : "") + x[0]; }).join("\n") + (l.length ? "\n\n" : "") + v("what") + " " + v("no"); }
  function ready(on) { $("save").disabled = $("copy").disabled = !on; $("card").hidden = !on; $("ours").hidden = on; }
  function look() {
    var a = v("ca"), me = ++seq, F = $("found"); coin = null; ready(false); if (!a) { F.textContent = "Nothing pasted yet, so you're looking at ours."; return; } if (a === OURS) { F.textContent = "That one's ours, and that's its card."; return; } if (!isAddress(a)) { F.textContent = "That doesn't look like a Solana address yet."; return; }
    F.textContent = "Looking it up."; fetch("https://lite-api.jup.ag/tokens/v2/search?query=" + encodeURIComponent(a)).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
      if (me !== seq) return; var t = (Array.isArray(d) ? d : []).filter(function (x) { return x && x.id === a; })[0]; if (!t) { F.textContent = "We couldn't find a coin at that address."; return; }
      coin = t; F.textContent = "Found it: " + tidy(t.name) + ". Now the parts only you know."; ready(true); Promise.all(crew.map(function (c, i) { return T.nounFor(a.slice(0, 8) + "-" + i, c, function () { return me === seq; }); }).concat([document.fonts.load("700 60px Jost"), document.fonts.load("500 40px Jost"), document.fonts.load("600 30px Plex")])).then(draw, draw);
    }).catch(function () { if (me === seq) F.textContent = "The lookup didn't answer. Try again in a minute."; });
  }
  $("form").addEventListener("submit", function (e) { e.preventDefault(); }); $("ca").addEventListener("input", look); SAY.forEach(function (i) { $(i).addEventListener("input", draw); });
  $("save").addEventListener("click", function () { $("card").toBlob(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = "calling-card.png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); $("said").textContent = "Saved as calling-card.png."; }); });
  $("copy").addEventListener("click", function () { var s = $("said"); if (!navigator.clipboard) { s.textContent = "This browser won't let us copy."; return; } navigator.clipboard.writeText(words()).then(function () { s.textContent = "Copied."; }, function () { s.textContent = "That didn't copy. Try again."; }); });
  if (v("ca")) look();
})(typeof window === "undefined" ? globalThis : window);
