// music for an office — original score and instruments, CC0.
// BPM is always a quarter-note pulse; meters retain their written denominator.
export const TRACKS = [
  {id:'lift',title:'the lift',key:'C major',root:60,scale:[0,2,4,5,7,9,11],bpm:96,meter:[4,4],bars:32,voice:0,color:'#ffb81f',note:'a small ascending thought. doors on the left.',melody:[0,2,4,6,5,4,2,1, 2,3,5,7,6,4,3,0],rhythm:[0,.75,1.5,2.75],chords:[0,5,3,4]},
  {id:'photocopier',title:'the photocopier',key:'D dorian',root:62,scale:[0,2,3,5,7,9,10],bpm:126,meter:[7,8],bars:48,voice:1,color:'#79d3bd',note:'one copy, slightly crooked. then another.',melody:[0,4,1,3,6,2,5,1, 0,2,6,4,3,1,2,0],rhythm:[0,.5,1.5,2.5],chords:[0,3,1,0]},
  {id:'rain',title:'rain on the car park',key:'E-flat major',root:63,scale:[0,2,4,5,7,9,11],bpm:72,meter:[6,8],bars:32,voice:2,color:'#33488f',note:'the painted lines are having a wash.',melody:[7,4,5,2,3,1,4,0, 2,5,4,6,3,2,1,0],rhythm:[0,1,1.5,2.5],chords:[0,5,1,4]},
  {id:'vending',title:'the vending machine at 3 am',key:'F-sharp minor',root:66,scale:[0,2,3,5,7,8,10],bpm:84,meter:[5,4],bars:24,voice:3,color:'#b79bff',note:'a little song behind the glass.',melody:[0,1,4,3,2,6,5,4, 3,4,7,6,4,2,1,0],rhythm:[0,1.25,2.5,4],chords:[0,5,2,6]},
  {id:'stapler',title:'a stapler waltz',key:'G major',root:67,scale:[0,2,4,5,7,9,11],bpm:108,meter:[3,4],bars:48,voice:4,color:'#ff5f3f',note:'two sheets. three steps. very formal.',melody:[4,2,3,0,1,5,4,2, 6,5,3,4,2,1,3,0],rhythm:[0,1,1.5,2],chords:[0,3,4,0]},
  {id:'meeting',title:'the long meeting',key:'B-flat lydian',root:58,scale:[0,2,4,6,7,9,11],bpm:66,meter:[11,8],bars:16,voice:5,color:'#ffeecb',note:'the agenda has grown a second agenda.',melody:[0,3,2,6,4,1,5,3, 7,6,2,4,5,3,1,0],rhythm:[0,1.5,3,4.5],chords:[0,1,4,0]},
  {id:'friday',title:'friday',key:'A mixolydian',root:69,scale:[0,2,4,5,7,9,10],bpm:118,meter:[2,4],bars:72,voice:6,color:'#79d3bd',note:'the last email can wait a tiny bit.',melody:[0,2,5,4,6,3,4,1, 2,4,7,5,3,6,2,0],rhythm:[0,.5,.75,1.5],chords:[0,6,3,0]},
  {id:'lights',title:'somebody left the lights on',key:'B minor',root:59,scale:[0,2,3,5,7,8,10],bpm:58,meter:[9,8],bars:16,voice:7,color:'#b79bff',note:'the room is keeping a place for you.',melody:[7,6,4,5,2,3,1,4, 6,2,5,3,4,1,2,0],rhythm:[0,1.5,2.5,3.5],chords:[0,3,5,4]}
];
export function duration(track) { return track.bars * track.meter[0] * 4 / track.meter[1] * 60 / track.bpm; }
export function pitch(track, degree) { const octave=Math.floor(degree/7); return track.root + octave*12 + track.scale[((degree%7)+7)%7]; }
export function position(track, time) { const d=duration(track); return ((time%d)+d)%d; }
export function score(track) {
  const events=[], beat=60/track.bpm, bar=track.meter[0]*4/track.meter[1];
  const add=(b,n,len,voice,amp,pan=0)=>events.push({at:b*beat,note:n,length:len*beat,voice,amp,pan});
  for(let b=0;b<track.bars;b++) {
    const section=Math.floor(b/ (track.bars/4));
    const chord=track.chords[Math.floor(b/2)%4];
    // Four acts: statement, answer, quiet middle, return. Each phrase has a cadence.
    const phrase=b%4;
    for(let j=0;j<4;j++) {
      if(section===2 && j%2===1) continue;
      let degree=track.melody[phrase*4+j];
      if(section===1) degree += (phrase===1 ? 2 : 0);
      if(section===3 && phrase===2) degree+=7;
      const next=j===3?bar:track.rhythm[j+1];
      const len=(next-track.rhythm[j])*(track.voice===5||track.voice===7?1.7:.82);
      add(b*bar+track.rhythm[j],pitch(track,degree),len,track.voice,.28*(section===2?.8:1),Math.sin(j*2)*.28);
    }
    // Bass and chord spacing follow each object's meter rather than one reused beat.
    add(b*bar,pitch(track,chord-14),bar*.85,8,.24,-.08);
    const chordTimes=track.id==='stapler'?[1,2]:track.id==='friday'?[.25,1.25]:[0];
    for(const offset of chordTimes) for(const [k,interval] of [0,2,4].entries())
      add(b*bar+offset,pitch(track,chord+interval-7),track.id==='stapler'?.5:bar*.9,9,.065,k*.35-.35);
    if(section!==2) {
      const ticks=track.id==='rain'?6:track.id==='photocopier'?7:track.id==='friday'?4:track.id==='stapler'?3:2;
      for(let j=0;j<ticks;j++) add(b*bar+j*bar/ticks,36+j,.08,10+track.voice,.035, j%2?.55:-.55);
    }
  }
  return events.sort((a,b)=>a.at-b.at);
}
export function instrument(voice, phase, age, length, seed=1) {
  const attack=voice===5||voice===7||voice===9?.12:.008;
  const env=Math.min(1,age/attack)*Math.pow(Math.max(0,1-age/length),voice===5||voice===9?1:2);
  const s=Math.sin(phase), h=Math.sin(phase*2), q=Math.sin(phase*3);
  if(voice>=10) { const noise=Math.sin((age*17291+seed*13.7)*93.13)*43758.5453; return (noise-Math.floor(noise)-.5)*env*Math.exp(-age*45)*(voice===12?.5:1); }
  let wave;
  switch(voice) {
    case 0: wave=s+.22*h;break; // lift: soft floor-indicator reed
    case 1: wave=s*.7+q*.3+Math.sin(phase*5)*.12;break; // copier: dry roller clavinet
    case 2: wave=Math.sin(phase+1.8*s*Math.exp(-age*5));break; // rain: FM droplets
    case 3: wave=s+.36*Math.sin(phase*2.01)*Math.exp(-age*7);break; // vending: tine bars
    case 4: wave=s+.32*q+.14*Math.sin(phase*4);break; // stapler: little harpsichord
    case 5: wave=s+.16*h+.08*q;break; // meeting: sustained reed organ
    case 6: wave=Math.sin(phase+.6*h);break; // friday: rounded rubber pluck
    case 7: wave=s*.8+Math.sin(phase*3.002)*.2;break; // lights: glass harmonics
    case 8: wave=s+.12*h;break;
    default: wave=s*.85+h*.15;
  }
  return wave*env;
}
export function measure(channels) {
  let peak=0,sum=0,n=0;
  for(const channel of channels) for(const x of channel) { peak=Math.max(peak,Math.abs(x));sum+=x*x;n++; }
  return {peak,rms:Math.sqrt(sum/n),db:20*Math.log10(Math.sqrt(sum/n)||1e-12)};
}
export function render(track, sampleRate=44100) {
  if(!TRACKS.includes(track) || !Number.isInteger(sampleRate) || sampleRate<8000 || sampleRate>96000) throw new RangeError('unknown track or sample rate');
  const size=Math.round(duration(track)*sampleRate), channels=[new Float32Array(size),new Float32Array(size)];
  for(const [e,event] of score(track).entries()) {
    const start=Math.round(event.at*sampleRate), count=Math.ceil(event.length*sampleRate);
    const f=440*2**((event.note-69)/12), step=2*Math.PI*f/sampleRate;
    const l=Math.sqrt((1-event.pan)/2),r=Math.sqrt((1+event.pan)/2);
    for(let i=0;i<count;i++) {
      const value=instrument(event.voice,step*i,i/sampleRate,event.length,e)*event.amp;
      // Circular overlap gives the first sample the previous cycle's release tails.
      const at=(start+i)%size;
      channels[0][at]+=value*l;channels[1][at]+=value*r;
      if(event.voice<8) { const echo=(at+Math.round(sampleRate*.1875))%size; channels[0][echo]+=value*r*.16;channels[1][echo]+=value*l*.16; }
    }
  }
  // Remove DC, match integrated RMS, keep at least 3 dB of headroom.
  for(const channel of channels) { let mean=0;for(const x of channel) mean+=x;mean/=size;for(let i=0;i<size;i++)channel[i]-=mean; }
  const m=measure(channels),gain=Math.min(.105/m.rms,.7/m.peak);
  for(const channel of channels)for(let i=0;i<size;i++)channel[i]*=gain;
  return {channels,sampleRate,duration:size/sampleRate,...measure(channels)};
}
export function wav({channels,sampleRate}) {
  const size=channels[0].length,buffer=new ArrayBuffer(44+size*4),view=new DataView(buffer);
  const str=(at,s)=>{for(let i=0;i<s.length;i++)view.setUint8(at+i,s.charCodeAt(i));};
  str(0,'RIFF');view.setUint32(4,36+size*4,true);str(8,'WAVE');str(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,2,true);view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*4,true);view.setUint16(32,4,true);view.setUint16(34,16,true);str(36,'data');view.setUint32(40,size*4,true);
  for(let i=0;i<size;i++)for(let c=0;c<2;c++)view.setInt16(44+i*4+c*2,Math.round(Math.max(-1,Math.min(1,channels[c][i]))*32767),true);
  return new Uint8Array(buffer);
}
