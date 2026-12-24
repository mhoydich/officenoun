"""a short film that loops, round and round for six minutes, as a channel reel.   python3 loop_reel.py N FILM.mp4 SOUND.wav TITLE CHAPTERS.json"""
import json, os, shutil, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
n, film, wav, title, chap = int(sys.argv[1]), *sys.argv[2:6]; R, SR, T, D = '/tmp/live/renderer', 44100, 360, f'/tmp/wk/loop{sys.argv[1]}'; seg = f'{R}/seg'; os.makedirs(D, exist_ok=True)
y, sr = sf.read(wav, dtype='float32'); y = y if y.ndim == 2 else np.stack([y, y], 1); L = len(y) / sr; times = round(T / L); assert abs(times * L - T) < 1e-6, L
z = np.concatenate([y, y, y]); z = resample_poly(z, SR // 300, sr // 300, axis=0) if sr != SR else z; k = round(L * SR); one = z[k:2 * k]; full = np.concatenate([one] * times); assert len(full) == T * SR; sf.write(f'{D}/3.wav', np.concatenate([full, full, full]), SR, subtype='PCM_16')
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-stream_loop', str(times - 1), '-i', film, '-an', '-t', str(T), '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-maxrate', '2600k', '-bufsize', '5200k', '-g', '180', '-keyint_min', '180', '-sc_threshold', '0', '-bf', '2', '-r', '30', '-pix_fmt', 'yuv420p', f'{D}/v.mp4'], check=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{D}/3.wav', '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '128k', '-f', 'adts', f'{D}/3.aac'], check=True); b = open(f'{D}/3.aac', 'rb').read(); fr = []; i = 0
while i < len(b): q = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5); fr.append(b[i:i + q]); i += q
N = T * SR // 1024; open(f'{D}/loop.aac', 'wb').write(b''.join(fr[N + 1:2 * N + 1])); shutil.rmtree(seg, ignore_errors=True); os.makedirs(seg)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{D}/v.mp4', '-i', f'{D}/loop.aac', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', '360', '-f', 'hls', '-hls_time', '6', '-hls_list_size', '0', '-hls_segment_type', 'mpegts', '-hls_segment_filename', f'{seg}/%03d.ts', f'{D}/x.m3u8'], check=True)
subprocess.run([sys.executable, 'pack.py', str(n), title, 'en', chap], cwd=R, check=True); out = f'/tmp/live/public/live/r{n}'; shutil.rmtree(out, ignore_errors=True); os.makedirs(out); [shutil.copy(f'{seg}/{i:03d}.ts', out) for i in range(60)]; print('reel', n, times, 'times round', sum(os.path.getsize(f'{out}/{i:03d}.ts') for i in range(60)) // 1000000, 'MB'); shutil.rmtree(D)
