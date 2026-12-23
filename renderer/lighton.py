"""somebody's light is on. the empty frame gets their picture in the browser.   python3 lighton.py "christina's" "just because, by plektani art" '#b79bff' out.png"""
import sys
from badge import *
def scene(who, cap, k, W=1600, H=2000):
    s = [R(0, 0, W, H, INK), T(56, 214, who, 236, 700, CREAM, sp=-11.6), T(56, 424, 'light is on.', 236, 700, CREAM, sp=-11.6)]
    x0, w = -40, 1680; Y = lambda x: 520 + 74 * (1 - ((x - 800) / 840) ** 2) + 10 * math.sin(x / 90)
    s.append('<path d="M' + 'L'.join(f'{x} {Y(x):.1f}' for x in range(-40, 1660, 20)) + '" fill="none" stroke="#0a4a40" stroke-width="12"/>')
    cols = [SUN, PINK, CORAL, SUN, SUN, k, SUN, CORAL, PINK, SUN]
    for i, c in enumerate(cols):
        x = 76 + i * 161; y = Y(x); big = c == k; r = 46 if big else 27
        if big: s.append(''.join(f'<path d="M{x} {y+44}L{x+190*math.cos(a):.0f} {y+44+190*math.sin(a):.0f}L{x+190*math.cos(a+.16):.0f} {y+44+190*math.sin(a+.16):.0f}Z" fill="{k}" opacity=".32"/>' for a in [q * math.pi / 8 for q in range(16)]))
        s.append(R(x - 10, y - 4, 20, 22, '#0a4a40') + f'<ellipse cx="{x}" cy="{y+18+r*1.1:.0f}" rx="{r}" ry="{r*1.25:.0f}" fill="{c}"/>' + (f'<ellipse cx="{x-14}" cy="{y+r*.95:.0f}" rx="9" ry="17" fill="#fff" opacity=".8" transform="rotate(20 {x-14} {y+r*.95:.0f})"/>' if big else ''))
    fx, fy, fs = 270, 740, 1060; s += [R(fx - 34 + 16, fy - 34 + 20, fs + 68, fs + 68, '#0a1230'), R(fx - 34, fy - 34, fs + 68, fs + 68, CREAM), R(fx - 8, fy - 8, fs + 16, fs + 16, INK), R(fx, fy, fs, fs, '#2c4085')]
    s += [T(56, 1928, cap, 62, 500, CREAM, sp=-1.6), T(56, 1984, '', 40)]
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = scene(*sys.argv[1:4]); shoot([(a, W, H, '/tmp/lo.png')]); Image.open('/tmp/lo.png').convert('RGB').quantize(200, dither=0).save(sys.argv[4])
