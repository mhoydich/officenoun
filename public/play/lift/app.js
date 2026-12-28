import {start,travel,done} from './model.js';
import {el,noun,sound,setupSound} from '../common.js';
let state=start(),best=0,totalHome=0;
const $=s=>document.querySelector(s), buttons=[];
for(let floor=4;floor>=0;floor--){
 const row=el('div',undefined,'floor'),button=el('button',String(floor)),queue=el('div',undefined,'queue');
 button.setAttribute('aria-label',`go to floor ${floor}`);button.onclick=()=>go(floor);
 row.append(button,queue);$('#floors').append(row);buttons[floor]={row,button,queue};
}
function person(p){
 const box=el('div',undefined,'person'+(p.left<5?' urgent':p.left<10?' tense':''));
 box.append(noun(p.day),el('small',`→ ${p.to} · ${p.left}`));
 box.setAttribute('aria-label',`destination ${p.to}, ${p.left} patience beats left`);
 const bar=el('span',undefined,'patience'),fill=el('i');fill.style.width=`${p.left/p.patience*100}%`;bar.append(fill);box.append(bar);return box;
}
function render(){
 for(let floor=0;floor<5;floor++){
 const {row,button,queue}=buttons[floor];row.classList.toggle('current',state.floor===floor);button.disabled=done(state);
 queue.replaceChildren(...state.people.filter(p=>p.status==='waiting'&&p.from===floor).map(person));
 button.setAttribute('aria-label',`floor ${floor}, ${Math.abs(state.floor-floor)+1} beats, ${queue.children.length} waiting`);
 }
 $('#car').replaceChildren(...state.people.filter(p=>p.status==='riding').map(person));
 if(!$('#car').children.length)$('#car').append(el('span','room for four'));
 $('#car-label').textContent=`floor ${state.floor} · in the lift`;
 $('#score').textContent=`${state.score} · best ${best}`;
 $('#progress').textContent=`round ${state.shift+1} / 3 · ${state.time} beats`;
 const ending=$('#ending');ending.hidden=!done(state);ending.replaceChildren();
 if(done(state)){
 const final=state.shift===2;
 ending.append(el('h2',final?'the lift can rest.':'doors open. round done.'),el('p',`${state.delivered} arrived. ${state.missed} took the stairs.`));
 if(final)ending.append(el('p',`${totalHome+state.delivered} of 18 rides delivered. ${state.score} points. best ${best}.`));
 const next=el('button',final?'another day':'next round','primary');next.onclick=()=>{sound();if(final){state=start();totalHome=0;}else{totalHome+=state.delivered;state=start(state.shift+1,state.score);}$('#status').textContent='choose the first stop.';render();buttons[0].button.focus();};ending.append(next);
 if(final){
   const wall=el('a','one more stop in masterhanger’s lift.','afterword');
   wall.href='/piece/im-going-upstairs/';
   ending.append(wall);
 }
 }
}
function go(floor){if(done(state))return;const before=state;state=travel(state,floor);best=Math.max(best,state.score);sound();$('#status').textContent=`floor ${floor}. ${state.delivered-before.delivered} arrived. ${state.missed-before.missed} took the stairs. ${state.people.filter(p=>p.status==='riding').length} riding.`;render();if(done(state))$('#ending button').focus();}
$('#restart').onclick=()=>{state=start();totalHome=0;sound();$('#status').textContent='a fresh day. choose a floor.';render();};
document.addEventListener('keydown',e=>{if(e.altKey||e.ctrlKey||e.metaKey||e.repeat)return;if(/^[0-4]$/.test(e.key)){e.preventDefault();go(Number(e.key));}});
setupSound();$('#status').textContent='start at floor 0 to pick up the first riders.';render();
