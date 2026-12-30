// The three signs, and the pages behind them. A page's file is named after what its sign says, so you need the word to find it.
export const PAGES = ["b", "c"];
export const tidy = (s) => String(s ?? "").toLowerCase().normalize("NFKC").replace(/[^a-z ]+/g, " ").trim().split(/\s+/).filter(Boolean).slice(0, 6);
export async function file(name, crypt = globalThis.crypto) {
  const h = new Uint8Array(await crypt.subtle.digest("SHA-256", new TextEncoder().encode("office noun appendix " + name)));
  return [...h].slice(0, 10).map((n) => n.toString(16).padStart(2, "0")).join("");
}
// b and c, by what their files are called
export const SIGNS = { b: "5197793011bdab1c7843", c: "e24cb44483c3ed4dc83b" };
/** The word somebody typed that’s right for this page, or null. Other words around it are fine. */
export async function match(page, typed, crypt) {
  for (const w of tidy(typed)) if (await file(`${page} ${w}`, crypt) === SIGNS[page]) return w;
  return null;
}
export const HINT = { b: "that’s not it. it’s the sign with three corners.", c: "that’s not it. it’s the orange one." };
export const ALT = {
  b: "appendix b. seven chains, one key ring. tezos: 260 drawings we made, 259 other people did. solana: 63 coins and 2 pictures. ethereum: 35 buildings, 3 balloons, 1 friend, 1 coin. polygon: 28 horses. base, bnb and robinhood: 1 coin each. the road carries on past a sign that says yield.",
  c: "appendix c. where we can talk. a yellow light means it works today: x on five accounts, x live, our own tv channel, youtube, tiktok by hand, linkedin, nextdoor by hand, discord, pump.fun live, objkt, the loom, and the colony, with bots. twitch, bluesky, instagram and substack just ring, for now. the road carries on past a sign that says detour.",
  d: "appendix d. it’s all one street. a small office with its sign up, a yellow window, and a calculator standing in the open door. everything on the other three pages comes back to one desk with a lamp on. the door’s open, and there’s somebody new in the morning. a green sign says office noun, population you."
};
