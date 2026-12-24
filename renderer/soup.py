"""now with soup: 250 hellos, as alphabet soup.   python3 soup.py poster|card|contents OUT.jpg"""
import os, sys, math, random, re
os.environ.setdefault('SHOTDIR', '/tmp/wk/notus/shot'); sys.path[:0] = ['/tmp/live/renderer']
import cv2
from punch import FACE, b64, noun, Shot, CA
HELLO = '0x1fda96405dd8ee22631abcf4f61282eae802012f'
RED, DARK, NAVY, DEEP, CREAM, SUN, CORAL, MINT, PINK = '#c92c12', '#8a1c0a', '#13204d', '#0b1533', '#ffeecb', '#ffb81f', '#ff5f3f', '#79d3bd', '#ff9fb0'
T = lambda x, y, z, t, fill=CREAM, w=700, an='start', fam='J', ex='': f'<text x="{x:.1f}" y="{y:.1f}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
R = lambda x, y, w, h, c, r=0, ex='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {ex}/>'
him = lambda x, y, s, k: f'<image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(k, s))}" style="image-rendering:pixelated"/>'
_t = open('/tmp/live/renderer/safety/tray.svg').read(); VB = re.search(r'viewBox="([^"]+)"', _t).group(1); TRAY = _t[_t.index('>') + 1:_t.rindex('</svg>')]; TR = float(VB.split()[3]) / float(VB.split()[2])
tray = lambda x, y, w: f'<svg x="{x}" y="{y}" width="{w}" height="{w * TR:.1f}" viewBox="{VB}">{TRAY}</svg>'
def bowl(cx, cy, k=1.0, seed=8):
    """a bowl from above. the letters are pasta, and they go round. one of them is short."""
    r = random.Random(seed); o = f'<g transform="translate({cx} {cy}) scale({k})"><ellipse cx="14" cy="30" rx="332" ry="326" fill="{DARK}" opacity=".75"/><circle r="322" fill="#e6e9f0"/><circle r="314" fill="#fbf8f0"/><circle r="276" fill="#cfd5e2"/><circle r="268" fill="#d9541c"/><circle r="262" cy="5" fill="#f0762b"/>'
    o += ''.join(f'<circle cx="{x}" cy="{y}" r="{q}" fill="#f79a4b" opacity=".55"/>' for x, y, q in ((-120, -150, 26), (150, 130, 34), (-170, 90, 20), (60, -215, 16), (205, -70, 18), (-30, 210, 22)))
    widths = {'h': 23, 'e': 22, 'l': 10.5, 'o': 24, 'i': 10.5}; said = 0
    for ring, (rad, n) in enumerate(((226, 12), (172, 9), (118, 6), (64, 3))):
        for q in range(n):
            w = 'hi' if (ring, q) == (1, 6) else 'hello'; said += 1; mid = 2 * math.pi * q / n + ring * .37; tot = sum(widths[c] + 3 for c in w); a = mid - tot / 2 / rad
            for c in w:
                a += (widths[c] + 3) / 2 / rad; x, y = rad * math.sin(a), -rad * math.cos(a); rot = math.degrees(a) + r.uniform(-9, 9); x += r.uniform(-2.5, 2.5); y += r.uniform(-2.5, 2.5)
                o += f'<g transform="translate({x:.1f} {y:.1f}) rotate({rot:.1f})">' + T(1.5, 16, 45, c, '#b3420f', 700, 'middle') + T(0, 13.5, 45, c, '#fff1c9', 700, 'middle') + '</g>'; a += (widths[c] + 3) / 2 / rad
    return o + f'<path d="M-232 -178A292 292 0 0 1 -60 -286" stroke="#fff" stroke-width="13" stroke-linecap="round" fill="none"/></g>'
def star(x, y, r, words, size, rot=-10, c=SUN):
    p = ' '.join(f'{(r if i % 2 else r * .84) * math.sin(math.pi * i / 16):.1f},{-(r if i % 2 else r * .84) * math.cos(math.pi * i / 16):.1f}' for i in range(32)); return f'<g transform="translate({x} {y}) rotate({rot})"><polygon points="{p}" fill="{DARK}" transform="translate(6 9)" opacity=".7"/><polygon points="{p}" fill="{c}"/>' + T(0, size * .34, size, words, NAVY, 700, 'middle', ex='letter-spacing="-2"') + '</g>'
def poster():
    W, H = 1600, 2000; o = R(0, 0, W, H, RED) + T(56, 226, 244, 'now with', CREAM, ex='letter-spacing="-12"') + T(56, 446, 244, 'soup.', SUN, ex='letter-spacing="-12"')
    o += tray(56, 540, 930) + him(1060, 470, 16, ('gold', 'chefhat', 'square-black')) + bowl(1218, 1330, 1.05) + star(1482, 1040, 108, 'new', 74, 9)
    o += T(60, 1300, 92, '250 hellos,', CREAM, ex='letter-spacing="-4"') + T(60, 1396, 92, 'on ethereum.', SUN, ex='letter-spacing="-4"') + T(62, 1480, 46, 'it’s a coin from 2019 that says hello.', CREAM, 500, ex='letter-spacing="-1"') + T(62, 1540, 46, 'that’s all it does.', CREAM, 500, ex='letter-spacing="-1"')
    o += R(0, 1722, W, 278, DEEP) + T(60, 1812, 62, 'the holiday special. free, one each.', CREAM, ex='letter-spacing="-2"') + T(60, 1890, 62, 'officenoun.xyz/special', SUN, ex='letter-spacing="-2"') + T(1540, 1890, 46, '@officenoun', CREAM, 700, 'end')
    return o + T(62, 1952, 25, 'serial no. ' + HELLO, '#8fb4ff', 500, fam="'IBM Plex Mono'") + T(1540, 1952, 30, 'it isn’t worth anything.', '#c9d4ff', 500, 'end'), W, H
def card():
    W, H = 1200, 630; o = R(0, 0, W, H, RED) + T(44, 122, 122, 'now with', CREAM, ex='letter-spacing="-6"') + T(44, 236, 122, 'soup.', SUN, ex='letter-spacing="-6"')
    o += T(48, 330, 47, 'the holiday special.', CREAM, ex='letter-spacing="-1.4"') + T(48, 384, 40, 'free, one each. solana,', CREAM, 500, ex='letter-spacing="-1"') + T(48, 432, 40, 'tezos and ethereum.', CREAM, 500, ex='letter-spacing="-1"') + T(48, 590, 34, 'officenoun.xyz/special', '#ffd9b0', 500)
    return o + tray(664, 26, 500) + him(690, 386, 7, ('gold', 'chefhat', 'square-black')) + bowl(1016, 494, .39) + star(1140, 412, 48, 'new', 33, 9), W, H
def contents():
    W, H = 1600, 900; o = R(0, 0, W, H, RED) + T(56, 146, 128, 'what’s in it.', CREAM, ex='letter-spacing="-5"') + T(1544, 104, 44, '@officenoun', CREAM, 700, 'end') + T(1544, 152, 36, 'free, one each', '#ffd9b0', 500, 'end')
    o += tray(56, 210, 660) + T(60, 752, 46, 'on solana', SUN) + T(60, 798, 28, 'one office noun, one team moon, a hundred', CREAM, 500) + T(60, 838, 28, 'cows, two cents in dollars and two in sol.', CREAM, 500)
    fx, fy, fs = 772, 212, 360; o += R(fx + 9, fy + 11, fs, 340, DARK, 6) + R(fx, fy, fs, 340, NAVY, 6) + R(fx + 13, fy + 13, fs - 26, 314, '#fff') + R(fx + 27, fy + 27, fs - 54, 286, SUN) + him(fx + fs // 2 - 128, fy + 313 - 256, 8, ('redpinkish', 'baseball-gameball', 'square-blue'))
    for dx, n in ((-116, 3), (-38, 5), (40, 4), (118, 2)): o += ''.join(f'<ellipse cx="{fx + fs / 2 + dx}" cy="{664 - 15 * j}" rx="37" ry="14" fill="{CORAL if j % 2 else PINK}" stroke="{NAVY}" stroke-width="5"/>' for j in range(n))
    o += T(fx, 752, 46, 'on tezos', SUN) + T(fx, 798, 28, 'a whole noun with a job in', CREAM, 500) + T(fx, 838, 28, 'town, a hundred el segundos.', CREAM, 500)
    return o + bowl(1366, 420, .62) + star(1502, 236, 62, 'new', 42, 9) + T(1186, 752, 46, 'on ethereum', SUN) + T(1186, 798, 28, 'soup. it says hello', CREAM, 500) + T(1186, 838, 28, 'two hundred and fifty times.', CREAM, 500), W, H
if __name__ == '__main__':
    o, W, H = globals()[sys.argv[1]]()
    with Shot() as h: cv2.imwrite(sys.argv[2], h.svg(W, H, '<defs>' + FACE + '<style>.steam{display:none}</style></defs>' + o, 'soup', False)[..., :3], [1, 91])
