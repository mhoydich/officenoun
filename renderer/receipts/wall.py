"""all of them at once.   python3 wall.py out.png"""
import sys, glob
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/receipts']
from calls import *
from PIL import Image
fs = sorted(glob.glob('/tmp/live/public/live/cards/receipt-???.png')); n = len(fs); C = 13; rows = -(-n // C); cw = 1600 / C; ch = cw * 1.25; top, bot = 236, 2000 - 236 - rows * ch
shoot([(svg(''.join([R(0, 0, W, 236, SUN), R(0, 236 + rows * ch, W, 2000, INK), T(46, 172, f'{n} people. {n} receipts.', 138, 700, INK, sp=-6.2), T(50, 1870, 'no two are the same.', 116, 700, CREAM, sp=-4.8), T(50, 1948, 'we checked.', 62, 500, '#8fb4ff', sp=-1.8), sig(1546, 1946, SUN, 50)] + ([R((n % C) * cw, 236 + (rows - 1) * ch, W, ch, CREAM), T((n % C) * cw + cw / 2, 236 + (rows - 1) * ch + 72, 'and', 34, 700, RED, 'middle', sp=-1), T((n % C) * cw + cw / 2, 236 + (rows - 1) * ch + 112, 'you?', 44, 700, RED, 'middle', sp=-1.4)] if n % C else [])), W, H), W, H, '/tmp/wall0.png')])
o = Image.open('/tmp/wall0.png').convert('RGB')
for i, f in enumerate(fs):
    r, c = divmod(i, C); x0, x1 = round(c * cw), round((c + 1) * cw); y0, y1 = round(top + r * ch), round(top + (r + 1) * ch); o.paste(Image.open(f).convert('RGB').resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
print(n, rows, round(236 + rows * ch)); o.quantize(256, dither=0).save(sys.argv[1])
