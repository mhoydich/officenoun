/* one clause as the inside of a list item. used by the page and by the build, so they can't differ.
   every word comes from our own two files. */
import { clause, heading, num } from "./words.js";

/* the few things on the paper that aren't words. named ones are placed; after 600 one turns up now and then */
export const THINGS = { 37: "ring", 150: "doodle", 180: "flower", 260: "crumb", 340: "struck", 460: "fold", 500: "asleep", 560: "asleep", 690: "asleep", 1000: "awake", 1600: "ring", 1750: "flower" };
/* one clause past five thousand says hello, and is left alone */
export const ALONE = 5417;
export function thing(n) {
  if (THINGS[n]) return THINGS[n];
  if (n < 600 || Math.abs(n - ALONE) < 12) return "";
  const h = Math.imul(n, 0x9e3779b1) >>> 0;
  return h % 211 === 0 ? ["ring", "crumb", "flower", "fold"][(h >>> 9) % 4] : "";
}
const DRAWN = {
  ring: '<svg viewBox="0 0 100 100" width="104" height="104"><g fill="none" stroke="#a97b45"><circle cx="50" cy="50" r="42" stroke-width="5" opacity=".34"/><path d="M14 66A40 40 0 0 0 80 80" stroke-width="3" opacity=".4"/></g><circle cx="89" cy="31" r="3" fill="#a97b45" opacity=".35"/></svg>',
  flower: '<svg viewBox="0 0 80 96" width="66" height="80"><path d="M40 40Q34 66 50 94" fill="none" stroke="#6f8365" stroke-width="3"/><path d="M42 68q-20-2-22-16q18-2 22 16" fill="#8ea183"/><g fill="#e7b7a8"><ellipse cx="40" cy="18" rx="9" ry="16"/><ellipse cx="40" cy="18" rx="9" ry="16" transform="rotate(72 40 36)"/><ellipse cx="40" cy="18" rx="9" ry="16" transform="rotate(144 40 36)"/><ellipse cx="40" cy="18" rx="9" ry="16" transform="rotate(216 40 36)"/><ellipse cx="40" cy="18" rx="9" ry="16" transform="rotate(288 40 36)"/></g><circle cx="40" cy="36" r="7" fill="#c9962f"/></svg>',
  crumb: '<svg viewBox="0 0 60 30" width="60" height="30"><path d="M8 14l8-7 10 3 1 9-11 4z" fill="#c4914f"/><path d="M12 13l5-3 5 2" fill="none" stroke="#e0b978" stroke-width="2"/><path d="M35 21l4-3 3 3-3 3zM47 10l3-1 1 3-3 1z" fill="#c4914f"/></svg>'
};
export const NOUNS = ["doodle", "asleep", "awake"];
export function inner(n) {
  const c = clause(n), h = heading(n), what = thing(n), id = num(n);
  const parts = c.parts.length ? `<ul class="parts">${c.parts.map((p, i) => `<li><span class="sub">${id}.${i + 1}</span> ${p}</li>`).join("")}</ul>` : "";
  const struck = what === "struck" ? "<del>the above is final.</del> " : "";
  const art = DRAWN[what] ? `<span class="thing ${what}" aria-hidden="true">${DRAWN[what]}</span>`
    : NOUNS.includes(what) ? `<span class="thing noun ${what}" aria-hidden="true" data-noun="${what}"></span>` : "";
  return `${h ? `<h2>${h}</h2>` : ""}<div class="clause${what === "fold" ? " fold" : ""}"><button type="button" class="num" data-n="${n}" aria-label="clause ${id}. copy a link to it">${id}.</button><p>${struck}${c.text}</p>${parts}${art}</div>`;
}
/* the handwriting goes a bit uneven once somebody else has taken over */
export const era = (n) => (n === ALONE ? "c alone" : n < 400 ? "a" : n < 1500 ? "b" : "c");
export const item = (n) => `<li value="${n}" id="c${n}" class="${era(n)}" aria-posinset="${n}" aria-setsize="-1">${inner(n)}</li>`;
