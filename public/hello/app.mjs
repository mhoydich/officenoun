import {classify, chooseAnswer, timeOfDay, coin} from './logic.mjs';
const $ = id => document.getElementById(id);
const bell = $('bell');
let rings = [], started = null, timer, remaining = [], previous = null, opening = 0;
function clock() {
  const now = new Date();
  const time = timeOfDay(now.getHours());
  document.body.dataset.time = time;
  $('weather').textContent = `${time} / ${now.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', hour12:false})}`;
}
clock();
setInterval(clock, 60000);
function answer() {
  const result = chooseAnswer(classify(rings), remaining, previous);
  rings = [];
  remaining = result.remaining;
  previous = result.answer.day;
  const {day, line, label, href} = result.answer;
  const noun = globalThis.OfficeNoun.forDay(day);
  document.querySelectorAll('.opening').forEach(el => {
    el.classList.remove('open');
    el.querySelector('img')?.remove();
  });
  opening = (opening + 1) % 3;
  const aperture = document.querySelector(`[data-opening="${opening}"]`);
  const portrait = document.createElement('img');
  portrait.alt = noun.description;
  portrait.src = globalThis.OfficeNoun.src(noun, '');
  aperture.append(portrait);
  aperture.classList.add('open');
  const scene = document.querySelector('.scene');
  scene.setAttribute('aria-label', `a small office. day ${day} answers: ${noun.description}`);
  scene.classList.remove('answering');
  void scene.offsetWidth;
  scene.classList.add('answering');
  $('resident').textContent = `day ${day} / ${opening === 2 ? 'at the door' : 'at the window'}`;
  $('line').textContent = line;
  $('action').replaceChildren(document.createTextNode(label), Object.assign(document.createElement('span'), {textContent:' ↗'}));
  $('action').lastChild.setAttribute('aria-hidden', 'true');
  $('action').href = href;
  $('bell-label').textContent = 'ring again';
  document.querySelector('.ring-dots').textContent = '· · ·';
}
function begin() {
  if (started !== null) return;
  clearTimeout(timer);
  started = performance.now();
  bell.classList.add('pressed');
}
function end() {
  if (started === null) return;
  rings.push({start:started, end:performance.now()});
  rings = rings.slice(-6);
  started = null;
  bell.classList.remove('pressed');
  document.querySelector('.ring-dots').textContent = '●'.repeat(Math.min(3, rings.length));
  timer = setTimeout(answer, 700);
}
function cancel() {
  started = null;
  rings = [];
  clearTimeout(timer);
  bell.classList.remove('pressed');
  document.querySelector('.ring-dots').textContent = '· · ·';
}
bell.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  bell.setPointerCapture(event.pointerId);
  begin();
});
bell.addEventListener('pointerup', end);
bell.addEventListener('pointercancel', cancel);
bell.addEventListener('keydown', event => {
  if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (!event.repeat) begin(); }
});
bell.addEventListener('keyup', event => {
  if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); end(); }
});
// Assistive technologies can activate a button without pointer or key events.
bell.addEventListener('click', event => { if (event.detail === 0 && started === null && !rings.length) {begin(); end();} });
bell.addEventListener('blur', () => {if (started !== null) cancel();});
document.addEventListener('visibilitychange', () => {if (document.hidden) cancel(); else clock();});
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(coin); $('copy-status').textContent = 'copied.'; }
  catch {
    const range = document.createRange(); range.selectNodeContents($('address'));
    const selection = window.getSelection(); selection.removeAllRanges(); selection.addRange(range);
    $('copy-status').textContent = 'select and copy the address above.';
  }
});
// Classic deferred scripts and modules have loaded by DOMContentLoaded.
function ready() { if (globalThis.OfficeNoun) bell.disabled = false; else $('hint').textContent = 'the bell is resting. the links still work.'; }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
