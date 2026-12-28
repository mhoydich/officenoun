import './offline.js';
import {dateKey, dayLabel, best, beats, format, stamps, daily, shiftChallenge, shiftUrl} from './records.js';
import {saveShift, shareLink} from './cards.js';
import {bindSound} from './sound.js';

const $ = id => document.getElementById(id);
const book = $('book');
const covers = document.querySelectorAll('[data-game]');
const classics = document.querySelectorAll('[data-classic]');
const strap = $('strap').textContent;
let day;

function entry(list, link, score, target) {
  const row = document.createElement('a');
  const title = document.createElement('span');
  title.textContent = link.querySelector('h2, h3').textContent;
  if (target) {
    const rival = document.createElement('small');
    rival.textContent = 'Beat ' + target;
    title.append(rival);
  }
  const number = document.createElement('b');
  row.href = link.href;
  number.textContent = score ?? '—';
  row.append(link.querySelector('img').cloneNode(), title, number);
  list.append(row);
}

function refresh() {
  const match = shiftChallenge(location.hash);
  day = match?.day || dateKey();
  const count = stamps(day).length;
  const label = match ? 'Challenge' : 'Daily shift';
  const date = dayLabel(day);
  $('date').textContent = date;
  $('ticket-label').textContent = label;
  $('progress').textContent = count + ' of 3 complete. View scores.';
  $('summary').textContent = date + ' · ' + count + ' of 3 complete';
  $('strap').textContent = match ? 'Three scores to beat. Play all three to compare.' : strap;
  $('leave').hidden = !match;
  $('book-title').textContent = match ? 'Your challenge' : 'My scores';
  $('today').replaceChildren();
  $('bests').replaceChildren();
  let won = 0, tied = 0;
  for (const cover of covers) {
    const game = cover.dataset.game;
    cover.hash = match ? location.hash : '';
    const tag = cover.querySelector('.eyebrow');
    tag.dataset.type ??= tag.textContent;
    const score = best(game, day);
    const value = score ? format(game, score) : null;
    const target = match?.targets[game];
    const goal = target ? format(game, target) : '';
    if (target && score) {
      if (beats(game, score, target)) won++;
      if (score === target) tied++;
    }
    tag.textContent = target ? 'Beat ' + goal : score ? 'Best · ' + value : tag.dataset.type;
    const stamp = document.querySelector('[data-stamp="' + game + '"]');
    stamp.classList.toggle('done', !!score);
    stamp.querySelector('use').setAttribute('href', '/arcade/icons.svg#' + (score ? 'check' : game));
    entry($('today'), cover, value, goal);
  }
  for (const classic of classics) {
    let score;
    try { score = Number(localStorage.getItem('on-best-' + classic.dataset.classic)); } catch {}
    entry($('bests'), classic, Number.isSafeInteger(score) && score > 0 ? score.toLocaleString('en-US') : null);
  }
  const verdict = match ? won + ' won · ' + tied + ' tied · ' + (count - won - tied) + ' lost. ' : '';
  $('verdict').textContent = verdict + (count < 3 ? 'Finish all three to earn a shift card.' : 'All three stamps collected.');
  $('reward').hidden = !shiftUrl(day);
  $('ticket').hidden = $('scores').hidden = false;
}

function show() {
  refresh();
  $('note').replaceChildren();
  if (!book.open) book.showModal();
  book.scrollTop = 0;
}

function route() {
  refresh();
  if (location.hash === '#scores' || (shiftChallenge(location.hash) && stamps(day).length === 3)) show();
}

for (const button of [$('ticket'), $('scores')]) button.addEventListener('click', show);
$('invite').onclick = () => {
  const url = shiftUrl(day);
  if (!url) return refresh();
  shareLink({title:'Office Arcade', text:'Can you beat my three scores from ' + dayLabel(day) + '?', url}, $('note'));
};
$('save').onclick = () => {
  if (!shiftUrl(day)) return refresh();
  const scores = Object.fromEntries(daily.map(game => [game, best(game, day)]));
  saveShift(day, scores, $('note'));
};
book.querySelector('.dismiss').addEventListener('click', () => book.close());
book.addEventListener('click', event => { if (event.target === book) book.close(); });
book.addEventListener('close', () => {
  if (location.hash === '#scores') history.replaceState(null, '', location.pathname + location.search);
});
addEventListener('hashchange', route);
addEventListener('pageshow', route);
addEventListener('storage', refresh);
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
function midnight() {
  refresh();
  setTimeout(midnight, 86400000 - Date.now() % 86400000 + 100);
}
bindSound();
midnight();
