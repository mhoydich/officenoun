/* the form, the notes, who's waiting, the order of it. strangers' words only ever go in as text */
import * as R from "./rules.js";
import { nounSvg } from "../returns/art.js";
import { picture } from "./picture.js";

const KEY = "officenoun.2027", FEW = 12;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

export function desk({ $, world, lines, say, places, clock, me, mineAt, pretend, sends, lang, zoneName, canvas, repaint }) {
  const POOL = R.pools(window.OfficeStaffData), OWL = { head: "owl", body: "computerblue", accessory: "none", glasses: "square red" };
  const zone = R.zoneFor(zoneName, me.offset, world);
  /* the form turns over at your midnight, and not before the file says yours has happened */
  const turns = Math.max(mineAt, R.midnight(me.offset, world));
  const box = {
    get() { if (!sends) return null; try { const m = JSON.parse(localStorage.getItem(KEY)); return m?.id && m.name && m.where ? m : null; } catch { return null; } },
    set(v) { if (!sends) return; try { if (v) localStorage.setItem(KEY, JSON.stringify(v)); else localStorage.removeItem(KEY); } catch { /* private window */ } }
  };
  let mine = box.get(), kept = [], room = {}, everyone = [], busy = false, quiet = false, problem = null, form = "";
  const all = { notes: false, wait: false, in: false }, gone = new Set(), drawn = {};

  function gather() {
    everyone = R.read(R.merge(kept, room).filter((m) => !gone.has(m.id)), Infinity, world, POOL);
    if (mine) {
      /* what this browser sent shows straight away */
      const seen = everyone.find((p) => p.id === mine.id);
      const p = seen || { id: mine.id, at: mine.at, name: mine.name, where: mine.where, zone: mine.zone, offset: me.offset, note: "", noteAt: 0, noun: R.nounFor(POOL, mine.id) };
      if (mine.note && !p.note) { p.note = mine.note; p.noteAt = mine.noteAt; }
      if (!seen) everyone.push(p);
    }
  }
  const midnight = (p) => R.midnight(p.offset, world);
  const note = (p, t) => p.note && p.noteAt >= midnight(p) && p.noteAt <= t + 10 * R.MINUTE ? p.note : "";
  const long = (ms) => R.howLong(ms, lang());
  const label = (p) => p.name + (lang() === "zh" ? "，" : ", ") + p.where;
  const town = () => lang() === "zh" ? places([me.town], 1) || me.town : me.town;
  const face = (n) => { const s = el("span", "noun"); s.setAttribute("aria-hidden", "true"); s.innerHTML = nounSvg(n); return s; };

  /* ---- the form ---- */
  const closed = (t) => R.now(t, world).everybody && t >= new Date(2027, 0, 2).getTime();
  function show(t) {
    const after = t >= turns, mineNow = mine && everyone.find((p) => p.id === mine.id), sent = mineNow && note(mineNow, t);
    const state = closed(t) ? "closed" : !mine ? (after ? "arrive" : "leave") : !after ? "onmap" : sent ? "sent" : "like";
    $("ask").textContent = state === "closed" ? "" : state === "leave" ? say("leave") : state === "onmap" ? say("onmap", { time: long(turns - t) }) : state === "sent" ? say("sent") : say("like");
    $("ask").hidden = state === "closed";
    $("takeoff").hidden = !mine;
    share(t);
    if (state === form) return;
    form = state;
    $("f").hidden = !["leave", "arrive", "like"].includes(state);
    $("box-name").hidden = $("box-where").hidden = state === "like"; $("box-like").hidden = state === "leave";
    $("send").textContent = say(state === "leave" ? "put" : "send");
  }

  /* ---- the picture, and telling somebody ---- */
  function facts(t) {
    const state = R.now(t, world), word = R.big(state), mineNow = mine && everyone.find((p) => p.id === mine.id);
    const big = word.word ? say(word.word) : R.percent(word.percent), just = state.last && say("justin", { places: places(state.last.places, 4) });
    const beside = state.nobody ? say("first", { place: places(state.next.places, 1), time: long(Date.parse(state.next.at) - t) }) : state.everybody ? say("last") : word.word === "afew" ? just : say("of") + (lang() === "zh" ? "" : " ") + just;
    const inIt = t >= turns, said = mineNow ? note(mineNow, t) : "";
    return { state, word, big, beside, inIt, said, mineNow };
  }
  function share(t) {
    const f = facts(t), time = long(turns - t);
    const text = f.inIt ? say("x_in", { note: f.said }).trim() : f.state.nobody ? say("x_nobody", { time }) : say("x_wait", { share: f.word.word === "afew" ? say("under") : f.state.everybody ? "100" : R.percent(f.word.percent).slice(0, -1), time });
    $("tell").href = R.composeUrl(text);
  }
  $("save").onclick = async () => {
    await document.fonts.ready;
    const t = clock(), f = facts(t), name = mine?.name;
    picture($("print"), {
      world, cells: canvas.cells, t, title1: say("title1"), title2: say("title2"), big: f.big, nobody: f.state.nobody, beside: f.beside,
      who: name ? { mine: true, spot: me, noun: f.mineNow?.noun || R.nounFor(POOL, mine.id) } : { mine: false, spot: R.spotOf("America/Los_Angeles", -8, world), noun: OWL },
      under: !name ? { head: t < R.midnight(-8, world) ? say("us", { time: long(R.midnight(-8, world) - t) }) : say("usin") } : f.inIt ? (f.said ? { head: say("pic_in", { name }), note: f.said } : { head: say("pic_in", { name }) }) : { head: say("pic_wait", { name, time: long(turns - t) }) }
    });
    $("print").toBlob((blob) => { if (!blob) return; const a = el("a"); a.href = URL.createObjectURL(blob); a.download = "2027-so-far.png"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, "image/png");
  };

  /* ---- the lists ---- */
  function list(ul, button, items, key, sig, make) {
    const part = all[key] ? items : items.slice(0, FEW);
    button.hidden = part.length >= items.length; button.textContent = say("rest");
    const now = JSON.stringify(part.map(sig)) + lang();
    if (drawn[key] === now) return;
    drawn[key] = now; ul.replaceChildren(...part.map((p) => { const li = make(p); li.tabIndex = -1; return li; }));
  }
  function lists(t) {
    const inIt = everyone.filter((p) => midnight(p) <= t).sort((a, b) => midnight(b) - midnight(a) || a.at - b.at), waiting = everyone.filter((p) => midnight(p) > t).sort((a, b) => midnight(a) - midnight(b) || a.at - b.at);
    const notes = everyone.filter((p) => note(p, t)).sort((a, b) => b.noteAt - a.noteAt);
    $("notes-h").textContent = say("notes");
    $("nonotes").hidden = !!notes.length; $("nonotes").textContent = say(R.now(t, world).nobody ? "nonotes" : "nonotes2");
    const ago = (p) => say("ago", { time: long(t - p.noteAt) });
    list($("notelist"), $("more-notes"), notes, "notes", (p) => [p.id, p.note, ago(p)], (p) => {
      const li = el("li"), d = el("div"); d.append(el("p", "note", p.note), el("p", "by", `${label(p)} · ${ago(p)}`)); li.append(face(p.noun), d); return li;
    });
    for (const [key, rows, head, part, when] of [["wait", waiting, "waiting", "waiting", (p) => say("later", { time: long(midnight(p) - t) })], ["in", inIt, "in", "arrived", (p) => say("ago", { time: long(t - midnight(p)) })]]) {
      $(part).hidden = !rows.length; $(key === "in" ? "in-h" : "waiting-h").textContent = say(head);
      list($(key === "in" ? "inlist" : "waitlist"), $("more-" + key), rows, key, (p) => [p.id, when(p)], (p) => { const li = el("li"); li.append(face(p.noun), el("span", "name", label(p)), el("span", "when", when(p))); return li; });
    }
  }
  for (const [key, button, ul] of [["notes", "more-notes", "notelist"], ["wait", "more-wait", "waitlist"], ["in", "more-in", "inlist"]]) $(button).onclick = () => { all[key] = true; lists(clock()); $(ul).children[FEW]?.focus(); };

  function order(t) {
    const done = R.now(t, world).happened, sig = done + lang();
    if (drawn.order === sig) return; drawn.order = sig;
    const when = new Intl.DateTimeFormat(lang() === "zh" ? "zh-CN" : "en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    $("orderlist").replaceChildren(...world.zones.map((z, i) => {
      const li = el("li"), time = el("time", "", when.format(new Date(z.at)).toLowerCase()); time.dateTime = z.at;
      if (z.offset === me.offset) { li.className = "yours"; time.append(" · ", el("span", "tag", say("yours"))); }
      else if (z.offset === -8) { li.className = "ours"; time.append(" · ", el("span", "tag", say("ours"))); }
      li.append(time, el("span", "places", places(z.places, z.places.length)));
      /* a line to come back for */
      const line = i < done && lines[String(z.offset)]?.[lang()]?.[0];
      if (line) li.append(el("span", "line2", line));
      return li;
    }));
  }

  function words() {
    for (const [id, key] of [["l-name", "name"], ["l-where", "where"], ["l-like", "likebox"], ["public", "public"], ["takeoff", "takeoff"], ["save", "save"], ["tell", "tell"], ["order-h", "order"], ["how-h", "how"], ["how1", "how1"], ["how2", "how2"], ["how3", "how3"]]) $(id).textContent = say(key);
    $("told").textContent = problem ? say(problem) : "";
    $("quiet").textContent = say("quiet"); $("quiet").hidden = !quiet;
  }
  function tick(t = clock()) { show(t); lists(t); order(t); }
  let filled = "";
  function draw() {
    words(); form = "";
    if ($("where").value === filled) $("where").value = filled = town();
    gather(); tick(); repaint();
  }

  /* ---- sending ---- */
  async function post(b) {
    const r = await fetch(R.API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }), j = await r.json().catch(() => ({}));
    if (!r.ok || j.ok === false) throw new Error("failed");
    return j;
  }
  const tell = (key) => { problem = key; $("told").textContent = key ? say(key) : ""; };
  $("f").addEventListener("input", () => { tell(null); for (const i of ["name", "where", "like"]) $(i).removeAttribute("aria-invalid"); });
  $("f").addEventListener("submit", async (e) => {
    e.preventDefault(); if (busy) return;
    const t = clock(), after = t >= turns;
    const c = R.check(mine ? mine.name : $("name").value, mine ? mine.where : $("where").value, after ? $("like").value : undefined);
    if (c.why) { tell(c.why); const field = c.field === "note" ? "like" : c.field; $(field).setAttribute("aria-invalid", "true"); $(field).focus(); return; }
    busy = true; $("send").disabled = true; tell(null);
    const p = { name: c.name, where: c.where, zone: mine?.zone || zone, note: c.note };
    try {
      if (mine) {
        if (sends) await post({ action: "edit", to: mine.addr, token: mine.token, body: R.words(p, true) });
        mine = { ...mine, note: c.note, noteAt: clock() };
      } else if (sends) {
        const j = await post({ to: R.ROOM, from: { name: c.name, kind: "human" }, kind: "note", body: R.words(p, after) }), at = Date.parse(j.message.at) || Date.now();
        mine = { ...p, id: j.message.id, addr: j.address, token: j.editToken, at, noteAt: after ? at : 0 };
      } else mine = { ...p, id: "m_pretend" + Date.now().toString(36), at: t, noteAt: after ? t : 0 };
      box.set(mine); $("like").value = ""; form = ""; gather(); tick(); repaint();
    } catch { tell("failed"); }
    busy = false; $("send").disabled = false;
  });
  $("takeoff").onclick = async () => {
    if (!mine || busy) return;
    busy = true; $("takeoff").disabled = true; tell(null);
    try {
      if (sends) await post({ action: "withdraw", to: mine.addr, token: mine.token });
      gone.add(mine.id); mine = null; box.set(null); form = ""; gather(); tick(); repaint(); $("name").focus();
    } catch { tell("failed"); }
    busy = false; $("takeoff").disabled = false;
  };

  /* ---- the room ---- */
  async function pull() {
    try {
      if (pretend) room = await (await fetch("pretend.json")).json();
      else {
        const saved = await fetch("kept.json").then((r) => r.ok ? r.json() : null).catch(() => null);
        if (saved) kept = saved.kept || [];
        const r = await fetch(`${R.API}?to=${encodeURIComponent(R.ROOM)}&since=0`, { signal: AbortSignal.timeout(9000) });
        if (!r.ok) throw new Error("quiet");
        room = await r.json();
      }
      quiet = false;
    } catch { quiet = true; }
    words(); gather(); tick(); repaint();
  }
  if (!pretend) setInterval(() => { if (!document.hidden && !busy) pull(); }, 60000);

  return {
    draw, tick, pull,
    spots: () => everyone.map((p) => { const s = R.spotOf(p.zone, p.offset, world), t = clock(), said = note(p, t); return { column: s.column, row: s.row, mine: p.id === mine?.id, label: label(p) + (said ? `: ${said}` : "") }; }),
  };
}
