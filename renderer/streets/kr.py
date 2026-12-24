"""korea: a yellow photocopy taped to a concrete pole, with tear-off tabs.   python3 kr.py"""
import os; os.environ['SHOTDIR'] = '/tmp/wk/streets/tmp-kr'
from apac2 import *
fonts('black-han-sans/400', 'ibm-plex-mono/700', 'nanum-pen-script/400')
HAN, GO, MONO, PEN = "'Black Han Sans'", "'Noto Sans CJK KR'", "'IBM Plex Mono'", "'Nanum Pen Script'"
INK, PAPER = '#121110', '#ffe23a'; r = random.Random(3)
def t(x, y, s, size, fill=INK, fam=GO, w=900, anchor='start', extra=''): return tx(x, y, s, size, fill, fam, w, anchor, 'lang="ko" xml:space="preserve" ' + extra)
def fit(x, y, s, size, wide, fam=GO, anchor='start', fill=INK, w=900): return t(x, y, s, size, fill, fam, w, anchor, f'textLength="{wide}" lengthAdjust="spacingAndGlyphs"')
o = '''<defs><linearGradient id="pole" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#55544f"/><stop offset=".12" stop-color="#8d8b83"/><stop offset=".42" stop-color="#c3c0b6"/><stop offset=".8" stop-color="#98968e"/><stop offset="1" stop-color="#5a5953"/></linearGradient>
<filter id="far" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter><filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="copy"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope="1.35" intercept="-.16"/><feFuncG type="linear" slope="1.35" intercept="-.16"/><feFuncB type="linear" slope="1.35" intercept="-.16"/></feComponentTransfer></filter></defs>'''
# the street behind, out of focus
o += f'<rect width="{W}" height="{H}" fill="#9fb4c4"/><g filter="url(#far)"><rect x="-30" y="330" width="190" height="1220" fill="#8d4f3c"/><rect x="1040" y="180" width="200" height="1360" fill="#b9a58a"/>'
for y in range(380, 1300, 150): o += f'<rect x="10" y="{y}" width="80" height="80" fill="#3f5560"/><rect x="1110" y="{y - 120}" width="70" height="84" fill="#46606a"/>'
o += '<rect x="-30" y="1360" width="1260" height="170" fill="#4d4b49"/></g><path d="M0 90Q300 150 600 70T1200 130M0 170Q500 220 1200 40" stroke="#22211f" stroke-width="5" fill="none"/>'
# the pole
o += '<rect x="92" y="0" width="1016" height="1500" fill="url(#pole)"/>'
for _ in range(1500): x, y = r.randint(96, 1100), r.randint(0, 1500); o += f'<circle cx="{x}" cy="{y}" r="{r.choice([1, 1.5, 2, 3])}" fill="{r.choice(["#45443f", "#dedbd0"])}" opacity=".35"/>'
for x, y, a in ((94, 620, -5), (1032, 1040, 7), (100, 1180, 3), (1040, 330, -9)): o += f'<g transform="rotate({a} {x} {y})"><rect x="{x}" y="{y}" width="72" height="34" fill="#d9c79a" opacity=".7"/><rect x="{x + 8}" y="{y + 30}" width="40" height="22" fill="#eee9da" opacity=".8"/></g>'
# the sheet, with two tabs already gone
X0, X1, Y0, CUT, Y1, TW = 140, 1060, 44, 1246, 1474, 92
tabs = [i for i in range(10) if i not in (2, 6)]
sheet = f'<rect x="{X0}" y="{Y0}" width="{X1 - X0}" height="{CUT - Y0}"/>' + ''.join(f'<rect x="{X0 + i * TW}" y="{CUT - 1}" width="{TW}" height="{Y1 - CUT}"/>' for i in tabs)
o += f'<g fill="#000" opacity=".3" filter="url(#soft)" transform="translate(12 14)">{sheet}</g><g fill="{PAPER}">{sheet}</g>'
for i in (2, 6): x = X0 + i * TW; o += f'<path d="M{x} {CUT}' + ''.join(f'L{x + k * 11.5:.0f} {CUT + r.randint(2, 20)}' for k in range(1, 8)) + f'L{x + TW} {CUT}Z" fill="{PAPER}"/>'
for i in range(11):
    x = X0 + i * TW
    if 0 < i < 10: o += f'<path d="M{x} {CUT}V{Y1 if (i in tabs or i - 1 in tabs) else CUT}" stroke="{INK}" stroke-width="2" stroke-dasharray="9 7"/>'
o += f'<path d="M{X0} {CUT}H{X1}" stroke="{INK}" stroke-width="2" stroke-dasharray="9 7" opacity=".6"/>'
for i in tabs: cx = X0 + i * TW + TW / 2; o += f'<g transform="rotate(90 {cx} {(CUT + Y1) / 2})">' + t(cx, (CUT + Y1) / 2 + 9, 'officenoun.xyz', 26, INK, MONO, 700, 'middle') + '</g>'
# headline
o += fit(600, 236, '동료 구함', 200, 850, HAN, 'middle', INK, 400)
o += fit(600, 312, '진짜 채용 아님. 월급 없음. 면접 없음.', 50, 852, anchor='middle')
o += f'<path d="M174 338H1026" stroke="{INK}" stroke-width="9"/>'
# the picture, as if he were somebody's cat
o += '<rect x="178" y="362" width="264" height="268" fill="#f4f1e4" stroke="#121110" stroke-width="6"/><g filter="url(#copy)">' + nsvg(('red', 'cat', 'square-black'), 198, 376, 7) + '</g>' + t(310, 672, '특징: 안경 착용', 40, INK, PEN, 400, 'middle')
o += fit(474, 436, '사무실 동료를', 68, 548, HAN, w=400) + fit(474, 514, '찾습니다.', 68, 390, HAN, w=400) + fit(474, 594, '경력 무관, 야근 없음.', 52, 548)
def num(y, n): return f'<circle cx="212" cy="{y}" r="36" fill="{INK}"/>' + t(212, y + 19, n, 54, PAPER, HAN, 400, 'middle')
def url(y, s): return t(272, y, s, 44, INK, MONO, 700)
o += num(726, '1') + t(272, 728, '솔라나 주소 만들기', 48, INK, HAN, 400) + url(778, 'phantom.com/download')
o += num(836, '2') + t(272, 838, '테조스 주소 만들기', 48, INK, HAN, 400) + url(888, 'wallet.kukai.app')
o += num(946, '3') + t(272, 950, '둘 중 하나를 댓글로 남기기', 48, INK, HAN, 400) + t(272, 997, '연말 꾸러미 무료, 1인 1개', 36) + t(272, 1040, '솔라나: OFFICENOUN 1, TEAMMOON 1, TEAMOO 100, 2센트', 26, INK, GO, 700) + t(272, 1077, '테조스: Office Noun 그림 한 점', 28, INK, GO, 700)
o += num(1116, '4') + t(272, 1130, 'pump.fun에도 있습니다', 46, INK, HAN, 400) + fit(174, 1180, CA, 31, 852, MONO, w=700)
o += t(600, 1210, '밈코인입니다. 아무것도 약속하지 않습니다.  @officenoun', 25, INK, GO, 700, 'middle') + t(600, 1238, '사무실에서 비밀번호나 복구 문구를 묻는 일은 없습니다.', 25, INK, GO, 700, 'middle')
# tape, lots of it
for x, y, a in ((150, 58, -38), (1052, 54, 36), (148, 700, -84), (1056, 780, 88)):
    o += f'<g transform="rotate({a} {x} {y})"><rect x="{x - 80}" y="{y - 30}" width="160" height="60" fill="#e8d9a8" opacity=".62"/><rect x="{x - 80}" y="{y - 22}" width="160" height="8" fill="#fff" opacity=".35"/></g>'
with Shot() as s: im = s.svg(W, H, o, 'kr', False)
# through the copier: grain and a little toner where it should not be
rng = np.random.default_rng(6); f = im.astype(np.float32); sp = cv2.GaussianBlur((rng.random((H, W)) > .9975).astype(np.float32), (3, 3), 0); f *= (1 - sp[..., None] * .9)
save(grain(np.clip(f, 0, 255).astype(np.uint8), .045), 'kr')
