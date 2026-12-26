import {NOW, TERMS, RULES, VISITS, required, payment, paymentKey, inspect, settlement, encodeHeader} from './model.mjs';
const $ = id => document.getElementById(id);
const reasons={network:'wrong network',amount:'wrong amount',recipient:'wrong recipient',expired:'outside time window',replay:'already used',signature:'missing signature'};
let index=0, phase='request', corrected=false, used=[], history=[], rejection='';
const el=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(className)node.className=className;return node;};
function button(text, action, primary=false){const b=el('button',text,primary?'primary':'');b.type='button';b.addEventListener('click',action);$('actions').append(b);}
function noun(day){const n=OfficeNoun.forDay(day), img=el('img');img.src=OfficeNoun.src(n,'');img.alt=`office day ${day}: ${n.description}`;img.width=192;img.height=192;return img;}
function tray(title,rows){const box=el('article',undefined,'tray');box.append(el('h3',title));const dl=el('dl');for(const [key,value] of rows){const row=el('div');row.append(el('dt',key),el('dd',String(value)));dl.append(row);}box.append(dl);$('trays').append(box);}
function message(title, direction, value){const box=el('article',undefined,'message');box.append(el('h3',title),el('p',direction));const wire=el('pre',`${title}: ${encodeHeader(value)}`,'wire');wire.tabIndex=0;wire.setAttribute('aria-label',`${title} encoded header`);const decoded=el('pre',JSON.stringify(value,null,2));decoded.tabIndex=0;decoded.setAttribute('aria-label',`${title} decoded JSON`);box.append(el('p','on the wire · base64'),wire,el('p','decoded · JSON'),decoded);$('messages').append(box);}
function move(next){phase=next;$('feedback').textContent='';render();$('step-title').focus({preventScroll:true});}
function decide(reason){const p=payment(index,corrected), fault=inspect(p,used);
  if(reason!==fault){$('feedback').textContent=reason===null?'one detail still needs attention. compare the two trays.':'that detail matches. look again, or let it through if all six checks pass.';return;}
  if(fault){rejection=fault;move('returned');$('feedback').textContent=`${reasons[fault]}. ${RULES.find(r=>r[0]===fault)[2]} the agent can correct it.`;}
  else{used.push(paymentKey(p));history.push(`agent ${index+1} · ${p.payload.authorization.nonce} · ${p.accepted.network}`);move('served');$('feedback').textContent='practice settlement complete. resource handed over.';}
}
function render(){
  const visit=VISITS[index], p=payment(index,corrected), a=p.payload.authorization;
  $('progress').textContent=`${index<3?'morning':index<7?'midday':'afternoon'} / visitor ${index+1} of ${VISITS.length}`;
  $('noun').replaceWith(Object.assign(noun(visit.day),{id:'noun'}));
  $('visitor-label').textContent=`agent ${index+1} / office day ${visit.day}`;
  $('request').textContent=phase==='served'?'thank you. see you later.':`“may i have ${visit.item}?”`;
  $('queue').replaceChildren(...VISITS.slice(index+1,index+3).map(v=>noun(v.day)));
  $('rule-title').textContent=`${visit.rule+1} / ${RULES[visit.rule][1]}`;
  $('rule-copy').textContent=RULES[visit.rule][2];
  $('rules').replaceChildren(...RULES.slice(0,visit.rule+1).map(r=>el('li',`${r[1]}. ${r[2]}`)));
  $('ledger').replaceChildren(...(history.length?history:['none yet.']).map(h=>el('li',h)));
  $('trays').replaceChildren();$('actions').replaceChildren();$('messages').replaceChildren();
  const titles={request:['01 / request','send the terms first.','an unsigned GET asks for the resource. you are the server.'],offer:['02 / terms out','402 is an invitation.','the agent reads your terms, selects an option, and prepares a payment authorization.'],review:['03 / payment back','does this one match?','the agent retries the same GET with PAYMENT-SIGNATURE. compare its authorization with your terms.'],returned:['03 / returned','one correction, please.','no resource and no successful settlement header. return 402 with the terms and an error.'],served:['04 / handoff','checked, then settled.','in this simulation, verification and settlement succeed. HTTP 200 returns the resource body and PAYMENT-RESPONSE.']};
  const [label,title,instruction]=titles[phase];$('stage-label').textContent=label;$('step-title').textContent=title;$('instruction').textContent=instruction;
  if(phase==='request'){$('messages').append(el('p',`GET ${required(index).resource.url}\nno payment header yet.`));button('send 402 + terms',()=>move('offer'),true);return;}
  tray('terms out',[['network',TERMS.network],['amount',`${TERMS.amount} atomic units`],['pay to',TERMS.payTo],['asset',TERMS.asset],['timeout','60 seconds']]);
  message('PAYMENT-REQUIRED',`server → client · HTTP 402 Payment Required${phase==='returned'?' · corrected terms request':''}`,required(index,phase==='returned'?`practice check failed: ${rejection}`:undefined));
  if(phase==='offer'){button('receive agent’s reply',()=>move('review'),true);return;}
  tray('payment back',[['network',p.accepted.network],['value',`${a.value} atomic units`],['to',a.to],['valid after',a.validAfter],['valid before',a.validBefore],['now',NOW],['nonce',a.nonce],['from',a.from],['signature',p.payload.signature?'present · pretend':'missing']]);
  message('PAYMENT-SIGNATURE','client → server · retry GET · this is authorization, not a settlement receipt',p);
  if(phase==='review'){
    button('let it through',()=>decide(null),true);
    for(const [reason] of RULES.slice(0,visit.rule+1))button(`return: ${reasons[reason]}`,()=>decide(reason));
    if(visit.rule>=4){const hint=el('p',`used nonce list: ${history.length?history.map(h=>h.split(' · ')[1]).join(', '):'empty'}`);$('trays').append(hint);}
  }else if(phase==='returned'){button('receive corrected reply',()=>{corrected=true;move('review');},true);}
  else{
    message('PAYMENT-RESPONSE','server → client · HTTP 200 OK · simulated settlement',settlement(p));
    $('messages').append(el('p',`resource body: ${JSON.stringify({resource:visit.item,practice:true})}`));
    button(index===VISITS.length-1?'close the counter':'next visitor →',()=>{if(index===VISITS.length-1){$('shift').hidden=true;$('end').hidden=false;$('end').focus();}else{index++;corrected=false;rejection='';move('request');}},true);
  }
}
$('restart').addEventListener('click',()=>{index=0;phase='request';corrected=false;used=[];history=[];rejection='';$('end').hidden=true;$('shift').hidden=false;move('request');});
render();
