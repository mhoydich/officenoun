import './offline.js';
import {dateKey, dayLabel, best, beats, format, stamps, daily, shiftChallenge, shiftUrl, recentDays, replayDay, toDate} from './records.js';
import {saveShift, shareLink} from './cards.js';
import {bindSound} from './sound.js';

const $ = id => document.getElementById(id);
const book = $('book');
const weekPicker = $('week-picker');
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

// Reuse the buttons on refresh so playing on another tab never steals keyboard focus.
function week(selected) {
  const row = $('week');
  const dates = recentDays();
  dates.forEach((date, i) => {
    let button = row.children[i];
    if (!button) {
      button = document.createElement('button');
      const weekday = document.createElement('span');
      const numeral = document.createElement('b');
      const detail = document.createElement('span');
      detail.className = 'sr';
      const marks = document.createElement('span');
      marks.className = 'dots';
      daily.forEach(() => marks.append(document.createElement('i')));
      button.append(weekday, numeral, detail, marks);
      button.addEventListener('click', () => {
        const chosen = button.dataset.date;
        history.replaceState(history.state, '', chosen === dateKey() ? '#scores' : '#day=' + chosen);
        refresh();
      });
      row.append(button);
    }
    const current = i === dates.length - 1;
    const scores = stamps(date);
    button.dataset.date = date;
    button.setAttribute('aria-pressed', String(date === selected));
    const parsed = toDate(date);
    button.firstChild.textContent = current ? 'Today' : parsed.toLocaleDateString('en-US', {timeZone:'UTC',weekday:'short'});
    button.children[1].textContent = Number(date.slice(-2));
    button.children[2].textContent = ' ' + parsed.toLocaleDateString('en-US', {timeZone:'UTC',month:'long'}) +
      ', ' + scores.length + ' of 3 complete';
    daily.forEach((game, j) => button.lastChild.children[j].classList.toggle('earned', scores.includes(game)));
  });
}

function refresh() {
  const match = shiftChallenge(location.hash);
  const archive = replayDay(location.hash);
  const selected = match?.day || archive || dateKey();
  if (day !== selected) $('note').replaceChildren();
  day = selected;
  if (weekPicker) {
    weekPicker.hidden = !!match;
    if (!match && book.open) week(day);
  }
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
    cover.hash = match || archive ? location.hash : '';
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
  $('note').replaceChildren();
  if (!book.open) book.showModal();
  refresh();
  book.scrollTop = 0;
}

function route() {
  const match = shiftChallenge(location.hash);
  if (location.hash === '#scores' || replayDay(location.hash) || (match && stamps(match.day).length === 3)) show();
  else refresh();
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
  if (location.hash === '#scores' || replayDay(location.hash)) {
    history.replaceState(history.state, '', location.pathname + location.search);
    refresh();
  }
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
