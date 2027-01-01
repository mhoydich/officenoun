/* which letters are code, and which ones are coffee */
export function tell(src) {
  const flat = src.replace(/\s/g, ""), kind = Array(flat.length).fill("code"), start = flat.indexOf("//hi."), end = flat.lastIndexOf("`"), mark = (re, k) => { for (const m of flat.slice(0, start).matchAll(re)) for (let i = 0; i < m[0].length; i++) kind[m.index + i] = k; };
  mark(/\b(?:eval|String|raw|setInterval|for|some|Math|round|sin|console|clear|log|replace)\b/g, "word"); mark(/(?<![\w\\x])\d+/g, "number"); mark(/"(?:\\.|[^"\\])*"/g, "string"); for (let i = start; i < end; i++) kind[i] = "coffee"; let n = 0; return src.split("\n").map((line) => [...line].map((ch) => [ch, ch === " " ? "" : kind[n++]]));
}
/* runs of the same kind, so there aren't six hundred little pieces */
export const runs = (line) => line.reduce((o, [ch, k]) => { const l = o.at(-1); if (l && (l[1] === k || !k)) l[0] += ch; else o.push([ch, k]); return o; }, []);
