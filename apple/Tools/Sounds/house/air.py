"""The air in the room when there's nobody in it: the low end of a building at night, and it goes round and round for as long as the lamp's on.

There's hardly anything in it over 1200 Hz, so sixteen thousand samples a second hold all of it, and that keeps it small. It has to stay a wav: in an m4a there's a gap where it joins."""
from bits import *
from scipy.io import wavfile

RATE, LONG, LAP = 16_000, 12, 4        # how many samples a second, how long once round is, and how long the end and the beginning take to change places (s)

def nobody():
    """The beginning comes up out of what comes after the end, so there's nowhere that you could say it starts."""
    n, lap = LONG * RATE, LAP * RATE; r = np.random.default_rng(6); up = np.linspace(0, 1, lap)
    def some(x, lo, hi): return signal.sosfilt(signal.butter(2, [lo, hi], 'bandpass', fs=RATE, output='sos'), x)
    def ear(): x = r.standard_normal(n + lap); x = some(x, 55, 260) * .0081 + some(x, 300, 1200) * .0022; return np.r_[x[:lap] * np.sqrt(up) + x[n:] * np.sqrt(1 - up), x[lap:n]]
    return np.stack([ear(), ear()], 1)

def save(name): wavfile.write(name, RATE, np.round(nobody() * 32767).astype('<i2'))

def wrong_with(name):
    if not os.path.exists(name): return ["isn't there"]
    rate, x = wavfile.read(name); x = x / 32768; out = []
    if rate != RATE or len(x) != LONG * RATE: out.append(f'is {len(x) / rate:.2f} s at {rate}')
    if np.abs(x[0] - x[-1]).max() > np.abs(np.diff(x, axis=0)).max(): out.append("doesn't join up")
    if abs(20 * math.log10(rms(x)) + 57.3) > .5: out.append(f'is {20 * math.log10(rms(x)):.1f} dB and not -57.3')
    return out
