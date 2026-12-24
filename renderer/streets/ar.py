"""argentina: fileteado, the painted scrolls of a buenos aires bus, with nouns where the dragons would be."""
from common3 import *
fonts('alfa-slab-one/400', 'ibm-plex-mono/700')
BK, CREAM, GOLD, GOLD2, RED, RED2, GRN, GRN2, TEAL, WH = '#10100d', '#f6e8c3', '#f2b92c', '#a86a0c', '#d4301f', '#7d140d', '#3f9c4a', '#17522a', '#2f8fa0', '#fffaf0'
AL, LO, CT, M = "'Alfa Slab One'", 'Lobster', "'Crimson Text'", "'IBM Plex Mono'"
def C(x, y, s, size, fill, fam=CT, wt=700, mx=None): return T(x, y, s, size, fill, fam, wt, 'middle', mx)
def S(x, y, s, size, fill, fam=CT, wt=700, mx=None): return T(x, y, s, size, fill, fam, wt, 'start', mx)
def show(x, y, s, size, fill, shade, mx=None):                   # the fileteador's letter: a dropped side, a black edge, a fine light inside
    o = ''.join(T(x + k, y + k, s, size, shade, LO, 400, 'middle', mx, extra=f'stroke="{shade}" stroke-width="12" stroke-linejoin="round"') for k in range(11, 0, -2))
    o += T(x, y, s, size, BK, LO, 400, 'middle', mx, extra=f'stroke="{BK}" stroke-width="15" stroke-linejoin="round"') + T(x, y, s, size, fill, LO, 400, 'middle', mx)
    return o + T(x - 2, y - 3, s, size, 'none', LO, 400, 'middle', mx, extra=f'stroke="{WH}" stroke-width="1.1" stroke-dasharray="16 52"')
def voluta(x, y, R, a0, turns, sense, w, c, dark):
    """a curl that starts fat and tail-first and winds in to a bead; with a fine light along it"""
    outer, inner, mid = [], [], []
    N = 80
    for i in range(N + 1):
        t = i / N; a = a0 + sense * t * turns * 2 * math.pi; r = R * (1 - .84 * t); wd = w * (math.sin(min(t * 4, 1) * math.pi / 2)) * (1 - .8 * t)
        outer.append((x + (r + wd / 2) * math.cos(a), y + (r + wd / 2) * math.sin(a))); inner.append((x + (r - wd / 2) * math.cos(a), y + (r - wd / 2) * math.sin(a))); mid.append((x + (r + wd * .14) * math.cos(a), y + (r + wd * .14) * math.sin(a)))
    P = lambda p: 'L'.join(f'{a:.1f} {b:.1f}' for a, b in p)
    ex, ey = mid[-1]
    return f'<path d="M{P(outer + inner[::-1])}Z" fill="{c}" stroke="{dark}" stroke-width="3"/><path d="M{P(mid[8:58])}" fill="none" stroke="{WH}" stroke-width="2.4" stroke-linecap="round" opacity=".85"/><circle cx="{ex:.1f}" cy="{ey:.1f}" r="{w * .24:.1f}" fill="{c}" stroke="{dark}" stroke-width="2"/>'
def leaf(x, y, l, a, c=GRN, dark=GRN2):
    return f'<g transform="translate({x} {y}) rotate({a})"><path d="M0 0C{l * .2} {-l * .34} {l * .46} {-l * .1} {l * .56} {-l * .3}C{l * .62} {-l * .1} {l * .82} {-l * .24} {l} {-l * .06}C{l * .74} {l * .02} {l * .8} {l * .18} {l * .56} {l * .14}C{l * .42} {l * .24} {l * .18} {l * .16} 0 0Z" fill="{c}" stroke="{dark}" stroke-width="3"/><path d="M{l * .08} {-l * .02}Q{l * .5} {-l * .1} {l * .9} {-l * .07}" fill="none" stroke="{WH}" stroke-width="2" opacity=".8"/></g>'
def both(s): return s + f'<g transform="translate({W} 0) scale(-1 1)">{s}</g>'
def flower(x, y, r, c, d): return ''.join(f'<circle cx="{x + r * .62 * math.cos(a):.0f}" cy="{y + r * .62 * math.sin(a):.0f}" r="{r * .46:.0f}" fill="{c}" stroke="{d}" stroke-width="3"/>' for a in (i * 2 * math.pi / 5 for i in range(5))) + f'<circle cx="{x}" cy="{y}" r="{r * .34:.0f}" fill="{GOLD}" stroke="{d}" stroke-width="3"/><circle cx="{x - r * .1:.0f}" cy="{y - r * .1:.0f}" r="{r * .09:.0f}" fill="{WH}"/>'
o = f'<rect width="{W}" height="{H}" fill="#122b30"/>'
o += f'<rect x="18" y="18" width="1164" height="1464" rx="26" fill="none" stroke="{GOLD}" stroke-width="10"/><rect x="34" y="34" width="1132" height="1432" rx="18" fill="none" stroke="{RED}" stroke-width="7"/><rect x="46" y="46" width="1108" height="1408" rx="12" fill="none" stroke="{CREAM}" stroke-width="2"/>'
top = leaf(118, 150, 150, -52) + leaf(100, 220, 140, 98) + voluta(152, 176, 98, 2.4, 1.6, 1, 34, GOLD, GOLD2) + voluta(128, 318, 62, -1.7, 1.45, -1, 24, RED, RED2) + leaf(150, 372, 90, 30, TEAL, '#0d4a55') + flower(84, 90, 34, RED, RED2)
o += both(top)
# headline
o += show(600, 220, '¿Te sumás?', 190, GOLD, GOLD2, 760)
o += show(600, 372, '¡Hay mate!', 134, RED, RED2, 620)
# the two that stand where the dragons were, and the bus's number between them
o += both(leaf(380, 650, 150, 196) + leaf(380, 650, 130, 160, TEAL, '#0d4a55') + voluta(128, 540, 76, 1.2, 1.55, 1, 28, GRN, GRN2) + voluta(372, 610, 46, 1.9, 1.4, 1, 18, GOLD, GOLD2))
for spec, x in ((('red', 'mug', 'square-black'), 210), (('computerblue', 'taxi' if 'head-taxi' in PART['heads'] else 'car', 'square-red'), 766)):
    o += f'<circle cx="{x + 112}" cy="548" r="134" fill="{CREAM}" stroke="{GOLD}" stroke-width="10"/><circle cx="{x + 112}" cy="548" r="148" fill="none" stroke="{RED}" stroke-width="5"/>' + nsvg(spec, x, 432, 7)
o += f'<ellipse cx="600" cy="548" rx="88" ry="112" fill="{RED}" stroke="{GOLD}" stroke-width="10"/>' + C(600, 502, 'LÍNEA', 34, CREAM, AL, 400) + C(600, 590, '24', 92, GOLD, AL, 400) + C(600, 630, 'OFICINA', 25, CREAM, AL, 400)
# the plain line, on a ribbon
o += f'<path d="M62 700H1138L1108 757L1138 814H62L92 757Z" fill="{CREAM}" stroke="{RED}" stroke-width="7"/>' + C(600, 750, 'No es un laburo de verdad.', 48, RED2, AL, 400, 960) + C(600, 796, 'Sin sueldo, sin entrevista, sin planillas que llenar.', 39, BK, CT, 700, 970)
def row(y, h, n): return f'<rect x="70" y="{y}" width="1060" height="{h}" rx="20" fill="{CREAM}" stroke="{GOLD}" stroke-width="6"/>' + flower(126, y + h / 2, 44, RED, RED2) + f'<circle cx="126" cy="{y + h / 2}" r="25" fill="{CREAM}" stroke="{BK}" stroke-width="3"/>' + C(126, y + h / 2 + 14, n, 40, BK, AL, 400)
o += row(836, 104, '1') + S(194, 878, 'Sacá una dirección de Solana', 39, BK, mx=910) + T(194, 924, 'phantom.com/download', 38, RED2, M, 700)
o += row(950, 104, '2') + S(194, 992, 'Sacá una dirección de Tezos', 39, BK) + T(194, 1038, 'wallet.kukai.app', 38, RED2, M, 700)
o += row(1064, 180, '3') + S(194, 1106, 'Respondé con cualquiera de las dos.', 39, BK, mx=910) + S(194, 1152, 'El paquete de las fiestas es gratis, uno por cabeza.', 37, RED2, mx=915)
o += S(194, 1194, 'Solana: 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO y dos centavos de dólar', 28, BK, mx=915) + S(194, 1228, 'Tezos: una imagen de Office Noun', 28, BK)
o += row(1254, 108, '4') + S(194, 1298, 'También estamos en pump.fun', 39, BK) + T(194, 1344, CA, 33, BK, M, 700, mx=912)
o += C(600, 1402, 'Es una memecoin y no promete nada.  @officenoun', 31, GOLD, CT, 700, 980)
o += C(600, 1442, 'Nadie de la oficina te va a pedir la contraseña ni las palabras secretas.', 31, CREAM, CT, 700, 1060)
im = render(o)
# enamel on a panel: a little gloss and the brush's tooth
rng = np.random.default_rng(6); yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
gloss = np.exp(-(((xx + yy * .55) - 640) / 150) ** 2) * 9
save(paper(np.clip(im.astype(np.float32) + gloss[..., None], 0, 255).astype(np.uint8), 14, .02))
