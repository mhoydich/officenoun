"""How a tune's written down, how the band reads it, and how one note in it is changed without anybody else noticing.

    c = Chart('frog', bpm=120, unit=2, bar=8, swing=0.62, chords='F6 | F6 | Bb7 | F6', glass='F G A C D')
    c.part('marimba', "F4' C5' - - D5' C5' - - | ...")
    c.mix(marimba=-2)

`unit` is how many steps there are in a beat, and `bar` is how many in a bar: it complains if a bar doesn't add up.
A word is a note and how it's played:   C5   C5*3 (three steps long)   C4+E4+G4 (a chord)   - (a rest)   -*4
and after it:   > harder   , softer   ' short   ~ left to ring, and longer than ever if it's a glass   o the mallet stays on it   t a roll   / spread upwards
{.5} in the middle of a line is how hard everything after it's played.

Say where the phrases begin (phrases=(1, 3, 5)) and it's played by people: it sets off a little slowly, moves on, waits at the end of the line, gets louder in the
middle, and nobody's hands are quite together. Without that it's played the way it was the first time round.

Once a tune's been chosen it's changed one note at a time:

    c.change('glass', 7, 5.4, out=True)          the glass note in bar 7, step 5.4, isn't played any more
    c.change('piano', 5, quieter=4)              whatever the piano does in bar 5, 4 dB quieter
    c.part('guitar', "-*4 E4*4", start=7)        a new note, in bar 7

Every note that isn't named sounds exactly as it did: the same dice, and as loud against its neighbours. `moved` is a list of everything that was changed.
rubs() and off() go through a tune note by note and look for clashes, and lamp() writes it down for the lamp.
"""
import math, re
import numpy as np
from scipy import signal
import check, ear, players
from check import FLATS, called
from room import Room, Stage, db, dice, fade, far_away, let_go, secs, up_to

# Who sits where: metres from the left wall, metres from the front. You're at 3.6, 1.1.
SEATS = dict(bass=(4.2, 2.9), guitar=(2.4, 2.3), pizz=(4.7, 2.6), piano=(2.6, 2.6), marimba=(4.6, 2.3), rosewood=(4.6, 2.3), bones=(4.9, 2.5), planks=(4.4, 2.2), vibes=(2.7, 2.9), reed=(2.2, 2.6), thumb=(3.2, 1.9),
             kalimba=(3.2, 1.9), comb=(3.9, 1.8), glass=(3.5, 2.2), bell=(4.0, 2.2))
# How long a note goes on: 'held' for as long as it's written, or 'rings' until it's done
HELD = dict(bass='held', guitar='rings', pizz='held', piano='held', marimba='rings', rosewood='rings', bones='rings', planks='rings', vibes='held', reed='held', thumb='rings', kalimba='rings', comb='rings', glass='rings', bell='rings')
# A marimba's two metres long, so its low notes come from one side and its high ones from the other: this far each side of whoever's playing it (m)
WIDE = dict(marimba=0.60, rosewood=0.60, vibes=0.50, bones=0.45, planks=0.45, piano=0.45, thumb=0.10, kalimba=0.10, comb=0.08, guitar=0.10)
RINGS = dict(glass=1.9)                 # the museum's glass is as long as it's told to be, and this is what it's always been told. Anything else that rings is left alone
LAST_GLASS = 2.3                        # and this is what it's told when it's got the last word, so that it's gone just as the lamp goes out
# How far ahead of the beat each of them sits (ms). Nobody's late. The marimba can't wait.
EARLY = dict(bass=2, piano=0, marimba=9, rosewood=6, planks=6, thumb=3, kalimba=3, comb=0, bones=4, vibes=1, guitar=3, pizz=3, glass=5, reed=1, bell=0)
ROOMS = {'close': dict(rt=0.85, wet=0.30, near=0.34, seed=7), 'wide': dict(rt=1.5, wet=0.42, near=0.30, seed=9, size=(9.5, 7.5, 3.6), ears=(4.7, 1.3, 1.25))}
HOW_NOW = dict(sing='rings longer', dull='rounder', button='without the click of its button')      # what a change is called in the list of them
NEW = 1000                              # a note that wasn't there when the tune was chosen gets its dice from here up
FOOT = 2.4                              # when a tune's over the foot comes up slowly, and this is how long the last chord takes to go (seconds, for 60 dB)
_rooms = {}
def the_room(name):
    if name not in _rooms: _rooms[name] = Room(**ROOMS[name])
    return _rooms[name]

WORD = re.compile(r"^(?P<what>-|\d+|[A-G][#b]?-?\d(?:\+[A-G][#b]?-?\d)*)(?P<how>[>,'~ot/]*)(?:\*(?P<dur>[\d.]+))?(?P<more>[>,'~ot/]*)$")
def key_of(name): m = re.match(r'([A-G][#b]?)(-?\d)$', name); return FLATS[m[1]] + 12 * (int(m[2]) + 1)


_evens = {}
def even(who, key, seat, room, how):
    """How much to turn this note up or down so that it's as loud as its neighbours by the time it reaches you. A room likes some notes better than others,
    and so does a piano. Anybody who can play listens, and leans a bit less on the ones that shout."""
    q = (who, key, seat, room, tuple(sorted(how.items())))
    if q not in _evens:
        x = players.PLAYERS[who](key, 0.9, 0.6, dice('even', who, key), **how); ir = the_room(room).seat(*seat)
        if who in players.BOXES: x = signal.oaconvolve(x, players.BOXES[who])
        y = np.stack([signal.oaconvolve(x, ir[:, e]) for e in (0, 1)], 1); y = np.concatenate([y, np.zeros((max(0, secs(0.6) - len(y)), 2))])
        _evens[q] = players.LEVEL - players.LEANS * (key - 60) - ear.loud(y)
    return _evens[q]


class Chart:
    def __init__(self, name, bpm, unit=2, bar=8, swing=0.5, chords='', glass='', room='close', start=0.10, stretch=(), pauses=None, loose=3.0, loud=-19.0, long=22.0, about='', phrases=(), sway=0.055, swell=0.10):
        """stretch: [(bar, times as slow)], a straight line in between. pauses: {(bar, step): seconds} before that step.
        phrases: the bars where a phrase begins, and last of all the one where the tune comes to rest. sway: how much each of them pushes on and holds back. swell: how much louder its middle is."""
        self.name, self.bpm, self.unit, self.bar, self.swing, self.room, self.start, self.loose, self.loud, self.long, self.about = name, bpm, unit, bar, swing, room, start, loose, loud, long, about
        self.parts, self.events, self.problems, self.on_purpose, self.moved = [], [], [], [], []; self.levels = {}; self.seats = dict(SEATS); self.glass_names = glass.split(); self.before = None
        self.stretch = [(0, 1.0)] + [((b - 1) * bar, s) for b, s in stretch]; self.pauses = sorted(((b - 1) * bar + s, t) for (b, s), t in (pauses or {}).items())
        fine = 24; many = 4000; at = np.arange(many) / fine; self._fine = fine; self.silent = set(); self.slow = 0.0
        self.phrases = [(b - 1) * bar for b in phrases]; self.swell = swell
        slow = np.interp(at, *zip(*self.stretch)) if len(self.stretch) > 1 else np.ones(many)
        for a, b in zip(self.phrases, self.phrases[1:]):
            q = (at - a) / (b - a); slow = slow * np.where((q >= 0) & (q < 1), 1 + sway * (6.4 * (q - 0.42) ** 2 - 0.55), 1)
        self._clock = np.r_[0, np.cumsum(slow / fine)] * 60 / bpm / unit
        self.chords = []; p = 0.0
        for b in [b for b in chords.split('|') if b.strip()]:
            names = b.split(); full = 0.0
            for n in names:
                n, _, d = n.partition(':'); d = float(d) if d else bar / len(names); self.chords.append((p + full, p + full + d, n)); full += d
            if abs(full - bar) > 1e-6: self.problems.append(f'chords in bar {int(p / bar) + 1} add up to {full}')
            p += bar

    # ---- when
    def when(self, p):
        """Steps from the beginning, in seconds."""
        if self.unit in (2, 4) and self.swing != 0.5:
            two, part = divmod(p, 2.0); part /= 2; part = part * 2 * self.swing if part < 0.5 else self.swing + (part - 0.5) * 2 * (1 - self.swing); p = (two + part) * 2
        t = np.interp(p, np.arange(len(self._clock)) / self._fine, self._clock)
        return self.start + float(t) + sum(s for q, s in self.pauses if p >= q - 1e-6)

    def _read(self, text, who, first=1):
        p = (first - 1.0) * self.bar; hard = 0.62
        for i, b in enumerate(text.split('|')):
            words = b.split()
            if not words: continue
            began = p
            for w in words:
                if w.startswith('{'): hard = float(w.strip('{}')); continue
                m = WORD.match(w)
                if not m: raise ValueError(f'{self.name}, {who}, bar {i + first}: what is {w}?')
                d = float(m['dur'] or 1); marks = m['how'] + m['more']
                if m['what'] != '-': yield p, d, m['what'], marks, float(np.clip(hard + 0.19 * marks.count('>') - 0.17 * marks.count(','), 0.10, 1.0))
                p += d
            if abs(p - began - self.bar) > 1e-6: self.problems.append(f'{who}, bar {int(began / self.bar) + 1}: {p - began:g} steps and not {self.bar}')

    def lift(self, p):
        """How much louder than it's written: the middle of a phrase is where it's going."""
        for a, b in zip(self.phrases, self.phrases[1:]):
            if a - 1e-6 <= p < b - 1e-6: return 1 + self.swell * (1 - 1.7 * ((p - a) / (b - a) * 2 - 1) ** 2)
        return 1.0

    # ---- who
    def _name(self, who):
        have = [p for p in self.parts if p == who or re.match(re.escape(who) + r' \d+$', p)]; return who if not have else f'{who} {len(have) + 1}'

    def part(self, who, text, seat=None, ring=None, lamp=1.0, spread=0.022, bus=None, legato=0.97, pedal=False, start=1, turn=None, **how):
        """Somebody's line, from the bar called `start`. lamp: how much the lamp notices it. The second marimba's called "marimba 2", unless you say `bus`. With the pedal down everything rings until the chord changes.
        `turn` is whose go it is with the dice. It's only ever said where somebody who used to sit in between has left."""
        bus = bus or self._name(who); self.seats[bus] = seat or self.seats.get(bus) or self.seats[who]; r = dice(self.name, who, bus, len(self.parts) if turn is None else turn); ring = ring or HELD[who]; lead = EARLY[who] / 1000
        if self.before is None or bus not in self.parts: self.parts.append(bus)
        people = bool(self.phrases); drift = 0.0; new = len(self.events)
        for p, d, what, marks, hard in list(self._read(text, bus, start)):
            at = self.when(p); to = self.when(p + d); keys = [key_of(n) for n in what.split('+')]
            if people:
                # nobody's a clock: each of them wanders off by a few thousandths and comes back, and what's loud comes a little early
                hard = float(np.clip(hard * self.lift(p), 0.08, 1)); drift = 0.7 * drift + r.normal(0, self.loose / 1000 * 0.7); at += -lead + float(np.clip(drift + r.normal(0, self.loose / 1000 * 0.5), -0.026, 0.022)) - 0.014 * (hard - 0.45)
            else: at += -lead + float(np.clip(r.normal(0, self.loose / 1000), -0.009, 0.006))
            if 't' in marks: self._roll(bus, who, keys, at, to, hard, lamp, r, how); continue
            keys = sorted(keys); step = spread if '/' in marks else r.uniform(0.005, 0.014) if people else 0.0035
            for i, k in enumerate(keys):
                long = RINGS.get(who, 9.0) if ('~' in marks or (ring == 'rings' and "'" not in marks)) else min((to - at) * legato, RINGS.get(who, 99))
                if pedal: long = max([self.when(b) - at - i * step for a, b, _ in self.chords if a - 1e-6 <= p < b - 1e-6] or [to - at]) - 0.02
                if "'" in marks: long = max(0.07, min(0.17, (to - at) * 0.45))
                if '~' in marks and who == 'glass': long = LAST_GLASS
                extra = dict({k: v for k, v in how.items() if k != 'gap'}, **({'dead': True} if 'o' in marks and who in ('marimba', 'rosewood', 'planks') else {}))
                if 'o' in marks and who not in ('marimba', 'rosewood', 'planks'): long = 0.05
                h = float(np.clip(hard * r.uniform(0.95, 1.05) * (1 if i == len(keys) - 1 or len(keys) == 1 else 0.88), 0.08, 1))
                self.events.append(dict(at=max(0, at + i * step), who=who, bus=bus, key=k, long=long, hard=h, how=extra, lamp=lamp, step=p, dur=d, main=i == len(keys) - 1, held=(pedal or ring == 'held') and who != 'glass'))
        if self.before is not None:
            for n, e in enumerate(self.events[new:]): e['luck'] = (NEW + new + n, bus, e['key']); self._say(e, f'new, on the {who}')
        return self

    def _roll(self, bus, who, keys, at, to, hard, lamp, r, how):
        how = dict(how); gap = how.pop('gap', 0.082); many = max(3, int((to - at) / gap)); times = at + np.arange(many) * (to - at) / many + r.normal(0, 0.005, many)
        for i, t in enumerate(times):
            k = keys[i % len(keys)] if len(keys) > 1 else keys[0]; shape = 0.50 + 0.36 * math.sin(math.pi * (i + 0.5) / many)
            self.events.append(dict(at=max(0, t), who=who, bus=bus, key=k, long=RINGS.get(who, 9.0) if HELD[who] == 'rings' else gap * 1.2, hard=float(np.clip(hard * shape * r.uniform(0.85, 1.05), 0.08, 1)), how=how, lamp=lamp * 0.25 if i else lamp, step=None, dur=0, main=i == 0))

    def gone(self, name, text):
        """Somebody who used to play here and doesn't any more. Nobody hears him, but he's still counted: a note's dice depend on how many came before it, and everybody else is to sound exactly as they did when they were chosen."""
        r = dice(self.name, name, len(self.parts)); self.parts.append(name); self.silent.add(name)
        for p, d, what, marks, hard in self._read(text, name):
            at = self.when(p) + float(np.clip(r.normal(0, self.loose / 1000), -0.008, 0.006)); r.uniform(0.94, 1.06)
            self.events.append(dict(at=max(0, at), who=name, bus=name, key=None, step=p))
        return self

    def mix(self, **loud):
        """How loud everybody is against the whole tune while they're playing, in dB. A name with a gap in it has an underscore: marimba_2."""
        self.levels.update({k.replace('_', ' '): v for k, v in loud.items()}); return self

    def give(self, bus, who, rings=False, **how):
        """Somebody's whole line, played by somebody else. Not a note of it changes. `rings`: whatever they let go of, this one leaves to ring."""
        for e in self.events + (self.before or []):
            if e['bus'] != bus: continue
            e['who'], e['how'] = who, dict(how); e['long'] = RINGS.get(who, 9.0) if rings else min(e['long'], RINGS.get(who, 99))
            if HELD[who] == 'held' and e['long'] > 5:                       # a piano's got to let go when the chord changes. A guitar doesn't bother
                e['long'] = max([self.when(b) - e['at'] for a, b, _ in self.chords if e['step'] is not None and a - 1e-6 <= e['step'] < b - 1e-6] or [0.5])
        if self.before is not None: self.moved.append((0.0, f'the {bus}: every note, on the {who}'))
        return self

    # ---- changing it once it's been chosen
    def chosen(self):
        """This is the one that was chosen. Whatever happens to it from now on is a change, and how loud everybody is stays the way it was."""
        if self.before is None:
            for n, e in enumerate(sorted(self.events, key=lambda e: e['at'])): e['luck'] = (n, e['bus'], e['key'])
            self.before = [dict(e, last=self._last(e)) for e in self.events]
        return self

    def _say(self, e, what): self.moved.append((max(0.0, e['at'] - self.first()), f"{e['bus']} {called(e['key'])}: {what}"))

    def change(self, bus, bar=None, step=None, note=None, out=False, quieter=0.0, down=0, later=0.0, long=None, to=None, **played):
        """One note, or a few: whose it is, which bar, which step and which note. Leave any of them out and it's all of them.
        out: it isn't played. quieter: dB. down: semitones. later: seconds. long: how long until it's let go (s). to=('guitar', 'new name'): somebody else plays it.
        Anything else is for whoever's playing."""
        self.chosen(); bars = (bar,) if isinstance(bar, int) else bar; steps = (step,) if isinstance(step, (int, float)) else step; keys = note and [key_of(n) for n in note.split()]
        mine = [e for e in self.events if e['bus'] == bus and (bars is None or e['step'] is not None and int(e['step'] // self.bar) + 1 in bars) and (steps is None or e['step'] is not None and any(abs(e['step'] % self.bar - s) < 0.01 for s in steps)) and (not keys or e['key'] in keys)]
        if not mine: raise ValueError(f"{self.name}: the {bus} hasn't got a note like that in bar {bar}, step {step}")
        for e in mine:
            say = []
            if out: self._say(e, 'out'); self.events.remove(e); continue
            if quieter: e['quieter'] = e.get('quieter', 0.0) + quieter; say.append(f"{abs(quieter):g} dB {'quieter' if quieter > 0 else 'louder'}")
            if later: say.append(f"{abs(later):.2f} s {'later' if later > 0 else 'sooner'}")
            if long is not None: say.append(f'let go after {long:.1f} s'); e['long'] = long
            if played: say += [HOW_NOW[k] for k in played if not to]; e['played'] = dict(e.get('played', {}), **played)
            if to: say.append(f'on the {to[0]}' if to[0] != e['who'] else f'in with {to[1]}')
            if down: say.append(f"{'down' if down > 0 else 'up'} to {called(e['key'] - down)}")
            if e['luck'][0] < NEW: self._say(e, ', '.join(say))
            e['key'] -= down; e['at'] += later
            if to:
                e['who'], e['bus'], e['how'] = to[0], to[1], {}; e['long'] = RINGS.get(to[0], 9.0) if HELD[to[0]] == 'rings' and long is None else e['long']; self.seats.setdefault(to[1], self.seats[to[0]])
                if to[1] not in self.parts: self.parts.append(to[1])
        return self

    def wait(self, bar, step, more):
        """From here on everything comes this many seconds later, or sooner. What was ringing when it got here rings until then."""
        self.chosen(); p = (bar - 1) * self.bar + step; turn = self.when(p)
        for e in self.events:
            if e['step'] is not None and e['step'] >= p - 1e-6: e['at'] += more
            elif e.get('held') and e['at'] + e['long'] > turn - 0.12: e['long'] += more
        self.pauses = sorted(self.pauses + [(p, more)]); self.moved.append((turn - self.first(), f"everything after this, {abs(more):.2f} s {'later' if more > 0 else 'sooner'}")); return self

    # ---- the noise it makes
    def _note(self, e):
        r = dice(self.name, *e['luck']); w = e['who']; last = e['last'] if 'last' in e else self._last(e)
        x = players.PLAYERS[w](e['key'], e['long'] + (2.0 if last else 0), e['hard'], r, **dict(e['how'], **e.get('played', {}))) * db(even(w, e['key'], self.seats[e['bus']], self.room, {k: v for k, v in e['how'].items() if k != 'dead'}) - e.get('quieter', 0.0))
        return let_go(x, e['long'], FOOT) if last else x

    def _last(self, e):
        """Is it still being held when the tune's over?"""
        return bool(self.phrases and self.chords) and bool(e.get('held')) and e['long'] < 6 and e['at'] + e['long'] > self.when(self.chords[-1][1]) - 0.5

    def _again(self, events):
        """When each note has to stop because the same person needs what it's on. It's the same bar or the same glass, or it's the next fret on the same string.
        Two of the same note on top of each other can cancel, and two neighbours rub."""
        last, out = {}, {}
        for e in sorted(events, key=lambda e: e['at']):
            if e['key'] is None or not self.phrases: continue
            near = 2 if e['who'] == 'guitar' and e['at'] - last.get((e['bus'], 'any'), -9) > 0.1 else 0            # a chord's on all its strings at once
            for k in range(e['key'] - near, e['key'] + near + 1):
                old = last.get((e['bus'], k))
                if old is not None and id(old) not in out: out[id(old)] = e['at']
            last[e['bus'], e['key']] = e; last[e['bus'], 'any'] = e['at']
        return out

    def _heard(self, events):
        """Every note that's heard, and when it's got to stop, by its place in the dice."""
        again = self._again(events); return {e['luck']: (e, again.get(id(e))) for e in sorted(events, key=lambda e: e['at']) if e['bus'] not in self.silent}

    def play(self):
        """Everybody in their chairs. How loud each of them is was settled when the tune was chosen, so what's changed since is worked out by itself and goes on top."""
        if self.before is None: self.chosen()
        was, now = self._heard(self.before), self._heard(self.events); same = {q for q in was if q in now and now[q][1] == was[q][1] and {k: v for k, v in was[q][0].items() if k != 'last'} == now[q][0]}
        who = {e['bus']: e['who'] for heard in (was, now) for e, _ in heard.values()}; names = [b for b in dict.fromkeys(self.parts) if b not in self.silent and b in who]
        chairs = {b + end: (self.seats[b][0] + side * WIDE.get(who[b], 0),) + tuple(self.seats[b][1:]) for b in names for end, side in ((' <', -1), (' >', 1))}
        stages = [Stage(self.long + 0.5, the_room(self.room), chairs) for _ in (0, 1)]
        def put(stage, e, stop, much=1.0):
            x = self._note(e); x = x if stop is None else let_go(x, stop - e['at'] + 0.004, 0.12)
            at = e['at'] - (players.BELL_BUTTON if e['who'] == 'bell' else 0); high = float(np.clip((e['key'] - 71) / 20, -1, 1)) if WIDE.get(who[e['bus']]) else -1
            stage.put(e['bus'] + ' <', x, at, (0.5 - 0.5 * high) * much)
            if high > -1: stage.put(e['bus'] + ' >', x, at, (0.5 + 0.5 * high) * much)
        for e, stop in was.values(): put(stages[0], e, stop)
        for heard, much in ((was, -1.0), (now, 1.0)):
            for q, (e, stop) in heard.items():
                if q not in same: put(stages[1], e, stop, much)
        for stage in stages:
            for b in names:
                if who[b] in players.BOXES: stage.through(b + ' <', players.BOXES[who[b]]); stage.through(b + ' >', players.BOXES[who[b]])
        out = np.zeros((stages[0].n, 2))
        for b in names:
            x, y = (stage.mix((b + ' <', b + ' >')) for stage in stages); up = db(self.loud + self.levels.get(b, -6.0) - ear.whole(x if np.any(x) else y)); out += x * up
            if np.any(y): out += y * up
            if b not in self.levels: self.problems.append(f'nobody said how loud the {b} is')
        return out

    def first(self):
        """Where the file starts: two thousandths of a second before you can hear the first note. A plucked string and a soft bass take a moment to speak, so done() looks."""
        return max(0.0, min(e['at'] for e in self.events if e['bus'] not in self.silent) - 0.002) + self.slow

    def done(self):
        """The file: the band in its hall, the rest of the building behind it, starting on the first note, and as long and as loud as it should be."""
        x = self.play(); x = x + far_away(x); self.slow = 0.0; self.slow = max(0.0, ear._start(x[secs(self.first()):]) - 0.002)
        a = secs(self.first()); x = x[a:a + secs(self.long)]
        x = up_to(x, self.loud, ear.whole, knee=0.6); return fade(x, 0.0015, 0.6)

    # ---- the detective work
    def meant(self, *what):
        """Notes, or pairs of notes, that rub on purpose."""
        self.on_purpose += what; return self

    def sounding(self, down=20.0):
        """(starts, stops, key, how hard, who): it stops when it's `down` dB quieter than it was, or when it's damped."""
        out = []; again = self._again(self.events)
        for e in self.events:
            if e['key'] is None or e['bus'] in self.silent: continue
            k, how = e['key'], dict(e['how'], **e.get('played', {})); t60 = dict(bass=2.4, guitar=3.2, pizz=0.7, piano=5.0 * 2 ** ((60 - k) / 14), marimba=1.02 * 2 ** ((60 - k) / 15.5), rosewood=2.3 * 2 ** ((60 - k) / 20), bones=0.46 * 2 ** ((72 - k) / 19), planks=1.35 * 2 ** ((60 - k) / 19), vibes=7 * 2 ** ((60 - k) / 22), reed=60 / (8.5 * 2 ** ((k - 60) / 14)),
                                     thumb=1.5 * 2 ** ((67 - k) / 24), kalimba=2.2 * 2 ** ((67 - k) / 22), comb=2.1 * 2 ** ((76 - k) / 20), glass=4.5, bell=2.4)[e['who']] * how.get('sing', 1)
            if how.get('dead'): t60 = 0.15
            out.append((e['at'], min(e['at'] + min(e['long'] + 0.05, t60 * down / 60), again.get(id(e), 1e9) + 0.05), k, e['hard'] * db(-e.get('quieter', 0)), e['bus']))
        return out

    def rubs(self, least=0.16): return [r for r in check.rubs(self.sounding(), least) if not any(set(m.split()) <= set(r[1].split()) for m in self.on_purpose)]

    def off(self, longest=1.01):
        """Notes that aren't in the chord they're over, and that last, or land on a beat."""
        out = []
        for e in self.events:
            if e['key'] is None or e['step'] is None or e['bus'] in self.silent: continue
            now = [n for a, b, n in self.chords if a - 1e-6 <= e['step'] < b - 1e-6]
            if not now: continue
            if e['key'] % 12 not in check.chord(now[0]) and (e['dur'] > longest or e['step'] % self.unit == 0) and called(e['key']) not in self.on_purpose: out.append((f"bar {int(e['step'] // self.bar) + 1} step {e['step'] % self.bar:g}", f"{e['bus']} {called(e['key'])} over {now[0]}"))
        return out

    def glass(self):
        """The museum's glass notes that go with it."""
        want = {FLATS[n] for n in self.glass_names}; return [k for k in range(72, 92) if k % 12 in want and k not in (78, 90)]

    def lamp(self):
        """[when, how strong, which key, which side]. The lamp gets brighter with each one and dims in between, so a busy tune gets smaller ones."""
        rows = []; first = self.first()
        for e in sorted(self.events, key=lambda e: e['at']):
            if e['bus'] in self.silent or not e['lamp'] or not e['main']: continue
            x = self.seats[e['bus']][0]; rows.append([max(0.0, e['at'] - first), e['hard'] * e['lamp'] * db(-e.get('quieter', 0.0)), e['key'], (x - 3.6) / 2.4])
        t = np.arange(0, self.long, 0.01); top = 0
        for side in (lambda k: k < 75, lambda k: k >= 75):
            y = np.zeros(len(t))
            for at, s, k, _ in rows:
                if side(k): age = t - at; y += np.where(age > 0, np.minimum(1, age / 0.045) * np.exp(-2.4 * np.maximum(age, 0)) * s, 0)
            top = max(top, y.max())
        g = min(1.25, 1.08 / top)
        return [[round(a, 3), round(float(np.clip(s * g, 0.05, 0.98)), 2), int(k), round(float(np.clip(p, -1, 1)), 2)] for a, s, k, p in rows]
