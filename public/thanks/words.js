/* what goes on the card. pure: nothing here touches the page. */
import { coiny, tooPrivate } from "../commercials/commercials.js";
import { bad } from "../clock/rules.js";

export const MAX = { thing: 100, name: 40 };
export const MOODS = ["plain", "honest", "warm"];

/* every line is the second half, written out for one thing and again for several. `bare`: it still makes sense after "all of it" */
const l = (one, many = one, bare = false) => ({ one, many, bare });
export const LINES = {
  plain: [
    l("it's a good one.", "they're good ones.", true),
    l("i've put it where i can see it.", "i've put them where i can see them."),
    l("i didn't have one, and now i do.", "i didn't have any, and now i do."),
    l("i've told people about it.", "i've told people about them.", true),
    l("it works.", "they work.", true),
    l("it's the right size.", "they're the right size."),
    l("it was the first thing i opened.", "they were the first thing i opened."),
    l("it's already in the way, in a good way.", "they're already in the way, in a good way.")
  ],
  honest: [
    l("i don't know what it does yet, but i'm glad it's here.", "i don't know what they do yet, but i'm glad they're here."),
    l("it's in the drawer with the others. they like it.", "they're in the drawer with the others. the others like them."),
    l("i'll grow into it.", "i'll grow into them.", true),
    l("nobody saw it coming.", "nobody saw them coming.", true),
    l("we've given it a name.", "we've given them names."),
    l("i said i didn't want anything, and i was wrong.", undefined, true),
    l("i've read the instructions twice."),
    l("it's exactly what i'd have got you.", "they're exactly what i'd have got you.")
  ],
  warm: [
    l("you thought about me in a shop, and that's the part i'm keeping.", undefined, true),
    { ...l("and for the rest of it. you know what i mean."), joined: true },
    l("mostly thank you for coming.", undefined, true),
    l("i noticed. i always do.", undefined, true),
    l("i'll think of you every time it falls over.", "i'll think of you every time they fall over."),
    l("it was a long year and you were in it.", undefined, true),
    l("come and see it.", "come and see them."),
    l("i should say this more than once a year.", undefined, true)
  ]
};
const z = (s, bare = false, joined = false) => ({ one: s, many: s, bare, joined });
export const ZH = [
  z("我把它放在看得见的地方了。"), z("我本来没有，现在有了。"), z("我跟好几个人说起过它。", true), z("我还不太清楚它是干什么的，不过很高兴它来了。"),
  z("我说过什么都不要，我说错了。", true), z("我会慢慢配得上它。", true), z("你在店里想起了我，这一点我会留着。", true), z("也谢谢别的那些。你知道我说的是什么。", false, true),
  z("这一年很长，还好有你。", true), z("来看看它吧。")
];

export const tidy = (s, n = MAX.thing) => [...String(s ?? "").normalize("NFC").replace(/[\p{Cc}<>]/gu, " ").replace(/\s+/g, " ").trim()].slice(0, n).join("").trim();

/* words the card won't help with. coins, prices and wallets never appear either */
const CRUEL = /\b(kys|kill (yo)?ur ?self|go die|drop dead|hate (yo)?u|you suck|nobody (likes|loves) you|fuck\w*|cunt|bitch|whore|slut|idiot|moron|loser|retard\w*)\b|去死|傻逼|操你|贱人/i;
const MONEYISH = /[$£€¥₿]\s?\d|\d\s?[$£€¥]|\b\d[\d,.]*\s*(k\s*)?(dollars?|bucks?|pounds?|quid|euros?|yen|yuan|cents?|usd|eth|btc|sats?|sol|xtz|tez)\b|\b(coins?|wallets?|price|seed ?phrase|private ?key)\b|[0-9]\s?(元|块钱|美元)|钱包|硬币|价格|比特币/i;
export const refused = (s) => { const t = String(s ?? "").normalize("NFKC"); return !!t && (!!bad(s) || !!tooPrivate(t) || coiny(t) || CRUEL.test(t) || MONEYISH.test(t) || /(^|\s)@[\p{L}\p{N}_]{2,}/u.test(t)); };

const LEAD = /^(?:(?:thank you|thanks) )?(?:for )?/i;
const OWNED = /^(?:(?:(?:a lot|lots|a bit|a little) of|a|an|the|some|my|your|our|his|her|their|this|that|these|those)\s+)+/i;
const PLURALS = /^(people|children|feet|teeth|mice|geese|men|women)$/i;
/* end in s and are one thing */
const SINGLES = /(ss|us|is)$|^(gas|lens|canvas|atlas|christmas|news|series|species|chess|pyjamas?bag|compass)$/i;
export function several(phrase) {
  const head = String(phrase).split(/\s+(?:of|with|for|from|in|on|to|about|that|which)\s+/i)[0];
  if (/\S\s+(and|&)\s+\S/i.test(head)) return true;
  const last = (head.match(/[\p{L}'’]+(?=[^\p{L}]*$)/u) || [""])[0];
  if (PLURALS.test(last)) return true;
  return /[a-z]s$/i.test(last) && !SINGLES.test(last) && !/['’]s$/.test(last);
}

/* what they typed, ready to go after "thank you for". "" means all of it. `tag` is what the luggage label says */
export function thing(raw) {
  const none = { text: "", tag: "", many: false };
  let s = tidy(raw).replace(/[\s.!?,;:…。！？，]+$/u, "");
  if (!s || refused(s)) return none;
  s = s.replace(LEAD, "").trim() || "";
  if (!s || /^(everything|anything|nothing|all|all of it|it all|it|stuff|idk|\?+)$/i.test(s) || /^[\p{P}\p{S}\s]+$/u.test(s)) return none;
  const bare = s.replace(OWNED, "").trim();
  if (!bare || /^(a|an|the|some|my|your)$/i.test(s)) return none;
  if (/^(some |the |a bit of |a little |my )?(money|cash)$/i.test(s)) return { text: "the money", tag: "money", many: false };
  const out = (text, tag = bare) => ({ text, tag, many: several(bare) });
  if ([...s].length > 40) return out(s, s);
  const article = OWNED.test(s);
  /* somebody's name, or something that already reads right */
  if (!article && /^\p{Lu}/u.test(s)) return out(s, s);
  if (/^(you|me|us|him|them)\b/i.test(bare) || /^(one|all|everything|something|whatever)\b/i.test(bare) || /^\p{L}+ing (me|us|my|the|with|for|over|round)\b/iu.test(bare)) return out(s, s);
  return out(`the ${bare}`);
}
/* the chinese sentence already says whose it was */
export const zhThing = (raw) => { const s = tidy(raw).replace(/[\s.!?,;:…。！？，]+$/u, ""); if (!s || refused(s)) return ""; return s.replace(/^(一些|那个|这个|我的|一[个條条只本双件束盒张張隻雙個])(?=.)/u, "").trim(); };

export const name = (raw) => { const s = tidy(raw, MAX.name).replace(/[,，:：]+$/u, ""); return refused(s) ? "" : s; };

/* the lines you can go round, for this mood and whether there's a thing */
export const choices = (mood, lang, has) => (lang === "zh" ? ZH : LINES[mood] || LINES.plain).map((x, i) => ({ ...x, i })).filter((x) => has || x.bare);

/* the whole card, in words. `turn` goes round the lines */
export function note({ to = "", gift = "", from = "", mood = "plain", turn = 0, lang = "en" } = {}) {
  const zh = lang === "zh", t = zh ? { text: zhThing(gift), many: false } : thing(gift); if (zh) t.tag = t.text;
  const list = choices(mood, lang, !!t.text), x = list[((turn % list.length) + list.length) % list.length], a = name(to), b = name(from);
  const second = t.many ? x.many : x.one;
  const first = zh ? (t.text ? `谢谢你送的${t.text}` : "谢谢你，为了这一切") : `thank you for ${t.text || "all of it"}`;
  const stop = zh ? "。" : ".";
  return {
    lang, mood, line: x.i, thing: t.text,
    parts: [first + (x.joined ? (zh ? "，" : ",") : stop), second],
    text: x.joined ? first + (zh ? "，" : ", ") + second : first + stop + (zh ? "" : " ") + second,
    dear: a ? (zh ? `${a}：` : `dear ${a},`) : "",
    sign: b ? (zh ? b : `${mood === "plain" ? "from" : "love,"} ${b}`) : "",
    tag: t.tag || (zh ? "这一切" : "all of it"),
    who: b || a || t.tag || "you",
    key: [a, t.text, b, x.i, mood, lang].join("|")
  };
}
