import test from 'node:test';
import assert from 'node:assert/strict';
import {NOW,TERMS,RULES,VISITS,required,payment,paymentKey,inspect,settlement,encodeHeader,decodeHeader} from '../public/play/four-oh-two/model.mjs';
test('a full shift introduces six rules and gives ten different whole Nouns',()=>{
 assert.equal(VISITS.length,10);assert.equal(new Set(VISITS.map(v=>v.day%10)).size,10);assert.ok(VISITS.every(v=>v.day>10));
 assert.equal(RULES.length,6);const used=[];
 VISITS.forEach((v,i)=>{assert.equal(inspect(payment(i),used),v.fault);if(v.fault)assert.ok(RULES.slice(0,v.rule+1).some(r=>r[0]===v.fault));const fixed=payment(i,true);assert.equal(inspect(fixed,used),null);used.push(paymentKey(fixed));assert.equal(inspect(fixed,used),'replay');});
});
test('v2 envelopes and all three actual base64 headers round trip',()=>{
 for(let i=0;i<VISITS.length;i++){
 const q=required(i),p=payment(i,true),s=settlement(p);
 assert.equal(q.x402Version,2);assert.deepEqual(q.accepts,[TERMS]);assert.deepEqual(p.accepted,TERMS);assert.equal(p.resource.url,q.resource.url);assert.equal(s.network,TERMS.network);assert.equal(s.success,true);assert.ok(s.transaction.includes('fake'));
 for(const obj of [q,p,s,{unicode:'tea ☕'}])assert.deepEqual(decodeHeader(encodeHeader(obj)),obj);
 }
 assert.equal(required(0,'expired').error,'expired');assert.throws(()=>decodeHeader('!'));assert.throws(()=>decodeHeader(btoa('not json')));
});
test('replayed visitor returns the identical first authorization; corrections do not mutate fixtures',()=>{
 assert.deepEqual(payment(5),payment(0));const p=payment(0);p.accepted.extra.name='changed';assert.equal(payment(0).accepted.extra.name,'practice token');assert.equal(TERMS.extra.name,'practice token');
});
test('compares both declared terms and actual authorized values',()=>{
 for(const [field,value,error] of [['network','eip155:8453','network'],['amount','1','amount'],['payTo','[fake-other]','recipient'],['asset','[fake-other]','shape'],['scheme','other','shape']]){const p=payment(0);p.accepted[field]=value;assert.equal(inspect(p),error);}
 for(const [field,value,error] of [['value','010000','amount'],['to','[fake-other]','recipient'],['from','','shape'],['nonce','','shape']]){const p=payment(0);p.payload.authorization[field]=value;assert.equal(inspect(p),error);}
 assert.equal(inspect(null),'shape');assert.equal(inspect({x402Version:1}),'shape');
});
test('validity window boundaries, malformed times and missing signature',()=>{
 for(const [field,value] of [['validAfter',String(NOW)],['validBefore',String(NOW)],['validBefore','garbage'],['validAfter',''],['validBefore',String(NOW-1)]]){const p=payment(0);p.payload.authorization[field]=value;assert.equal(inspect(p),'expired');}
 const p=payment(0);assert.equal(inspect(p,[],NOW+60),'expired');delete p.payload.signature;assert.equal(inspect(p),'signature');
});
test('replay key is scoped to chain, token, sender and nonce',()=>{
 const p=payment(0),key=paymentKey(p);for(const field of ['from','nonce']){const next=structuredClone(p);next.payload.authorization[field]+='other';assert.notEqual(paymentKey(next),key);}
 for(const field of ['network','asset']){const next=structuredClone(p);next.accepted[field]+='other';assert.notEqual(paymentKey(next),key);}
 const next=structuredClone(p);next.payload.authorization.to='[fake-other]';assert.equal(paymentKey(next),key);
});
test('counter completes all visits, retries mistakes, exposes three headers and restarts',async()=>{
 const ids=new Map();
 class Node {
  constructor(tag){this.tag=tag;this.children=[];this.textContent='';this.events={};this.hidden=false;}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  replaceWith(node){ids.set(this.id,node);}
  setAttribute(){}
  addEventListener(name,fn){this.events[name]=fn;}
  focus(){}
 }
 const previous={document:globalThis.document,OfficeNoun:globalThis.OfficeNoun};
 globalThis.document={createElement:tag=>new Node(tag),getElementById:id=>{if(!ids.has(id)){const n=new Node('div');n.id=id;ids.set(id,n);}return ids.get(id);}};
 globalThis.OfficeNoun={forDay:day=>({day,description:'whole practice noun'}),src:n=>`day-${n.day}`};
 const node=id=>document.getElementById(id);
 const click=text=>{const b=node('actions').children.find(n=>n.tag==='button'&&n.textContent===text);assert.ok(b,`button exists: ${text}`);b.events.click();};
 try{
  await import('../public/play/four-oh-two/app.mjs');
  const names={network:'wrong network',amount:'wrong amount',recipient:'wrong recipient',expired:'outside time window',replay:'already used',signature:'missing signature'};
  for(let i=0;i<VISITS.length;i++){
   click('send 402 + terms');click('receive agent’s reply');
   if(VISITS[i].fault){click('let it through');assert.match(node('feedback').textContent,/detail/);click(`return: ${names[VISITS[i].fault]}`);assert.match(node('feedback').textContent,/correct it/);click('receive corrected reply');}
   else{click('return: wrong network');assert.match(node('feedback').textContent,/matches/);}
   click('let it through');
   const messages=node('messages').children.filter(n=>n.tag==='article');assert.equal(messages.length,3);
   for(const m of messages){const wire=m.children.find(n=>n.tag==='pre').textContent;const decoded=decodeHeader(wire.slice(wire.indexOf(': ')+2));assert.ok(decoded);}
   assert.equal(node('ledger').children.length,i+1);
   click(i===9?'close the counter':'next visitor →');
  }
  assert.equal(node('end').hidden,false);assert.equal(node('shift').hidden,true);
  node('restart').events.click();assert.equal(node('shift').hidden,false);assert.equal(node('end').hidden,true);assert.equal(node('ledger').children[0].textContent,'none yet.');
 }finally{globalThis.document=previous.document;globalThis.OfficeNoun=previous.OfficeNoun;}
});
