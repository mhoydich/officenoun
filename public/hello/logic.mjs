// Original office door logic. CC0. All times are milliseconds.
export const answers = [
  ['the buttons are ready.', 'play a game', '/arcade/'],
  ['there’s a chair for you.', 'sit at a desk', '/desks/'],
  ['one line is plenty.', 'draw a line', '/straight-line/'],
  ['i left a light on.', 'leave a lamp on', '/lamp/'],
  ['the paper is loaded.', 'print a pattern', '/stitch/'],
  ['someone left a note.', 'read the board', '/board/'],
  ['the horses are out.', 'watch the horses', '/stable/'],
  ['there’s room on the wall.', 'visit the wall', '/wall/'],
  ['i put a record on.', 'hear the album', '/album/'],
  ['the furniture can move.', 'build an office', '/build/'],
  ['i saved some card stock.', 'print a card', '/printer/'],
  ['the plants are in.', 'visit the greenhouse', '/greenhouse/'],
  ['the ink is still wet.', 'make a print', '/riso/'],
  ['the stamp is right here.', 'stamp a memo', '/stamp/'],
  ['the kettle can wait.', 'take a break', '/breakroom/'],
  ['the view changed.', 'look out the window', '/window/'],
  ['there’s a strip to add.', 'join the paper chain', '/paper-chain/'],
  ['the ducks are here.', 'visit the ducks', '/ducks/'],
  ['there’s paint left.', 'try the wet paint', '/wet-paint/'],
  ['the shelves are open.', 'open the cabinet', '/cabinet/'],
  ['the sky is doing something.', 'watch the sky', '/sky/'],
  ['i brought a flower.', 'see the flowers', '/flowers/'],
  ['the copier is humming.', 'hear the building', '/hum/'],
  ['come up when you’re ready.', 'go upstairs', '/upstairs/'],
].map(([line, label, href], i) => ({line, label, href, day: 11 + i, kind: 'single'}));
export const specials = {
  double: {day: 35, line: 'two rings. very polite.', label: 'take a seat', href: '/desks/'},
  hold: {day: 36, line: 'yes, the bell still works.', label: 'try the desk bells', href: '/desk-bells/'},
  rhythm: {day: 37, line: 'you’ve got good timing.', label: 'play the drum line', href: '/drum-line/'},
  pattern: {day: 38, line: 'short, short, long. come in.', label: 'visit the night lines', href: '/night-lines/'},
  rare: {day: 39, line: 'oh. i rarely get the door.', label: 'visit the moon', href: '/moon/'},
};
export function timeOfDay(hour) {
  if (hour >= 6 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 20) return 'evening';
  return 'night';
}
export function classify(rings) {
  if (!rings.length) return 'single';
  const durations = rings.map(r => r.end - r.start);
  if (durations.some(d => d >= 1400)) return 'hold';
  const gaps = rings.slice(1).map((r, i) => r.start - rings[i].end);
  if (rings.length === 3 && durations[0] < 400 && durations[1] < 400 && durations[2] >= 600 && durations[2] < 1400 && gaps.every(g => g >= 80 && g <= 650)) return 'pattern';
  if (rings.length === 3 && gaps.every(g => g >= 100 && g <= 600) && Math.abs(gaps[0] - gaps[1]) <= 120) return 'rhythm';
  if (rings.length === 2 && gaps[0] >= 80 && gaps[0] <= 500 && durations.every(d => d < 400)) return 'double';
  return 'single';
}
// A bag visits everyone before refilling. Prefer a different head on each ring.
export function chooseAnswer(kind, remaining = [], previous = null, random = Math.random) {
  if (specials[kind] && specials[kind].day !== previous) return {answer: specials[kind], remaining};
  if (random() < .025 && previous !== specials.rare.day) return {answer: specials.rare, remaining};
  const bag = remaining.length ? remaining : answers.map(a => a.day);
  let candidates = bag.filter(day => previous === null || day % 10 !== previous % 10);
  if (!candidates.length) candidates = bag.filter(day => day !== previous);
  if (!candidates.length) candidates = answers.map(a => a.day).filter(day => day % 10 !== previous % 10);
  const day = candidates[Math.min(candidates.length - 1, Math.floor(random() * candidates.length))];
  return {answer: answers.find(a => a.day === day), remaining: bag.filter(d => d !== day)};
}
export const coin = '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu';
