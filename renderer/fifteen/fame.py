"""everybody's own fifteen seconds, cut out of the reels.   python3 fame.py [n ...]"""
import os, sys, subprocess, soundfile as sf
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from plan import slots, PER
OUT = '/tmp/live/public/live/fame'; os.makedirs(OUT, exist_ok=True); S = slots(); want = set(map(int, sys.argv[1:]))
def one(a):
    i, n = a; r, k = divmod(i, PER); d = f'/tmp/fifteen/reel{r}'; q = ['ffmpeg', '-v', 'error', '-y', '-ss', str(k * 15), '-t', '15', '-i', f'{d}/v.mp4']; at = min(9.0, 9.0)
    subprocess.run(q + ['-i', f'{d}/{k:02d}.wav', '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', '-metadata', 'title=everybody gets fifteen seconds', f'{OUT}/{n}.mp4'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(k * 15 + at), '-i', f'{d}/v.mp4', '-frames:v', '1', '-q:v', '4', f'{OUT}/{n}.jpg'], check=True); return os.path.getsize(f'{OUT}/{n}.mp4')
L = [(i, n) for i, n in enumerate(S) if isinstance(n, int) and (not want or n in want)]
with ThreadPoolExecutor(3) as ex: z = list(ex.map(one, L))
print(len(z), 'films', sum(z) // 10 ** 6, 'MB, biggest', max(z) // 1000, 'KB')
