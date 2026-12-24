"""spain: the painted tile sign of an old shop.   python3 es.py"""
from common3 import *
fonts('alfa-slab-one/400', 'ibm-plex-mono/700')
BLUE, DEEP, YEL, OCH, CREAM, TERRA = '#1c3f94', '#10245c', '#f2b71f', '#c98712', '#f5eedb', '#b96a43'
AL, CT, M = "'Alfa Slab One'", "'Crimson Text'", "'IBM Plex Mono'"
def C(x, y, s, size, fill, fam=CT, wt=700, mx=None): return T(x, y, s, size, fill, fam, wt, 'middle', mx)
def S(x, y, s, size, fill, mx=None, fam=CT, wt=700): return T(x, y, s, size, fill, fam, wt, 'start', mx)
def painted(x, y, s, size, mx, fill=BLUE, shade=YEL): return T(x + 5, y + 6, s, size, shade, AL, 400, 'middle', mx) + T(x, y, s, size, fill, AL, 400, 'middle', mx, extra=f'stroke="{DEEP}" stroke-width="3"')
o = f'<rect width="{W}" height="{H}" fill="{CREAM}"/>'
# the border: a band of painted tiles, each a little different, being painted by hand
r = random.Random(4)
def btile(x, y):
    j = lambda: r.uniform(-2, 2); s = f'<rect x="{x}" y="{y}" width="75" height="75" fill="{BLUE}"/>'
    for cx, cy in ((x, y), (x + 75, y), (x, y + 75), (x + 75, y + 75)):
        sx = 1 if cx == x else -1; sy = 1 if cy == y else -1
        s += f'<path d="M{cx} {cy + sy * (33 + j())}Q{cx + sx * 30} {cy + sy * 30} {cx + sx * (33 + j())} {cy}L{cx} {cy}Z" fill="{YEL}"/>'
    s += ''.join(f'<ellipse cx="{x + 37.5 + j():.1f}" cy="{y + 37.5 - 14 + j():.1f}" rx="7" ry="14" fill="{CREAM}" transform="rotate({a} {x + 37.5} {y + 37.5})"/>' for a in (0, 90, 180, 270))
    return s + f'<circle cx="{x + 37.5 + j():.1f}" cy="{y + 37.5 + j():.1f}" r="8" fill="{YEL}" stroke="{DEEP}" stroke-width="2"/>'
for i in range(16): o += btile(i * 75, 0) + btile(i * 75, 1425)
for i in range(1, 19): o += btile(0, i * 75) + btile(1125, i * 75)
o += f'<rect x="81" y="81" width="1038" height="1338" fill="none" stroke="{YEL}" stroke-width="10"/><rect x="92" y="92" width="1016" height="1316" fill="none" stroke="{BLUE}" stroke-width="5"/>'
# the shop's name
o += f'<path d="M250 112H950L920 141L950 170H250L280 141Z" fill="{BLUE}"/>' + C(600, 153, 'OFICINA  ·  OFFICE NOUN', 34, CREAM, AL, 400, 620)
# headline
o += painted(600, 288, 'PASA, QUE', 132, 940) + painted(600, 414, 'HAY SILLA', 132, 940)
# the plain line
o += f'<rect x="104" y="436" width="992" height="112" fill="{YEL}" stroke="{BLUE}" stroke-width="6"/>'
o += C(600, 485, 'Esto no es un empleo:', 46, DEEP, mx=950) + C(600, 531, 'sin sueldo, sin entrevista y sin nada que rellenar.', 40, DEEP, mx=950)
def num(y, n): return f'<rect x="116" y="{y}" width="76" height="76" fill="{BLUE}"/><rect x="123" y="{y + 7}" width="62" height="62" fill="none" stroke="{YEL}" stroke-width="4"/>' + C(154, y + 56, n, 46, CREAM, AL, 400)
def rule(y): return f'<path d="M116 {y}q30 -8 60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t60 0t40 0" fill="none" stroke="{BLUE}" stroke-width="3"/>'
o += num(576, '1') + S(214, 608, 'Crea una dirección de Solana', 42, DEEP, 870) + T(214, 656, 'phantom.com/download', 40, BLUE, M, 700) + rule(678)
o += num(698, '2') + S(214, 730, 'Crea una dirección de Tezos', 42, DEEP) + T(214, 778, 'wallet.kukai.app', 40, BLUE, M, 700) + rule(800)
o += num(822, '3') + S(214, 854, 'Responde con cualquiera de las dos.', 42, DEEP, 870) + S(214, 904, 'La cesta de Navidad es gratis, una por persona.', 40, '#8a3b10', 880)
o += S(214, 948, 'Solana: 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO y dos céntimos de dólar', 29, DEEP, 880) + S(214, 984, 'Tezos: una imagen de Office Noun', 29, DEEP) + rule(1006)
o += num(1018, '4') + S(214, 1050, 'También estamos en pump.fun', 42, DEEP) + f'<rect x="116" y="1102" width="968" height="62" fill="#fffaf0" stroke="{BLUE}" stroke-width="5"/>' + C(600, 1144, CA, 34, DEEP, M, 700, 940)
# enquiries
o += nsvg(('computerblue', 'chefhat', 'square-blue'), 130, 1170, 5) + nsvg(('red', 'goldcoin', 'square-black'), 910, 1170, 5)
o += painted(600, 1278, 'RAZÓN: AQUÍ', 70, 560)
o += C(600, 1358, 'Es una memecoin y no promete nada.  @officenoun', 30, DEEP, mx=970)
o += C(600, 1397, 'Nadie de la oficina te pedirá la contraseña ni las palabras secretas.', 31, '#8a3b10', mx=970)
im = render(o)
# fired tiles: each its own shade, grout between, crazing, and a few chips
f = im.astype(np.float32); rng = np.random.default_rng(21)
def seam(x0, y0, w, h):
    t = f[y0:y0 + h, x0:x0 + w]; t *= 1 + rng.uniform(-.035, .02)
    t[:1] = t[:1] * .4 + np.array([150, 165, 170]) * .6; t[:, :1] = t[:, :1] * .4 + np.array([150, 165, 170]) * .6
    t[1:4] += 10; t[:, 1:4] += 7; t[-3:] -= 10; t[:, -3:] -= 7
for i in range(16): seam(i * 75, 0, 75, 75); seam(i * 75, 1425, 75, 75)
for i in range(1, 19): seam(0, i * 75, 75, 75); seam(1125, i * 75, 75, 75)
ys = [75, 190, 310, 425, 560, 685, 808, 1012, 1185, 1320, 1425]
for a, b in zip(ys, ys[1:]):
    off = 0
    for x in range(75, 1125, 150): seam(x, a, 150, b - a)
glaze = cv2.resize(rng.normal(0, 1, (30, 24)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); f *= 1 + glaze[..., None] * .016
im = np.clip(f, 0, 255).astype(np.uint8)
def chip(x, y, rad, seed):
    q = np.random.default_rng(seed); pts = np.int32([(x + math.cos(a) * rad * q.uniform(.4, 1.1), y + math.sin(a) * rad * q.uniform(.4, 1.1)) for a in np.linspace(0, 6.28, 11)[:-1]])
    cv2.fillPoly(im, [pts + (-2, -3)], (235, 240, 242), cv2.LINE_AA); cv2.fillPoly(im, [pts + (1, 2)], (50, 76, 130), cv2.LINE_AA); cv2.fillPoly(im, [pts], (70, 108, 180), cv2.LINE_AA)
for x, y, rad in ((4, 302, 30), (1196, 978, 26), (900, 1497, 34), (375, 2, 22), (1122, 1424, 20), (76, 1192, 13), (1124, 562, 12)): chip(x, y, rad, x)
im = paper(im, 7, .015)
for spec, x in ((('computerblue', 'chefhat', 'square-blue'), 130), (('red', 'goldcoin', 'square-black'), 910)):   # nothing lies over a noun, grout included
    n = noun(spec, 5); t = im[1170:1330, x:x + 160]; t[n[..., 3] > 0] = n[..., :3][n[..., 3] > 0]
save(im)
