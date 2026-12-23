"""the art hour's music: six quiet warm minutes that loop without a seam.   python3 music.py [out.aac]
everything is laid on a circle: what rings past the end comes round to the start."""
import os, sys, math, wave, subprocess, tempfile, numpy as np
SR, T = 48000, 360; n = T * SR
LEVEL = -24.3   # dBFS rms. the news show's voice sits about -16.3, this is 8 dB under it
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def main(out='/tmp/arthour/loop.aac'):
    rng = np.random.default_rng(12); M = np.zeros((n, 2), np.float32)
    def put(t, x, g, pan=0.):
        i = int(t * SR) % n; a = (pan + 1) * math.pi / 4
        for c, k in ((0, math.cos(a)), (1, math.sin(a))):
            m = min(len(x), n - i); M[i:i + m, c] += x[:m] * (g * k)
            if m < len(x): M[:len(x) - m, c] += x[m:] * (g * k)
    # pads: thirty slow chords, twelve seconds apart, each one leaning into the next
    CHORDS = [(41, (57, 60, 64, 67)), (38, (57, 60, 64, 65)), (46, (58, 62, 65, 69)), (43, (55, 58, 62, 65)), (45, (55, 60, 64, 69)), (46, (57, 62, 65, 70))]
    STEP, LONG = 12.0, 18.0
    t = np.arange(int(SR * LONG)) / SR; env = (np.sin(np.clip(t / 6, 0, 1) * math.pi / 2) ** 2 * np.sin(np.clip((LONG - t) / 6, 0, 1) * math.pi / 2) ** 2).astype(np.float32)
    for k in range(int(T / STEP)):
        root, notes = CHORDS[k % 6]
        for j, m in enumerate(notes):
            for d, pan in ((1.0, -.6), (1.0031, .6)):
                f = hz(m) * d; ph = rng.uniform(0, 6.28)
                w = np.sin(2 * np.pi * f * t + ph) + .18 * np.sin(4 * np.pi * f * t + ph * 2) + .05 * np.sin(6 * np.pi * f * t)
                w *= 1 + .12 * np.sin(2 * np.pi * (.07 + .013 * j) * t + ph)
                put(k * STEP, (w * env).astype(np.float32), .05, pan * (1 - .25 * j))
        put(k * STEP, ((np.sin(2 * np.pi * hz(root) * t) + .2 * np.sin(4 * np.pi * hz(root) * t)) * env).astype(np.float32), .085)
    # a few low bells, a long way apart, always a note from the chord underneath
    def bell(at, m, g, pan):
        u = np.arange(int(SR * 9)) / SR; f = hz(m)
        x = sum(a * np.sin(2 * np.pi * f * r * u) * np.exp(-u / d) for r, a, d in ((1, 1, 2.6), (2.0, .32, 1.5), (2.76, .14, .7), (5.4, .04, .25)))
        x *= np.minimum(u / .012, 1); x[-SR:] *= np.linspace(1, 0, SR); put(at, x.astype(np.float32), g, pan)
    at = 5.0
    while at < T - 4:
        notes = CHORDS[int(at // STEP) % 6][1]; m = int(rng.choice(notes)); side = rng.uniform(-.45, .45); bell(at, m, .085, side)
        if rng.random() < .3: bell(at + 1.7, int(rng.choice([x for x in notes if x != m])) , .05, -side)
        at += rng.uniform(9, 17)
    # a room around it, and the top taken off. both work round the circle too
    wet = M.copy()
    for d, g in ((.137, .30), (.293, .22), (.471, .16), (.733, .10), (1.117, .06)): wet += np.roll(M[:, ::-1], int(d * SR), 0) * g
    f = np.fft.rfftfreq(n, 1 / SR); shape = 1 / np.sqrt(1 + (f / 2400) ** 4) * (f / (f + 35))
    for c in range(2): wet[:, c] = np.fft.irfft(np.fft.rfft(wet[:, c]) * shape, n)
    wet *= 10 ** (LEVEL / 20) / np.sqrt((wet ** 2).mean()); assert np.abs(wet).max() < .9
    print('music rms', round(float(20 * np.log10(np.sqrt((wet ** 2).mean()))), 1), 'dB, peak', round(float(20 * np.log10(np.abs(wet).max())), 1))
    # the audio settings and the frame-count trick are the news show's (news/sound.py):
    # encode it three times over, keep the middle one's frames
    with tempfile.TemporaryDirectory() as d:
        w = wave.open(f'{d}/loop.wav', 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); pcm = (wet * 32767).astype('<i2').tobytes()
        for _ in range(3): w.writeframes(pcm)
        w.close()
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{d}/loop.wav', '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '128k', '-f', 'adts', f'{d}/three.aac'], check=True)
        b = open(f'{d}/three.aac', 'rb').read()
    fr = []; i = 0
    while i < len(b): z = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5); fr.append(b[i:i + z]); i += z
    K = T * SR // 1024; assert T * SR % 1024 == 0
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); open(out, 'wb').write(b''.join(fr[K + 1:2 * K + 1])); print(out, 'aac frames', K)

if __name__ == '__main__': main(*sys.argv[1:2])
