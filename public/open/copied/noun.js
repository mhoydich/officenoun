/* a copy of live-lib/open/noun.js, written by scripts/open-page.mjs. change that one, not this one. */
/* which Noun a name gets on this show · CC0
   it's the one cast(hash(name)) gives, except when that one's wearing money. there's no coin on this show, in words or in
   pictures, so those move along to the next number until there isn't one. about one name in twenty moves. */
import { cast, hash } from "../cast.js";

const MONEY = new Set(["goldcoin", "wallet", "dollar-bling", "eth", "wet-money", "txt-mint", "txt-ico", "txt-dao-black"]);
export const money = (q) => MONEY.has(q.head[0]) || MONEY.has(q.acc[0]);

export function seedFor(name) {
  let seed = hash(String(name ?? "").trim());
  while (money(cast(seed))) seed = (seed + 1) >>> 0;
  return seed;
}
