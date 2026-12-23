(function (root) {
  "use strict";
  var CA = "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu";
  /* the pool that holds the most SOL is the one people mean */
  function pool(d) { var p = ((d && d.pairs) || []).filter(function (x) { return x && x.quoteToken && x.quoteToken.symbol === "SOL" && x.liquidity && x.liquidity.quote > 0; }).sort(function (a, b) { return b.liquidity.quote - a.liquidity.quote; })[0]; if (!p) return null; var usd = +p.priceUsd / +p.priceNative * p.liquidity.quote; return { sol: Math.round(p.liquidity.quote), usd: isFinite(usd) ? Math.round(usd / 100) * 100 : 0 }; }
  function holders(d) { var t = (Array.isArray(d) ? d : []).filter(function (x) { return x && x.id === CA; })[0]; return t && t.holderCount > 0 ? t.holderCount : 0; }
  function tally(n) { return n === 24 ? "That's all 24. Nothing was locked." : n + " of 24 open."; }
  var api = { pool: pool, holders: holders, tally: tally }; if (typeof module === "object" && module.exports) { module.exports = api; return; }

  document.documentElement.classList.add("js");
  var $ = function (i) { return document.getElementById(i); }, boxes = [].slice.call(document.querySelectorAll(".box")), slips = [].slice.call(document.querySelectorAll("#slips li")), money = function (n) { return n.toLocaleString("en-US"); };
  function count() { var n = document.querySelectorAll(".box.open").length; $("count").textContent = n ? tally(n) : "Pick a box."; $("all").textContent = n === 24 ? "close them again" : "open all of them"; }
  function look(i) { boxes.forEach(function (b, k) { b.classList.toggle("now", k === i); }); slips.forEach(function (s, k) { s.classList.toggle("on", k === i); }); }
  function open(i) { boxes[i].classList.add("open"); boxes[i].setAttribute("aria-expanded", "true"); boxes[i].querySelector(".sr").textContent = "box " + (i + 1) + ", " + slips[i].querySelector("h3").textContent; }
  boxes.forEach(function (b, i) { b.addEventListener("click", function () { open(i); look(i); count(); }); });
  $("all").addEventListener("click", function () { if (document.querySelectorAll(".box.open").length === 24) { boxes.forEach(function (b, i) { b.classList.remove("open"); b.setAttribute("aria-expanded", "false"); b.querySelector(".sr").textContent = "box " + (i + 1); }); look(-1); return count(); } boxes.forEach(function (b, i) { setTimeout(function () { open(i); if (i === 23) count(); }, i * 45); }); });
  function live(k) { return slips.filter(function (s) { return s.getAttribute("data-live") === k; })[0]; }
  if (root.fetch) {
    fetch("https://api.dexscreener.com/latest/dex/tokens/" + CA).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { var p = pool(d), s = live("pool"); if (!p) return; s.querySelector("h3").textContent = "the pool: " + money(p.sol) + " SOL"; if (p.usd) s.querySelector("p").textContent = "About $" + money(p.usd) + " right now. " + s.querySelector("p").textContent; }).catch(function () {});
    fetch("https://lite-api.jup.ag/tokens/v2/search?query=" + CA).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) { var n = holders(d), s = live("holders"); if (!n) return; s.querySelector("h3").textContent = "holders: " + money(n); var t = boxes[slips.indexOf(s)].querySelector("text"); if (t) { t.textContent = money(n); t.setAttribute("font-size", n > 999 ? 64 : 92); t.setAttribute("y", 130); } }).catch(function () {});
  }
})(typeof window === "undefined" ? globalThis : window);
