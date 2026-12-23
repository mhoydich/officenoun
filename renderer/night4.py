"""three replies: number two to go, a tenth of a cent, and the doors opening.   python3 night4.py two|tenth|ding out.png"""
import sys, math, random
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from badge import *
W, H = 1600, 2000
im = lambda h, b, g, x, y, z, a='none': f'<image href="{N(h, "body-" + b, "accessory-" + a if a != "none" else "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
rr = lambda x, y, w, h, r, c, e='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {e}/>'
hand = lambda x, y, s, z, c=INK, a='start': f'<text x="{x}" y="{y}" font-family="Plex" font-weight="600" font-size="{z}" letter-spacing="{-z*.02:.1f}" fill="{c}" text-anchor="{a}">{s}</text>'
def two():
    s = [R(0, 0, W, H, '#b79bff'), T(56, 268, 'number two,', 262, 700, INK, sp=-12.6), T(56, 510, 'to go.', 262, 700, INK, sp=-12.6)]
    s += [R(0, 1500, W, 500, INK), R(0, 1470, W, 40, CREAM)]                                                     # the pass
    s += [f'<g transform="translate({1120-256} {1472-32*17.4}) scale(17.4)" shape-rendering="crispEdges">{noun("paraxenod")}</g>']
    s += [R(0, 610, 800, 46, '#c2c9d6'), R(0, 610, 800, 10, '#f3f5fa'), R(0, 646, 800, 10, '#9aa4b8')]            # the ticket rail
    s += [f'<g transform="rotate(-2.5 400 640)">{R(134, 652, 560, 700, "#8f70d8")}{R(118, 636, 560, 700, PAPER)}' + hand(398, 730, 'the pineapple case', 40, '#8a836f', 'middle') + R(158, 758, 480, 4, INK) + hand(158, 844, 'for', 40, '#8a836f') + hand(158, 906, 'sansfomo.tez', 62) + hand(158, 1010, '1 x', 40, '#8a836f') + hand(158, 1072, 'liquidated #1', 58) + hand(158, 1130, 'glitch, extra glitch', 40, '#8a836f') + R(158, 1170, 480, 4, INK) + hand(158, 1246, 'total', 44) + hand(638, 1246, 'free', 58, '#c92c12', 'end') + '</g>']
    s += ['<ellipse cx="1370" cy="1462" rx="130" ry="20" fill="#0b1533" opacity=".25"/>', '<path d="M1262 1450A108 108 0 0 1 1478 1450Z" fill="#ffb81f"/>', R(1244, 1446, 252, 26, '#c98d0a'), O(1370, 1334, 18, INK), '<path d="M1232 1330l-46-34M1262 1278l-26-54M1508 1330l46-34M1478 1278l26-54" stroke="#13204d" stroke-width="14" stroke-linecap="round"/>'] if False else []
    s += [T(60, 1660, 'christina makes it and', 106, 700, CREAM, sp=-4.6), T(60, 1776, 'sends it to you herself.', 106, 700, SUN, sp=-4.6), T(60, 1928, 'glitch art by @paraxenod', 56, 500, CREAM, sp=-1.4), sig(1540, 1928, CREAM, 46)]
    return s
def tenth():
    s = [R(0, 0, W, H, '#ffeecb'), T(56, 232, 'results are in.', 232, 700, INK, sp=-11), T(58, 356, 'the holiday special, as of 11:31pm', 78, 500, INK, sp=-2.6)]
    x0, y0, w, h = 60, 430, 1480, 1050; s += [R(x0 + 14, y0 + 18, w, h, '#d8c697'), R(x0, y0, w, h, INK), R(x0 + 20, y0 + 20, w - 40, h - 40, '#0b1533')]
    base = y0 + h - 118; k = 330                                                                                   # pixels to a cent, starting from nought
    s += [''.join(R(x0 + 130, base - i * k, 920, 3, '#33488f') + hand(x0 + 112, base - i * k + 14, f'{i}¢', 44, '#8fb4ff', 'end') for i in range(3))]
    a, b = 2.0 * k, 2.09 * k
    s += [R(x0 + 200, base - a, 330, a, '#bd6431'), R(x0 + 640, base - b, 330, b - 3, '#bd6431'), R(x0 + 640, base - b, 330, b - a, SUN), hand(x0 + 365, base + 62, 'yesterday', 42, CREAM, 'middle'), hand(x0 + 805, base + 62, 'tonight', 42, CREAM, 'middle')]
    s += [f'<path d="M{x0+990} {base-b+2}V{base-a-2}" stroke="{SUN}" stroke-width="6"/>', hand(x0 + 1012, base - b + 28, '+0.09¢', 56, SUN)]
    z = 15; s += [im('chart-bars', 'red', 'black', 1290 - 16 * z, y0 + h - 20 - 32 * z, z, 'tie-black-on-white')]
    s += [T(60, 1624, 'up about a tenth of a cent.', 116, 700, INK, sp=-5), T(60, 1742, "we'd like to thank the whole team.", 86, 700, '#c92c12', sp=-3.4)]
    s += [T(60, 1862, "that's from your own screenshot: $0.02, +4.39%.", 58, 500, INK, sp=-1.6), T(60, 1938, "it's mostly solana's doing.", 58, 500, INK, sp=-1.6), sig(1540, 1938, INK, 46)]
    return s
def ding():
    random.seed(13); s = [R(0, 0, W, H, '#33488f')]
    s += [R(180, 60, 1240, 190, '#0b1533'), T(800, 214, '13', 176, 700, '#ff5f3f', 'middle', sp=-4), f'<path d="M560 176l46-66 46 66Z" fill="#ff5f3f"/><path d="M948 176l46-66 46 66Z" fill="#ff5f3f"/>']
    x, y, w, h = 120, 300, 1360, 1290; s += [R(x, y, w, h, '#c9a24b'), R(x + 34, y + 34, w - 68, h - 34, '#0b1533')]
    ix, iw = x + 34, w - 68; s += [R(ix, y + 34, 176, h - 34, '#e3c36c'), R(ix + iw - 176, y + 34, 176, h - 34, '#e3c36c'), R(ix + 168, y + 34, 8, h - 34, '#a9823a'), R(ix + iw - 176, y + 34, 8, h - 34, '#a9823a')]
    X, Y, WW, HH = ix + 176, y + 34, iw - 352, h - 34; s += [f'<clipPath id="v"><rect x="{X}" y="{Y}" width="{WW}" height="{HH}"/></clipPath><g clip-path="url(#v)">', R(X, Y, WW, HH, '#22356f'), R(X + 60, Y + 70, WW - 120, 700, CREAM), R(X + 86, Y + 96, WW - 172, 648, '#0b1533')]
    s += [R(X + 86 + random.random() * (WW - 190), Y + 100 + random.random() * 420, 7, 7, '#fbf8f0', f'opacity="{.4 + .6 * random.random():.2f}"') for _ in range(70)]
    cx = X + 86
    while cx < X + WW - 90: bw = random.choice((56, 72, 90)); bh = random.randint(90, 230); bw = min(bw, X + WW - 86 - cx); s.append(R(cx, Y + 744 - bh, bw, bh, '#1b2b66')); s += [R(cx + 12 + i * 22, Y + 744 - bh + 18 + j * 34, 10, 14, '#ffb81f', f'opacity="{random.choice((0, .3, .9))}"') for i in range(max(1, (bw - 14) // 22)) for j in range(max(1, (bh - 24) // 34))]; cx += bw
    s += [O(X + WW - 230, Y + 230, 64, '#ffeecb'), R(X + WW / 2 - 7, Y + 96, 14, 648, CREAM), R(X, Y + HH - 150, WW, 150, '#c92c12'), R(X, Y + HH - 150, WW, 12, '#8a1c0a')]
    z = 23; s += [im('cloud', 'bluegrey', 'black', X + WW / 2 - 16 * z, Y + HH - 32 * z, z), '</g>', R(0, 1590, W, 410, INK), R(0, 1590, W, 22, '#c9a24b')]
    s += [T(60, 1806, 'ding.', 240, 700, SUN, sp=-12), T(1540, 1740, 'somebody pressed it.', 78, 700, CREAM, 'end', sp=-3), T(1540, 1828, 'please mind the gap.', 78, 700, CREAM, 'end', sp=-3), T(60, 1944, 'officenoun.xyz/13', 52, 700, CREAM, sp=-1.4), sig(1540, 1944, CREAM, 46)]
    return s
if __name__ == '__main__': k, out = sys.argv[1:3]; shoot([(svg(''.join(dict(two=two, tenth=tenth, ding=ding)[k]()), W, H), W, H, '/tmp/n4.png')]); Image.open('/tmp/n4.png').convert('RGB').quantize(255, dither=0).save(out)
