/* the pocket page. No network calls. */
(function () {
  "use strict";
  var W = window.OfficePocket, $ = function (id) { return document.getElementById(id); };
  var WHY = { "wrong-pass": "that passphrase doesn't open that file.", "not-a-backup": "that isn't a pocket backup.", "already-here": "there's already a pocket on this device. take it off first.", "pass-short": "the passphrase needs 12 characters or more." };
  function say(t) { $("msg").textContent = t; if (t) $("msg").scrollIntoView({ block: "nearest" }); }
  function why(e) { return WHY[e && e.message] || "that didn't work. nothing was changed."; }
  function down(name, text) { var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }
  function wipe() { ["p1", "p2", "p3"].forEach(function (i) { $(i).value = ""; }); }
  function busy(f, on) { f.querySelectorAll("button").forEach(function (b) { b.disabled = on; }); }
  async function draw() {
    var p = await W.open();
    $("make").hidden = !!p; $("have").hidden = $("gone").hidden = !p; $("restore").hidden = !!p;
    if (!p) return;
    $("tz").textContent = p.tezos; $("sol").textContent = p.solana;
    $("tzl").href = "https://tzkt.io/" + p.tezos; $("soll").href = "https://explorer.solana.com/address/" + p.solana;
  }
  $("makef").addEventListener("submit", async function (e) {
    e.preventDefault(); var f = this;
    if ($("p1").value !== $("p2").value) { say("the two passphrases don't match."); return; }
    busy(f, true); say("making it...");
    try { var r = await W.create($("p1").value); down("office-pocket-" + r.pocket.tezos.slice(0, 8) + ".json", r.backup); await draw(); say("made. the backup file just downloaded. put it somewhere you'll find it."); } catch (x) { say(why(x)); }
    wipe(); busy(f, false);
  });
  $("filef").addEventListener("submit", async function (e) {
    e.preventDefault(); var f = this, out = e.submitter && e.submitter.value === "takeout", file = $("file").files[0];
    if (!file || file.size > 10000) { say(WHY["not-a-backup"]); return; }
    busy(f, true); say("opening it...");
    try {
      var text = await file.text(), pass = $("p3").value;
      if (out) { down("office-pocket-SECRET-KEYS.json", JSON.stringify(await W.takeout(text, pass), null, 2)); say("both secret keys just downloaded, unlocked. import them, then delete the file."); }
      else { await W.restore(text, pass); await draw(); say("your pocket is on this device."); }
    } catch (x) { say(why(x)); }
    wipe(); busy(f, false);
  });
  var sure = false;
  $("forget").addEventListener("click", async function () {
    if (!sure) { sure = true; this.textContent = "do you have the backup file? press again to take it off"; return; }
    sure = false; this.textContent = "take it off this device"; await W.forget(); await draw(); say("it's off this device.");
  });
  document.querySelectorAll("[data-copy]").forEach(function (b) { b.addEventListener("click", async function () { try { await navigator.clipboard.writeText($(b.dataset.copy).textContent); b.textContent = "copied"; } catch (e) { b.textContent = "select it"; } setTimeout(function () { b.textContent = "copy"; }, 1800); }); });
  W.supported().then(function (ok) { if (ok) draw(); else { say("this browser can't make a pocket. a newer one can. the greenhouse works without it."); $("filef").closest("section").hidden = true; } });
})();
