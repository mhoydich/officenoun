import {createGame,move,release,step,QUOTES,clamp} from './physics.mjs';
import {makeNouns,drawNoun,banknote} from './art.mjs';
const $=id=>document.getElementById(id),canvas=$('court'),ctx=canvas.getContext('2d');
const nouns=makeNouns(globalThis.OfficeNoun,globalThis.OFFICE_TRAITS),ben=document.querySelector('.coach img');
let game=null,paused=false,attempt=0,target=0,held=false,pointer=null,lastPointer=null,power=0,acc=0,last=0,sound=false,audio=null,trail=[];
const keys=new Set(),reduced=matchMedia('(prefers-reduced-motion: reduce)');
// A short noise impulse through a resonator: paddle and court effects, no music.
function tok(bounce=false){
 if(!sound||!audio)return;
 const t=audio.currentTime,buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*.045),audio.sampleRate),data=buffer.getChannelData(0);
 for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.exp(-i/(data.length*.14));
 const source=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();source.buffer=buffer;filter.type='bandpass';filter.frequency.value=bounce?430:1150;filter.Q.value=3;gain.gain.setValueAtTime(bounce?.22:.45,t);source.connect(filter).connect(gain).connect(audio.destination);source.start(t);source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();};
}
$('sound').onclick=async()=>{
 try{audio??=new AudioContext();await audio.resume();sound=!sound;$('sound').textContent=sound?'sound on':'sound off';$('sound').setAttribute('aria-pressed',String(sound));tok();}catch{$('status').textContent='sound is unavailable. you can still play.';}
};
function resetInput(){held=false;pointer=null;lastPointer=null;power=0;keys.clear();if(game)game.pending=0;}
function pause(value){if(!game||['won','over'].includes(game.mode))return;paused=value;resetInput();$('pause').textContent=paused?'resume':'pause';$('status').textContent=paused?'take your time. paused.':'watch the bounce.';}
$('pause').onclick=()=>{pause(!paused);if(!paused)canvas.focus();};
$('start').onclick=()=>{attempt++;game=createGame(attempt);target=3;paused=false;trail=[];acc=0;resetInput();$('reward').hidden=true;$('pause').disabled=false;$('pause').textContent='pause';$('start').textContent='start over';$('status').textContent='underhand serve. watch a bounce on each side.';canvas.focus();};
function endRally(){
 $('pause').disabled=true;resetInput();
 const [quote,year]=QUOTES[(attempt-1)%QUOTES.length];$('quote').textContent='“'+quote+'”';$('year').textContent='poor richard’s almanack · '+year;
 if(game.mode==='won'){$('status').textContent='one hundred dinks. coach has something for you.';$('reward').hidden=false;banknote($('note').getContext('2d'),ben);$('save').focus();}
 else $('status').textContent=game.reason+' '+game.count+' dinks.';
}
$('save').onclick=()=>{$('note').toBlob(blob=>{if(!blob){$('status').textContent='the picture could not be saved. try again.';return;}const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='one-hundred-dinks.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);},'image/png');};
function pointerX(e){return clamp(((e.clientX-canvas.getBoundingClientRect().left)/canvas.clientWidth-.5)*23,-8.5,8.5);}
canvas.addEventListener('pointerdown',e=>{if(pointer!==null||!game||paused)return;pointer=e.pointerId;canvas.setPointerCapture(pointer);held=true;target=pointerX(e);power=0;lastPointer={x:target,t:e.timeStamp};canvas.focus();});
canvas.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;target=pointerX(e);const dt=Math.max(.008,(e.timeStamp-lastPointer.t)/1000);power=clamp(Math.abs(target-lastPointer.x)/dt/35,0,1);lastPointer={x:target,t:e.timeStamp};});
canvas.addEventListener('pointerup',e=>{if(e.pointerId!==pointer)return;if(e.timeStamp-lastPointer.t>120)power=0;release(game,power);resetInput();});
canvas.addEventListener('pointercancel',resetInput);canvas.addEventListener('lostpointercapture',()=>{if(pointer!==null)resetInput();});
canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight',' ','Shift','p','P'].includes(e.key)){e.preventDefault();if(e.key.toLowerCase()==='p'){if(!e.repeat)pause(!paused);return;}keys.add(e.key);if(e.key===' ')held=true;}});
canvas.addEventListener('keyup',e=>{keys.delete(e.key);if(e.key===' '){e.preventDefault();if(game&&!paused&&held)release(game,e.shiftKey?1:0);held=false;}});
canvas.addEventListener('blur',()=>pause(true));document.addEventListener('visibilitychange',()=>{if(document.hidden)pause(true);});
function project(x,y,z=0){const s=7.4+(y+22)/44*4.1;return {x:195+x*s,y:90+(y+22)*7.4-z*14};}
function polygon(points,fill,stroke){ctx.beginPath();points.forEach(([x,y],i)=>{const p=project(x,y);if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);});ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1.3;ctx.stroke();}}
function line(x1,y1,x2,y2,color='#ffeecb'){const a=project(x1,y1),b=project(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
function draw(){
 ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingEnabled=false;ctx.fillStyle='#0b1533';ctx.fillRect(0,0,390,500);
 const labelSize=Math.max(14,14*390/canvas.clientWidth);
 ctx.fillStyle='#b79bff';ctx.font=`500 ${labelSize}px Jost, sans-serif`;ctx.fillText('the kitchen line club',20,29);
 polygon([[-10,-22],[10,-22],[10,22],[-10,22]],'#33488f','#ffeecb');polygon([[-10,-7],[10,-7],[10,7],[-10,7]],'#79d3bd');
 for(const y of [-7,7])line(-10,y,10,y);line(0,-22,0,-7);line(0,7,0,22);
 // Net mesh and the slight center sag are drawn before the whole characters.
 for(let x=-10;x<=10;x+=1){const p=project(x,0),top=project(x,0,34/12+(x*x/100)/6);ctx.strokeStyle='#13204d';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(top.x,top.y);ctx.stroke();}
 const left=project(-10,0,3),middle=project(0,0,34/12),right=project(10,0,3);ctx.strokeStyle='#ffeecb';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(left.x,left.y);ctx.quadraticCurveTo(middle.x,middle.y+2,right.x,right.y);ctx.stroke();
 const state=game||{playerX:0,playerY:7.6,opponentX:0,opponentY:-7.6,ball:{x:0,y:-4,z:1.8},mode:'ready'};
 const p=project(state.playerX,state.playerY),o=project(state.opponentX,state.opponentY);
 const b=state.ball,shadow=project(b.x,b.y),ball=project(b.x,b.y,b.z);
 ctx.fillStyle='#13204d66';ctx.beginPath();ctx.ellipse(shadow.x,shadow.y,5+b.z*.25,2.5,0,Math.PI*2);ctx.fill();
 if(!reduced.matches){trail.forEach((v,i)=>{ctx.fillStyle=`rgba(255,238,203,${i/trail.length*.25})`;ctx.beginPath();ctx.arc(v.x,v.y,2,0,Math.PI*2);ctx.fill();});}
 ctx.fillStyle='#ffb81f';ctx.beginPath();ctx.arc(ball.x,ball.y,4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#13204d';ctx.fillRect(ball.x-1,ball.y-1,1,1);
 // Full 32×32 grids, integer scaling; paddles sit beside, never over, a Noun.
 if(state.mode==='opening'&&ben.complete&&ben.naturalWidth)ctx.drawImage(ben,Math.round(o.x)-56,Math.round(o.y)-48,48,48);
 else drawNoun(ctx,nouns.pickle,Math.round(o.x)-56,Math.round(o.y)-48,1.5);
 drawNoun(ctx,nouns.player,Math.round(p.x)-76,Math.round(p.y)-64,2);
 ctx.fillStyle=held?'#ffb81f':'#ff9fb0';ctx.beginPath();ctx.ellipse(p.x,p.y-30,7,10,-.4,0,Math.PI*2);ctx.fill();ctx.fillRect(p.x+2,p.y-22,3,12);
 ctx.fillStyle='#ffeecb';ctx.font=`500 ${labelSize}px Jost, sans-serif`;ctx.fillText(held?'let go after the bounce':'slide • soften • release',20,476);
 if(paused){ctx.fillStyle='#0b1533dd';ctx.fillRect(85,215,220,58);ctx.fillStyle='#ffeecb';ctx.font='500 24px Jost';ctx.fillText('a little breather.',110,252);}
}
function frame(t){
 const dt=Math.min((t-last)/1000,.05);last=t;
 if(game&&!paused&&!['won','over'].includes(game.mode)){
  acc+=dt;while(acc>=1/120){
   if(game.mode==='rally'){if(keys.has('ArrowLeft'))target-=12/120;if(keys.has('ArrowRight'))target+=12/120;target=clamp(target,-8.5,8.5);move(game,target,1/120);}
   const before=game.mode;step(game);for(const event of game.events){if(event==='hit'||event==='bounce')tok(event==='bounce');if(event==='smash')$('status').textContent='a high ball. here comes the smack.';if(event==='count')$('status').textContent=game.count<=10?'a soft one. keep going.':'watch the next bounce.';}
   if(before==='opening'&&game.mode==='rally'){$('status').textContent='your turn. slide, then let go after the bounce.';target=game.playerX;}
   if(game.mode==='over'||game.mode==='won'){endRally();acc=0;break;}acc-=1/120;
  }
  trail.push(project(game.ball.x,game.ball.y,game.ball.z));if(trail.length>9)trail.shift();
 }
 $('count').textContent=String(game?.count||0).padStart(2,'0');$('phase').textContent=paused?'paused':game?.mode==='opening'?'serve • bounce • return':game?.mode==='won'?'one hundred.':game?.mode==='rally'?(game.bounces&&game.receiver===1?'bounce. now release.':'follow the little arc.'):'soft hands. small arc.';
 draw();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
