"""all of them at once.   python3 wall.py out.png"""
import sys, glob
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/receipts']
from calls import *
from PIL import Image
fs = sorted(glob.glob('/tmp/live/public/live/cards/receipt-???.png')); n = len(fs); C = 14; rows = -(-(n + 1) // C); cw = 1600 / C; ch = cw * 1.25; top = 206; end = top + rows * ch
s = [R(0, 0, W, top, SUN), R(0, end - 1, W, 2000, INK), T(46, 154, f'{n} people. {n} receipts.', 134, 700, INK, sp=-6), T(48, 1890, 'no two are the same.', 104, 700, CREAM, sp=-4.2), T(50, 1956, 'we checked.', 54, 500, '#8fb4ff', sp=-1.5), sig(1546, 1954, SUN, 50)]
x, y = (n % C) * cw, top + (n // C) * ch; s += [R(x, y, 1600 - x, ch, CREAM), T(x + (1600 - x) / 2, y + 66, 'and', 32, 700, RED, 'middle', sp=-1), T(x + (1600 - x) / 2, y + 104, 'you?', 42, 700, RED, 'middle', sp=-1.4)]
shoot([(svg(''.join(s), W, H), W, H, '/tmp/wall0.png')]); o = Image.open('/tmp/wall0.png').convert('RGB')
for i, f in enumerate(fs):
    r, c = divmod(i, C); x0, x1 = round(c * cw), round((c + 1) * cw); y0, y1 = round(top + r * ch), round(top + (r + 1) * ch); o.paste(Image.open(f).convert('RGB').resize((x1 - x0, y1 - y0), Image.LANCZOS), (x0, y0))
print(n, rows, round(end)); o.quantize(256, dither=0).save(sys.argv[1])
