"""Makes every one of the television's sounds, writes list.json, and then goes round checking.

    nice -n 10 /usr/bin/python3 make.py                all of them (about ten seconds)
    nice -n 10 /usr/bin/python3 make.py rail bells     only those scripts
    nice -n 10 /usr/bin/python3 make.py -check         makes nothing, only checks what's here

It never plays anything. Nothing's recorded and nothing's downloaded. It's all worked out from numbers, and it comes out the same every time.

bells.py  desk, damp               run_f.py, run_g.py  run, fast      quiz.py  tick, plate, right, wrong
rail.py   rail-soft, rail-hard     over.py             over           hall.py  come-in, goodbye
gate.py   count, gate              flash.py            flash          stand.py stand, roar

parts.py is what they're made of, and house.py is what's borrowed from next door. building.py is the room everything's in, and ear.py measures: they're everybody's."""
import glob, importlib, json, os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); os.chdir(HERE)
from parts import *
from ear import choice, read, write
import bells, gate, over, quiz, rail, run, stand

RUN = choice('run')                                        # which hooves go in: f is hard ground, g is ground that gives. It's a word in choices.json. The horses that pull up in over are always on g
SCRIPTS = 'bells rail run over gate flash stand quiz hall'.split()

# ---- what everything is: how loud it's to be, and one line about it

NTH, NOTE = ('first', 'second', 'third', 'fourth', 'fifth', 'sixth'), 'C D E G A C'.split()
LIST = {f'desk-{i}': (bells.LUFS, f'The {NTH[i]} brass desk bell from the left, {NOTE[i]}: the button, the ding, and the spring coming back.') for i in range(6)}
LIST.update({f'desk-{i}b': (bells.LUFS, f'The {NTH[i]} bell again, pressed a little differently, for when it\'s the same one twice running.') for i in range(6)})
LIST['damp'] = bells.DAMP_LUFS, "Two fingers on the rim of a ringing desk bell, because it was the wrong one. Bend it by -7 -5 -3 0 2 5 semitones and it's bell 0 1 2 3 4 5."
LIST.update({f'rail-{how}-{i}': (rail.LUFS[how] + more, f'Somebody drumming their hands on the wooden rail of a grandstand, {"softly" if how == "soft" else "hard"}. One of {len(rail.UNEVEN[how])}: never the same one twice running.') for how in rail.PLAYS for i, more in enumerate(rail.UNEVEN[how])})
LIST.update({f'count-{i}': (gate.COUNT_LUFS[i], f'The {NTH[i]} floodlight coming on over the starting gate{", heavier than the last" if i else ""}.') for i in range(3)})
LIST['gate'] = gate.GATE_LUFS, 'An electric bell rings, and 0.42 s later the first of six iron gates flies open, and then the others, one after another.'
LIST['stand'] = stand.STAND_LUFS, 'An old wooden grandstand at sunset with nobody in it: a breeze, timber that ticks and creaks, and a loose board. Eight seconds that go round and round, so it stays a wav.'
LIST['roar'] = stand.ROAR_LUFS, 'Their horse has won: everybody jumps up and runs at the television. Hands and feet on wood, a chair goes over, and no voices.'
LIST.update({f'over-{i}': (over.LUFS[i], f"The horses pulling up after a race. One of three. It starts 0.2333 s after the last fast, as loud as that was, and {who} the last you hear.") for i, who in enumerate(("the one who was in front is", "the second one's", "the last one home's"))})
LIST['flash'] = -19, 'An old press camera: the shutter, the pop of the bulb, the foil fizzing away, and two pings as the glass cools.'
LIST.update({f'tick-{i}': (quiz.TICK_LUFS, f'The clock on the wall: {"tock" if i else "tick"}.') for i in (0, 1)})
LIST.update({f'plate-{i}': (quiz.PLATE_LUFS, f'The {NTH[i]} enamel plate going up on its hook.') for i in range(4)})
LIST['right'] = quiz.RIGHT_LUFS, "You were right: the lamp's switch, and two notes of the house's glass going up. The switch is in it."
LIST['wrong'] = quiz.WRONG_LUFS, "Your enamel plate's hanging by one corner and swings on its hook, and at 0.3 s the owl looks up: huh? He's in it."
LIST['come-in'] = -24, 'Somebody comes in from the street: two steps outside, the handle, the bell over the door, a step, and the door shuts at 1.86 s.'
LIST['goodbye'] = -24, 'Somebody goes: the handle, the bell, a step, the door shuts at 0.92 s, and three steps go off down the street.'


# ---- making them

def make(asked):
    for s in asked or SCRIPTS:
        print(s)
        if s == 'run':
            for f in glob.glob('run-*.wav') + glob.glob('fast-*.wav'): os.remove(f)          # there are eight of the one and twelve of the other
            run.save(run.gallops(RUN)); continue
        for name, x in importlib.import_module(s).sounds(): write(name + '.wav', x)
    listed = {name: dict(what=what) for name, (_, what) in LIST.items()}; listed.update(run.about(RUN)); open('list.json', 'w').write(json.dumps(listed, indent=1, ensure_ascii=False) + '\n')


# ---- checking them

def check():
    """Everything's there and nothing else is, it's as loud as it should be, nothing's late, nothing clicks at either end, every tail finishes, and the loop joins up."""
    bad = []; say = lambda name, what: bad.append(f'{name}: {what}')
    def sound(f, hurry=True):
        x = read(f); m = np.abs(x).max(1); top = m.max(); late = np.argmax(m > .02 * top) / SR * 1000
        if top > .9: say(f, f'is over: {top:.2f}')
        if m[0] > .004 * top or m[-1] > .0005 * top: say(f, 'clicks at one of its ends')
        if m[-int(.05 * SR):].max() > .004 * top: say(f, 'stops short')
        if hurry and late > 3: say(f, f'starts late: {late:.1f} ms')
        return x
    def weigh(f, is_, want, give=.5):
        if abs(is_ - want) > give: say(f, f'is {is_:.1f} LUFS and not {want:.1f}')
    for name, more in (('run', 0), ('fast', run.NEARER)): weigh(name, loud(run.one_after_another([sound(f'{name}-{i}.wav', False) for i in range(run.script(RUN).FILES)])), run.LUFS + 2 + more)
    for name, (want, _) in LIST.items():
        if name == 'stand': continue
        weigh(name, loud(sound(name + '.wav')), want)
    x = read('stand.wav'); weigh('stand', whole(np.concatenate([x, x])), LIST['stand'][0])
    if len(x) != 8 * SR: say('stand', 'isn\'t eight seconds long')
    if np.abs(x[0] - x[-1]).max() > np.abs(np.diff(x, axis=0)).max(): say('stand', 'doesn\'t join up')
    listed = set(json.load(open('list.json'))); there = {f[:-4] for f in os.listdir('.') if f.endswith('.wav')}
    for name in sorted(listed ^ there): say(name, 'is in list.json and isn\'t here' if name in listed else 'is here and isn\'t in list.json')
    print(*bad, sep='\n', end='\n' if bad else ''); print(len(there), 'files,', f'{len(bad)} things wrong' if bad else 'nothing wrong'); return bad


if __name__ == '__main__':
    asked = sys.argv[1:]
    if asked != ['-check']: make(asked)
    sys.exit(1 if check() else 0)
