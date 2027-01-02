"""Makes every sound in the house again, writes list.json, and then goes round checking.

    nice -n 10 /usr/bin/python3 make.py               all of them
    nice -n 10 /usr/bin/python3 make.py hoot on       only those
    nice -n 10 /usr/bin/python3 make.py -check        makes nothing, only checks what's here

It never plays anything. Everything's made dry, by the script it belongs to: owl.py, lamp.py, steps.py, door.py, coin.py, paper.py, magazine.py, knock.py, stamp.py. Then
it's put in the building (at, in building.py, which is the same for everybody), and here's where that happens, so nothing has a room of its own. What they're all made of
is in bits.py. air.py is the building itself, with nothing going on in it."""
import glob, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); os.chdir(HERE)
from bits import *
import air, coin, door, knock, lamp, magazine, old_door, owl, paper, stamp, steps

# --- the ones there's more than one go at. Which of them goes in is a word in choices.json. Here's what makes each, and how loud it is

QUIET = paper.LOUD - paper.QUIETLY
DOORS = dict(b=(old_door.felted, door.LOUD), e=(door.oiled, door.LOUD), g=(door.through, door.LOUD), m=(door.mended, door.LOUD))
PAPERS = dict(d=(paper.peeled, paper.LOUD), g=(paper.lifted, QUIET))
FOLDS = dict(d=(paper.leaves, paper.LOUD), g=(paper.closed, QUIET), m=(paper.calmer, paper.LOUD), h=(paper.in_hand, paper.LOUD - 2.5))
(opens, OPENS), (sheet, SHEET), (closes, CLOSES) = DOORS[choice('door')], PAPERS[choice('paper')], FOLDS[choice('fold')]

# --- everything there is

def put(x, place, loudness, middle=False):
    """middle: the same in both ears, because the phone's the one that says how far over it is."""
    x = at(x, place); return at_once(tidy(level(x.mean(1) if middle else x, loudness)))
SOUNDS = []
def sound(place, loudness, *files, finger=True, phone_=True, middle=False):
    """files: (what it's called, something that makes it, one line on what it is). finger: it answers a finger, so it starts at once. phone_: a phone says it, so it mustn't lose much there."""
    SOUNDS.append(dict(place=place, loud=loudness, files=files, finger=finger, phone=phone_, middle=middle))
def many(name, n, make, what): return [(f'{name}-{i}', (lambda i=i: make(i)), what.format(('left', 'right')[i % 2])) for i in range(n)]
def word(w): return lambda: owl.dry(w)

sound('near', owl.LOUD, ('hoot', word(owl.hoot), "The owl says hello. One quick one, a bit too high, because he's been seen. A gap. Then a proper one."),
      ('ow', word(owl.ow), "Somebody's got him. Up like a shot, and down again."), ('saw', word(owl.saw), "He's seen you move. One high hoo that stops dead."),
      ('ha', word(owl.ha), "He's scored, and he's hiding it. Two quick ones."), ('huh', word(owl.huh), 'The owl asks something. One note that goes up at the very end.'))
sound('near', owl.LOUD, ('yawn', word(owl.yawn), "Goodnight. A long way down, and by the end he's only breathing."), finger=False)
SAID = ('hu', 'hoo, falling', 'hu, going up, for the end of a question', 'ho, low', 'hoo, the one that matters', 'hoo, down and up again', 'hup', "hoo, and that's that")
sound('near', owl.LOUD, *[(f'hoo-{i}', (lambda i=i: owl.syllable(i)), f'A syllable, for reading out loud under his breath: {w}. {owl.HOOS[i][0]:.3f} s.') for i, w in enumerate(SAID)])
sound('near', lamp.LOUD, *many('on', 3, lambda i: lamp.toggle(True, i + 1), 'The lamp coming on.'), *many('off', 3, lambda i: lamp.toggle(False, i + 1), 'The same lamp going off.'))
sound('room', steps.LOUD, *many('step', 8, steps.socks, 'His {} foot, in thick socks, on an old wooden floor. The museum and New Here.'), *many('toe', 8, steps.tiptoe, "His {} foot, on tiptoe. Don't Wake the Owl."))
sound('room', OPENS, ('door', opens, 'From one room of the museum into the next. The latch at .125 s, his foot over the sill at 1.02 s, and it shuts behind him at 1.86 s.'))
sound('room', door.LOUD - 2.5, ('behind', door.behind, 'The same door, when you come back out: the latch at .125 s, softly, and it shuts behind you at .57 s.'))
sound('hand', knock.LOUD, *many('knock', 3, knock.knock, 'A plastic puck on glass, going from one hand to the other. Air Field.'))
sound('near', stamp.LOUD, ('stamp', stamp.chunk, 'The time clock coming down on your card, and the arm going up again.'))
sound('hand', coin.LOUD, ('ting', coin.ting, 'A coin flicked off a thumb and turning over in the air.'),
      *[(f'clink-{i}', (lambda i=i: coin.clink(i)), w) for i, w in enumerate(('The coin landing in a small brass tray: flat, more or less.', 'The coin landing on its edge and going round before it lies down.', 'The coin landing on the rim, and in.'))])
sound('hand', coin.SMALL, ('stood', coin.stood, "You've turned the coin over by hand and let go, and it stands up straight again."))
sound('hand', SHEET, *many('paper', 3, sheet, 'A sheet of heavy paper being picked up off a table.'))
sound('hand', CLOSES, ('fold', closes, 'A pamphlet being closed.'))
sound('hand', magazine.PAGE, ('page', magazine.page, 'A page of the magazine coming down on the ones before it.'), middle=True)
sound('hand', magazine.HOME, ('away', magazine.away, 'The magazine going over the table and back into the rack, at .475 s.'), middle=True)
sound('room', steps.LOUD, *many('shoe', 4, steps.shoe, 'A grown-up in shoes on the same floor, one {} foot. For the television.'), phone_=False)
sound('room', door.LOUD, ('shut', lambda: stereo(door.shut()), 'A heavy door shutting, and the latch dropping into its hole. For the television.'), phone_=False)
AIR = 'The air in the room. Twelve seconds that go round and round, so it stays a wav.'

# --- making it, and checking it

def make(wanted):
    for s in SOUNDS:
        for f, how, _ in s['files']:
            if not wanted or f.split('-')[0] in wanted: write(f'{f}.wav', put(how(), s['place'], s['loud'], s['middle']))
    if not wanted or 'air' in wanted: air.save('air.wav')
    json.dump({**{f: what for s in SOUNDS for f, _, what in s['files']}, 'air': AIR}, open('list.json', 'w'), indent=1)
def wrong_with(f, loudness, finger=True, phone_=True):
    if not os.path.exists(f): return ["isn't there"]
    x = read(f); top = np.abs(x).max(); first = np.argmax(np.abs(x).max(1) > .02 * top) / SR * 1000; on_a_phone = loud(phone(x)) - loud(x); out = []
    if abs(loud(x) - loudness) > .1: out.append(f'{loud(x):.2f} and not {loudness}')
    if np.abs(x[:3]).max() > .01 * top: out.append('clicks at the start')
    if np.abs(x[-48:]).max() > .001 * top: out.append('clicks at the end')
    if finger and first > 3: out.append(f'starts at {first:.1f} ms')
    if phone_ and on_a_phone < -3.05: out.append(f'loses {-on_a_phone:.1f} dB on a phone')
    if top > .9: out.append('too close to the top')
    return out
def check():
    wrong = {f: wrong_with(f'{f}.wav', s['loud'], s['finger'], s['phone']) for s in SOUNDS for f, _, _ in s['files']}; wrong['air'] = air.wrong_with('air.wav')
    for f in glob.glob('*.wav'):
        if f[:-4] not in wrong: wrong[f[:-4]] = ["nobody asked for it"]
    for f, what in wrong.items():
        if what: print(f'{f:14s}', ', '.join(what))
    bad = sum(map(bool, wrong.values())); print(f'{len(wrong)} files,', f'{bad} with something wrong' if bad else 'nothing wrong with any of them'); return bad

if __name__ == '__main__':
    asked = sys.argv[1:]
    if asked != ['-check']: make(asked)
    sys.exit(1 if check() else 0)
