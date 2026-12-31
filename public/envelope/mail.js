/* who's written, what's printed on the inside, and what they'd say if they thought anybody was reading */
const NAVY = [34, 64, 143], BLACK = [44, 44, 54], GREEN = [24, 112, 78], RED = [184, 48, 42], PLUM = [98, 56, 140], TEAL = [12, 104, 122], BROWN = [128, 74, 30];
export const MAIL = [
  { from: "the library", shape: "book", say: "keep it.", ink: NAVY }, { from: "the electric company", shape: "bulb", say: "you left the hall light on. it looks nice.", ink: BLACK }, { from: "your old school", shape: "pencil", say: "there is no permanent record.", ink: GREEN },
  { from: "the gym", shape: "dumbbell", say: "it’s okay. we don’t go either.", ink: RED }, { from: "the bank", shape: "pen", say: "you can have the pen.", ink: NAVY }, { from: "your dentist", shape: "tooth", say: "we can tell.", ink: TEAL },
  { from: "the airline", shape: "plane", say: "there was plenty of room.", ink: NAVY }, { from: "the phone company", shape: "phone", say: "we’ve been on hold too.", ink: PLUM }, { from: "the parking people", shape: "meter", say: "it was four minutes. we know.", ink: BLACK },
  { from: "the homeowners association", shape: "flamingo", say: "we’re jealous of the flamingo.", ink: RED }, { from: "the cable company", shape: "clock", say: "he’s not coming between 8 and 12.", ink: BLACK }, { from: "your landlord", shape: "tap", say: "i don’t know how to fix it either.", ink: TEAL },
  { from: "jury duty", shape: "gavel", say: "it’s mostly sitting. bring a book.", ink: BROWN }, { from: "the insurance company", shape: "brolly", say: "nothing’s going to happen. probably.", ink: NAVY }, { from: "the water company", shape: "drop", say: "we can hear you singing. don’t stop.", ink: TEAL },
  { from: "a catalog you never asked for", shape: "chair", say: "we don’t know who lived there before either.", ink: GREEN }, { from: "the vet", shape: "paw", say: "he’s always been good.", ink: BROWN }, { from: "you may already have won", shape: "star", say: "you may already have everything you need.", ink: PLUM }];
/* what somebody types goes in the link and nowhere else */
export const LONG = 60;
export const clean = (s) => [...String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, " ").replace(/\s+/g, " ").replace(/^ /, "")].slice(0, LONG).join("");
const b64 = (u) => btoa(String.fromCharCode(...u)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const seal = (n, s) => `${String(n).padStart(2, "0")}.${b64(new TextEncoder().encode(clean(s).trim()))}`;
export function unseal(q) { const m = /^(\d\d)\.([\w-]{2,340})$/.exec(q || ""); if (!m || !MAIL[+m[1]]) return null; try { const u = Uint8Array.from(atob(m[2].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)), s = clean(new TextDecoder("utf-8", { fatal: true }).decode(u)).trim(); return s ? { n: +m[1], say: s } : null; } catch { return null; } }
