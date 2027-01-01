/* d7 does a lot around here */
import { grid } from "/returns/art.js";
import { ENOUGH, LEAN, MONTHS, MOOD, ROWS, add, sorry, thanks } from "./sums.js";
const $ = (id) => document.getElementById(id), calm = matchMedia("(prefers-reduced-motion: reduce)").matches, cell = {}, field = {}, HIM = grid({ body: "bluegrey", head: "calculator", glasses: "square red" });
let asked = 0, out = false, busy = false, nicely = 0, his = "december looks high.", value = "412", me = null;
/* the sheet */
const el = (t, o = {}, ...kids) => { const e = Object.assign(document.createElement(t), o); e.append(...kids); return e; }, body = $("rows");
const row = (n, ...tds) => { const r = el("tr", {}, el("th", { className: "n", scope: "row", textContent: n })); r.append(...tds); body.append(r); };
row(1, el("td"), ...MONTHS.map((m) => el("td", { className: "m", textContent: m })), el("td", { className: "m", textContent: "all" }));
ROWS.forEach(([name, ...v], i) => row(i + 2, el("td", { className: "a", textContent: name }), ...v.map((x, k) => { const at = `${"BCD"[k]}${i + 2}`, f = el("input", { value: String(x), autocomplete: "off", spellcheck: false, enterKeyHint: "done" }); f.setAttribute("aria-label", `${at}, ${name}, ${MONTHS[k]}`); f.setAttribute("autocapitalize", "off"); field[at] = f; cell[at] = el("td", {}, f); f.dataset.was = f.value; f.onfocus = () => { f.dataset.was = f.value; f.select(); }; f.onchange = () => changed(at); f.onkeydown = (e) => { const d = { Enter: 1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const to = field[`${"BCD"[k]}${i + 2 + d}`]; if (to && !(out && to === field.D7)) to.focus(); else f.blur(); }; return cell[at]; }), sum(`E${i + 2}`)));
row(9, el("td", { className: "a", textContent: "total" }), ..."BCDE".split("").map((c) => sum(`${c}9`))); row(10, el("td", { className: "a", textContent: "each" }), ..."BCDE".split("").map((c) => sum(`${c}10`)));
function sum(at) { cell[at] = el("td", {}, el("output")); return cell[at]; }
cell.D7.className = "hot";
const numbers = () => ROWS.map((_, i) => ["B", "C", "D"].map((c) => field[`${c}${i + 2}`].value));
function work(but = []) { const now = add(numbers(), out); for (const [at, v] of Object.entries(now)) { if (but.includes(at)) continue; const o = cell[at].firstChild; if (o.textContent !== v) o.textContent = v; cell[at].className = v === "#REF!" ? "bad" : ""; } }
const bar = (s) => { if ($("says").textContent !== s) $("says").textContent = s; };
function changed(at) {
  const f = field[at], s = f.value; if (s === f.dataset.was) return; if (thanks(s)) { f.value = f.dataset.was; say(); return; } f.dataset.was = s;
  if (out) { work(); if (sorry(s)) bar("Out. That’s close, but it isn’t the word."); return; } if (busy) return;
  work(); asked = Math.min(ENOUGH, asked + (at === "D7" ? 2 : 1)); bar(at === "D7" && asked < ENOUGH ? "Hey. That’s me." : asked === 1 && nicely ? "Since you asked nicely." : MOOD[asked]); cell.D7.classList.remove("shake"); void cell.D7.offsetWidth; if (asked > 2) cell.D7.classList.add("shake"); if (asked >= ENOUGH) { busy = true; setTimeout(leave, calm ? 0 : 900); }
}
/* off it goes */
const spot = (e) => { const r = e.getBoundingClientRect(), m = $("main").getBoundingClientRect(); return [r.left - m.left, r.top - m.top, r.width, r.height]; }, towel = () => { const [x, y, w, h] = spot($("view")); return [x + w * .70, y + h * .56]; };
const walk = (a, b, ms) => new Promise((ok) => { me.style.transform = `translate(${b[0]}px,${b[1]}px)`; if (calm) return ok(); me.classList.add("walk"); const q = me.animate([{ transform: `translate(${a[0]}px,${a[1]}px)` }, { transform: `translate(${b[0]}px,${b[1]}px)` }], { duration: ms }); q.onfinish = () => { me.classList.remove("walk"); ok(); }; });
async function leave() {
  value = field.D7.value; field.D7.blur(); const [x, y, w, h] = spot(cell.D7); me = el("div", { id: "d7" }, el("span", { textContent: value.slice(0, 6) }), el("i"), el("i")); me.style.width = `${w}px`; me.style.height = `${h}px`; me.style.transform = `translate(${x}px,${y}px)`; $("main").append(me); out = true; cell.D7.className = "out"; field.D7.tabIndex = -1; bar("Out. Back when somebody says thank you.");
  const fall = add(numbers(), true); LEAN.forEach((at, i) => setTimeout(() => { if (out) { cell[at].firstChild.textContent = fall[at]; cell[at].className = "bad"; } }, calm ? 0 : 700 + i * 240));
  await walk([x, y], towel(), 2600); me.classList.add("down"); his = "has anybody seen d7?"; paint(); $("thanks").hidden = $("poster").hidden = false; busy = false;
}
/* there you are */
async function say() {
  if (!out || busy) { bar(out ? "Coming." : "You’re welcome."); return; } busy = true; nicely++; $("thanks").hidden = true; bar("Coming."); his = "oh. there you are."; paint(); me.classList.remove("down"); const [x, y] = spot(cell.D7); await walk(towel(), [x, y], 1900); me.remove(); me = null; out = false; asked = 0; cell.D7.className = "hot"; field.D7.tabIndex = 0; work(); bar("That’s all I wanted."); setTimeout(() => { his = "december still looks high."; paint(); }, 2600); busy = false;
}
/* the accountant, looking the wrong way, next to a beach */
function beach(c, W, y0, H, x0) { const sd = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }; c.fillStyle = "#f3d9a2"; c.fillRect(x0, y0, W - x0, H); for (let i = 0; i < 260; i++) { c.fillStyle = i % 3 ? "#ecd092" : "#f8e3b6"; c.fillRect(x0 + sd(i * 2.3) * (W - x0), y0 + sd(i * 5.1) * H, 6, 6); } for (let x = x0; x < W; x += 24) { const e = y0 + 96 + Math.round(Math.sin(x * .013) * 2.4 + Math.sin(x * .031) * 1.6) * 8; for (const [a, b, k] of [[y0, e, "#5cc3c9"], [e - 50, e - 24, "#7fd6d6"], [e, e + 16, "#fffaf0"], [e + 16, e + 36, "#e2c486"]]) { c.fillStyle = k; c.fillRect(x, a, Math.min(24, W - x), b - a); } } }
const man = (c, x, y, z, left) => HIM.forEach((r, j) => r.forEach((v, i) => { if (v) { c.fillStyle = v; c.fillRect(x + (left ? 31 - i : i) * z, y + j * z, z, z); } }));
function paint() {
  const c = $("view").getContext("2d"), W = 1080, H = 430; c.fillStyle = "#ffeecb"; c.fillRect(0, 0, W, H); c.fillStyle = "#fbe7bf"; for (let x = 0; x < W; x += 72) c.fillRect(x, 0, 36, H); c.fillStyle = "#c98a4a"; c.fillRect(0, 366, W, 64); beach(c, W, 0, H, 600); c.fillStyle = "#13204d"; c.fillRect(592, 0, 8, H);
  man(c, 314, 400 - 32 * 8, 8, true); let z = 54; c.font = `700 ${z}px Jost`; const w0 = Math.min(540, c.measureText(his).width + 44); while (c.measureText(his).width > 496) c.font = `700 ${--z}px Jost`; const w = Math.min(w0, c.measureText(his).width + 44); c.fillStyle = "#13204d"; c.fillRect(20, 20, w + 12, 92); c.fillStyle = "#fffaf0"; c.fillRect(26, 26, w, 80); c.fillRect(Math.min(w - 20, 400), 104, 24, 26); c.fillStyle = "#13204d"; c.textBaseline = "alphabetic"; c.fillText(his, 48, 66 + z * .34); $("him").textContent = `The accountant says: ${his}`;
}
/* have you seen it? */
function poster() {
  const v = document.createElement("canvas"); v.width = 1080; v.height = 1350; const c = v.getContext("2d"); c.fillStyle = "#fffaf0"; c.fillRect(0, 0, 1080, 1350); c.fillStyle = "#13204d"; c.textBaseline = "alphabetic"; const t = (s, y, z, col = "#13204d", x = 60) => { c.font = `700 ${z}px Jost`; while (c.measureText(s).width > 960) c.font = `700 ${--z}px Jost`; c.fillStyle = col; c.fillText(s, x, y); };
  t("have you seen d7?", 168, 190); c.fillStyle = "#c92c12"; c.fillRect(260, 240, 560, 290); c.fillStyle = "#ffb81f"; c.fillRect(282, 262, 516, 246); c.fillStyle = "#13204d"; c.font = "700 170px Jost"; c.textAlign = "right"; c.fillText(value.slice(0, 5) || "412", 764, 446); c.textAlign = "left"; for (const x of [420, 640]) { c.fillRect(x, 530, 26, 86); c.fillRect(x, 596, 58, 22); }
  t(`orange. answers to ${value.slice(0, 9) || "412"}.`, 730, 76); t("last seen between c7 and e7.", 826, 76); t("five other cells can’t cope.", 922, 76); t("if you find him, say thank you.", 1018, 76, "#c92c12"); c.fillStyle = "#dfe6f6"; c.fillRect(0, 1080, 1080, 270); man(c, 780, 1350 - 32 * 8, 8, true); t("officenoun.xyz/d7", 1236, 66); return v;
}
$("thanks").onclick = say; $("poster").onclick = async () => { const f = new File([await new Promise((ok) => poster().toBlob(ok, "image/png"))], "have-you-seen-d7.png", { type: "image/png" }); if (matchMedia("(pointer: coarse)").matches && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* they changed their mind */ } return; } const a = el("a", { href: URL.createObjectURL(f), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); };
addEventListener("resize", () => { if (me && !busy) { const [x, y] = towel(); me.style.transform = `translate(${x}px,${y}px)`; } });
await document.fonts.load("700 60px Jost").catch(() => {}); work(); bar(MOOD[0]); paint(); window.d7 = { get out() { return out; }, get asked() { return asked; }, get busy() { return busy; }, poster };
