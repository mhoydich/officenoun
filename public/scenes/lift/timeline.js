// Original scene and score, CC0. All timings are seconds on the same circular clock.
export const seconds = 120;
export const floors = Object.freeze(['post room','greenhouse','long things','rain room','watering','rehearsal','paper birds','lost property','sports cupboard','soft machinery','pickleball','night kitchen','cloud archive','cuttings','thread room','the sea','quiet library','filing','high shelf','laundry','shadow theater','warm stones','observatory','roof garden']);
export const journeys = Object.freeze([
  {day:11,from:0,to:7,prop:'parcel',slot:0},
  {day:12,from:2,to:18,prop:'ladder',slot:1},
  {day:13,from:4,to:13,prop:'can',slot:2},
  {day:14,from:8,to:10,prop:'paddle',slot:0},
].map(Object.freeze));
export const wrap = t => ((Number.isFinite(t)?t:0)%seconds+seconds)%seconds;
export const ease = x => {x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
export const stops = Object.freeze(Array.from({length:26},(_,i)=>Object.freeze({floor:i,time:i<24?i*4.5:i===24?108:120})));
export const events = Object.freeze(stops.slice(0,25).flatMap(({floor,time})=>[
  {kind:'bell',floor,time,duration:1.1,pitch:81,gain:.075},
  ...[0,1,2].map((j)=>({kind:'note',floor,time:time+.3+j*1.05,duration:2.25,pitch:[48,55,62,57,64,52][(floor*2+j)%6]+(j===2?12:0),gain:.045}))
]).concat([114,116,118].map((time,j)=>({kind:'note',floor:24,time,duration:3,pitch:[55,62,52][j],gain:.04}))).map(Object.freeze));
export function state(time) {
  const t=wrap(time);
  let level;
  if(t<108){const f=Math.floor(t/4.5);level=f+ease((t-f*4.5-3.2)/1.3);}
  else if(t<111)level=24;
  else level=24+ease((t-115)/5);
  const zoom=1-.58*ease((t-106)/5)*(1-ease((t-115)/5));
  return {t,level,zoom,drift:Math.sin(t/120*Math.PI*2)*7};
}
export function passenger(j,t) {
  t=wrap(t);const start=j.from*4.5+.5,end=j.to*4.5+.5;
  if(t<start||t>end+2.3)return null;
  const home=210+j.slot*110;
  const x=t<start+2?850+(home-850)*ease((t-start)/2):t>end?home+(850-home)*ease((t-end)/2):home;
  return {x,exiting:t>end,arrival:ease((t-end)/2)};
}
export function pulse(t,floor) {
  return events.filter(e=>e.floor===floor&&e.kind==='note').reduce((v,e)=>Math.max(v,Math.max(0,1-wrap(t-e.time)/.65)),0);
}
export function sound(rate) {
  if(!Number.isInteger(rate)||rate<1000||rate>192000)throw new RangeError('sample rate must be an integer from 1000 to 192000');
  const n=seconds*rate,left=new Float32Array(n),right=new Float32Array(n);
  for(const e of events){
    const f=440*2**((e.pitch-69)/12),count=Math.ceil(e.duration*rate),offset=Math.round(e.time*rate);
    const color=e.floor%8,pan=.2+.6*(e.floor%3)/2;
    for(let i=0;i<count;i++){
      const t=i/rate,u=t/e.duration,attack=Math.min(1,t/.035);
      const env=attack*attack*(3-2*attack)*(1-u)**3;
      const phase=2*Math.PI*f*t;
      // Eight gently changing spectra: felt, reed, tine, flute, string, glass, organ, marimba.
      const voice=e.kind==='bell'?Math.sin(phase)+.25*Math.sin(phase*2.76)*Math.exp(-t*5):
        Math.sin(phase+.12*(color===2?1:0)*Math.sin(phase*2))+
        [.12,.3,.08,.03,.22,.06,.18,.1][color]*Math.sin(phase*(color===5?3:2))+ .055*Math.sin(phase*3);
      const v=e.gain*env*voice,k=(offset+i)%n;
      left[k]+=v*(1-pan*.45);right[k]+=v*(.55+pan*.45);
      const echo=(k+Math.round(.19*rate))%n;left[echo]+=v*.10;right[echo]+=v*.16;
    }
  }
  return {left,right};
}
