// The whole game travels in the link: which parts, in order, and who picked them. Nothing is kept anywhere else.
import { ORDER, mark } from './noun.js';

export const clean = (s, n) => Array.from(String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim()).slice(0, n).join('');
export const WHO = 14, TITLE = 26;

/** { picks: {body, accessory, head, glasses}, who: [..], title } → "1.k3x2.9ab1~Sam~Ana" */
export function write({ picks, who, title }) {
  const done = ORDER.filter((k) => picks[k]), names = done.map((_, i) => encodeURIComponent(clean(who[i], WHO)).replace(/~/g, '%7E'));
  return ['1' + done.map((k) => '.' + mark(picks[k])).join(''), ...names, ...(title && done.length === 4 ? [encodeURIComponent(clean(title, TITLE)).replace(/~/g, '%7E')] : [])].join('~');
}

/** Gives null for anything that isn't one of ours, so a cut-off link can say so instead of guessing. */
export function read(text, parts) {
  const t = String(text || '').replace(/^#/, ''); if (!t || t.length > 700) return null;
  const [head, ...rest] = t.split('~'), [v, ...codes] = head.split('.'); if (v !== '1' || !codes.length || codes.length > 4) return null;
  const picks = {}; for (let i = 0; i < codes.length; i += 1) { const n = parts.code[ORDER[i]].get(codes[i]); if (!n) return null; picks[ORDER[i]] = n; }
  const say = (s, n) => { try { return clean(decodeURIComponent(s || ''), n); } catch { return ''; } };
  return { picks, who: codes.map((_, i) => say(rest[i], WHO)), title: codes.length === 4 ? say(rest[4], TITLE) : '' };
}
