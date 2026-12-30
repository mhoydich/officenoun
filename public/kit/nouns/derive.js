// derive.js · CC0 · turns a Noun into a ui kit.
//
// the head gives the main color. the body gives the second. the glasses give the third.
// the corners are the outline of the top of his head, step by step.
// every pair of colors is moved until it can be read (WCAG AA), in light and in dark.
//
//   import { dress, kit, sheet } from "https://officenoun.xyz/kit/nouns/derive.js";
//   const grid = dress(parts, palette);          // 32 rows of 32: a hex, or null
//   const k = kit(parts, palette);               // { light, dark, corner, ... }
//   const css = sheet(k, ".ou");                 // paste it anywhere
//
// no network calls, no page access. it runs in a browser, in node, anywhere.

// ---- the drawing ----
export function decode(data) {
  const s = data.replace(/^0x/, ""), n = i => parseInt(s.slice(i, i + 2), 16);
  const top = n(2), right = n(4), left = n(8), out = Array.from({ length: 32 }, () => Array(32).fill(0));
  let x = left, y = top;
  for (let i = 10; i < s.length; i += 4) {
    const c = n(i + 2);
    for (let k = n(i); k > 0; k--) { if (c && y < 32 && x < 32) out[y][x] = c; if (++x === right) { x = left; y++; } }
  }
  return out;
}
export function dress(parts, palette) {
  const grid = Array.from({ length: 32 }, () => Array(32).fill(null));
  for (const p of [parts.body, parts.accessory, parts.head, parts.glasses]) {
    if (!p) continue;
    decode(p).forEach((row, y) => row.forEach((c, x) => { if (c) grid[y][x] = palette[c]; }));
  }
  return grid;
}

// ---- color ----
const lin = c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const gam = c => c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055;
const rgb = h => [0, 2, 4].map(i => lin(parseInt(h.slice(i, i + 2), 16) / 255));
export const luminance = h => { const [r, g, b] = rgb(h); return .2126 * r + .7152 * g + .0722 * b; };
export const contrast = (a, b) => { const x = luminance(a), y = luminance(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
export function oklch(h) {
  const [r, g, b] = rgb(h);
  const l = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b), m = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b), s = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + .4505937099 * s, B = .0259040371 * l + .7827717662 * m - .808675766 * s;
  return [.2104542553 * l + .793617785 * m - .0040720468 * s, Math.hypot(A, B), (Math.atan2(B, A) * 180 / Math.PI + 360) % 360];
}
const raw = (L, C, H) => {
  const a = C * Math.cos(H * Math.PI / 180), b = C * Math.sin(H * Math.PI / 180);
  const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s];
};
export function hex(L, C, H) {
  L = Math.min(1, Math.max(0, L));
  let v = raw(L, C, H);
  while (C > 0 && v.some(c => c < -.0005 || c > 1.0005)) { C = Math.max(0, C - .004); v = raw(L, C, H); }
  return v.map(c => Math.round(gam(Math.min(1, Math.max(0, c))) * 255).toString(16).padStart(2, "0")).join("");
}
const far = (a, b) => { const [l, c, h] = oklch(a), [L, C, H] = oklch(b), r = Math.PI / 180; return Math.hypot(l - L, c * Math.cos(h * r) - C * Math.cos(H * r), c * Math.sin(h * r) - C * Math.sin(H * r)); };
export { far };
// walk a color lighter or darker until it reads against every one of these
export function until(color, against, min) {
  const list = [].concat(against), [L, C, H] = oklch(color), dark = luminance(list[0]) > .18;
  if (list.every(x => contrast(color, x) >= min)) return color;
  for (let i = 1; i <= 100; i++) { const c = hex(L + (dark ? -.01 : .01) * i, C, H); if (list.every(x => contrast(c, x) >= min)) return c; }
  return dark ? "000000" : "ffffff";
}

// the colors in one part, the strongest first
export function colors(data, palette) {
  const n = {};
  decode(data).forEach(r => r.forEach(c => { if (c) n[palette[c]] = (n[palette[c]] || 0) + 1; }));
  return Object.entries(n).map(([h, count]) => { const [L, C, H] = oklch(h); return { hex: h, count, L, C, H, pull: count ** .6 * (C + .015) * (L < .32 ? .45 : L > .955 ? .35 : 1) }; }).sort((a, b) => b.pull - a.pull);
}

// ---- the corner ---- how far in each of the first six rows starts, from the top left of the head
export function trace(head) {
  const rows = decode(head).map(r => { const a = r.findIndex(Boolean); return a < 0 ? null : { a, n: r.filter(Boolean).length }; });
  const wide = Math.max(...rows.map(r => r ? r.n : 0));
  const y = rows.findIndex(r => r && r.n >= wide * .42);                  // where the head proper begins, under any stalk or ear
  const seen = rows.slice(y, y + 9).filter(Boolean), edge = Math.min(...seen.map(r => r.a));
  const steps = seen.slice(0, 6).map(r => r.a - edge);
  while (steps.length < 6) steps.push(0);
  for (let i = 4; i >= 0; i--) steps[i] = Math.max(steps[i], steps[i + 1]); // a corner only ever goes out
  const last = steps[5];
  return { x: edge + last, y, steps: steps.map(v => Math.min(6, v - last)) };
}
export const corner = head => trace(head).steps;

// ---- the kit ----
export function kit(parts, palette) {
  const heads = colors(parts.head, palette), body = colors(parts.body, palette)[0].hex;
  const specs = colors(parts.glasses, palette).filter(c => c.hex !== "ffffff" && c.hex !== "000000");
  const extra = parts.accessory ? colors(parts.accessory, palette).filter(c => c.C > .06) : [];
  // a head that's nearly all black or gray stays that way, whatever color his whiskers are
  const all = heads.reduce((n, c) => n + c.count, 0), dull = heads.filter(c => c.C < .035 && c.L < .62).sort((a, b) => b.count - a.count);
  const gray = heads[0].C < .035 || (dull.length > 0 && dull.reduce((n, c) => n + c.count, 0) > all * .5 && heads[0].count < all * .2);
  const main = gray ? (dull[0] || heads.find(c => c.L < .75) || heads[0]).hex : heads[0].hex;
  const second = body;
  const third = [...specs, ...extra, ...heads.slice(1)].map(c => c.hex).find(c => far(c, main) > .12 && far(c, second) > .12) || (specs[0] || heads[1] || heads[0]).hex;
  const [, C, H] = oklch(gray ? second : main);
  const on = c => ["ffffff", hex(.2, Math.min(C * .4, .045), H), "000000"].find(t => contrast(t, c) >= 4.5);
  const make = dark => {
    const t = Math.min(C, .14), bg = dark ? hex(.185, t * .22, H) : hex(.972, t * .11, H), gray2 = dark ? hex(.235, t * .26, H) : hex(.935, t * .24, H), card = dark ? hex(.27, t * .27, H) : hex(.995, t * .03, H);
    const face = [bg, gray2, card], ink = until(dark ? hex(.965, t * .08, H) : hex(.235, t * .4, H), face, 7);
    // a fill has to stand off the page a little, so a near-white or near-black one gives way
    const lift = (c, min) => contrast(c, bg) >= min ? c : until(c, bg, min);
    const fill = dark ? lift(main, 1.9) : lift(main, 1.25);
    return {
      ink, muted: until(dark ? hex(.78, t * .2, H) : hex(.46, t * .45, H), face, 4.5), soft: until(dark ? hex(.62, t * .5, H) : hex(.6, t * .7, H), face, 3),
      bg, gray: gray2, card, line: dark ? hex(.37, t * .3, H) : hex(.87, t * .32, H), edge: until(dark ? hex(.6, t * .5, H) : hex(.62, t * .6, H), face, 3),
      main: fill, "on-main": on(fill), lip: hex(oklch(fill)[0] - (oklch(fill)[0] < .3 ? -.12 : .13), oklch(fill)[1], oklch(fill)[2]), link: until(fill, face, 4.5),
      second: lift(second, dark ? 1.5 : 1.2), third: lift(third, dark ? 1.5 : 1.2), warm: until(third, face, 4.5),
      ok: until(dark ? "5fd08a" : "1d7a4a", face, 4.5), warn: until(dark ? "f5b04c" : "9a5200", face, 4.5), bad: until(dark ? "ff8a7a" : "b3261e", face, 4.5)
    };
  };
  const light = make(false), dark = make(true);
  for (const m of [light, dark]) { m["on-second"] = on(m.second); m["on-third"] = on(m.third); }
  return { main, second, third, corner: corner(parts.head), light, dark };
}

// ---- out ----
const OU = { ink: "ink", muted: "muted", soft: "soft", bg: "bg", gray: "gray", card: "card", line: "line", main: "blue", link: "blue-ink", "on-main": "on-blue", warm: "warm", ok: "ok", warn: "warn" };
const vars = m => Object.entries(m).map(([k, v]) => `--${OU[k] ? "ou-" + OU[k] : "n-" + k}:#${v}`).join(";");
export const FONTS = {
  round: 'ui-rounded,"SF Pro Rounded","Hiragino Maru Gothic ProN",Quicksand,Nunito,system-ui,sans-serif',
  mono: 'ui-monospace,"SF Mono",Menlo,Consolas,"DejaVu Sans Mono",monospace',
  serif: 'ui-serif,"New York","Iowan Old Style",Palatino,Georgia,serif',
  sans: 'system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif'
};
export function sheet(k, scope = ".ou", face = "") {
  const base = [k.corner.map((v, i) => `--n${i + 1}:${v}`).join(";"), `--ou-font:${FONTS[k.voice] || FONTS.sans}`, "--ou-radius:0px", face && `--n-face:url("${face}")`].filter(Boolean).join(";");
  // the office kit changes these two in the dark. a Noun keeps his own background, day and night
  const same = `;--ou-noun:#${k.ground || "d5d7e1"};--ou-shadow:none`, dark = vars(k.dark) + same + ";color-scheme:dark";
  return `${scope}{${base};${vars(k.light)}${same};color-scheme:light}\n@media (prefers-color-scheme:dark){${scope}:not([data-theme="light"]){${dark}}}\n${scope}[data-theme="dark"]{${dark}}\n`;
}
export const names = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [`--${OU[k] ? "ou-" + OU[k] : "n-" + k}`, "#" + v]));
