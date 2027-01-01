// Feet, seconds. Exact linear-drag flight; fixed-step collision detection.
export const COURT = Object.freeze({halfWidth:10, halfLength:22, kitchen:7, radius:.12, gravity:32.174, drag:.22});
export const QUOTES = Object.freeze([
 ["little strokes fell great oaks",1750], ["haste makes waste",1753],
 ["he that can have patience can have what he will",1736], ["well done is better than well said",1737],
 ["great talkers, little doers",1733], ["a penny sav'd is twopence clear",1737]
]);
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const netHeight=x=>34/12+(2/12)*(clamp(Math.abs(x)/10,0,1)**2);
export const difficulty=n=>clamp((n-10)/90,0,1);
export function flight(b,dt){
 const k=COURT.drag,g=COURT.gravity,e=Math.exp(-k*dt),a=(1-e)/k;
 return {...b,x:b.x+b.vx*a,y:b.y+b.vy*a,z:b.z+(b.vz+g/k)*a-g*dt/k,vx:b.vx*e,vy:b.vy*e,vz:(b.vz+g/k)*e-g/k};
}
export function launch(from,x,y,time){
 const k=COURT.drag,g=COURT.gravity,a=(1-Math.exp(-k*time))/k;
 return {...from,vx:(x-from.x)/a,vy:(y-from.y)/a,vz:(COURT.radius-from.z+g*time/k)/a-g/k};
}
export function legalHit({feetY,bounces,opening}){
 return bounces>0 || (!opening && Math.abs(feetY)>COURT.kitchen);
}
export function createGame(seed=1){
 return {mode:'opening',count:0,seed,playerX:3,playerY:15,opponentX:-3,opponentY:-23,
 ball:launch({x:-3,y:-23,z:1.5},3,14,1.85),receiver:1,bounces:0,opening:2,pending:0,power:0,events:[],reason:'',volley:false};
}
export function move(s,x,dt){s.playerX+=clamp(x-s.playerX,-12*dt,12*dt);s.playerX=clamp(s.playerX,-8.5,8.5);}
export function release(s,power=0){if(s.mode==='rally'){s.pending=.38-.20*difficulty(s.count);s.power=clamp(power,0,1);}}
function random(s){s.seed=(Math.imul(1664525,s.seed)+1013904223)>>>0;return s.seed/4294967296;}
function end(s,reason){s.mode='over';s.reason=reason;s.events.push('end');}
function strike(s,side,smash=false){
 const b=s.ball; s.volley=s.bounces===0;
 if(!legalHit({feetY:side===1?s.playerY:s.opponentY,bounces:s.bounces,opening:s.opening>0})){end(s,'let it bounce in the kitchen.');return;}
 if(s.opening>0){
  s.opening--;
  s.ball=launch(b,side===1?-2:0,side===1?-14:4,side===1?1.65:1.25);
  if(!s.opening){s.mode='rally';s.playerY=7.6;s.opponentY=-7.6;}
 }else if(side===1){
  s.ball=launch(b,-s.playerX*.45,-4.5,.96+s.power*.65);
  s.pending=0;
 }else{
  const d=difficulty(s.count),target=(random(s)*2-1)*(1.2+5.8*d);
  s.ball=launch(b,target,4,smash?.57:1.03-.12*d);
  s.events.push(smash?'smash':'feed');
 }
 s.receiver=-side;s.bounces=0;s.events.push('hit');
}
export function step(s,dt=1/120){
 s.events=[];if(s.mode==='over'||s.mode==='won')return s;
 s.pending=Math.max(0,s.pending-dt);
 const old=s.ball,b=flight(old,dt);s.ball=b;
 if(old.y*b.y<=0 && old.y!==b.y){
  const t=-old.y/(b.y-old.y),z=old.z+(b.z-old.z)*t,x=old.x+(b.x-old.x)*t;
  if(z-COURT.radius<=netHeight(x)){end(s,'the net caught that one.');return s;}
 }
 if(b.z<=COURT.radius && b.vz<0){
  if(Math.abs(b.x)>10||Math.abs(b.y)>22){end(s,'just outside the lines.');return s;}
  if(Math.sign(b.y)!==s.receiver){end(s,'the ball stayed on its own side.');return s;}
  if(s.opening===2 && (b.y<=7||b.x<=0)){end(s,'the serve needs the opposite service box.');return s;}
  s.bounces++;s.events.push('bounce');b.z=COURT.radius;b.vz=-b.vz*.72;b.vx*=.82;b.vy*=.82;
  if(s.bounces>1){end(s,'two bounces. another try?');return s;}
  if(s.receiver===-1 && !s.opening){s.count++;s.events.push('count');if(s.count===100){s.mode='won';s.events.push('win');return s;}}
 }
 if(s.opening){
  if(s.receiver===1){s.playerX=b.x;s.playerY=15;}else{s.opponentX=b.x;s.opponentY=-15;}
  if(s.bounces && b.z>.5)strike(s,s.receiver);
 }else if(s.receiver===-1){
  s.opponentX=b.x;
  if(b.y<-3 && b.z>4 && b.vz<0)strike(s,-1,true);
  else if(s.bounces && b.z>.45)strike(s,-1);
 }else if(s.pending>0 && b.y>3.5 && b.y<10 && b.z>.2 && b.z<2.3 && Math.abs(s.playerX-b.x)<2.3-1.25*difficulty(s.count)){
  strike(s,1);
 }
 return s;
}
