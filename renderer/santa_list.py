"""the office secret santa list: who sent us whose address.   python3 santa_list.py out.png"""
import sys
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from special import *
from badge import sig
W, H = 1600, 2000
ROWS = [('shinbyy', "0xde.eth's", 'bell', 'yellow', 'red', '#ff9fb0'), ('0xde.eth', "randaaa's", 'fir', 'red', 'black', '#8fb4ff'), ('randaaa', "marconah's", 'cookie', 'teal', 'honey', '#ffb81f'), ('marconah', "a mystery guest's", 'snowman', 'purple', 'blue', '#79d3bd'), ('syris', "k.anox's", 'gnome', 'grass' if 0 else 'green', 'black', '#b79bff'), ('k.anox', "syris's", 'pie', 'magenta', 'yellow-saturated', '#ff5f3f')]
def gift(x, y, c, r, s=1.0):
    return f'<g transform="translate({x} {y}) scale({s})"><rect x="-52" y="-30" width="104" height="84" fill="{c}"/><rect x="-60" y="-52" width="120" height="30" fill="{c}"/><rect x="-60" y="-24" width="120" height="6" fill="#0b1533" opacity=".18"/><rect x="-12" y="-52" width="24" height="106" fill="{r}"/><path d="M0 -52c-46 -52 -78 -8 0 0c78 -8 46 -52 0 0" fill="none" stroke="{r}" stroke-width="14" stroke-linejoin="round"/></g>'
def scene():
    s = [R(0, 0, W, H, '#ffeecb'), T(56, 232, 'secret santa.', 244, 700, '#c92c12', sp=-12), T(64, 330, 'who sent us whose address, around ten to twelve today.', 57, 700, INK, sp=-2)]
    y0, h = 392, 228
    for i, (a, b, head, body, gl, bg) in enumerate(ROWS):
        y = y0 + i * h; mid = y + h / 2
        s += [R(0, y, 300, h, bg), R(0, y + h - 4, W, 4, INK)]
        z = 6.4; s += [im(head, body, gl, 150 - 16 * z, y + h - 4 - 32 * z, z)]
        s += [T(340, mid + 26, a, 88, 700, INK, sp=-3), gift(842, mid - 2, bg, '#13204d' if bg != '#33488f' else CREAM, .92)]
        s += [T(950, mid + 24, b, 76 if len(b) > 14 else 88, 700, '#c92c12', sp=-3)]
    s += [R(0, y0, W, 4, INK), R(0, 1764, W, 236, INK), T(60, 1862, "it's one each, and they've all had theirs.", 66, 700, CREAM, sp=-2.4), T(60, 1946, 'lovely bit of admin though.', 58, 500, CREAM, sp=-1.8), sig(1540, 1946, SUN, 50)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/ss.png')]); Image.open('/tmp/ss.png').convert('RGB').quantize(255, dither=0).save(sys.argv[1])
