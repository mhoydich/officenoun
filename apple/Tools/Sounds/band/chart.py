"""How a tune's written down, and how the band reads it.

    c = Chart('home-d', bpm=126, unit=3, bar=6, chords='F:3 F/A:3 | Bb', people=True)
    c.part('marimba', "F4 G4 A4 C5*2 D5 | F5>*3 -*3")
    c.prop('kick', "{.6} 1 -*5 | 1 -*5", seat=(0, 2.1))
    c.mix(marimba=-5, kick=-9)
    x = c.play()

`unit` is how many steps there are in a beat, and `bar` is how many in a bar: it complains if a bar doesn't add up.
A word is a note and how it's played:   C5   C5*3 (three steps long)   C4+E4+G4 (a chord)   - (a rest)   -*4
and after it:   > harder   , softer   ' short   ~ left to ring   t a roll   / spread upwards   \\ spread downwards
{.5} in the middle of a line is how hard everything after it's played. In a prop's line a word is a number: which one of them it is.

Then rubs() and off() go through it note by note.
"""
import math, re
import numpy as np
from scipy import signal
import check, ear, feel, players, pockets
from check import FLATS, called
from room import Room, Stage, db, dice, secs

# Who sits where: metres to your right (under nought is to your left), and metres in front of you
SEATS = dict(bass=(0.6, 1.8), fingered=(0.6, 1.8), piano=(-1.0, 1.5), marimba=(1.0, 1.2), vibes=(-0.9, 1.8), glass=(-0.1, 1.1), bell=(0.4, 1.1), bell2=(-0.6, 1.1))
# How long a note goes on: 'held' for as long as it's written, or 'rings' until it's done
HELD = dict(bell2='rings', bass='held', fingered='held', piano='held', marimba='rings', vibes='held', glass='rings', bell='rings')
# A marimba's two metres long, so its low notes come from one side and its high ones from the other: this far each side of whoever's playing it (m)
WIDE = dict(marimba=0.60, vibes=0.50, piano=0.45)
RINGS = dict(glass=1.9)                 # the museum's glass is as long as it's told to be, and this is what it's always been told. Anything else that rings is left alone
# How far ahead of the beat each of them sits (ms). Nobody's late. The marimba can't wait.
EARLY = dict(bell2=0, bass=2, fingered=-2, piano=0, marimba=9, vibes=1, glass=5, bell=0)
_room = []
def the_room():
    if not _room: _room.append(Room())
    return _room[0]

WORD = re.compile(r"^(?P<what>-|\d+|[A-G][#b]?-?\d(?:\+[A-G][#b]?-?\d)*)(?P<how>[>,'~t/\\]*)(?:\*(?P<dur>[\d.]+))?(?P<more>[>,'~t/\\]*)$")
def key_of(name): m = re.match(r'([A-G][#b]?)(-?\d)$', name); return FLATS[m[1]] + 12 * (int(m[2]) + 1)


_evens = {}
def even(who, key, seat, how):
    """How much to turn this note up or down so that it's as loud as its neighbours by the time it reaches you. A room likes some notes better than others, and so does a piano.
    Anybody who can play listens, and leans a bit less on the ones that shout."""
    q = (who, key, seat, tuple(sorted(how.items())))
    if q not in _evens:
        x = players.PLAYERS[who](key, 0.9, 0.6, dice('even', who, key), **how); ir = the_room().seat(*seat)
        if who in players.BOXES: x = signal.oaconvolve(x, players.BOXES[who])
        y = np.stack([signal.oaconvolve(x, ir[:, e]) for e in (0, 1)], 1); y = np.concatenate([y, np.zeros((max(0, secs(0.6) - len(y)), 2))])
        _evens[q] = players.LEVEL - players.LEANS * (key - 60) - ear.loud(y)
    return _evens[q]


class Chart:
    def __init__(self, name, bpm, unit=2, bar=8, chords='', start=0.10, stretch=(), pauses=None, loose=3.0, loud=-19.0, long=22.0, rings_on=0.0, people=False):
        """stretch: [(bar, times as slow)], a straight line in between. pauses: {(bar, step): seconds} before that step. loose: how untidy they are (ms).
        long: how much of it is measured, to say how loud everybody is (s), and rings_on: how much longer than that the last note's allowed to go on for.
        people: they lean on it. Loud notes come early and quiet ones late, everybody drifts, and a chord's fingers don't all land at once. Without it there's only a bit of dice, which is how the ones from last time were played."""
        self.name, self.bpm, self.unit, self.bar, self.start, self.loose, self.loud, self.long, self.rings_on, self.people = name, bpm, unit, bar, start, loose, loud, long, rings_on, people
        self.parts, self.events, self.problems, self.on_purpose = [], [], [], []; self.levels = {}; self.seats = dict(SEATS)
        self.stretch = [(0, 1.0)] + [((b - 1) * bar, s) for b, s in stretch]; self.pauses = sorted(((b - 1) * bar + s, t) for (b, s), t in (pauses or {}).items())
        fine = 24; many = 4000; at = np.arange(many) / fine; self._fine = fine
        slow = np.interp(at, *zip(*self.stretch)) if len(self.stretch) > 1 else np.ones(many)
        self._clock = np.r_[0, np.cumsum(slow / fine)] * 60 / bpm / unit
        self.chords = []; p = 0.0
        for b in [b for b in chords.split('|') if b.strip()]:
            names = b.split(); full = 0.0
            for n in names: n, _, d = n.partition(':'); d = float(d) if d else bar / len(names); self.chords.append((p + full, p + full + d, n)); full += d
            if abs(full - bar) > 1e-6: self.problems.append(f'chords in bar {int(p / bar) + 1} add up to {full}')
            p += bar

    # ---- when
    def when(self, p):
        """Steps from the beginning, in seconds."""
        return self.start + float(np.interp(p, np.arange(len(self._clock)) / self._fine, self._clock)) + sum(s for q, s in self.pauses if p >= q - 1e-6)

    def _lean(self, bus):
        """Where this player's drifted to by each step (s)."""
        return feel.wander(dice(self.name, 'drift', bus)) * 0.0038 if self.people else None

    def _off(self, drift, p, hard, r):
        """How late this one note is (s)."""
        if drift is None: return None
        return float(np.interp(p % len(drift), np.arange(len(drift)), drift)) + 0.014 * (0.72 - hard) + r.normal(0, 0.0012)

    def _read(self, text, who):
        p = 0.0; hard = 0.62
        for i, b in enumerate(text.split('|')):
            words = b.split()
            if not words: continue
            began = p
            for w in words:
                if w.startswith('{'): hard = float(w.strip('{}')); continue
                m = WORD.match(w)
                if not m: raise ValueError(f'{self.name}, {who}, bar {i + 1}: what is {w}?')
                d = float(m['dur'] or 1); marks = m['how'] + m['more']
                if m['what'] != '-': yield p, d, m['what'], marks, float(np.clip(hard + 0.19 * marks.count('>') - 0.17 * marks.count(','), 0.10, 1.0))
                p += d
            if abs(p - began - self.bar) > 1e-6: self.problems.append(f'{who}, bar {int(began / self.bar) + 1}: {p - began:g} steps and not {self.bar}')

    # ---- who
    def _name(self, who):
        have = [p for p in self.parts if p == who or re.match(re.escape(who) + r' \d+$', p)]; return who if not have else f'{who} {len(have) + 1}'

    def part(self, who, text, seat=None, ring=None, early=None, spread=0.022, bus=None, legato=0.97, **how):
        """Somebody's line. The second marimba's called "marimba 2", unless you say `bus`."""
        bus = bus or self._name(who); self.seats[bus] = seat or self.seats.get(bus) or self.seats[who]; r = dice(self.name, who, bus, len(self.parts)); ring = ring or HELD[who]; lead = (EARLY.get(who, 0) if early is None else early) / 1000
        self.parts.append(bus); drift = self._lean(bus)
        for p, d, what, marks, hard in list(self._read(text, bus)):
            at = self.when(p); to = self.when(p + d); keys = [key_of(n) for n in what.split('+')]; off = self._off(drift, p, hard, r)
            at += -lead + (float(np.clip(r.normal(0, self.loose / 1000), -0.009, 0.006)) if off is None else off)
            if 't' in marks: self._roll(bus, who, keys, at, to, hard, r, how); continue
            keys = sorted(keys, reverse='\\' in marks); step = spread if ('/' in marks or '\\' in marks) else 0.0035 if off is None else r.uniform(0.006, 0.013)
            for i, k in enumerate(keys):
                long = RINGS.get(who, 9.0) if ('~' in marks or (ring == 'rings' and "'" not in marks)) else min((to - at) * legato, RINGS.get(who, 99))
                if "'" in marks: long = max(0.07, min(0.17, (to - at) * 0.45))
                h = float(np.clip(hard * r.uniform(0.95, 1.05) * (1 if i == len(keys) - 1 or len(keys) == 1 else 0.88), 0.08, 1))
                self.events.append(dict(at=max(0, at + i * step), who=who, bus=bus, key=k, long=long, hard=h, how=how, step=p, dur=d))
        return self

    def _roll(self, bus, who, keys, at, to, hard, r, how):
        gap = 0.082; many = max(3, int((to - at) / gap)); times = at + np.arange(many) * (to - at) / many + r.normal(0, 0.005, many)
        for i, t in enumerate(times):
            k = keys[i % len(keys)] if len(keys) > 1 else keys[0]; shape = 0.50 + 0.36 * math.sin(math.pi * (i + 0.5) / many)
            self.events.append(dict(at=max(0, t), who=who, bus=bus, key=k, long=RINGS.get(who, 9.0) if HELD[who] == 'rings' else gap * 1.2, hard=float(np.clip(hard * shape * r.uniform(0.85, 1.05), 0.08, 1)), how=how, step=None, dur=0))

    def prop(self, name, text, seat=(0.0, 1.1), early=0.0, bus=None):
        """Something out of somebody's pocket. A word's number goes in as `which`."""
        bus = bus or self._name(name); self.seats[bus] = seat; r = dice(self.name, name, len(self.parts)); self.parts.append(bus); drift = self._lean(bus)
        for p, d, what, marks, hard in self._read(text, bus):
            at = self.when(p); to = self.when(p + d); off = self._off(drift, p, hard, r); at += -early / 1000 + (float(np.clip(r.normal(0, self.loose / 1000), -0.008, 0.006)) if off is None else off)
            self.events.append(dict(at=max(0, at), who='#' + name, bus=bus, key=None, long=to - at, hard=float(np.clip(hard * r.uniform(0.94, 1.06), 0.08, 1)), how=dict(which=int(what)), step=p, dur=d))
        return self

    def mix(self, **loud):
        """How loud everybody is against the whole tune while they're playing, in dB. A second one's name has an underscore: marimba_2."""
        self.levels.update({k.replace('_', ' '): v for k, v in loud.items()}); return self

    # ---- the noise it makes
    def play(self):
        room = the_room(); ears = room.ears; names = list(dict.fromkeys(self.parts)); who_is = {}; wide = {b: WIDE.get(who, 0) for b, who in ((e['bus'], e['who']) for e in self.events)}; seats = {b: (ears[0] + self.seats[b][0], ears[1] + self.seats[b][1]) for b in names}
        stage = Stage(self.long + 0.5 + self.rings_on, room, {b + end: (seats[b][0] + side * wide.get(b, 0), seats[b][1]) for b in names for end, side in ((' <', -1), (' >', 1))})
        for i, e in enumerate(sorted(self.events, key=lambda e: e['at'])):
            r = dice(self.name, i, e['bus'], e['key'])
            if e['who'][0] == '#': x = pockets.get(e['who'][1:], r, hard=e['hard'], long=e['long'], **e['how'])
            else: w = e['who'].rstrip('2'); x = players.PLAYERS[w](e['key'], e['long'], e['hard'], r, **e['how']) * db(even(w, e['key'], seats[e['bus']], e['how']))
            at = e['at'] - (players.BELL_BUTTON if e['who'] in ('bell', 'bell2') else 0); who_is[e['bus']] = e['who']; high = float(np.clip((e['key'] - 71) / 20, -1, 1)) if e['key'] is not None and wide[e['bus']] else -1
            stage.put(e['bus'] + ' <', x, at, 0.5 - 0.5 * high)
            if high > -1: stage.put(e['bus'] + ' >', x, at, 0.5 + 0.5 * high)
        for b, who in who_is.items():
            if who in players.BOXES: stage.through(b + ' <', players.BOXES[who]); stage.through(b + ' >', players.BOXES[who])
        out = np.zeros((stage.n, 2)); self.heard = {}
        for b in names:
            x = stage.mix(solo=[b + ' <', b + ' >']); x = x * db(self.loud + self.levels.get(b, -6.0) - ear.whole(x[:secs(self.long + 0.5)])); out += x; self.heard[b] = x
            if b not in self.levels: self.problems.append(f'nobody said how loud the {b} is')
        return out

    # ---- the detective work
    def meant(self, *what):
        """Notes, or pairs of notes, that rub on purpose."""
        self.on_purpose += what; return self

    def sounding(self, down=20.0):
        """(starts, stops, key, how hard, who): it stops when it's `down` dB quieter than it was, or when it's damped."""
        out = []
        for e in self.events:
            if e['key'] is None: continue
            k = e['key']; t60 = dict(bass=2.4, fingered=1.2, piano=5.0 * 2 ** ((60 - k) / 14), marimba=1.02 * 2 ** ((60 - k) / 15.5), vibes=7 * 2 ** ((60 - k) / 22), glass=4.5, bell=2.4, bell2=2.4)[e['who']]
            out.append((e['at'], e['at'] + min(e['long'] + 0.05, t60 * down / 60), k, e['hard'], e['bus']))
        return out

    def rubs(self, least=0.16): return [r for r in check.rubs(self.sounding(), least) if not any(set(m.split()) <= set(r[1].split()) for m in self.on_purpose)]

    def off(self, longest=1.01):
        """Notes that aren't in the chord they're over, and that last, or land on a beat."""
        out = []
        for e in self.events:
            if e['key'] is None or e['step'] is None: continue
            now = [n for a, b, n in self.chords if a - 1e-6 <= e['step'] < b - 1e-6]
            if not now: continue
            _, fits, _ = check.chord(now[0])
            if e['key'] % 12 not in fits and (e['dur'] > longest or e['step'] % self.unit == 0) and called(e['key']) not in self.on_purpose: out.append((f"bar {int(e['step'] // self.bar) + 1} step {e['step'] % self.bar:g}", f"{e['bus']} {called(e['key'])} over {now[0]}"))
        return out
