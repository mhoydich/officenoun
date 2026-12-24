"""turn the fire's reels into channel reels.   python3 air.py 0 1 …  --papers papers.json  [--to 38]
   (reel 0 becomes number 38 on the channel, and so on. nothing goes on air until schedule.js says so.)"""
import argparse, json, os, re, shutil, subprocess, sys
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); R = '/tmp/live/renderer'; SR, T = 48000, 360
FIRSTAT, SLOT, PER = 10, 36, 10                          # as in fire.py
ap = argparse.ArgumentParser(); ap.add_argument('reels', type=int, nargs='+'); ap.add_argument('--papers', required=True); ap.add_argument('--to', type=int, default=38)
a = ap.parse_args(); P = json.load(open(a.papers)); many = len(a.reels)

def aac(wav, out, tmp):
    """the sound, cut so it joins itself without a tick"""
    y, sr = sf.read(wav, dtype='float32'); assert sr == SR and len(y) == T * SR, (sr, len(y))
    sf.write(f'{tmp}/3.wav', np.concatenate([y, y, y]), SR, subtype='PCM_16')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tmp}/3.wav', '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '128k', '-f', 'adts', f'{tmp}/3.aac'], check=True)
    d = open(f'{tmp}/3.aac', 'rb').read(); fr = []; i = 0
    while i < len(d): n = ((d[i + 3] & 3) << 11) | (d[i + 4] << 3) | (d[i + 5] >> 5); fr.append(d[i:i + n]); i += n
    K = T * SR // 1024; open(out, 'wb').write(b''.join(fr[K + 1:2 * K + 1])); os.remove(f'{tmp}/3.wav'); os.remove(f'{tmp}/3.aac')

for r in a.reels:
    d, n, seg = f'/tmp/fire/reel{r}', a.to + r, f'{R}/seg'
    aac(f'{d}/sound.wav', f'{d}/loop.aac', d); shutil.rmtree(seg, ignore_errors=True); os.makedirs(seg)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{d}/v.mp4', '-i', f'{d}/loop.aac', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', '360', '-f', 'hls', '-hls_time', '6', '-hls_list_size', '0',
                    '-hls_segment_type', 'mpegts', '-hls_segment_filename', f'{seg}/%03d.ts', f'{d}/x.m3u8'], check=True); os.remove(f'{d}/x.m3u8')
    here = P[PER * r:PER * r + PER]
    ch = [[0, 'the fire', "the fire's on. tell us one thing from this year you're done with, and somebody will put it in for you."]] + [[FIRSTAT + SLOT * i, p['name'], p['text']] for i, p in enumerate(here)]
    json.dump(ch, open(f'{d}/chapters.json', 'w'), ensure_ascii=False)
    subprocess.run([sys.executable, 'pack.py', str(n), "the fire's on", 'en', f'{d}/chapters.json'], cwd=R, check=True)
    out = f'/tmp/live/public/live/r{n}'; shutil.rmtree(out, ignore_errors=True); os.makedirs(out); [shutil.copy(f'{seg}/{i:03d}.ts', out) for i in range(60)]
    print('fire reel', r, 'is number', n, sum(os.path.getsize(f'{out}/{i:03d}.ts') for i in range(60)) // 1000000, 'MB', flush=True)
