"""pages one, two and three, wednesday morning.   python3 pages.py"""
import json, sys
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from serious import *
D = json.load(open('/tmp/live/renderer/penny/page1.json')); C = '/tmp/live/public/live/cards/'
FOOT = {1: ('it started at 10:31 on tuesday night. two names, both of them us.', 'the last line filled at 7:06 am.', 'page one took all night.'), 2: ('the first line filled at 7:07:00 am.', 'the last one filled at 7:08:52.', 'page two took 1:52.'), 3: ('thirty names by 7:09:57 am. some of them are asleep and don’t', 'know yet.', 'twenty lines left.')}
for no in (1, 2, 3):
    n = [D.get(str(i + (no - 1) * 50)) for i in range(1, 51)]; n = [x for x in n if x]; s = page(n, 0, 'december 23, 2026', no); k = next(i for i, x in enumerate(s) if 'y="1622"' in x); a, b, c = FOOT[no]
    s = s[:k + 1] + [T(88, 1712, a, 47, 500, INK, sp=-1.2), T(88, 1768, b, 47, 500, INK, sp=-1.2), T(84, 1922, c, 118, 700, '#c92c12', sp=-5), sig(1516, 1930, INK, 40)]
    save(s, C + f'directory-1223-{no}.png'); print(no, len(n))
