(function () {
  "use strict";
  var coins = window.OfficeCertificates, $ = function (i) { return document.getElementById(i); };
  document.querySelectorAll("[data-copy]").forEach(function (b) { b.addEventListener("click", function () { var done = function (t) { b.textContent = t; setTimeout(function () { b.textContent = "copy address"; }, 1800); }; if (!navigator.clipboard) return done("select and copy it"); navigator.clipboard.writeText(b.dataset.copy).then(function () { done("copied"); }, function () { done("select and copy it"); }); }); });
  $("check").addEventListener("submit", function (e) {
    e.preventDefault(); var a = $("addr").value.trim(), hit = coins.find(function (c) { return c.mint === a; });
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a)) { $("verdict").textContent = "that does not look like a Solana address."; $("drawn").innerHTML = ""; return; }
    $("verdict").textContent = hit ? "yes. this is " + hit.name + ", from this office." : "this is not one of the five. here is what its engraving looks like.";
    $("drawn").innerHTML = window.OfficeCertificate.svg(hit || { no: "none", name: "Not ours", line: "or not one of these five, anyway.", mint: a, made: "unknown", supply: "", ink: "#3a3f4b", tint: "#c3c8d1", paper: "#f4f5f7" });
  });
})();
