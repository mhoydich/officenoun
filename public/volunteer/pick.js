/* who's here, and who's been volunteered */
import { clean } from "../standup/rows.js";
export const US = ["the couch", "the owl", "the watch", "the mug", "the pencil", "the gavel"], MOST = 10;
/* how long it all takes: the question, the looking around, the step, and the penny dropping */
export const ASK = .15, LOOK = 1.2, STEP = 3, DOWN = 3.34, OH = 4.3, THANKS = 5.3;
export const names = (s) => { const seen = new Set(), out = []; for (const x of String(s ?? "").split(/[,;\n]+/)) { const n = clean(x, 14), k = n.toLowerCase(); if (n && !seen.has(k)) { seen.add(k); out.push(n); } } return out.slice(0, MOST); };
export const read = (hash) => { const m = /^#?who=(.{1,800})$/.exec(hash || ""); if (!m) return null; try { const n = names(decodeURIComponent(m[1])); return n.length > 1 ? n : null; } catch { return null; } };
export const hashOf = (list) => `#who=${encodeURIComponent(list.join(","))}`;
/* everybody who's left has the same chance. numbers that would make it lean are thrown away */
export const fair = (n, next = () => crypto.getRandomValues(new Uint32Array(1))[0]) => { const top = Math.floor(2 ** 32 / n) * n; let r = next(); while (r >= top) r = next(); return r % n; };
export const pick = (all, gone, next) => { const left = all.map((_, i) => i).filter((i) => !gone.includes(i)); return left.length ? left[fair(left.length, next)] : -1; };
/* how far back somebody's stepped, from 0 to 1 */
export const back = (t) => t < STEP ? 0 : t > DOWN ? 1 : 1 - (1 - (t - STEP) / (DOWN - STEP)) ** 2;
export const thanks = (name) => `Thanks, ${name}.`;
