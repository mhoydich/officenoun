"""found: the ocean came home by itself at 9:43. same flyer, later.   python3 found.py big.png small.png"""
import sys, math, random
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from lost import *
NB, NS, NL = '#2b4f7e', '#1d3a63', '#4470a4'
def mk(x, y, s, z, r=0, a='start', w=700, fam='Knewave'): return f'<text x="{x}" y="{y}" font-family="{fam}" font-weight="{w}" font-size="{z}" fill="#e2321f" text-anchor="{a}" transform="rotate({r} {x} {y})">{html.escape(s, quote=False)}</text>'
def swell(y, amp, L, c, ph=0, foam=None, w=16):
    d = f'M{-L+ph:.0f} {y}'; x = -L + ph
    while x < W4 + L: d += f'q{L*.3:.0f} {-amp:.0f} {L*.62:.0f} {-amp*.35:.0f}t{L*.38:.0f} {amp*.35:.0f}'; x += L
    return f'<path d="{d}V{H4+40}H{-L}Z" fill="{c}"/>' + (f'<path d="{d}" fill="none" stroke="{foam}" stroke-width="{w}" stroke-linecap="round"/>' if foam else '')
def night():
    q = random.Random(943); o = [R(0, 0, W4, H4, NB)]; x = -40; k = 0
    while x < W4:
        w = 224; o += [R(x, 0, w, H4, ('#2d5283', '#294b78', '#305688')[k % 3])]
        for _ in range(9): a = x + q.uniform(16, w - 16); y = q.uniform(-100, 1700); o.append(f'<path d="M{a:.0f} {y:.0f}q{q.uniform(-9,9):.0f} {q.uniform(90,240):.0f} 0 {q.uniform(220,460):.0f}" fill="none" stroke="#213f69" stroke-width="{q.uniform(2,5):.1f}" opacity=".6"/>')
        o += [f'<path d="M{x} 0V{H4}" stroke="{NS}" stroke-width="9"/><path d="M{x+8} 0V{H4}" stroke="{NL}" stroke-width="4"/>', f'<circle cx="{x+w/2:.0f}" cy="40" r="9" fill="{NS}"/>']; x += w; k += 1
    fw = 1240
    o += [f'<g transform="translate(98 74) rotate(-1.3 620 800)">{flyer(fw)}']
    for tx_, ty, r in ((-40, 60, -38), (fw - 150, 6, 36)): o.append(f'<g transform="translate({tx_} {ty}) rotate({r} 100 34)"><rect width="230" height="72" fill="#f0e2b4" opacity=".9"/></g>')
    # moonlight on the paper, then the marker on top of that
    o += [f'<rect x="0" y="0" width="{fw}" height="1420" fill="#22407a" opacity=".26"/>']
    o += ['</g>']
    o += [f'<g transform="rotate(-5 740 478)"><rect x="200" y="322" width="1080" height="322" fill="#0f2445" opacity=".35"/><rect x="186" y="308" width="1080" height="322" fill="#fff7d6"/><rect x="186" y="308" width="1080" height="322" fill="none" stroke="#e2321f" stroke-width="15"/>', mk(722, 574, 'FOUND', 306, 0, 'middle'), '</g>']
    # what it says, in the same marker
    o += [f'<g transform="rotate(-2.1 720 1290)"><rect x="142" y="1080" width="1190" height="398" fill="#0f2445" opacity=".3"/><rect x="130" y="1068" width="1190" height="398" fill="#eef0ee"/>', tx(184, 1184, 'came home by itself at 9:43.', 72, 700, '#c92516'), tx(184, 1278, 'it’s fine. it’s a bit wet.', 72, 700, '#c92516'), tx(184, 1394, 'thank you to everybody who looked.', 54, 400, BLACK), '</g>']
    # wet, up to here
    o += [swell(1700, 46, 420, '#17456e', 60, '#cfe8f3', 15)]
    # the step up to the tower. it's keeping its feet dry
    z = 12.4; sx, sy = 1112, 1700; nx, ny = 1168, sy - 32 * z + 4
    o += [R(sx, sy, 520, 46, '#d9c79a'), R(sx, sy + 46, 520, 22, '#9d8a5e'), R(sx + 60, sy + 68, 44, 260, '#8b7950'), R(sx + 400, sy + 68, 44, 260, '#8b7950'), im('whale', 'gold', 'black', nx, ny, z)]
    o += [swell(1812, 58, 520, '#1d5a86', 190, '#eef8fb', 18), swell(1894, 50, 460, '#17456e', 20, '#cfe8f3', 13)]
    for _ in range(26): x, y = q.uniform(0, W4), q.uniform(1846, 1980); o.append(f'<path d="M{x:.0f} {y:.0f}q{q.uniform(30,60):.0f} -13 {q.uniform(70,120):.0f} 0" fill="none" stroke="#ffeecb" stroke-width="7" stroke-linecap="round" opacity="{q.uniform(.25,.8):.2f}"/>')
    o += [f'<text x="60" y="1966" font-family="Jost" font-weight="700" font-size="44" fill="#ffeecb" letter-spacing="-.6">@officenoun</text>']
    return svg(''.join(o), W4, H4)
if __name__ == '__main__':
    shoot([(night(), W4, H4, '/tmp/crt/found.png')]); a = cv2.imread('/tmp/crt/found.png'); cv2.imwrite(sys.argv[1], a, [cv2.IMWRITE_PNG_COMPRESSION, 6]); cv2.imwrite(sys.argv[2], cv2.resize(a, (1080, 1350), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
