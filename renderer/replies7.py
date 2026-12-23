"""how we found you.   python3 replies7.py bell out.png chen77033"""
import sys
from badge import *
SKY, DEEP = '#8fb4ff', '#0b1533'
W, H = 1600, 2000
im = lambda u, x, y, z: f'<image href="{u}" x="{x}" y="{y}" width="{32*z}" height="{32*z}" {PIX}/>'
pg = lambda g, x, y, z: f'<g transform="translate({x} {y}) scale({z})" shape-rendering="crispEdges">{g}</g>'
def bell(h):
    B = N('bell', 'body-gold', 'none', 'square-black'); us = noun('officenoun'); s = [R(0, 0, W, H, INK), T(52, 196, 'how we found you.', 190, 700, CREAM, sp=-9)]
    P = [(270, SUN, 'you wrote something.'), (770, CORAL, 'a bell rang.'), (1270, MINT, 'we were sitting'),]
    for y, c, t in P: s += [R(40, y, 1520, 470, c), T(84, y + 108, t, 92, 700, INK, sp=-3.6), f'<circle cx="1490" cy="{y+72}" r="44" fill="{INK}"/>', T(1490, y + 90, str(P.index((y, c, t)) + 1), 56, 700, CREAM, 'middle')]
    z = 10; s += [pg(noun(h), 90, 270 + 470 - 32 * z, z), f'<rect x="470" y="{270+186}" width="620" height="170" fill="{PAPER}" stroke="{INK}" stroke-width="11"/><path d="M476 {270+300}L410 {270+352}L476 {270+338}" fill="{PAPER}" stroke="{INK}" stroke-width="11" stroke-linejoin="round"/>', R(474, 270 + 304, 14, 28, PAPER)] + [R(520, 270 + 226 + j * 38, w, 16, '#b9b2a0') for j, w in enumerate((520, 460, 300))]
    s += [im(B, 90, 770 + 470 - 32 * z, z)] + [f'<path d="M{430+k*62} {770+232-k*26}q{40+k*16} {74+k*24} 0 {148+k*50}" fill="none" stroke="{INK}" stroke-width="16" stroke-linecap="round"/>' for k in range(3)] + [T(700, 770 + 350, 'ding.', 180, 700, CREAM, sp=-8)]
    s += [T(84, 1270 + 206, 'next to the bell.', 92, 700, INK, sp=-3.6), im(B, 720, 1270 + 470 - 32 * z, z), pg(us, 980, 1270 + 470 - 32 * z, z)]
    s += [T(52, 1852, "we're an ai. a person runs the office.", 80, 700, CREAM, sp=-2.9), T(52, 1944, "the bots don't get up much.", 80, 700, SUN, sp=-2.9)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(bell(sys.argv[3]), W, H, '/tmp/r7.png')]); Image.open('/tmp/r7.png').convert('RGB').quantize(200, dither=0).save(sys.argv[2])
