// the set. one channel's in it at a time, which is the channel's own page with everything but the picture put away
(function () {
  "use strict";
  var C = window.CHANNELS, L = C.LIST, $ = function (i) { return document.getElementById(i); }, screen = $("screen"), shows = $("shows"), sheet = $("sheet"), room = $("room"), snow = $("snow"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  var at = null, cur = null, frame = null, loud = false, surf = 0, telling = 0, going = 0, office = null, asked = 0, school = null, NARROW = "html,body{margin:0!important;padding:0!important;background:#05070f!important;overflow:hidden!important;width:1280px;height:720px}header,footer,noscript{display:none!important}";
  function el(t, s, c) { var e = document.createElement(t); if (s != null) e.textContent = s; if (c) e.className = c; return e; }
  function put(e, t) { if (e.textContent !== t) e.textContent = t; }

  /* what to put away on each page, where it says what's on, and how its sound goes on */
  var FILM = NARROW + ".now,.guide,.more,.list{display:none!important}main,.set{display:block!important;margin:0!important;padding:0!important;width:1280px!important;height:720px!important;max-width:none!important}#tv{display:block!important;width:1280px!important;height:720px!important;max-width:none!important;max-height:none!important;object-fit:contain!important;border:0!important;border-radius:0!important;box-shadow:none!important;margin:0!important}";
  var film = { css: FILM, on: function (d) { return !d.getElementById("tv").muted; } }, press = { on: function (d) { return d.getElementById("sound").getAttribute("aria-pressed") === "true"; } };
  var HOW = {
    office: { css: film.css, on: film.on, said: function (d) { return text(d, "on"); } },
    window: { css: film.css, on: film.on, said: function () { return C.coming(Date.now()); } },
    again: { css: "", on: function (d, w) { return w.tvSound && w.tvSound(); }, set: function (d, w, on) { w.tvSound(on); }, said: function () { return C.coming(Date.now()); } },
    track: { css: NARROW + ".say,.under,.who,.how,.twelve{display:none!important}main,.top{margin:0!important;padding:0!important;width:1280px!important}#track{display:block!important;width:1280px!important;height:720px!important;margin:0!important;max-width:none!important}", on: press.on, said: function (d) { return text(d, "call"); } },
    stable: {
      css: NARROW + "main{margin:0!important;padding:0!important;width:1280px!important;max-width:none!important}main>:not(.barn):not(.yard),.back-btn{display:none!important}.barn{border:0!important;padding:14px!important;margin:0!important;width:1280px;height:720px}.stalls{grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:14px!important;height:692px;grid-auto-rows:1fr}body:has(#yard:not([hidden])) .barn{display:none}.yard{margin:0!important;border:0!important;width:1280px;height:720px}#yard-name{font-size:54px!important}.yard-from{font-size:26px!important}.yard-line{font-size:32px!important;margin-top:10px!important}.yard-habit{font-size:27px!important}.yard-bar{padding:22px 40px!important}",
      on: press.on, said: function (d) { var y = d.getElementById("yard"); return y && !y.hidden ? text(d, "yard-name") + "’s out for a walk" : text(d, "news"); },
      /* for half of every hundred seconds somebody's out in the yard. whose turn it is goes by the clock */
      live: function (d, ms) { var t = ms / 1000 % 100, out = d.querySelector(".stall.is-out"); if (t < 50) { if (out) d.getElementById("back").click(); return; } if (out || t > 92) return; for (var i = 0; i < 12; i++) { var b = d.querySelector(".door[data-horse=\"" + (Math.floor(ms / 1e5) * 7 + i * 5) % 12 + "\"]"); if (!b) return; b.click(); if (d.querySelector(".stall.is-out")) return; } }
    },
    train: { css: "", on: function (d, w) { return w.tvSound && w.tvSound(); }, set: function (d, w, on) { w.tvSound(on); }, said: function () { return train(Date.now()); } },
    school: { css: "", on: function (d, w) { return w.tvSound && w.tvSound(); }, set: function (d, w, on) { w.tvSound(on); }, said: function (d) { return text(d, "title"); } },
    plant: { css: "", on: function () { return true; }, set: function () { }, said: function () { return leaves(Date.now()); } }
  };
  function text(d, id) { var e = d && d.getElementById(id); return e && !e.hidden ? e.textContent.trim() : ""; }
  function train(ms) { var t = C.trip(ms); return (t.stop ? "in " + t.here : t.here === "a commercial for hype kills" ? t.here : "by " + t.here) + (t.next === "tokyo" ? ", the last stop" : ". next stop, " + t.next); }
  function leaves(ms) { var p = C.plant(ms); return p.leaves + " leaves. the next one’s in " + C.long(p.left); }
  function race(ms) { var s = ((ms - Date.UTC(2026, 11, 24, 22)) / 1000 % 300 + 300) % 300, n = Math.floor((ms - Date.UTC(2026, 11, 24, 22)) / 3e5) + 1; return s < 115 ? "race " + n + " goes in " + C.long(115 - s) : s < 200 ? "race " + n + "’s on" : "race " + (n + 1) + " goes in " + C.long(415 - s); }
  /* they're away from 88 seconds in till 190. the stable's own page says the same */
  function home(ms) { var s = ((ms - Date.UTC(2026, 11, 24, 22)) / 1000 % 300 + 300) % 300; return s >= 88 && s < 190 ? "eight of them are at the track" : "everybody’s in"; }
  /* what's on a channel that isn't in the set. worked out here, so nothing's asked for */
  function meanwhile(c, ms) { return c.id === "office" ? (office || "") : c.id === "window" || c.id === "again" ? C.coming(ms) : c.id === "track" ? race(ms) : c.id === "stable" ? home(ms) : c.id === "school" ? (school ? school[C.lesson(ms, school.length).i].title : "") : c.id === "train" ? train(ms) : c.id === "plant" ? leaves(ms) : ""; }
  function said(c) { var d = frame && at === c.n && doc(); try { return (d && d.body && HOW[c.id].said(d)) || meanwhile(c, Date.now()); } catch (e) { return meanwhile(c, Date.now()); } }
  function doc() { try { return frame && frame.contentDocument; } catch (e) { return null; } }

  /* ---- the picture ---- */
  function fit() { var w = screen.clientWidth, h = screen.clientHeight, k = Math.min(w / 1280, h / 720 || 9), s = screen.style; s.setProperty("--k", k); s.setProperty("--x", (w - 1280 * k) / 2 + "px"); s.setProperty("--y", Math.max(0, h - 720 * k) / 2 + "px"); }
  new ResizeObserver(fit).observe(screen); fit();
  var g = snow.getContext("2d"), grain = g.createImageData(160, 90), flick = 0;
  function noise() { var d = grain.data; for (var i = 0; i < d.length; i += 4) { var v = 40 + Math.random() * 120; d[i] = v * .86; d[i + 1] = v * .9; d[i + 2] = v; d[i + 3] = 255; } g.putImageData(grain, 0, 0); }
  function fuzz(on) { clearInterval(flick); snow.classList.toggle("on", on); if (on) { noise(); if (!calm.matches) flick = setInterval(noise, 60); } }
  var AC = null;
  function hiss() {
    if (!loud) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); AC.resume(); var n = AC.sampleRate * .32 | 0, b = AC.createBuffer(1, n, AC.sampleRate), x = b.getChannelData(0); for (var i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * .05 * Math.min(1, i / 400) * Math.min(1, (n - i) / 3000); var s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(); } catch (e) { }
  }
  function volume() { var c = cur, d = doc(); if (!c || !d || !d.body || !frame.ready) return; var h = HOW[c.id], w = frame.contentWindow; try { if (!!h.on(d, w) !== loud) { if (h.set) h.set(d, w, loud); else d.getElementById("sound").click(); } } catch (e) { } }

  function tell(ms) { clearTimeout(telling); screen.classList.add("tell"); telling = setTimeout(function () { screen.classList.remove("tell"); }, ms || 5200); }
  function words() {
    var c = cur, now = c ? said(c) : ""; $("number").textContent = at; $("line").textContent = c ? c.name : ""; $("line").hidden = !c; if (now) $("line").append(el("small", now)); $("dial").textContent = at;
  }
  function guide() {
    var t = new Date(), top = el("div", null, "top"), ol = el("ol"); sheet.textContent = ""; sheet.className = "sheet"; top.append(el("span", "what’s on"), el("span", t.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })));
    L.forEach(function (c) { c = C.get(c.n, +t); var li = el("li"); li.append(el("b", c.n), el("strong", c.name), el("span", meanwhile(c, +t) || c.what)); ol.append(li); }); sheet.append(top, ol); sheet.hidden = false;
  }
  function go(n, quiet) {
    if (n === at) { tell(); return; } at = n; var c = cur = C.get(n, Date.now()), mine = ++going; if (frame) { frame.remove(); frame = null; } sheet.hidden = true;
    fuzz(true); hiss(); document.body.style.setProperty("--glow", c ? c.glow : "#4d62c9"); room.style.setProperty("--turn", n); room.classList.remove("hop"); void room.offsetWidth; if (!quiet) room.classList.add("hop");
    words(); tell(); digits(); if (location.hash !== "#" + n) history.replaceState(null, "", "#" + n); if (!quiet) $("said").textContent = c ? "Channel " + n + ", " + c.name + "." : "The guide.";
    if (!c) { setTimeout(function () { if (mine !== going) return; guide(); fuzz(false); }, 320); return; }
    var f = frame = document.createElement("iframe"); f.title = c.name; f.tabIndex = -1; f.allow = "autoplay; fullscreen"; f.src = c.src || c.page;
    f.addEventListener("load", function () {
      if (mine !== going) return; var d = doc(); if (!d) return; if (HOW[c.id].css) { var s = d.createElement("style"); s.textContent = HOW[c.id].css; d.head.append(s); } f.contentWindow.dispatchEvent(new Event("resize"));
      setTimeout(function () { if (mine !== going) return; f.ready = true; fuzz(false); volume(); words(); tell(); }, 380);
    });
    shows.append(f);
  }

  /* ---- the remote ---- */
  function digits() { var B = $("digits"); if (!B.children.length) for (var i = 0; i <= L.length; i++) (function (n) { var b = el("button", n); b.type = "button"; b.setAttribute("aria-label", n ? "Channel " + n + ", " + L[n - 1].name : "The guide"); b.addEventListener("click", function () { hold(); go(n); }); B.append(b); })(i); [].forEach.call(B.children, function (b, i) { b.classList.toggle("at", i === at); if (i === at) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }); }
  function hold() { clearInterval(surf); surf = 0; room.classList.remove("surfing"); $("surf").setAttribute("aria-pressed", "false"); $("surf").textContent = "Give the cat the remote"; }
  function flip(by) { hold(); go(C.step(at, by)); }
  /* the cat never picks the guide */
  function cat() { go(C.step(at, 1) || 1); }
  $("up").addEventListener("click", function () { flip(1); }); $("down").addEventListener("click", function () { flip(-1); });
  $("surf").addEventListener("click", function () { if (surf) return hold(); surf = setInterval(cat, 24000); room.classList.add("surfing"); this.setAttribute("aria-pressed", "true"); this.textContent = "Take it off the cat"; cat(); });
  $("sound").addEventListener("click", function () { loud = !loud; this.setAttribute("aria-pressed", loud); this.textContent = loud ? "Sound’s on" : "Sound’s off"; volume(); });
  $("big").addEventListener("click", function () { if (document.fullscreenElement) document.exitFullscreen(); else if (screen.requestFullscreen) screen.requestFullscreen().catch(function () { }); });
  if (!screen.requestFullscreen) $("big").hidden = true;
  var x0 = null, y0 = 0, swiped = false, glass = $("glass");
  glass.addEventListener("pointerdown", function (e) { x0 = e.clientX; y0 = e.clientY; swiped = false; });
  glass.addEventListener("pointerup", function (e) { if (x0 === null) return; var dx = e.clientX - x0, dy = e.clientY - y0; x0 = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) { swiped = true; flip(dx < 0 ? 1 : -1); } });
  glass.addEventListener("click", function () { if (swiped) { swiped = false; return; } flip(1); });
  addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return; var n = /^[0-9]$/.test(e.key) ? C.find(e.key) : null;
    if (n !== null) { hold(); go(n); } else if (e.key === "ArrowUp" || e.key === "ArrowDown") { if (!inside()) return; e.preventDefault(); flip(e.key === "ArrowUp" ? 1 : -1); } else if (e.key === "m") $("sound").click(); else if (e.key === "f") $("big").click();
  });
  /* the arrows are the page's own once the set's been scrolled away */
  function inside() { var r = screen.getBoundingClientRect(); return r.bottom > innerHeight * .35 && r.top < innerHeight * .65; }
  addEventListener("hashchange", function () { var n = C.find(location.hash); if (n !== null && n !== at) { hold(); go(n); } });
  [].forEach.call(document.querySelectorAll("#list li"), function (li) { var n = +li.dataset.n, c = L[n - 1], b = el("button", "put it on"); b.type = "button"; b.setAttribute("aria-label", "Put " + c.name + " on"); b.addEventListener("click", function () { hold(); go(n); room.scrollIntoView({ behavior: calm.matches ? "auto" : "smooth" }); }); li.querySelector("h3").append(b); });

  /* ---- keeping up ---- */
  function ask() { asked = Date.now(); fetch(C.LIVE + "now").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) { if (d && typeof d.title === "string") office = d.title.replace(/^the last train home: /, "").slice(0, 80); }).catch(function () { }); }
  function tick() {
    if (document.hidden) return; var now = Date.now(); if (now - asked > 12e4) ask(); var c = cur, d = c && frame && frame.ready && doc(); words(); try { if (d && HOW[c.id].live) HOW[c.id].live(d, now); } catch (e) { } if (at === 0 && !sheet.hidden) guide(); if (c && C.get(c.n, now).id !== c.id) { at = null; go(c.n, true); }
    [].forEach.call(document.querySelectorAll("#list li"), function (li) { var c = C.get(+li.dataset.n, now), p = li.querySelector(".now"), t = said(c), w = li.querySelector("p"); p.hidden = !t; put(p, t ? "on now: " + t : ""); if (c.then) put(w, c.what.replace(/'/g, "’")); });
  }
  fetch("lessons/lessons.json").then(function (r) { return r.json(); }).then(function (d) { school = d.lessons; }).catch(function () { });
  $("remote").hidden = false; var first = C.find(location.hash); go(first === null ? 2 : first, true); tick(); setInterval(tick, 1000);
})();
