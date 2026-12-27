/* turns what people type in the YouTube chat into who's at a desk · CC0
   pure: never fetches, never writes anything down. names live in here until close(), and after that there are only counts.
   nothing in here goes to the Loom, because the Loom keeps everything. */
import { ad, check } from "../../public/just-now/rules.js";
import { FALLBACK, JOBS } from "./jobs.js";

export const LETTERS = 10;
/* the page says somebody who hasn't moved for 40 minutes has gone. the same goes here */
export const GONE = 40 * 60 * 1000;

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
/* { move: "in", job } or { move: "done" } or { move: "out" }, or null for somebody just talking */
export function move(raw) {
  let s = String(raw ?? "").slice(0, 400).normalize("NFKC").replace(/\p{Cf}/gu, "").replace(/\s+/g, " ").trim();
  s = s.replace(/^(?:@\S+ )+/, "").replace(/^(["'“”‘’`])(.*)["'“”‘’`]$/u, "$2").trim();
  const said = /^!+ ?(in|done|out)(?![\p{L}\p{N}'’])(.*)$/iu.exec(s);
  if (said) {
    const go = said[1].toLowerCase();
    return go === "in" ? { move: "in", job: closest(said[2]) } : { move: go };
  }
  /* without the mark it has to be a job on the list and nothing else, so "in my opinion" isn't somebody sitting down */
  const plain = /^in[ :,]+([^?]+)$/iu.exec(s), job = plain && CORE.get(bare(flat(plain[1])));
  return job ? { move: "in", job } : null;
}

/* ---- what we call them ---- */
const LATIN = { ł: "l", ø: "o", đ: "d", ð: "d", ı: "i", ß: "ss", æ: "ae", œ: "oe", þ: "th" };
/* the board can also draw $ and %, and / and :, but those are for prices and links */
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
const INSIDE = new RegExp(list("shpx shxx avtt sntt uvgyre phag jube fyhg jnax cravf intvan cbea wvmm oybjwbo chffl nffubyr nffung ovgpu fuvg ovtqvpx qvpxurnq encvfg juvgrcbjre pbva pelcgb gbxra"));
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
    if (ad(f) || INSIDE.test(low) || ALONE.test(low)) return "other";
  }
  return person ? "person" : "";
}

/* the first ten letters we can draw, or "" and the board calls them "desk 4" */
export function called(raw) {
  let s = String(raw ?? "").slice(0, 100).normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").trim().replace(/^@+/, "");
  let no = why(s);
  if (no === "person") {
    /* a first name's plenty */
    s = apart(s.replace(/_/g, " ")).trim().split(/[\s,.-]+/)[0];
    no = /^(mr|mrs|ms|mx|dr|prof)$/i.test(s) ? "person" : why(s);
  }
  if (no) return "";
  const out = draw(s).replace(/^[^A-Za-z0-9(]+/, "").slice(0, LETTERS).replace(/[\s,'(+-]+$/, "");
  /* once more, in case the cut made a different word */
  return /[A-Za-z0-9]/.test(out) && !why(out) ? out : "";
}

/* ---- who's in ---- */
/* hear() takes { id, who, name, text, at }, or { id, who, gone: "message" | "person" } when a moderator takes something down.
   `who` only tells two people apart. it stays in here and list() never gives it out */
export function desks() {
  let people = new Map(), heard = new Set(), met = new Set(), closed = false;
  const n = { people: 0, done: 0, out: 0, most: 0, jobs: {} };

  function sweep(now) { for (const [who, p] of people) if (now - p.at > GONE) people.delete(who); }
  function free() { const taken = new Set([...people.values()].map((p) => p.seat)); let k = 1; while (taken.has(k)) k++; return k; }

  return {
    /* true if it changed who's in */
    hear(line, now = Date.now()) {
      if (closed || !line?.who) return false;
      sweep(now);
      const p = people.get(line.who);
      if (line.gone) {
        if (!p || (line.gone === "message" && p.from !== line.id)) return false;
        return people.delete(line.who);
      }
      if (line.id) {
        if (heard.has(line.id)) return false;
        heard.add(line.id);
        if (heard.size > 5000) heard.delete(heard.values().next().value);
      }
      const at = Number.isFinite(line.at) ? Math.min(line.at, now) : now;
      const m = now - at > GONE ? null : move(line.text);
      if (!m) return false;
      if (m.move === "in") {
        if (p && p.job === m.job && !p.done) { p.at = at; return false; }
        if (p) Object.assign(p, { job: m.job, done: false, at });
        else people.set(line.who, { seat: free(), name: called(line.name), job: m.job, done: false, at, from: line.id });
        if (!met.has(line.who)) { met.add(line.who); n.people++; }
        n.jobs[m.job] = (n.jobs[m.job] || 0) + 1;
        n.most = Math.max(n.most, people.size);
        return true;
      }
      if (!p) return false;
      if (m.move === "out") { n.out++; return people.delete(line.who); }
      p.at = at;
      if (p.done) return false;
      p.done = true;
      n.done++;
      return true;
    },
    /* what board() takes. an empty name is drawn as "desk 4" */
    list(now = Date.now()) {
      sweep(now);
      return [...people.values()].sort((a, b) => a.seat - b.seat).map(({ seat, name, job, done }) => ({ seat, name, job, staff: false, done }));
    },
    counts: () => ({ ...n, jobs: { ...n.jobs } }),
    /* the show's over. everybody's name goes, the counts stay */
    close() { closed = true; people = new Map(); heard = new Set(); met = new Set(); return this.counts(); },
  };
}
