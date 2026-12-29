"""turn the finished film into a channel reel: sixty six-second pieces, and its card in live-lib/reels.
    python3 air.py V.mp4 SOUND.wav NUMBER       (nothing goes on air until schedule.js says so)
the sound is encoded three times over and the middle copy kept, so the last piece runs into the first without a click."""
import glob, json, os, re, shutil, subprocess, sys, tempfile, wave
V, SOUND, NUM = sys.argv[1], sys.argv[2], int(sys.argv[3]); FF = os.environ.get('FFMPEG', 'ffmpeg'); SR, T = 48000, 360
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); d = tempfile.mkdtemp(); seg = f'{d}/seg'; os.makedirs(seg)
w = wave.open(SOUND); assert w.getframerate() == SR and w.getnframes() == T * SR and w.getnchannels() == 2; pcm = w.readframes(T * SR); w.close()
o = wave.open(f'{d}/3.wav', 'wb'); o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR); o.writeframes(pcm * 3); o.close()
subprocess.run([FF, '-y', '-loglevel', 'error', '-i', f'{d}/3.wav', '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '128k', '-f', 'adts', f'{d}/3.aac'], check=True); b = open(f'{d}/3.aac', 'rb').read(); fr = []; i = 0
while i < len(b): k = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5); fr.append(b[i:i + k]); i += k
N = T * SR // 1024; assert len(fr) > 2 * N + 1; open(f'{d}/loop.aac', 'wb').write(b''.join(fr[N + 1:2 * N + 1]))
subprocess.run([FF, '-y', '-loglevel', 'error', '-i', V, '-i', f'{d}/loop.aac', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', '360', '-f', 'hls', '-hls_time', '6', '-hls_list_size', '0', '-hls_segment_type', 'mpegts', '-hls_segment_filename', f'{seg}/%03d.ts', f'{d}/x.m3u8'], check=True)
fs = sorted(glob.glob(f'{seg}/*.ts')); assert len(fs) == 60, len(fs); cc = {}; last = {}; bad = 0
for f in fs:   # the same count renderer/pack.py makes
    x = open(f, 'rb').read(); assert len(x) % 188 == 0
    for p in range(0, len(x), 188):
        assert x[p] == 0x47; pid = ((x[p + 1] & 31) << 8) | x[p + 2]; c = x[p + 3] & 15
        if (x[p + 3] >> 4) & 1:
            if pid in last and c != (last[pid] + 1) % 16: bad += 1
            last[pid] = c; cc[pid] = cc.get(pid, 0) + 1
assert bad == 0, bad
MONTHS = [(0, 'roll call', 'everybody who worked at the office in 2026. one Noun a day since august 24.'), (15, 'august', 'days 1 to 8. the ten heads of department start to arrive.'), (35, 'september', 'days 9 to 38.'), (110, 'october', 'days 39 to 69.'), (187.5, 'november', 'days 70 to 99.'), (262.5, 'december', 'days 100 to 130. the interns.'), (340, 'everybody', '130 days. 130 Nouns. nobody was late.')]
holders = max(json.loads(re.search(r'export default (.*);', open(f).read(), re.S).group(1))['holders'] for f in glob.glob(f'{ROOT}/live-lib/reels/r*.js'))
card = dict(v=NUM, title='roll call: everybody who worked here in 2026', lang='en', T=T, seg=6, n=60, cc={str(k): v for k, v in cc.items()}, holders=holders, chapters=[dict(at=a, name=n, line=l) for a, n, l in MONTHS])
open(f'{ROOT}/live-lib/reels/r{NUM}.js', 'w').write('/* written by the renderer. T seconds long, n segments, cc = packets per stream in one trip round the reel. */\nexport default ' + json.dumps(card, ensure_ascii=False) + ';\n')
vs = sorted(int(re.search(r'r(\d+)\.js$', f).group(1)) for f in glob.glob(f'{ROOT}/live-lib/reels/r*.js'))
open(f'{ROOT}/live-lib/reels/index.js', 'w').write('/* written by renderer/pack.py: every reel there is, by number. */\n' + ''.join('import r%d from "./r%d.js";\n' % (i, i) for i in vs) + 'export default { ' + ', '.join('%d: r%d' % (i, i) for i in vs) + ' };\n')
out = f'{ROOT}/public/live/r{NUM}'; shutil.rmtree(out, ignore_errors=True); os.makedirs(out); [shutil.copy(f, out) for f in fs]; shutil.rmtree(d)
print('reel', NUM, 'packets', cc, sum(os.path.getsize(f'{out}/{i:03d}.ts') for i in range(60)) // 1000, 'kB')
