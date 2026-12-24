"""mexico: the painted wall of a taqueria. everything on the menu is one of the steps."""
from common3 import *
fonts('alfa-slab-one/400', 'ibm-plex-mono/700', 'oswald/700')
BK, WH, RED, DRED, YEL, BLUE, DBLUE, PINK, GRN, CREAM = '#17110e', '#fffaf0', '#d9261c', '#7e1109', '#ffc814', '#17529c', '#0b2a57', '#e5347f', '#14804a', '#fff0c4'
BW, KN, AL, OS, M = "'Bowlby One'", 'Knewave', "'Alfa Slab One'", 'Oswald', "'IBM Plex Mono'"
def rot(x, y, s, size, fill, shade, fam=BW, mx=None, a='middle', d=9, lw=9, line=WH):   # the rotulista's letter: white rim, long shadow to the right and down
    o = ''.join(T(x + k, y + k, s, size, shade, fam, 400, a, mx, extra=f'stroke="{shade}" stroke-width="{lw}" stroke-linejoin="round"') for k in range(d, 0, -1))
    return o + T(x, y, s, size, line, fam, 400, a, mx, extra=f'stroke="{line}" stroke-width="{lw}" stroke-linejoin="round"') + T(x, y, s, size, fill, fam, 400, a, mx)
def S(x, y, s, size, fill, fam=OS, wt=700, mx=None, a='start'): return T(x, y, s, size, fill, fam, wt, a, mx)
o = f'<rect width="{W}" height="{H}" fill="{YEL}"/>'
# the wall: a pink head, a yellow body, a blue dado against the splashes
o += f'<rect width="{W}" height="256" fill="{PINK}"/><rect y="256" width="{W}" height="14" fill="{DBLUE}"/><rect y="270" width="{W}" height="6" fill="{WH}"/><rect y="1352" width="{W}" height="148" fill="{BLUE}"/><rect y="1340" width="{W}" height="12" fill="{RED}"/>'
o += rot(600, 108, 'TAQUERÍA', 80, YEL, DRED, BW, 660) + rot(600, 214, 'LA OFICINA', 92, WH, DBLUE, BW, 690, line=DBLUE)
for spec, x in ((('red', 'taco-classic', 'square-black'), 36), (('green', 'pineapple', 'square-black'), 972)):
    o += f'<circle cx="{x + 96}" cy="140" r="108" fill="{CREAM}" stroke="{DBLUE}" stroke-width="7"/>' + nsvg(spec, x, 46, 6)
o += rot(600, 382, '¡PÁSELE, HAY LUGAR!', 96, RED, DBLUE, BW, 1100, d=11)
o += f'<rect x="56" y="420" width="1088" height="122" rx="10" fill="{WH}" stroke="{BK}" stroke-width="6"/>' + S(600, 476, 'NO ES CHAMBA DE VERDAD.', 50, RED, AL, 400, 1040, 'middle') + S(600, 523, 'Sin sueldo, sin entrevista, sin nada que llenar.', 38, BK, OS, 700, 1040, 'middle')
def item(y, n, name): return f'<circle cx="94" cy="{y - 18}" r="40" fill="{RED}" stroke="{BK}" stroke-width="5"/>' + rot(94, y, n, 46, WH, BK, BW, d=4, lw=4, line=BK) + rot(154, y, name, 44, BLUE, BK, BW, 770, 'start', d=4, lw=6) + rot(1150, y, 'GRATIS', 42, RED, BK, BW, 190, 'end', d=4, lw=6)
def link(y, s): return f'<rect x="154" y="{y - 38}" width="640" height="54" rx="6" fill="{CREAM}"/>' + T(170, y, s, 38, BK, M, 700, mx=600)
def rule(y): return f'<path d="M56 {y}H1144" stroke="{BK}" stroke-width="4" stroke-dasharray="2 14" stroke-linecap="round"/>'
o += item(612, '1', 'DIRECCIÓN SOLANA') + link(668, 'phantom.com/download') + rule(702)
o += item(766, '2', 'DIRECCIÓN TEZOS') + link(822, 'wallet.kukai.app') + rule(856)
o += item(920, '3', 'CANASTA NAVIDEÑA') + S(154, 970, 'Conteste con cualquiera de las dos. Una por persona.', 38, BK, mx=990)
o += S(154, 1014, 'Solana, con todo: 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO y dos centavos de dólar', 30, DRED, mx=990) + S(154, 1052, 'Tezos: una imagen de Office Noun', 30, DRED) + rule(1086)
o += item(1152, '4', 'TAMBIÉN EN PUMP.FUN') + f'<rect x="56" y="1180" width="1088" height="62" rx="6" fill="{WH}" stroke="{BK}" stroke-width="5"/>' + S(600, 1222, CA, 36, BK, M, 700, 1056, 'middle')
# the other sign every counter has, and the one who minds the salsa
o += rot(440, 1312, 'HOY NO SE FÍA:', 46, GRN, BK, KN, 440, d=4, lw=6) + rot(826, 1312, 'ES GRATIS.', 46, RED, BK, KN, 330, d=4, lw=6)
o += nsvg(('yellow', 'chilli', 'square-black'), 66, 1340, 4) + nsvg(('computerblue', 'mug', 'square-black'), 1006, 1340, 4)
o += S(600, 1398, 'Es memecoin y no promete nada.  @officenoun', 32, WH, OS, 700, 780, 'middle')
o += S(600, 1440, 'Nadie de la oficina le va a pedir contraseñas', 32, YEL, OS, 700, 780, 'middle') + S(600, 1478, 'ni palabras secretas.', 32, YEL, OS, 700, 780, 'middle')
im = render(o)
# plaster, brush strokes, a crack and the grime by the pavement
rng = np.random.default_rng(52); f = im.astype(np.float32)
for scale, amt in (((60, 48), .03), ((300, 240), .022)):
    n = cv2.resize(rng.normal(0, 1, scale).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); f *= 1 + n[..., None] * amt
streak = cv2.resize(rng.normal(0, 1, (500, 10)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC); f *= 1 + streak[..., None] * .016
yy = np.arange(H, dtype=np.float32)[:, None]; f *= (1 - .14 * np.clip((yy - 1440) / 60, 0, 1))[..., None]
f = np.clip(f, 0, 255).astype(np.uint8)
def crack(x, y, n, a):
    for _ in range(n):
        nx, ny = x + math.cos(a) * 14 + rng.uniform(-6, 6), y + math.sin(a) * 14 + rng.uniform(-6, 6); cv2.line(f, (int(x), int(y)), (int(nx), int(ny)), (60, 80, 100), 2, cv2.LINE_AA); x, y = nx, ny
crack(0, 1128, 3, -.5)
save(paper(f, 3, .025))
