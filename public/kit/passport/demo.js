/* Live demo controller for /kit/passport/. Safe DOM only, no inline scripts. CC0. */
(function () {
  "use strict";

  function makeCardPng(name, did) {
    var cv = document.createElement("canvas");
    cv.width = 480;
    cv.height = 270;
    var g = cv.getContext("2d");
    g.fillStyle = "#fbf8f0";
    g.fillRect(0, 0, cv.width, cv.height);
    g.strokeStyle = "#171717";
    g.lineWidth = 4;
    g.strokeRect(14, 14, cv.width - 28, cv.height - 28);
    g.fillStyle = "#171717";
    g.font = "700 28px system-ui, sans-serif";
    g.fillText(name || "visitor", 34, 82);
    g.font = "500 13px ui-monospace, monospace";
    g.fillText((did || "").slice(0, 44), 34, 120);
    g.fillText("office noun · keepsake key · cc0", 34, 224);
    return new Promise(function (resolve) {
      cv.toBlob(function (blob) {
        blob.arrayBuffer().then(function (buf) { resolve(new Uint8Array(buf)); });
      }, "image/png");
    });
  }

  function downloadBytes(name, bytes) {
    var url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));
    var a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  function boot() {
    var P = window.TownPassport;
    var K = window.TownKeepsake;
    var V = window.TownVouch;
    if (!P) return;

    var out = document.getElementById("passport-json");
    var form = document.getElementById("name-form");
    var input = document.getElementById("name-in");
    var passkeyBtn = document.getElementById("passkey-btn");
    var ksSave = document.getElementById("keepsake-save-form");
    var ksOpen = document.getElementById("keepsake-open-form");
    var ksMsg = document.getElementById("keepsake-msg");
    var vouchBtn = document.getElementById("vouch-btn");
    var vouchMsg = document.getElementById("vouch-msg");
    var knockBtn = document.getElementById("knock-btn");
    var knockLink = document.getElementById("knock-link");
    var knockMsg = document.getElementById("knock-msg");
    var localBadgeCache = null;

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

    if (ksSave && K) {
      ksSave.addEventListener("submit", async function (e) {
        e.preventDefault();
        var pass = document.getElementById("keepsake-pass").value;
        var snap = P.get();
        if (!snap.name) { ksMsg.textContent = "save a name above first so you have a badge."; return; }
        ksMsg.textContent = "sealing keepsake png...";
        try {
          if (!localBadgeCache) localBadgeCache = await P.makeBadge();
          var basePng = await makeCardPng(snap.name, localBadgeCache.address);
          var sealed = await K.embed(basePng, { name: snap.name, seed: localBadgeCache.seed, address: localBadgeCache.address }, pass);
          downloadBytes("town-keepsake-" + snap.name.replace(/\W+/g, "-") + ".png", sealed);
          ksMsg.textContent = "keepsake png downloaded. drop it below anytime to unlock.";
        } catch (err) {
          ksMsg.textContent = err && err.message === "pass-short" ? "passphrase needs 8 characters or more." : "couldn't seal keepsake.";
        }
        document.getElementById("keepsake-pass").value = "";
      });
    }

    if (ksOpen && K) {
      ksOpen.addEventListener("submit", async function (e) {
        e.preventDefault();
        var file = document.getElementById("keepsake-file").files[0];
        var pass = document.getElementById("keepsake-unlock").value;
        if (!file) { ksMsg.textContent = "choose a keepsake png first."; return; }
        ksMsg.textContent = "checking png locally...";
        try {
          var bytes = new Uint8Array(await file.arrayBuffer());
          var got = await K.extract(bytes, pass);
          localBadgeCache = await P.makeBadge(got.seed);
          await P.saveName(got.name || "friend");
          ksMsg.textContent = "unlocked " + (got.name || "badge") + " (" + localBadgeCache.address.slice(0, 18) + "...).";
        } catch (err) {
          ksMsg.textContent = err && err.message === "wrong-pass" ? "that passphrase didn't open that picture." : "no keepsake found in that png.";
        }
        document.getElementById("keepsake-unlock").value = "";
      });
    }

    if (vouchBtn && V) {
      vouchBtn.addEventListener("click", async function () {
        var snap = P.get();
        try {
          if (!localBadgeCache) localBadgeCache = await P.makeBadge();
          var pass = await V.createDoorPass(
            { address: localBadgeCache.address, keys: localBadgeCache.keys, name: snap.name || "host" },
            { site: location.hostname || "officenoun.xyz", room: "/kit/passport", ttlSeconds: 120 },
          );
          var link = location.origin + location.pathname + "#door=" + V.encodeDoorPass(pass);
          vouchMsg.textContent = "2-minute door pass ready: " + link.slice(0, 64) + "...";
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(link).then(function () {
              vouchMsg.textContent = "2-minute door pass copied to clipboard.";
            }).catch(function () {});
          }
        } catch (err) {
          vouchMsg.textContent = "couldn't create a door pass.";
        }
      });
    }

    if (knockBtn) {
      knockBtn.addEventListener("click", async function () {
        knockMsg.textContent = "preparing knock link...";
        try {
          var r = await fetch("/auth/knock", { method: "POST", credentials: "include" });
          var j = await r.json();
          if (!r.ok || !j.ok) { knockMsg.textContent = "knock endpoint isn't live here yet."; return; }
          knockLink.href = j.mailto;
          knockLink.hidden = false;
          knockMsg.textContent = "code " + j.code + (j.ready ? " · waiting for your email..." : " · mailto ready (bind TOWN_KNOCK_KV + Email Routing to unlock).");
        } catch (err) {
          knockMsg.textContent = "couldn't reach /auth/knock.";
        }
      });
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
