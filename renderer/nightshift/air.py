"""put the night shift on the channel as a reel.   python3 air.py NUMBER      (nothing goes on air until schedule.js says so)"""
import json, os, shutil, subprocess, sys
import numpy as np, soundfile as sf
n, d, R, SR, T = int(sys.argv[1]), '/tmp/wk/nightshift', '/tmp/live/renderer', 44100, 360; seg = f'{R}/seg'
y, sr = sf.read(f'{d}/sound.wav', dtype='float32'); assert sr == SR and len(y) == T * SR; sf.write(f'{d}/3.wav', np.concatenate([y, y, y]), SR, subtype='PCM_16')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{d}/3.wav', '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '128k', '-f', 'adts', f'{d}/3.aac'], check=True); b = open(f'{d}/3.aac', 'rb').read(); fr = []; i = 0
while i < len(b): k = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5); fr.append(b[i:i + k]); i += k
N = T * SR // 1024; open(f'{d}/loop.aac', 'wb').write(b''.join(fr[N + 1:2 * N + 1])); os.remove(f'{d}/3.wav'); os.remove(f'{d}/3.aac'); shutil.rmtree(seg, ignore_errors=True); os.makedirs(seg)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{d}/v.mp4', '-i', f'{d}/loop.aac', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', '360', '-f', 'hls', '-hls_time', '6', '-hls_list_size', '0', '-hls_segment_type', 'mpegts', '-hls_segment_filename', f'{seg}/%03d.ts', f'{d}/x.m3u8'], check=True); os.remove(f'{d}/x.m3u8')
ch = [[0, 'the night shift', 'everybody who has a desk so far. officenoun.xyz/desks'], [14, 'the front desk', 'and then number 1, and then number 2.'], [64, 'fifty', 'hello, fifty.'], [114, 'a hundred', 'somebody should get a cake.'], [214, 'two hundred', 'we’ll need another microwave.'], [314, 'three hundred', 'and after this it’s dark.'], [342, 'the rest are free', 'find yours. officenoun.xyz/desks']]
json.dump(ch, open(f'{d}/chapters.json', 'w'), ensure_ascii=False); subprocess.run([sys.executable, 'pack.py', str(n), 'the night shift: everybody who has a desk', 'en', f'{d}/chapters.json'], cwd=R, check=True)
out = f'/tmp/live/public/live/r{n}'; shutil.rmtree(out, ignore_errors=True); os.makedirs(out); [shutil.copy(f'{seg}/{i:03d}.ts', out) for i in range(60)]; print('reel', n, sum(os.path.getsize(f'{out}/{i:03d}.ts') for i in range(60)) // 1000000, 'MB')
