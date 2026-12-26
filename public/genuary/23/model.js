import {wrap,ease} from '../off-common.js';
export const seconds=16, stepSeconds=.5;
// Original score: 32 short roller notes. The notch count encodes scale degree;
// a square means roller, a ring means glass. A dash is a rest.
const pitches=[0,3,1,5,2,4,1,-1, 6,4,2,5,1,3,0,-1, 2,5,6,3,4,1,5,2, 4,2,3,1,5,2,0,-1];
const scale=[48,50,53,55,57,60,62];
export const score=pitches.map((pitch,i)=>({pitch,midi:pitch<0?0:scale[pitch],voice:i>=16&&i<24?'glass':'roller',at:i*.5}));
export function state(t){t=wrap(t,seconds);const step=Math.floor(t/.5),age=t-step*.5;return {step,age,active:score[step].pitch>=0&&age<.43};}
export function sampleAt(t){const s=state(t),n=score[s.step];if(!s.active)return 0;
 const a=s.age,f=440*2**((n.midi-69)/12),env=Math.min(1,a/.009)*Math.exp(-a*10)*(1-Math.min(1,Math.max(0,(a-.36)/.07)));
 const tone=n.voice==='glass'?Math.sin(2*Math.PI*f*a+1.8*Math.sin(2*Math.PI*f*2*a)*Math.exp(-a*15)):Math.sin(2*Math.PI*f*a)+.28*Math.sin(2*Math.PI*f*3*a);
 const roller=Math.sin(2*Math.PI*93*a)*Math.sin(2*Math.PI*613*a)*Math.exp(-a*65);
 return .23*env*tone+.07*roller*(1-Math.min(1,a/.43));
}
export function renderSamples(sampleRate=44100){if(!Number.isInteger(sampleRate)||sampleRate<8000||sampleRate>96000)throw new RangeError('sample rate');return Float32Array.from({length:seconds*sampleRate},(_,i)=>sampleAt(i/sampleRate));}

// All mechanisms share the score clock. Releases and rests settle the lid/tray.
export function mechanism(t){
 t=wrap(t,seconds);const s=state(t),beat=s.active?Math.sin(Math.PI*s.age/.43)**2:0;
 const feed=wrap(t,2)/2;
 return {beat,lamp:(1-Math.cos(Math.PI*t/.5))/2,lid:9*beat,tray:5*beat,
  paper:170*ease(feed/.72),drop:32*ease((feed-.72)/.28),opacity:1-ease((feed-.86)/.14)};
}
