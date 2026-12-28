import {setup, $, el, icon, button, sheet, fitCanvas, ticker, calm} from '../game.js';
import {best, dayLabel, dateKey, read, write, readRound, saveRound} from '../records.js';
import {wake, chime, tap} from '../sound.js';
import {begin, advance, courseFor, duration, replay, places, leg, HZ} from './model.js';
import {painter} from './art.js';

const game = 'air-mail';
const ui = setup(game);
const day = ui.day;
const canvas = $('sky');
const climb = $('climb');
const pause = $('pause');
const guide = 'Hold to climb. Release to glide.';
const loop = ticker(tick, render, HZ);
let state, course, practice, phase, held, pointer, keyboard, pulse;
let ghost, switches, last, event, paint, showGhost;
const rivalRun = () => {
  const saved = readRound('flight-path', day);
  if (practice || saved?.day !== day) return null;
  return replay(course,saved.switches,best(game,day));
};

function reset(slow) {
  loop.stop();
  phase = 'ready';
  held = keyboard = pulse = false;
  pointer = null;
  state = begin();
  switches = [];
  practice = slow;
  course = courseFor(day,slow);
  ghost = rivalRun();
  showGhost = read('ghost',false) === true;
  event = null;
  last = Array.from({length:160},(_,i)=>state.y+Math.sin((i-159)*.038)*.04);
  ui.mode(slow ? 'Flight school' : places[0],slow ? 'school' : day);
  $('guide').textContent = guide;
  $('notice').textContent = 'Fly through the rings';
  $('notice').hidden = false;
  $('flight-action').textContent = 'Hold to climb';
  climb.querySelector('use').setAttribute('href','/arcade/icons.svg#up');
  climb.classList.remove('held');
  pause.disabled = true;
  pause.setAttribute('aria-label','Pause flight');
  stats();
  render();
}

function stats() {
  $('stat-a').textContent = state.hit + ' / ' + course.length;
  $('stat-b').textContent = state.streak;
  $('stat-c').textContent = state.score.toLocaleString('en-US');
}

function render() {
  if (!course || !canvas.height) return;
  if (!paint || paint.w !== canvas.width || paint.h !== canvas.height) {
    paint = painter(canvas);
    paint.w = canvas.width;
    paint.h = canvas.height;
  }
  paint(state,course,last,event,showGhost && ghost,calm.matches);
}

function tick() {
  if (phase !== 'flying') return false;
  // A press and release can both land between two display frames.
  const input = held || pulse;
  pulse = false;
  if (state.held !== input) switches.push(state.frame);
  const crossed = advance(state,course,input,practice);
  last.push(state.y);
  if (last.length > 200) last.shift();
  if (crossed) {
    event = crossed;
    if (event.hit) {
      const n = (state.streak - 1) % 8;
      chime(n);
      if (event.letter) chime(n+2,.075);
    } else tap(.8);
    const feedback = event.hit ? (event.letter ? 'Letter collected' : 'Through the ring') + ' · +' + event.points : 'Missed ring';
    $('live').textContent = feedback + '. ' + state.score + ' points.';
    if (calm.matches) $('guide').textContent = feedback;
    if (!practice) $('round').textContent = places[leg(state)];
    stats();
  }
  if (state.frame === duration(course)) {
    phase = 'over';
    release();
    pause.disabled = true;
    $('flight-action').textContent = 'View score';
    climb.querySelector('use').setAttribute('href','/arcade/icons.svg#trophy');
    $('guide').textContent = 'Flight complete.';
    if (!practice && state.score > (best(game,day) ?? 0)) {
      saveRound('flight-path', day, {day,switches});
    }
    report();
    return false;
  }
  return true;
}

function report() {
  ui.results({
    round:practice ? 'school' : day,
    score:state.score,
    heading:state.hit === course.length ? 'Every ring' : state.hit ? 'Mail delivered' : 'Try small taps',
    detail:state.hit + ' of ' + course.length + ' rings · ' + state.letters + ' letters · Best streak ' + state.best,
    caption:'Flight school',
    replay:() => reset(practice),
    extra:practice ? {label:'Try the daily flight',run:() => reset(false)} : null
  });
}

function hold() {
  if (phase === 'over' || $('dialog').open) return;
  wake();
  if (phase !== 'flying') {
    phase = 'flying';
    pause.disabled = false;
    pause.setAttribute('aria-label','Pause flight');
    $('notice').hidden = true;
    $('flight-action').textContent = 'Hold to climb';
    $('guide').textContent = guide;
    loop.start();
  }
  held = pulse = true;
  climb.classList.add('held');
}

function release() {
  held = keyboard = false;
  pointer = null;
  climb.classList.remove('held');
}

function stop() {
  if (phase !== 'flying') return;
  loop.stop();
  release();
  pulse = false;
  phase = 'paused';
  $('notice').hidden = false;
  $('notice').textContent = 'Paused';
  $('flight-action').textContent = 'Hold to resume';
  pause.setAttribute('aria-label','Flight paused. Hold to resume');
  pause.disabled = true;
}

function choose() {
  stop();
  const {content, show, close} = sheet('Air Mail','Choose a flight');
  const active = phase === 'paused';
  const pick = slow => {
    close();
    reset(slow);
    climb.focus({preventScroll:true});
  };
  const daily = button((active && !practice ? 'Restart · ' : '') + dayLabel(day) + ' · 30 rings', () => pick(false),'action wide','air-mail');
  const school = button('Flight school · 12 rings', () => pick(true),'action wide','air-mail');
  content.append(daily,el('p','Fly from Sunrise Bay to Lighthouse Point. Catch letters for bonus points.','fine'),
    school,el('p','Take it slower, with larger rings. Practice scores stay separate.','fine'));
  if (day !== dateKey()) {
    const fresh = el('a', 'Play today’s Air Mail', 'action wide');
    fresh.href = '/arcade/air-mail/';
    content.append(fresh);
  }
  if (!practice && (ghost = rivalRun())) {
    const label = el('label',null,'flight-toggle');
    const field = el('input');
    field.type = 'checkbox';
    field.checked = showGhost;
    field.onchange = () => { showGhost = field.checked; write('ghost',showGhost); render(); };
    label.append(field,'Fly beside my best run');
    content.append(label);
  }
  const back = button(active ? 'Keep this flight' : 'Back',close,'primary');
  content.append(back);
  show(back);
}

for (const target of [canvas,climb]) {
  target.addEventListener('pointerdown',e => {
    if (phase === 'over' || !e.isPrimary || e.button !== 0 || pointer != null) return;
    target.setPointerCapture(e.pointerId);
    pointer = e.pointerId;
    hold();
  });
  target.addEventListener('pointerup', e => {
    if (e.pointerId !== pointer) return;
    pointer = null;
    if (!keyboard) release();
  });
  target.addEventListener('pointercancel',e => { if (e.pointerId === pointer) stop(); });
  target.addEventListener('lostpointercapture',e => { if (e.pointerId === pointer) stop(); });
  target.addEventListener('contextmenu',e => e.preventDefault());
}
climb.addEventListener('click',e => {
  if (phase === 'over') { if (!$('dialog').open) report(); return; }
  // Assistive technology can activate a button without a pointer or keyboard event.
  if (e.detail === 0 && !keyboard && pointer == null) {
    if (held) release();
    else hold();
  }
});
addEventListener('keydown',event => {
  if (event.altKey || event.ctrlKey || event.metaKey || $('dialog').open) return;
  if (event.key === 'Escape' || event.key.toLowerCase() === 'p') { stop(); return; }
  if (![' ','ArrowUp','Enter'].includes(event.key) || phase === 'over') return;
  if (event.target !== climb && event.target.closest('button,a') && event.key !== 'ArrowUp') return;
  event.preventDefault();
  if (event.repeat) return;
  keyboard = true;
  hold();
});
addEventListener('keyup',e => {
  if (keyboard && [' ','ArrowUp','Enter'].includes(e.key)) {
    e.preventDefault();
    keyboard = false;
    if (pointer == null) release();
  }
});
pause.onclick = stop;
$('choose').onclick = choose;
ui.help.addEventListener('click',stop,{capture:true});
document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
window.addEventListener('blur',stop);
window.addEventListener('pagehide',stop);
reset(false);
fitCanvas(canvas,render);
