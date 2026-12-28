import {LEVELS} from './levels.js';
import {start,act,won,solve} from './model.js';
import {el,noun,sound,setupSound} from '../common.js';
const $=s=>document.querySelector(s), best=new Map();
let index=0,state=start(LEVELS[0]),history=[];
LEVELS.forEach((_,i)=>{const o=el('option',String(i+1).padStart(2,'0'));o.value=i;$('#level').append(o);});
function load(i){index=i;state=start(LEVELS[i]);history=[];$('#level').value=i;$('#hint-text').textContent='';$('#status').textContent='you are in room 1. the mint border follows you.';render();}
function play(room){
 const next=act(LEVELS[index],state,room);
 if(!next){$('#status').textContent=room===state.room?'that wire reaches a sealed room. try undo.':'walk beside your room, after its light is off. sealed rooms stay closed.';return;}
 history.push(state);state=next;sound();$('#hint-text').textContent='';
 if(won(LEVELS[index],state))best.set(index,Math.min(best.get(index)??Infinity,state.moves));
 $('#status').textContent=room===history.at(-1).room?`switch ${room+1}: lights ${room+1} and ${LEVELS[index].wires[room]+1} changed.`:`room ${room+1}. room ${history.at(-1).room+1} is sealed.`;
 render();if(won(LEVELS[index],state))$('#ending button').focus();else $('#rooms').children[room].focus({preventScroll:true});
}
function render(){
 const level=LEVELS[index],rooms=$('#rooms');rooms.style.setProperty('--cols',level.width);rooms.replaceChildren();
 level.wires.forEach((wire,r)=>{
 const lit=Boolean(state.lights&(1<<r)),sealed=Boolean(state.sealed&(1<<r)),here=state.room===r;
 const button=el('button',undefined,`room${lit?' lit':''}${sealed?' sealed':''}${here?' here':''}${r===level.wires[state.room]?' wired':''}`);
 button.append(el('span',`${r+1}${r===level.wires.length-1?' · exit':''}`),el('span',undefined,'lamp'));
 button.append(here?noun(71):el('span',sealed?'sealed':lit?'light on':'light off','empty'));
 button.append(el('small',`switch ↔ ${wire+1}`));
 button.setAttribute('aria-label',`room ${r+1}${here?', you are here':''}, ${sealed?'sealed':lit?'light on':'light off'}, switch also flips room ${wire+1}${r===level.wires.length-1?', exit':''}`);
 button.onclick=()=>play(r);button.disabled=sealed||won(level,state);rooms.append(button);
 });
 $('#chapter').textContent=index<3?'a straight hall':index<10?'a turn in the hall':index<20?'the long way around':'the last lights';
 $('#lesson').textContent=index===0?'one switch. two lights.':index<3?'dark first. then a step.':index<10?'look at the wire before leaving.':index<20?'a short way can leave a light behind.':'read the whole floor.';
 $('#moves').textContent=`${state.moves} taps`;
 $('#score').textContent=`best ${best.has(index)?best.get(index)+' taps':'—'}`;
 $('#undo').disabled=!history.length;
 $('#path').replaceChildren(...LEVELS.map((_,i)=>el('span',undefined,best.has(i)?'passed':'')));
 const ending=$('#ending');ending.hidden=!won(level,state);ending.replaceChildren();
 if(won(level,state)){
 const all=best.size===30;
 ending.append(el('h2',all?'the whole office is quiet.':'this floor is sleeping.'),el('p',all?'thirty plans closed. the front door clicks shut.':`${best.size} / 30 plans closed. ${state.moves} taps here.`));
 const next=el('button',all?'walk it again':'next plan','primary');next.onclick=()=>{sound();load(all?0:(index+1)%30);$('#rooms button').focus();};ending.append(next);
 if(all){
   const wall=el('a','Black Tez left someone on the night shift.','afterword');
   wall.href='/piece/the-midnight-watcher/';
   ending.append(wall);
 }
 }
}
$('#level').onchange=e=>{sound();load(Number(e.target.value));};
$('#undo').onclick=()=>{if(history.length){state=history.pop();sound();$('#status').textContent='one step back.';$('#hint-text').textContent='';render();}};
$('#retry').onclick=()=>{sound();load(index);};
$('#hint').onclick=()=>{sound();const path=solve(LEVELS[index],state);$('#hint-text').textContent=path===null?'this route is closed. undo or retry.':!path.length?'all dark. you are out.':path[0]===state.room?`tap your room, ${state.room+1}, to flip the switch.`:`walk to room ${path[0]+1}.`;};
setupSound();load(0);
