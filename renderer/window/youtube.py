"""the same window with a link where the coin's address was, for youtube.   python3 youtube.py [NAME ...]
youtube's quick to stop a live stream with a wallet-looking address on it, and it's somebody's own channel. only the strip in the bottom
right corner changes: a clean bit of the same strip goes over it, frame by frame, so it's always the right color. the sound isn't touched."""
import glob, json, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE)); D = '/tmp/wk/winy'; IN, OUT = f'{ROOT}/public/live/w', f'{ROOT}/public/live/wy'; os.makedirs(D, exist_ok=True)
def words():
    sys.path[:0] = [HERE, f'{ROOT}/renderer', f'{ROOT}/renderer/train']; from camp import shot
    if not os.path.exists(f'{D}/link.png'):
        import cv2, numpy as np
        shot('<rect width="1280" height="720" fill="#000"/><text x="1220" y="704" font-family="J" font-weight="500" font-size="17.5" fill="#fff" text-anchor="end">officenoun.xyz/window</text>', 1280, 720, f'{D}/bw.png')
        a = cv2.resize(cv2.imread(f'{D}/bw.png', 0), (1280, 720), interpolation=cv2.INTER_AREA); o = np.zeros((720, 1280, 4), np.uint8); o[..., :3] = (207, 147, 127); o[..., 3] = a; cv2.imwrite(f'{D}/link.png', o)
def film(name):
    out = f'{D}/v_{name}.mp4'
    if os.path.exists(out): return name
    src = 'concat:' + '|'.join(f'{IN}/{name}/{i:03d}.ts' for i in range(12)); tmp = f'{D}/t_{name}.mp4'
    subprocess.run(['nice', '-n', '8', 'ffmpeg', '-y', '-loglevel', 'error', '-threads', '1', '-i', src, '-i', f'{D}/link.png', '-filter_complex', '[0:v]split[a][b];[b]crop=2:28:1250:685,scale=368:28:flags=neighbor[c];[a][c]overlay=858:685[d];[d][1:v]overlay=0:0,setpts=N/30/TB,format=yuv420p', '-an', '-frames:v', '10800', '-r', '30',
                    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-maxrate', '1300k', '-bufsize', '2600k', '-threads', '1', '-g', '60', '-keyint_min', '60', '-sc_threshold', '0', '-bf', '0', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', tmp], check=True)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-map', '0:a', '-c', 'copy', '-f', 'adts', f'{D}/{name}.aac'], check=True); os.replace(tmp, out); print('drawn', name, os.path.getsize(out) // 1000, 'kB', flush=True); return name
def pack(name):
    t = f'{D}/p_{name}'; shutil.rmtree(t, ignore_errors=True); os.makedirs(t)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{D}/v_{name}.mp4', '-i', f'{D}/{name}.aac', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', '360', '-f', 'hls', '-hls_time', '30', '-hls_list_size', '0', '-hls_segment_type', 'mpegts', '-hls_segment_filename', f'{t}/%03d.ts', f'{t}/x.m3u8'], check=True)
    fs = sorted(glob.glob(f'{t}/*.ts')); assert len(fs) == 12, (name, len(fs)); cc, last, bad = {}, {}, 0
    for f in fs:
        d = open(f, 'rb').read(); assert len(d) % 188 == 0 and len(d) < 25_000_000
        for o in range(0, len(d), 188):
            pid = ((d[o + 1] & 31) << 8) | d[o + 2]; c = d[o + 3] & 15
            if (d[o + 3] >> 4) & 1: bad += pid in last and c != (last[pid] + 1) % 16; last[pid] = c; cc[pid] = cc.get(pid, 0) + 1
    secs = [float(x[8:-1]) for x in open(f'{t}/x.m3u8').read().split('\n') if x.startswith('#EXTINF')]; assert all(abs(s - 30) < .05 for s in secs) and not bad, (name, secs, bad)
    o = f'{OUT}/{name}'; shutil.rmtree(o, ignore_errors=True); os.makedirs(o); [shutil.copy(f, o) for f in fs]; shutil.rmtree(t); return dict(v=name, T=360, seg=30, n=12, cc={str(k): v for k, v in cc.items()})
if __name__ == '__main__':
    words(); names = sys.argv[1:] or sorted(os.listdir(IN)); order = ['gold', 'set1', 'set2', 'dusk', 'cows', 'eveA', 'eveB', 'carolA', 'carolB', 'dayA', 'dayB', 'sleigh', 'midnight', 'nightA']; names.sort(key=lambda n: order.index(n) if n in order else 99)
    with ThreadPoolExecutor(2) as ex: list(ex.map(film, names))
    m = {n: pack(n) for n in sorted(names)}; f = f'{ROOT}/live-lib/window/reels-youtube.js'
    open(f, 'w').write('/* written by renderer/window/youtube.py: the same reels as reels.js, with a link where the address was. cc is how many packets each stream sends in one trip round. */\nexport default ' + json.dumps(m) + ';\n'); print(len(m), 'packed', sum(os.path.getsize(p) for p in glob.glob(f'{OUT}/*/*.ts')) // 1_000_000, 'MB')
