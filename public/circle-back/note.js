/* what somebody writes goes in the link and nowhere else */
import { BY, PICK } from "./things.js";
export const LONG = 180, NAME = 24;
export const clean = (s, n) => [...String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, " ").replace(/\s+/g, " ").trim()].slice(0, n).join("").trim();
const b64 = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const seal = ({ n, to, say, from }) => `${n}.${b64(new TextEncoder().encode([clean(to, NAME), clean(say, LONG), clean(from, NAME)].join("\n")))}`;
export function unseal(q) { const m = /^([a-z]+)\.([\w-]{4,1300})$/.exec(q || ""); if (!m || !PICK.includes(m[1])) return null; try { const p = new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(atob(m[2].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))).split("\n"), say = clean(p[1] || "", LONG); return p.length === 3 && say ? { n: m[1], to: clean(p[0], NAME), say, from: clean(p[2], NAME) } : null; } catch { return null; } }
/* about how old: to the nearest thousand-ish, never sharper than the museum is */
export function years(y, now = new Date().getFullYear()) { const a = now - y, k = a > 3500 ? 500 : a > 900 ? 100 : a > 200 ? 25 : 1; return (Math.round(a / k) * k).toLocaleString("en-US"); }
export const an = (s) => (/^[aeiou]/i.test(s) ? "an " : "a ") + s;
export const what = (n) => { const t = BY[n]; return `${an(t.k)} from ${t.p}, about ${years(t.y)} years old`; };
