/* The pets department: any animal, in its own colors, on a staff badge. Pure: nothing here touches the page.
   A pet is { kind, name, does, main, second, eyes, wall, marks }. The heads are official Nouns art, CC0, repainted. */
export const W = 1200, H = 1500, HOME = "https://officenoun.xyz/pets/", ROOM = "#pets";
const INK = "#13204d", CREAM = "#ffeecb", CORAL = "#ff5f3f";
/* taken down by the desk, by message id */
export const HIDE = [];
/* [id, the noun head, which of its colors are the coat, which are the lighter part, the coat it comes with, the lighter part it comes with] */
export const KINDS = [
  ["cat", "cat", ["1f1d29"], ["caeff9", "7cc4f2"]], ["dog", "dog", ["7e5243", "4d271b"], ["f38b7c"]], ["rabbit", "rabbit", ["abaaa8", "807f7e"], []], ["duck", "duck", ["ffffff"], []],
  ["fish", "goldfish", ["ffae1a"], ["fe500c"]], ["mouse", "mouse", ["807f7e"], ["1f1d29"]], ["chicken", "chicken", ["f9f4e6"], []], ["snake", "green snake", ["8dd122", "27a463"], ["c4da53"]],
  ["lizard", "chameleon", ["34ac80", "068940"], ["c4da53"]], ["bird", "raven", ["1f1d29", "343235"], []], ["owl", "owl", ["f39d44", "db8323"], ["f9f5e9", "eeb78c"]], ["otter", "otter", ["85634f"], ["d0aea9"]],
  ["crab", "crab", ["f98f30"], []], ["frog", "frog", ["4bea69"], ["70e890"]], ["horse", "horse deepfried", ["d4a015", "d08b11"], ["c16710"]], ["goat", "goat", ["9d8e6e"], ["7d635e"]],
  ["cow", "cow", ["eff2fa"], ["feb9d5"]], ["guinea pig", "capybara", ["d56333"], ["a86f60"]], ["fox", "fox", ["f78a18"], ["ffffff"]], ["bear", "bear", ["85634f"], ["5a423f"]]
];
/* a color for everything. the first means "however it comes" */
export const COATS = [["as it comes", ""], ["black", "1f1d26"], ["white", "ffffff"], ["gray", "8d8f98"], ["silver", "c3c6ce"], ["ginger", "e58a3a"], ["brown", "8b6b52"], ["chocolate", "5a3b2c"], ["cream", "f0dcb8"], ["gold", "ffb81f"], ["green", "5ed06a"], ["blue", "8fb4ff"]];
export const EYES = [["black", "000000"], ["red", "f3322c"], ["green", "6fbf95"], ["yellow", "f2c230"], ["blue", "2b83f6"], ["brown", "8a5a34"], ["pink", "ff638d"], ["orange", "fe500c"]];
export const WALLS = [["sun", "#ffb81f"], ["coral", "#ff5f3f"], ["mint", "#79d3bd"], ["sky", "#8fb4ff"], ["pink", "#ff9fb0"], ["violet", "#b79bff"], ["grass", "#5ed06a"], ["night", "#33488f"]];
/* things a photo tells you that a color can't */
export const MARKS = [["stripes", "stripes"], ["patches", "patches"], ["blaze", "a white stripe down the nose"], ["bib", "a white chest"], ["moustache", "a moustache"]];

export const clean = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>"]/g, "").replace(/\s+/g, " ").trim().slice(0, n);
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"), low = (s) => s.toLocaleLowerCase("en");
const h32 = (s) => { let h = 2166136261; for (const c of low(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h ^ h >>> 13) >>> 0; };
const rgb = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (a) => a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
const mix = (a, b, k) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * k)); }, light = (h) => { const [r, g, b] = rgb(h); return (r * 3 + g * 6 + b) / 10; };
/* the same color, further along: darker, unless it's already dark */
export const shade = (h, k = .34) => light(h) < 64 ? mix(h, "8d8f98", k) : mix(h, "1f1512", k);

/* one of the official pictures, unpacked onto a 32 x 32 grid of palette numbers */
export function unpack(data, g = Array.from({ length: 32 }, () => new Array(32).fill(0))) {
  const b = data.replace(/^0x/, "").match(/../g).map((x) => parseInt(x, 16)), right = b[2], left = b[4]; let x = left, y = b[1];
  for (let i = 5; i < b.length; i += 2) for (let q = b[i]; q > 0; q--) { if (b[i + 1]) g[y][x] = b[i + 1]; if (++x >= right) { x = left; y++; } } return g;
}
const find = (list, name) => { const w = low(name).replace(/[-_]/g, " "), e = list.find(([n]) => low(n).replace(/[-_]/g, " ").replace(/^(head|body|glasses) /, "") === w); if (!e) throw new Error("no " + name); return e[1]; };
/* the animal, as a 32 x 32 grid of colors. staff is window.OfficeStaffData */
export function paint(staff, p) {
  const k = KINDS.find((x) => x[0] === p.kind) || KINDS[0], P = (n) => n ? staff.palette[n] : "", head = unpack(find(staff.images.heads, k[1])).map((r) => r.map(P)), body = unpack(find(staff.images.bodies, "foggrey")).map((r) => r.map(P)), specs = unpack(find(staff.images.glasses, "square black")).map((r) => r.map(P));
  const main = p.main || k[2][0], second = p.second || (p.main ? (light(p.main) < 200 ? "ffffff" : mix(p.main, "1f1512", .16)) : k[3][0] || mix(k[2][0], "ffffff", .55)), dark = shade(main), has = (m) => (p.marks || []).includes(m), seed = h32(p.name + p.kind);
  const noise = (x, y) => { const f = (a, b) => { const h = Math.imul(a * 73856093 ^ b * 19349663 ^ seed, 2654435761) >>> 0; return h / 4294967296; }, u = x / 4.2, v = y / 4.2, i = Math.floor(u), j = Math.floor(v), s = (t) => t * t * (3 - 2 * t), a = s(u - i), b = s(v - j); return (f(i, j) * (1 - a) + f(i + 1, j) * a) * (1 - b) + (f(i, j + 1) * (1 - a) + f(i + 1, j + 1) * a) * b; };
  const coat = (x, y, base, on) => { let c = base; if (has("stripes") && (y < 11 ? (x + (y > 8 ? 1 : 0)) % 4 < 2 && y > 5 : y % 3 === 0 && (x < 12 || x > 20))) c = shade(base, on ? .5 : .5); if (has("patches") && noise(x, y) > .56) c = light(main) > 170 ? "1f1d26" : "ffffff"; return c; };
  const g = Array.from({ length: 32 }, () => new Array(32).fill(""));
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    let c = body[y][x]; if (c) { c = coat(x, y, x > 21 ? dark : main, 1); if (has("bib") && x > 11 && x < 20) c = "ffffff"; }
    const h = head[y][x]; if (h) { c = h; const i = k[2].indexOf(h), j = k[3].indexOf(h); if (i >= 0) c = coat(x, y, i ? (p.main ? dark : h) : main, 0); else if (j >= 0) c = p.kind === "cat" && y < 10 && (p.main || p.second) ? "e9b8a6" : p.second || p.main ? (j ? mix(second, "1f1512", .06) : second) : h; }
    const inHead = !!h; if (inHead && has("blaze") && Math.abs(x - 16) <= (y < 8 ? 0 : 1) && y > 5 && y < 17) c = "ffffff"; if (inHead && has("moustache") && ((y === 18 && x > 11 && x < 22) || (y === 19 && x > 12 && x < 21 && x !== 16 && x !== 17) || (y === 17 && (x === 11 || x === 22)))) c = light(main) < 90 && !has("bib") ? "ffffff" : "1f1d26";
    const s = specs[y][x]; if (s) { const lens = (x > 10 && x < 15) || (x > 17 && x < 22); c = lens && y > 11 && y < 16 ? s : p.eyes || "000000"; }
    g[y][x] = c;
  }
  return g;
}
export const art = (g) => { const by = {}; g.forEach((r, y) => { for (let x = 0; x < 32;) { const c = r[x]; let e = x + 1; while (e < 32 && r[e] === c) e++; if (c) by[c] = (by[c] || "") + `M${x} ${y}h${e - x}v1h${x - e}z`; x = e; } }); return Object.entries(by).map(([c, d]) => `<path fill="#${c}" d="${d}"/>`).join(""); };

/* ---- the job: whatever it does all day, with a title in front of it ---- */
const RANK = ["director of %", "head of %", "vice president, %", "chief of %", "acting manager, %", "inspector, %", "night shift, %", "senior %, first class", "assistant to the moon, %", "%, whenever possible"];
const IRR = { lies: "lying", ties: "tying", dies: "dying", is: "being", has: "having", does: "doing", goes: "going", sees: "seeing", flees: "fleeing", begins: "beginning", forgets: "forgetting", quits: "quitting" };
export function doing(s) {
  let t = clean(s, 60).replace(/[.!?]+$/, "").replace(/^(he|she|it|they)('s|\s+is)?\s+/i, "").replace(/^(just|mostly|only|always)\s+/i, ""); if (!t) return ""; const w = t.split(" "), a = low(w[0]); if (/ing$/.test(a)) return t;
  const one = (v) => IRR[v] || IRR[v + "s"] || (/(ss|sh|ch|x|zz)es$/.test(v) ? v.slice(0, -2) + "ing" : /ies$/.test(v) ? v.slice(0, -3) + "ying" : /[^s]s$/.test(v) ? (/[^aeiou]es$/.test(v) ? v.slice(0, -2) + "ing" : /^[^aeiou]*[aeiou][^aeiouwxy]s$/.test(v) ? v.slice(0, -1) + v[v.length - 2] + "ing" : v.slice(0, -1) + "ing") : v), r = one(a); if (r === a) return t; w[0] = r;
  for (let i = 1; i < w.length - 1; i++) if (w[i] === "and" && /[^s]s$/.test(w[i + 1])) w[i + 1] = one(low(w[i + 1])); return w.join(" ");
}
const IDLE = ["sitting on it", "looking out of the window", "being somewhere else", "warm laundry", "the good chair", "snacks", "staring", "first impressions"];
export const jobFor = (p, turn = 0) => { const n = h32(p.name + "." + p.kind), d = low(doing(p.does) || IDLE[(n >>> 5) % IDLE.length]); return RANK[(n + turn) % RANK.length].replace("%", d); };
export const RANKS = RANK.length;

/* ---- a pet fits in a link ---- */
const at = (list, v, i = 1) => Math.max(0, list.findIndex((x) => x[i] === v));
export function make(p) { const kind = KINDS.some((k) => k[0] === p.kind) ? p.kind : "cat", pick = (l, v) => l.some((x) => x[1] === v) ? v : l[0][1]; return { kind, name: clean(p.name, 24) || "somebody", does: clean(p.does, 60), main: pick(COATS, p.main), second: pick(COATS, p.second), eyes: pick(EYES, p.eyes), wall: pick(WALLS, p.wall), marks: MARKS.map((m) => m[0]).filter((m) => (p.marks || []).includes(m)), turn: Math.max(0, Math.min(RANK.length - 1, p.turn | 0)) }; }
const enc = (s) => encodeURIComponent(s).replace(/[.!'()*~]/g, (x) => "%" + x.charCodeAt(0).toString(16).toUpperCase());
export function keyOf(q) { const p = make(q); return [enc(p.name), enc(p.does), [at(KINDS, p.kind, 0), at(COATS, p.main), at(COATS, p.second), at(EYES, p.eyes), at(WALLS, p.wall), MARKS.reduce((t, m, i) => t + (p.marks.includes(m[0]) ? 1 << i : 0), 0), p.turn].map((n) => n.toString(36)).join("-")].join("."); }
export function parse(key) {
  const a = String(key || "").replace(/^#/, "").split("."), d = (x) => { try { return decodeURIComponent(x || ""); } catch { return ""; } }; if (a.length !== 3 || !clean(d(a[0]), 24)) return null; const n = a[2].split("-").map((x) => /^[0-9a-z]{1,2}$/.test(x) ? parseInt(x, 36) : -1); if (n.length !== 7 || n.some((x) => x < 0)) return null;
  const v = (l, i, j = 1) => (l[i] || l[0])[j]; return make({ name: d(a[0]), does: d(a[1]), kind: v(KINDS, n[0], 0), main: v(COATS, n[1]), second: v(COATS, n[2]), eyes: v(EYES, n[3]), wall: v(WALLS, n[4]), marks: MARKS.filter((_, i) => n[5] >> i & 1).map((m) => m[0]), turn: n[6] });
}
/* ---- the badge ---- */
const T = (x, y, z, s, f, w = 700, a = "start", ls = -.045) => `<text x="${x}" y="${Math.round(y * 10) / 10}" font-family="Jost" font-weight="${w}" font-size="${Math.round(z * 10) / 10}" letter-spacing="${Math.round(z * ls * 10) / 10}" text-anchor="${a}" fill="${f}">${esc(s)}</text>`;
const wide = (s) => [...s].reduce((t, c) => t + (/[iljI.,' ]/.test(c) ? .27 : /[ftr]/.test(c) ? .36 : /[mwMW]/.test(c) ? .84 : /[\u2e80-\uffff]/.test(c) ? 1.05 : .57), 0), fit = (s, max, w) => Math.min(max, w / Math.max(.4, wide(s)));
export function badge(q, picture) {
  const p = make(q), n = low(p.name), job = jobFor(p, p.turn), z = fit(n, 190, 1000), sp = [...job.matchAll(/ /g)].map((m) => m.index); let L = [job]; if (wide(job) > 11) { let b = null; for (const i of sp) { const l = [job.slice(0, i), job.slice(i + 1)], m = Math.max(...l.map(wide)) - (job[i - 1] === "," ? 3 : 0); if (!b || m < b.m) b = { m, l }; } if (b) L = b.l; } const jz = Math.min(...L.map((l) => fit(l, 80, 1000))), y = 940 + z * .84, dip = /[gjpqy]/.test(n) ? .3 : .14;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="${INK}"/><rect x="524" width="54" height="130" fill="${CORAL}"/><rect x="622" width="54" height="130" fill="${CORAL}"/><rect x="82" y="114" width="1060" height="1344" fill="#0b1533"/><rect x="70" y="100" width="1060" height="1344" fill="${CREAM}"/><rect x="480" y="130" width="240" height="36" rx="18" fill="${INK}"/><rect x="70" y="196" width="1060" height="736" fill="${p.wall}"/>`
    + `<g transform="translate(${600 - 16 * 22.4} ${932 - 32 * 22.4}) scale(22.4)" shape-rendering="crispEdges">${picture}</g>` + T(122, y, z, n, INK) + L.map((l, i) => T(126, y + z * dip + 76 * (jz / 80) + 12 + i * jz * 1.04, jz, l, p.wall === "#ff5f3f" ? "#33488f" : CORAL, 700, "start", -.036)).join("") + `<rect x="122" y="1366" width="956" height="4" fill="${INK}"/>` + T(122, 1416, 36, "office noun, pets department", INK, 500, "start", -.02) + T(1078, 1416, 36, "officenoun.xyz/pets", INK, 500, "end", -.02) + "</svg>";
}
/* ---- the wall: badges people have hung up, newest first. one name and kind each ---- */
const LINK = /officenoun\.xyz\/pets\/#([^\s"<>]+)/;
export function read(messages, hide = HIDE) {
  const by = new Map(); for (const m of [...(messages || [])].sort((a, b) => a.seq - b.seq)) { if (!m.body || m.hidden || m.parent || m.via || !m.from || m.from.kind === "robot" || hide.includes(m.id)) continue; const k = LINK.exec(m.body), p = k && parse(k[1]); if (p) by.set(low(p.name) + "." + p.kind, { id: m.id, at: Date.parse(m.at), key: k[1], pet: p }); }
  return [...by.values()].sort((a, b) => b.at - a.at);
}
/* the wall can be read by anybody, so no phone numbers or emails */
export const tooPrivate = (s) => { const t = clean(s, 80); return /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(t) ? "email address" : (t.match(/\d/g) || []).length >= 7 ? "phone number" : ""; };
