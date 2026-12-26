// Original office drawer logic. CC0.
export function cents(value) {
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(String(value))) throw Error('use an amount with up to two decimal places.');
  const [whole, fraction = ''] = String(value).split('.');
  return Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
}
export function splitBill(total, weights) {
  if (!Number.isSafeInteger(total) || total < 0 || !weights.length || weights.length > 100 || weights.some(w => !Number.isInteger(w) || w < 1 || w > 1000)) throw Error('use 1–100 people, with shares from 1 to 1000.');
  const sum = weights.reduce((a,b) => a+b,0);
  if (!Number.isSafeInteger(total * sum)) throw Error('amount is too large.');
  const amounts = weights.map(w => Math.floor(total*w/sum));
  const order = weights.map((w,i) => ({i,r:total*w%sum})).sort((a,b) => b.r-a.r || a.i-b.i);
  for(let n=0, left=total-amounts.reduce((a,b)=>a+b,0);n<left;n++) amounts[order[n].i]++;
  return amounts;
}
export function contrast(a,b) {
  const lum = hex => {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) throw Error('use a six-digit hex color.');
    return hex.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);
  };
  const x=lum(a), y=lum(b); return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);
}
export function cleanText(s) { return s.normalize('NFC').replace(/\r\n?/g,'\n').replace(/[\u200B\uFEFF]/g,'').replace(/[\t\u00a0 ]+/g,' ').split('\n').map(x=>x.trim()).join('\n').replace(/\n{3,}/g,'\n\n').trim(); }
export function wordStats(s) {
  const words = [...new Intl.Segmenter(undefined,{granularity:'word'}).segment(s)].filter(x=>x.isWordLike).length;
  return {words, minutes:words ? Math.ceil(words/200):0, characters:[...s].length};
}
export function fitImage(w,h,max) {
  if (![w,h,max].every(x=>Number.isFinite(x)&&x>0)) throw Error('invalid image size.');
  const scale=Math.min(1,max/Math.max(w,h)); return [Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale))];
}
export function zoneTime(epoch, zone) {
  const parts=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(epoch);
  const part=k=>parts.find(p=>p.type===k).value;
  return {label:`${part('month')} ${part('day')} · ${part('hour')}:${part('minute')}`,good:Number(part('hour'))>=9&&Number(part('hour'))<17};
}
export function randomIndex(length, next) {
  if (!Number.isInteger(length)||length<1||length>10000) throw Error('add 1–10000 names.');
  const limit=Math.floor(4294967296/length)*length;
  let n; do {n=next();} while(n>=limit); return n%length;
}
export function namesFrom(s) { return [...new Set(s.split('\n').map(x=>x.trim()).filter(Boolean))]; }
export function remaining(deadline,now) { return Math.max(0,deadline-now); }
export function oneLine(s) { return s.replace(/\s+/g,' ').trim().slice(0,200); }
