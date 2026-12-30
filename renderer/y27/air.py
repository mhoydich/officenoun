"""turn the new year's eve reels into channel reels. getting ready is 44, the midnights are 45 (kiritimati) to 81 (pago pago).
   nice python3 air.py all                                  render and pack the lot, one after another
   nice python3 air.py shanghai --notes notes.json          one midnight again with notes in it, repacked in its place (a place or a number)
   python3 air.py list                                      rewrite air.json
   notes.json: [{"name": "mei", "where": "shanghai", "note": "we had dumplings."}, ...]   four at most
   nothing goes on air until schedule.js says so."""
import json, os, shutil, subprocess, sys, time
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
import numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__)); R = '/tmp/live/renderer'; LIVE = '/tmp/live/public/live'; OUT = '/tmp/y27'
sys.path.insert(0, HERE)
import night, ready, sound
from lib import film, cv2

SR, T = 48000, 360
FIRST = 45


def facts(n):
    """what's what for reel n: place, hours ahead, when it starts in el segundo, what it's called"""
    la = ZoneInfo('America/Los_Angeles'); new = datetime(2027, 1, 1, tzinfo=timezone.utc)
    if n == 44: at, place, mid = None, 'getting ready', T; midnight = new - timedelta(hours=14)          # ends as it gets to kiritimati
    else:
        at = night.ORDER[n - FIRST]; place = night.NAMES[at][0]; midnight = new - timedelta(hours=at)
        mid = 180 if at in (13.75, 8.75, 5.75) else 0
    return dict(reel=n, place=place, offset=at, start=(midnight - timedelta(seconds=mid)).astimezone(la).isoformat(), length=T)


def listing():
    json.dump([facts(n) for n in range(44, FIRST + len(night.ORDER))], open(HERE + '/air.json', 'w'), ensure_ascii=False, indent=1)


def slug(n): return 'ready' if n == 44 else facts(n)['place'].replace(' ', '-').replace("'", '').replace('.', '')


def aac(wav, out, tmp):
    """the sound, cut so it joins itself without a tick (as fire/air.py does it)"""
    y, sr = sf.read(wav, dtype='float32'); assert sr == SR and len(y) == T * SR, (sr, len(y))
    sf.write(f'{tmp}/3.wav', np.concatenate([y, y, y]), SR, subtype='PCM_16')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', f'{tmp}/3.wav', '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '96k', '-f', 'adts', f'{tmp}/3.aac'], check=True)
    d = open(f'{tmp}/3.aac', 'rb').read(); fr = []; i = 0
    while i < len(d): k = ((d[i + 3] & 3) << 11) | (d[i + 4] << 3) | (d[i + 5] >> 5); fr.append(d[i:i + k]); i += k
    K = T * SR // 1024; open(out, 'wb').write(b''.join(fr[K + 1:2 * K + 1])); os.remove(f'{tmp}/3.wav'); os.remove(f'{tmp}/3.aac')


def render(n, notes, crf):
    v, w = f'{OUT}/{slug(n)}.mp4', f'{OUT}/{slug(n)}.wav'
    if n == 44:
        sf.write(w, sound.ready(ready.HITS), SR, subtype='PCM_16'); film(ready.frame, 0, T * 30, v, w, crf=25)
    else:
        night.reel(night.ORDER[n - FIRST], slug(n), notes, crf)
    return v, w


def chapters(n):
    if n == 44: return "somewhere, it's nearly midnight.", [[0, 'nearly midnight', "somewhere, it's nearly midnight."]]
    N = night.Night(night.ORDER[n - FIRST]); title = f"it's 2027 in {N.where}."
    ch = [[0, f'nearly 2027 in {N.where}', 'three minutes to go.'], [N.mid, f'2027 in {N.where}', N.lines[0][0]]] if N.mid else [[0, f'2027 in {N.where}', N.lines[0][0]]]
    return title, ch


def pack(n, v, w):
    """sixty pieces under public/live/r{n}, and pack.py's facts about them. its own seg folder, so the renderer's shared one is left alone"""
    top = f'{OUT}/pk/{n}'; work = f'{top}/r'; seg = f'{work}/seg'; shutil.rmtree(top, ignore_errors=True); os.makedirs(seg)
    os.symlink('/tmp/live/live-lib', f'{top}/live-lib'); shutil.copy(f'{R}/count.txt', work)
    aac(w, f'{work}/loop.aac', work)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', v, '-i', f'{work}/loop.aac', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-t', str(T), '-f', 'hls', '-hls_time', '6', '-hls_list_size', '0',
                    '-hls_segment_type', 'mpegts', '-hls_segment_filename', f'{seg}/%03d.ts', f'{work}/x.m3u8'], check=True)
    assert len(os.listdir(seg)) == 60, len(os.listdir(seg))
    title, ch = chapters(n); json.dump(ch, open(f'{work}/chapters.json', 'w'), ensure_ascii=False)
    subprocess.run([sys.executable, f'{R}/pack.py', str(n), title, 'en', f'{work}/chapters.json'], cwd=work, check=True, stdout=subprocess.DEVNULL)
    out = f'{LIVE}/r{n}'; shutil.rmtree(out, ignore_errors=True); os.makedirs(out); [shutil.copy(f'{seg}/{i:03d}.ts', out) for i in range(60)]
    size = sum(os.path.getsize(f'{out}/{i:03d}.ts') for i in range(60)); shutil.rmtree(top)
    return size


def one(n, notes=()):
    t = time.time()
    for crf in (31, 33) if n >= 72 else (29, 31, 33):   # the late maps are mostly gold and cost more; start them coarser                              # a little coarser if a reel would pass 13 MB; flat squares don't mind
        v, w = render(n, notes, crf); size = pack(n, v, w); os.remove(w)
        if size <= 13e6 or n == 44: break
    print(f'r{n} {slug(n)}: {size / 1e6:.1f} MB, {time.time() - t:.0f} s', flush=True)


if __name__ == '__main__':
    cv2.setNumThreads(1); a = sys.argv[1:]; notes = []
    if '--notes' in a:
        i = a.index('--notes'); notes = json.load(open(a[i + 1])); del a[i:i + 2]
    os.makedirs(OUT, exist_ok=True); listing()
    if a[0] == 'list': sys.exit()
    every = range(44, FIRST + len(night.ORDER))
    which = list(every) if a[0] == 'all' else [next((n for n in every if x in (str(n), facts(n)['place'])), None) for x in a]     # a number, or the place as air.json spells it
    assert None not in which, 'no such place or reel: see air.json'
    if notes:
        assert len(which) == 1 and which[0] != 44, 'notes go in one midnight at a time'
        assert len(notes) <= 4, 'four notes at most'
        N = night.Night(night.ORDER[which[0] - FIRST], notes)
        for q in notes:
            z, L, who = N.note_words(q)
            assert len(L) <= 3 and ''.join(L).replace(' ', '') == q['note'].replace(' ', '') and max(night.width(l, z) for l in L) <= 880, 'too long, shorten this note: ' + q['note']
            assert night.width(who, night.fit(who, 44, 890)) <= 890, 'too long, shorten this name or place: ' + who
    for n in which: one(n, notes)
