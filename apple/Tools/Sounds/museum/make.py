"""Makes the museum's tunes again, and everything that goes with them, and then goes round checking. It never plays any of it.

    python3 make.py                     all of it, two at a time (about two minutes)
    python3 make.py frog thing-2        only those
    python3 make.py check               makes nothing, only goes through what's here
    python3 make.py without thing       leaves that one out, and the ones after it move up

museum.py is the tunes, and under each of them is what's been changed since it was chosen. chart.py is how they're written down, changed and played.
players.py is the instruments, room.py is the hall, and check.py looks for clashes. ear.py lives one folder up.

A tune that's been changed has two goes: "was" is how it was first chosen, and "now" is how it is since. Which of them goes in is a word in choices.json.
list.json says what each of them is, moved.txt says which notes have been changed, and score.json has every note in it, for the lamp.
"""
import json, multiprocessing, os, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.abspath(os.path.join(HERE, '..'))]
import numpy as np
import ear, museum

AT_ONCE = 2             # how many at a time
LAMP_OUT = 19.45        # the lamp goes out this long after a tune starts (s)

def out(name): return os.path.join(HERE, name)
def load(name, otherwise): return json.load(open(out(name))) if os.path.exists(out(name)) else otherwise
def save(name, what, **how): open(out(name), 'w').write(json.dumps(what, **how) + '\n')

def choice(name): return ear.choice(name) if name in museum.MENDS else 'was'
def chart(name, go):
    c = museum.TUNES[name]().chosen(); c.moved.clear()
    if go == 'now': museum.MENDS[name](c)
    return c

# ---------------------------------------------------------------- making them

def do(name):
    go = choice(name); t = time.time(); c = chart(name, go); ear.write(out(f'{name}.wav'), c.done())
    print(f'{name}, as it {"is now" if go == "now" else "was"}, {time.time() - t:.0f} s' + ''.join(f'\n  look at {p}' for p in c.problems), flush=True)
    return name, c.lamp(), c.glass()

def papers():
    """Everything that's only words. It doesn't take a moment, so it's done every time."""
    L = {}
    for name in museum.TUNES:
        go = choice(name); L[name] = dict(what=chart(name, go).about)
        if go == 'now': L[name]['changed'] = museum.MENDED[name]
    save('list.json', L, indent=1)
    text = ["Every note that's been changed since the tune was chosen, and when it was (seconds into the file). 0.00 is a whole line that's gone to somebody else.",
            'The names are the ones in museum.py: rosewood is the soft marimba, vibes the vibraphone, kalimba a thumb piano, comb a music box, and planks bare wood.']
    for name in museum.MENDS: text += ['', f'{name}: {museum.MENDED[name]}.'] + [f'  {at:5.2f}  {what}' for at, what in sorted(chart(name, 'now').moved)]
    open(out('moved.txt'), 'w').write('\n'.join(text) + '\n')

def make(names):
    papers(); score = load('score.json', dict(tunes={}, glass={}))
    with multiprocessing.get_context('fork').Pool(AT_ONCE) as pool:
        for name, lamp, glass in pool.imap_unordered(do, names, chunksize=1): score['tunes'][name], score['glass'][name] = lamp, glass
    save('score.json', {part: {n: score[part][n] for n in museum.TUNES if n in score[part]} for part in ('tunes', 'glass')}, separators=(',', ':'))

def without(name):
    """One tune goes, and the ones after it move up and take its name: the sound, the notes in it and its glasses."""
    score = load('score.json', {}); row = [n for n in museum.TUNES if n == name or n.startswith(name + '-')]; os.remove(out(name + '.wav'))
    for to, was in zip(row, row[1:]): os.rename(out(was + '.wav'), out(to + '.wav'))
    for part in score.values(): rest = [part.pop(n) for n in row][1:]; part.update(zip(row, rest))
    save('score.json', score, separators=(',', ':'))

# ---------------------------------------------------------------- does it all add up?

def moment(x, at, key):
    """When this note really starts in the sound: the moment nearest `at` when there's suddenly more of it and of the notes inside it. How long after `at` (s), and how sure."""
    a = int(round((at - 0.08) * ear.SR)); n = int(0.2 * ear.SR); y = np.r_[np.zeros(max(0, -a)), x[max(0, a):a + n].mean(1), np.zeros(n)][:n]; long, hop = 512, 48; w = np.hanning(long)
    s = np.abs(np.fft.rfft(np.stack([y[i:i + long] * w for i in range(0, n - long, hop)]), axis=1)); f = np.fft.rfftfreq(long, 1 / ear.SR); t = (np.arange(len(s)) * hop + long / 2) / ear.SR - 0.08
    mine = np.any([np.abs(f - 438 * 2 ** ((key - 69) / 12) * up) < 110 for up in (1, 2, 3, 4, 6)], 0); rise = np.convolve(np.log10(1e-5 + s[:, mine]).mean(1), np.r_[np.ones(4), -np.ones(4)] / 4, 'same')
    near = np.flatnonzero(np.abs(t) < 0.035); i = near[np.argmax(rise[near])]; return t[i], rise[i]

def look(name):
    """One of the tunes."""
    if not os.path.exists(out(name + '.wav')): return name, ["isn't there"], ''
    says = []; x = ear.read(out(name + '.wav')); top = np.abs(x).max(); loud = ear.whole(x); lost = ear.whole(ear.phone(x)) - loud; start = ear._start(x); rows = load('score.json', {})['tunes'][name]
    k = (ear._k(x) ** 2).sum(1); left = 10 * np.log10(k[int((LAMP_OUT - 0.2) * ear.SR):int((LAMP_OUT + 0.2) * ear.SR)].mean() + 1e-12) - 0.691 - ear.loud(x)
    if abs(loud + 19) > 0.1: says.append(f'{loud:.2f} LUFS and not -19')
    if top > 0.89: says.append(f'peaks at {20 * np.log10(top):.1f} dB')
    if len(x) != 22 * ear.SR: says.append(f'is {len(x) / ear.SR:.2f} s long')
    if start > 0.003: says.append(f'starts late, at {start * 1000:.1f} ms')
    if np.abs(x[0]).max() > 0.01 or np.abs(x[-1]).max() > 0.0005: says.append('clicks at one end')
    if np.abs(x[-4800:]).max() > top * 0.003: says.append('is cut off before it has finished')
    if lost < -3: says.append(f'loses {-lost:.2f} dB on a phone')
    if left > -26: says.append(f'is only {-left:.0f} dB down when the lamp goes out')
    found = np.array([moment(x, at, key) for at, _, key, _ in rows if at < 21]); sure = found[found[:, 1] > np.median(found[:, 1])]; late = np.median(sure[:, 0]) * 1000
    if abs(late) > 5: says.append(f'the score is {late:.0f} ms out')
    if choice(name) == 'now':
        was, now = chart(name, 'was'), chart(name, 'now'); old = {r[1] for r in was.rubs()}
        says += [f'{what} rub at {at} s' for at, what, *_ in now.rubs() if what not in old] + [f"{what}, {where}: that note isn't in the chord" for where, what in now.off() if (where, what) not in was.off()]
    return name, says, f'{loud:.2f} LUFS, phone {lost:+.1f} dB, starts at {start * 1000:.1f} ms, peak {20 * np.log10(top):.1f} dB, {left:.0f} dB when the lamp goes out, {len(rows)} notes for the lamp and they are {late:+.0f} ms out'

def check(names):
    with multiprocessing.get_context('fork').Pool(AT_ONCE) as pool: seen = pool.map(look, names, chunksize=1)
    for name, says, numbers in seen: print(f'{name:11} {numbers}' + ''.join(f'\n    LOOK: {s}' for s in says))
    wrong = sum(bool(says) for _, says, _ in seen); print(f'{len(seen)} tune{"s" if len(seen) > 1 else ""},', f'{wrong} with something wrong' if wrong else 'nothing wrong'); return wrong

if __name__ == '__main__':
    asked = sys.argv[1:]; names = asked or list(museum.TUNES)
    if asked == ['check']: sys.exit(1 if check(list(museum.TUNES)) else 0)
    if asked[:1] == ['without']: sys.exit(without(*asked[1:]))
    wrong = [n for n in names if n not in museum.TUNES]
    if wrong: sys.exit(f"There's no {' or '.join(wrong)}. You can ask for any of these: {' '.join(museum.TUNES)}")
    make(names); sys.exit(1 if check(names) else 0)
