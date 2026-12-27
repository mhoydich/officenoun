// The sixteen faces, the twelve months, and how a year is written down: one letter a month.
export const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
export const FACES = {
  a: ['wait, what', 'Rembrandt in a cap with his eyes and mouth wide open.', '10060'],
  b: ['very good', 'Rembrandt laughing, with his eyes nearly shut.', '9848'],
  c: ['hm', 'Rembrandt frowning, with his hair everywhere.', '9847'],
  d: ['loud', 'A man in a floppy hat, shouting.', '9849'],
  e: ['cold', 'Rembrandt in a big fur cap, not enjoying it.', '9857'],
  f: ['sitting down', 'A man in ragged clothes sitting on a bank, complaining.', '9866'],
  g: ['reading the email', 'A bald man looking down with his mouth open.', '9874'],
  h: ['fine', 'A curly-headed man with a wry mouth.', '10041'],
  i: ['ready', 'Rembrandt in a fur collar, holding up a sword.', '10053'],
  j: ['resting my eyes', 'An old woman asleep with her cheek in her hand.', '10065'],
  k: ['a nap', 'A puppy asleep.', '36520'],
  l: ['pleased with it', 'Rembrandt leaning on a stone sill, looking round at us.', '11626'],
  m: ['dressed up', 'Rembrandt in a velvet cap with a feather.', '9997'],
  n: ['in company', 'Rembrandt and his wife Saskia at a table.', '10036'],
  o: ['working', 'Rembrandt drawing at a window in a hat.', '9930'],
  p: ['don’t ask', 'Rembrandt in a scarf, with his face in the dark.', '33496'],
};
export const LETTERS = Object.keys(FACES);
export const mood = (letter) => FACES[letter]?.[0] ?? '';
/** Twelve letters or nothing: anything else in a link is ignored. */
export const readYear = (text) => (/^[a-p]{12}$/.test(text ?? '') ? [...text] : null);
export const writeYear = (year) => (year.length === 12 && year.every((l) => FACES[l]) ? year.join('') : '');
export const nextEmpty = (year) => { for (let i = 0; i < 12; i++) if (!year[i]) return i; return -1; };
/** The same year for people who'd rather paste words. */
export const words = (year, link = '') => ['my 2026, by rembrandt', '', ...MONTHS.map((m, i) => `${m.slice(0, 3)}  ${mood(year[i])}`), ...(link ? ['', link] : [])].join('\n');
