/* a copy of live-lib/open/jobs.js, written by scripts/open-page.mjs. change that one, not this one. */
/* the jobs on the open-office board, all ten letters or fewer · CC0 */
export const JOBS = [
  "inbox",
  "taxes",
  "laundry",
  "dishes",
  "homework",
  "invoices",
  "one email",
  "a chapter",
  "the report",
  "the budget",
  "the slides",
  "the quote",
  "a drawing",
  "a song",
  "a plan",
  "code",
  "writing",
  "reading",
  "studying",
  "cleaning",
  "packing",
  "thank yous",
  "phone call",
  "admin",
];

export const FALLBACK = "a thing";

const SET = new Set(JOBS);

export function job(s) {
  const clean = String(s || "").trim().toLowerCase().replace(/\s+/g, " ");
  return SET.has(clean) ? clean : FALLBACK;
}
