import { machines, parseSlip, publishedSlips, wallText } from './slips.mjs';

const byId = id => document.getElementById(id);
const make = (tag, text) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};
const office = 'https://pointcast.xyz/loom/classic?to=%23officenoun';
const play = 'https://officenoun-lunch.mhoydich.workers.dev/';
const samples = [
  ['COFFEE-005', 4], ['FRI3PM-002', 6], ['GREENBAR-007', 6],
  ['LUNCH-004', 3], ['COFFEE-008', 7], ['LUNCH-006', 5], ['FRI3PM-004', 3]
].map(([serial, index]) => {
  const key = serial.split('-')[0];
  return { serial, key, headline: machines[key].wins[index] };
});
const staff = { LUNCH: ['stapler', 'pencil', 'mailbox'], COFFEE: ['coffee', 'mug'], GREENBAR: ['calculator', 'phone'], FRI3PM: ['laptop', 'calendar'] };
let active = '';
let pins = [];
let state = 'loading';
function ticket({ serial, key, headline, id }) {
  const card = make('article', '');
  const portrait = make('img', '');
  const roster = staff[key];
  portrait.src = '../nouns/' + roster[Number(serial.split('-')[1]) % roster.length] + '.svg';
  portrait.alt = '';
  const top = make('div', '');
  top.append(make('strong', machines[key].name), make('span', serial));
  const bottom = make('footer', '');
  const source = make(id ? 'a' : 'span', id ? 'Loom post ↗' : 'Example');
  if (id) source.href = office + '#' + id;
  const link = make('a', 'Play ↗');
  link.href = play + machines[key].path;
  link.target = '_blank';
  link.rel = 'noopener';
  link.setAttribute('aria-label', 'Play ' + machines[key].name);
  bottom.append(source, link);
  card.append(top, portrait, make('h2', headline), bottom);
  return card;
}

function draw() {
  const matches = pin => !active || pin.key === active;
  const live = pins.filter(matches).slice(0, 12);
  const examples = samples.filter(matches).filter(s => !live.some(p => p.headline === s.headline || p.serial === s.serial))
    .slice(0, Math.max(0, (active ? 2 : 6) - live.length));
  byId('pins').replaceChildren(...live.concat(examples).map(ticket));
  const info = state === 'ready' ? live.length + ' from the Loom' :
    state === 'loading' ? 'Checking the Loom…' : live.length ? 'Loom offline · showing last check' : 'Loom unavailable';
  byId('status').textContent = info + (examples.length ? ' · ' + examples.length + (examples.length === 1 ? ' example' : ' examples') : '');
  for (const b of byId('filters').children) b.setAttribute('aria-pressed', b.value === active);
}

async function refresh() {
  const button = byId('refresh');
  if (button.disabled) return;
  button.disabled = true;
  try {
    const response = await fetch('https://pointcast.xyz/api/loom?to=%23officenoun', { signal: AbortSignal.timeout(12000) });
    if (!response.ok) throw new Error('Room unavailable');
    const data = await response.json();
    if (!data.ok || !Array.isArray(data.messages)) throw new Error('Missing room');
    const latest = publishedSlips(data.messages);
    if (state === 'ready' && JSON.stringify(latest) === JSON.stringify(pins)) return;
    pins = latest;
    state = 'ready';
  } catch {
    state = 'offline';
  } finally {
    button.disabled = false;
  }
  draw();
}

for (const [key, machine] of Object.entries({ '': { name: 'All wins' }, ...machines })) {
  const filter = make('button', machine.name);
  filter.value = key;
  filter.onclick = () => { active = key; draw(); };
  byId('filters').append(filter);
  if (key) {
    const link = make('a', machine.name + ' ↗');
    link.href = play + machine.path;
    link.target = '_blank';
    link.rel = 'noopener';
    byId('choices').append(link);
  }
}
byId('play').onclick = () => byId('machines').showModal();
byId('add').onclick = () => { byId('editor').showModal(); byId('slip').focus(); };
const input = byId('slip');
const win = byId('win');
const output = byId('output');
function compose() {
  const slip = parseSlip(input.value);
  output.value = slip && win.value ? wallText({ serial: slip.serial, headline: win.value }) : '';
  byId('copy').disabled = !output.value;
  byId('copied').textContent = '';
}
input.oninput = () => {
  const slip = parseSlip(input.value);
  win.disabled = !slip;
  win.replaceChildren(new Option(slip ? 'Choose the printed win' : 'Enter a serial first', ''));
  byId('help').textContent = !slip && input.value.trim() ? 'Try LUNCH-002, COFFEE-005, GREENBAR-001 or FRI3PM-007.' : '';
  if (slip) {
    for (const line of machines[slip.key].wins) win.add(new Option(line, line));
    win.value = slip.headline || '';
  }
  compose();
};
win.onchange = compose;
byId('copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText(output.value);
    byId('copied').textContent = 'Copied. Paste in #officenoun.';
  } catch {
    output.select();
    byId('copied').textContent = 'Select Copy on your device.';
  }
};
byId('expand').hidden = !document.fullscreenEnabled;
byId('expand').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch { byId('expand').hidden = true; }
};
document.onfullscreenchange = () => {
  const label = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
  byId('expand').querySelector('span').textContent = label;
  byId('expand').setAttribute('aria-label', label);
};
byId('refresh').onclick = refresh;
draw();
refresh();
setInterval(() => { if (!document.hidden) refresh(); }, 90000);
