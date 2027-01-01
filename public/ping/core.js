/* Ping's rules, with no page in them. The iPhone and Android apps follow the same ones, and
   vectors.json, beside this file, is how all three are checked against each other. */

export const VERSION = "1", MAX_FROM = 14, MAX_SAY = 24, MAX_LAMP = 12, UNIT_MS = 240;
export const HOME = "https://officenoun.xyz/ping/";

const CODE = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--",
  N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
  0: "-----", 1: ".----", 2: "..---", 3: "...--", 4: "....-", 5: ".....", 6: "-....", 7: "--...", 8: "---..", 9: "----.",
};

/** Control characters and angle brackets turn into spaces, runs of spaces into one, and it's cut at `max` code points. */
export function clean(text, max) {
  const flat = String(text ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/ +/g, " ").replace(/^ | $/g, "");
  return Array.from(flat).slice(0, max).join("").replace(/ $/, "");
}

/** What the lamp can send: A to Z, 0 to 9 and spaces. Small letters go up, and the rest is left out. */
export function lampText(text) {
  let out = "";
  for (const ch of clean(text, 64)) {
    const up = ch >= "a" && ch <= "z" ? ch.toUpperCase() : ch;
    if (CODE[up] || up === " ") out += up;
  }
  return clean(out, MAX_LAMP);
}

/** Morse as a run of [on, units]. A dot is one unit on, a dash three. One off inside a letter, three between letters, seven between words. */
export function morse(text) {
  const out = [];
  lampText(text).split(" ").filter(Boolean).forEach((word, w) => {
    if (w) out.push([0, 7]);
    Array.from(word).forEach((ch, c) => {
      if (c) out.push([0, 3]);
      Array.from(CODE[ch]).forEach((mark, m) => { if (m) out.push([0, 1]); out.push([1, mark === "." ? 1 : 3]); });
    });
  });
  return out;
}

export const units = (run) => run.reduce((n, [, u]) => n + u, 0);

/** The same word as dots and dashes, for reading. */
export const dots = (text) => lampText(text).split(" ").filter(Boolean).map((w) => Array.from(w).map((c) => CODE[c]).join(" ")).join(" / ");

// --- a ping that travels in a link ---

const enc = (s) => { let b = ""; for (const x of new TextEncoder().encode(s)) b += String.fromCharCode(x); return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
const dec = (s) => {
  if (s.length % 4 === 1) return null;
  try {
    const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(b, (c) => c.charCodeAt(0)));
  } catch { return null; }
};

/** Who it's from and a few words, as the end of a link. Nothing is kept anywhere else. */
export const pack = (from, say) => `${VERSION}.${enc(clean(from, MAX_FROM))}.${enc(clean(say, MAX_SAY))}`;
export const link = (from, say) => `${HOME}#p=${pack(from, say)}`;

/** Takes "#p=…" or "p=…". Anything that isn't a ping comes back as null. */
export function unpack(hash) {
  const m = /^#?p=([0-9A-Za-z_.-]*)$/.exec(String(hash ?? ""));
  if (!m) return null;
  const parts = m[1].split(".");
  if (parts.length !== 3 || parts[0] !== VERSION) return null;
  const from = dec(parts[1]), say = dec(parts[2]);
  return from === null || say === null ? null : { from: clean(from, MAX_FROM), say: clean(say, MAX_SAY) };
}

// --- later ---

export const LATER = [["5", "in 5 minutes", 5], ["20", "in 20 minutes", 20], ["60", "in an hour", 60], ["9", "tomorrow at 9", 0]];

/** When a ping asked for now is due. "9" is nine o'clock tomorrow morning, by the clock on the wall. */
export function due(key, now) {
  const row = LATER.find(([k]) => k === key);
  if (!row) return null;
  if (key !== "9") return new Date(now.getTime() + row[2] * 60000);
  const d = new Date(now); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d;
}

// --- a calendar file ---

const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,");
const wide = (cp) => (cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4);

/** Calendar lines are 75 bytes at most. A longer one carries on underneath, after a space. */
export function fold(line) {
  const out = []; let cur = "", room = 75;
  for (const ch of line) {
    const n = wide(ch.codePointAt(0));
    if (n > room) { out.push(cur); cur = " "; room = 74; }
    cur += ch; room -= n;
  }
  out.push(cur);
  return out;
}

/** One event with an alarm at its own time. The calendar does the pinging, so it works with the page shut. */
export function ics(atMs, say, nowMs) {
  const label = clean(say, MAX_SAY), name = label ? `Ping: ${esc(label)}` : "Ping";
  return [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Office Noun//Ping 1//EN", "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
    `UID:ping-${atMs}@officenoun.xyz`, `DTSTAMP:${stamp(nowMs)}`, `DTSTART:${stamp(atMs)}`, `DTEND:${stamp(atMs + 60000)}`,
    `SUMMARY:${name}`, "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${name}`, "TRIGGER:PT0S", "END:VALARM",
    "END:VEVENT", "END:VCALENDAR",
  ].flatMap(fold).join("\r\n") + "\r\n";
}

// --- the operator ---

export const LINES = [
  "received.", "noted.", "it rang.", "copy that.", "the desk heard it.", "logged. nobody panic.", "that went out.",
  "somebody looked up.", "message is: ping.", "we'll circle back.",
];

/** What the desk says to the nth ping of the day. */
export function line(n) {
  if (n <= 1) return "that's one.";
  if (n === 100) return "that's a hundred. are you alright.";
  return LINES[(n - 2) % LINES.length];
}

export const dayOf = (d) => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

/** Today's count, one higher. A new day starts at one. */
export function bump(tally, now) {
  const day = dayOf(now);
  return tally && tally.day === day && Number.isInteger(tally.n) && tally.n > 0 ? { day, n: tally.n + 1 } : { day, n: 1 };
}
