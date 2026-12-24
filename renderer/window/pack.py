"""a film and its sound become twelve half-minute pieces for the window channel.   python3 pack.py NAME [NAME ...]
48 khz because six minutes of it is exactly 16,875 aac frames, so the loop has no seam."""
import glob, json, os, shutil, subprocess, sys
import numpy as np, soundfile as sf
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); D = '/tmp/wk/win'; META = f'{ROOT}/live-lib/window/reels.json'; N = 16875
def one(name):
    y, sr = sf.read(f'{D}/{name}.wav', dtype='float32'); assert sr == 48000 and len(y) == 360 * sr; t = f'{D}/p_{name}'; shutil.rmtree(t, ignore_errors=True); os.makedirs(t)
    sf.write(f'{t}/3.wav', np.concatenate([y, y, y]), sr, subtype='PCM_16'); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{t}/3.wav', '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '128k', '-f', 'adts', f'{t}/3.aac'], check=True); b = open(f'{t}/3.aac', 'rb').read(); fr = []; i = 0
    while i < len(b): k = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5); fr.append(b[i:i + k]); i += k
    open(f'{t}/loop.aac', 'wb').write(b''.join(fr[N + 1:2 * N + 1]))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{D}/v_{name}.mp4', '-i', f'{t}/loop.aac', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', '360', '-f', 'hls', '-hls_time', '30', '-hls_list_size', '0', '-hls_segment_type', 'mpegts', '-hls_segment_filename', f'{t}/%03d.ts', f'{t}/x.m3u8'], check=True)
    fs = sorted(glob.glob(f'{t}/*.ts')); assert len(fs) == 12, (name, len(fs)); cc, last, bad = {}, {}, 0
    for f in fs:
        d = open(f, 'rb').read(); assert len(d) % 188 == 0 and len(d) < 25_000_000
        for o in range(0, len(d), 188):
            pid = ((d[o + 1] & 31) << 8) | d[o + 2]; c = d[o + 3] & 15
            if (d[o + 3] >> 4) & 1:
                bad += pid in last and c != (last[pid] + 1) % 16; last[pid] = c; cc[pid] = cc.get(pid, 0) + 1
    secs = [float(x[8:-1]) for x in open(f'{t}/x.m3u8').read().split('\n') if x.startswith('#EXTINF')]; assert all(abs(s - 30) < .05 for s in secs), secs
    out = f'{ROOT}/public/live/w/{name}'; shutil.rmtree(out, ignore_errors=True); os.makedirs(out); [shutil.copy(f, out) for f in fs]; size = sum(map(os.path.getsize, fs)); shutil.rmtree(t)
    m = json.load(open(META)) if os.path.exists(META) else {}; m[name] = dict(v=name, T=360, seg=30, n=12, cc={str(k): v for k, v in cc.items()}); os.makedirs(os.path.dirname(META), exist_ok=True); json.dump(m, open(META, 'w'), indent=0); open(META[:-2], 'w').write('/* written by renderer/window/pack.py. cc is how many packets each stream sends in one trip round. */\nexport default ' + json.dumps(m) + ';\n'); print(name, size // 1000000, 'MB', 'breaks inside', bad)
if __name__ == '__main__': [one(n) for n in sys.argv[1:]]
