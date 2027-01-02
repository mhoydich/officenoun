/* what you asked for and who it's for. both of them are in the link and nowhere else */
import { tidy } from "../ate-it/words.js";
export const PLACE = "https://officenoun.xyz/five-stamps/", LONG = 18, MUCH = 34;
export const say = (s) => [...String(s ?? "").normalize("NFC").replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, " ").replace(/[\p{Cf}\p{Cs}\p{Co}<>]/gu, "").replace(/\s+/g, " ").trimStart()].slice(0, MUCH).join("");
const safe = (s) => encodeURIComponent(s).replace(/[!'()*]/g, (q) => `%${q.charCodeAt(0).toString(16).toUpperCase()}`);
export const toHash = ({ what, to = "" }) => "#" + [say(what).trim(), tidy(to).trim()].map(safe).join("/").replace(/\/+$/, "");
export function fromHash(h) { const p = String(h || "").replace(/^#/, "").split("/"); if (!p[0] || p.length > 2) return null; let d; try { d = p.map(decodeURIComponent); } catch { return null; } const what = say(d[0]).trim(); return what ? { what, to: tidy(d[1]).trim() } : null; }
/* the prints. which piece of each, how many of its pixels make one unit, and where it stops */
export const AT = { n: [620, 240, 1.7, 1270, 1050], k: [1112, 352, 2.15, 1572, 1066], t: [688, 260, 1.65, 1572, 1050], h: [498, 320, 2, 1572, 1056], a: [796, 112, 2, 1572, 1062], pine: [520, 540, 2, 830, 1000], stamps: [0, 0, 1, 800, 160] };
/* today. everybody gets this wrong in january */
const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
export const today = (d, ja) => ja ? `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日` : `${MON[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
/* four people carry it, and the road's the old one from edo to hakone. from and over are where you come from and where you end up if nobody takes it off you */
export const LEGS = [
  { pic: "k", z: 2.42, a: "egg", b: "pencil", left: false, lead: 1.5, run: [[0, 1262, 1100, 205], [1, 1338, 985, 178], [1.6, 1400, 905, 160]], wait: [1458, 945, 168], out: [[0, 1458, 945, 168], [.3, 1438, 830, 142], [.56, 1452, 705, 116], [.78, 1482, 600, 98], [1.04, 1502, 486, 66]], cam: [[0, 1343, 782], [.2, 1343, 782], [1.2, 1343, 640]] },
  { pic: "t", z: 1.75, a: "pencil", b: "owl", left: true, lead: 1.35, run: [[0, 1640, 722, 232], [.42, 1380, 730, 236], [.68, 1284, 860, 244], [1, 1172, 985, 252], [1.6, 905, 1008, 254]], wait: [1000, 1000, 254], out: [[0, 1000, 1000, 254], [.34, 800, 1012, 255], [1.0, 430, 1026, 258]], cam: [[0, 1120, 652], [.3, 1100, 652], [1, 1000, 652]] },
  { pic: "h", z: 1.9, a: "owl", b: "watch", left: true, lead: 1.15, run: [[0, 1660, 1002, 236], [1, 1392, 1004, 236], [1.6, 1130, 1004, 234]], wait: [1222, 1006, 236], out: [[0, 1222, 1006, 236], [.36, 1060, 1006, 230], [.95, 890, 980, 200]], cam: [[0, 1282, 680], [.15, 1282, 680], [1.0, 806, 752]] },
  { pic: "a", z: 2.7, a: "watch", b: "couch", left: false, lead: 1.1, run: [[0, 760, 1120, 168], [1, 896, 1034, 150], [1.6, 1066, 930, 134]], wait: [984, 984, 146], out: [[0, 984, 984, 146], [.5, 1010, 966, 142]], cam: [[0, 1000, 806], [1, 1000, 806]] },
];
export const UP = [[0, 1010, 966, 142], [.14, 1046, 940, 136], [.32, 1122, 878, 124], [.46, 1176, 812, 112], [.58, 1212, 742, 102], [.70, 1262, 672, 94], [.81, 1302, 612, 92], [.9, 1334, 562, 104], [1, 1366, 516, 124]], STEPS = 12;
/* he goes past, turns around and comes back, until somebody takes it. where he is, 0 to 1.6, and whether he's on his way back */
export function lap(t, lead) { const u = t / lead; if (u <= 1.6) return [u, false]; const q = (u - 1.6) % 2.2; return q < 1.1 ? [1.6 - q, true] : [.5 + (q - 1.1), false]; }
/* how well you did it: 0 was perfect, 1 was fine, 2 is on the floor. side by side is 1, and right on top of each other's about 1.3 */
export function judge(t, lead) { const off = Math.abs(lap(t, lead)[0] - 1.12); return off <= .16 ? 0 : off <= .38 ? 1 : 2; }
export function path(K, t) { if (t <= K[0][0]) return K[0].slice(1); if (t >= K.at(-1)[0]) return K.at(-1).slice(1); let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], p = K[i - 1] || a, n = K[i + 2] || b, h = b[0] - a[0], u = (t - a[0]) / h; return a.slice(1).map((_, q) => { const j = q + 1, m0 = (b[j] - p[j]) / (b[0] - p[0]) * h, m1 = (n[j] - a[j]) / (n[0] - a[0]) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[j] + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * b[j] + (u3 - u2) * m1; }); }
/* the camera only ever goes straight there */
export function ride(K, t) { let i = 0; while (i < K.length - 2 && t > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], u = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), q = u * u * (3 - 2 * u); return a.slice(1).map((v, j) => v + (b[j + 1] - v) * q); }
/* everything that's said */
export const WORDS = {
  en: { title: "request", box: ["lead", "manager", "director", "v.p.", "boss"], leg: [["stamp 1", "kanagawa", "mile 17"], ["stamp 2", "totsuka", "mile 26"], ["stamp 3", "hiratsuka", "mile 39"], ["stamp 4", "hakone", "mile 61"]], hi: "morning.", puff: "hup", did: ["perfect", "got it", "oops"], ask: (w) => `${w}?`, yes: ["fine.", "ok.", "why not.", "sure. close the door."], ok: "approved.", to: (n) => `for ${n}`,
    ones: ["a nap", "a second coffee", "friday off", "a better chair", "one more day of vacation", "going home at five", "the window seat", "a day with no meetings", "a dog", "one box of paper"],
    go: "Go and get it stamped", pass: "Hand it over", climb: "Climb", wait: "He’s reading it", send: "Send it to them", save: "Save the picture", more: "Ask for something else", mine: "Get something approved", copied: "Copied. Paste it to them",
    told: { leg: "Tap when they meet.", climb: "It’s a mountain. Keep tapping.", boss: "The boss is on vacation.", home: (s, best) => `Approved in ${s} seconds.${best ? ` Your best is ${best}.` : ""}`, got: (n) => `${n ? `This is for you, ${n}. ` : ""}It’s got all five stamps.` }, text: "this got approved for you.", name: "approved" },
  ja: { title: "稟議書", box: ["係長", "課長", "部長", "専務", "社長"], leg: [["一つ目", "神奈川", "七里"], ["二つ目", "戸塚", "十里半"], ["三つ目", "平塚", "十六里"], ["四つ目", "箱根", "二十四里三十五町"]], hi: "お疲れさまです。", puff: "よいしょ", did: ["ぴったり", "よし", "あっ"], ask: (w) => `${w}？`, yes: ["どうぞ。", "いいよ。", "まあ、いいでしょう。", "いいよ。戸、閉めてって。"], ok: "承認。", to: (n) => `${n}さんへ`,
    ones: ["昼寝", "コーヒー、もう一杯", "金曜日の休み", "いい椅子", "冬休み、もう一日", "定時で帰ること", "窓ぎわの席", "会議のない一日", "犬", "コピー用紙　一箱"],
    go: "はんこをもらいに行く", pass: "渡す", climb: "のぼる", wait: "読んでいます", send: "相手に送る", save: "画像を保存", more: "ほかのものも申請する", mine: "自分も申請する", copied: "コピーしました",
    told: { leg: "すれちがう瞬間に、押してください。", climb: "山です。連打してください。", boss: "社長は、休暇中です。", home: (s, best) => `${s}秒で承認されました。${best ? `自己ベストは${best}秒。` : ""}`, got: (n) => `${n ? `${n}さんへ。` : ""}承認ずみです。はんこも五つあります。` }, text: "承認されました。", name: "shounin" },
};
export const next = (ones, now) => ones[(ones.indexOf(now) + 1) % ones.length];
/* he's always got something to say, and it's the same thing if you ask for the same thing */
export const answer = (W, what) => W.yes[[...what].reduce((s, q) => s + q.codePointAt(0), 0) % W.yes.length];
