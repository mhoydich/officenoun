"""turn finished reels into channel reels.   python3 air.py 0 1 2 …   (reel 0 becomes number FIRST on the channel, and so on; --to 20 to start somewhere else)"""
import os, sys, json, shutil, subprocess, re, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); from plan import slots, O, P, line, PER, FIRST, REELS
R = '/tmp/live/renderer'; SR, T = 48000, 360; a = sys.argv[1:]; to = FIRST
if '--to' in a: i = a.index('--to'); to = int(a[i + 1]); del a[i:i + 2]
S = slots(); src = open(f'{HERE}/show.py').read(); HOUSE = eval(re.search(r"^HOUSE = (\{.*?^ 'call'.*?\)\})", src, re.M | re.S).group(1).replace('# big word on the curtain, name in lights, who\'s on, what\'s written', ''))
def aac(wav, out, tmp):
    """the sound, cut so it joins itself without a tick"""
    y, sr = sf.read(wav, dtype='float32'); assert sr == SR and len(y) == T * SR, (sr, len(y)); sf.write(f'{tmp}/3.wav', np.concatenate([y, y, y]), SR, subtype='PCM_16')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tmp}/3.wav', '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '128k', '-f', 'adts', f'{tmp}/3.aac'], check=True); d = open(f'{tmp}/3.aac', 'rb').read(); fr = []; i = 0
    while i < len(d): n = ((d[i + 3] & 3) << 11) | (d[i + 4] << 3) | (d[i + 5] >> 5); fr.append(d[i:i + n]); i += n
    K = T * SR // 1024; open(out, 'wb').write(b''.join(fr[K + 1:2 * K + 1])); os.remove(f'{tmp}/3.wav'); os.remove(f'{tmp}/3.aac')
for r in map(int, a):
    d = f'/tmp/fifteen/reel{r}'; n = to + r; seg = f'{R}/seg'; aac(f'{d}/sound.wav', f'{d}/loop.aac', d); shutil.rmtree(seg, ignore_errors=True); os.makedirs(seg)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{d}/v.mp4', '-i', f'{d}/loop.aac', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', '360', '-f', 'hls', '-hls_time', '6', '-hls_list_size', '0', '-hls_segment_type', 'mpegts', '-hls_segment_filename', f'{seg}/%03d.ts', f'{seg}/x.m3u8'], check=True)
    ch = []
    for k in range(PER):
        q = S[r * PER + k]
        if isinstance(q, int): ch.append([k * 15, O[q]['name'], line(q).replace('zh:', '').replace('fr:', '')])
        elif q == 'call' and S[r * PER + k - 1] == 'call': continue
        else: ch.append([k * 15, HOUSE[q][1], HOUSE[q][3]])
    json.dump(ch, open(f'{d}/chapters.json', 'w'), ensure_ascii=False)
    subprocess.run([sys.executable, 'pack.py', str(n), f'everybody gets fifteen seconds, part {r + 1} of {REELS}', 'en', f'{d}/chapters.json'], cwd=R, check=True)
    out = f'/tmp/live/public/live/r{n}'; shutil.rmtree(out, ignore_errors=True); os.makedirs(out); [shutil.copy(f'{seg}/{i:03d}.ts', out) for i in range(60)]; print('reel', r, 'is number', n, sum(os.path.getsize(f'{out}/{i:03d}.ts') for i in range(60)) // 1000000, 'MB', flush=True)
