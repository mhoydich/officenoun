"""everybody who works here.   python3 doxxed.py out.png"""
import sys
from badge import *
import spithas
SKY, VIO, DEEP = '#8fb4ff', '#b79bff', '#0b1533'
W, H = 1600, 2000
S = [('crt-bsod', 'body-red', 'square-black', 'the television', 'reads the news', SKY), ('stapler', 'body-teal', 'square-black', 'the stapler', 'snare', PINK), ('trashcan', 'body-red', 'square-yellow-saturated', 'the trash can', 'downbeat', MINT),
     ('gavel', 'body-grayscale-7', 'square-black', 'the gavel', 'the law', CORAL), (None, '', '', 'spithas', 'legs', SUN), ('cloud', 'body-bluegrey', 'square-black', 'the cloud', 'weather, hats', VIO),
     ('mug', 'body-green', 'square-black', 'the mug', 'tink', SUN), ('paperclip', 'body-computerblue', 'square-red', 'the paper clip', "wasn't invited", CREAM), ('mailbox', 'body-gold', 'square-black', 'the mailbox', 'you, mostly', SKY)]
def scene():
    s = [R(0, 0, W, H, INK), T(46, 226, 'fully doxxed.', 262, 700, CREAM, sp=-12.8)]
    for i, (h, b, g, n, j, c) in enumerate(S):
        r, k = divmod(i, 3); x, y, w, hh = 48 + k * 508, 300 + r * 474, 488, 454; s += [R(x, y, w, hh, c)]; z = 9.6
        s += [f'<g transform="translate({x+w/2-16*z} {y+hh-122-32*z}) scale({z})" shape-rendering="crispEdges">{spithas.art()}</g>' if h is None else f'<image href="{N(h, b, "none", g)}" x="{x+w/2-16*z}" y="{y+hh-122-32*z}" width="{32*z}" height="{32*z}" {PIX}/>', R(x, y + hh - 122, w, 122, PAPER), T(x + 22, y + hh - 68, n, 56, 700, INK, sp=-2.1), T(x + 23, y + hh - 22, j, 40, 500, '#a4552f', sp=-.9)]
    s += [T(48, 1828, 'and one person, who runs the place.', 88, 700, CREAM, sp=-3.3), T(48, 1930, "what it's worth is anybody's guess.", 88, 700, SUN, sp=-3.3)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/dx.png')]); Image.open('/tmp/dx.png').convert('RGB').quantize(230, dither=0).save(sys.argv[1])
