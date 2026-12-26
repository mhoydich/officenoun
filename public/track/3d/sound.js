// Original CC0 procedural sound. No recordings; no familiar bugle call.
export function makeSound() {
  const c=new (window.AudioContext||window.webkitAudioContext)(),out=c.createGain();out.gain.value=.18;out.connect(c.destination);
  const buffer=c.createBuffer(1,c.sampleRate*2,c.sampleRate),data=buffer.getChannelData(0);let seed=7,last=0;
  for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;last=last*.93+((seed>>>0)/4294967296-.5)*.1;data[i]=last;}
  const crowd=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain();crowd.buffer=buffer;crowd.loop=true;filter.type='bandpass';filter.frequency.value=650;gain.gain.value=.25;crowd.connect(filter).connect(gain).connect(out);crowd.start();let next=0,called=0;
  function tone(t,hz,duration,volume,type){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(hz,t);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(out);o.start(t);o.stop(t+duration+.02);}
  return { context:c, close(){return c.close();}, tick(s){
    if(c.state!=='running')return;const t=c.currentTime;
    gain.gain.setTargetAtTime(s.u>0&&s.u<s.first+2?.65:.2,t,.4);
    if(s.u>=-2&&s.u<1&&called!==s.n){called=s.n;[[0,392],[.19,523.25],[.48,440],[.76,659.25]].forEach(([d,f])=>tone(t+d,f,.27,.16,'sawtooth'));}
    if(s.u>0&&s.u<s.first+3&&t>=next){tone(t,95,.07,.4,'sine');tone(t+.075,72,.09,.3,'triangle');tone(t+.17,110,.06,.24,'sine');next=t+.38;}
  }};
}
