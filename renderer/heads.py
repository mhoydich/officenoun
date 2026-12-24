"""we've run out of heads: the three heads four people share.   python3 heads.py out.png"""
import sys, json
OUT = sys.argv[1]; sys.argv = ['heads']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
from show import text, fit, cast, HEAD, BODY, SPEC, np, cv2
from floors import shoot, svg
from collections import defaultdict
O = {int(k): v for k, v in json.load(open('/tmp/private/orders.json')).items()}; g = defaultdict(list)
for n in sorted(O): g[HEAD[n]].append(n)
rows = [('bonsai', 'four bonsai trees'), ('flower', 'four flowers'), ('index-card', 'four index cards')]
for h, _ in rows: assert len(g[h]) == 4, (h, len(g[h]))
W, H, Z = 1600, 2000, 9; S = 32 * Z; PINK, NAVY, CREAM, SUN, PAPER, RED = '#ff9fb0', '#13204d', '#ffeecb', '#ffb81f', '#fbf8f0', '#c92c12'
Y = [850, 1260, 1670]                                    # where everybody's feet are
o = [f'<rect width="{W}" height="{H}" fill="#79d3bd"/>', f'<text x="58" y="190" font-family="Jost" font-weight="700" font-size="166" fill="{NAVY}" letter-spacing="-7">we’ve run out</text><text x="58" y="346" font-family="Jost" font-weight="700" font-size="166" fill="{NAVY}" letter-spacing="-7">of heads.</text>',
     f'<text x="1542" y="292" font-family="Jost" font-weight="700" font-size="46" fill="{NAVY}" text-anchor="end">{len(O)} names.</text><text x="1542" y="346" font-family="Jost" font-weight="500" font-size="46" fill="{NAVY}" text-anchor="end">254 heads.</text>']
for (h, cap), y, c in zip(rows, Y, ('#1f5a4c', '#33488f', RED)):
    o += [f'<rect x="40" y="{y-S-60}" width="{W-80}" height="{S+60}" fill="{c}"/>', f'<rect x="40" y="{y}" width="{W-80}" height="62" fill="{NAVY}"/>', f'<rect x="40" y="{y}" width="{W-80}" height="8" fill="{SUN}"/>', f'<text x="66" y="{y-S-10}" font-family="Jost" font-weight="700" font-size="38" fill="{CREAM}">{cap}.</text>']
o += [f'<text x="58" y="1842" font-family="Jost" font-weight="700" font-size="60" fill="{NAVY}">as far as we know, none of them have met.</text>', f'<text x="58" y="1940" font-family="Jost" font-weight="500" font-size="44" fill="{NAVY}">look for yours: officenoun.xyz/photo</text>', f'<text x="1542" y="1940" font-family="Jost" font-weight="700" font-size="46" fill="{NAVY}" text-anchor="end">@officenoun</text>']
shoot([(svg(''.join(o), W, H), W, H, '/tmp/crt/heads.png')]); im = cv2.imread('/tmp/crt/heads.png')[:, :, :3].copy()
for (h, _), y in zip(rows, Y):
    for k, n in enumerate(g[h]):
        cx = 40 + (W - 80) * (2 * k + 1) // 8; cast(h, BODY[(n // 6 + n) % 6], SPEC[(n // 6 + n) % 6], Z).on(im, cx - S // 2, y - S)
        nm = O[n]['name']; t = text(nm, fit(nm, 36, 330, low=20), CREAM, sp=0); t.on(im, cx - t.wd // 2 - 8, y + 46 - t.up)
cv2.imwrite(OUT, im); print(OUT, im.shape, [[O[n]['name'] for n in g[h]] for h, _ in rows])
