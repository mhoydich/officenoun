import '../../office-traits.js';import '../../office-noun.js';
import {C,rect,circle,text,noun,mount,ease} from '../off-common.js';
import {seconds,score,state,mechanism,renderSamples} from './model.js';
const grid=OfficeNoun.forDay(28).grid;
function draw(g,t,still=false,sounding=true){
 const s=state(t),motion=still?0:t,m=mechanism(motion),bloom=ease((motion-7)/1.5)*(1-ease((motion-11.5)/2));
 rect(g,0,0,1080,1080,C.navy);circle(g,500,395,310,C.blue);
 // Blank pages briefly become a paper sun, behind the entire machine and Noun.
 for(let i=0;i<12;i++){g.save();g.translate(485,410);g.rotate((i/12*Math.PI*2)*bloom);rect(g,-43,-60-bloom*240,86,180,C.cream);rect(g,-28,-42-bloom*240,56,5,i%2?C.coral:C.sun);g.restore();}
 rect(g,206,389,560,295,C.deep);rect(g,180,340,560,285,C.mint);rect(g,180,340-m.lid,560,48,C.cream);
 rect(g,218,408,330,14,C.navy);rect(g,218+m.lamp*300,408,30,14,C.sun);
 rect(g,584,411,112,64,C.navy);circle(g,612,444,10,s.active&&sounding?C.sun:C.blue);text(g,String(s.step+1).padStart(2,'0'),640,454,26,C.cream);
 rect(g,221,501,469,69,C.navy);rect(g,245,522,420,9,C.deep);
 // A sheet advances through the dark mouth, lands, then clears for the next copy.
 rect(g,229,635+m.tray,450,18,C.blue);
 g.save();g.beginPath();g.rect(240,535,430,230);g.clip();g.globalAlpha=m.opacity;
 const top=535+m.paper-170+m.drop;
 rect(g,253,top,404,170,C.cream);
 for(let j=0;j<7;j++)rect(g,278,top+24+j*17,230+j%3*30,4,C.blue);
 g.restore();
 rect(g,217,625,42,69,C.deep);rect(g,663,625,42,69,C.deep);
 noun(g,grid,780,427,7); // Mug-head colleague: full 32×32 grid, clear of all paper.
 score.forEach((n,i)=>{const x=52+(i%16)*61,y=833+Math.floor(i/16)*88,lit=i===s.step&&s.active&&sounding;
  rect(g,x,y,53,73,lit?C.sun:C.blue);const ink=lit?C.navy:C.cream;
  if(n.pitch<0)rect(g,x+19,y+31,16,3,ink);else{for(let k=0;k<=n.pitch;k++)rect(g,x+8+k*5,y+48-k*5,3,10,ink);if(n.voice==='glass'){g.strokeStyle=ink;g.lineWidth=2;g.beginPath();g.arc(x+27,y+15,5,0,Math.PI*2);g.stroke();}else rect(g,x+22,y+10,10,10,ink);}
 });
}
async function audioFactory(){
 const ctx=new AudioContext(),samples=renderSamples(ctx.sampleRate),buffer=ctx.createBuffer(1,samples.length,ctx.sampleRate);buffer.copyToChannel(samples,0);
 let source=null,offset=0,epoch=0,playing=false;
 return {get playing(){return playing;},time(){return playing?(offset+ctx.currentTime-epoch)%seconds:offset;},async play(t){await ctx.resume();offset=t%seconds;epoch=ctx.currentTime;source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(ctx.destination);source.start(epoch,offset);playing=true;},pause(){if(!playing)return;offset=(offset+ctx.currentTime-epoch)%seconds;source.stop();source.disconnect();playing=false;}};
}
export const piece=mount(seconds,draw,audioFactory);
