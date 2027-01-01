/* who's at the window, and what he says while he's not waiting up. a | starts a new line. the third one's how long he says it for */
export const OWL = { body: "teal", head: "owl", glasses: "square red" };
export const SAYS = [[2, "i’m not|waiting up.", 4.4], [9, "i came down for|some water.", 4.2], [16, "was that them?", 3], [19.4, "that wasn’t|them.", 3.4], [28, "i’m resting|my eyes.", 4.2], [37, "it’s a nice night.|i’m looking at it.", 4.6], [46, "that’ll be them.", 3], [49.4, "that was|the neighbors.", 3.6], [58, "i could go to bed|any time i liked.", 4.8], [68, "i’ve only|been up twice.", 4.2]], ROUND = 76;
export const CARS = [[15.2, 3.4], [45.2, 3.4]];
export const sayAt = (s) => { const t = s % ROUND; for (const [at, line, long] of SAYS) if (t >= at && t < at + long) return line; return ""; };
/* a car going past, 0 to 1, or nothing */
export const carAt = (s) => { const t = s % ROUND; for (const [at, long] of CARS) if (t >= at && t < at + long) return (t - at) / long; return null; };
export const clean = (s) => String(s || "").replace(/[^\p{L}\p{M}\p{N} .’'&-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14);
/* which of the three doors into this page somebody's come through */
export const read = (hash) => { let q; try { q = new URLSearchParams(String(hash || "").replace(/^#/, "")); } catch { return { part: "leave" }; } if (q.has("home")) return { part: "home", who: clean(q.get("home")) }; if (q.has("for") || q.has("from")) return { part: "out", who: clean(q.get("for")), from: clean(q.get("from")) }; return { part: "leave" }; };
export const link = (o) => { const q = new URLSearchParams(); for (const [k, v] of Object.entries(o)) { const n = clean(v); if (n || k === "home" || k === "for") q.set(k, n); } return `https://officenoun.xyz/porch/#${q}`; };
