import { Chess } from "./rules.js";
import { think } from "./office.js";
const $ = (s) => document.querySelector(s), NAME = { p: "pawn", n: "knight", b: "bishop", r: "rook", q: "queen", k: "king" }, WAY = "kqrbnp", SIGN = { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" };
let moves = [], foe = "office", day = "wednesday", me = "w", pick = null, asked = 0, waiting = false, wish = null, game = new Chess(), old = null;
const SAY = {
  start: ["You’re gold, so you go first.", "We’re gold, so we go first."], turn: ["Your move.", "Over to you.", "Go on, then.", "We’re watching the clock. There isn’t one.", "Take your time. We’ve got till five."],
  took: ["We’ll look after that for you.", "Sorry. It was right there.", "That one’s ours now.", "We’ve put it with the others."], lost: ["Oh. We were using that.", "Fair enough.", "That was somebody’s favorite.", "We’ll put a form in for a new one."],
  check: ["Check. Sorry.", "Check. No rush."], checked: ["We’re in check. Give us a second.", "Right. Everybody stay calm."], thinking: ["We’re having a small meeting.", "Somebody’s gone to ask somebody.", "Thinking.", "One of us has an idea."],
  won: "Checkmate. That’s you. We’ve told everybody.", beat: "Checkmate. That’s us. Good game. Same time tomorrow?", draw: "That’s a draw. Everybody goes back to work.",
};
const any = (a) => a[Math.floor(Math.random() * a.length)], words = (t) => { $("#say").textContent = t; };
/** A game is only its moves, so a link can carry all of it. */
export const pack = (list, who, mine) => `#g=${list.join("")}&v=${who}&me=${mine}`;
export function unpack(hash) {
  const q = new URLSearchParams(String(hash).replace(/^#/, "")), list = (q.get("g") || "").slice(0, 2400).match(/[a-h][1-8][a-h][1-8](?:[qrbn](?![1-8]))?/g) || [], g = new Chess(), ok = [];
  for (const m of list) { try { g.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); ok.push(m); } catch { break; } }
  return { moves: ok, foe: q.get("v") === "friend" ? "friend" : "office", me: q.get("me") === "b" ? "b" : "w" };
}
const rebuild = () => { game = new Chess(); for (const m of moves) game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); };
const save = () => { try { history.replaceState(null, "", moves.length ? pack(moves, foe, me) : location.pathname); } catch { /* a preview that won't let us */ } };
const mine = () => !waiting && !game.isGameOver() && (foe === "friend" ? game.turn() === me : game.turn() === me);
const board = $("#board"), cells = {};
function lay() {
  board.textContent = ""; for (const k in cells) delete cells[k];
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const x = me === "w" ? f : 7 - f, y = me === "w" ? 8 - r : r + 1, id = "abcdefgh"[x] + y, b = document.createElement("button"); b.type = "button"; b.dataset.sq = id; if ((x + y) % 2) b.className = "d"; b.dataset.dark = (x + y) % 2 ? "1" : ""; b.tabIndex = r === 7 && f === 4 ? 0 : -1;
    const t = document.createElement("b"); t.setAttribute("aria-hidden", "true"); t.textContent = (r === 7 ? id[0] : "") + (f === 0 ? id[1] : ""); const i = document.createElement("i"); i.setAttribute("aria-hidden", "true"); b.append(i, t); cells[id] = b; board.append(b);
  }
}
function draw() {
  const last = moves.at(-1) || "", can = pick ? game.moves({ square: pick, verbose: true }) : [], king = game.inCheck() ? Object.keys(cells).find((s) => { const p = game.get(s); return p && p.type === "k" && p.color === game.turn(); }) : null;
  for (const [s, b] of Object.entries(cells)) {
    const p = game.get(s), i = b.firstChild, to = can.some((m) => m.to === s), was = s === last.slice(0, 2) || s === last.slice(2, 4);
    b.className = [b.dataset.dark && "d", was && "was", s === pick && "on", s === king && "oh", to && "can", to && p && "has"].filter(Boolean).join(" ");
    i.hidden = !p; i.className = p ? p.color : ""; if (p) { i.style.backgroundPosition = `${WAY.indexOf(p.type) * 20}% ${p.color === "w" ? 0 : 100}%`; i.textContent = board.classList.contains("plain") ? SIGN[p.type] : ""; }
    b.setAttribute("aria-label", `${s}${p ? `, ${p.color === "w" ? "gold" : "gray"} ${NAME[p.type]}` : ""}${s === pick ? ", picked up" : ""}${to ? ", you can go here" : ""}`);
  }
  const list = $("#moves"); list.textContent = ""; const h = game.history(); for (let k = 0; k < h.length; k += 2) { const li = document.createElement("li"); li.textContent = `${h[k]} ${h[k + 1] || ""}`; list.append(li); }
  $("#back").disabled = waiting || !moves.length || foe === "friend"; $("#days").hidden = foe === "friend"; $("#about").textContent = foe === "friend" ? "Make your move, then send the link. They open it, make theirs, and send it back." : "On Mondays we miss things. On Fridays we don’t.";
  $("#send").textContent = foe === "friend" && moves.length && game.turn() !== me ? "Copy the link and send it to them" : "Copy a link to this board";
  document.querySelectorAll("[data-foe]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.foe === foe)); document.querySelectorAll("[data-day]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.day === day)); save();
}
function over() {
  if (!game.isGameOver()) return false;
  if (game.isCheckmate()) { const winner = game.turn() === "w" ? "b" : "w"; words(foe === "friend" ? `Checkmate. ${winner === "w" ? "Gold" : "Gray"} wins. Shake hands.` : winner === me ? SAY.won : SAY.beat); } else words(SAY.draw);
  return true;
}
function answer(m) {
  waiting = false; if (!m) return draw(); const got = game.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); moves.push(m);
  if (!over()) words(game.inCheck() ? any(SAY.check) : got.captured ? `${any(SAY.took)}` : any(SAY.turn)); draw();
}
function ask() {
  const n = ++asked, fen = game.fen(); waiting = true; draw(); const start = Date.now(), done = (m) => { if (n === asked) setTimeout(() => { if (n === asked) answer(m); }, Math.max(0, 550 - (Date.now() - start))); };
  if (old) { old.terminate(); old = null; }
  try { const w = new Worker(new URL("office.js", import.meta.url), { type: "module" }); old = w; w.onmessage = (e) => { done(e.data.move); w.terminate(); }; w.onerror = () => { w.terminate(); setTimeout(() => done(think(fen, day)), 30); }; w.postMessage({ n, fen, day }); } catch { setTimeout(() => done(think(fen, day)), 30); }
}
function go(from, to, promotion) {
  const got = game.move({ from, to, promotion }); moves.push(from + to + (got.promotion || "")); pick = null; $("#sent").textContent = "The whole game’s in the link. Nothing’s kept here.";
  if (over()) return draw();
  if (foe === "friend") { words("Good. Now send them the link."); return draw(); }
  words(game.inCheck() ? any(SAY.checked) : got.captured ? any(SAY.lost) : any(SAY.thinking)); ask();
}
function tap(s) {
  if (!mine()) { if (foe === "friend" && !game.isGameOver()) words("It’s their move. Send them the link."); return; } $("#promote").hidden = true;
  const p = game.get(s), ways = pick ? game.moves({ square: pick, verbose: true }).filter((m) => m.to === s) : [];
  if (ways.length > 1) { wish = [pick, s]; const box = $("#promote div"); box.textContent = ""; for (const t of "qrbn") { const b = document.createElement("button"); b.type = "button"; b.textContent = NAME[t]; b.onclick = () => { $("#promote").hidden = true; go(...wish, t); cells[s].focus(); }; box.append(b); } $("#promote").hidden = false; box.firstChild.focus(); return; }
  if (ways.length) return go(pick, s);
  pick = p && p.color === me && s !== pick ? s : null; draw();
}
function fresh(keep) {
  asked++; waiting = false; if (old) { old.terminate(); old = null; } if (!keep) moves = []; pick = null; $("#promote").hidden = true; rebuild(); lay();
  if (!over()) words(moves.length ? (game.turn() === me ? (foe === "friend" ? `They’ve moved. You’re ${me === "w" ? "gold" : "gray"}.` : any(SAY.turn)) : "Their move.") : foe === "friend" ? (me === "w" ? "You’re gold, so you go first. Make a move and send it." : "They’re gold. Send them the link and they’ll start.") : SAY.start[me === "w" ? 0 : 1]);
  draw(); if (foe === "office" && !game.isGameOver() && game.turn() !== me) ask();
}
board.addEventListener("click", (e) => { const b = e.target.closest("[data-sq]"); if (b) { Object.values(cells).forEach((c) => { c.tabIndex = -1; }); b.tabIndex = 0; tap(b.dataset.sq); } });
board.addEventListener("keydown", (e) => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[e.key]; if (!d) { if (e.key === "Escape") { pick = null; draw(); } return; } const all = [...board.children], i = all.indexOf(document.activeElement); if (i < 0) return; e.preventDefault(); if ((d === -1 && i % 8 === 0) || (d === 1 && i % 8 === 7)) return; const n = all[i + d]; if (n) { all[i].tabIndex = -1; n.tabIndex = 0; n.focus(); } });
document.querySelectorAll("[data-foe]").forEach((b) => { b.onclick = () => { if (foe === b.dataset.foe) return; foe = b.dataset.foe; fresh(); }; });
document.querySelectorAll("[data-day]").forEach((b) => { b.onclick = () => { day = b.dataset.day; draw(); }; });
$("#back").onclick = () => { if (waiting || !moves.length) return; asked++; moves.pop(); if (moves.length && moves.length % 2 !== (me === "w" ? 0 : 1)) moves.pop(); rebuild(); pick = null; words("All right. We didn’t see anything."); draw(); if (game.turn() !== me) ask(); };
$("#turn").onclick = () => { me = me === "w" ? "b" : "w"; fresh(); }; $("#again").onclick = () => fresh();
$("#plain").onclick = (e) => { const on = board.classList.toggle("plain"); e.currentTarget.setAttribute("aria-pressed", on); draw(); };
$("#send").onclick = async () => {
  // a friend opens it from their own side of the board
  const url = location.origin + location.pathname + pack(moves, foe, foe === "friend" ? (me === "w" ? "b" : "w") : me);
  try { await navigator.clipboard.writeText(url); $("#sent").textContent = foe === "friend" ? "Copied. Send it to them. They’ll see the board from their side." : "Copied. Whoever opens it gets this exact board."; } catch { $("#sent").textContent = url; }
};
const start = unpack(location.hash); moves = start.moves; foe = start.foe; me = start.me; fresh(true);
addEventListener("hashchange", () => { const s = unpack(location.hash); if (s.moves.join() === moves.join()) return; moves = s.moves; foe = s.foe; me = s.me; fresh(true); });
