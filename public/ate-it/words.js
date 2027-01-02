/* who ate the last one? the front page, in whatever they speak at your table. pure, nothing here touches the page */
import { BODIES, HEADS, SPECS } from "../chairs/rules.js";
export const PLACE = "https://officenoun.xyz/ate-it/", LONG = 18;
export const tidy = (s, n = LONG) => [...String(s ?? "").normalize("NFC").replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Co}<>]/gu, "").replace(/\s+/g, " ").trimStart()].slice(0, n).join("");
const up = (s, l) => s.toLocaleUpperCase(l);
/* [its name for itself, the paper, the headline, the headline when nobody's owned up, what it says underneath] */
export const TONGUES = {
  en: ["English", "THE DAILY PLATE", (n) => `${up(n, "en")} ATE IT.`, "WHO ATE IT?", (t) => t ? `“somebody had to,” says the hero of ${t}` : "“somebody had to,” says hero"],
  es: ["Español", "EL PLATO DEL DÍA", (n) => `SE LO COMIÓ ${up(n, "es")}.`, "¿QUIÉN SE LO COMIÓ?", (t) => t ? `«alguien tenía que hacerlo», dice el orgullo de ${t}` : "«alguien tenía que hacerlo»"],
  fr: ["Français", "LE PLAT DU JOUR", (n) => `${up(n, "fr")} L’A MANGÉ.`, "QUI L’A MANGÉ ?", (t) => `${t ? `${t} : ` : ""}« il fallait bien quelqu’un »`],
  de: ["Deutsch", "DAS TELLERBLATT", (n) => `${up(n, "de")} HAT’S GEGESSEN.`, "WER HAT’S GEGESSEN?", (t) => `„Einer musste es ja tun“${t ? `, heißt es in ${t}` : ""}`],
  it: ["Italiano", "IL PIATTO DEL GIORNO", (n) => `L’HA MANGIATO ${up(n, "it")}.`, "CHI L’HA MANGIATO?", (t) => `${t ? `${t}: ` : ""}«qualcuno doveva pur farlo»`],
  pt: ["Português", "O PRATO DO DIA", (n) => `${up(n, "pt")} COMEU.`, "QUEM COMEU?", (t) => `“alguém tinha que comer”${t ? `, dizem em ${t}` : ""}`],
  nl: ["Nederlands", "HET DAGELIJKS BORD", (n) => `${up(n, "nl")} HEEFT HET OP.`, "WIE HEEFT HET OP?", (t) => `‘iemand moest het doen’${t ? `, zegt de held van ${t}` : ""}`],
  sv: ["Svenska", "DAGENS TALLRIK", (n) => `${up(n, "sv")} TOG DEN.`, "VEM TOG DEN?", (t) => `”någon måste ju”${t ? `, säger hjälten från ${t}` : ""}`],
  tr: ["Türkçe", "GÜNÜN TABAĞI", (n) => `${up(n, "tr")} YEDİ.`, "KİM YEDİ?", (t) => `${t ? `${t}: ` : ""}“birinin yemesi gerekiyordu”`],
  id: ["Indonesia", "HARIAN PIRING", (n) => `${up(n, "id")} YANG MAKAN.`, "SIAPA YANG MAKAN?", (t) => `“harus ada yang berani”${t ? `, kata pahlawan dari ${t}` : ""}`],
  tl: ["Filipino", "PLATO NGAYON", (n) => `SI ${up(n, "en")} ANG KUMAIN.`, "SINO ANG KUMAIN?", (t) => `“kailangang may kumain”${t ? `, sabi ng bayani ng ${t}` : ""}`],
  ja: ["日本語", "おかわり新聞", (n) => `${n}、食べた！`, "誰が食べた？", (t) => t ? `最後の一個。「${t}の英雄」と話題に` : "最後の一個、ついに"],
  ko: ["한국어", "접시일보", (n) => `${n}, 먹었다!`, "누가 먹었나?", (t) => t ? `마지막 한 개. ‘${t}의 영웅’ 화제` : "마지막 한 개, 드디어"],
  zh: ["简体中文", "盘子日报", (n) => `${n}吃了！`, "谁吃了？", (t) => t ? `“总得有人吃”，${t}英雄说` : "最后一块，终于有人吃了"],
  "zh-Hant": ["繁體中文", "盤子日報", (n) => `${n}吃了！`, "誰吃了？", (t) => t ? `「總得有人吃」，${t}英雄說` : "最後一塊，終於有人吃了"],
  th: ["ไทย", "จานรายวัน", (n) => `${n} กินไปแล้ว!`, "ใครกินไป?", (t) => t ? `ชิ้นสุดท้าย “ฮีโร่แห่ง${t}” กินไปแล้ว` : "ชิ้นสุดท้าย ใครกินได้แฟนหล่อ"],
};
/* the nearest one we have to what somebody's phone speaks */
export function nearest(list) { for (const q of list || []) { const l = String(q).toLowerCase(); if (/^zh-(tw|hk|mo|hant)/.test(l)) return "zh-Hant"; if (/^fil\b/.test(l)) return "tl"; const k = l.split("-")[0]; if (Object.hasOwn(TONGUES, k)) return k; } return "en"; }
/* three letters or numbers are somebody's face, and it's always the same somebody */
export const FACES = 46656, fresh = (r = Math.random) => Math.floor(r() * FACES);
const TABLE = HEADS.filter((h) => !["owl", "couch", "mug"].includes(h));
export function face(seed) { let h = (seed * 48271 + 12345) % 2147483647; const g = () => (h = h * 16807 % 2147483647) / 2147483647; g(); g(); const at = (l) => l[Math.floor(g() * l.length)]; return { head: at(TABLE), body: at(BODIES), glasses: at(SPECS) }; }
/* everybody's name gets a face to start with, so it isn't a different one every time you look */
export const faceOf = (name) => { let h = 2166136261; for (const k of name.trim().toLowerCase()) h = Math.imul(h ^ k.codePointAt(0), 16777619) >>> 0; return h % FACES; };
export function says({ tongue, name, town }) { const t = TONGUES[tongue] || TONGUES.en, n = name.trim(), w = town.trim(); return { paper: t[1], head: n ? t[2](n) : t[3], sub: n ? t[4](w) : "" }; }
/* #ja/ともや/茅ヶ崎/1a2 */
export const toHash = ({ tongue, name, town, seed }) => "#" + [tongue, name.trim(), town.trim(), seed.toString(36)].map((s) => encodeURIComponent(s).replace(/[!'()*]/g, (q) => `%${q.charCodeAt(0).toString(16).toUpperCase()}`)).join("/");
export function fromHash(h) { const p = String(h || "").replace(/^#/, "").split("/"); if (p.length < 2 || !Object.hasOwn(TONGUES, p[0])) return null; let d; try { d = p.map(decodeURIComponent); } catch { return null; } const name = tidy(d[1]), seed = /^[0-9a-z]{1,4}$/.test(d[3] || "") ? parseInt(d[3], 36) : NaN; return { tongue: p[0], name, town: tidy(d[2] || ""), seed: seed >= 0 && seed < FACES ? seed : faceOf(name) }; }
