import test from 'node:test';
import assert from 'node:assert/strict';
// The decoder isn't a dependency of the site: run `npm install --no-save jsqr` to include this check.
const jsQR=await import('jsqr').then(m=>m.default,()=>null);
import {cents,splitBill,contrast,cleanText,wordStats,fitImage,zoneTime,randomIndex,namesFrom,remaining,oneLine} from '../public/useful/logic.js';
import {qr} from '../public/useful/qr.js';
test('decimal cents reject imprecise and invalid inputs',()=>{assert.equal(cents('12.30'),1230);assert.equal(cents('0.01'),1);assert.equal(cents('9999999.99'),999999999);for(const s of ['-1','1.001','1e3','Infinity','','.5','10000000'])assert.throws(()=>cents(s));});
test('splits preserve every cent and stay within a cent of proportional shares',()=>{for(let n=1;n<=100;n++){const weights=Array.from({length:n},(_,i)=>1+(i*17)%1000),sum=weights.reduce((a,b)=>a+b,0);for(const total of [0,1,2,7,99,100,101,9999,1999999998]){const parts=splitBill(total,weights);assert.equal(parts.reduce((a,b)=>a+b,0),total);parts.forEach((p,i)=>{assert.ok(Number.isInteger(p));assert.ok(Math.abs(p-total*weights[i]/sum)<1);});}}assert.deepEqual(splitBill(100,[1,1,1]),[34,33,33]);assert.deepEqual(splitBill(5,[1,2]),[2,3]);for(const weights of [[],[0],[-1],[1.5],[NaN],[1001]])assert.throws(()=>splitBill(100,weights));assert.throws(()=>splitBill(1.1,[1]));assert.throws(()=>splitBill(Number.MAX_SAFE_INTEGER,[2]));});
test('wcag reference contrasts and invalid colors',()=>{assert.equal(contrast('#000000','#ffffff'),21);assert.equal(contrast('#ffffff','#ffffff'),1);assert.ok(Math.abs(contrast('#777777','#ffffff')-4.478089)<.00001);assert.equal(contrast('#13204d','#ffeecb'),contrast('#ffeecb','#13204d'));assert.throws(()=>contrast('red','#ffffff'));assert.ok(contrast('#767676','#ffffff')>=4.5);assert.ok(contrast('#777777','#ffffff')<4.5);});
test('text cleanup preserves paragraphs and punctuation',()=>{assert.equal(cleanText('  hi\t there\r\n\r\n\r\n ok\u200b.\u00a0 '),'hi there\n\nok.');assert.equal(cleanText('e\u0301'),'é');assert.equal(cleanText(cleanText(' a  b ')),'a b');assert.equal(oneLine(' a\n b\t c '),'a b c');assert.equal(oneLine('x'.repeat(300)).length,200);});
test('word counting and reading estimates',()=>{assert.deepEqual(wordStats(''),{words:0,minutes:0,characters:0});assert.equal(wordStats('... !').words,0);assert.equal(wordStats('hello world').words,2);assert.equal(wordStats('word '.repeat(201)).minutes,2);assert.equal(wordStats('😀').characters,1);assert.ok(wordStats('你好世界').words>0);});
test('image dimensions preserve ratio without upscaling',()=>{assert.deepEqual(fitImage(4000,2000,800),[800,400]);assert.deepEqual(fitImage(200,400,800),[200,400]);assert.deepEqual(fitImage(1,4000,400),[1,400]);assert.throws(()=>fitImage(0,1,1));});
test('Intl handles date rollover, half hours and daylight saving',()=>{assert.match(zoneTime(Date.parse('2026-01-01T01:00Z'),'America/Los_Angeles').label,/Dec 31 · 17:00/);assert.match(zoneTime(Date.parse('2026-01-01T00:00Z'),'Asia/Kolkata').label,/05:30/);assert.match(zoneTime(Date.parse('2026-03-08T09:30Z'),'America/Los_Angeles').label,/01:30/);assert.match(zoneTime(Date.parse('2026-03-08T10:30Z'),'America/Los_Angeles').label,/03:30/);assert.equal(zoneTime(Date.parse('2026-01-01T09:00Z'),'UTC').good,true);assert.equal(zoneTime(Date.parse('2026-01-01T17:00Z'),'UTC').good,false);});
test('random index rejects biased tail; names deduplicate',()=>{const values=[4294967295,4];assert.equal(randomIndex(3,()=>values.shift()),1);assert.equal(values.length,0);assert.equal(randomIndex(1,()=>4294967295),0);for(let i=0;i<99;i++)assert.equal(randomIndex(3,()=>i),i%3);assert.throws(()=>randomIndex(0,()=>0));assert.deepEqual(namesFrom(' alex\nsam\nalex\n\n'),['alex','sam']);});
test('timer deadline clamps and catches up',()=>{assert.equal(remaining(10000,3000),7000);assert.equal(remaining(10000,20000),0);assert.equal(remaining(10000,10000),0);});
function raster(matrix){const scale=8,size=(matrix.length+8)*scale,data=new Uint8ClampedArray(size*size*4).fill(255);matrix.forEach((row,y)=>row.forEach((on,x)=>{if(on)for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++){const i=(((y+4)*scale+dy)*size+(x+4)*scale+dx)*4;data[i]=data[i+1]=data[i+2]=0;}}));return {data,size};}
test('independent decoder reads original QR encoder',{skip:!jsQR&&'jsqr not installed'},()=>{for(const value of ['a','https://officenoun.xyz/useful/#timer','hello, café ☀','日本語','x'.repeat(51),...Array.from({length:50},(_,i)=>'a'.repeat(i+1))]){const matrix=qr(value);assert.equal(matrix.length,29);assert.ok(matrix.every(row=>row.every(v=>typeof v==='boolean')));const {data,size}=raster(matrix),decoded=jsQR(data,size,size);assert.ok(decoded,`decode: ${value}`);assert.equal(decoded.data,value);}assert.throws(()=>qr(''));assert.throws(()=>qr('x'.repeat(52)));assert.throws(()=>qr('😀'.repeat(13)));});

import {readFileSync} from 'node:fs';
import vm from 'node:vm';
function timerHarness(){
 const source=readFileSync(new URL('../public/useful/app.js',import.meta.url),'utf8');
 const nodes=new Map(),events={},pending=new Map();let now=1000,serial=0;
 const $=id=>{if(!nodes.has(id))nodes.set(id,{value:'0.1',style:{},disabled:false,textContent:''});return nodes.get(id);};
 const context=vm.createContext({$,text:(id,s)=>$(id).textContent=s,remaining,Date:{now:()=>now},Number,Math,JSON,document:{hidden:false,addEventListener:(n,f)=>events[n]=f},window:{addEventListener:(n,f)=>events[n]=f},navigator:{},localStorage:{getItem(){throw Error('blocked');},setItem(){throw Error('blocked');}},setTimeout:(f,ms)=>{pending.set(++serial,{f,ms});return serial;},clearTimeout:id=>pending.delete(id)});
 vm.runInContext(source.slice(source.indexOf('let running=false'),source.indexOf('const zones=')),context);
 return {$,events,pending,advance:ms=>now+=ms};
}
test('timer is idle without polling and catches sleeping deadlines once',()=>{
 const h=timerHarness();assert.equal(h.pending.size,0);h.$('reset').onclick();h.$('start').onclick();assert.equal(h.pending.size,1);h.advance(7000);h.events.visibilitychange();assert.equal(h.$('clock').textContent,'0:00');assert.equal(h.$('timer-status').textContent,'time is up.');assert.equal(h.pending.size,0);assert.equal(h.$('minutes').disabled,false);
});
test('pause and reset release timer work even when storage throws',()=>{
 const h=timerHarness();h.$('reset').onclick();h.$('start').onclick();h.advance(1000);h.$('start').onclick();assert.equal(h.pending.size,0);h.advance(100000);h.events.pageshow();assert.equal(h.$('clock').textContent,'0:05');h.$('reset').onclick();assert.equal(h.$('clock').textContent,'0:06');assert.equal(h.pending.size,0);
});
test('offline install includes the next-door module dependency graph and home-screen assets',()=>{
 const sw=readFileSync(new URL('../public/useful/sw.js',import.meta.url),'utf8');
 for(const asset of ['/apps/next.js','/apps/list.js','/apps/next.css','/apps/m/useful.webmanifest','/apps/icons/useful-192.png','/apps/icons/useful-512.png'])assert.ok(sw.includes("'"+asset+"'"),asset);
});
