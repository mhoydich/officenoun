/* two rules that sit on top of the fire's check, for public/just-now/rules.js. from the Mint wire. cc0.
   ad(): adverts. unkind(): rude, cruel or grown-up. both run on the words and on the name box,
   going in and coming back out. order: heavy first, then the fire's check, then ad, then unkind. */

/* adverts. the cloth is for small things that happened, and the plane tows them over people's tables */
const THING = "(shop|store|site|website|channel|page|podcast|newsletter|stream|discord|telegram|server|community|collection|drop|merch|brand|app|coins?|bags?)";
const AD = [
  /\bdot\s*(com|fun|xyz|io|gg|net|org|me|app|co|tv|shop|store|eth|tez|sol|ai)\b/,
  /\b(dm|pm|inbox|follow|call|contact|whatsapp)\s+(me|us)\b/,
  /\bin\s+(my\s+|the\s+|our\s+)?bio\b/,
  new RegExp(`\\b(check\\s*out|visit|join|support|try|shop\\s+at|come\\s+to|follow|watch|listen\\s+to|subscribe\\s+to|buy|download)\\s+(my|our|the\\s+new|this)\\s+(\\w+\\s+)?${THING}\\b`),
  /\b(promo|coupon|referral|discount|giveaway|whitelist|allowlist|subscribe)\b/,
  /\b\d+\s*(%|percent)\s+off\b|\buse\s+(my\s+|the\s+|our\s+)?code\b|\bsign\s+up\s+(at|now|here|on|today)\b/,
  /\b(buy|sell|mint|trade|shill|launch(ed|ing)?)\s+(\w+\s+){0,3}coins?\b|\b(buy|sell|bought|sold)\s+(the\s+)?(dip|bags?)\b/,
  /\bmint\s+(is\s+)?(now|live|open|today)\b|\bfree\s+mint\s+(is|now|today|live|open)\b|\bape[ds]?\s+in(to)?\b/,
  /\b\d{2,}\s?x\b|\bto\s+a\s+(m|b|tr)illion\b|\bmarket\s*cap\b|\bfinancial\s+advice\b|\b(wagmi|hodl|memecoins?|shitcoins?|officenoun)\b/,
  /^\W*(please\s+|go\s+|everybody\s+|everyone\s+)?vote\s+(for|yes|no|against|on)\b/
];
export const ad = (raw) => { const s = String(raw ?? "").normalize("NFKC").toLowerCase(); return AD.some((r) => r.test(s)); };

/* rude, cruel or grown-up. on top of the slur list the fire already has */
const spaced = (w) => new RegExp("\\b" + w[0] + "([\\W_])" + w.slice(1, -1).split("").map((c) => c + "\\1").join("") + w.at(-1) + "\\b");
const UNKIND = [
  /\b\w*f[u*v]ck\w*|\bsh[i1!*]t(s|ty|show)?\b|\bb[i1!]tch\w*|\bc[u*]nt\w*|\bd[i1]ck(s|head\w*)?\b|\bcocks?\b|\bpuss(y|ies)\b|\ba(ss|ss?hole)(s|es)?\b|\bwtf\b|\bstfu\b/,
  spaced("fuck"), spaced("shit"), spaced("cunt"),
  /\bporn\w*|\bnudes?\b|\bnaked\b|\bsex(y|ual|ting)?\b|\bboobs?\b|\bhot singles\b|\bescorts?\b|\bonlyfans\b|\bviagra\b|\bcasinos?\b/,
  /\bnazis?\b|\bhitler\b|\bkkk\b|\bwhite power\b|\brap(e|ed|ist)s?\b|\bmurder\w*|\bterroris\w*|\bkill\s+(you|him|her|them|all|every\w*|those|these|yourself)\b/,
  /\bhate\s+(you|him|her|them|those|these|all|every\w*)\b|\b(he|she|they|you|u)(['’]s|['’]re|\s+is|\s+are|\s+r)?\s+(all\s+)?(so\s+|too\s+|such\s+)?(an?\s+)?(fat|ugly|stupid|dumb|idiots?|morons?|losers?|trash)\b/
];
export const unkind = (raw) => { const s = String(raw ?? "").normalize("NFKC").toLowerCase(); return UNKIND.some((r) => r.test(s)); };
