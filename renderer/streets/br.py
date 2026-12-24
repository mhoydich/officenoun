"""brazil: the cover of a cordel booklet, woodcut in black on pink paper."""
from common3 import *
fonts('alfa-slab-one/400', 'im-fell-english/400', 'ibm-plex-mono/700')
INK, PINK, BACK = '#15100f', '#f4a9b4', '#3f5d55'
AL, FE, M, CT = "'Alfa Slab One'", "'IM Fell English'", "'IBM Plex Mono'", "'Crimson Text'"
def C(x, y, s, size, fam=CT, wt=700, mx=None, fill=INK): return T(x, y, s, size, fill, fam, wt, 'middle', mx)
def S(x, y, s, size, fam=CT, wt=700, mx=None, fill=INK): return T(x, y, s, size, fill, fam, wt, 'start', mx)
r = random.Random(24)
def carve(d): return f'<path d="{d}" fill="{INK}" filter="url(#knife)"/>'
def gouge(d, w=4): return f'<path d="{d}" fill="none" stroke="{PINK}" stroke-width="{w}" stroke-linecap="round" filter="url(#knife)"/>'
def wood(spec, x, y, s):                                        # a whole noun, cut into the block: solid, lined or left bare by how dark it is
    a = noun(spec, 1); o = []
    solid = lambda i, j: 0 <= i < 32 and 0 <= j < 32 and a[j, i, 3] > 0
    for j in range(32):
        for i in range(32):
            if not solid(i, j): continue
            b, g, rr = (int(v) for v in a[j, i, :3]); l = (.11 * b + .59 * g + .3 * rr) / 255; px, py = x + i * s, y + j * s
            o.append(f'<rect x="{px}" y="{py}" width="{s}" height="{s}" fill="{INK if l < .36 else PINK}"/>')
            if .36 <= l < .72: o.append(f'<path d="M{px} {py + s}l{s} {-s}M{px} {py + s / 2}l{s / 2} {-s / 2}M{px + s / 2} {py + s}l{s / 2} {-s / 2}" stroke="{INK}" stroke-width="{s * .22:.1f}"/>')
            for di, dj, d in ((-1, 0, f'M{px} {py}v{s}'), (1, 0, f'M{px + s} {py}v{s}'), (0, -1, f'M{px} {py}h{s}'), (0, 1, f'M{px} {py + s}h{s}')):
                if not solid(i + di, j + dj): o.append(f'<path d="{d}" stroke="{INK}" stroke-width="5" stroke-linecap="square"/>')
    return f'<g shape-rendering="crispEdges">{"".join(o)}</g>'
o = '<defs><filter id="knife" filterUnits="userSpaceOnUse" x="0" y="0" width="1200" height="1500"><feTurbulence type="fractalNoise" baseFrequency=".08" numOctaves="2" seed="5"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter></defs>'
o += f'<rect width="{W}" height="{H}" fill="{BACK}"/><path d="M0 46Q600 20 1200 52" stroke="#d8c99a" stroke-width="6" fill="none"/>'
o += f'<path d="M42 40L1160 30L1168 1472L34 1464Z" fill="#000" opacity=".3" transform="translate(10 8)"/><path d="M42 40L1160 30L1168 1472L34 1464Z" fill="{PINK}"/>'
o += f'<rect x="64" y="60" width="1074" height="1388" fill="none" stroke="{INK}" stroke-width="10" filter="url(#knife)"/><rect x="82" y="78" width="1038" height="1352" fill="none" stroke="{INK}" stroke-width="3"/>'
o += C(600, 124, 'LITERATURA DE CORDEL  ·  FOLHETO Nº 24  ·  OFFICE NOUN', 29, FE, 400, 990)
o += C(600, 214, 'CHEGA MAIS,', 92, AL, 400, 990) + C(600, 304, 'QUE TEM CAFEZINHO', 82, AL, 400, 990)
o += carve('M110 326H1090L1086 334H114Z')
o += C(600, 378, 'ou a história do cabra que foi chamado pro escritório,', 42, FE, 400, 980) + C(600, 424, 'levou a marmita e descobriu que não era emprego nenhum', 42, FE, 400, 980)
# the woodcut
o += f'<rect x="104" y="448" width="992" height="332" fill="none" stroke="{INK}" stroke-width="8" filter="url(#knife)"/>'
o += ''.join(carve(f'M{226 + 74 * math.cos(a - .09):.0f} {560 + 74 * math.sin(a - .09):.0f}L{226 + 108 * math.cos(a):.0f} {560 + 108 * math.sin(a):.0f}L{226 + 74 * math.cos(a + .09):.0f} {560 + 74 * math.sin(a + .09):.0f}Z') for a in (i * math.pi / 9 for i in range(18))) + carve('M226 500a60 60 0 1 0 .1 0Z') + gouge('M196 540q14 -12 28 0M236 540q14 -12 28 0M194 578q32 30 66 0', 6)
def cactus(x, k): return carve(f'M{x - 16 * k} 744V{744 - 190 * k}q{16 * k} {-28 * k} {32 * k} 0V744Z') + carve(f'M{x - 16 * k} {744 - 80 * k}H{x - 62 * k}V{744 - 160 * k}q{14 * k} {-22 * k} {28 * k} 0V{744 - 110 * k}H{x - 16 * k}Z') + carve(f'M{x + 16 * k} {744 - 60 * k}H{x + 62 * k}V{744 - 140 * k}q{-14 * k} {-22 * k} {-28 * k} 0V{744 - 90 * k}H{x + 16 * k}Z') + gouge(f'M{x} {744 - 180 * k}V730M{x - 48 * k} {744 - 150 * k}v{50 * k}M{x + 48 * k} {744 - 130 * k}v{50 * k}', 3)
o += cactus(1010, 1.2)
o += carve('M112 748H1088V774H112Z') + ''.join(gouge(f'M{x} {758 + r.randint(-7, 7)}l{r.randint(20, 50)} {r.randint(-5, 5)}', 4) for x in range(130, 1040, 62))
o += wood(('red', 'mug', 'square-black'), 352, 744 - 32 * 8, 8) + wood(('gold', 'cloud', 'square-black'), 646, 744 - 32 * 8, 8)
o += ''.join(carve(f'M{x} {y}q14 -16 28 0q14 -16 28 0q-14 -6 -28 8q-14 -14 -28 -8Z') for x, y in ((790, 500), (866, 540), (360, 486)))
# the plain line
o += carve('M104 796H1096V892H104Z') + C(600, 838, 'Não é vaga de verdade.', 42, AL, 400, 950, PINK) + C(600, 878, 'Sem salário, sem entrevista, nada pra preencher.', 36, CT, 700, 960, PINK)
def num(y, n): return carve(f'M138 {y - 36}a34 34 0 1 0 .1 0Z') + C(138, y + 15, n, 40, AL, 400, fill=PINK)
o += num(938, '1') + S(194, 934, 'Faça um endereço Solana', 36) + T(194, 978, 'phantom.com/download', 36, INK, M, 700)
o += num(1034, '2') + S(194, 1030, 'Faça um endereço Tezos', 36) + T(194, 1074, 'wallet.kukai.app', 36, INK, M, 700)
o += num(1130, '3') + S(194, 1126, 'Responda com um dos dois endereços.', 36, mx=900) + S(194, 1168, 'O pacote de festas é de graça, um por pessoa.', 36, AL, 400, 900)
o += S(194, 1204, 'Solana: 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO e dois centavos de dólar', 29, mx=900) + S(194, 1238, 'Tezos: uma imagem Office Noun', 29)
o += num(1296, '4') + S(194, 1290, 'Também estamos na pump.fun', 36) + T(194, 1334, CA, 34, INK, M, 700, mx=900)
o += carve('M104 1350H1096L1092 1356H108Z') + C(600, 1388, 'É memecoin e não promete nada.  @officenoun', 30, mx=980) + C(600, 1420, 'Ninguém do escritório vai pedir senha nem palavras secretas.', 30, mx=980)
im = render(o)
# cheap coloured newsprint, ink squashed unevenly, two rusty staples
rng = np.random.default_rng(44); f = im.astype(np.float32)
dark = (f.sum(2) < 120); spk = cv2.GaussianBlur(rng.random((H, W)).astype(np.float32), (3, 3), 0); f += ((spk > .66) & dark)[..., None] * 42
blot = cv2.resize(rng.normal(0, 1, (50, 40)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); f *= 1 + blot[..., None] * .015
f = np.clip(f, 0, 255).astype(np.uint8)
for y in (420, 1080): cv2.line(f, (50, y), (51, y + 50), (70, 90, 120), 6, cv2.LINE_AA); cv2.line(f, (49, y + 2), (50, y + 48), (180, 190, 200), 2, cv2.LINE_AA)
save(paper(f, 12, .045))
