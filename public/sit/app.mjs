import { progress } from './model.mjs';
import { draw as paint, load } from './scene.mjs';
const $ = id => document.getElementById(id);
const canvas = $('scene'), ctx = canvas.getContext('2d');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let still = motion.matches, running = false, started = 0, minutes = 1, p = 0, audio, master, noise, noiseGain, enabled = false;
let sheets,timer,suspendTimer,wake,waking=false,soundChanging=false;
try{const saved=JSON.parse(localStorage.getItem('sit')||'null');if([1,3,10].includes(saved?.minutes)){minutes=saved.minutes;document.querySelector(`input[value="${minutes}"]`).checked=true;}still=motion.matches||saved?.still===true;}catch{}
function remember(){try{localStorage.setItem('sit',JSON.stringify({minutes:Number(document.querySelector('input:checked').value),still}));}catch{}}
$('durations').addEventListener('change',remember);
async function keepAwake(){if(!running||document.hidden||wake||waking||!navigator.wakeLock)return;waking=true;try{const lock=await navigator.wakeLock.request('screen');if(!running||document.hidden){await lock.release();return;}wake=lock;lock.addEventListener('release',()=>{if(wake===lock)wake=null;});}catch{}finally{waking=false;}}
function releaseWake(){if(wake){wake.release().catch(()=>{});wake=null;}}
function restAudio(delay=1200){clearTimeout(suspendTimer);if(audio)suspendTimer=setTimeout(()=>{audio.suspend().catch(()=>{});},delay);}
function schedule(){clearTimeout(timer);if(running&&!document.hidden)timer=setTimeout(tick,still?250:50);}
function tick(){if(!running||document.hidden)return;p=progress(started,Date.now(),minutes);if(p===1)end(true);draw();schedule();}
function draw() {
  if (!ctx || !sheets) return;
  const width = canvas.clientWidth, height = canvas.clientHeight, ratio = Math.min(devicePixelRatio || 1, 2), W = Math.round(width * ratio), H = Math.round(height * ratio);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const k = H / 800; ctx.setTransform(k, 0, 0, k, 0, 0); paint(ctx, W / k, p, still ? 0 : performance.now() / 1000, sheets);
}
function bell(){if(!enabled || !audio || audio.state!=='running')return;const t=audio.currentTime;[520,1043,1567].forEach((f,i)=>{const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.035/(i+1),t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+2.4);o.connect(g).connect(master);o.start(t);o.stop(t+2.5);o.onended=()=>{o.disconnect();g.disconnect();};});}
function ambience(on){if(noiseGain)noiseGain.gain.setTargetAtTime(on && enabled ? .018:0,audio.currentTime,.2);}
$('sound').onclick=async()=>{if(soundChanging)return;soundChanging=true;clearTimeout(suspendTimer);try{if(!audio){audio=new (window.AudioContext||window.webkitAudioContext)();master=audio.createGain();master.gain.value=0;master.connect(audio.destination);const buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;noise=audio.createBufferSource();noise.buffer=buffer;noise.loop=true;const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=450;noiseGain=audio.createGain();noiseGain.gain.value=0;noise.connect(filter).connect(noiseGain).connect(master);noise.start();}await audio.resume();enabled=!enabled;master.gain.setTargetAtTime(enabled?1:0,audio.currentTime,.025);$('sound').textContent=enabled?'sound on':'sound off';$('sound').setAttribute('aria-pressed',enabled);ambience(running);if(!enabled||!running)restAudio();$('status').textContent=enabled?'soft room air. a bell at either end.':'sound is off.';}catch{$('status').textContent='sound is unavailable. the window is still here.';}finally{soundChanging=false;}};
function end(finished){running=false;clearTimeout(timer);releaseWake();restAudio(finished&&enabled?2700:1200);document.body.classList.remove('sitting');ambience(false);if(finished)bell();$('durations').disabled=false;$('start').hidden=false;$('leave').hidden=true;$('status').textContent=finished?'that was your time. stay or go.':'the room will be here.';$('start').textContent='sit again';}
$('start').onclick=()=>{clearTimeout(suspendTimer);minutes=Number(document.querySelector('input:checked').value);started=Date.now();p=0;running=true;$('durations').disabled=true;document.body.classList.add('sitting');$('start').hidden=true;$('leave').hidden=false;$('leave').focus();$('status').textContent='the window has no agenda.';if(enabled&&audio)audio.resume().then(()=>{if(running&&!document.hidden){bell();ambience(true);}else restAudio();}).catch(()=>{});keepAwake();remember();draw();schedule();};
$('leave').onclick=()=>{end(false);$('start').focus();};
function updateStill(){ $('still').setAttribute('aria-pressed',still);remember();draw();schedule(); }
$('still').onclick=()=>{still=!still;updateStill();};motion.onchange=()=>{still=motion.matches;updateStill();};
document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(timer);releaseWake();ambience(false);restAudio();}else{if(running){p=progress(started,Date.now(),minutes);if(p===1){end(false);$('status').textContent='your time passed while you were away. welcome back.';}}clearTimeout(suspendTimer);if(enabled&&running)audio?.resume().then(()=>{if(running&&!document.hidden)ambience(true);else restAudio();}).catch(()=>{});else restAudio();keepAwake();draw();schedule();}});
window.addEventListener('pagehide',()=>{clearTimeout(timer);clearTimeout(suspendTimer);releaseWake();ambience(false);audio?.suspend().catch(()=>{});});window.addEventListener('resize',draw);updateStill();
load().then(got=>{sheets=got;draw();}).catch(()=>{$('status').textContent='the window is stuck. you can still sit.';});
