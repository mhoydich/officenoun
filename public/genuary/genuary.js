(function () {
  "use strict";
  var KEY = "office-genuary-2027", boxes = [].slice.call(document.querySelectorAll("[data-d]")), done = [];
  try { done = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { done = []; }
  if (!Array.isArray(done)) done = [];
  function show() { var n = boxes.filter(function (b) { return b.checked; }).length; document.getElementById("count").textContent = n === 31 ? "31 of 31. go outside." : n + " of 31"; }
  boxes.forEach(function (b) {
    b.checked = done.indexOf(+b.dataset.d) >= 0;
    b.addEventListener("change", function () { show(); try { localStorage.setItem(KEY, JSON.stringify(boxes.filter(function (x) { return x.checked; }).map(function (x) { return +x.dataset.d; }))); } catch (e) {} });
  });
  show();
})();
/* day one has a page of its own, once it's open */
(function () {
  var one = document.querySelector('[data-d="1"]');
  if (!one || Date.now() < Date.parse("2027-01-01T00:00:00-08:00") || document.getElementById("day-one")) return;
  var a = document.createElement("a"); a.id = "day-one"; a.href = "../straight-line/"; a.textContent = "draw a straight line";
  one.closest("li").appendChild(a);
})();
