import {DAYS,label,sheet,encode,decode,word} from './model.js';
import {drawLabel,drawItem} from './art.js';
const $=id=>document.getElementById(id);
let selected=decode(location.hash), start=String(BigInt(selected.id)/12n*12n), opened=false;
for(const day of DAYS){const o=document.createElement('option');o.value=day;o.textContent=`day ${day} · ${OfficeNoun.forDay(day).name}`;$('noun').append(o);}
function toggle(value=!opened){opened=value;$('box').classList.toggle('is-open',opened);for(const id of ['open','sleeve'])$(id).setAttribute('aria-expanded',String(opened));$('sleeve').setAttribute('aria-label',opened?'slide box closed':'slide box open');$('open').textContent=opened?'slide closed ↑':'slide open →';$('contents').setAttribute('aria-hidden',String(!opened));}
function render(){
  drawLabel($('label'),selected);$('selected-title').textContent=selected.title;$('edition').textContent=`no. ${selected.id}`;$('action').textContent=`day ${selected.day} · ${selected.action}`;
  const c=$('item').getContext('2d');c.clearRect(0,0,200,200);drawItem(c,selected.item,20,20,160);$('item-name').textContent=`one ${selected.item}`;
  $('word').value=selected.word;$('noun').value=DAYS.includes(selected.day)?String(selected.day):'';toggle(false);$('link-label').hidden=true;
  for(const b of $('cabinet').children)b.setAttribute('aria-pressed',String(b.dataset.id===selected.id));
}
function cabinet(){
  $('cabinet').replaceChildren();for(const m of sheet(start)){const b=document.createElement('button');b.className='card';b.dataset.id=m.id;b.setAttribute('aria-pressed',String(m.id===selected.id));const canvas=document.createElement('canvas');drawLabel(canvas,m);canvas.setAttribute('aria-hidden','true');const caption=document.createElement('span');caption.textContent=`${m.id.padStart(3,'0')} / ${m.title}`;b.append(canvas,caption);b.addEventListener('click',()=>{selected=m;history.replaceState(null,'',encode(selected));render();$('sleeve').focus();$('box').scrollIntoView({block:'center',behavior:'auto'});});$('cabinet').append(b);}
  $('previous').disabled=start==='0';
}
function printSheet(){const root=$('print-sheet');root.replaceChildren();for(const m of sheet(selected.id,selected.word,DAYS.includes(Number($('noun').value))?Number($('noun').value):null)){const wrap=document.createElement('div');wrap.className='print-label';const c=document.createElement('canvas');drawLabel(c,m);wrap.append(c);for(const pos of ['tl','tr','bl','br']){const mark=document.createElement('i');mark.className=`cut ${pos}`;wrap.append(mark);}root.append(wrap);}}
$('sleeve').addEventListener('click',()=>toggle());$('open').addEventListener('click',()=>toggle());
$('maker').addEventListener('submit',e=>{e.preventDefault();const raw=$('word').value;const result=raw.trim()?word(raw):{value:'',error:''};if(result.error){$('status').textContent=result.error;$('word').setAttribute('aria-invalid','true');$('word').focus();return;}$('word').removeAttribute('aria-invalid');selected=label(selected.id,result.value,$('noun').value||null);history.replaceState(null,'',encode(selected));render();$('status').textContent='your label is ready. its link keeps it.';});
$('next').addEventListener('click',()=>{start=String(BigInt(start)+12n);cabinet();});$('previous').addEventListener('click',()=>{start=String(BigInt(start)>12n?BigInt(start)-12n:0n);cabinet();});
$('share').addEventListener('click',async()=>{const url=new URL(location.href);url.hash=encode(selected);try{await navigator.clipboard.writeText(url.href);$('status').textContent='label link copied.';}catch{$('link-label').hidden=false;$('link').value=url.href;$('link').focus();$('link').select();$('status').textContent='copy your label link below.';}});
$('save').addEventListener('click',()=>{$('label').toBlob(blob=>{if(!blob){$('status').textContent='picture could not be saved. try again.';return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`office-label-${selected.id}.png`;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);$('status').textContent='picture ready. check your downloads.';},'image/png');});
$('print').addEventListener('click',()=>{printSheet();window.print();});window.addEventListener('beforeprint',printSheet);
window.addEventListener('hashchange',()=>{selected=decode(location.hash);start=String(BigInt(selected.id)/12n*12n);cabinet();render();});
await document.fonts.ready;cabinet();render();
