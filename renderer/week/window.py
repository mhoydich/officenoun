"""eight little windows.   python3 window.py out.png"""
from _b import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(8)
WALL, TRIM, INK, CREAM = '#1f4a43', '#f3e9d2', '#14202c', '#fbf3de'
o = [f'<rect width="{W}" height="{H}" fill="{WALL}"/>']; a = o.append
for y in range(0, H, 64):
    for x in range(0, W + 64, 64):
        xx = x + (32 if (y // 64) % 2 else 0); a(f'<path d="M{xx} {y - 9}q7 9 0 18q-7 -9 0 -18ZM{xx - 9} {y}q9 -7 18 0q-9 7 -18 0Z" fill="#2b5c53"/>')
a(T(600, 130, 100, 'eight windows.', CREAM, 700, 'middle', ex='letter-spacing="-2"'))
a(T(600, 190, 36, 'we have them in for the quiet days.', '#ffcc5c', 500, 'middle'))
VW, VH = 236, 392
R = lambda x, y, w, h, c, ex='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" {ex}/>'
C = lambda x, y, q, c, ex='': f'<circle cx="{x}" cy="{y}" r="{q}" fill="{c}" {ex}/>'
grad = lambda k, stops: f'<linearGradient id="{k}" x1="0" y1="0" x2="0" y2="1">' + ''.join(f'<stop offset="{p}" stop-color="{c}"/>' for p, c in stops) + '</linearGradient>'
def rain():
    s = grad('g1', ((0, '#56667c'), (1, '#96a7b6'))) + R(0, 0, VW, VH, 'url(#g1)') + ''.join(C(x, y, q, '#6d7d90') for x, y, q in ((30, 40, 46), (96, 24, 52), (170, 46, 44), (220, 20, 40)))
    s += '<path d="M0 350L40 310L80 350V330H130L170 296L236 344V410H0Z" fill="#46566a"/>' + R(150, 360, 22, 26, '#ffd45a')
    s += ''.join(f'<path d="M{x} {y}l-9 30" stroke="#e8f4ff" stroke-width="3" opacity=".75" stroke-linecap="round"/>' for x, y in [(r.randint(0, 250), r.randint(60, 390)) for _ in range(60)])
    return s + ''.join(f'<path d="M{x} {y}q7 10 0 14q-7 -4 0 -14Z" fill="#eef8ff"/>' for x, y in [(r.randint(10, 225), r.randint(20, 380)) for _ in range(20)])
def wall():
    s = R(0, 0, VW, VH, '#d9c3a0')
    for j in range(13):
        for i in range(-1, 4): s += R(i * 82 + (41 if j % 2 else 0) + 3, j * 32 + 3, 76, 27, r.choice(['#b4503a', '#a84832', '#bd5a40', '#9e3f2c']))
    return s + '<path d="M158 322q-4 -26 -20 -32M158 322q2 -30 18 -40M158 322q-12 -10 -28 -8" stroke="#4f8f4a" stroke-width="6" fill="none" stroke-linecap="round"/>' + C(176, 280, 8, '#ffd45a')
def sea():
    s = grad('g3', ((0, '#8fd0f0'), (1, '#e8f7f4'))) + R(0, 0, VW, 200, 'url(#g3)') + C(172, 82, 34, '#ffb81f') + grad('g4', ((0, '#1f6f96'), (1, '#4fb3b0'))) + R(0, 196, VW, 214, 'url(#g4)')
    for j, y in enumerate(range(222, 410, 30)): s += f'<path d="M{-20 + (j % 2) * 26} {y}' + 'q13 -11 26 0q13 11 26 0' * 6 + f'" fill="none" stroke="#dff6f4" stroke-width="{2 + j * .6}" opacity=".8"/>'
    return s + '<path d="M66 192H116L104 206H76Z" fill="#c92c12"/><path d="M90 188V132L118 184ZM86 188V146L66 184Z" fill="#fffaf0"/>'
def another():
    s = R(0, 0, VW, VH, '#c98f6b')
    s += R(38, 62, 160, 270, TRIM) + R(50, 74, 136, 246, '#243a5e') + R(50, 192, 136, 10, TRIM) + R(113, 74, 10, 246, TRIM) + R(30, 330, 176, 16, '#e8dcc0')
    s += R(126, 205, 58, 112, '#ffd45a') + R(136, 225, 38, 62, TRIM) + R(140, 229, 30, 54, '#7fb8e8') + R(153, 229, 4, 54, TRIM) + R(140, 254, 30, 4, TRIM)
    return s + '<path d="M50 74h62q-10 60 -62 92Z" fill="#e0665a"/>'
def pigeon():
    s = R(0, 0, VW, VH, '#bfe0f0') + ''.join(C(x, y, q, '#fff') for x, y, q in ((40, 80, 24), (70, 72, 32), (100, 84, 22))) + R(0, 344, VW, 66, '#b9a58a') + R(0, 344, VW, 12, '#d8c8ac')
    s += '<path d="M178 290L230 318L184 322Z" fill="#59647c"/><ellipse cx="120" cy="280" rx="76" ry="56" fill="#8b95ab"/><path d="M106 268Q170 250 194 308Q134 326 106 268Z" fill="#6b7690"/><path d="M134 296l40 12M128 280l48 14" stroke="#343c50" stroke-width="6"/>'
    s += '<path d="M54 268Q44 208 66 172L108 180Q104 230 122 250Z" fill="#8b95ab"/><path d="M52 242Q76 262 112 240L116 258Q82 282 54 268Z" fill="#6fae9a"/>' + C(84, 170, 34, '#8b95ab') + C(74, 164, 10, '#ff8a1f') + C(72, 164, 5, '#14202c') + '<path d="M52 170L22 184L56 188Z" fill="#3b4050"/><ellipse cx="54" cy="171" rx="9" ry="5" fill="#f4f0e8"/>'
    return s + '<path d="M100 334v12M100 346l-14 6M100 346l12 6M146 334v12M146 346l-14 6M146 346l12 6" stroke="#e0665a" stroke-width="6" stroke-linecap="round"/>'
def snow():
    s = grad('g6', ((0, '#1b2850'), (1, '#4a5e94'))) + R(0, 0, VW, VH, 'url(#g6)') + C(178, 66, 26, '#fbf3de')
    s += '<path d="M0 320Q60 274 128 316T236 300V410H0Z" fill="#c9d6ee"/><path d="M40 310V262L82 230L124 262V322Z" fill="#8e3f34"/>' + R(68, 272, 28, 28, '#ffd45a') + '<path d="M32 266L82 224L132 266L122 272L82 240L42 272Z" fill="#fff"/><path d="M0 366Q90 330 160 366T236 362V410H0Z" fill="#fff"/>'
    return s + ''.join(C(r.randint(4, 232), r.randint(4, 390), r.choice([2.5, 3.5, 5]), '#fff', 'opacity=".92"') for _ in range(75))
def carpark():
    s = grad('g7', ((0, '#3b2f6b'), (.55, '#c95f7a'), (1, '#ffb066'))) + R(0, 0, VW, 220, 'url(#g7)') + R(0, 218, VW, 192, '#4a4658')
    s += ''.join(f'<path d="M{x} 290L{x + (x - 118) * .75:.0f} 410" stroke="#e8e2d0" stroke-width="4"/>' for x in range(-20, 290, 62)) + '<path d="M0 290H236" stroke="#e8e2d0" stroke-width="4"/>'
    s += '<path d="M188 250V96H160" stroke="#14202c" stroke-width="7" fill="none"/><path d="M148 96h28v12h-28Z" fill="#14202c"/><path d="M152 108L118 250H206L172 108Z" fill="#ffe58a" opacity=".3"/>' + R(152, 108, 20, 6, '#ffe58a')
    car = lambda x, y, c: f'<g transform="translate({x} {y})"><path d="M0 40V22L16 18L30 0H76L92 18L108 22V40Z" fill="{c}"/><path d="M34 6H52V18H23ZM58 6H73L84 18H58Z" fill="#bfe0f0"/>' + C(24, 42, 11, '#14202c') + C(84, 42, 11, '#14202c') + '</g>'
    return s + car(20, 240, '#79d3bd') + car(112, 322, '#ff5f3f')
def tree():
    s = R(0, 0, VW, VH, '#e6dfd0') + '<path d="M0 352Q110 330 236 356V410H0Z" fill="#a9b97a"/>'
    s += '<path d="M112 366Q122 300 114 244Q108 200 132 160M118 262Q90 232 58 222M116 222Q150 208 180 172M126 180Q102 150 98 116M160 192Q190 196 206 178M76 228Q66 204 70 186" stroke="#6a4a32" stroke-width="12" fill="none" stroke-linecap="round"/>'
    s += '<path d="M164 366L126 250" stroke="#c99a5a" stroke-width="8" stroke-linecap="round"/><path d="M118 250l18 10" stroke="#c92c12" stroke-width="7"/>'
    leaf = lambda x, y, q: f'<path d="M{x} {y}q16 -20 36 -6q-14 22 -36 6Z" fill="#4f9f4a" transform="rotate({q} {x} {y})"/>'
    return s + leaf(132, 160, -30) + leaf(58, 222, 190) + leaf(180, 172, -50) + C(98, 112, 13, '#ff9fb0') + C(98, 112, 5, '#ffd45a') + leaf(150, 344, 40)
V = [(rain, 'rain'), (wall, 'a wall'), (sea, 'the sea'), (another, 'another window'), (pigeon, 'a pigeon'), (snow, 'snow'), (carpark, 'parking lot'), (tree, 'a tree, trying')]
for i, (f, name) in enumerate(V):
    x, y = 63 + (i % 4) * 279, 244 + (i // 4) * 512
    a(R(x - 16, y - 16, VW + 32, VH + 32, '#0d2420', 'opacity=".45" transform="translate(8 12)"') + R(x - 16, y - 16, VW + 32, VH + 32, TRIM))
    a(f'<clipPath id="w{i}"><rect x="0" y="0" width="{VW}" height="{VH}"/></clipPath><g transform="translate({x} {y})"><g clip-path="url(#w{i})">{f()}<path d="M0 0H90L0 150Z" fill="#fff" opacity=".12"/></g></g>')
    a(R(x, y + 132, VW, 9, TRIM) + R(x, y, VW, VH, 'none', 'stroke="#8d7f64" stroke-width="3"') + R(x - 28, y + VH + 14, VW + 56, 18, '#fffaf0') + R(x - 28, y + VH + 30, VW + 56, 6, '#b9ac8c'))
    a(R(x - 14, y + VH + 52, VW + 28, 48, '#d8a945', 'rx="6"') + T(x + VW / 2, y + VH + 86, 29, f'{i + 1}. {name}', INK, 700, 'middle'))
a(N(('teal', 'bonsai', 'square-black'), 140, 1424, 5))
a(T(258, 1330, 56, 'reply “window?”', CREAM, 700) + T(258, 1390, 46, 'and we’ll find you yours.', '#ffcc5c', 700))
a(foot(W, H, '#b8d3c9', CREAM, 1470))
render(W, H, ''.join(o), 'window', OUT, 3)
