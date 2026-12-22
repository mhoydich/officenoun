(function () {
  "use strict";
  /* the elevator goes to whichever floor you point at, tab to, or scroll past */
  var car = document.getElementById("car"), nav = car.parentNode, floors = [].slice.call(nav.querySelectorAll("li")), at = -1, hand = 0;
  function go(i) {
    var f = floors[i]; if (!f) return; car.style.height = f.offsetHeight + "px"; car.style.transform = "translateY(" + f.offsetTop + "px)";
    if (i === at) return; if (floors[at]) floors[at].classList.remove("on"); f.classList.add("on"); at = i;
  }
  floors.forEach(function (f, i) { f.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { hand = Date.now(); go(i); } }); f.addEventListener("focusin", function () { hand = Date.now(); go(i); }); });
  function look() {
    if (Date.now() - hand < 1200) return; var mid = innerHeight * 0.6, best = floors.length - 1, near = 1e9;
    floors.forEach(function (f, i) { var r = f.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < near) { near = d; best = i; } }); go(best);
  }
  addEventListener("scroll", look, { passive: true }); addEventListener("resize", function () { go(at); }); addEventListener("load", function () { go(at < 0 ? floors.length - 1 : at); });
  go(floors.length - 1);
  var b = document.getElementById("copy"), say = function (t) { b.textContent = t; setTimeout(function () { b.textContent = "copy address"; }, 1800); };
  b.addEventListener("click", function () { if (!navigator.clipboard) return say("select it"); navigator.clipboard.writeText(document.querySelector(".addr code").textContent).then(function () { say("copied"); }, function () { say("select it"); }); });
})();
