export const stretches = [
  {name:'neck side to side', cue:'let one ear drift toward a shoulder.', steps:['sit with feet resting on the floor. let your shoulders settle.', 'tilt your head a little toward one shoulder, without pulling.', 'come back to center. try the other side.'], note:'small tilt · then the other side'},
  {name:'shoulder rolls', cue:'circle your shoulders slowly.', steps:['sit or stand with your arms loose.', 'lift your shoulders a little, then roll them back and down.', 'make a few small circles. change direction.'], note:'up · back · down'},
  {name:'wrist circles', cue:'draw small circles with your hands.', steps:['rest your elbows near your sides. keep your fingers loose.', 'circle both wrists slowly, without forcing the range.', 'reverse the circles. let your hands rest.'], note:'small circles · either direction'},
  {name:'seated twist', cue:'turn a little. keep your hips facing front.', steps:['sit with both feet on the floor.', 'turn your shoulders gently to one side. let your head follow.', 'return to center, then try the other side. do not pull on the chair.'], note:'one side · center · other side'},
  {name:'reach up', cue:'reach toward the ceiling. let your shoulders stay easy.', steps:['sit or stand with a little room above you.', 'raise your arms as far as feels easy. keep breathing.', 'lower your arms slowly. repeat if you like.'], note:'reach · lower · rest'},
  {name:'chest opener', cue:'open your arms a little to the sides.', steps:['sit tall with feet resting on the floor.', 'bend your elbows and open your arms gently to the sides.', 'keep your ribs easy. bring your arms back and rest.'], note:'open gently · release'},
  {name:'seated forward fold', cue:'lean forward a little from your hips.', steps:['use a stable chair, with feet apart on the floor.', 'rest hands on your thighs. lean forward only as far as feels easy.', 'pause, then return upright slowly.'], note:'a small lean is enough'},
  {name:'ankle circles', cue:'lift one foot slightly. circle the ankle.', steps:['sit in a stable chair, with one foot on the floor.', 'lift the other foot a little. draw small circles with the toes.', 'reverse direction, then change feet.'], note:'one foot · then the other'},
  {name:'stand and sway', cue:'stand beside your desk. shift gently side to side.', steps:['stand slowly, beside a sturdy desk for support.', 'keep both feet on the floor. shift your weight a little side to side.', 'settle in the middle. sit down when you are ready.'], note:'stay seated and sway if you prefer'},
  {name:'look far away', cue:'let your gaze rest on something across the room.', steps:['pause looking at your screen.', 'find something farther away, across the room or out a window.', 'let your eyes rest there. blink naturally.'], note:'look away from this screen'}
];
export function routine(minutes) {
  if (![1,3,5].includes(minutes)) throw new RangeError('choose 1, 3 or 5 minutes');
  return minutes === 1 ? [0,1,9] : minutes === 3 ? [0,1,2,4,7,9] : stretches.map((_,i)=>i);
}
export function frame(minutes, elapsed, single = null) {
  const sequence = single === null ? routine(minutes) : [single];
  if (single !== null && (!Number.isInteger(single) || single < 0 || single >= 10)) throw new RangeError('unknown stretch');
  if (!Number.isFinite(elapsed)) throw new RangeError('invalid elapsed time');
  const total = single === null ? minutes * 60 : 30;
  const time = Math.min(total, Math.max(0, elapsed));
  const slot = Math.min(sequence.length-1, Math.floor(time / (total / sequence.length)));
  return {index:sequence[slot], slot, count:sequence.length, total, done:time >= total, remaining:Math.ceil(total-time), stepRemaining:Math.ceil((slot+1)*total/sequence.length-time)};
}
export function clock(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) throw new RangeError('invalid seconds');
  const n=Math.ceil(seconds); return `${Math.floor(n/60)}:${String(n%60).padStart(2,'0')}`;
}
export function calendar(start, minutes, now = new Date()) {
  routine(minutes);
  if (!(start instanceof Date) || !Number.isFinite(start.getTime()) || !Number.isFinite(now.getTime()) || start <= now) throw new RangeError('choose a future date and time');
  const stamp = date => date.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//office noun//desk stretch//EN','CALSCALE:GREGORIAN','BEGIN:VEVENT',`UID:stretch-${start.getTime()}-${now.getTime()}@officenoun.xyz`,`DTSTAMP:${stamp(now)}`,`DTSTART:${stamp(start)}`,`DTEND:${stamp(new Date(start.getTime()+minutes*60000))}`,'SUMMARY:a desk stretch','DESCRIPTION:a little room to move. https://officenoun.xyz/stretch/','URL:https://officenoun.xyz/stretch/','END:VEVENT','END:VCALENDAR',''].join('\r\n');
}
// Original jointed figure. All points stay inside a 160 by 180 drawing area.
export function pose(index, phase) {
  if (!Number.isInteger(index) || index<0 || index>9 || !Number.isFinite(phase)) throw new RangeError('invalid pose');
  const wave=Math.sin(phase), circle=Math.cos(phase);
  const p={head:[80,34],neck:[80,55],hip:[80,104],le:[53,76],lh:[48,98],re:[107,76],rh:[112,98],lk:[56,116],lf:[56,153],rk:[103,116],rf:[103,153]};
  if(index===0) p.head=[80+wave*10,34+Math.abs(wave)*3];
  if(index===1){p.le[1]+=wave*5;p.re[1]+=wave*5;p.le[0]-=circle*4;p.re[0]+=circle*4;p.neck[1]+=wave*3;}
  if(index===2){p.lh=[39+circle*7,83+wave*7];p.rh=[121+circle*7,83+wave*7];}
  if(index===3){p.head[0]+=wave*10;p.neck[0]+=wave*8;p.le[0]+=wave*13;p.re[0]+=wave*13;p.lh[0]+=wave*14;p.rh[0]+=wave*14;}
  if(index===4){const lift=(wave+1)/2;p.le=[53,76-lift*38];p.re=[107,76-lift*38];p.lh=[43,98-lift*82];p.rh=[117,98-lift*82];}
  if(index===5){p.le=[46,72];p.re=[114,72];p.lh=[34,64-wave*12];p.rh=[126,64-wave*12];}
  if(index===6){const lean=(wave+1)*12;p.head=[80+lean,34+lean];p.neck=[80+lean*.7,55+lean];p.lh=[61,111];p.rh=[103,111];}
  if(index===7){const side=wave>=0?'lf':'rf';p[side]=[p[side][0]+circle*9,141+Math.sin(phase*2)*7];}
  if(index===8){for(const key of ['head','neck','hip','le','lh','re','rh']) p[key][0]+=wave*9;p.lk=[64,127];p.rk=[96,127];p.lf=[60,163];p.rf=[100,163];}
  if(index===9) p.head[0]+=8;
  return p;
}

// Wall time includes time spent asleep; malformed saved state never poisons a session.
export function elapsedAt(elapsed,started,running,now){
  const base=Number.isFinite(elapsed)&&elapsed>=0?elapsed:0;
  return base+(running&&Number.isFinite(started)&&Number.isFinite(now)?Math.max(0,now-started)/1000:0);
}
