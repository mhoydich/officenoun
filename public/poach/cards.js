/* the five, and what to say about them. CC0 */
export const CARDS = [
  { id: "centerfield", name: "Centerfield", who: "baseball", say: "Serve it deep, so the return comes back short. The player on the right stays back. The player on the left moves to the middle, lets it bounce once, and takes it.", alt: "A pickleball court seen from above, painted with a big red circle that’s split down the middle. Four Nouns are on it. One with a baseball for a head has run from the left to the middle and hit the third shot." },
  { id: "simple", name: "Simple", who: "sandwich", say: "Hit it at the feet of whoever’s still running in. Nobody can do much with a ball at their feet. That’s the whole idea.", alt: "A bright blue court with a green leaf painted in the middle and the shadow of an airliner going over. A Noun with a sandwich for a head hits one straight ball at the feet of a toaster." },
  { id: "spike", name: "Spike", who: "volleyball", say: "They’ve popped one up. Get to the kitchen line, stay behind it, and hit down between the two of them.", alt: "A court painted with a red and blue target, with palm shadows on it. A Noun with a volleyball for a head has run to the line and hit the ball down between an egg and a carton of milk." },
  { id: "lazy", name: "Lazy", who: "couch", say: "They’re both standing back, waiting for the spike. So don’t. Drop it just over the net and let it bounce twice.", alt: "A court painted with a pink and blue sunset over the sea. A Noun with a couch for a head has tapped the ball just over the net, and a taxi is running for it, too late." },
  { id: "fake", name: "Fake", who: "fox", say: "Take one step to the middle while they’re watching, and they’ll hit it behind you. You’re already back, and now the middle’s open.", alt: "A court at night painted with a green and black optical illusion. A Noun with a fox for a head is in two places at once, and the ball’s gone through the middle." },
];
export const ROOM = "#poach", BOARD = "https://pointcast.xyz/api/loom";
/* a name for the card: letters, numbers and a little punctuation, and not long */
export const tidy = (s) => String(s ?? "").normalize("NFC").replace(/[^\p{L}\p{N} .'’&-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 18).trim();
/* a Tezos address, as far as you can tell by looking */
export const isAddress = (s) => /^(tz[1-4]|KT1)[1-9A-HJ-NP-Za-km-z]{33}$/.test(String(s ?? "").trim());
export const called = (card) => `Mine. I called ${card.name}.`;
/* what people say on a court. these are the only things the wall passes on, so nobody has to read what strangers type */
export const CALLS = ["Mine.", "Yours.", "Out.", "Nice ball.", "Kitchen!", "My fault.", "One more?", "Got next."], STAYS = 15 * 60e3;
/* who's on the wall, from what's on the board: the newest card for each name, in the order they first came, and the last thing they said if it's still in the air */
export function wall(messages, now = Date.now()) {
  const by = new Map();
  for (const m of messages ?? []) {
    const body = String(m?.body ?? "").trim(), hit = /^Mine\. I called (\w+)\./.exec(body), card = hit && CARDS.find((c) => c.name === hit[1]), name = tidy(m?.from?.name), key = name.toLowerCase(), was = by.get(key);
    if (card && name) by.set(key, { ...was, name, card, no: was?.no ?? by.size + 1 });
    else if (was && CALLS.includes(body)) { was.say = now - Date.parse(m.at) < STAYS ? body : undefined; was.said = m.id; }
  }
  return [...by.values()];
}
