"""the office news: a fifteen-minute loop, twice, as five six-minute reels (21 to 25).   python3 pack_news.py"""
import sys, os, json, subprocess, shutil, glob; sys.path.insert(0, '/tmp/wk/news'); import show as V
ROOT = '/tmp/wk/news/live/'; RD = ROOT + 'renderer/'; O = '/tmp/wk/news/out/'; SEG = RD + 'seg/'; run = lambda *a: subprocess.run(a, check=True); FF = ['ffmpeg', '-y', '-loglevel', 'error']
assert [os.path.exists(f'{O}c{k:02d}.mp4') for k in range(15)] == [True] * 15
def adts(f):
    b = open(f, 'rb').read(); i = 0; out = []
    while i + 7 <= len(b): assert b[i] == 0xff and b[i + 1] & 0xf0 == 0xf0, i; n = ((b[i + 3] & 3) << 11) | (b[i + 4] << 3) | (b[i + 5] >> 5); out.append(b[i:i + n]); i += n
    return out
def audio():
    import numpy as np, soundfile as sf
    x, sr = sf.read(O + 'loop.wav', dtype='int16'); assert sr == 48000 and len(x) == 900 * sr, (sr, len(x)); sf.write(O + 'twice.wav', np.concatenate([x[-491520:], x, x, x[:5 * sr]]), sr, subtype='PCM_16')
    run(*FF, '-i', O + 'twice.wav', '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '128k', '-f', 'adts', O + 'twice.aac'); fr = adts(O + 'twice.aac'); print('frames', len(fr)); assert len(fr) >= 481 + 84375; return fr
if __name__ == '__main__':
    fr = audio(); order = [k % 15 for k in range(30)]
    for r in range(5):
        no = 21 + r; ks = order[r * 6:r * 6 + 6]; open(O + 'list.txt', 'w').write(''.join(f"file '{O}c{k:02d}.mp4'\n" for k in ks)); v = f'{O}v{no}.h264'; a = f'{O}a{no}.aac'; m = f'{O}r{no}.mp4'
        run(*FF, '-f', 'concat', '-safe', '0', '-i', O + 'list.txt', '-c', 'copy', '-bsf:v', 'h264_mp4toannexb', '-f', 'h264', v); open(a, 'wb').write(b''.join(fr[481 + r * 16875:481 + (r + 1) * 16875]))
        run(*FF, '-r', '30', '-f', 'h264', '-i', v, '-i', a, '-map', '0:v', '-map', '1:a', '-c', 'copy', '-bsf:v', 'setts=ts=N*3000:duration=3000:time_base=1/90000', '-video_track_timescale', '90000', m)
        shutil.rmtree(SEG, ignore_errors=True); os.makedirs(SEG); run(*FF, '-i', m, '-c', 'copy', '-t', '360', '-f', 'hls', '-hls_time', '6', '-hls_list_size', '0', '-hls_segment_type', 'mpegts', '-hls_segment_filename', SEG + '%03d.ts', SEG + 'x.m3u8'); os.remove(SEG + 'x.m3u8'); assert len(glob.glob(SEG + '*.ts')) == 60, len(glob.glob(SEG + '*.ts'))
        t0 = r * 360; ch = []
        for lap in (0, 900):
            for a0, b0, key, tag, chap in V.SEGS:
                if b0 + lap > t0 + .5 and a0 + lap < t0 + 360 - .5: ch.append([max(0, round(a0 + lap - t0)), chap[0], chap[1]])
        json.dump(ch, open(f'{O}ch{no}.json', 'w'), ensure_ascii=False, indent=0); subprocess.run([sys.executable, 'pack.py', str(no), 'the office news', 'en', f'{O}ch{no}.json'], check=True, cwd=RD)
        d = f'{ROOT}public/live/r{no}/'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d); [shutil.copy(s, d) for s in sorted(glob.glob(SEG + '*.ts'))]; print(no, ks, len(ch), 'chapters', sum(os.path.getsize(s) for s in glob.glob(d + '*.ts')) // 1000000, 'MB', flush=True)
