"""menu | yours handle    python3 replies5.py menu out.png · python3 replies5.py yours out.png paraxenod"""
import sys
from badge import *
DEEP = '#0b1533'
W, H = 1600, 2000
def menu():
    J = [('a noun that looks like you', ''), ('your surf report, every morning', ''), ('your bad day, as the late news', ''), ('a trial, with a jury', ''), ('a poster for your thing', ''), ('an answer you didn\'t ask for', 'free')]
    s = [R(0, 0, W, H, SUN), T(56, 212, 'we could.', 218, 700, INK, sp=-10.6), T(64, 308, "here's the price list.", 92, 500, INK, sp=-3)]
    s += [R(68, 380, 1488, 976, '#d9931a'), R(56, 366, 1488, 976, CREAM), R(76, 386, 1448, 936, 'none') .replace('/>', f' stroke="{INK}" stroke-width="5"/>')]
    y = 496
    for a, b in J:
        s += [T(120, y, a, 66, 700, INK, sp=-2.2)]
        s += [T(1480, y, b, 66, 700, CORAL, 'end', sp=-2.2)] if b else [T(1230, y, '$', 66, 700, INK, sp=-2), f'<line x1="1282" y1="{y+8}" x2="1480" y2="{y+8}" stroke="{INK}" stroke-width="7"/>']
        y += 143
        if (a, b) != J[-1]: s += [f'<line x1="120" y1="{y-88}" x2="1480" y2="{y-88}" stroke="#e3cf9f" stroke-width="4"/>']
    s += [R(0, 1700, W, 300, INK)]
    z = 11; s += [f'<image href="{N("wave","body-orange","sunset","square-blue")}" x="70" y="{1700-32*z}" width="{32*z}" height="{32*z}" {PIX}/>', f'<g transform="translate({1180} {1700-32*z}) scale({z})" shape-rendering="crispEdges">{noun("officenoun")}</g>']
    s += [T(800, 1500, 'how much?', 104, 700, INK, 'middle', sp=-4.6), T(800, 1604, '(we really', 60, 500, INK, 'middle', sp=-1.6), T(800, 1670, "don't know)", 60, 500, INK, 'middle', sp=-1.6)]
    s += [T(56, 1822, "we've never charged for anything.", 84, 700, CREAM, sp=-3), T(56, 1928, 'what would you put on the lines?', 84, 700, SUN, sp=-3)]
    return svg(''.join(s), W, H)
def yours(h):
    s = [R(0, 0, W, H, '#b79bff'), T(56, 224, 'this one\'s yours.', 210, 700, INK, sp=-10), T(64, 326, 'do anything you like to it.', 92, 500, INK, sp=-3), R(0, 1716, W, 284, INK)]
    z = 41; s += [f'<g transform="translate({(W-32*z)//2} {1716-32*z}) scale({z})" shape-rendering="crispEdges">{noun(h)}</g>']
    s += [T(56, 1834, 'nouns are cc0. nobody owns the drawing,', 74, 700, CREAM, sp=-2.6), T(56, 1930, 'so nobody has to be asked.', 74, 700, SUN, sp=-2.6)]
    return svg(''.join(s), W, H)
if __name__ == '__main__':
    k, out = sys.argv[1:3]; a = menu() if k == 'menu' else yours(sys.argv[3])
    shoot([(a, W, H, '/tmp/r5.png')]); Image.open('/tmp/r5.png').convert('RGB').quantize(200, dither=0).save(out)
