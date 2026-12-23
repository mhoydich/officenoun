"""about a minute of the office news, for posting.   python3 clip.py -> out/news.mp4"""
import sys; sys.path.insert(0, '/tmp/wk/news'); import show as V, numpy as np, soundfile as sf, subprocess, cv2
CUT = [(44.94, 48.32), (63.2, 76.3), (79.42, 91.5), (97.6, 103.02), (144.4, 152.95), (252.24, 260.45), (4.1, 8.6)]; SR = 48000; O = '/tmp/wk/news/out/'
CUT = [(round(a * 30) / 30, round(b * 30) / 30) for a, b in CUT]; x, sr = sf.read(O + 'loop.wav', dtype='float32'); assert sr == SR; parts = []
for i, (a, b) in enumerate(CUT):
    p = x[round(a * SR):round(b * SR)].copy(); f = int(.05 * SR); p[:f] *= np.linspace(0, 1, f)[:, None] if i else 1; g = int((.05 if i < len(CUT) - 1 else .7) * SR); p[-g:] *= np.linspace(1, 0, g)[:, None]; parts.append(p)
y = np.concatenate(parts); sf.write(O + 'clip.wav', y, SR, subtype='PCM_16'); n = sum(round((b - a) * 30) for a, b in CUT); print('seconds', len(y) / SR, 'frames', n); assert abs(len(y) / SR - n / 30) < .02
ov = V.over; blank = V.Over(np.zeros((4, 4, 4), np.uint8)); V.over = lambda k: blank if k == 't-line' else ov(k)
enc = V.ENC(O + 'clip.tmp.mp4'); enc[enc.index('-crf') + 1] = '19'; enc[enc.index('-g') + 1] = '60'; enc[enc.index('-keyint_min') + 1] = '30'; p = subprocess.Popen(enc, stdin=subprocess.PIPE)
for i, (a, b) in enumerate(CUT):
    for j in range(round((b - a) * 30)):
        k = round(a * 30) + j
        if i == 0: k = max(k, round((a + .36) * 30))                       # the first thing anybody sees has the words on it
        im = V.frame(k)
        if i == len(CUT) - 1 and k / 30 > 5.9: V.mid(im, 'officenoun.xyz/live', 72, V.CREAM, 640, 606)
        if i == len(CUT) - 1 and k / 30 <= 4.2: im = V.solid('t-sun').copy()
        p.stdin.write(im.tobytes())
p.stdin.close(); assert p.wait() == 0
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', O + 'clip.tmp.mp4', '-i', O + 'clip.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9', '-ar', '48000', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', O + 'news.mp4'], check=True)
