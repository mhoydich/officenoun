"""The room the band plays in, and the sums everything else is made of. It never plays anything.

    ring(...)      lots of dying notes added up: how anything that's been hit or plucked rings
    works(...)     the same for a small machine, which has dozens of them, and rough(...) is how it really gets hit
    burst(...)     a puff of noise between two pitches: felt, fingers, air
    body(...)      what a wooden box does to whatever's going on inside it
    Room           a wooden room with a rug in it. room.seat(x, y) is what the two ears hear of somebody sitting there
    Stage          who's sitting where. stage.put(who, sound, when, how loud), and then stage.mix()

Everything's tuned to A = 438, because the museum's glass is, and people touch the glass while the band's playing.
"""
import math, zlib
import numpy as np
from scipy import signal
from building import PLACES, REST           # the one building everything's in. It lives one folder up: run it from make.py, or put that folder on the path

SR = 48_000
A4 = 438.0
SPEED = 343.0  # of sound, metres a second


def hz(key): return A4 * 2 ** ((key - 69) / 12)
def dice(*what): return np.random.default_rng(zlib.crc32(repr(what).encode()))  # the same dice for the same question, always
def db(x): return 10 ** (x / 20)
def secs(s): return int(round(s * SR))


def hit(ms):
    """How something pushes while it's touching: hardest a quarter of the way in, and then it lets go slowly, the way felt and fingers do.
    An octave higher is about a quarter as loud, with no holes on the way, which is what a real one does. (A smoother shape has no top at all. That's how the first go at this came out muffled.)
    It adds up to 1, so a longer touch isn't a louder one, only a duller one."""
    tau = ms / 4000; t = (np.arange(max(3, secs(tau * 11))) + 0.5) / SR; p = t * np.exp(-t / tau)
    return p / p.sum()


def ring(f, a, t60, n, ph=0.0, by=None):
    """Notes at f (Hz), as loud as a, each 60 dB down after t60 seconds, for n samples. `by` is a hit(): what set them going.
    Done in blocks, as two small tables multiplied together, so hundreds of partials cost next to nothing."""
    f, a, t60, ph = [np.asarray(v, float) for v in np.broadcast_arrays(*[np.atleast_1d(v) for v in (f, a, t60, ph)])]
    ok = (f > 12) & (f < 20500) & (np.abs(a) > 1e-8); n = int(n)
    if not ok.any() or n <= 0: return np.zeros(max(0, n))
    s = (-6.9078 / t60[ok] + 2j * np.pi * f[ok]) / SR; c = a[ok] * np.exp(1j * (ph[ok] - np.pi / 2)); early = None
    if by is not None:
        k = np.arange(len(by)); raw = (c[:, None] * np.exp(s[:, None] * k)).sum(0).real
        early = np.convolve(raw, by)[:len(by)]; c = c * (by * np.exp(-s[:, None] * k)).sum(1)
    B = 512; M = -(-n // B)
    fine = np.exp(s[:, None] * np.arange(B)); coarse = (c[:, None] * np.exp(s[:, None] * (B * np.arange(M)))).T
    y = (coarse.real @ fine.real - coarse.imag @ fine.imag).ravel()[:n]
    if early is not None: m = min(len(early), n); y[:m] = early[:m]
    return y


def works(which, lo, hi, many, t60, n, tilt=0.0):
    """What a small complicated thing does when it's hit: a clock, a lock, a typewriter, a bunch of keys. It's got dozens of notes between lo and hi, in no order at all,
    and none of them lasts. (With five tidy notes, nothing I made was ever a clock. With fifty untidy ones it was.) `which` is which clock: ask again and it's the same one.
    Change `many` even by one, though, and it's a different clock, so copy these numbers exactly."""
    key = (which, lo, hi, many, t60, n, tilt)
    if key not in _works:
        own = dice('machine', which); f = np.exp(own.uniform(math.log(lo), math.log(hi), int(many))); a = own.uniform(0.25, 1, len(f)) * (f / lo) ** tilt
        x = ring(f, a, t60 * np.sqrt(1000 / f) * own.uniform(0.5, 1.6, len(f)), n, own.uniform(0, 6.3, len(f))); _works[key] = x / (np.abs(x).max() + 1e-12)
    return _works[key]
_works = {}

def rough(x, ms, r):
    """The same thing, hit the way things really hit each other: not one push but three to six of them, inside `ms`."""
    many = int(r.integers(3, 7)); p = np.zeros(secs(max(0.002, ms / 1000 + 0.001))); at = np.r_[0, np.sort(r.uniform(0, ms / 1000, many - 1))]
    p[(at * SR).astype(int)] = r.uniform(0.3, 1, many) * r.choice([-1, 1], many); y = signal.oaconvolve(p, x)[:len(x)]; return y / (np.abs(y).max() + 1e-12)


_bands = {}
def band(x, lo, hi, order=2):
    """Only what's between two pitches. Either can be None."""
    key = (lo, hi, order)
    if key not in _bands:
        if lo is None: _bands[key] = signal.butter(order, hi, 'lowpass', fs=SR, output='sos')
        elif hi is None: _bands[key] = signal.butter(order, lo, 'highpass', fs=SR, output='sos')
        else: _bands[key] = signal.butter(order, [lo, hi], 'bandpass', fs=SR, output='sos')
    return signal.sosfilt(_bands[key], x, axis=0)


def burst(n, lo, hi, t60, r, rise=0.0005):
    """A puff of noise that starts quickly and dies."""
    n = int(n); t = np.arange(n) / SR
    x = band(r.standard_normal(n + 400), lo, hi)[400:]; x /= np.sqrt((x ** 2).mean()) + 1e-12
    return x * np.exp(-6.9078 * t / t60) * np.minimum(1, t / rise)


def _between(x, at):
    """x at places between its samples."""
    at = np.minimum(at, len(x) - 1.001); i = at.astype(int); part = at - i
    a, b, c, d = (x[np.clip(i + j, 0, len(x) - 1)] for j in (-1, 0, 1, 2))
    return b + 0.5 * part * (c - a + part * (2 * a - 5 * b + 4 * c - d + part * (3 * (b - c) + d - a)))


def bend(x, wide, ms):
    """A string that's been pulled hard starts sharp and settles. `wide` is in hundredths of a semitone."""
    k = 2 ** (wide / 1200) - 1; t = np.arange(len(x)); tau = ms / 1000 * SR
    return _between(x, t + k * tau * (1 - np.exp(-t / tau)))


def glide(x, rate):
    """Played back at a speed that changes: `rate` is one number for each sample that comes out."""
    return _between(x, np.cumsum(rate) - rate[0])


def let_go(x, at, t60):
    """A hand or a felt on it at `at` seconds. It isn't cut: it dies faster."""
    i = secs(at)
    if i < len(x): x = x.copy(); x[i:] *= np.exp(-6.9078 * np.arange(len(x) - i) / SR / t60)
    return x


def fade(x, a=0.0005, b=0.03):
    x = np.array(x, float); i, j = max(1, secs(a)), max(1, secs(b)); shape = (slice(None),) + (None,) * (x.ndim - 1)
    x[:i] *= np.sin(np.linspace(0, math.pi / 2, i))[shape] ** 2; x[-j:] *= np.cos(np.linspace(0, math.pi / 2, j))[shape] ** 2
    return x


def body(f, a, q, n=None, straight=1.0):
    """What a wooden box does to whatever's going on inside it: some comes straight through, and some of it rings the box.
    `a` is how much louder a note that's exactly at f gets, and `q` how sharply it's tuned."""
    f, a, q = np.asarray(f, float), np.asarray(a, float), np.asarray(q, float); t = 2.2 * q / f
    n = n or secs(min(0.5, t.max() * 1.1)); ir = ring(f, a * 2 * np.pi * f / (q * SR), t, n); ir[0] += straight
    return ir


# ---------------------------------------------------------------- the room

class Room:
    """The room the band's in: eight metres by six, just over three high. Boards on the walls, a rug on the floor, shelves, people and coats. You're near the front, in the middle.
    Behind it there's the rest of the museum in the dark, exactly as much of it as building.py gives something that's `near`, so it's the same building."""
    # how much comes back off each wall, and how dull it is when it does (Hz)
    WALLS = dict(side=(0.66, 3400), back=(0.62, 2800), front=(0.50, 2200), floor=(0.26, 900), roof=(0.55, 2600))
    # from, to, how long against the rest, how much. The bottom goes on for longest and the top's gone first. That's the whole difference between boards and tiles
    TAIL = ((140, 380, 1.22, 0.60), (380, 1400, 1.0, 0.60), (1400, 4000, 0.66, 0.27), (4000, 9500, 0.38, 0.085))
    BOUNCES = 2                             # nothing's followed any further than this. After that it's the tail's business
    SMEAR = 0.0016                          # seconds. Nothing in here's flat, so what comes back is spread out by this much for each wall it's been off. Ten clean copies of a click is a tiled hallway
    CLEAR = 1800                            # Hz. A microphone that's close to somebody hears more of the top of them, from about here up

    def __init__(self, rt=0.70, wet=0.29, near=0.44, seed=275, late=0.030, size=(8.2, 6.2, 3.2), ears=(4.1, 1.2, 1.25), clear=3.0, rest=PLACES['near'][1]):
        """rt: how long it takes to go quiet. wet: how much of that there is. near: how much comes back off the walls first (1 is all of it: less is closer).
        clear: how much more of the top there is (dB). rest: how much of the rest of the building.
        seed: the tail's dice. It matters more than you'd think. Any room rings a bit on some notes, and if it's out of step with whoever's playing one, the note sags, and then it swells up when it's let go.
        With the first dice I threw, that was every C, wherever you sat. This is the best of five hundred and fifty for the notes the band's got."""
        self.rt, self.wet, self.near, self.late, self.size, self.ears, self.clear, self.rest = rt, wet, near, late, size, ears, clear, rest; r = np.random.default_rng(seed)
        n = secs(rt * 1.7); t = np.arange(n) / SR; self.tail = np.zeros((n, 2)); up = np.clip((t - late * 0.3) / late, 0, 1) ** 1.5
        for ear in (0, 1):
            w = r.standard_normal(n + 800)
            for lo, hi, times, much in self.TAIL: self.tail[:, ear] += band(w, lo, hi)[800:] * np.exp(-6.9078 * t / (rt * times)) * up * much
        self.tail /= np.sqrt((self.tail ** 2).sum(0)); self._seats = {}; self.shelves = {}
        for many in range(1, self.BOUNCES + 1):                                                                     # what a wall with things on it does to a click, differently for each ear
            m = secs(self.SMEAR * many * 3); q = np.arange(m) / SR; x = np.zeros((m, 2)); some = r.uniform(size=(m, 2)) < 0.12
            x[some] = r.choice([-1.0, 1.0], int(some.sum())); x *= np.exp(-q / (self.SMEAR * many))[:, None]; x[0] = 0.9; self.shelves[many] = x / np.sqrt((x ** 2).sum(0))

    def seat(self, x, y, z=1.1, room=1.0):
        """The sound of one clap from somebody sitting at x (0 is the left wall) and y (how far back), at the two ears.
        room: how much of the room you hear round them. It's under 1 for somebody with a microphone of their own. (The rest of the building's the same for everybody.)"""
        key = (x, y, z, room)
        if key in self._seats: return self._seats[key]
        (W, D, H), (ex, ey, ez) = self.size, self.ears; near = math.dist((x, y, z), self.ears); B = self.BOUNCES
        n = max(secs(0.02 + 3 * max(W, D) / SPEED * 1.6) + len(self.tail), len(REST)); out = np.zeros((n, 2)); by = {}
        for i in range(-B, B + 1):
            for j in range(-B, B + 1):
                for k in range(-1, 2):
                    many = abs(i) + abs(j) + abs(k)
                    if many > B: continue
                    px = i * W + (x if i % 2 == 0 else W - x); py = j * D + (y if j % 2 == 0 else D - y); pz = k * H + (z if k % 2 == 0 else H - z)
                    d = math.dist((px, py, pz), self.ears); g = near / d; dull = 16000.0
                    back, front = ((j + 1) // 2, j // 2) if j > 0 else ((-j) // 2, (1 - j) // 2)
                    for times, wall in ((abs(i), 'side'), (back, 'back'), (front, 'front'), (int(k == -1), 'floor'), (int(k == 1), 'roof')):
                        for _ in range(times): g *= self.WALLS[wall][0]; dull = 1 / math.sqrt(1 / dull ** 2 + 1 / self.WALLS[wall][1] ** 2)
                    if many: g *= self.near * room
                    side = (px - ex) / max(0.5, math.hypot(px - ex, py - ey)); lean = 0.62 * side
                    left, right = math.cos((lean + 1) * math.pi / 4) * 1.414, math.sin((lean + 1) * math.pi / 4) * 1.414
                    when = (d - near) / SPEED
                    # not much of a delay between the ears, or a phone with one speaker would hear it cancel
                    for ear, gain, wait in ((0, left, max(0, side) * 0.00016), (1, right, max(0, -side) * 0.00016)):
                        at = (when + wait) * SR; a = int(at); part = at - a
                        if a + 1 < n: slot = by.setdefault((round(dull, -2), many), np.zeros((n, 2))); slot[a, ear] += g * gain * (1 - part); slot[a + 1, ear] += g * gain * part
        for (dull, many), some in by.items(): out += band(signal.oaconvolve(some, self.shelves[many], axes=0)[:n], None, dull, 1) if many else some
        a = secs(0.012); out[a:a + len(self.tail)] += self.tail * self.wet * room; out += (db(self.clear) - 1) * band(out, self.CLEAR, None, 1)
        out[:len(REST)] += self.rest * REST; self._seats[key] = out
        return out


class Stage:
    """Where everybody's sitting. Each of them has a bus of their own, and the room hears every one from its own chair."""
    def __init__(self, long, room, seats):
        self.n = secs(long); self.room, self.seats = room, seats; self.bus = {who: np.zeros(self.n) for who in seats}; self.bodies = {}

    def put(self, who, x, at, gain=1.0):
        i = secs(at); b = self.bus[who]
        if x.ndim > 1: x = x.mean(1)
        if i < 0: x = x[-i:]; i = 0
        m = min(len(x), len(b) - i)
        if m > 0: b[i:i + m] += x[:m] * gain

    def through(self, who, ir): self.bodies[who] = ir

    def mix(self, solo=None):
        out = np.zeros((self.n, 2))
        for who, x in self.bus.items():
            if not np.any(x) or (solo and who not in solo): continue
            if who in self.bodies: x = signal.oaconvolve(x, self.bodies[who])[:self.n]
            out += signal.oaconvolve(x[:, None], self.room.seat(*self.seats[who]), axes=0)[:self.n]
        return out


def soft(x, knee=0.7):
    """Loud on loud bends over instead of breaking."""
    a = np.abs(x); return np.where(a < knee, x, np.sign(x) * (knee + (1 - knee) * np.tanh((a - knee) / (1 - knee))))


def up_to(x, lufs, measure, top=0.88, knee=0.45):
    """As loud as that, by `measure`, with the very tips of a sharp hit pressed down if they have to be."""
    for _ in range(12):
        off = lufs - measure(x)
        if abs(off) < 0.02 and np.abs(x).max() <= top: break
        x = x * db(off)
        if np.abs(x).max() > top: x = soft(x / top, knee) * top
    return x
