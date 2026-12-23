"""who's open. sixteen shops, checked on december 22, 2026.   python3 street.py out.png"""
import sys
from badge import *
SKY, VIO, DEEP = '#8fb4ff', '#b79bff', '#0b1533'
W, H = 1600, 2000; CW, RH, Y0 = 376, 372, 392
# name, facade, awning, sign color, keeper head, body, glasses, new
S = [('objkt', CORAL, CREAM, INK, 'crown', 'body-computerblue', 'square-black', 0), ('fxhash', 0, 'aug 17'), ('teia', MINT, PINK, INK, 'flower', 'body-red', 'square-black', 0), ('aleatory', SUN, CORAL, INK, 'crystalball', 'body-purple', 'square-red', 1),
     ('foundation', 0, 'april'), ('art blocks', PINK, INK, INK, 'abstract', 'body-gold', 'square-black', 0), ('seeded', '#5ed06a', CREAM, INK, 'bonsai', 'body-orange', 'square-blue', 1), ('superrare', CREAM, CORAL, INK, 'steak', 'body-teal', 'square-black', 0),
     ('tezonia', VIO, SUN, INK, 'house', 'body-green', 'square-yellow-saturated', 1), ('manifold', SKY, INK, INK, 'vent', 'body-red', 'square-black', 0), ('nifty gateway', 0, 'this year'), ('bootloader', SUN, INK, INK, 'laptop', 'body-peachy-B', 'square-black', 0),
     ('teztree', MINT, CORAL, INK, 'fir', 'body-gold', 'square-red', 1), ('editart', 2, 'piero'), ('256art', CORAL, SUN, INK, 'calculator', 'body-purple', 'square-black', 0), ('the wall', SKY, CORAL, INK, 'wall', 'body-green', 'square-black', 1)]
def shop(i, q):
    r, c = divmod(i, 4); x, y = 24 + c * (CW + 16), Y0 + r * RH; w, h = CW, RH - 30; n = q[0]; z = min(66, (w - 44) / (len(n) * .5)); s = []
    if q[1] in (0, 2):
        cand = q[1] == 2; s += [R(x, y, w, h, '#1d2c62'), R(x, y, w, 88, '#17244f'), T(x + w / 2, y + 63, n, z, 700, '#5d73b8' if not cand else CREAM, 'middle', sp=-.035 * z), R(x + 26, y + 112, w - 52, h - 112, '#0f1a40')]
        if cand: s += [f'<circle cx="{x+w/2}" cy="{y+214}" r="86" fill="{SUN}" opacity=".14"/><circle cx="{x+w/2}" cy="{y+214}" r="52" fill="{SUN}" opacity=".22"/>', R(x + w / 2 - 15, y + 236, 30, 62, CREAM), f'<path d="M{x+w/2} {y+178}C{x+w/2+22} {y+206} {x+w/2+14} {y+230} {x+w/2} {y+230}C{x+w/2-14} {y+230} {x+w/2-22} {y+206} {x+w/2} {y+178}Z" fill="{SUN}"/>', T(x + w / 2, y + h - 16, 'for piero', 34, 500, CREAM, 'middle', sp=-.6)]
        else: s += [f'<g transform="rotate(-3 {x+w/2} {y+226})">{R(x + w/2 - 104, y + 178, 208, 98, "#cfc6ad")}{T(x + w/2, y + 218, "closed", 40, 700, INK, "middle", sp=-1.2)}{T(x + w/2, y + 258, q[2], 36, 500, INK, "middle", sp=-.8)}</g>']
        return ''.join(s)
    _, f, a, ink, hd, b, g, new = q; s += [R(x, y, w, h, f), T(x + w / 2, y + 63, n, z, 700, ink, 'middle', sp=-.035 * z), R(x + 26, y + 112, w - 52, h - 112, '#ffe9a8')]
    k = 7; sw = (w - 28) / k; s += [f'<path d="M{x+14+j*sw} {y+88}h{sw}v40a{sw/2} 20 0 0 1 {-sw} 0z" fill="{a if j % 2 == 0 else PAPER}"/>' for j in range(k)]
    z2 = 6; s += [f'<image href="{N(hd, b, "none", g)}" x="{x+w/2-16*z2}" y="{y+h-32*z2}" width="{32*z2}" height="{32*z2}" {PIX}/>']
    if new: s += [f'<g transform="rotate(9 {x+w-40} {y+186})"><circle cx="{x+w-44}" cy="{y+190}" r="47" fill="{CORAL if f != CORAL else SUN}"/>{T(x+w-44, y+203, "new", 41, 700, CREAM if f != CORAL else INK, "middle", sp=-1.2)}</g>']
    return ''.join(s)
def scene():
    s = [R(0, 0, W, H, INK), T(48, 214, "who's open.", 246, 700, CREAM, sp=-12), T(56, 344, 'we walked the whole street to check.', 82, 500, SUN, sp=-2.8), O(1468, 132, 84, CREAM), O(1440, 112, 15, '#eadbb2'), O(1492, 158, 21, '#eadbb2'), O(1496, 96, 10, '#eadbb2')]
    for r in range(4): y = Y0 + (r + 1) * RH - 30; s += [R(0, y, W, 14, '#4a61ad'), R(0, y + 14, W, 16, DEEP)]
    s += [shop(i, q) for i, q in enumerate(S)]
    s += [T(48, 1962, '12 lights on, and five of them are new.', 78, 700, CREAM, sp=-2.8)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/sr.png')]); Image.open('/tmp/sr.png').convert('RGB').quantize(256, dither=0).save(sys.argv[1])
