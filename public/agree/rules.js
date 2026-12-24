/* the sums, and what the grey button says. pure. */
export const OPENS = Date.parse("2027-01-12T00:00:00-08:00");
export const ENOUGH = 2500;           /* read this far, honestly, and the button gives up */
export const BAKED = 40;              /* how many are in the page before any script */

/* n clauses in. goes up quickly, then hardly at all, and never says a hundred */
export const percent = (n) => (Math.min(999, Math.floor(1000 * n / (n + 900))) / 10).toFixed(1);

const times = (n) => (n === 1 ? "1 clause" : `${String(n).replace(/\B(?=(\d{3})+$)/g, ",")} clauses`);
/* the nth press of the grey button, having read so many. the seventh one gets it */
export const PRESSES = 7;
export function refusal(press, read) {
  return ["you haven't read it.", read ? `you've read ${times(read)}.` : "you've read none of it.", "we know.",
    "it's still grey.", "it says to read to the end.", "there isn't one. we know.", "fine."][Math.min(press, PRESSES) - 1];
}
/* what's been seen. a link into the middle doesn't count as reading what's above it */
export const reading = (start) => ({ lo: start, hi: start, honest: start === 1 });
export const saw = (r, top, bottom) => ({ ...r, lo: Math.min(r.lo, top), hi: Math.max(r.hi, bottom) });
export const count = (r) => r.hi - r.lo + (r.hi > 1 ? 1 : 0);
export const enough = (r) => r.honest && r.hi >= ENOUGH;
export const fromHash = (hash) => { const m = /^#c([1-9]\d{0,5})$/.exec(hash || ""); return m ? +m[1] : 0; };
