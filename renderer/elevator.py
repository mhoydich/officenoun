"""why the 13th floor.   python3 elevator.py out.png"""
import sys
from badge import *
W, H = 1600, 2000
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
def scene():
    s = [R(0, 0, W, H, '#33488f'), R(0, 1820, W, 180, INK)]
    x, y, w, h = 910, 90, 600, 1640; s += [f'<rect x="{x+16}" y="{y+22}" width="{w}" height="{h}" rx="44" fill="#0b1533" opacity=".5"/><rect x="{x}" y="{y}" width="{w}" height="{h}" rx="44" fill="#c9a24b"/><rect x="{x+18}" y="{y+18}" width="{w-36}" height="{h-36}" rx="30" fill="#e3c36c"/>']
    s += [''.join(O(x + a, y + b, 13, '#a9823a') + f'<path d="M{x+a-8} {y+b}h16" stroke="#7a5b22" stroke-width="4"/>' for a in (50, w - 50) for b in (50, h - 50))]
    s += [R(x + 110, y + 92, w - 220, 156, '#0b1533'), T(x + w / 2, y + 214, '13', 128, 700, '#ff5f3f', 'middle', sp=-2)]
    B = ['16', '17', '14', '15', '12', '13', '10', '11', '8', '9']
    for i, b in enumerate(B):
        cx, cy = x + 180 + (i % 2) * 240, y + 390 + (i // 2) * 250; on = b == '13'
        s += [O(cx, cy + 8, 98, '#a9823a'), O(cx, cy, 98, SUN if on else '#fbf8f0'), f'<circle cx="{cx}" cy="{cy}" r="82" fill="none" stroke="{"#ff5f3f" if on else "#d8d0bd"}" stroke-width="{12 if on else 6}"/>', T(cx, cy + 32, b, 92, 700, INK, 'middle', sp=-3)]
    s += [T(60, 250, 'most', 176, 700, CREAM, sp=-8.2), T(60, 414, 'buildings', 176, 700, CREAM, sp=-8.2), T(60, 578, 'skip it.', 176, 700, CREAM, sp=-8), T(60, 840, 'we put the', 122, 700, SUN, sp=-5.2), T(60, 956, 'window there.', 122, 700, SUN, sp=-5.2)]
    z = 21; s += [im('cloud', 'bluegrey', 'black', 420 - 16 * z, 1822 - 32 * z, z), sig(60, 1944, CREAM, 52, 'start', 'officenoun.xyz/13')]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/el.png')]); Image.open('/tmp/el.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
