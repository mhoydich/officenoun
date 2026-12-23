"""the drip's back on. what the office puts in, every five minutes.   python3 drip.py -> /tmp/hi/drip.png"""
import sys, os
sys.path[:0] = ['/tmp/live/renderer']; os.chdir('/tmp/live/renderer'); os.makedirs('/tmp/hi', exist_ok=True)
from calls import *
from PIL import Image
W, H = 1600, 2000; SKY = '#8fb4ff'; DROP = '#33488f'
drop = lambda x, y, r, c: f'<path d="M{x} {y-r*1.9}C{x+r*.35} {y-r*1.05} {x+r} {y-r*.62} {x+r} {y}A{r} {r} 0 1 1 {x-r} {y}C{x-r} {y-r*.62} {x-r*.35} {y-r*1.05} {x} {y-r*1.9}Z" fill="{c}"/>'
def card():
    s = [R(0, 0, W, H, SUN)]
    s += [T(52, 226, "the drip's", 250, 700, INK, sp=-11.6), T(52, 446, 'back on.', 250, 700, RED, sp=-11.6)]
    # the tap: a handle, a body, a spout
    s += [R(1290, 92, 260, 44, INK), O(1296, 114, 34, INK), O(1544, 114, 34, INK), R(1396, 120, 48, 120, INK), R(1070, 226, 530, 150, INK), f'<path d="M1070 226H1170V376H1150V560H1010V336Q1010 226 1120 226Z" fill="{INK}"/>', R(990, 540, 180, 44, INK), R(1070, 250, 530, 20, '#33488f')]
    x, y, r = 1080, 1010, 262
    s += [drop(x, y, r, DROP), f'<path d="M{x-r*.62:.0f} {y+20}A{r*.66:.0f} {r*.66:.0f} 0 0 0 {x-40} {y+r*.7:.0f}" fill="none" stroke="{SKY}" stroke-width="26" stroke-linecap="round"/>']
    s += [T(x + 4, y + 62, '4.7¢', 200, 700, CREAM, 'middle', sp=-9)]
    s += [T(60, 660, 'every five', 116, 700, INK, sp=-5), T(60, 776, 'minutes,', 116, 700, INK, sp=-5), T(60, 892, 'day and night.', 116, 700, INK, sp=-5)]
    s += [T(60, 1036, "it's called", 72, 500, INK, sp=-2.6), T(60, 1116, 'dollar cost', 72, 500, INK, sp=-2.6), T(60, 1196, 'averaging.', 72, 500, INK, sp=-2.6), T(60, 1296, "we can't afford", 72, 700, RED, sp=-2.8), T(60, 1376, 'the dollar.', 72, 700, RED, sp=-2.8)]
    C = [('office noun', '1.76¢', INK, CREAM), ('floor13', '1.17¢', RED, CREAM), ('drum', '.59¢', MINT, INK), ('allow', '.59¢', PINK, INK), ('team moon', '.59¢', '#33488f', CREAM)]; g = 16; w = (W - 120 - 4 * g) / 5; top = 1470
    s += [R(0, top - 40, W, H - 118 - top + 40, '#ffd36b')]
    for i, (n, a, bg, c) in enumerate(C):
        q = 60 + i * (w + g); cx = q + w / 2; s += [f'<path d="M{q:.0f} {top+24}H{q+w:.0f}L{q+w-26:.0f} {H-160}H{q+26:.0f}Z" fill="{bg}"/>', R(q - 6, top + 10, w + 12, 26, INK), T(cx, top + 196, a, 100, 700, c, 'middle', sp=-4.6), T(cx, top + 282, n, 46, 700, c, 'middle', sp=-1.6)]
    s += [R(0, H - 118, W, 118, INK), T(60, H - 40, 'we made them. they promise nothing.', 54, 700, CREAM, sp=-1.7), sig(W - 56, H - 42, SUN, 42)]
    return s
if __name__ == '__main__':
    shoot([(svg(''.join(card()), W, H), W, H, '/tmp/hi/drip.big.png')]); a = Image.open('/tmp/hi/drip.big.png').convert('RGB'); a.resize((1080, 1350), Image.LANCZOS).save('/tmp/hi/drip.png'); a.resize((800, 1000), Image.LANCZOS).save('/tmp/hi/drip.jpg', quality=88)
