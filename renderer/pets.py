"""the pets department.   python3 pets.py poster out.png · python3 pets.py badge out.png "mochi" cat "head of sitting on things" ['#color']"""
import sys
from badge import *
SKY, VIO, DEEP = '#8fb4ff', '#b79bff', '#0b1533'
W, H = 1600, 2000
A = {'cat': ('cat', 'body-computerblue', 'square-black'), 'dog': ('dog', 'body-red', 'square-black'), 'rabbit': ('rabbit', 'body-green', 'square-red'), 'duck': ('duck', 'body-teal', 'square-blue'), 'fish': ('goldfish', 'body-purple', 'square-black'), 'snake': ('green-snake', 'body-orange', 'square-red'), 'mouse': ('mouse', 'body-gold', 'square-black'), 'frog': ('frog', 'body-red', 'square-yellow-saturated'), 'chicken': ('chicken', 'body-computerblue', 'square-black'), 'horse': ('horse-deepfried', 'body-gold', 'square-black'), 'otter': ('otter', 'body-teal', 'square-red'), 'owl': ('owl', 'body-red', 'square-blue'), 'lizard': ('chameleon', 'body-purple', 'square-red'), 'crab': ('crab', 'body-teal', 'square-black'), 'raven': ('raven', 'body-gold', 'square-red')}
def pet(k, x, y, z): h, b, g = A[k]; return f'<image href="{N(h, b, "none", g)}" x="{x}" y="{y}" width="{32*z}" height="{32*z}" {PIX}/>'
def poster():
    s = [R(0, 0, W, H, '#5ed06a'), T(48, 220, 'bring your pet', 240, 700, INK, sp=-11.6), T(48, 440, 'to work.', 240, 700, INK, sp=-11.6)]
    J = [('cat', 'head of', 'sitting on it'), ('dog', 'front desk'  , '(very good)'), ('rabbit', 'accounts,', 'multiplying'), ('duck', 'quality', 'control'), ('fish', 'forgot', "why it's here"), ('snake', 'cables', '')]
    for i, (k, a, b) in enumerate(J):
        r, c = divmod(i, 3); x, y = 48 + c * 508, 530 + r * 560; col = (SUN, SKY, PINK, CORAL, MINT, VIO)[i]
        s += [R(x + 10, y + 12, 488, 530, '#3fae4c'), R(x, y, 488, 530, col), R(x, y + 392, 488, 138, CREAM), pet(k, x + 68, y + 392 - 352, 11), T(x + 244, y + (446 if b else 476), a, 54, 700, INK, 'middle', sp=-1.9)] + ([T(x + 244, y + 502, b, 54, 700, INK, 'middle', sp=-1.9)] if b else [])
    s += [R(0, 1690, W, 310, INK), T(48, 1808, "reply with its name and what it is.", 92, 700, CREAM, sp=-3.5), T(48, 1920, 'it gets a badge and a job.', 92, 700, SUN, sp=-3.5)]
    return svg(''.join(s), W, H)
def badge(name, k, job, col=SUN):
    z = 30; f = min(250, 1360 / max(1, len(name)) / .5); jw = job.split(); L = [job]
    if len(job) > 24: m = min(range(1, len(jw)), key=lambda i: abs(len(' '.join(jw[:i])) - len(' '.join(jw[i:])))); L = [' '.join(jw[:m]), ' '.join(jw[m:])]
    jz = min(104, 1360 / max(map(len, L)) / .485)
    s = [R(0, 0, W, H, INK), R(700, 0, 70, 190, CORAL), R(830, 0, 70, 190, CORAL), R(116, 150, 1400, 1790, DEEP), R(100, 134, 1400, 1790, CREAM), f'<rect x="640" y="176" width="320" height="46" rx="23" fill="{INK}"/>', R(100, 262, 1400, 1000, col), pet(k, 800 - 16 * z, 1262 - 32 * z, z) if k in A else f'<g transform="translate({800-16*z} {1262-32*z}) scale({z})" shape-rendering="crispEdges">{noun(k)}</g>']
    s += [T(170, 1262 + 60 + f * .74, name, f, 700, INK, sp=-.047 * f)] + [T(176, 1262 + 60 + f * .74 + (138 if set(name) & set("gjpqy") else 118) + i * jz * 1.04, l, jz, 700, CORAL if col != CORAL else BLUE, sp=-.036 * jz) for i, l in enumerate(L)]
    s += [R(170, 1822, 1260, 5, INK), T(170, 1888, 'office noun, pets department', 48, 500, INK, sp=-1.1), T(1430, 1888, 'dec 2026', 48, 500, INK, 'end', sp=-1.1)]
    return svg(''.join(s), W, H)
if __name__ == '__main__':
    k, out = sys.argv[1:3]; a = poster() if k == 'poster' else badge(*sys.argv[3:7])
    shoot([(a, W, H, '/tmp/pt.png')]); Image.open('/tmp/pt.png').convert('RGB').quantize(220, dither=0).save(out)
