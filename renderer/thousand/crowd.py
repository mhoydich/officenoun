"""a thousand Nouns, no two the same, and the order their lights go out in.   python3 crowd.py outdir
writes atlas.png (40 across, 25 down, 32 px each) and crowd.json
what the numbers mean: bitquery followed 8.98 million pump.fun coins, nov 2025 to oct 2026. scaled down to a thousand:
  a third had their last trade inside a minute, half inside about three, 79 in 100 never traded after launch day,
  1 in 65 traded at all in week five and 1 in 437 traded ten times."""
import sys, os, json, random
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2
from show import PART, folk
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); r = random.Random(1000)
heads = [h for h in sorted(PART['heads']) if h not in ('head-void', 'head-paperclip', 'head-glasses-big', 'head-weed', 'head-wine', 'head-beer', 'head-pill', 'head-bomb', 'head-thumbsup', 'head-chart-bars')]
bodies, glasses = sorted(PART['bodies']), sorted(PART['glasses']); seen = set(); people = []
bag = []
while len(people) < 1000:
    if not bag: bag = heads[:]; r.shuffle(bag)
    k = (r.choice(bodies), bag.pop(), r.choice(glasses))
    if k in seen: continue
    seen.add(k); people.append(k)
# the building is 30 windows by 34 with a hole for the clock. the last two lights are a mug and an owl
COLS, ROWS, GAP = 30, 34, (12, 9, 5, 4); cells = [(c, y) for y in range(ROWS) for c in range(COLS) if not (GAP[0] <= c < GAP[0] + GAP[2] and GAP[1] <= y < GAP[1] + GAP[3])]
LAST = {cells.index((22, 21)): ('body-computerblue', 'head-mug', 'glasses-square-black'), cells.index((7, 27)): ('body-teal', 'head-owl', 'glasses-square-honey')}
for i, k in LAST.items():
    if k in seen: people[people.index(k)] = people[i]
    people[i] = k
def sprite(k):
    g = folk.grid([PART['bodies'][k[0]], PART['heads'][k[1]], PART['glasses'][k[2]]]); a = np.zeros((32, 32, 4), np.uint8)
    for y in range(32):
        for x in range(32):
            if g[y][x]: a[y, x] = [int(g[y][x][i:i + 2], 16) for i in (4, 2, 0)] + [255]
    return a
at = np.zeros((25 * 32, 40 * 32, 4), np.uint8)
for i, k in enumerate(people): y, x = divmod(i, 40); at[y * 32:y * 32 + 32, x * 32:x * 32 + 32] = sprite(k)
cv2.imwrite(OUT + '/atlas.png', at)
# when each light goes out. m = minutes after nine for launch day, then days. the last two never do
order = [i for i in range(1000) if i not in LAST]; r.shuffle(order); order += list(LAST); out = [None] * 1000
for n, i in enumerate(order):
    if n < 333: t = ['minute', round(r.random(), 4)]                 # inside the first minute
    elif n < 500: t = ['three', round(r.random(), 4)]               # by about three
    elif n < 790: t = ['day', round(r.random() ** 1.6, 4)]          # the rest of launch day
    elif n < 985: t = ['weeks', round(r.random() ** 1.3, 4)]        # some time in the first four weeks
    elif n < 998: t = ['five', round(r.random(), 4)]                # week five: a trade or two
    else: t = ['on', 1]                                             # ten or more trades in week five
    out[i] = t
json.dump(dict(people=[[a[5:], b[5:], c[8:]] for a, b, c in people], out=out, cols=COLS, rows=ROWS, gap=GAP), open(OUT + '/crowd.json', 'w'), separators=(',', ':'))
print(len(people), os.path.getsize(OUT + '/atlas.png'), {k: sum(o[0] == k for o in out) for k in ('minute', 'three', 'day', 'weeks', 'five', 'on')})
