/* Live demo controller for /kit/passport/. Safe DOM only, no inline scripts. CC0. */
(function () {
  "use strict";
  function boot() {
    var P = window.TownPassport;
    if (!P) return;
    var out = document.getElementById("passport-json");
    var form = document.getElementById("name-form");
    var input = document.getElementById("name-in");
    var passkeyBtn = document.getElementById("passkey-btn");

    function show(snap) {
      if (out) out.textContent = JSON.stringify(snap, null, 2);
      if (input && !input.value && snap && snap.name) input.value = snap.name;
    }

    P.onChange(show);
    show(P.get());

    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var name = input ? input.value.trim() : "";
        if (!name) return;
        P.saveName(name).then(show).catch(function () {});
      });
    }

    if (passkeyBtn) {
      P.canPasskey().then(function (ok) {
        if (!ok) return;
        passkeyBtn.hidden = false;
        passkeyBtn.addEventListener("click", function () {
          P.restorePasskey().then(show).catch(function () {});
        });
      });
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
