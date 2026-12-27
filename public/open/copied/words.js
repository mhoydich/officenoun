/* a copy of live-lib/open/words.js, written by scripts/open-page.mjs. change that one, not this one. */
/* turns what somebody types in #open-office into a move, and says which names can't go on a video · CC0
   pure: it never fetches and never writes anything down. people and ais type the same things.
   it came out of the chat reader in pull request 510, which was made for a youtube show. the show's on our own channel now,
   so the room on the Loom is the chat. */
import { ad, check } from "../../just-now/rules.js";
import { FALLBACK, JOBS } from "./jobs.js";

/* ---- which job ---- */
const bare = (s) => s.replace(/^(?:(?:the|my|a|an|one|some)\s+)+/, "");
/* "report" for "the report". a thing's in here too, so you can ask for it */
const CORE = new Map([...JOBS, FALLBACK].map((j) => [bare(j), j]));
/* other words for the same jobs */
const ALIKE = new Map(Object.entries({
  inbox: "emails mail mails gmail outlook messages",
  taxes: "tax irs hmrc",
  laundry: "washing clothes ironing folding",
  dishes: "dish dishwasher",
  homework: "hw math maths algebra assignment assignments worksheet",
  invoices: "invoicing billing bill bills receipts",
  "a chapter": "chapters novel thesis dissertation",
  "the report": "reports",
  "the budget": "budgets budgeting spreadsheet spreadsheets accounts",
  "the slides": "slide deck decks slideshow presentation powerpoint keynote",
  "the quote": "quotes estimate proposal",
  "a drawing": "draw drawings sketch sketching art painting illustration design",
  "a song": "songs music lyrics guitar piano",
  "a plan": "plans planning calendar schedule",
  code: "coding coder programming debugging bug bugs software website",
  writing: "write essay essays blog draft drafting script journal poem",
  reading: "read book books article articles",
  studying: "study studies exam exams revision revising flashcards spanish french",
  cleaning: "clean tidying tidy vacuuming vacuum hoovering kitchen bathroom",
  packing: "pack suitcase unpacking boxes",
  "thank yous": "thanks thankyou thankyous",
  "phone call": "phone call calls calling phonecall",
  admin: "paperwork forms form filing office",
}).flatMap(([j, words]) => words.split(" ").map((w) => [w, j])));

/* how many slips of the finger apart two words are. two letters swapped is one slip */
function slips(a, b) {
  let old = [], last = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(last[j] + 1, row[j - 1] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], old[j - 2] + 1);
    }
    old = last;
    last = row;
  }
  return last[b.length];
}
function near(word) {
  let best = "", least = 3;
  for (const [core, j] of CORE) {
    if (core.length < 5 || core[0] !== word[0] || Math.abs(core.length - word.length) > 2) continue;
    const n = slips(word, core);
    if (n <= (core.length < 8 ? 1 : 2) && n < least) { best = j; least = n; }
  }
  return best;
}

/* lower case, no accents, no emoji, no marks */
const flat = (s) => String(s ?? "").slice(0, 400).normalize("NFKD").toLowerCase()
  .replace(/:[a-z0-9_+-]+:/g, " ").replace(/[\p{M}\p{Cf}'’]/gu, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();

/* the closest job on the list, or "a thing". only ever gives back words off the list */
export function closest(raw) {
  const s = bare(flat(raw));
  if (!s) return FALLBACK;
  if (CORE.has(s)) return CORE.get(s);
  const words = s.split(" ").slice(0, 40);
  /* a word spelled right beats a near miss */
  for (const w of words) { const j = CORE.get(w) || ALIKE.get(w); if (j) return j; }
  const whole = near(s);
  if (whole) return whole;
  for (const w of words) { const j = near(w); if (j) return j; }
  return FALLBACK;
}

/* ---- which move ---- */
/* { move: "in", job }, or { move: "done", job } where the job's "" if they didn't say, or { move: "out" }.
   null for somebody just talking */
export function said(raw) {
  let s = String(raw ?? "").slice(0, 400).normalize("NFKC").replace(/\p{Cf}/gu, "").replace(/\s+/g, " ").trim();
  s = s.replace(/^(?:@\S+ )+/, "").replace(/^(["'“”‘’`])(.*)["'“”‘’`]$/u, "$2").trim();
  const marked = /^!+ ?(in|done|out)(?![\p{L}\p{N}'’])(.*)$/iu.exec(s);
  if (marked) {
    const go = marked[1].toLowerCase(), rest = marked[2].replace(/https?:\S*/gi, " ").trim();
    return go === "in" ? { move: "in", job: closest(rest) } : go === "done" ? { move: "done", job: rest ? closest(rest) : "" } : { move: "out" };
  }
  /* without the mark it has to be a job on the list and nothing else, so "in my opinion" isn't somebody sitting down */
  if (/^out$/i.test(s)) return { move: "out" };
  if (/^done$/i.test(s)) return { move: "done", job: "" };
  const plain = /^(in|done)[ :,]+([^?]+)$/iu.exec(s.replace(/https?:\S*/gi, " ").trim()), job = plain && CORE.get(bare(flat(plain[2])));
  return job ? { move: plain[1].toLowerCase(), job } : null;
}

/* ---- what we won't call them ---- */
const LATIN = { ł: "l", ø: "o", đ: "d", ð: "d", ı: "i", ß: "ss", æ: "ae", œ: "oe", þ: "th" };
const draw = (s) => s.replace(/[łøđðıßæœþ]/giu, (c) => { const l = LATIN[c.toLowerCase()]; return c === c.toLowerCase() ? l : l[0].toUpperCase() + l.slice(1); })
  .normalize("NFKD").replace(/[‘’]/g, "'").replace(/_/g, " ").replace(/[^A-Za-z0-9 .,'()?+-]/g, "").replace(/\s+/g, " ").trim();
/* MayaJohnson is Maya Johnson. McKenna and VanDyke are left as they are */
const apart = (s) => s.replace(/(\p{Ll})(?=\p{Lu})/gu, (c, _, at) => /(?:^|[^\p{L}])(?:mac|van|\p{L}{1,2})$/iu.test(s.slice(0, at + 1)) ? c : c + " ")
  .replace(/(\p{L})(?=\p{N})|(\p{N})(?=\p{L})/gu, "$& ");
const LEET = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 7: "t", "@": "a", $: "s", "!": "i" };
const leet = (s) => s.replace(/[013457@$!]/g, (c) => LEET[c]);

/* a few more that can't go on a video, wherever they turn up in a handle. a handle runs its words together, which the
   filter wasn't made for. turned thirteen letters, like the time clock's. being too careful only costs somebody a "desk 4" */
const rot = (s) => s.replace(/[a-z]/g, (c) => String.fromCharCode((c.charCodeAt(0) - 97 + 13) % 26 + 97));
const list = (s) => s.split(" ").map(rot).join("|");
const INSIDE = new RegExp(list("shpx shxx avtt sntt uvgyre phag jube fyhg jnax cravf intvan cbea wvmm oybjwbo chffl nffubyr nffung ovgpu fuvg ovtqvpx qvpxurnq encvfg juvgrcbjre")), COINS = new RegExp(list("pbva pelcgb gbxra"));
const ALONE = new RegExp(`(?<![a-z])(?:${list("gvgf gvg gjng nahf phz zvys ubr qvyqb anmv")})(?![a-z])`);

function why(name) {
  const plain = draw(name), forms = new Set([name, plain, apart(plain), plain.replace(/[^A-Za-z0-9]+/g, " "), plain.replace(/[^A-Za-z0-9]/g, "")]);
  for (const f of [...forms]) forms.add(leet(f));
  forms.add(draw(leet(name)));
  let person = false;
  for (const f of forms) {
    const w = check("ok then", f).why, low = f.toLowerCase();
    if (w === "person") person = true;
    /* "name" only means it's over 24 letters, and we cut it to ten anyway */
    else if (w && w !== "name") return w;
    if (ad(f) || INSIDE.test(low) || COINS.test(low) || ALONE.test(low)) return "other";
  }
  return person ? "person" : "";
}

/* true when a name shouldn't be on a video, however it's spelled or run together */
export const unfit = (name) => { const w = why(String(name ?? "").slice(0, 100).normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").trim()); return Boolean(w) && w !== "person"; };

/* somebody's account somewhere else. people are called all sorts of things there, with .eth or nft or a phone's worth of numbers
   on the end, and it never goes on the video. so it's only the rude ones that are out */
export function rude(handle) {
  const s = String(handle ?? "").toLowerCase().replace(/scunthorpe|therapist/g, ""), forms = [s, s.replace(/[^a-z0-9]+/g, " ").trim(), s.replace(/[^a-z0-9]/g, "")];
  return [...forms, ...forms.map(leet)].some((f) => INSIDE.test(f) || ALONE.test(f) || ["other", "heavy", "unsafe"].includes(check("ok then", f).why));
}

/* ---- what an ai made ---- */
/* one link, to a page of ours, with nothing hung on the end. there's no coin on this show, so those pages don't count */
const OURS = /https:\/\/((?:officenoun|pointcast)\.xyz\/[a-z0-9][a-z0-9/_-]{0,58})(?=[.,!?)"']*(?:\s|$))/i;
const COIN = /coin|token|mint|market|wallet|pump|price|buy|sell|sale|trade|swap|fomo/i;
export function made(raw) {
  const [, page] = OURS.exec(String(raw ?? "").slice(0, 400)) ?? [];
  return page && !COIN.test(page) ? "https://" + page : "";
}
