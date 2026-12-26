// Who comes to the door, and what they say. Original, CC0. Times are milliseconds.
const list = (shift, rows) => rows.map(([who, line, label, href], i) => ({shift, i, who, line, label, href}));
export const staff = {
  day: list('day', [
    ['a coffee bean', 'i’m not supposed to run on the stairs.', 'come up', '/upstairs/'],
    ['a calculator', 'you’re the first today. or the ninth. i’d have to check.', 'read the board', '/board/'],
    ['a mailbox', 'nothing for you. want to leave something?', 'stamp a memo', '/stamp/'],
    ['a mug', 'sorry, i was full.', 'play a game', '/arcade/'],
    ['a small tree', 'i’ve been in the lobby this whole time.', 'visit the greenhouse', '/greenhouse/'],
    ['a pencil', 'don’t lean on me.', 'make a print', '/riso/'],
    ['a rubber duck', 'you rang. i floated down.', 'take a tour', '/tour/'],
    ['a cordless phone', 'you could’ve called.', 'see the horses', '/stable/'],
    ['a goat', 'i ate the visitor book. go on in.', 'add a paper link', '/paper-chain/'],
    ['some cheese', 'is it about the smell?', 'visit the bakers', '/badge/'],
    ['a small plane', 'i circled twice. there was nowhere to land.', 'see who’s on the wall', '/wall/'],
    ['a sponge', 'wet floor. everywhere. sorry.', 'touch the wet paint', '/wet-paint/'],
    ['a frog', 'we’re closed. kidding. i love saying that.', 'sit at a desk', '/desks/'],
    ['a laptop', 'i was asleep. don’t tell the others.', 'print yourself a card', '/printer/'],
  ]),
  night: list('night', [
    ['a jellyfish', 'day shift said nobody ever rings.', 'come up', '/upstairs/'],
    ['a mushroom', 'i only came up after they left.', 'visit the greenhouse', '/greenhouse/'],
    ['an otter', 'we’ve got the whole pool to ourselves. shoes off.', 'see the pools', '/pools/'],
    ['an owl', 'who? no, really. i’m filling in the form.', 'print yourself a card', '/printer/'],
    ['a small ghost', 'you can see me? that’s going to be paperwork.', 'stamp a memo', '/stamp/'],
    ['a bowl of noodles', 'it’s still hot. come in, come in.', 'take a tour', '/tour/'],
    ['a pillow', 'keep your voice down. accounts is counting.', 'sit at a desk', '/desks/'],
    ['some sushi', 'you’re on time. everybody’s on time at night.', 'make a print', '/riso/'],
    ['a bat', 'i hang around. that’s the job, they said.', 'see who’s on the wall', '/wall/'],
    ['a robot', 'i don’t sleep. it’s not a complaint.', 'hit the drum', '/drum/'],
    ['a fox', 'the horses are in. don’t wake number seven.', 'see the horses', '/stable/'],
    ['some lightning', 'i got here first.', 'play a game', '/arcade/'],
    ['a vending machine', 'you get one thing. choose nicely.', 'leave a lamp on', '/lamp/'],
    ['a pizza', 'did somebody order? no? good.', 'see the whole building', '/sky/'],
  ]),
};
export const manners = {
  double: 'two rings. very polite.',
  hold: 'yes. yes. the bell works.',
  rhythm: 'nice timing. do you drum?',
};
export function timeOfDay(hour) {
  if (hour >= 6 && hour < 10) return 'morning';
  if (hour >= 10 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 19) return 'evening';
  return 'night';
}
export const shiftFor = hour => (hour >= 6 && hour < 17 ? 'day' : 'night');
export function classify(rings) {
  if (!rings.length) return 'single';
  if (rings.some(r => r.end - r.start >= 1400)) return 'hold';
  const gaps = rings.slice(1).map((r, i) => r.start - rings[i].end);
  if (rings.length >= 3 && gaps.every(g => g <= 600) && Math.max(...gaps) - Math.min(...gaps) <= 120) return 'rhythm';
  if (rings.length === 2 && gaps[0] <= 500) return 'double';
  return 'single';
}
// Everybody on the shift gets a turn before anybody comes down twice.
export function next(shift, bag = [], last = null, random = Math.random) {
  let left = bag.length ? bag : staff[shift].map(s => s.i).filter(i => i !== last);
  const i = left[Math.min(left.length - 1, Math.floor(random() * left.length))];
  return {person: staff[shift][i], bag: left.filter(n => n !== i)};
}
export const coin = '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu';
