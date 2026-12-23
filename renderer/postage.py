"""postage, 4½¢. contents, 2¢.   python3 postage.py out.png"""
import sys
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from badge import *
from coin import relief, penny, CU
W, H = 1600, 2000
M = lambda x, y, s, z, c, a='start', w=600: T(x, y, s, z, w, c, a, fam='Plex', sp=-z * .02)
def stripes(x, y, w, h, t=34, step=92):
    """the red and blue edge"""
    s = f'<clipPath id="air"><path clip-rule="evenodd" d="M{x} {y}h{w}v{h}h{-w}zM{x+t} {y+t}v{h-2*t}h{w-2*t}v{-(h-2*t)}z"/></clipPath><g clip-path="url(#air)">'
    for i, q in enumerate(range(int(x - h), int(x + w + h), step)): s += f'<path d="M{q} {y+h}l{h*.62:.0f} {-h}h44l{-h*.62:.0f} {h}z" fill="{["#c92c12", "#33488f"][i % 2]}"/>'
    return s + '</g>'
def stamp(x, y, w=336, h=408, turn=3):
    ink = ['#0b1533', '#22356f', '#4a62ab', '#94a9dd', '#dfe7fb']; r = 11; s = f'<g transform="translate({x} {y}) rotate({turn} {w/2} {h/2})">' + R(0, 0, w, h, '#fbf8f0')
    n, m = 12, 15; s += ''.join(O(round(w * i / n, 1), yy, r, '#ffeecb') for i in range(n + 1) for yy in (0, h)) + ''.join(O(xx, round(h * i / m, 1), r, '#ffeecb') for i in range(1, m) for xx in (0, w))
    s += R(26, 26, w - 52, h - 52, ink[3]) + R(34, 34, w - 68, h - 68, ink[4]); z = 7.9
    s += f'<g transform="translate({w/2-16*z:.1f} {62}) scale({z})" shape-rendering="crispEdges">{relief("queencrown", "computerblue", tones=ink)}</g>' + R(26, 62 + 32 * z, w - 52, h - 52 - (36 + 32 * z), ink[1])
    return s + T(w / 2, h - 42, '4½¢', 66, 700, '#fbf8f0', 'middle', sp=-2) + '</g>'
def mark(cx, cy, c='#13204d'):
    s = f'<g opacity=".82" transform="rotate(-9 {cx} {cy})"><circle cx="{cx}" cy="{cy}" r="112" fill="none" stroke="{c}" stroke-width="6"/><circle cx="{cx}" cy="{cy}" r="78" fill="none" stroke="{c}" stroke-width="3"/>' + M(cx, cy - 12, 'dec 22', 32, c, 'middle') + M(cx, cy + 26, '10:39', 32, c, 'middle') + f'<path id="pm" d="M{cx-88} {cy}A88 88 0 0 1 {cx+88} {cy}" fill="none"/><text font-family="Plex" font-weight="600" font-size="23" letter-spacing="2" text-anchor="middle" fill="{c}"><textPath href="#pm" startOffset="50%">OFFICE NOUN</textPath></text>'
    return s + ''.join(f'<path d="M{cx+118} {cy-54+i*27}q26 -20 52 0t52 0t52 0" fill="none" stroke="{c}" stroke-width="6"/>' for i in range(5)) + '</g>'
def scene():
    x, y, w, h = 92, 640, 1416, 900
    s = [R(0, 0, W, H, '#79d3bd'), T(60, 250, 'postage, 4½¢.', 232, 700, INK, sp=-11), T(60, 480, 'contents, 2¢.', 232, 700, INK, sp=-11)]
    s += [f'<g transform="rotate(-2.4 800 1090)">', R(x + 16, y + 22, w, h, '#0b1533').replace('/>', ' opacity=".2"/>'), R(x, y, w, h, '#ffeecb'), stripes(x, y, w, h)]
    s += [M(178, 772, 'office noun', 38, INK), M(178, 820, 'room 2026, upstairs', 38, INK, w=500), stamp(1096, 716), mark(880, 860)]
    s += [f'<rect x="178" y="1008" width="764" height="400" rx="34" fill="#fbf8f0" stroke="#d9c79c" stroke-width="6"/>', penny(364, 1208, 150, 'queencrown', 'IN COG WE', 'TRUST', '2026', -8, shadow=False).replace('IN COG WE', 'TWO CENTS').replace('TRUST', 'NO. 12'), M(546, 1168, 'NO.12', 62, INK), M(546, 1228, 'line 12, page one', 34, INK, w=500), M(546, 1278, 'wallet directory', 34, INK, w=500), '</g>']
    s += [T(64, 1786, 'a wallet needs its own small account for every', 62, 500, INK, sp=-2), T(64, 1858, 'coin it holds. opening one on solana costs', 62, 500, INK, sp=-2), T(64, 1930, 'about four and a half cents.', 62, 700, INK, sp=-2)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/po.png')]); Image.open('/tmp/po.png').convert('RGB').quantize(255, dither=0).save(sys.argv[1])
