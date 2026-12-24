/* A pattern turned into words and pictures, as strings. The build bakes the first one in; the page draws the rest. */
import { phrase, words, cloth, both, inches, beadInches, knit, link, BEADS, COUNTS, SKEIN, lab } from "./pattern.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fill = (d) => `<path d="${d}" fill="currentColor"/>`, line = (d) => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6"/>`;
/* eighteen shapes that stay different when they're small and black. he never needs more than sixteen */
export const SYMBOLS = [
  fill("M10 4a6 6 0 1 1-.01 0z"), line("M5 5L15 15M15 5L5 15"), fill("M10 3L17 16H3z"), line("M10 3V17M3 10H17"), fill("M5 5H15V15H5z"), line("M10 4.5a5.5 5.5 0 1 1-.01 0z"),
  fill("M10 2L17 10L10 18L3 10z"), line("M4 16L16 4"), line("M4 6H16L10 16z"), line("M4 7H16M4 13H16"), line("M4 5H16M10 5V17"), line("M5 3V15H17"),
  fill("M3 8h5v5H3zM12 8h5v5h-5z"), line("M5 5H15V15H5z"), line("M7 3V17M13 3V17"), line("M10 3V17M4 6.5L16 13.5M16 6.5L4 13.5"), line("M4 13L10 6L16 13"), fill("M4 4H16L4 16z")
];
const light = (c) => lab(c)[0] > 55;

export const who = (p) => ["head", "glasses", "body"].map((part) => phrase(part, p.who[part])).join(", ");

export function noun(p) {
  let out = "";
  p.cells.forEach((row, y) => { for (let x = 0; x < 32;) { let e = x + 1; while (e < 32 && row[e] === row[x]) e++; if (row[x] >= 0) out += `<path fill="${p.colors[row[x]].c}" d="M${x} ${y}h${e - x}v1h${x - e}z"/>`; x = e; } });
  return `<svg viewBox="0 0 32 32" shape-rendering="crispEdges" role="img" aria-label="${esc("him: " + who(p))}">${out}</svg>`;
}

/* 32 by 32. heavy lines every ten counted from the middle (after squares 6, 16 and 26), arrows at the middle */
export const HEAVY = [0, 6, 16, 26, 32], NUMBERED = [1, 6, 16, 26, 32];
export function chart(p, aspect = 1) {
  const h = 20, w = Math.round(20 * aspect * 100) / 100, m = 30, W = 32 * w, H = 32 * h, n = (v) => Math.round(v * 100) / 100;
  let squares = "", marks = "", thin = "", heavy = "", text = "";
  p.cells.forEach((row, y) => row.forEach((v, x) => {
    if (v < 0) return;
    const c = p.colors[v].c;
    squares += `<rect class="c" x="${n(x * w)}" y="${y * h}" width="${w}" height="${h}" fill="${c}"/>`;
    marks += `<use href="#y${v}" class="${light(c) ? "k" : "w"}" x="${n(x * w + (w - 20) / 2)}" y="${y * h}" width="20" height="20"/>`;
  }));
  for (let i = 0; i <= 32; i++) {
    const d = `M${n(i * w)} 0V${H}M0 ${i * h}H${n(W)}`;
    if (HEAVY.includes(i)) heavy += d; else thin += d;
  }
  for (const i of NUMBERED) text += `<text x="${n((i - .5) * w)}" y="-7" text-anchor="middle">${i}</text><text x="-6" y="${(i - .5) * h + 5}" text-anchor="end">${i}</text>`;
  const arrows = `<path d="M${n(16 * w - 7)} ${H + 14}L${n(16 * w)} ${H + 2}L${n(16 * w + 7)} ${H + 14}zM${n(W + 14)} ${16 * h - 7}L${n(W + 2)} ${16 * h}L${n(W + 14)} ${16 * h + 7}z"/><path d="M${n(16 * w - 7)} -30L${n(16 * w)} -21L${n(16 * w + 7)} -30zM-30 ${16 * h - 7}L-21 ${16 * h}L-30 ${16 * h + 7}z"/>`;
  return `<svg viewBox="${-m} ${-m} ${n(W + m + 16)} ${H + m + 16}" role="img" aria-label="${esc("chart, 32 by 32 squares, " + p.total + " to stitch. " + who(p) + ". the rows are written out below the list.")}"><defs>${p.colors.map((c, i) => `<symbol id="y${i}" viewBox="0 0 20 20">${SYMBOLS[i]}</symbol>`).join("")}</defs>${squares}<path class="thin" d="${thin}"/>${marks}<path class="heavy" d="${heavy}"/><g class="nums">${text}${arrows}</g></svg>`;
}

const meters = (m) => m.toFixed(1) + " m (" + (Math.ceil(m * 1.0936 * 10) / 10).toFixed(1) + " yd)";
export function list(p) {
  return p.colors.map((c, i) => `<li><svg class="sw" viewBox="0 0 20 20" aria-hidden="true"><rect class="c" width="20" height="20" fill="${c.c}"/><g class="${light(c.c) ? "k" : "w"}">${SYMBOLS[i]}</g></svg><span><b>${esc(c.name)}</b><br>${c.n} ${c.n === 1 ? "stitch" : "stitches"}. ${meters(c.m)}.</span></li>`).join("");
}
export const threadNote = () => `take this to the shop and match it by eye. the lengths are for two strands on 14-count, with some to spare. a skein gives about ${SKEIN} m of two strands, so one of each color is plenty.`;
/* one line for each kind of part */
export function lines(p) {
  const out = [`body: ${p.part.body} stitches. start here. he can't complain from the neck down.`, `head: ${p.part.head} stitches. the long evenings. put something on.`, `glasses: ${p.part.glasses} stitches. from here on he can see how you're doing.`];
  if (p.whites) out.push(`whites of the eyes: ${p.whites} stitches. do these last, so he can't watch.`);
  return out.map((t) => `<li>${t}</li>`).join("");
}
export function near(p, joined) {
  if (!p.near.length && !joined) return "";
  if (joined) return "nearly-the-same shades are counted as one color.";
  const name = (c) => p.colors.find((x) => x.c === c).name;
  return "some of these are nearly the same: " + p.near.map(([a, b]) => name(a) + " and " + name(b)).join("; ") + ".";
}
export const rows = (p) => p.cells.map((_, y) => `<li>${esc(words(p, y))}</li>`).join("");

export function cloths(p) {
  return `<thead><tr><th>cloth</th><th>the whole chart, each way</th></tr></thead><tbody>${COUNTS.map(([n, c]) => `<tr><th scope="row">${n}</th><td>${both(inches(32, c))}</td></tr>`).join("")}${BEADS.map(([n, mm]) => `<tr><th scope="row">${n}</th><td>${both(beadInches(32, mm))}</td></tr>`).join("")}</tbody>`;
}
export function sizeNote(p) {
  return `that's all 32 squares. the part you stitch is ${p.wide} wide and ${p.high} high. leave 3 in (8 cm) of cloth all round for the frame. beads: ${p.total} of them, and ${p.wide <= 29 && p.high <= 29 ? "he fits on one 29 by 29 pegboard" : "he's too big for one 29 by 29 pegboard, so join two or more"}.`;
}
export function knitNote(stitches, rowsPer) {
  const k = knit(stitches, rowsPer);
  return k ? `knitted at that gauge he's ${both(k.wide)} wide and ${both(k.high)} high. the chart is stretched to match.` : "";
}
export function ground(p) {
  return `the white around him isn't stitched. use ${cloth(p)[0]} cloth: on white, his whites would get lost.`;
}
export function foot(p, joined, gauge) {
  const k = gauge && knit(...gauge), url = link(p.who) + (joined ? "&join=1" : "");
  return `<p>${p.total} stitches in ${p.colors.length} colors. 32 by 32 squares: ${both(inches(32, 14))} on 14-count, ${both(beadInches(32, 5))} in 5 mm beads. ${ground(p)}${k ? " chart stretched for knitting: " + both(k.wide) + " by " + both(k.high) + "." : ""}</p><p class="url">${esc(url)}</p><p><b>CC0. it's yours. sell the cushion if you like.</b></p>`;
}
/* every slot on the page, by id */
export function slots(p, { joined = false, gauge = null } = {}) {
  const k = gauge && knit(...gauge);
  return {
    big: noun(p), grid: chart(p, k ? k.stretch : 1), colors: list(p), thread: threadNote(), lines: lines(p), near: near(p, joined), rows: rows(p),
    sizes: cloths(p), sizenote: sizeNote(p), knitnote: gauge ? knitNote(...gauge) : "", ground: ground(p), foot: foot(p, joined, gauge), title: who(p)
  };
}
