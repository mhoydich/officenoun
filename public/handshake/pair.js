/* the two of them, and what he says the longer it goes on. the times are seconds of holding */
export const PAIR = { him: { body: "bluegrey", head: "calculator", glasses: "square red" }, you: { body: "red", head: "stapler", glasses: "square blue" } };
export const SAYS = [[3.5, "happy new year, greg."], [7.5, "it is greg, isn’t it."], [12, "good grip."], [17, "i could do this all year."], [24, "my tea’s going cold."], [32, "hr’s looking."], [42, "neither of us knows how to stop."], [52, "nobody’s ever held on this long."]];
export const sayAt = (s) => { let w = ""; for (const [at, line] of SAYS) if (s >= at && s < at + 3.6) w = line; return w; };
/* what it was like, once you've let go */
export const verdict = (s) => { const n = Math.floor(s), t = `${n} seconds.`; return s < 1.2 ? "That was more of a wave." : s < 2 ? "Brisk. He respects it." : s < 4 ? `${t} That’s a handshake. HR’s happy.` : s < 8 ? `${t} Firm.` : s < 16 ? `${t} You both tried to stop at ${n > 9 ? "six" : "five"}.` : s < 30 ? `${t} His tea’s gone cold.` : s < 60 ? `${t} HR came to look.` : "A whole minute. You win. He’s having a sit down."; };
export const clean = (s) => String(s || "").replace(/[^\p{L}\p{M}\p{N} .’'&-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 14);
