"""the holiday special: a tv dinner. one office noun, one team moon, two cents.   python3 special.py out.png [plain]"""
import sys, math
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from badge import *
from coin import penny
W, H = 1600, 2000
RED, FOIL, RIM, WELL, DEEP = '#c92c12', '#d7dce6', '#f3f5fa', '#c2c9d6', '#9aa4b8'
im = lambda h, b, g, x, y, z, a='none': f'<image href="{N(h, "body-" + b, "accessory-" + a if a != "none" else "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
rr = lambda x, y, w, h, r, c, e='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {e}/>'
def well(x, y, w, h, c, r=64):
    """a pressed compartment: a dark edge at the top, a light one at the bottom, and whatever's for dinner"""
    return rr(x - 12, y - 12, w + 24, h + 24, r + 12, RIM) + rr(x, y, w, h, r, DEEP) + rr(x + 6, y + 18, w - 12, h - 24, r - 6, c)
def scene():
    s = [R(0, 0, W, H, RED)]
    s += [T(60, 232, 'the holiday', 246, 700, CREAM, sp=-12), T(60, 452, 'special.', 246, 700, SUN, sp=-12)]
    x, y, w, h = 60, 556, 1480, 1010                                              # the tray
    s += [rr(x + 18, y + 26, w, h, 96, '#8a1c0a'), rr(x, y, w, h, 96, FOIL), rr(x + 16, y + 16, w - 32, h - 32, 82, RIM), rr(x + 26, y + 26, w - 52, h - 52, 74, FOIL)]
    s += [''.join(f'<path d="M{x+150+i*42} {y+7}v9M{x+150+i*42} {y+h-16}v9" stroke="{DEEP}" stroke-width="4"/>' for i in range(29))]
    s += [well(124, 622, 790, 878, '#79d3bd'), well(976, 622, 500, 410, '#0b1533'), well(976, 1090, 500, 410, '#ffeecb')]
    z = 22; s += [im('fax-machine', 'computerblue', 'red', 519 - 16 * z, 1494 - 32 * z, z)]
    s += [O(1040 + (i * 173) % 390, 680 + (i * 97) % 220, 4 if i % 3 else 6, '#ffeecb') for i in range(13)]
    z = 11.2; s += [im('moon', 'gold', 'black', 1226 - 16 * z, 1026 - 32 * z, z)]
    s += [penny(1106, 1303, 112, 'brain', 'ONE CENT', 'OFFICE NOUN', '2026', -10, shadow=False), penny(1346, 1303, 112, 'queencrown', 'ONE CENT', 'NOUNS MONEY', '2026', 9, shadow=False)]
    s += [T(60, 1690, 'one office noun. one team moon. two cents.', 74, 700, CREAM, sp=-3), T(60, 1794, 'send a solana address. ready in about five minutes.', 60, 500, CREAM, sp=-2)]
    s += [T(60, 1930, 'free, one each. there are about 450.', 60, 700, SUN, sp=-2.2)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/sp.png')]); Image.open('/tmp/sp.png').convert('RGB').quantize(255, dither=0).save(sys.argv[1])
