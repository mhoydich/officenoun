/* who's holding it, what he says, and what the street's doing by then. it's a window for every bang */
export const HIM = { body: "orange yellow", head: "chefhat", glasses: "square red" }, WINDOWS = 24;
export const SAYS = [[1, "that’s it."], [3, "harder."], [6, "next door’s up."], [12, "half the street’s up."], [18, "they’re looking for theirs."], [24, "that’s everybody."], [40, "mind my pan."], [70, "you’ve dented it."], [110, "i’ve got other pans."]];
export const sayAt = (n) => { let w = ""; for (const [at, line] of SAYS) if (n >= at) w = line; return w; };
export const status = (n) => n >= WINDOWS ? "The whole street’s up." : n === 0 ? "" : `${n} of ${WINDOWS} windows lit.`;
/* how long till it's midnight where you are */
export const till = (d) => { const n = new Date(d.getFullYear() + 1, 0, 1), s = Math.ceil((n - d) / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return { s, say: s > 86400 ? "" : h ? `${h} ${h === 1 ? "hour" : "hours"} and ${m} ${m === 1 ? "minute" : "minutes"} to your midnight.` : s > 60 ? `${m} ${m === 1 ? "minute" : "minutes"} to your midnight.` : `${s} to your midnight.` }; };
