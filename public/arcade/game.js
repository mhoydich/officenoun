import './offline.js';
import {best, beats, record, dateKey, dayLabel, games, format, challenge, shiftChallenge, replayDay, readRound, nextGame, stamps} from './records.js';
import {bindSound, wake, tap, win} from './sound.js';
import {saveCard, shareScore} from './cards.js';

export const $ = id => document.getElementById(id);
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const clamp = (n, min, max) => Math.min(max, Math.max(min, n));

export function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'icon');
  svg.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS(ns, 'use');
  use.setAttribute('href', '/arcade/icons.svg#' + name);
  svg.append(use);
  return svg;
}

export function button(label, fn, className = 'action', glyph) {
  const node = el('button', label, className);
  if (glyph) node.prepend(icon(glyph));
  node.addEventListener('click', fn);
  return node;
}

// One modal at a time. Native dialog keeps focus and keyboard events off the board.
export function sheet(label, title, onClose) {
  const dialog = $('dialog');
  if (dialog.open) dialog.close();
  $('sheet-label').textContent = label;
  $('sheet-title').textContent = title;
  const content = $('content');
  content.replaceChildren();
  const close = () => {
    if (!dialog.open) return;
    dialog.close();
    onClose?.();
  };
  $('dismiss').onclick = close;
  dialog.oncancel = e => { e.preventDefault(); close(); };
  dialog.onclick = e => { if (e.target === dialog) close(); };
  const show = (target = $('dismiss')) => {
    dialog.showModal();
    target.focus({preventScroll:true});
    dialog.scrollTop = 0;
  };
  return {content, close, show};
}

export function confirmRestart(label, detail, reset) {
  const {content, close, show} = sheet(label, 'Start over?');
  const keep = button('Keep playing', close, 'primary');
  content.append(el('p', detail), keep, button('Start over', () => {
    close();
    reset();
  }, 'action wide', 'replay'));
  show(keep);
}

function roundLabel(day, rival) {
  const name = rival ? 'Challenge' : day === dateKey() ? 'Daily shift' : 'Replay';
  return name + ' · ' + dayLabel(day);
}

export function setup(game) {
  bindSound();
  const title = games[game].title;
  const shift = shiftChallenge(location.hash);
  const archive = replayDay(location.hash);
  const hash = shift || archive ? location.hash : '';
  const rival = shift ? {day:shift.day, score:shift.targets[game]} : challenge(location.hash, game);
  if (hash) document.querySelector('.back').href = '/arcade/' + hash;
  addEventListener('hashchange', () => {
    if (hash || rival || replayDay(location.hash) || challenge(location.hash, game) || shiftChallenge(location.hash)) location.reload();
  });
  const day = rival?.day || archive || dateKey();
  const dated = dayLabel(day);
  let receipt;
  // A result can be reopened after the closing animation or a trip to the help sheet.
  function complete(round, score) {
    receipt ??= record(game, round, score);
    return receipt;
  }
  document.addEventListener('pointerdown', wake, {passive:true});
  document.addEventListener('keydown', wake);
  function mode(label, round = day) {
    receipt = null;
    const isDaily = round === day;
    const previous = best(game, round);
    $('round').textContent = label;
    const target = isDaily && rival ? 'Beat ' + format(game, rival.score) : '';
    $('best').textContent = target || (previous ? 'Best · ' + format(game, previous) : '');
    $('best').hidden = !$('best').textContent;
    $('round-date').textContent = isDaily ? roundLabel(day, rival) : 'Practice';
  }
  const help = $('help');
  help.onclick = () => {
    const {show, close, content} = sheet(title, 'How to play');
    content.append($('rules').content.cloneNode(true));
    const back = button('Got it', close, 'primary');
    content.append(back);
    show(back);
  };
  function results({round = day, score, heading, detail, replay, extra, caption = ''}) {
    const isDaily = round === day;
    const result = complete(round, score);
    const line = format(game, score);
    const {show, close, content} = sheet(title + ' · ' + (isDaily ? dated : caption), heading);
    content.append(el('div', line, 'score'), el('p', detail));
    if (result.best) $('best').textContent = 'Best · ' + format(game, result.best);
    $('best').hidden = !result.best;
    const messages = [];
    if (isDaily && rival) {
      messages.push(score === rival.score ? 'You tied the challenge.' :
        beats(game, score, rival.score) ? 'You beat the challenge.' : 'Target to beat · ' + format(game, rival.score));
    }
    if (!result.saved && score) messages.push('Storage unavailable. Scores only last on this page.');
    else if (result.improved && result.previous != null) messages.push('New best. Previously ' + format(game, result.previous) + '.');
    else if (result.best !== score && result.best) messages.push('Your best · ' + format(game, result.best));
    if (isDaily && !score && game === 'air-mail') messages.push('Fly through at least one ring to earn a stamp.');
    if (game === 'air-mail' && isDaily && result.saved && result.improved && readRound('flight-path', day)) {
      messages.push('Open Flights to fly beside your best run.');
    }
    // Carry the original shift through a replay or a round that crossed UTC midnight.
    const onShift = isDaily && (shift || !rival || day === dateKey());
    const onward = hash || (onShift && day !== dateKey() ? '#day=' + day : '');
    if (onShift && result.saved) {
      const count = stamps(day).length;
      messages.push((shift ? 'Challenge' : 'Daily shift') + ' · ' + count + ' of 3 complete');
    }
    for (const msg of messages) content.append(el('p', msg, 'fine'));
    const action = (label, fn, cls, glyph) => button(label, () => { close(); fn(); }, cls, glyph);
    const again = action('Play again', replay, 'primary', 'replay');
    if (extra) {
      content.append(action(extra.label, extra.run, 'primary', 'play'));
      again.className = 'action wide';
    }
    content.append(again);
    if (isDaily && score > 0) {
      const row = el('div', null, 'result-actions');
      const note = el('p', '', 'fine');
      note.setAttribute('role', 'status');
      const share = button('Challenge', () => shareScore(game, day, score, note), 'action', 'share');
      row.append(share, button('Save card', () => saveCard(game, day, score, detail, note), 'action', 'card'));
      content.append(row, note);
    }
    const next = onShift ? nextGame(game, day) : null;
    const full = onShift && result.saved && stamps(day).length === 3;
    const more = el('a', full ? (shift ? 'See the results' : 'Get your shift card') :
      next ? 'Next · ' + games[next].title : 'Back to Arcade', 'more-link');
    more.href = next ? '/arcade/' + next + '/' + onward : '/arcade/' + (onward || (full ? '#scores' : ''));
    more.append(icon('go'));
    if (isDaily && day !== dateKey()) {
      const fresh = el('a', 'Play today’s ' + title, 'action wide');
      fresh.href = '/arcade/' + game + '/';
      content.append(fresh);
    }
    content.append(more);
    show(content.querySelector('button'));
    win();
  }
  return {day, rival, mode, complete, results, help};
}

// Course picker with a separate daily run. All practice levels are available from the start.
export function picker({game, day, rival, total, noun, current, choose, title, levels}) {
  const {show, close, content} = sheet(games[game].title, title);
  const pick = number => { close(); tap(); choose(number); };
  const today = button(roundLabel(day, rival), () => pick(0), 'action wide', game);
  today.setAttribute('aria-pressed', String(current === 0));
  content.append(today);
  if (day !== dateKey()) {
    const fresh = el('a', 'Play today’s ' + games[game].title, 'action wide');
    fresh.href = '/arcade/' + game + '/';
    content.append(fresh);
  }
  content.append(el('h3', 'Practice · ' + total + ' ' + noun + 's'));
  const grid = el('div', null, 'choices');
  for (let number = 1; number <= total; number++) {
    const score = best(game, 'p' + number);
    const card = button(number, () => pick(number), 'choice');
    if (score) card.append(icon('check'));
    card.setAttribute('aria-pressed', String(number === current));
    card.setAttribute('aria-label', noun + ' ' + number + ', ' + levels(number) + (score ? ', best ' + format(game, score) : ''));
    grid.append(card);
  }
  content.append(grid, el('p', 'A check marks a finished ' + noun + '. Practice scores are separate.', 'fine'));
  show(today);
}

// A fixed time step keeps the flight and ball physics identical at 60 and 120 Hz.
// The loop sleeps when there is nothing to animate. A long pause never fast-forwards play.
export function ticker(step, draw, hz = 120) {
  const seconds = 1 / hz;
  let handle = 0, last = 0, carry = 0;
  function frame(now) {
    handle = 0;
    carry += clamp((now - last) / 1000, 0, .075);
    last = now;
    let more = true;
    while (carry + 1e-10 >= seconds && more) {
      carry -= seconds;
      more = step();
    }
    draw();
    if (more) handle = requestAnimationFrame(frame);
    else carry = 0;
  }
  return {
    start() {
      if (handle) return;
      last = performance.now();
      handle = requestAnimationFrame(frame);
    },
    stop() { cancelAnimationFrame(handle); handle = 0; carry = 0; }
  };
}

export function fitCanvas(canvas, draw) {
  function resize() {
    const ratio = Math.min(2.5, devicePixelRatio || 1);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (width && height && (canvas.width !== width || canvas.height !== height)) {
      canvas.width = width;
      canvas.height = height;
      draw();
    }
  }
  new ResizeObserver(resize).observe(canvas);
  resize();
}
