/* the notes two people leave each other on one desk. it all goes in the link, and nowhere else */
export const MOST = 12, LONG = 40, FULL = 10;
export const clean = (s) => [...String(s ?? "").replace(/[^\p{L}\p{M}\p{N}\p{Extended_Pictographic}\u200d\ufe0f .,!?’'&:+/()#%-]/gu, "").replace(/\s+/g, " ").trim()].slice(0, LONG).join("").trim();
export const other = (w) => w === "d" ? "n" : "d";
export const shift = (date) => { const h = date.getHours(); return h >= 6 && h < 18 ? "d" : "n"; };
export const pack = (notes) => { const bytes = new TextEncoder().encode(JSON.stringify(notes.slice(-MOST).map((n) => [n.w === "d" ? 0 : 1, n.t]))); let s = ""; for (const b of bytes) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
export const unpack = (hash) => { const m = String(hash || "").match(/^#?d=([\w-]{6,4000})$/); if (!m) return null; try { const s = atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), a = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(s, (c) => c.charCodeAt(0)))); if (!Array.isArray(a)) return null; const r = a.slice(-MOST).filter((n) => Array.isArray(n) && (n[0] === 0 || n[0] === 1)).map((n) => ({ w: n[0] ? "n" : "d", t: clean(n[1]) })).filter((n) => n.t); return r.length ? r : null; } catch { return null; } };
/* if you're on your own, whoever has the other shift has these ready. they don't read yours, they're just like that */
export const READY = { d: ["who keeps lowering the chair?", "is this your mug?", "did you water the plant?", "there was cake. i saved you some.", "mine. it was yesterday.", "what’s it like here at 3?"], n: ["who keeps raising the chair?", "is the mug clean? then it’s not mine.", "the plant looked sad, so i watered it.", "whose birthday was it?", "happy yesterday.", "it hums. you’d like it."] };
export const reply = (notes, w) => READY[w][notes.filter((n) => n.w === w).length % READY[w].length];
export const wrap = (text, fits, most = 3) => { const words = text.split(" "), lines = []; let l = ""; for (const w of words) { const t = l ? `${l} ${w}` : w; if (l && !fits(t)) { lines.push(l); l = w; } else l = t; } if (l) lines.push(l); return lines.length <= most && lines.every(fits) ? lines : null; };
export const SHIFT = { d: "days", n: "nights" };
