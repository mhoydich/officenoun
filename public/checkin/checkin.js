(() => {
  const B = window.BADGES, $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let S = { v: [], got: {}, pts: 0 };
  try { const k = JSON.parse(localStorage.getItem("checkin") || "null"); if (k && Array.isArray(k.v)) S = { v: k.v.filter((x) => x && typeof x.p === "string" && Number.isFinite(x.t)).slice(-400), got: k.got && typeof k.got === "object" ? k.got : {}, pts: Number(k.pts) || 0 }; } catch {}
  const keep = () => { try { localStorage.setItem("checkin", JSON.stringify(S)); } catch {} };
  const key = (p) => p.toLowerCase().replace(/^the\s+/, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim(), dayOf = (t) => new Date(t).toDateString();
  const count = () => S.v.reduce((m, x) => m.set(key(x.p), (m.get(key(x.p)) || 0) + 1), new Map());
  const mayorOf = () => { const c = [...count()].sort((a, b) => b[1] - a[1]); return c.length && c[0][1] >= 5 && (c.length < 2 || c[0][1] > c[1][1]) ? c[0][0] : null; };
  const nouns = new Image(); nouns.src = "nouns.png"; const ready = Promise.all([nouns.decode().catch(() => {}), document.fonts.load("700 40px Jost")]);

  // one patch, on a canvas, so it can be saved
  function patch(cv, b, { size = 600, got = true, foot = "" } = {}) {
    cv.width = size; cv.height = size + (foot ? size * .1 : 0); const g = cv.getContext("2d"), z = size / 600, r = 286; g.scale(z, z); g.translate(300, 300); g.imageSmoothingEnabled = false;
    const disc = (q, c) => { g.beginPath(); g.arc(0, 0, q, 0, 7); g.fillStyle = c; g.fill(); };
    if (!got) { g.setLineDash([16, 12]); g.lineWidth = 5; g.strokeStyle = "#b9a98a"; g.beginPath(); g.arc(0, 0, r - 6, 0, 7); g.stroke(); return; }
    disc(r, b.ring); g.setLineDash([20, 13]); g.lineWidth = 6; g.strokeStyle = "rgba(255,255,255,.8)"; g.beginPath(); g.arc(0, 0, r - 13, 0, 7); g.stroke(); g.setLineDash([]); disc(r * .72, b.face);
    const n = 292; g.drawImage(nouns, b.n * 32, 0, 32, 32, -n / 2, -n / 2 + 26, n, n);
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
    const arc = (t, up) => { let f = 47; const wide = () => { g.font = `700 ${f}px Jost, Futura, sans-serif`; return [...t].reduce((s, c) => s + g.measureText(c).width + 3.5, 0); }; while (wide() > 520 && f > 26) f -= 1; const R = r * .845; let a = -wide() / 2 / R; for (const c of t) { const w = g.measureText(c).width + 3.5; a += w / 2 / R; g.save(); g.rotate(up ? a : -a); g.translate(0, up ? -R : R); g.fillText(c, 0, 0); g.restore(); a += w / 2 / R; } };
    arc(b.top, true); arc(b.bottom, false);
    if (foot) { g.fillStyle = "#13204d"; g.font = "700 26px Jost, Futura, sans-serif"; g.fillText(foot, 0, 322); }
  }
  const say = (t, c) => { const e = document.createElement(c || "p"); e.textContent = t; return e; };
  function sash() {
    const n = B.filter((b) => S.got[b.id]).length; $("many").textContent = n === B.length ? "All twenty-four. There isn’t a prize." : `${n} of ${B.length}.`;
    $("sash").replaceChildren(...B.map((b) => {
      const li = document.createElement("li"), c = document.createElement("canvas"), g = S.got[b.id]; li.className = g ? "got" : ""; patch(c, b, { size: 260, got: !!g }); c.setAttribute("role", "img"); c.setAttribute("aria-label", g ? `${b.top.toLowerCase()}, ${b.bottom.toLowerCase()}. You’ve got this one.` : "Not yet."); li.append(c, say(g ? "" : b.hint));
      if (g) { const s = document.createElement("button"); s.type = "button"; s.textContent = "Save it"; s.setAttribute("aria-label", `Save the ${b.top.toLowerCase()} badge as a picture`); s.onclick = () => save(b); li.append(s); } return li;
    }));
    const c = count(), m = mayorOf(), name = (k) => [...S.v].reverse().find((x) => key(x.p) === k)?.p || k;
    $("mayor").textContent = m ? `You’re the mayor of ${name(m)}. There wasn’t an election.` : S.v.length ? "You aren’t the mayor of anywhere yet. It takes five." : "";
    $("been").replaceChildren(...S.v.slice(-12).reverse().map((x) => { const li = document.createElement("li"); li.append(say(x.p, "b"), say(new Date(x.t).toLocaleString([], { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }), "span")); return li; }));
    $("pts").textContent = S.pts ? `${S.pts.toLocaleString("en-US")} point${S.pts === 1 ? "" : "s"}. They don’t do anything.` : ""; $("clear").hidden = !S.v.length; $("log").hidden = !S.v.length;
  }
  function save(b) { const c = document.createElement("canvas"); patch(c, b, { size: 1000, foot: "officenoun.xyz/checkin" }); c.toBlob((x) => { const a = document.createElement("a"); a.href = URL.createObjectURL(x); a.download = `badge-${b.id}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4e3); }); }
  $("in").addEventListener("submit", async (e) => {
    e.preventDefault(); const p = $("where").value.replace(/\s+/g, " ").trim().slice(0, 40); if (!p) { $("where").focus(); return; } await ready;
    const now = new Date(), k = key(p), was = count().get(k) || 0; S.v.push({ p, t: +now }); const here = was + 1, today = new Set(S.v.filter((x) => dayOf(x.t) === now.toDateString()).map((x) => key(x.p))).size;
    const c = { text: p, hour: now.getHours(), month: now.getMonth() + 1, date: now.getDate(), here, today, mayor: mayorOf() === k }, hit = B.filter((b) => b.when(c)), fresh = hit.filter((b) => !S.got[b.id]);
    const P = [["Said where you were", 1]]; if (!was) P.push(["Never been before", 3]); else P.push([here === 2 ? "Went back" : `Went back, ${here} times now`, 1]);
    const kind = hit.find((b) => !["once", "errands", "usual", "mayor", "eve", "day", "early", "late"].includes(b.id)); if (kind) P.push([{ coffee: "Got a coffee", home: "Didn’t have to go anywhere", work: "On purpose", plane: "Took your shoes off", wait: "Read the poster", car: "Remembered where", nowhere: "Honest", space: "Showing off" }[kind.id] || "Good choice", 2]); P.push([`It’s a ${now.toLocaleDateString("en-US", { weekday: "long" })}`, 1]);
    const sum = P.reduce((s, x) => s + x[1], 0); S.pts += sum; for (const b of fresh) S.got[b.id] = +now; keep();
    const show = fresh.find((b) => b.id === "mayor") || fresh.find((b) => b === kind) || fresh[fresh.length - 1] || kind || B[0]; patch($("big"), show, { size: 640 }); $("big").setAttribute("aria-label", `A stitched badge: ${show.top.toLowerCase()}, ${show.bottom.toLowerCase()}.`);
    $("got").textContent = fresh.length ? (fresh.length === 1 ? "You got a badge." : `You got ${["", "", "two", "three", "four", "five", "six"][fresh.length] || fresh.length} badges.`) : "You’ve got that one already."; $("place").textContent = p;
    $("list").replaceChildren(...P.map(([t, n]) => { const li = document.createElement("li"); li.append(say(t, "span"), say("+" + n, "b")); return li; })); $("done").hidden = false; $("done").classList.remove("pop"); void $("done").offsetWidth; if (!still) $("done").classList.add("pop");
    $("where").value = ""; sash(); $("done").scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" }); $("done").focus({ preventScroll: true });
  });
  let sure = 0; $("clear").addEventListener("click", () => { if (Date.now() - sure > 4000) { sure = Date.now(); $("clear").textContent = "Press again and it’s gone"; setTimeout(() => ($("clear").textContent = "Forget all of it"), 4000); return; } S = { v: [], got: {}, pts: 0 }; try { localStorage.removeItem("checkin"); } catch {} $("done").hidden = true; $("clear").textContent = "Forget all of it"; sash(); });
  ready.then(sash);
})();
