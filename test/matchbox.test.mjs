import test from 'node:test';
import assert from 'node:assert/strict';
import {number,hash,word,label,sheet,encode,decode,DAYS,JOBS} from '../public/matchbox/model.js';
import {checkName} from '../public/clock/rules.js';
import '../public/office-traits.js';
import '../public/office-noun.js';
import {drawItem,drawLabel} from '../public/matchbox/art.js';
test('numbers are canonical, precise beyond safe integers and reject hostile input',()=>{
  assert.equal(number('000123'),'123');for(const n of ['-1','1.2','NaN',null,'1e9','<script>'])assert.equal(number(n),'0');
  assert.equal(number('9'.repeat(121)), '9'.repeat(121));
  assert.equal(sheet('9007199254740993')[11].id,'9007199254741004');
  assert.equal(hash('abc'),hash('abc'));assert.notEqual(hash('abc'),hash('abd'));
});
test('word rules reuse the clock, then enforce a short single word',()=>{
  assert.deepEqual(word('  Spare  '),{value:'spare',error:''});
  for(const v of ['a','two words','abcdefghijklmnop','https://x.com','@bad','a\u0000b','<img>','école'])assert.ok(word(v).error,v);
  for(const v of ['abc.xyz','@@hello','0x'+'a'.repeat(40)]){assert.ok(checkName(v).why);assert.ok(word(v).error);}
  assert.equal(word('abc_12').value,'abc_12');
});
test('twelve authored layouts and whole distinct nouns per drawer',()=>{
  for(const start of ['0','12','999999','9007199254740993']){
    const rows=sheet(start);assert.equal(rows.length,12);assert.equal(new Set(rows.map(x=>x.layout)).size,12);assert.equal(new Set(rows.map(x=>x.day)).size,12);
    for(const m of rows){assert.ok(m.day>10);assert.equal(OfficeNoun.forDay(m.day).grid.length,32);assert.ok(m.title.split(' ').length<=3);assert.ok(m.item);}
  }
  assert.equal(new Set(DAYS.map(d=>d%10)).size,10);assert.equal(JOBS.length,12);
  const own=sheet('0','spare',DAYS[0]);assert.equal(own[0].day,DAYS[0]);assert.equal(new Set(own.map(m=>m.day)).size,12);
});
test('links restore original and customized labels without accepting outside markup',()=>{
  for(const m of [label('0'),label('9999999999999999999','pocket',65),label('10')])assert.deepEqual(decode(encode(m)),m);
  assert.deepEqual(decode('#n=-1&w=%3Cscript%3E&d=1'),label('0'));
  assert.equal(label('4','averylongwordindeed',-5).word,'');assert.equal(label('4','tea',65).title,'tea mail');
});
test('every plate renders deterministically and uses paper plus at most three inks',()=>{
  const render=m=>{const calls=[],colors=new Set();const ctx=new Proxy({measureText:t=>({width:t.length*20})},{get(t,k){if(k in t)return t[k];return (...args)=>calls.push([k,...args]);},set(t,k,v){if(k==='fillStyle'||k==='strokeStyle')colors.add(v);t[k]=v;return true;}});const canvas={getContext:()=>ctx,setAttribute(){}};drawLabel(canvas,m);assert.equal(canvas.width/canvas.height,53/36);assert.ok(colors.size<=4);return calls;};
  for(const m of sheet('0','abcdefghijkl'))assert.deepEqual(render(m),render(m));
  for(const job of JOBS){const calls=[];const ctx=new Proxy({},{get:(_,k)=>(...a)=>calls.push([k,...a]),set:()=>true});drawItem(ctx,job[2],0,0,100);assert.ok(calls.length>5);}
});
