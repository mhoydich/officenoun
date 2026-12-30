// What each row says and does. No page, no network, so it can be tested by itself.
export const NAMES = ["a", "b", "c", "d"];
export const CLOSES = Date.UTC(2027, 1, 1, 8); // february 1, midnight pacific
export const ADDRESS = /^tz[1-4][1-9A-HJ-NP-Za-km-z]{33}$/, CONTRACT = /^KT1[1-9A-HJ-NP-Za-km-z]{33}$/, HASH = /^o[1-9A-HJ-NP-Za-km-z]{50}$/;

/** found: which signs they've read. held: how many of each page the wallet has. had: which pages it ever got from here. */
export function rows({ found = {}, held = [0, 0, 0, 0], had = [false, false, false, false], me = null, open = true, now = Date.now() }) {
  const out = NAMES.map((page, i) => {
    if (held[i] > 0) return { page, state: "yours", say: "it’s yours." };
    if (had[i]) return { page, state: "gone", say: "you had this one, and it’s moved on." };
    if (i === 3) return { page, state: "waits", say: "it comes by itself." };
    if (!open) return { page, state: "soon", say: "soon." };
    if (now >= CLOSES) return { page, state: "closed", say: "claiming’s over. somebody could still send you one." };
    if (i && !found[page]) return { page, state: "find", say: "find its sign first." };
    return { page, state: me ? "claim" : "ready", say: me ? "it’s free." : "it’s ready when you are." };
  });
  // three pages in hand, but one came from a friend: the last page needs a nudge
  if (me && !held[3] && !had[3] && held[0] && held[1] && held[2]) out[3] = { page: "d", state: "finish", say: "you’ve got all three. ask for the last one." };
  return out;
}
/** The only two things this page ever asks a wallet to do, and both cost nothing but the network’s fee. */
export function ask(kt, page, me) {
  if (!CONTRACT.test(kt)) throw new Error("no contract");
  if (page === "d") { if (!ADDRESS.test(me)) throw new Error("no address"); return { destination: kt, amount: "0", parameters: { entrypoint: "finish", value: { string: me } } }; }
  const n = NAMES.indexOf(page); if (n < 0) throw new Error("no page");
  return { destination: kt, amount: "0", parameters: { entrypoint: "claim", value: { int: String(n) } } };
}
/** The contract answers no in capitals. This says it in words. */
export function no(text) {
  const t = String(text ?? "");
  for (const [k, v] of [["ONE_EACH", "you’ve already had that one. it’s one each."], ["CLOSED", "claiming ended on february 1."], ["NOT_ALL_THREE", "you need all three pages first."], ["NOT_THAT_ONE", "that one comes by itself."],
    ["balance_too_low", "there isn’t enough tez in there for the network’s fee."], ["ABORTED", "you changed your mind. nothing happened."]]) if (t.includes(k)) return v;
  return "that didn’t go through. nothing was taken.";
}
