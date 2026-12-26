// Original composition and physical sketches, CC0. 40 bars, F major, 100 bpm.
export const seconds = 96;
export const beat = .6;
export const players = Object.freeze(['stapler','typewriter','kettle','phones','drawer','copier','band','water']);
export const wrap = t => { if (!Number.isFinite(t)) throw new TypeError('finite time required'); return ((t % seconds) + seconds) % seconds; };
export const frequency = midi => 440 * 2 ** ((midi - 69) / 12);
const notes = [];
function add(player, b, pitch, duration, gain = 1, voice = 0) {
  notes.push(Object.freeze({player, time:b*beat, pitch, duration, gain, voice, id:notes.length}));
}
// Two original four-bar phrases: a held third, a small climb, a falling answer.
const melody = [[0,69,.82],[1.5,72,.7],[2.5,74,.7],[4,72,.82],[5.5,67,.7],[7,69,.7],[8,65,1.1],[10,67,.7],[11,69,.7],[12,72,1],[14,67,.7],[15,65,.5]];
const roots = [41,46,48,41,50,46,48,41];
for (let bar=0;bar<40;bar++) {
  const b=bar*4, movement=Math.floor(bar/8), solo=bar<2 || bar>=38;
  for (const offset of [0,2]) add('stapler',b+offset,65,.19,.65);
  if (solo || bar===37) continue;
  const settling=movement===4;
  if (movement>=1) {
    add('drawer',b,roots[bar%8],.72,.7);
    for (const offset of (settling?[2.5]:[1,2.5,3])) add('typewriter',b+offset,60,.12,.4);
    if (!settling && bar%2===1) add('typewriter',b+3.5,72,.28,.55,1);
  }
  if (movement>=2) {
    const chord=bar%4===1?[65,70,74,77]:bar%4===2?[64,67,72,76]:[65,69,72,77];
    if (!settling || bar%2===0) chord.forEach((p,v)=>add('phones',b+v*.5,p,.62,.34,v));
    if (bar% (settling?4:2)===0) add('copier',b,53,1.7,.4);
    add('water',b+3,roots[bar%8]+24,.35,.5);
  }
  if (movement>=3 && bar%2===0) add('kettle',b+1,bar%4===0?77:76,1.45,.5);
}
for(let phrase=0;phrase<10;phrase++) {
  for(const [b,p,d] of melody) {
    const when=phrase*16+b;
    if(when>=8 && when<148) add('band',when,p,d,phrase>=6?.85:.7);
  }
}
// A final, gently struck chord includes every player before the solo coda.
for (const player of players) if(player!=='stapler' && player!=='phones') add(player,148,player==='drawer'?41:player==='kettle'?77:65,player==='kettle'?1.4:.65,.45);
[65,69,72,77].forEach((pitch,voice)=>add('phones',148,pitch,.65,.3,voice));
export const events = Object.freeze(notes.sort((a,b)=>a.time-b.time || a.id-b.id));
export function activity(player,t,voice) {
  t=wrap(t); let strength=0, progress=0;
  for(const e of events) if(e.player===player && (voice===undefined || voice===e.voice)) {
    const age=t-e.time;
    if(age>=0 && age<e.duration) {
      const p=age/e.duration;
      const s=Math.sin(Math.PI*Math.min(1,age/.012)/2)*(1-p);
      if(s>strength) { strength=s; progress=p; }
    }
  }
  return {strength,progress};
}
function noise(n,seed) {
  let v=Math.imul(n+1,374761393)^Math.imul(seed+1,668265263);
  v=Math.imul(v^(v>>>13),1274126177); return ((v^(v>>>16))>>>0)/2147483648-1;
}
export function sample(e,t,rate) {
  if(t<=0 || t>=e.duration) return 0;
  const f=frequency(e.pitch), p=2*Math.PI*f*t, n=noise(Math.floor(t*rate),e.id);
  const attack=Math.min(1,t/.004), release=Math.min(1,(e.duration-t)/.025);
  let s=0;
  switch(e.player) {
    case 'stapler': s=.65*n*Math.exp(-t*65)+.4*Math.sin(2*Math.PI*1800*t)*Math.exp(-t*45)+.3*noise(Math.floor(t*rate),99)*Math.exp(-Math.abs(t-.038)*170);break;
    case 'typewriter': s=e.voice?(.4*n+.3*Math.sin(2*Math.PI*2300*t))*Math.exp(-t*12):(.75*n+.25*Math.sin(2*Math.PI*950*t))*Math.exp(-t*55);break;
    case 'kettle': { const phase=2*Math.PI*f*(t-.045*(1-Math.exp(-t/ .12))); s=(Math.sin(phase)+.15*Math.sin(phase*2)+.12*n)*Math.sin(Math.PI*t/e.duration)*.55;break; }
    case 'phones': s=(Math.sin(p)+.5*Math.sin(p*2.76))*Math.exp(-t*5)*( .72+.28*Math.cos(2*Math.PI*24*t));break;
    case 'drawer': s=.7*Math.sin(p+.6*Math.sin(p*2))*Math.exp(-t*6)+.35*n*Math.exp(-t*22);break;
    case 'copier': s=(.35*n+.3*Math.sin(2*Math.PI*(90*t+18*t*t)))*(Math.sin(Math.PI*t/e.duration)**2);break;
    case 'band': s=(Math.sin(p+1.2*Math.sin(p)*Math.exp(-t*12))+.2*Math.sin(2*p))*Math.exp(-t*3.8);break;
    case 'water': s=Math.sin(2*Math.PI*f*(t+.025*(1-Math.exp(-t/ .035))))*Math.exp(-t*14);break;
  }
  return s*attack*release*e.gain*.16;
}
export function sound(rate) {
  if(!Number.isInteger(rate)||rate<8000||rate>192000) throw new RangeError('sample rate must be an integer from 8000 to 192000');
  const left=new Float32Array(seconds*rate),right=new Float32Array(seconds*rate);
  for(const e of events) {
    const pan=[-.65,-.2,.25,.65,-.65,-.2,.25,.65][players.indexOf(e.player)];
    const l=Math.sqrt((1-pan)/2),r=Math.sqrt((1+pan)/2),start=Math.round(e.time*rate);
    for(let i=0;i<Math.ceil(e.duration*rate)&&start+i<left.length;i++) { const s=sample(e,i/rate,rate); left[start+i]+=s*l;right[start+i]+=s*r; }
  }
  let peak=0;
  for(let i=0;i<left.length;i++) peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
  const gain=.72/Math.max(.72,peak);
  if(gain<1) for(let i=0;i<left.length;i++){left[i]*=gain;right[i]*=gain;}
  return {left,right};
}
