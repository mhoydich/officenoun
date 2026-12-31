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
/* some days have a page of their own, once it's open */
[[1, "2027-01-01T00:00:00-08:00", "day-one", "../straight-line/", "draw a straight line"],
  [2, "2027-01-02T00:00:00-08:00", "day-two", "../y2k/", "say hello to him downstairs"],
  [3, "2027-01-03T00:00:00-08:00", "day-three", "../mug/", "draw with a mug"],
  [4, "2027-01-04T00:00:00-08:00", "day-four", "../dots/", "stand back"],
  [5, "2027-01-05T00:00:00-08:00", "day-five", "../cant-miss-it/", "ask somebody who lives here"],
  [6, "2027-01-06T00:00:00-08:00", "day-six", "../watched-pot/", "don't look at it"],
  [7, "2027-01-07T00:00:00-08:00", "day-seven", "../squiggle/", "you start"],
  [8, "2027-01-08T00:00:00-08:00", "day-eight", "../any-notes/", "be the client"],
  [9, "2027-01-09T00:00:00-08:00", "day-nine", "../cabinet/", "play the cabinet"],
  [10, "2027-01-10T00:00:00-08:00", "day-ten", "../is-this-the-line/", "get in line"],
  [11, "2027-01-11T00:00:00-08:00", "day-eleven", "../envelope/", "read the envelope"],
  [12, "2027-01-12T00:00:00-08:00", "day-twelve", "../agree/", "read the terms"],
  [14, "2027-01-14T00:00:00-08:00", "day-fourteen", "../all-hands/", "put your hand up"],
  [15, "2027-01-15T00:00:00-08:00", "day-fifteen", "../picture-day/", "comb his hair"],
  [19, "2027-01-19T00:00:00-08:00", "day-nineteen", "../pop-quiz/", "take the quiz"],
  [25, "2027-01-25T00:00:00-08:00", "day-twenty-five", "../spill/", "spill something"],
  [30, "2027-01-30T00:00:00-08:00", "day-thirty", "../copy-that/", "copy this, quickly"],
  [31, "2027-01-31T00:00:00-08:00", "day-thirty-one", "../end-of-the-world/", "how far are you"]].forEach(function (p) {
  var box = document.querySelector('[data-d="' + p[0] + '"]');
  if (!box || Date.now() < Date.parse(p[1]) || document.getElementById(p[2])) return;
  var a = document.createElement("a"); a.id = p[2]; a.href = p[3]; a.textContent = p[4];
  box.closest("li").appendChild(a);
});
