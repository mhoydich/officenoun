"""a census of socks, as a government poster.   python3 socks.py out.png"""
from _b import *
W, H = 1200, 1500; OUT = sys.argv[1]
NAVY, CREAM, CORAL, SUN, MINT, BLUE, PINK, VIO = '#13204d', '#f3e6c4', '#e0482a', '#f2ac18', '#3f9f88', '#33488f', '#e9849a', '#7b62c8'
o = [f'<rect width="{W}" height="{H}" fill="{CREAM}"/>']; a = o.append
SOCK = 'M22 6Q22 0 28 0H62Q68 0 68 6V78Q68 92 82 100L104 112Q124 126 112 144Q101 160 80 152L40 132Q20 122 22 100Z'
n = [0]
def sock(x, y, s, kind, c, c2, rot=0, flip=False):
    n[0] += 1; k = f'k{n[0]}'
    g = f'<g transform="translate({x} {y}) rotate({rot} 60 80) scale({s}){" translate(130 0) scale(-1 1)" if flip else ""}">'
    if kind == 'ghost': return a(g + f'<path d="{SOCK}" fill="none" stroke="{NAVY}" stroke-width="5" stroke-dasharray="11 9" opacity=".75"/></g>')
    pat = dict(stripe=''.join(f'<rect x="0" y="{v}" width="140" height="11" fill="{c2}"/>' for v in range(30, 150, 26)),
        dot=''.join(f'<circle cx="{u + (v // 24 % 2) * 12}" cy="{v}" r="6" fill="{c2}"/>' for u in range(20, 130, 24) for v in range(30, 160, 24)),
        plain=f'<path d="M0 100Q50 92 50 160H0Z" fill="{c2}"/><circle cx="116" cy="142" r="24" fill="{c2}"/>',
        zig=''.join(f'<path d="M0 {v}' + 'l12 -14l12 14' * 6 + f'" fill="none" stroke="{c2}" stroke-width="8"/>' for v in (50, 82, 114, 146)),
        check=''.join(f'<rect x="{u}" y="{v}" width="18" height="18" fill="{c2}"/>' for u in range(0, 140, 18) for v in range(0, 160, 18) if (u + v) // 18 % 2),
        tree=''.join(f'<path d="M{u} {v - 14}l11 18h-22Z" fill="{c2}"/>' for u, v in ((44, 46), (46, 82), (50, 116), (86, 130))))[kind]
    a(g + f'<clipPath id="{k}"><path d="{SOCK}"/></clipPath><path d="{SOCK}" fill="{c}"/><g clip-path="url(#{k})">{pat}<rect width="140" height="22" fill="{c2}"/>' + ''.join(f'<path d="M{u} 0V22" stroke="{c}" stroke-width="3"/>' for u in range(30, 68, 8)) + f'</g><path d="{SOCK}" fill="none" stroke="{NAVY}" stroke-width="4.5" stroke-linejoin="round"/></g>')
a(f'<rect x="30" y="30" width="1140" height="1440" fill="none" stroke="{NAVY}" stroke-width="7"/><rect x="44" y="44" width="1112" height="1412" fill="none" stroke="{NAVY}" stroke-width="2"/>')
a(f'<rect x="44" y="44" width="1112" height="272" fill="{NAVY}"/>')
a(T(600, 100, 29, 'THE DEPARTMENT OF THE DRAWER', SUN, 700, 'middle', ex='letter-spacing="7"'))
a(T(600, 222, 112, 'the sock census', CREAM, 700, 'middle', ex='letter-spacing="-2"'))
a(T(600, 280, 33, 'everybody is counted. some are counted twice by mistake.', CREAM, 500, 'middle'))
def band(y, no, name, note, c):
    a(f'<path d="M80 {y}H1120" stroke="{NAVY}" stroke-width="5"/><rect x="80" y="{y + 18}" width="62" height="62" fill="{c}"/>' + T(111, y + 63, 40, no, CREAM, 700, 'middle') + T(162, y + 66, 58, name, NAVY, 700) + T(1120, y + 62, 30, note, c, 700, 'end'))
# 1 pairs
band(340, '1', 'in pairs', 'status: smug', MINT)
for i, (k, c, c2) in enumerate((('stripe', CORAL, CREAM), ('dot', BLUE, SUN), ('zig', MINT, NAVY), ('tree', '#c92c12', '#f3e6c4'), ('check', VIO, PINK))):
    x = 96 + i * 208; sock(x + 36, 438, 1.0, k, c, c2); sock(x, 446, 1.0, k, c, c2)
# 2 singles
band(630, '2', 'single', 'status: waiting nicely', CORAL)
for i, (k, c, c2, q) in enumerate((('dot', CORAL, CREAM, -8), ('plain', '#8d8a86', '#5c5955', 6), ('stripe', SUN, NAVY, -4), ('zig', PINK, '#a02848', 9), ('plain', BLUE, CORAL, -10), ('check', NAVY, MINT, 5), ('stripe', '#f8f4ea', CORAL, -3))):
    sock(100 + i * 146, 728, 1.02, k, c, c2, q)
# 3 at large
band(920, '3', 'at large', 'status: unknown', VIO)
for i in range(7):
    sock(100 + i * 146, 1018, 1.02, 'ghost', None, None, (-6, 7, -3, 8, -9, 4, -5)[i]); a(T(100 + i * 146 + 47, 1082, 52, '?', NAVY, 700, 'middle', ex='opacity=".75"'))
a(T(600, 1224, 31, 'last seen going into the machine, looking confident.', NAVY, 700, 'middle'))
a(f'<path d="M80 1248H1120" stroke="{NAVY}" stroke-width="5"/>')
a(T(80, 1324, 60, 'how many singles', CORAL, 700) + T(80, 1388, 60, 'at yours?', CORAL, 700) + T(392, 1386, 34, 'a number’s fine.', NAVY, 700))
a(N(('blue-sky', 'washingmachine', 'square-black'), 1010, 1408, 5))
a(f'<path d="M742 1282H872Q884 1282 884 1294V1310L904 1324L884 1332V1340Q884 1352 872 1352H742Q730 1352 730 1340V1294Q730 1282 742 1282Z" fill="#fffaf0" stroke="{NAVY}" stroke-width="4"/>' + T(807, 1314, 25, 'no', NAVY, 700, 'middle') + T(807, 1342, 25, 'comment.', NAVY, 700, 'middle'))
a(foot(W, H, NAVY, NAVY, 1442, 66, 66))
render(W, H, ''.join(o), 'socks', OUT, 3.4)
