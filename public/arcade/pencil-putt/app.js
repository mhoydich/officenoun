import {setup, $, el, sheet, button, picker, confirmRestart, ticker, fitCanvas, clamp, calm} from '../game.js';
import {readRound, saveRound} from '../records.js';
import {tap, chime} from '../sound.js';
import {holes, dailyCourse} from './course.js';
import {rest, shoot, step, playable, W, H, STEP} from './model.js';
import {background, draw} from './art.js';

const game = 'pencil-putt';
const ui = setup(game);
const day = ui.day;
const route = dailyCourse(day);
const canvas = $('green');
const full = Math.PI / 180;
const backup = 'putt-progress';
const total = counts => counts.reduce((a, b) => a + b, 0);
let level, index, id, course, ball, strokes, counts;
let layer, drag, aim, trail, frame, finish, lastHit, moving, lastPosition;
let stage = 'ready';
const loop = ticker(tick, render);

function save() {
  if (level) return;
  saveRound(backup, day, stage === 'finished' ? null : {day, counts:counts.slice(), strokes, x:ball.x, y:ball.y, portal:ball.portal});
}

function start(number = 0, resume = false) {
  level = number;
  counts = [];
  const saved = resume && !level && readRound(backup, day);
  if (saved?.day === day && Array.isArray(saved.counts) && saved.counts.length < 3 &&
      saved.counts.every(n => Number.isSafeInteger(n) && n > 0 && n < 10000) &&
      Number.isSafeInteger(saved.strokes) && saved.strokes >= 0 && saved.strokes < 10000 &&
      [-1, 0, 1].includes(saved.portal)) {
    const hole = holes[route[saved.counts.length]];
    if (playable(saved, hole) && saved.portal < hole.ports.length) {
      counts = saved.counts;
      tee(saved);
      return;
    }
  }
  tee();
}

function tee(saved) {
  loop.stop();
  index = counts.length;
  id = level ? level - 1 : route[index];
  course = holes[id];
  strokes = saved?.strokes ?? 0;
  ball = rest(saved ? [saved.x,saved.y] : course.start);
  ball.portal = saved?.portal ?? -1;
  aim = {angle:-90 * full, power:55, pulling:false};
  drag = null;
  trail = [];
  finish = frame = 0;
  lastHit = -100;
  stage = 'ready';
  layer = null;
  ui.mode(course.name, level ? 'p' + level : day);
  $('stat-a').textContent = level || (index+1) + ' / 3';
  $('stat-b').textContent = course.par;
  $('label-c').textContent = level ? 'Strokes' : 'Total';
  $('stat-c').textContent = total(counts) + strokes;
  $('notice').hidden = true;
  $('live').textContent = course.name + ', par ' + course.par;
  controls();
  guideText(saved && (index || strokes) ? 'Round restored. Pull back to putt.' : null);
  render();
  save();
}

function guideText(text) {
  $('guide').textContent = text || (course.ports.length ? 'Blue rings are linked. Pull back to putt.' : 'Pull back anywhere. Release to putt.');
}

function controls() {
  const rolling = stage === 'rolling';
  for (const id of ['left','right','power']) $(id).disabled = stage !== 'ready';
  $('putt').disabled = $('choose').disabled = rolling;
  $('putt').textContent = stage === 'finished' ? 'Score' : stage === 'between' ? 'Next' : 'Putt';
  $('strength').textContent = aim.power + '%';
  $('power').value = aim.power;
  $('power').setAttribute('aria-valuetext', aim.power + ' percent');
}

function render() {
  if (!course || !canvas.width) return;
  if (!layer || layer.width !== canvas.width || layer.height !== canvas.height) {
    layer = background(canvas, course, id, level || index + 1);
  }
  draw(canvas, layer, course, ball, aim, trail, finish, calm.matches);
}

function shot() {
  if (stage !== 'ready' || drag || $('dialog').open) return;
  lastPosition = {...ball};
  if (!shoot(ball, aim.angle, aim.power)) return;
  stage = 'rolling';
  moving = 0;
  lastHit = -100;
  strokes++;
  $('stat-c').textContent = total(counts) + strokes;
  $('notice').hidden = true;
  tap(1.3);
  controls();
  loop.start();
}

function tick() {
  if (stage !== 'rolling') return false;
  if (ball.sunk) {
    finish = calm.matches ? 1 : Math.min(1,finish + STEP / .57);
    if (finish >= 1) {
      finishHole();
      return false;
    }
    return true;
  }
  if (!calm.matches && frame++ % 2 === 0) {
    trail.push({x:ball.x, y:ball.y});
    if (trail.length > 10) trail.shift();
  }
  const event = step(ball, course);
  moving++;
  if (event === 'warp') {
    trail = [];
    chime(3);
    chime(6,.055);
  } else if (event === 'sink') {
    trail = [];
    chime(2);
    chime(5,.08);
  } else if (event && moving - lastHit > 5) {
    lastHit = moving;
    if (event === 'pin') chime(7);
    else tap(Math.min(.85,Math.hypot(ball.vx,ball.vy)/550));
  }
  if (!ball.sunk && !(ball.vx || ball.vy)) {
    trail = [];
    stage = 'ready';
    if (!playable(ball,course)) {
      ball = lastPosition;
      strokes--;
      $('stat-c').textContent = total(counts) + strokes;
      guideText('Ball replaced. Try another angle.');
    } else {
      const dx = course.cup[0] - ball.x, dy = course.cup[1] - ball.y;
      const d = Math.hypot(dx,dy);
      aim.angle = Math.atan2(dy,dx);
      aim.power = clamp(Math.round(100 * Math.pow(d * 1.1 / 760, 1/1.42)), 5, 100);
      guideText(d < 60 ? 'A gentle putt will do.' : 'Tap to aim or pull back to putt.');
    }
    controls();
    save();
    $('live').textContent = strokes + (strokes === 1 ? ' stroke' : ' strokes') +
      ' on this hole. ' + (total(counts) + strokes) + ' total. Ball at rest.';
    return false;
  }
  return true;
}

function finishHole() {
  counts.push(strokes);
  stage = level || counts.length === 3 ? 'finished' : 'between';
  if (stage === 'between') {
    // Reloading between holes should put you on the next tee.
    const next = holes[route[counts.length]].start;
    saveRound(backup, day, {day, counts:counts.slice(), strokes:0, x:next[0], y:next[1], portal:-1});
  } else save();
  $('notice').textContent = strokes === 1 ? 'Hole in one' : strokes === course.par ? 'Par' :
    strokes === course.par - 1 ? 'Birdie' : 'In the cup';
  $('notice').hidden = false;
  guideText(stage === 'between' ? 'Ready for the next hole.' : 'Round complete.');
  controls();
  report();
}

function report() {
  const count = total(counts);
  if (stage === 'between') {
    const {content, show, close} = sheet('Pencil Putt · ' + counts.length + ' of 3', $('notice').textContent);
    const list = el('div');
    list.id = 'scorecard';
    counts.forEach((value,i) => {
      const row = el('p', holes[route[i]].name);
      row.append(el('b', value + (value === 1 ? ' stroke' : ' strokes')));
      list.append(row);
    });
    const next = button('Next hole', () => { close(); tee(); }, 'primary','play');
    content.append(list, el('p', count + (count === 1 ? ' stroke' : ' strokes') + ' so far. Next up, ' +
      holes[route[counts.length]].name + '.', 'fine'), next);
    show(next);
  } else {
    const par = level ? course.par : total(route.map(i => holes[i].par));
    const outcome = count < par ? (par - count) + ' under par' : count === par ? 'Even par' : (count - par) + ' over par';
    ui.results({
      round:level ? 'p' + level : day, score:count, caption:'Hole ' + level,
      heading:level ? $('notice').textContent : 'Round complete',
      detail:level ? course.name + ' · ' + outcome : counts.join('  +  ') + '  ·  ' + outcome,
      replay:() => start(level),
      extra:level && level < holes.length ? {label:'Next hole', run:() => start(level + 1)} : null
    });
  }
}

function point(event) {
  const box = canvas.getBoundingClientRect();
  return [(event.clientX-box.left)*W/box.width, (event.clientY-box.top)*H/box.height];
}
function aimMove(event) {
  if (!drag || event.pointerId !== drag.id) return;
  const [x,y] = point(event);
  const dx = drag.x - x, dy = drag.y - y;
  const length = Math.hypot(dx,dy);
  aim.pulling = length >= 8;
  if (aim.pulling) {
    drag.moved = true;
    aim.angle = Math.atan2(dy,dx);
    aim.power = clamp(Math.round(length / 1.22), 1, 100);
    guideText('Release to putt · ' + aim.power + '%');
  } else {
    aim = {...drag.start};
    if (drag.moved) guideText('Release to cancel.');
  }
  controls();
  render();
}

function cancelDrag() {
  if (!drag) return;
  aim = drag.start;
  drag = null;
  guideText();
  controls();
  render();
}
canvas.addEventListener('pointerdown', e => {
  if (stage !== 'ready' || drag || e.button !== 0 || !e.isPrimary) return;
  const [x,y] = point(e);
  drag = {id:e.pointerId,x,y,start:{...aim},moved:false};
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', aimMove);
canvas.addEventListener('pointerup', e => {
  if (!drag || e.pointerId !== drag.id) return;
  aimMove(e);
  const move = drag;
  drag = null;
  if (aim.pulling) {
    aim.pulling = false;
    shot();
  } else {
    if (!move.moved && Math.hypot(move.x-ball.x, move.y-ball.y) > 5) {
      aim.angle = Math.atan2(move.y-ball.y,move.x-ball.x);
      guideText('Adjust power, then tap Putt.');
      tap();
    } else guideText();
    render();
  }
});
for (const event of ['pointercancel','lostpointercapture']) canvas.addEventListener(event, e => {
  if (e.pointerId === drag?.id) cancelDrag();
});

function adjust(angle, power) {
  if (stage !== 'ready' || drag) return;
  aim.angle += angle * full;
  aim.power = clamp(power, 1, 100);
  controls();
  const degrees = ((Math.round(aim.angle / full) + 90) % 360 + 360) % 360;
  $('live').textContent = degrees + ' degrees clockwise from up, ' + aim.power + '% power.';
  render();
}
$('power').oninput = e => adjust(0, Number(e.target.value));
$('left').onclick = () => adjust(-2, aim.power);
$('right').onclick = () => adjust(2, aim.power);
$('putt').onclick = () => {
  if (stage === 'ready') shot();
  else if (stage === 'between') tee();
  else if (stage === 'finished') report();
};
addEventListener('keydown', event => {
  if (event.altKey || event.metaKey || event.ctrlKey || $('dialog').open) return;
  if (event.key === 'Escape') { cancelDrag(); return; }
  const action = ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(event.key);
  if (action !== -1 && event.target !== $('power')) {
    event.preventDefault();
    adjust([0,1,0,-1][action] * (event.shiftKey ? 1 : 3), aim.power + [1,0,-1,0][action] * (event.shiftKey ? 1 : 4));
  } else if ([' ','Enter'].includes(event.key) && !event.target.closest('button,a') && !event.repeat) {
    event.preventDefault();
    $('putt').click();
  }
});

$('choose').onclick = () => {
  cancelDrag();
  picker({game, day, rival:ui.rival, total:holes.length, noun:'hole', title:'Choose a hole', current:level,
    levels:n => holes[n-1].name + ', par ' + holes[n-1].par,
    choose:n => {
      if (n !== level || stage === 'finished') start(n, true);
      else if (strokes || counts.length) confirmRestart('Pencil Putt', n ? 'Reset this practice hole?' :
        'This clears the current three-hole round. Your best score stays.', () => start(n));
    }
  });
};
function sync() {
  if (document.hidden || $('dialog').open) {
    cancelDrag();
    loop.stop();
  } else if (stage === 'rolling') loop.start();
}
new MutationObserver(sync).observe($('dialog'),{attributes:true,attributeFilter:['open']});
document.addEventListener('visibilitychange', sync);
window.addEventListener('blur',cancelDrag);
start(0, true);
fitCanvas(canvas,render);
