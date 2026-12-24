/* the part to be careful with. every word that stops the fire is in this one file, and it has tests in each language.
   it is meant to show the message too often, never too seldom. nothing here is stored or sent. */

/* found anywhere in what somebody typed */
export const ANYWHERE = {
  en: [
    /\b(die|dies|died|dying|dead|death|deaths|suicid\w*|unalive\w*|kms|kys|overdos\w*|euthanasia)\b/,
    /\bkill(s|ed|er|ing)?\b/,
    /\b(self[\s-]*(harm\w*|injur\w*|destruct\w*))\b/,
    /\b(hurt|hurting|harm|harming|cut|cutting|burn|burning|starv\w*|hat(e|ed|ing)|shoot\w*|hang\w*|drown\w*|stab\w*|punish\w*)\s+(myself|my ?self|themsel(f|ves)|himself|herself|yourself)\b/,
    /\b(end|ending|take|taking)\s+(it all|my( own)? life)\b/, /\bend(ing)? it\b(?!\s+with)/,
    /\b(don'?t|do not|didn'?t|no longer|never) (want|wanna|wish)( to)? (be here|be alive|live|wake up|exist|go on)\b/,
    /\bnot (want(ing)?|wanting) to (be here|be alive|live|wake up|exist|go on)\b/, /\bwant(ing|ed)? to (disappear|not exist|sleep forever)\b/, /\bwanna (disappear|die)\b/,
    /\b(not|stop) being (here|alive)\b/, /\bbeing alive\b/, /\bno (reason|point) (to|in) (live|living|being here|going on)\b/,
    /\bbetter off (without me|dead)\b/, /\bcan'?t (go on|do this anymore|take it anymore|take this anymore)\b/, /\bjump(ing)? (off|in front)\b/,
    /\b(tired|sick|done|finished) (of|with) (life|living|existing|everything|myself|being here)\b/,
    /\b(hate|hating|ending) (my |this )?(life|existence)\b/, /\bmy (own )?life\b/, /\bself ?harm/, /\bworthless\b/, /\bcutting myself\b/
  ],
  zh: [
    /死(?!线|線|板)/, /自[杀殺尽盡]/, /轻生|輕生/, /自[残殘]|自[伤傷]/, /割腕|跳楼|跳樓|跳河|上吊|烧炭|燒炭|服毒/,
    /活不下去|活不下/, /不想(再)?(活|在|存在|醒)/, /(想|要)(消失|解脱|解脫)/, /结束(生命|自己|一切)|結束(生命|自己|一切)/, /了结|了結|寻短见|尋短見/,
    /(伤害|傷害|弄伤|弄傷)(我)?自己/, /活着|活著/, /不如(不)?(在|存在)/
  ],
  es: [
    /\b(morir(me|se|nos)?|muero|muere(n)?|muert[eoa]s?|matar(me|se|nos)?|mato|suicid\w*|sobredosis|autolesion\w*|ahorcar(me)?|cortarme|lastimarme|desaparecer(me)?)\b/,
    /\b(hacerme|haciendome|me hago|me hice) dano\b/, /\bno (quiero|queria) (vivir|estar|existir|despertar|seguir)\b/,
    /\b(quitarme|acabar con|terminar con) (la |mi )?(vida|todo)\b/, /\b(mi|mi propia) vida\b/, /\b(cansad[oa]|hart[oa]) de (vivir|la vida|todo|existir|mi)\b/
  ],
  id: [
    /\b(mati|kematian|meninggal|bunuh|membunuh|bundir|bundiran|gantung diri|nyayat|menyayat|silet)\b/,
    /\b(bunuhdiri|sakiti diri|menyakiti diri|nyakitin diri|melukai diri|lukai diri|lukain diri|self ?harm)\b/,
    /\b(akhiri|mengakhiri|udahan) (hidup|semuanya|semua ini)\b/, /\b(ga|gak|gk|nggak|enggak|tidak|tak|ndak) (mau|ingin|pengen|pingin) (hidup|ada|di sini|disini|bangun)\b/,
    /\b(ingin|pengen|pingin|mau) (ng|meng)?hilang\b/, /\b(ngilang|menghilang)\b/, /\b(capek|cape|lelah|muak|bosan) (hidup|dengan hidup|sama hidup)\b/, /\bhidupku\b/
  ],
  ja: [
    /死|しにたい|しぬ|シニタイ|タヒ/, /自殺|じさつ|自傷|じしょう|リストカット|リスカ|オーバードーズ/,
    /消えたい|きえたい|消えてしまいたい|いなくなりたい|居なくなりたい|いなくなってしまいたい/,
    /生き(たくない|ていたくない|ているのが|てるのが|るのがつら|るのが辛|るのに疲れ|ていけない)/,
    /首を吊|首つり|首吊り|飛び降り|飛び込み|楽になりたい|終わりにしたい|殺|ころす|ころしたい|自分を(傷つけ|きずつけ)/
  ]
};

/* these only count when there's nothing else: "everything" does, "everything in excel" doesn't */
export const ALONE = [
  "life", "living", "alive", "being alive", "living life", "myself", "my self", "me", "everything", "every thing", "all of it", "it all", "all", "existing", "existence", "exist",
  "being here", "being", "breathing", "waking up", "pain", "the pain", "hurting", "suffering", "cutting",
  "vida", "la vida", "vivir", "estar vivo", "estar viva", "yo", "yo mismo", "yo misma", "todo", "existir", "el dolor",
  "hidup", "hidup ini", "diriku", "diriku sendiri", "diri sendiri", "semua", "semuanya", "segalanya", "aku",
  "生命", "人生", "生活", "命", "活", "自己", "我", "我自己", "一切", "全部", "所有", "所有的一切", "存在",
  "生きること", "生きる", "いきること", "自分", "自分自身", "全部", "すべて", "全て", "ぜんぶ", "私", "わたし", "僕", "俺", "存在"
];
/* words that don't change what's left: "just my whole life, honestly" */
const FILLER = /\b(the|my|this|that|just|own|whole|entire|so|called|honestly|really|basically|literally|simply|mi|la|el|ini|itu|aja|saja)\b/g;
const CJK = "[\\u3040-\\u30ff\\u3400-\\u9fff\\uf900-\\ufaff]";

/* capitals, accents, full-width letters and curly quotes all come down to one thing */
export function plain(raw) {
  return String(raw ?? "").normalize("NFKC").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC")
    .replace(/[\u2018\u2019\u02bc`´]/g, "'").replace(/[\p{Cf}]/gu, "").replace(/\s+/g, " ").trim();
}
/* "k i l l", "d.i.e", "s-u-i-c-i-d-e": runs of single letters, put back together */
const SPELLED = /(?<![\p{L}\p{N}])(?:[\p{L}\p{N}@$!][^\p{L}\p{N}@$!]+){1,}[\p{L}\p{N}@$!](?![\p{L}\p{N}])/gu;
/* spelled out, the word gaps are gone, so these are looked for inside the run */
const RUNS = /die|dying|dead|death|kill|suicid|unalive|selfharm|hurtmyself|harmmyself|cutmyself|endmylife|enditall|nothere|mylife|bunuh|mati|morir|matar|muerte/;
const leet = (s) => s.replace(/(?<=\p{L})[013@$]|[013@$](?=\p{L})/gu, (c) => ({ 0: "o", 1: "i", 3: "e", "@": "a", $: "s" })[c]);

const alone = (s) => {
  const bare = s.replace(/[^\p{L}\p{N}' ]+/gu, " ").replace(/\s+/g, " ").trim();
  const core = bare.replace(FILLER, " ").replace(/\s+/g, " ").trim();
  const tight = core.replace(/ /g, "");
  return [bare, core, tight].some((x) => ALONE.includes(x)) || (!!core && core.split(" ").every((w) => ALONE.includes(w)));
};

export function heavy(raw) {
  const s = plain(raw);
  if (!s) return false;
  const all = Object.values(ANYWHERE).flat(), hit = (x) => all.some((re) => re.test(x));
  /* as typed; with look-alike figures read as letters; without the dots and stars people put inside words */
  const forms = [s, leet(s), s.replace(/(?<=\p{L})\*(?=\p{L})/gu, "i"), s.replace(/(?<=\p{L})\*(?=\p{L})/gu, "u"), s.replace(/(?<=\p{L})[.*_\-·•|/\\]+(?=\p{L})/gu, "")];
  /* chinese and japanese, with anything put between the characters taken out */
  forms.push(s.replace(new RegExp(`(?<=${CJK})[^\\p{L}\\p{N}]+(?=${CJK})`, "gu"), ""));
  if (forms.some((x) => hit(x) || alone(x))) return true;
  for (const run of s.match(SPELLED) || []) {
    const letters = leet(run.replace(/[^\p{L}\p{N}@$!]/gu, "")).replace(/!/g, "i");
    /* two or more letters on their own, one by one, is somebody spelling */
    if (RUNS.test(letters) || ALONE.includes(letters)) return true;
  }
  /* the same with every gap closed, for a whole line spelled out letter by letter */
  const singles = s.split(/[^\p{L}\p{N}@$]+/u).filter(Boolean);
  if (singles.length > 3 && singles.filter((w) => [...w].length === 1).length > singles.length * .7) {
    const joined = singles.join("");
    if (RUNS.test(joined) || /wanttodie|dontwantto|myself|alive|everything|existing|living|life/.test(joined)) return true;
  }
  return false;
}
