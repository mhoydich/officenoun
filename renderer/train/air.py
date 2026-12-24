"""turn a finished stop into a channel reel.   python3 air.py CITY NUMBER      (nothing goes on air until schedule.js says so)"""
import json, os, shutil, subprocess, sys
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__))]
import numpy as np, soundfile as sf, cities
K, n = sys.argv[1], int(sys.argv[2]); cities.CITY['hypekills'] = dict(name='hype kills', en='a commercial for hype kills', blurb='a three-minute commercial about a balloon. hypekillsnyc.com', lines=[(180.5, 0, '', 'the last train home. it goes west at the speed of the sunset.')]); R = '/tmp/live/renderer'; SR, T = 48000, 360; d = f'/tmp/train/{K}'; seg = f'{R}/seg'; C = cities.CITY[K]
y, sr = sf.read(f'{d}/sound.wav', dtype='float32'); assert sr == SR and len(y) == T * SR; sf.write(f'{d}/3.wav', np.concatenate([y, y, y]), SR, subtype='PCM_16')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{d}/3.wav', '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '128k', '-f', 'adts', f'{d}/3.aac'], check=True); b = open(f'{d}/3.aac', 'rb').read(); fr = []; i = 0
while i < len(b): k = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5); fr.append(b[i:i + k]); i += k
N = T * SR // 1024; open(f'{d}/loop.aac', 'wb').write(b''.join(fr[N + 1:2 * N + 1])); os.remove(f'{d}/3.wav'); os.remove(f'{d}/3.aac'); shutil.rmtree(seg, ignore_errors=True); os.makedirs(seg)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{d}/v.mp4', '-i', f'{d}/loop.aac', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', '360', '-f', 'hls', '-hls_time', '6', '-hls_list_size', '0', '-hls_segment_type', 'mpegts', '-hls_segment_filename', f'{seg}/%03d.ts', f'{d}/x.m3u8'], check=True); os.remove(f'{d}/x.m3u8')
ch = [[0, C['name'], C.get('blurb', 'the last train home. it goes west at the speed of the sunset, and on board it is always evening.')]] + [[l[0], 'on the train', l[3]] for l in C['lines'][::4] if l[0] > 1]
json.dump(ch, open(f'{d}/chapters.json', 'w'), ensure_ascii=False); subprocess.run([sys.executable, 'pack.py', str(n), 'the last train home: ' + C['en'], 'en', f'{d}/chapters.json'], cwd=R, check=True)
out = f'/tmp/live/public/live/r{n}'; shutil.rmtree(out, ignore_errors=True); os.makedirs(out); [shutil.copy(f'{seg}/{i:03d}.ts', out) for i in range(60)]; print(C['en'], 'is reel', n, sum(os.path.getsize(f'{out}/{i:03d}.ts') for i in range(60)) // 1000000, 'MB')
