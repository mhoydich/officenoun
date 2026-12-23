"""a copper penny with a whole noun struck on it, flat, in five coppers."""
import sys, math
sys.path[:0] = ['/tmp/live/renderer']
from badge import *
import folk
P = {k: {p['filename']: p for p in folk.IMGS[k]} for k in ('bodies', 'accessories', 'heads', 'glasses')}
CU = ['#6e2f14', '#96471f', '#bd6431', '#dd8a50', '#f3b483']
def lum(h): r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4)); return (r * 3 + g * 6 + b) / 2550
def relief(head, body='grayscale-7', gl='square-black', tones=CU):
    """the noun in coppers: every color becomes one of five, by how light it is"""
    b = P['bodies'].get('body-' + body) or P['bodies']['body-foggrey']; g = folk.grid([b, P['heads']['head-' + head], P['glasses']['glasses-' + gl]]); s = ''
    for y in range(32):
        for x in range(32):
            if g[y][x]: v = lum(g[y][x]); s += f'<rect x="{x}" y="{y}" width="1.03" height="1.03" fill="{tones[0 if v < .10 else 1 if v < .38 else 2 if v < .60 else 3 if v < .82 else 4]}"/>'
    return s
_n = [0]
def penny(cx, cy, r, head='brain', top='A PENNY FOR', bottom='YOUR THOUGHTS', year='2026', turn=0, shadow=True, gl='square-black'):
    _n[0] += 1; i = _n[0]; k = r / 500; Z = 19 * k; arc = lambda rr, up: f'M{-rr} 0A{rr} {rr} 0 0 {1 if up else 0} {rr} 0'
    s = (O(cx + 18 * k, cy + 24 * k, r, '#0b1533').replace('/>', ' opacity=".22"/>') if shadow else '') + f'<g transform="translate({cx} {cy}) rotate({turn})">' + O(0, 0, r, CU[1]) + O(0, 0, r - 12 * k, CU[3]) + O(0, 0, r - 26 * k, CU[2])
    s += f'<path d="M{-(r-19*k)*math.cos(.9):.1f} {-(r-19*k)*math.sin(.9):.1f}A{r-19*k} {r-19*k} 0 0 1 {-(r-19*k)*math.cos(1.5):.1f} {-(r-19*k)*math.sin(1.5):.1f}" fill="none" stroke="{CU[4]}" stroke-width="{13*k}" stroke-linecap="round"/>'
    s += ''.join(O((r - 46 * k) * math.cos(a), (r - 46 * k) * math.sin(a), 5.4 * k, CU[3]) for a in [t * math.pi / 48 for t in range(96)])
    L = lambda q, t, up, fs: f'<path id="{q}{i}" d="{arc((r - (138 if up else 74) * k), up)}" fill="none"/><text font-family="Jost" font-weight="700" font-size="{fs*k:.1f}" letter-spacing="{4*k:.1f}" text-anchor="middle" fill="{CU[0]}" transform="translate({3*k} {4*k})"><textPath href="#{q}{i}" startOffset="50%">{t}</textPath></text><text font-family="Jost" font-weight="700" font-size="{fs*k:.1f}" letter-spacing="{4*k:.1f}" text-anchor="middle" fill="{CU[4]}"><textPath href="#{q}{i}" startOffset="50%">{t}</textPath></text>'
    s += L('t', top, True, 84) + L('b', bottom, False, 84)
    s += f'<g transform="translate({-16*Z} {-15.6*Z}) scale({Z})" shape-rendering="crispEdges">{relief(head, gl=gl)}</g>'
    if year: s += T(248 * k, 176 * k, year, 62 * k, 700, CU[0], 'middle', sp=0)
    return s + '</g>'
if __name__ == '__main__':
    shoot([(svg(R(0, 0, 1600, 1600, '#79d3bd') + penny(800, 800, 700), 1600, 1600), 1600, 1600, '/tmp/pn.png')])
