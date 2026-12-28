/* Original press, impact and sound. */
(function(root){
"use strict";
const $=id=>document.getElementById(id);
const {mulberry}=root.StampFaces;
// Canvas lettering is rasterized once. Load both weights used by postmarks
// and the paper footer before making masks, with a fallback on a slow network.
function fontsReady(){
  if(!document.fonts?.load)return Promise.resolve();
  const styles=['900 40px "Inter Tight"','800 40px "Inter Tight"','italic 600 40px "Bodoni Moda"',
    '500 20px "IBM Plex Mono"','600 20px "IBM Plex Mono"'];
  const fonts=Promise.all(styles.map(f=>document.fonts.load(f).catch(()=>null)));
  return Promise.race([fonts,new Promise(resolve=>setTimeout(resolve,2500))]);
}
function freshSeed(){try{const u=new Uint32Array(1);crypto.getRandomValues(u);return u[0];}catch(e){return(Math.random()*4294967296)>>>0;}}
let ac=null,master=null,soundOn=false,noiseBuf=null;
function wake(){try{if(!ac){ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.gain.value=soundOn?.55:0;master.connect(ac.destination);noiseBuf=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}if(ac.state==="suspended")ac.resume();}catch(e){ac=null;}}
function setSound(on){soundOn=on;$("sound").setAttribute("aria-pressed",String(on));$("sound").textContent=on?"Sound on":"Sound off";if(master)master.gain.setTargetAtTime(on?.55:0,ac.currentTime,.03);}
$("sound").addEventListener("click",()=>{wake();setSound(!soundOn);});
function savePNG(cv,name){cv.toBlob(b=>{if(!b)return;const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},800);},"image/png");}
function paper(W,H,seed,base){const c=document.createElement("canvas");c.width=W;c.height=H;const p=c.getContext("2d");const r=mulberry(seed);p.fillStyle=base||"#fbf8f0";p.fillRect(0,0,W,H);for(let i=0;i<W*H/260;i++){const a=r()*.05;p.fillStyle=r()<.5?"rgba(120,104,70,"+a+")":"rgba(255,255,255,"+(a*1.4)+")";p.fillRect(r()*W,r()*H,1+r()*2.2,1);}return c;}
// impact layer: one canvas over the page, clicks pass through; haptics where the phone has them
const FX=(function(){
 const calm=window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches;
 const c=document.createElement("canvas");c.setAttribute("aria-hidden","true");c.style.cssText="position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:50";document.body.appendChild(c);
 const x=c.getContext("2d");let dpr=1,list=[],run=false;
 function size(){dpr=Math.min(2,window.devicePixelRatio||1);c.width=innerWidth*dpr;c.height=innerHeight*dpr;}size();addEventListener("resize",size);
 function loop(t){x.setTransform(dpr,0,0,dpr,0,0);x.clearRect(0,0,innerWidth,innerHeight);list=list.filter(b=>{const k=(t-b.t0)/b.life;if(k>=1)return false;draw(b,k);return true;});if(list.length)requestAnimationFrame(loop);else run=false;}
 function ease(k){return 1-Math.pow(1-k,3);}
 function draw(b,k){const e=ease(Math.min(1,k*1.6)),fade=k<.55?1:1-(k-.55)/.45;x.save();x.translate(b.x,b.y);x.globalAlpha=fade;
  // speed lines
  x.strokeStyle=b.col;x.lineCap="round";for(const r of b.rays){const a=r.a,r0=18+e*r.l*.35,r1=24+e*r.l;x.lineWidth=r.w*(1-k);x.beginPath();x.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);x.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);x.stroke();}
  // halftone ring
  x.fillStyle=b.col;for(let i=0;i<22;i++){const a=i/22*Math.PI*2+b.spin,r=30+e*46;x.beginPath();x.arc(Math.cos(a)*r,Math.sin(a)*r,3.2*(1-k),0,7);x.fill();}
  // the sound word, slapped on with a pop and a drift
  if(b.word){const s=k<.12?.4+k/.12*.75:1.15-Math.min(.15,(k-.12)*.6);x.translate(b.dx*e,-22-e*20);x.rotate(b.rot);x.scale(s,s);x.font='italic 900 '+b.fs+'px "Inter Tight",Arial,sans-serif';x.textAlign="center";x.textBaseline="middle";x.lineJoin="round";x.lineWidth=9;x.strokeStyle="#15130f";x.strokeText(b.word,0,0);x.lineWidth=4;x.strokeStyle="#fbf8f0";x.strokeText(b.word,0,0);x.fillStyle=b.col;x.fillText(b.word,0,0);}
  x.restore();}
 function burst(px,py,word,col,big){if(calm)return;const rays=[];const n=big?16:11;for(let i=0;i<n;i++)rays.push({a:i/n*Math.PI*2+Math.random()*.3,l:(big?110:70)+Math.random()*50,w:2+Math.random()*4});
  list.push({x:px,y:py,word,col:col||"#d8341b",rays,t0:performance.now(),life:big?900:650,rot:(Math.random()-.5)*.35,dx:(Math.random()-.5)*30,spin:Math.random(),fs:big?54:38});if(!run){run=true;requestAnimationFrame(loop);}}
 function at(el,ev){if(ev&&ev.clientX!=null&&ev.clientX!==0)return[ev.clientX,ev.clientY];const r=el.getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2];}
 function squash(el){if(calm||!el.animate)return;el.animate([{transform:"scale(1)"},{transform:"scale(1.07,.86)"},{transform:"scale(.96,1.05)"},{transform:"scale(1.01,.99)"},{transform:"scale(1)"}],{duration:420,easing:"cubic-bezier(.2,.9,.3,1.2)"});}
 function buzz(p){try{if(navigator.vibrate)navigator.vibrate(p);}catch(e){}}
 // every button springs a little
 document.addEventListener("pointerdown",ev=>{const b=ev.target.closest&&ev.target.closest("button");if(b&&!b.disabled){squash(b);buzz(6);}},{passive:true});
 return{burst,at,buzz,calm};
})();
// foley kit: everything synthesized, through a small office-room reverb
const SFX=(function(){
 let verb=null;
 function bus(){if(!ac)return null;if(!verb){try{const len=ac.sampleRate*1.1,ir=ac.createBuffer(2,len,ac.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3.2)*.6;}verb=ac.createConvolver();verb.buffer=ir;const v=ac.createGain();v.gain.value=.28;verb.connect(v);v.connect(master);}catch(e){verb=null;}}return verb;}
 function out(node){node.connect(master);const v=bus();if(v)node.connect(v);}
 function ok(){return ac&&soundOn&&noiseBuf;}
 function nz(t,len,type,freq,q,vol,sweep){const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;s.loop=true;f.type=type;f.frequency.setValueAtTime(freq,t);if(sweep)f.frequency.exponentialRampToValueAtTime(sweep,t+len);f.Q.value=q;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(f);f.connect(g);out(g);s.start(t,Math.random()*.4);s.stop(t+len+.02);}
 function osc(t,len,type,f0,f1,vol){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.003);g.gain.exponentialRampToValueAtTime(.0008,t+len);o.connect(g);out(g);o.start(t);o.stop(t+len+.02);}
 const T=(d)=>ac.currentTime+(d||0);
 return{
  click(d,pitch){if(!ok())return;const t=T(d);nz(t,.025,"highpass",3000*(pitch||1),.7,.5);osc(t,.03,"triangle",1800*(pitch||1),900,.06);},
  thunk(d,weight){if(!ok())return;const t=T(d),w=weight||1;osc(t,.22*w,"sine",120,42,.55);nz(t,.07,"lowpass",900,.8,.6);nz(t,.03,"bandpass",2400,2,.25);},
  ratchet(n,d){if(!ok())return;for(let i=0;i<n;i++){const t=T((d||0)+i*.028);nz(t,.012,"bandpass",3800+Math.random()*600,6,.35);}},
  rustle(d){if(!ok())return;const t=T(d);nz(t,.35,"bandpass",5200,.9,.22,1800);nz(t+.05,.25,"highpass",6000,.7,.1);},
  creak(d){if(!ok())return;const t=T(d);const o=ac.createOscillator(),g=ac.createGain(),f=ac.createBiquadFilter();o.type="sawtooth";o.frequency.setValueAtTime(95,t);o.frequency.linearRampToValueAtTime(140,t+.18);f.type="bandpass";f.frequency.value=900;f.Q.value=6;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.09,t+.05);g.gain.exponentialRampToValueAtTime(.0008,t+.2);o.connect(f);f.connect(g);out(g);o.start(t);o.stop(t+.22);},
  crunch(d){if(!ok())return;const t=T(d);for(let i=0;i<6;i++)nz(t+i*.012,.04,"bandpass",700+Math.random()*1400,2,.4);osc(t,.16,"sine",70,38,.5);},
  bell(d){if(!ok())return;const t=T(d);[1,2.76,5.4,8.9].forEach((m,i)=>osc(t,1.4/(i+1),"sine",1320*m,null,.12/(i+1)));},
  chime(d){if(!ok())return;const t=T(d);[784,988,1175,1568].forEach((f,i)=>osc(t+i*.07,.6,"sine",f,null,.08));}
 };
})();
setSound(true);
const INKS=[["Red","#c62a1e"],["Pink","#d94a7c"],["Marigold","#df8d12"],["Green","#1d6b46"],["Blue","#1f3fae"],["Violet","#5b2a86"],["Black","#1a1814"],["White","#f6f1e4"]];
const SHEETS=[["Cream","#fbf8f0"],["Kraft","#d9c39a"],["Blush","#f4d9d6"],["Night","#17181f"],["Passport","#e8f1e9"]];
const SHAPES=[["Wide",2400,1600],["Tall",1600,2200],["Square",2000,2000]];
root.StampPress={fontsReady,freshSeed,wake,SFX,FX,paper,savePNG,INKS,SHEETS,SHAPES};
})(globalThis);
