"""japan: a kairanban, the office circular on a clipboard, seen from above on an old steel desk.   python3 jp.py"""
import os; os.environ['SHOTDIR'] = '/tmp/wk/streets/tmp-jp'
from apac2 import *
fonts('klee-one/600')
INK, PENCIL, RED, PAPER = '#1c3274', '#4a4a50', '#cf2e22', '#f6f3e9'
MIN, GO = "'Noto Serif CJK JP'", "'Noto Sans CJK JP'"; HAND, MONO = "'Klee One'", "'IBM Plex Mono'"
fonts('ibm-plex-mono/700', 'ibm-plex-mono/500')
r = random.Random(7)
def t(x, y, s, size, fill=INK, fam=GO, w=500, anchor='start', extra=''): return tx(x, y, s, size, fill, fam, w, anchor, 'lang="ja" xml:space="preserve" ' + extra)
ln = lambda x1, y1, x2, y2, w=2.5, c=INK: f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{c}" stroke-width="{w}" fill="none"/>'
o = '''<defs>
<linearGradient id="desk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a9b2a6"/><stop offset=".55" stop-color="#929c91"/><stop offset="1" stop-color="#7d877d"/></linearGradient>
<linearGradient id="metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f3f4"/><stop offset=".45" stop-color="#9aa1a6"/><stop offset="1" stop-color="#d3d7da"/></linearGradient>
<filter id="stamp" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".11" numOctaves="3" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" result="d"/><feTurbulence type="fractalNoise" baseFrequency=".35" numOctaves="2" seed="9" result="m"/><feColorMatrix in="m" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.5 2.35" result="a"/><feComposite in="d" in2="a" operator="in"/></filter>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter></defs>'''
o += f'<rect width="{W}" height="{H}" fill="url(#desk)"/>'
for _ in range(230):                                                                    # forty years of scratches
    x, y = r.randint(0, W), r.randint(0, H); l = r.randint(8, 110); o += ln(x, y, x + l, y + r.randint(-6, 6), r.choice([.6, 1, 1.4]), r.choice(['#c7cec4', '#6c766c', '#b9c0b6']))
o += '<path d="M0 1488H1200" stroke="#5f685f" stroke-width="3"/><path d="M0 1492H1200" stroke="#c2c9bf" stroke-width="3"/>'
# the board
b = '<rect x="88" y="66" width="1040" height="1276" rx="22" fill="#000" opacity=".34" filter="url(#soft)"/><rect x="72" y="46" width="1040" height="1276" rx="22" fill="#9a6b42" stroke="#6e4a2c" stroke-width="4"/>'
for _ in range(160): x, y = r.randint(84, 1080), r.randint(60, 1300); b += ln(x, y, x + r.randint(10, 40), y, 1.2, r.choice(['#85592f', '#ad7d52']))
# the form
b += f'<rect x="108" y="108" width="970" height="1194" fill="#000" opacity=".22"/><rect x="102" y="102" width="970" height="1194" fill="{PAPER}"/>'
# coffee, set down on it once
b += '<g fill="none" stroke="#a8743c"><circle cx="968" cy="262" r="82" stroke-width="9" opacity=".16"/><path d="M905 210a82 82 0 0 1 131 6M1040 306a86 86 0 0 1-96 37" stroke-width="5" opacity=".3"/></g>'
# head
b += t(146, 262, '回覧', 150, INK, MIN, 900, extra='letter-spacing="10"')
b += ln(146, 290, 462, 290, 5) + ln(146, 299, 462, 299, 2)
for i, (k, v) in enumerate((('件　名', '入社のご案内'), ('発　信', '事務所'), ('日　付', '令和8年12月24日'))):
    y = 140 + i * 58; b += f'<rect x="500" y="{y}" width="534" height="58" fill="none" stroke="{INK}" stroke-width="2.5"/>' + ln(640, y, 640, y + 58) + t(570, y + 40, k, 27, anchor='middle') + t(660, y + 41, v, 33, INK, MIN, 700)
b += t(588, 364, '求人ではありません。給料は出ません。面接もありません。', 34, INK, GO, 900, 'middle', 'textLength="884" lengthAdjust="spacingAndGlyphs"')
# the four things
def row(y, h, n): return f'<rect x="140" y="{y}" width="894" height="{h}" fill="none" stroke="{INK}" stroke-width="2.5"/>' + ln(222, y, 222, y + h) + t(181, y + h / 2 + 20, n, 58, INK, MIN, 900, 'middle')
def mono(x, y, s, size=42, ex=''): return t(x, y, s, size, '#111a3c', MONO, 700, extra=ex)
b += row(386, 118, '1') + t(246, 434, 'Solana のアドレスを作る', 38, w=700) + mono(246, 486, 'phantom.com/download') + t(1012, 484, '無料・約3分', 29, anchor='end')
b += row(504, 118, '2') + t(246, 552, 'Tezos のアドレスを作る', 38, w=700) + mono(246, 604, 'wallet.kukai.app') + t(1012, 602, '無料・Google でログイン', 29, anchor='end')
b += row(622, 262, '3') + t(246, 672, 'どちらかのアドレスを返信する', 38, w=700) + t(246, 718, '年末セットをお送りします（無料・おひとり様一回）', 31)
b += ln(246, 740, 1012, 740, 1.5) + t(246, 784, 'Solana：', 30, w=700) + t(372, 784, 'OFFICENOUN 1、TEAMMOON 1、', 30) + t(372, 824, 'TEAMOO 100、2セント', 30) + t(246, 866, 'Tezos：', 30, w=700) + t(372, 866, 'Office Noun の絵 一枚', 30)
b += row(884, 118, '4') + t(246, 932, 'pump.fun にもいます', 38, w=700) + mono(246, 980, CA, 29, 'textLength="768" lengthAdjust="spacingAndGlyphs"')
b += t(146, 1043, 'これはミームコインです。何もお約束しません。', 27, w=500) + t(146, 1081, '事務所の者がパスワードや復元フレーズをお聞きすることはありません。', 27)
# the stamp row
x0, bw, y0 = 243, 158, 1100
b += f'<rect x="{x0 - 103}" y="{y0}" width="{103 + bw * 5 + 1}" height="174" fill="none" stroke="{INK}" stroke-width="2.5"/>' + ln(x0, y0, x0, y0 + 174) + ln(x0, y0 + 46, x0 + bw * 5 + 1, y0 + 46)
for i, ch in enumerate('閲覧印'): b += t(191, y0 + 52 + i * 44, ch, 34, INK, MIN, 700, 'middle')
for i, k in enumerate(('部長', '課長', '係長', '担当', '猫')): b += t(x0 + bw * i + bw / 2, y0 + 34, k, 30, anchor='middle') + (ln(x0 + bw * i, y0, x0 + bw * i, y0 + 174) if i else '')
def hanko(cx, cy, name, rot): return f'<g transform="rotate({rot} {cx} {cy})" filter="url(#stamp)" opacity=".93"><circle cx="{cx}" cy="{cy}" r="52" fill="none" stroke="{RED}" stroke-width="6"/>' + ''.join(t(cx, cy - 6 + k * 42, c, 40, RED, MIN, 900, 'middle') for k, c in enumerate(name)) + '</g>'
for i, (n, rot, dx, dy) in enumerate((('佐藤', -3, 0, 0), ('鈴木', 2, 4, -2), ('高橋', 19, -7, 6), ('田中', -5, 2, 2))): b += hanko(x0 + bw * i + bw / 2 + dx, y0 + 110 + dy, n, rot)
px, py = x0 + bw * 4 + bw / 2, y0 + 114
b += f'<g transform="rotate(-14 {px} {py})" filter="url(#stamp)" fill="{RED}" opacity=".9"><path d="M{px - 34} {py + 30}C{px - 40} {py + 6} {px - 14} {py - 8} {px} {py - 6}C{px + 16} {py - 8} {px + 40} {py + 8} {px + 33} {py + 31}C{px + 25} {py + 47} {px + 10} {py + 33} {px} {py + 34}C{px - 12} {py + 33} {px - 26} {py + 47} {px - 34} {py + 30}Z"/>' + ''.join(f'<ellipse cx="{px + dx}" cy="{py + dy}" rx="11" ry="15" transform="rotate({a} {px + dx} {py + dy})"/>' for dx, dy, a in ((-40, -8, -32), (-15, -33, -10), (16, -33, 10), (41, -8, 32))) + '</g>'
# pencil notes from whoever had it before
b += '<g transform="rotate(-3 880 1042)">' + t(1024, 1042, '猫の印も有効です', 29, PENCIL, HAND, 600, 'end') + '</g>'
b += f'<ellipse cx="906" cy="474" rx="42" ry="24" fill="none" stroke="{RED}" stroke-width="4" opacity=".85" transform="rotate(-5 906 474)"/>'
# the clip of the board
b += '<rect x="420" y="40" width="348" height="78" rx="12" fill="#000" opacity=".22"/><path d="M522 46c0-44 144-44 144 0" fill="none" stroke="#8d949a" stroke-width="13"/><rect x="412" y="32" width="364" height="76" rx="12" fill="url(#metal)" stroke="#6d747a" stroke-width="3"/><circle cx="456" cy="70" r="11" fill="#5d646a"/><circle cx="732" cy="70" r="11" fill="#5d646a"/>'
# a paper clip on the corner
b += '<g transform="rotate(12 1058 140)" fill="none" stroke-linecap="round"><path d="M1042 196V104a22 22 0 0 1 44 0v106a15 15 0 0 1-30 0v-94a8 8 0 0 1 16 0v82" stroke="#5f666c" stroke-width="7"/><path d="M1041 195V103a22 22 0 0 1 44 0v106a15 15 0 0 1-30 0v-94a8 8 0 0 1 16 0v82" stroke="#e4e8ea" stroke-width="3"/></g>'
o += f'<g transform="rotate(-.5 600 690)">{b}</g>'
# the last line, on a slip of tape at the foot of the board
o += '<g transform="rotate(.6 452 1381)"><rect x="160" y="1346" width="590" height="68" fill="#000" opacity=".2" transform="translate(5 6)"/><rect x="160" y="1346" width="590" height="68" fill="#f1e7bd"/>' + t(455, 1391, '読み終わりましたら、次の方へ。', 33, INK, HAND, 600, 'middle') + '</g>'
o += t(455, 1462, '@officenoun', 30, '#1d251f', MONO, 700, 'middle')
# a pencil, lying by itself
o += '<g transform="rotate(-86 1158 830)"><rect x="903" y="822" width="520" height="30" rx="4" fill="#000" opacity=".25"/><rect x="908" y="814" width="430" height="30" fill="#2f6b4f"/><rect x="908" y="814" width="430" height="9" fill="#46896a"/><rect x="880" y="814" width="28" height="30" rx="8" fill="#d9868a"/><rect x="902" y="814" width="22" height="30" fill="#c9ced2"/><path d="M1338 814l64 15-64 15z" fill="#e3bd8a"/><path d="M1380 824l22 5-22 5z" fill="#2b2b30"/></g>'
# three colleagues at the near edge, waiting for their turn
for spec, x in ((('red', 'mug', 'square-black'), 752), (('computerblue', 'fax-machine', 'square-red'), 900), (('gold', 'calculator', 'square-black'), 1036)):
    o += f'<ellipse cx="{x + 80}" cy="1490" rx="62" ry="9" fill="#000" opacity=".25"/>' + nsvg(spec, x, 1330, 5)
with Shot() as s: im = s.svg(W, H, o, 'jp', False)
save(grain(im, .028), 'jp')
