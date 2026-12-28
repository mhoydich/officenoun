import {setup, $, picker, el, icon, confirmRestart} from '../game.js';
import {readRound, saveRound} from '../records.js';
import {tap, chime} from '../sound.js';
import {COUNT, garden, leaf, movable, rotate, reach, hint, sizeAt, neighbor, DIRECTIONS} from './model.js';
import {tileArt} from './art.js';

const game = 'night-garden';
const ui = setup(game);
const grid = $('garden');
const guide = 'Turn stems to join every flower to the moon.';
const backup = 'garden-progress';
const day = ui.day;
let level, plan, tiles, angles, moves, done, timer;
const controls = [];

function position(i) {
  return 'row ' + (Math.floor(i / plan.size) + 1) + ', column ' + (i % plan.size + 1);
}

function load(number, resume = false) {
  clearTimeout(timer);
  level = number;
  plan = garden(day, number);
  done = false;
  tiles = plan.initial.slice();
  angles = tiles.map(() => 0);
  moves = [];
  controls.length = 0;
  grid.replaceChildren();
  grid.style.setProperty('--size', plan.size);
  for (const [i, mask] of tiles.entries()) {
    const btn = el('button', null, 'tile');
    btn.append(tileArt(plan, i));
    btn.tabIndex = -1;
    if (!movable(plan, i)) btn.setAttribute('aria-disabled', 'true');
    btn.addEventListener('click', () => {
      if (done) return;
      if (movable(plan, i)) turn(i);
      else {
        $('guide').textContent = i === plan.root ? 'The moon stays put. Turn the stems around it.' :
          leaf(mask) ? 'Flowers stay put. Turn a stem beside them.' : 'This crossing stays put.';
      }
    });
    btn.addEventListener('focus', () => {
      for (const other of controls) other.tabIndex = other === btn ? 0 : -1;
    });
    btn.addEventListener('keydown', event => {
      const d = ['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].indexOf(event.key);
      if (d < 0) return;
      event.preventDefault();
      controls[neighbor(i, d, plan.size)]?.focus({preventScroll:true});
    });
    controls.push(btn);
    grid.append(btn);
  }
  const saved = resume && !number && readRound(backup, day);
  if (saved?.day === day && Array.isArray(saved.moves) && saved.moves.length <= 4096 &&
      saved.moves.every(i => movable(plan, i))) {
    for (const i of saved.moves) apply(i);
    if (reach(tiles, plan.root, plan.size).size === tiles.length) return load(0);
  }
  controls[hint(plan, tiles)].tabIndex = 0;
  ui.mode(number ? 'Garden ' + number + ' of ' + COUNT : 'Rooftop garden', number ? 'p' + number : day);
  $('guide').textContent = moves.length ? 'Garden restored. Tap a stem to turn it.' : guide;
  $('stat-b').textContent = plan.target;
  $('hint').replaceChildren(icon('bulb'), 'Hint');
  update();
  save();
}

function save() {
  if (!level) saveRound(backup, day, done || !moves.length ? null : {day, moves:moves.slice()});
}

function apply(i) {
  angles[i]++;
  moves.push(i);
  tiles[i] = rotate(tiles[i]);
}

function update() {
  const wet = reach(tiles, plan.root, plan.size);
  let flowers = 0, open = 0;
  done = wet.size === tiles.length;
  for (const [i, mask] of tiles.entries()) {
    const active = wet.has(i);
    const node = controls[i];
    const fixed = !movable(plan, i);
    const flower = leaf(mask);
    if (flower) {
      flowers++;
      if (active) open++;
    }
    node.classList.toggle('wet', active);
    node.classList.remove('mark');
    node.querySelector('.stem').style.transform = 'rotate(' + (angles[i] * 90) + 'deg)';
    const name = i === plan.root ? 'Moon' : flower ? (active ? 'Open flower' : 'Bud') : 'Stem';
    const directions = DIRECTIONS.filter((_, d) => mask & (1 << d)).join(', ');
    node.setAttribute('aria-label', [position(i), name, directions, active ? 'lit' : 'dark', fixed ? 'fixed' : 'turn clockwise'].join(', '));
    node.setAttribute('aria-disabled', String(fixed || done));
  }
  $('stat-a').textContent = open + ' / ' + flowers;
  $('stat-c').textContent = moves.length;
  $('undo').disabled = done || !moves.length;
  $('reset').disabled = !moves.length;
  $('live').textContent = open + ' of ' + flowers + ' flowers lit. ' + moves.length + ' turns.';
  return wet.size;
}

function report() {
  clearTimeout(timer);
  ui.results({
    round:level ? 'p' + level : day, score:moves.length, caption:'Garden ' + level,
    heading:moves.length === plan.target ? 'Perfect bloom' : 'In full bloom',
    detail:'All ' + plan.size ** 2 + ' tiles lit. Target ' + plan.target + ' turns.',
    replay:() => load(level),
    extra:level && level < COUNT ? {label:'Next garden', run:() => load(level + 1)} : null
  });
}

function turn(i) {
  const before = reach(tiles, plan.root, plan.size).size;
  apply(i);
  const after = update();
  const gained = after - before;
  const allFlowers = controls.every((node, j) => !leaf(tiles[j]) || node.classList.contains('wet'));
  $('guide').textContent = allFlowers ? 'Light the remaining stems to finish.' : guide;
  if (gained > 0) {
    chime(Math.min(7, Math.floor(7 * after / tiles.length)));
    if (gained >= 3) chime(8, .08);
  } else tap(.58);
  save();
  if (done) {
    ui.complete(level ? 'p' + level : day, moves.length);
    $('guide').textContent = 'Every stem is glowing.';
    $('hint').replaceChildren(icon('trophy'), 'Score');
    timer = setTimeout(() => { if (!$('dialog').open) report(); }, 710);
  }
}

$('undo').onclick = () => {
  if (!moves.length || done) return;
  const i = moves.pop();
  angles[i]--;
  tiles[i] = rotate(rotate(rotate(tiles[i])));
  tap();
  $('guide').textContent = guide;
  update();
  save();
  if (!moves.length) controls[i].focus({preventScroll:true});
};
$('reset').onclick = () => {
  if (done) load(level);
  else confirmRestart('Night Garden', 'This clears your turns on this board. Your best scores stay.', () => load(level));
};
$('hint').onclick = () => {
  if (done) return report();
  const i = hint(plan, tiles);
  controls[i].classList.add('mark');
  controls[i].focus({preventScroll:true});
  $('guide').textContent = $('live').textContent = 'Turn ' + position(i) + ' once.';
  chime(1);
};
$('choose').onclick = () => {
  picker({
    game, day, rival:ui.rival, total:COUNT, title:'Choose a garden', noun:'garden', current:level,
    levels:n => sizeAt(n) + ' by ' + sizeAt(n),
    choose:n => { if (n !== level || done) load(n, true); }
  });
};
load(0, true);
