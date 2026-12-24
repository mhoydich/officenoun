"""thailand: a day-glo temple fair poster, silkscreened on black and stapled to a pole.   python3 th.py"""
from common import *
import math
fonts('kanit/800', 'kanit/900', 'kanit/700', 'chonburi/400', 'ibm-plex-mono/700')
PINK, GREEN, ORANGE, YELLOW, BLACK, WHITE, CYAN = '#ff2a93', '#4dff3b', '#ff7a12', '#fff21f', '#0d0b10', '#fffdf4', '#19e3ff'
K = 'font-family="Kanit" font-weight="900"'; C = 'font-family="Chonburi,Kanit"'; M = "font-family=\"'IBM Plex Mono'\" font-weight=\"700\""

def t(x, y, s, size, fill, font=K, outline=(), anchor='middle', extra='', deep=None):
    """thick show-card letters: a block shadow, then rings of outline from the outside in, then the face"""
    a = f'x="{x}" y="{y}" font-size="{size}" text-anchor="{anchor}" {font} {extra}'; o = ''
    wide = outline[0][1] if outline else 0
    if deep:
        for k in range(deep[1], 0, -2): o += f'<text {a} transform="translate({k} {k})" fill="{deep[0]}" stroke="{deep[0]}" stroke-width="{wide}" stroke-linejoin="round">{s}</text>'
    for c, w in outline: o += f'<text {a} fill="{c}" stroke="{c}" stroke-width="{w}" stroke-linejoin="round">{s}</text>'
    return o + f'<text {a} fill="{fill}">{s}</text>'

def burst(x, y, r1, r2, n, fill, turn=0.0):
    pts = ' '.join(f'{x + (r1 if i % 2 == 0 else r2) * math.cos(turn + i * math.pi / n):.0f},{y + (r1 if i % 2 == 0 else r2) * math.sin(turn + i * math.pi / n):.0f}' for i in range(2 * n))
    return f'<polygon points="{pts}" fill="{fill}" stroke="{BLACK}" stroke-width="5" stroke-linejoin="round"/>'

def rays(x, y, r, n, c, op):
    return ''.join(f'<path d="M{x} {y}L{x + r * math.cos(a):.0f} {y + r * math.sin(a):.0f}L{x + r * math.cos(a + math.pi / n):.0f} {y + r * math.sin(a + math.pi / n):.0f}Z" fill="{c}" opacity="{op}"/>' for a in (i * 2 * math.pi / n for i in range(n)))

o = f'<rect width="{W}" height="{H}" fill="{BLACK}"/>' + rays(600, 250, 1500, 28, '#3b0f5c', .75)
# the troupe's strip along the top
o += f'<path d="M0 0H{W}V70l-30 16-30-16-30 16' + ''.join('l-30-16-30 16' for _ in range(18)) + f'L0 70Z" fill="{GREEN}"/>'
o += t(600, 56, 'คณะ OFFICE NOUN ภูมิใจเสนอ  ·  วันเดียวเท่านั้น ทุกวัน', 36, BLACK, C)
# headline
o += t(600, 250, 'มาร่วมวง', 190, YELLOW, outline=((BLACK, 46), (PINK, 30), (BLACK, 8)), deep=('#8a0a55', 16))
o += t(600, 432, 'กันเถอะ', 168, PINK, outline=((BLACK, 44), (WHITE, 28), (BLACK, 8)), deep=('#0a6b63', 14))
for x, y, r in ((95, 165, 74), (1110, 160, 82)): o += burst(x, y, r, r * .55, 14, ORANGE)
o += t(95, 185, 'ฟรี', 62, YELLOW, outline=((BLACK, 12),)) + t(1110, 182, 'ฟรี', 68, YELLOW, outline=((BLACK, 12),))
# one day only, every day
o += f'<g transform="rotate(-2.2 600 505)"><path d="M70 470H1130L1098 508L1130 546H70L102 508Z" fill="{ORANGE}" stroke="{WHITE}" stroke-width="6"/>' + t(600, 529, 'ไม่ใช่งานจริง: ไม่มีเงินเดือน ไม่มีสัมภาษณ์', 45, WHITE, C, outline=((BLACK, 12),)) + '</g>'
# the line-up, each with a name board like the singers get
cast = [(('red', 'mug', 'square-black'), 'พี่แก้ว', CYAN, 5), (('bluegrey', 'frog', 'square-red'), 'น้องกบ', GREEN, 6), (('computerblue', 'cake', 'square-red'), 'เจ๊เค้ก', YELLOW, 7),
        (('gold', 'calculator', 'square-black'), 'น้าคิดเลข', ORANGE, 6), (('teal', 'fan', 'square-black'), 'ลุงพัดลม', PINK, 5)]
x = 26
for spec, name, c, s in cast:
    w = 32 * s; cx = x + w / 2; base = 790
    o += burst(cx, base - w * .5, w * .63, w * .5, 18, c, .2 * s) + f'<circle cx="{cx}" cy="{base - w * .5}" r="{w * .46}" fill="{BLACK}" opacity=".16"/>' + nsvg(spec, x, base - w, s)
    o += f'<rect x="{cx - 92}" y="{base + 6}" width="184" height="52" rx="8" fill="{WHITE}" stroke="{c}" stroke-width="6"/>' + t(cx, base + 44, name, 30, BLACK, C)
    x += w + (1200 - 52 - 32 * 29) / 4
# the programme: four numbers
def row(y, h, n, c):
    return f'<rect x="28" y="{y}" width="1144" height="{h}" rx="18" fill="{c}" stroke="{WHITE}" stroke-width="5"/>' + burst(96, y + h / 2, 53, 39, 12, BLACK) + t(96, y + h / 2 + 25, n, 70, YELLOW)
o += row(872, 112, '1', PINK) + t(180, 918, 'สร้างที่อยู่ Solana', 44, WHITE, outline=((BLACK, 10),), anchor='start') + t(1150, 964, 'phantom.com/download', 44, BLACK, M, anchor='end', extra='textLength="560"')
o += row(996, 112, '2', CYAN) + t(180, 1042, 'สร้างที่อยู่ Tezos', 44, WHITE, outline=((BLACK, 10),), anchor='start') + t(1150, 1088, 'wallet.kukai.app', 44, BLACK, M, anchor='end', extra='textLength="450"')
o += row(1118, 192, '3', GREEN) + t(180, 1164, 'เอาที่อยู่อันไหนก็ได้มาตอบใต้โพสต์', 43, BLACK, anchor='start') + t(180, 1209, 'รับชุดของขวัญวันหยุด ฟรี คนละชุด', 39, '#8a0a55', anchor='start')
o += f'<rect x="180" y="1219" width="978" height="86" rx="10" fill="{BLACK}"/>'
o += t(194, 1253, 'Solana: 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO และเงินสองเซนต์', 31, YELLOW, 'font-family="Kanit" font-weight="700"', anchor='start', extra='xml:space="preserve"')
o += t(194, 1293, 'Tezos: รูป Office Noun หนึ่งรูป', 31, WHITE, 'font-family="Kanit" font-weight="700"', anchor='start')
o += row(1320, 108, '4', YELLOW) + t(180, 1362, 'เราอยู่บน pump.fun ด้วย', 40, BLACK, anchor='start') + t(180, 1411, CA, 35, BLACK, M, anchor='start', extra='textLength="972"')
# the small print
o += t(600, 1462, 'เป็นมีมคอยน์ ไม่สัญญาอะไรทั้งนั้น  ·  @officenoun', 27, WHITE, 'font-family="Kanit" font-weight="700"')
o += t(600, 1492, 'ไม่มีใครในออฟฟิศจะขอรหัสผ่านหรือคำลับกู้กระเป๋าของคุณ', 27, YELLOW, 'font-family="Kanit" font-weight="700"')

with Shot() as s: im = s.svg(W, H, o, 'thn', False)
# off the screen and onto the pole: ink that didn't quite take, two folds, four staples
rng = np.random.default_rng(24); f = im.astype(np.float32)
grain = cv2.resize(rng.normal(0, 1, (H // 2, W // 2)).astype(np.float32), (W, H)); f *= (1 + grain[..., None] * .045)
speck = cv2.GaussianBlur((rng.random((H, W)) > .9965).astype(np.float32), (3, 3), 0); f += speck[..., None] * 90 * (rng.random((H, W, 1)) > .5)
for y0 in (858,): d = np.arange(H, dtype=np.float32) - y0; f += (np.exp(-(d / 2.2) ** 2) * 26 - np.exp(-((d - 5) / 4) ** 2) * 18)[:, None, None]
d = np.arange(W, dtype=np.float32) - 466; f += (np.exp(-(d / 2.0) ** 2) * 14 - np.exp(-((d + 5) / 4) ** 2) * 10)[None, :, None]
im = np.clip(f, 0, 255).astype(np.uint8)
for x, y, a in ((20, 24, -.5), (1180, 22, .4), (18, 1474, .3), (1182, 1476, -.35)):
    dx, dy = int(20 * math.cos(a)), int(20 * math.sin(a)); cv2.line(im, (x - dx + 3, y - dy + 4), (x + dx + 3, y + dy + 4), (20, 18, 16), 7, cv2.LINE_AA); cv2.line(im, (x - dx, y - dy), (x + dx, y + dy), (178, 182, 186), 6, cv2.LINE_AA); cv2.line(im, (x - dx, y - dy - 1), (x + dx, y + dy - 1), (236, 238, 240), 2, cv2.LINE_AA)
cv2.imwrite(f'{OUT}/thn.png', im); small(im, 'thn')
