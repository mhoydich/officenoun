import { checkName, bad } from '../clock/rules.js';
export const JOBS = [
  ['the good stapler','stapling a memo','staple'], ['monday box','filing a folder','folder'],
  ['spare key','sorting keys','key'], ['pencil department','sharpening a pencil','pencil'],
  ['outgoing mail','addressing an envelope','envelope'], ['tea break','making tea','tea bag'],
  ['small corrections','erasing a note','eraser'], ['paper company','clipping papers','paper clip'],
  ['desk garden','watering a plant','seed packet'], ['fresh ribbon','typing a memo','ribbon'],
  ['measured twice','measuring paper','ruler'], ['after lunch','stamping a form','stamp']
];
export const DAYS = [21,32,43,54,65,76,87,98,109,120];
export function number(raw) { return /^\d+$/.test(String(raw)) ? BigInt(raw).toString() : '0'; }
export function hash(s) { let h=2166136261; for(const c of String(s)) h=Math.imul(h^c.charCodeAt(0),16777619); return h>>>0; }
export function word(raw) {
  const checked=checkName(raw);
  if(checked.why) return {value:'',error:checked.why};
  const value=checked.name.toLowerCase();
  if(value.length>12 || /\s/.test(value)) return {value:'',error:'one short word, up to 12 characters.'};
  if(bad(value)) return {value:'',error:'try another word.'};
  return {value,error:''};
}
export function label(id='0',custom='',day=null) {
  id=number(id); const n=BigInt(id), layout=Number(n%12n), job=JOBS[layout];
  const clean=custom ? word(custom).value : '';
  return {id,layout,seed:hash(id),day:DAYS.includes(Number(day))?Number(day):11+Number(n%1000000n),word:clean,title:clean?`${clean} ${job[0].split(' ').at(-1)}`:job[0],action:job[1],item:job[2]};
}
export function sheet(start,custom='',day=null) { const n=BigInt(number(start)); return Array.from({length:12},(_,i)=>{const m=label(String(n+BigInt(i)),custom);return DAYS.includes(Number(day))?{...m,day:Number(day)+i}:m;}); }
export function encode(state) { const p=new URLSearchParams({n:state.id}); if(state.word)p.set('w',state.word); if(DAYS.includes(state.day))p.set('d',state.day); return '#'+p; }
export function decode(fragment) { const p=new URLSearchParams(fragment.replace(/^#/,'')); return label(p.get('n')??'0',p.get('w')??'',p.has('d')?Number(p.get('d')):null); }
