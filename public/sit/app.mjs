import { progress, sceneAt } from './model.mjs';
const $ = id => document.getElementById(id);
const canvas = $('scene'), ctx = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let still = motion.matches, running = false, started = 0, minutes = 1, p = 0, audio, master, noise, noiseGain, enabled = false;
const noun = OfficeNoun.forDay(24);
function draw() {
  if (!ctx) return;
  const width = canvas.clientWidth, height = canvas.clientHeight, ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = width * ratio; canvas.height = height * ratio;
  ctx.fillStyle = '#13204d'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  const scale = Math.min(canvas.width / 600, canvas.height / 450);
  ctx.fillStyle = '#33488f'; ctx.fillRect(0, 0, canvas.width, (canvas.height - 450 * scale) / 2 + 290 * scale);
  ctx.translate((canvas.width - 600 * scale) / 2, (canvas.height - 450 * scale) / 2);
  ctx.scale(scale, scale);
  const s = sceneAt(still ? 0 : p);
  ctx.fillStyle = '#33488f'; ctx.fillRect(0, 0, 600, 450);
  ctx.fillStyle = '#13204d'; ctx.fillRect(0, 290, 600, 160);
  ctx.fillStyle = '#b79bff'; ctx.fillRect(75, 42, 210, 205);
  const sky = ctx.createLinearGradient(0, 40, 0, 250); sky.addColorStop(0, '#79d3bd'); sky.addColorStop(1, '#ffeecb');
  ctx.fillStyle = sky; ctx.fillRect(85, 52, 190, 185);
  ctx.fillStyle = '#33488f'; ctx.fillRect(177, 50, 8, 190); ctx.fillRect(82, 144, 196, 8);
  ctx.fillStyle = '#ffb81f'; ctx.globalAlpha = .23;
  ctx.beginPath(); ctx.moveTo(85, 290); ctx.lineTo(275, 290); ctx.lineTo(400+s.light, 440); ctx.lineTo(s.light, 440); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = '#0b1533'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(185,290); ctx.lineTo(190+s.light*.55,440); ctx.stroke();
  ctx.fillStyle='#ffeecb'; ctx.fillRect(68,240,225,10);
  ctx.fillStyle='#ff9fb0';ctx.globalAlpha=s.warmth;ctx.fillRect(-600,0,1800,450);ctx.globalAlpha=1;
  // Whole 32 × 32 trait grid, with clear space on every side.
  noun.grid.forEach((row,y)=>row.forEach((color,x)=>{if(color){ctx.fillStyle=color;ctx.fillRect(340+x*3.6,190+y*3.6,3.7,3.7);}}));
  ctx.fillStyle='#0b1533';ctx.beginPath();ctx.ellipse(493,371,45,9,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#79d3bd';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(493,337);ctx.quadraticCurveTo(492+s.lean,280,490+s.lean,235);ctx.stroke();
  for(let i=0;i<5;i++){const side=i%2?1:-1;ctx.fillStyle=i%2?'#79d3bd':'#5cb8a6';ctx.beginPath();ctx.ellipse(490+s.lean+side*14,250+i*15,23,8,side*.65,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle='#ff5f3f';ctx.beginPath();ctx.moveTo(466,329);ctx.lineTo(519,329);ctx.lineTo(510,369);ctx.lineTo(475,369);ctx.closePath();ctx.fill();
}
function bell(){if(!enabled || !audio || audio.state!=='running')return;const t=audio.currentTime;[520,1043,1567].forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035/(i+1),t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+2.4);o.connect(g).connect(master);o.start(t);o.stop(t+2.5);o.onended=()=>{o.disconnect();g.disconnect();};});}
function ambience(on){if(noiseGain)noiseGain.gain.setTargetAtTime(on && enabled ? .018:0,audio.currentTime,.2);}
$('sound').onclick=async()=>{try{if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.gain.value=0;master.connect(audio.destination);const buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;noise=audio.createBufferSource();noise.buffer=buffer;noise.loop=true;const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=450;noiseGain=audio.createGain();noiseGain.gain.value=0;noise.connect(filter).connect(noiseGain).connect(master);noise.start();}await audio.resume();enabled=!enabled;master.gain.setTargetAtTime(enabled?1:0,audio.currentTime,.025);$('sound').textContent=enabled?'sound on':'sound off';$('sound').setAttribute('aria-pressed',enabled);ambience(running);$('status').textContent=enabled?'soft room air. a bell at either end.':'sound is off.';}catch{$('status').textContent='sound is unavailable. the window is still here.';}};
function end(finished){running=false;ambience(false);if(finished)bell();$('durations').disabled=false;$('start').hidden=false;$('leave').hidden=true;$('status').textContent=finished?'that was your time. stay or go.':'the room will be here.';$('start').textContent='sit again';}
$('start').onclick=()=>{minutes=Number(document.querySelector('input:checked').value);started=Date.now();p=0;running=true;$('durations').disabled=true;$('start').hidden=true;$('leave').hidden=false;$('leave').focus();$('status').textContent='the window has no agenda.';bell();ambience(true);draw();};
$('leave').onclick=()=>{end(false);$('start').focus();};
function updateStill(){ $('still').setAttribute('aria-pressed',still);draw(); }
$('still').onclick=()=>{still=!still;updateStill();};motion.onchange=()=>{still=motion.matches;updateStill();};
setInterval(()=>{if(!running||document.hidden)return;p=progress(started,Date.now(),minutes);if(!still)draw();if(p===1)end(true);},250);
document.addEventListener('visibilitychange',()=>{if(document.hidden){ambience(false);audio?.suspend();}else{if(running){p=progress(started,Date.now(),minutes);if(p===1){end(false);$('status').textContent='your time passed while you were away. welcome back.';}}if(enabled)audio?.resume().then(()=>ambience(running)).catch(()=>{});draw();}});
window.addEventListener('pagehide',()=>{ambience(false);audio?.suspend();});window.addEventListener('resize',draw);updateStill();
