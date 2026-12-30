"""Makes everything the band plays, writes list.json and feel.json, and then goes round checking. It never plays any of it.

    python3 make.py                     all of it, two jobs at a time
    python3 make.py home yes            only those. You can ask for home, podium, tune-done, call, yes, or jam, which is every instrument
    python3 make.py check               makes nothing, only checks what's here

room.py is the room and the sums. players.py is the instruments, drums.py is what gets hit, and pockets.py is what else the winning tunes have.
jam.py is the jam's instruments, and feel.py is how the building plays them. wins.py is the tunes people win by and the small bells, chart.py is how a tune's written down, and check.py looks for wrong notes.
ear.py and building.py live one folder up.
"""
import json, multiprocessing, os, re, sys, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, os.path.abspath(os.path.join(HERE, '..'))]
import building                         # it goes first, because it knows where ear.py is
import numpy as np
import ear, feel, jam, wins
from check import called as note
from room import SR, secs

AT_ONCE = 2             # how many jobs at a time

def out(name): return os.path.join(HERE, name)
def write(name, x): ear.write(out(name + '.wav'), x)
def called(part, which): return f'{part[:-2]}-{which}b' if part.endswith(' b') else f"{part.replace(' ', '-')}-{which}"         # bass-40, bass-40b, lead-soft-60

# ---------------------------------------------------------------- one job at a time

def make_jam():
    kit, notes = jam.files()
    for part, files in kit.items():
        for i, x in enumerate(files): write(called(part, i), x)
    for part, files in notes.items():
        for k, x in files.items(): write(called(part, k), x)

def make_yes():
    for i in range(len(wins.YES)): write(f'yes-{i}', wins.yes(i))

JOBS = {'jam': make_jam, 'yes': make_yes, **{n: lambda n=n: write(n, wins.finish(wins.WINS[n]())) for n in wins.WINS}}
def do(name): t = time.time(); JOBS[name](); print(f'{name}, {time.time() - t:.0f} s', flush=True)

# ---------------------------------------------------------------- the papers

ONES = {        # what each of them is, with room for a number or a note in it
    'kick': 'a small felted kick drum. Each of the four is a different foot: this is number {}', 'hat': 'rice in a wooden matchbox, stroke number {}', 'tom': 'a small drum with a soft mallet, hit number {}',
    'snare': 'a small dead drum, tapped, hit number {}', 'snare soft': "the same drum tapped more softly, hit number {}. It's for anything quieter than soft_under in feel.json",
    'snap': "two fingers snapping, number {}. It's for wherever the code asks for clap",
    'bass': 'a gut double bass, plucked with a finger: {}', 'bass b': 'the same double bass and the other finger: {}', 'lead': 'a small electric piano: {}', 'lead soft': 'the same electric piano played quietly, with felt on its hammers: {}',
    'wood': 'a marimba: {}', 'wood soft': 'the same marimba played quietly, with a softer mallet: {}',
}
REST = {
    'home': "somebody's horse has won: the tune on desk bells, and a marimba galloping under it", 'podium': "somebody's won the quiz: a curtain of glass, the same tune on a desk bell and a marimba, and two chords from a much bigger film",
    'tune-done': 'everybody got the tune right: a desk bell for every light, each with a hand on it when the next one goes', 'call': 'the bugle call before a race, on desk bells. It lands on 0, 1 and 2 seconds, and ends as the gate opens, at 3',
}
def everything():
    """{file: what it is}, and nothing's in here that isn't in the app."""
    L = {called(part, i): ONES[part].format(i + 1) for part in jam.KIT for i in range(4)}
    L.update({called(part, k): ONES[part].format(note(k)) for part in jam.BAND for k in jam.NOTES[part.split()[0]]}); L.update(REST)
    L.update({f'yes-{i}': f"a small desk bell with a hand on it, {note(k)}, for the {who} person who got the question right" for i, (k, who) in enumerate(zip(wins.YES, 'first second third fourth fifth sixth seventh eighth'.split()))}); return L

def moments(name):
    """When things happen in one of the winning tunes (seconds into the file), for whatever has to light up or wait."""
    c = wins.WINS[name](); x = wins.finish(c); p = ear._blocks(x, 0.05, 0.01); lands = wins.moments(c, 'fingered')[-1]
    return dict(bells=[round(t, 2) for t in wins.moments(c)], lands=round(lands, 2), nearly_gone=round(float(np.nonzero(p > p.max() * 10 ** -2.5)[0][-1]) * 0.01 + 0.05, 2))

def papers():
    json.dump({f: dict(what=what) for f, what in everything().items()}, open(out('list.json'), 'w'), indent=1)
    text = json.dumps(feel.paper(wins={n: moments(n) for n in ('home', 'tune-done')}), indent=1)
    text = re.sub(r'\[\s+([^\[\]{}"]*?)\s+\]', lambda m: '[' + re.sub(r'\s+', ' ', m[1]) + ']', text); open(out('feel.json'), 'w').write(text + '\n')            # a row of numbers is one row

# ---------------------------------------------------------------- does it all add up?

def expected(name):
    """How it's measured, how loud it should be, and how near to that it has to be (dB)."""
    part = name.split('-')[0]
    if name in wins.WINS: return ear.loud, wins.CALL_LOUD if name == 'call' else wins.WIN_LOUD, 0.1
    if part == 'yes': return ear.loud, wins.YES_LOUD + wins.LOUDER * int(name[-1]), 0.1
    if part in ('kick', 'hat', 'tom', 'snare', 'snap'): return ear.loud, jam.SNAP_LOUD if part == 'snap' else jam.DRUM_LOUD, 0.4             # the four of them aren't meant to be quite as loud as each other
    return ear.loud, jam.NOTE_LOUD, 0.1

def wrong(name):
    """What's the matter with one file."""
    if not os.path.exists(out(name + '.wav')): return ["isn't there"]
    x = ear.read(out(name + '.wav')); m = np.abs(x).max(1); top = m.max(); measure, want, near = expected(name); says = []; starts = 1000 * np.argmax(m > top * 0.02) / SR
    if abs(measure(x) - want) > near: says.append(f'is {measure(x):.1f} LUFS and not {want}')
    if top > 0.95: says.append(f'peaks at {20 * np.log10(top):.1f} dB')
    if m[0] > 0.01 or m[-1] > 0.0005: says.append(f'clicks: {m[0]:.4f} at the start, {m[-1]:.5f} at the end')
    if m[-secs(0.05):].max() > top * 0.003: says.append('is cut off before it has finished')
    if starts > 3: says.append(f'starts late, at {starts:.1f} ms')
    return says

def check():
    files = list(everything()); bad = {f: wrong(f) for f in files}
    for n, tune in wins.WINS.items(): c = tune(); bad[f'{n}, the notes'] = c.problems + [f'{who} at {at} s' for at, who, *_ in c.rubs()] + [' '.join(o) for o in c.off()]
    bad['strays'] = [f for f in sorted(os.listdir(HERE)) if f.endswith('.wav') and f[:-4] not in files]
    for f, says in bad.items():
        if says: print(f'{f}:', ', and '.join(says))
    print(len(files), 'files,', sum(map(bool, bad.values())) or 'nothing', 'wrong'); return any(bad.values())

if __name__ == '__main__':
    want = sys.argv[1:]; unknown = [w for w in want if w not in JOBS and w != 'check']
    if unknown: sys.exit(f"There's nothing here called {' or '.join(unknown)}. You can ask for {', '.join(JOBS)}, or for check")
    jobs = [j for j in JOBS if j in want or not want]
    if jobs:
        with multiprocessing.get_context('fork').Pool(min(AT_ONCE, len(jobs))) as pool: pool.map(do, jobs, chunksize=1)
        papers()
    sys.exit(1 if check() else 0)
