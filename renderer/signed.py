"""the contract, signed around the cat, and walked on.   python3 signed.py out.png"""
import sys, math, random
from badge import *
import spithas, contract, base64
FONT = '<style>@font-face{font-family:Yellowtail;src:url(data:font/ttf;base64,' + base64.b64encode(open('/home/claude/pc-two/public/printer/type/yellowtail.ttf','rb').read()).decode() + ')}</style>'
W, H = 1600, 2000
YT = "font-family=\"Yellowtail\""
def paw(x, y, r, z=1.0, c='#33488f', o=.82):
    s = f'<g transform="translate({x} {y}) rotate({r}) scale({z})" fill="{c}" opacity="{o}"><path d="M0 10C-26 10-40 34-34 50C-29 64-12 58 0 58C12 58 29 64 34 50C40 34 26 10 0 10Z"/>'
    for a, b, q in ((-40, -4, -24), (-15, -26, -8), (15, -26, 8), (40, -4, 24)): s += f'<ellipse cx="{a}" cy="{b}" rx="12" ry="17" transform="rotate({q} {a} {b})"/>'
    return s + '</g>'
def scene():
    a = contract.scene(); cat = a.rindex('<ellipse cx="905"'); note = a.rindex('<text', 0, a.rindex("(he won"))
    sig = lambda x, y, z, s, anc='start', r=-4: f'<text x="{x}" y="{y}" {YT} font-size="{z}" fill="#1c3aa8" text-anchor="{anc}" transform="rotate({r} {x} {y})">{s}</text>'
    ink = FONT + sig(150, 1664, 300, 'skll') + sig(1092, 1640, 300, 'rmy')
    paws = ''.join(paw(x, y, r, 1.0) for x, y, r in ((1420, 1850, -46), (1290, 1786, -40), (1340, 1690, -30)))
    top = sig(890, 1096, 190, 'z', 'middle', -6)
    paws = ''.join(paw(x, y, r, .96) for x, y, r in ((1450, 330, 200), (1356, 470, 196), (1452, 600, 190), (1350, 744, 192), (1440, 880, 186), (1330, 1010, 190)))
    stamp = f'<g transform="rotate(-9 930 740)"><rect x="700" y="654" width="470" height="172" fill="none" stroke="{RED}" stroke-width="14"/>{T(932, 786, "signed", 148, 700, RED, "middle", sp=-6)}</g>'
    return a[:cat] + ink + a[cat:note] + top + paws + stamp + T(1560, 1960, "(witnessed, and stepped on.)", 76, 700, INK, 'end', sp=-2.6) + '</svg>'
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/sg.png')]); Image.open('/tmp/sg.png').convert('RGB').quantize(230, dither=0).save(sys.argv[1])
