"""everybody's noun, 32 by 32, on one sheet, and a list of who's where.   python3 presents.py /path/to/public/presents"""
import sys, json, os
OUT = sys.argv[1]; sys.argv = ['presents']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
src = open('/tmp/live/renderer/photo.py').read()
import re, numpy as np
exec(src[:src.index('COLS, FULL, R0')].replace("ARGS = sys.argv[1:]", "ARGS = []"))
import inspect
sheet_cols = 20; ks = sorted(O); rows = -(-(len(ks) + 1) // sheet_cols); im = np.zeros((rows * 32, sheet_cols * 32, 4), np.uint8)
from show import PART, folk
def raw(h, b, g):
    a = PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-square-' + g]; gr = folk.grid(list(a)); z = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            c = gr[y][x]
            if c: z[y, x] = (*[int(c.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)], 255)
    return z
people = []
for i, n in enumerate(ks + ['sk']):
    a = raw('rabbit', 'computerblue', 'red') if n == 'sk' else raw(HEAD[n], BODY[(n // 6 + n) % 6], SPEC[(n // 6 + n) % 6]); y, x = divmod(i, sheet_cols); im[y * 32:y * 32 + 32, x * 32:x * 32 + 32] = a
    people.append(dict(name='SK', i=i) if n == 'sk' else dict(n=n, name=O[n]['name'], i=i))
from PIL import Image
os.makedirs(OUT, exist_ok=True); Image.fromarray(im, 'RGBA').save(f'{OUT}/nouns.png'); json.dump(dict(cols=sheet_cols, size=32, people=people), open(f'{OUT}/people.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(len(people), im.shape, os.path.getsize(f'{OUT}/nouns.png'))
