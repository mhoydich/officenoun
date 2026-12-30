"""What everybody uses to make, measure and look at sounds. numpy and scipy, and PIL for the pictures. It never plays anything.

    from ear import *            (put this folder on sys.path first)

    x = read('a.wav')            -> float array, (samples, 2), 48 kHz. m4a works too (it goes through afconvert to a temporary file).
    write('b.wav', x)            24-bit stereo
    choice('door')               which take of it goes in the apps. That's a word in choices.json, and it isn't written down anywhere else
    loud(x)                      how loud the loudest 400 ms of it is, in LUFS (K-weighted, both ears). Good for short things.
    whole(x)                     the ordinary gated loudness of a long thing, in LUFS
    level(x, -23)                the same sound, turned up or down until loud() says -23 (never over -1 dB peak: it says so if it had to stop)
    phone(x)                     what gets out of an iPhone's own speaker, more or less (nothing much under 250 Hz)
    tv(x)                        the same for a television's speakers (nothing much under 90 Hz, a bit boxy)
    small_room(seed)             an impulse response: a small wooden room with a rug, RT60 about 0.45 s
    look('a.wav', 'a.png')       a picture: the waveform over a spectrogram, with the numbers written on it. Open it with Read.
    numbers('a.wav')             one line of numbers: length, peak, loudness, how much of it a phone can say, where the middle of the spectrum is, when it starts, how fast it dies
"""
import json, math, os, subprocess, sys, tempfile, wave
import numpy as np
from scipy import signal
from scipy.io import wavfile
import warnings
warnings.filterwarnings('ignore', category=wavfile.WavFileWarning)
SR = 48_000
HERE = os.path.dirname(os.path.abspath(__file__))

def choice(name):
    with open(os.path.join(HERE, 'choices.json')) as f: return json.load(f)[name]

def stereo(x):
    x = np.asarray(x, float)
    return np.repeat(x[:, None], 2, 1) if x.ndim == 1 else x

def read(path):
    if not path.lower().endswith('.wav'):
        with tempfile.TemporaryDirectory() as d:
            to = os.path.join(d, 'x.wav')
            subprocess.run(['afconvert', '-f', 'WAVE', '-d', 'LEI24@48000', '-c', '2', path, to], check=True, capture_output=True)
            return read(to)
    rate, x = wavfile.read(path)
    if x.dtype == np.int16: x = x / 2 ** 15
    elif x.dtype == np.int32: x = x / 2 ** 31
    else: x = x.astype(float)
    x = stereo(x)
    if rate != SR: x = signal.resample_poly(x, SR, rate, axis=0)
    return x

def write(path, x):
    x = np.clip(stereo(x), -1, 1)
    data = np.round(x * (2 ** 23 - 1)).astype('<i4').reshape(-1)
    raw = data.view(np.uint8).reshape(-1, 4)[:, :3].tobytes()
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(3); w.setframerate(SR); w.writeframes(raw)
    return path

def _k(x):
    b, a = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, 0.73248077421585]
    c, d = [1, -2, 1], [1, -1.99004745483398, 0.99007225036621]
    return signal.lfilter(c, d, signal.lfilter(b, a, stereo(x), axis=0), axis=0)

def _blocks(x, sec, hop):
    y, n, h = _k(x) ** 2, int(sec * SR), int(hop * SR)
    if len(y) < n: y = np.concatenate([y, np.zeros((n - len(y), 2))])
    c = np.concatenate([np.zeros((1, 2)), np.cumsum(y, 0)])
    at = np.arange(0, len(y) - n + 1, h)
    return ((c[at + n] - c[at]) / n).sum(1)

def loud(x): return -0.691 + 10 * math.log10(_blocks(x, 0.4, 0.02).max() + 1e-12)

def whole(x):
    p = _blocks(x, 0.4, 0.1); l = -0.691 + 10 * np.log10(p + 1e-12); p = p[l > -70]
    if not len(p): return -99.0
    gate = -0.691 + 10 * math.log10(p.mean()) - 10; p = p[-0.691 + 10 * np.log10(p) > gate]
    return -0.691 + 10 * math.log10(p.mean())

def level(x, lufs):
    x = stereo(x); y = x * 10 ** ((lufs - loud(x)) / 20); top = np.abs(y).max()
    if top > 0.89:
        print(f'  it would have gone over: stopped {20 * math.log10(top / 0.89):.1f} dB short of {lufs} LUFS', file=sys.stderr); y *= 0.89 / top
    return y

def phone(x):
    y = signal.sosfilt(signal.butter(3, 260, 'highpass', fs=SR, output='sos'), stereo(x), axis=0)
    y = y + 0.5 * signal.sosfilt(signal.butter(1, [1800, 4500], 'bandpass', fs=SR, output='sos'), y, axis=0)
    return np.repeat(y.mean(1)[:, None], 2, 1)

def tv(x):
    y = signal.sosfilt(signal.butter(3, 95, 'highpass', fs=SR, output='sos'), stereo(x), axis=0)
    y = y + 0.35 * signal.sosfilt(signal.butter(1, [180, 420], 'bandpass', fs=SR, output='sos'), y, axis=0)
    return signal.sosfilt(signal.butter(2, 13000, 'lowpass', fs=SR, output='sos'), y, axis=0)

def small_room(seed=1, rt=0.45):
    """Early taps from walls, a floor and a table, then a dark tail. The two ears are different, or it'd be a tin."""
    r = np.random.default_rng(seed); n = int(rt * 1.4 * SR); t = np.arange(n) / SR; ir = np.zeros((n, 2))
    for ear in (0, 1):
        for d, a in zip(np.sort(r.uniform(0.0021, 0.028, 11)), 0.62 * np.exp(-np.arange(11) * 0.24)):
            i = int((d + ear * 0.0004) * SR); ir[i:i + 3, ear] += a * r.choice([-1, 1]) * np.array([0.3, 0.5, 0.2])
        w = r.standard_normal(n); up = np.clip((t - 0.008) / 0.02, 0, 1)
        for lo, hi, times, much in ((90, 400, 1.15, 0.5), (400, 1600, 1.0, 0.6), (1600, 5200, 0.62, 0.36), (5200, 11000, 0.34, 0.14)):
            ir[:, ear] += signal.sosfilt(signal.butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), w) * np.exp(-6.9 * t / (rt * times)) * up * much
        ir[:, ear] /= math.sqrt((ir[:, ear] ** 2).sum())
    return ir

def _start(x): m = np.abs(stereo(x)).max(1); return float(np.argmax(m > m.max() * 0.02)) / SR

def numbers(path_or_x):
    x = read(path_or_x) if isinstance(path_or_x, str) else stereo(path_or_x)
    f, p = signal.welch(x.mean(1), SR, nperseg=min(8192, len(x))); mid = float((f * p).sum() / (p.sum() + 1e-20))
    m = signal.sosfilt(signal.butter(1, 30, fs=SR, output='sos'), np.abs(x).max(1)); top = int(m.argmax()); under = np.nonzero(m[top:] < m[top] * 0.1)[0]
    dies = f'{under[0] / SR:.2f} s' if len(under) else 'never'
    return f'{len(x) / SR:.2f} s | peak {20 * math.log10(np.abs(x).max() + 1e-9):.1f} dB | loudest 0.4 s {loud(x):.1f} LUFS | on a phone {loud(phone(x)) - loud(x):+.1f} dB | middle of the spectrum {mid:.0f} Hz | starts at {_start(x) * 1000:.1f} ms | 20 dB down after {dies}'

def look(path, to=None, top=12000):
    """Louder is brighter, and there's 80 dB between black and white. The scale up the side isn't even: there's more room for the low notes."""
    from PIL import Image, ImageDraw
    x = read(path) if isinstance(path, str) else stereo(path); m = x.mean(1); W, H, w0 = 1200, 520, 120
    n, hop = 2048, max(1, len(m) // W); m2 = np.concatenate([np.zeros(n // 2), m, np.zeros(n)])
    at = np.linspace(0, len(m), W, endpoint=False).astype(int); win = np.hanning(n)
    s = np.abs(np.fft.rfft(np.stack([m2[a:a + n] * win for a in at]), axis=1)); s = 20 * np.log10(s + 1e-9); s = np.clip((s - s.max() + 80) / 80, 0, 1)
    fs = 40 * (top / 40) ** np.linspace(1, 0, H); k = np.clip((fs / (SR / n)), 0, n // 2 - 1); lo = k.astype(int); part = k - lo
    v = s[:, lo] * (1 - part) + s[:, lo + 1] * part; v = v.T
    img = np.stack([np.clip(v * 1.7 - 0.2, 0, 1), np.clip(v * 1.6 - 0.55, 0, 1), np.clip(np.sin(v * math.pi) * 0.55 + v * 0.15, 0, 1)], 2)
    pic = Image.new('RGB', (W + 60, H + w0 + 40), (12, 12, 16)); pic.paste(Image.fromarray((img * 255).astype(np.uint8)), (60, 30 + w0)); d = ImageDraw.Draw(pic)
    env = np.array([[m[a:a + hop + 1].min(initial=0), m[a:a + hop + 1].max(initial=0)] for a in at]); g = max(1e-6, np.abs(env).max())
    for i, (a, b) in enumerate(env / g): d.line([(60 + i, 30 + w0 / 2 - b * w0 / 2 * 0.95), (60 + i, 30 + w0 / 2 - a * w0 / 2 * 0.95)], fill=(230, 190, 110))
    for hz in (60, 125, 250, 500, 1000, 2000, 4000, 8000):
        y = 30 + w0 + int(H * (1 - math.log(hz / 40) / math.log(top / 40))); d.line([(54, y), (60 + W, y)], fill=(70, 70, 80)); d.text((4, y - 6), str(hz), fill=(200, 200, 200))
    T = len(m) / SR
    for i in range(1, 10): d.text((60 + W * i // 10, H + w0 + 28), f'{T * i / 10:.2f}', fill=(200, 200, 200))
    d.text((60, 8), (os.path.basename(path) + '   ' if isinstance(path, str) else '') + numbers(x), fill=(255, 240, 210))
    to = to or os.path.splitext(path)[0] + '.png'; pic.save(to); return to
