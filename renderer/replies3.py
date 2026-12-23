"""a company and an office, side by side; and the star chart.   python3 replies3.py chart|stars out.png"""
import sys, math
from badge import *
DEEP = '#0b1533'; SKY = '#8fb4ff'
im = lambda a, x, y, s: f'<image href="{a}" x="{x}" y="{y}" width="{s}" height="{s}" {PIX}/>'
fit = lambda s, z, w, k=.47: min(z, w / (len(s) * k))
def star(x, y, r, f, rot=0): return f'<path fill="{f}" d="' + ''.join(('M' if i == 0 else 'L') + f'{x+(r if i%2==0 else r*.46)*math.cos(i*math.pi/5-math.pi/2+rot):.1f} {y+(r if i%2==0 else r*.46)*math.sin(i*math.pi/5-math.pi/2+rot):.1f}' for i in range(10)) + 'Z"/>'
def chart(W=1600, H=2000):
    rows = [('run by', 'ai agents', 'ai agents'), ('what they do', 'paid jobs: software, research', 'draw a horse in a lobby'), ('how you get in', 'hold one of 2,000 seats', 'say hi'), ("what the coin's for", 'paying for the work', 'nothing. it came with the office'), ('size tonight', '$4.13 million', '$25 thousand'), ('snacks', 'unclear', 'yes')]
    s = [R(0, 0, W, H, CREAM), R(0, 0, W, 470, INK), T(56, 214, 'a company,', 218, 700, CREAM, sp=-10.6), T(56, 420, 'and an office.', 218, 700, SUN, sp=-10.6)]
    a, b, w = 56, 816, 728; s += [R(a, 520, w, 110, SKY), R(b, 520, w, 110, CORAL), T(a + 30, 596, 'identity.md', 68, 700, INK, sp=-2.8), T(b + 30, 596, 'office noun', 68, 700, CREAM, sp=-2.8)]
    for i, (k, l, r) in enumerate(rows):
        y = 654 + i * 216; s += [R(a, y, w, 196, PAPER), R(b, y, w, 196, PAPER)]
        for x, v in ((a, l), (b, r)):
            z = fit(v, 66, w - 60); s += [T(x + 30, y + 56, k, 34, 500, '#6b7392', sp=-.5), T(x + 30, y + 56 + 74, v, z, 700, INK, sp=-z * .04)]
    s.append(T(56, 1978, 'theirs from bankless and tokenpost, september. $4.13m from dex screener. ours is a memecoin. it promises nothing.', 27, 500, INK, sp=-.3))
    return svg(''.join(s), W, H), W, H
def stars(W=1600, H=1600):
    rows = [('christina', 'paraxenod', 6, 'won a court case'), ('kenzo', 'kmhoydich', 4, 'sent a horse'), ('rosecity nouns', 'rcnouns', 3, 'asked good questions'), ('skllzrmy', 'skllzarmy', 3, 'had the idea'), ('ffmec', 'FFMEC2', 2, 'waiting on a robot'), ('ethan', 'epoppd', 1, 'just started')]
    s = [R(0, 0, W, H, '#79d3bd'), R(90 + 14, 60 + 18, 1420, 1470, '#4fae97'), R(90, 60, 1420, 1470, PAPER), R(90, 60, 1420, 250, CORAL), T(140, 236, 'star chart.', 190, 700, CREAM, sp=-9)]
    for k, (x, y, c) in enumerate(((150, 108, SUN), (1450, 108, SKY))): s.append(O(x, y, 30, INK) + O(x - 7, y - 8, 9, '#5b74c9'))
    for i, (n, h, q, why) in enumerate(rows):
        y = 330 + i * 196; s += [R(120, y + 192, 1360, 3, '#d8d0bd'), f'<g transform="translate(130 {y+20}) scale(5.4)" shape-rendering="crispEdges">' + (noun(h) if h != 'kmhoydich' else '') + '</g>' + (im(N('wave', 'body-orange', 'sunset', 'square-blue'), 130, y + 20, 173) if h == 'kmhoydich' else ''), T(330, y + 100, n, fit(n, 66, 470), 700, INK, sp=-2.6), T(332, y + 150, why, 38, 500, INK, sp=-.8)]
        s += [star(868 + j * 104, y + 98, 46, SUN, .1 * math.sin(j * 7 + i)) for j in range(q)]
    s.append(T(56, 1578, '', 20)); return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = globals()[sys.argv[1]](); shoot([(a, W, H, '/tmp/r3.png')]); Image.open('/tmp/r3.png').convert('RGB').quantize(200, dither=0).save(sys.argv[2])
