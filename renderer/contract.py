"""the contract, with a cat on it.   python3 contract.py out.png"""
import sys
from badge import *
import spithas
W, H = 1600, 2000
def scene():
    M = lambda x, y, z, s, c=INK, w=600: T(x, y, s, z, w, c, fam='Plex', sp=-z * .02)
    row = lambda y, k, v: M(150, y, 34, k, '#7d7663', 500) + M(150, y + 74, 62, v) + R(150, y + 100, 1300, 4, '#d8d0bd')
    s = [R(0, 0, W, H, '#8fb4ff'), f'<g transform="rotate(-1.6 800 1000)">{R(96, 104, 1430, 1810, "#6f93dd")}{R(76, 84, 1430, 1810, PAPER)}']
    s += [T(146, 270, 'the contract.', 190, 700, INK, sp=-9), R(150, 316, 1300, 12, INK)]
    s += [row(400, 'NAME', 'skllzrmy'), row(560, 'POSITION', 'detective, missing cats'), row(720, 'STARTS', 'just now'), row(880, 'ENDS', 'never, or somebody better'), row(1040, 'PAY', 'the respect of cats (unlikely)')]
    s += [M(150, 1290, 34, 'SIGN HERE', '#7d7663', 500), R(150, 1690, 1300, 6, INK), M(150, 1744, 34, 'press hard. there are three copies.', '#7d7663', 500), '</g>']
    z = 24; s += [f'<ellipse cx="905" cy="1700" rx="330" ry="26" fill="#13204d" opacity=".16"/><g transform="translate({900-16*z} {1706-32*z}) scale({z})" shape-rendering="crispEdges">{spithas.art()}</g>']
    s += [T(1560, 1960, "(he won't move.)", 76, 700, INK, 'end', sp=-2.6)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/ct.png')]); Image.open('/tmp/ct.png').convert('RGB').quantize(220, dither=0).save(sys.argv[1])
