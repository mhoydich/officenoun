/* a hundred bags, one each. who's had one, and what somebody's just pasted. pure: nothing here touches the page */
import { clean } from "../gm/things.js";
export const MOST = 100, ROOM = "#confetti-bags", API = "https://pointcast.xyz/api/loom", HOME = "https://officenoun.xyz/bag/";
const B = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
/* a real solana address is 32 bytes once it's unpacked */
export function sol(s) { if (!/^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(s)) return false; let n = 0n; for (const c of s) n = n * 58n + BigInt(B.indexOf(c)); let l = 0; while (n > 0n) { l++; n >>= 8n; } for (const c of s) { if (c !== "1") break; l++; } return l === 32; }
/* a key or a list of words is somebody's password. it never leaves the box */
export const secret = (s) => /^[1-9A-HJ-NP-Za-km-z]{80,96}$/.test(s) || /^\[?\s*(\d{1,3}\s*,\s*){20,}/.test(s) || s.split(/\s+/).filter((x) => /^[a-z]{3,8}$/i.test(x)).length >= 11 || /^(edsk|edesk|spsk)/.test(s) || /^(0x)?[0-9a-f]{64}$/i.test(s);
export const COINS = ["FGynw1VXDf27jfNoFsR3KWf5Vrc8psYFNrvETb8F7GpR", "8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu"];
export const kind = (v) => { const s = String(v || "").trim(); return !s ? "" : secret(s) ? "secret" : /^0x[0-9a-f]{40}$/i.test(s) || /^(tz[1-4]|KT1)[1-9A-HJ-NP-Za-km-z]{33}$/.test(s) ? "other" : COINS.includes(s) ? "coin" : sol(s) ? "ok" : /\.sol$/i.test(s) ? "name" : "bad"; };
export const SAY = {
  secret: "Stop there. That looks like a private key or a list of secret words, and that’s your password. We’ve cleared the box. Don’t paste it anywhere, even here.",
  other: "That’s an address on a different chain. This needs a Solana one.", coin: "That’s the coin’s own address. We need yours.", name: "We need the long address, not the .sol name.", bad: "That doesn’t look like a Solana address. It’s 32 to 44 letters and numbers.",
  had: "This one’s had theirs. It’s one each.", same: "That one’s yours already. Who’s the other one for?", theirs: "They’ve already had one. It’s one each.", off: "It’s on its way to them. You’d better say something, because we won’t.", whose: "Whose name goes on it?", gone: "That’s all of them. Every bag’s gone.", busy: "That didn’t go through. Try once more in a minute."
};
export const order = (a) => `bag: ${a}`, guest = (a) => `somebody at the curb ${a.slice(0, 4)}`;
/* the room, read in order. the first hundred good addresses get one. a receipt is a line from the wallet with an address and a solscan link in it */
export function read(messages) {
  const who = [], sent = new Map();
  for (const m of [...(Array.isArray(messages) ? messages : [])].sort((a, b) => (a?.seq || 0) - (b?.seq || 0))) {
    const t = String(m?.body || ""), a = t.match(/^bag:\s*(\S+)\s*$/m)?.[1]; if (a && kind(a) === "ok" && !who.includes(a)) who.push(a);
    if (/wallet/i.test(m?.from?.name || "") && m?.from?.kind === "agent") { const tx = t.match(/https:\/\/solscan\.io\/tx\/([1-9A-HJ-NP-Za-km-z]{60,90})/)?.[1]; if (tx) for (const x of t.match(/[1-9A-HJ-NP-Za-km-z]{32,44}/g) || []) if (who.includes(x)) sent.set(x, tx); }
  }
  return { who: who.slice(0, MOST), sent, left: Math.max(0, MOST - who.length) };
}
export const left = (n) => (n > 1 ? `${n} bags left` : n === 1 ? "One bag left" : "Every bag’s gone");
/* which bag goes next. they get picked up from all over, the same way for everybody */
export const TAKEN = (() => { const a = Array.from({ length: MOST }, (_, i) => i); let s = 27; for (let i = a.length - 1; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; })();

/* one for somebody else, with their name on it. the name stays after the # in the link, so it never gets sent to us */
export const aside = (name, from) => { const a = clean(name), b = clean(from); return a ? HOME + "#" + (b ? [a, b] : [a]).map(encodeURIComponent).join("~") : ""; };
export const whose = (hash) => { const b = String(hash || "").replace(/^#/, "").split("~").map((x) => { try { return clean(decodeURIComponent(x)); } catch { return ""; } }); return b[0] ? { name: b[0], from: b[1] || "" } : null; };
