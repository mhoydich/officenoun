"""china: an invitation brushed on red paper and pasted to a grey brick wall beside a shutter.   python3 cn.py"""
import os; os.environ['SHOTDIR'] = '/tmp/wk/streets/tmp-cn'
import re
from apac2 import *
fonts('ma-shan-zheng/400', 'ibm-plex-mono/700')
BR, MONO, SANS = "'Ma Shan Zheng'", "'IBM Plex Mono'", "'Noto Sans CJK SC'"
INK = '#160b08'; r = random.Random(11)
def lat(s): return re.sub(r'[A-Za-z][A-Za-z.]*( [A-Za-z]+)*( \d+)?', lambda m: f'<tspan font-family="IBM Plex Mono" font-weight="700" font-size=".86em" stroke-width="0">{m[0]}</tspan>', s)
def t(x, y, s, size, fill=INK, fam=BR, w=400, anchor='start', extra=''): s = lat(s) if fam == BR else s; return tx(x, y, s, size, fill, fam, w, anchor, 'lang="zh-CN" xml:space="preserve" ' + extra)
o = '''<defs><filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="10"/></filter><filter id="blur3" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="worn" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".09" numOctaves="3" seed="5" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="4"/></filter></defs>'''
o += f'<rect width="{W}" height="{H}" fill="#b4b1aa"/>'                                   # mortar, then bricks
for j in range(34):
    y = j * 42 - 6; x = -(j % 2) * 55 - 20
    while x < W: k = r.choice(['#77787a', '#808184', '#6d6e71', '#8a8a89', '#737578']); o += f'<rect x="{x}" y="{y}" width="104" height="36" rx="2" fill="{k}"/>' + f'<rect x="{x}" y="{y + 30}" width="104" height="6" fill="#000" opacity=".1"/>'; x += 110
# the rolled-down shutter
o += '<rect x="996" y="0" width="204" height="1352" fill="#4d5a60"/><rect x="996" y="0" width="14" height="1352" fill="#353d42"/>'
for y in range(6, 1340, 34): o += f'<rect x="1010" y="{y}" width="190" height="24" fill="#8b9a9f"/><rect x="1010" y="{y}" width="190" height="5" fill="#b9c4c7"/><rect x="1010" y="{y + 24}" width="190" height="10" fill="#57656b"/>'
for _ in range(40): x, y = r.randint(1012, 1190), r.randint(0, 1300); o += f'<path d="M{x} {y}v{r.randint(20, 90)}" stroke="#8a5a33" stroke-width="{r.randint(2, 5)}" opacity=".25"/>'
# the pavement
o += '<rect y="1352" width="1200" height="148" fill="#77736d"/><rect y="1352" width="1200" height="12" fill="#4c4945"/>' + ''.join(f'<path d="M{x} 1364l-40 136" stroke="#5f5b56" stroke-width="3"/>' for x in range(90, 1300, 190)) + '<path d="M0 1432H1200" stroke="#5f5b56" stroke-width="3"/>'
# older notices underneath, faded, with their numbers long gone
def scrap(x, y, w, h, rot, c, words, fc, size, tx_):
    pts = [(x, y)] + [(x + w * i / 5, y + r.randint(-9, 9)) for i in range(1, 5)] + [(x + w, y), (x + w - r.randint(0, 20), y + h)] + [(x + w * i / 5, y + h + r.randint(-12, 12)) for i in range(4, 0, -1)] + [(x + r.randint(0, 20), y + h)]
    return f'<g transform="rotate({rot} {x + w / 2} {y + h / 2})"><polygon points="{" ".join(f"{a:.0f},{b:.0f}" for a, b in pts)}" fill="{c}"/>' + t(tx_, y + h / 2 + size * .35, words, size, fc, SANS, 900, 'middle', 'opacity=".8"') + '</g>'
o += scrap(900, 30, 230, 100, 6, '#d9d2bd', '疏通下水道', '#9b3b32', 34, 1020) + scrap(910, 560, 210, 160, -4, '#cfc9b7', '高价回收', '#3f6b48', 36, 1064) + scrap(-60, 930, 190, 200, 5, '#e2ddcc', '', '#7c4a3a', 34, 20) + scrap(-40, 120, 170, 130, -7, '#ddd8c8', '', '#3c5a86', 34, 22)
# the wall says no
for i, ch in enumerate('此处禁止张贴'): o += '<g filter="url(#worn)">' + t(1098, 790 + i * 74, ch, 62, '#f7f4ea', SANS, 900, 'middle', 'stroke="#3a4347" stroke-width="7" paint-order="stroke"') + '</g>'
# the red paper
X0, Y0, X1, Y1 = 58, 44, 986, 1322
shape = f'M{X0} {Y0 + 4}Q{(X0 + X1) / 2} {Y0 - 8} {X1 - 74} {Y0 + 6}L{X1 + 6} {Y0 + 82}Q{X1 - 6} 700 {X1 + 4} {Y1 - 6}Q500 {Y1 + 10} {X0 + 84} {Y1 - 2}L{X0 - 4} {Y1 - 90}Q{X0 + 8} 640 {X0} {Y0 + 4}Z'
o += f'<path d="{shape}" transform="translate(12 16)" fill="#000" opacity=".4" filter="url(#soft)"/><clipPath id="p"><path d="{shape}"/></clipPath><path d="{shape}" fill="#d62d1f"/><g clip-path="url(#p)">'
for _ in range(24):                                                                     # paste wrinkles
    x, y = r.randint(X0, X1), r.randint(Y0, Y1); dx, dy = r.randint(-130, 130), r.randint(-60, 60); d = f'M{x} {y}q{dx / 2 + 14} {dy / 2 - 16} {dx} {dy}'
    o += f'<path d="{d}" stroke="#ff7d66" stroke-width="5" fill="none" opacity=".3" filter="url(#blur3)"/><path d="{d}" transform="translate(2 7)" stroke="#6d0c06" stroke-width="6" fill="none" opacity=".2" filter="url(#blur3)"/>'
for x, y in ((110, 90), (930, 130), (110, 1260), (930, 1265)): o += f'<ellipse cx="{x}" cy="{y}" rx="80" ry="55" fill="#7a1a0c" opacity=".17" filter="url(#soft)"/>'
o += '</g>'
o += f'<path d="M{X1 - 74} {Y0 + 6}Q{X1 - 60} {Y0 + 74} {X1 + 6} {Y0 + 82}Q{X1 - 40} {Y0 + 112} {X1 - 92} {Y0 + 96}Q{X1 - 96} {Y0 + 44} {X1 - 74} {Y0 + 6}Z" fill="#000" opacity=".3" filter="url(#blur3)"/><path d="M{X1 - 74} {Y0 + 6}Q{X1 - 56} {Y0 + 66} {X1 + 6} {Y0 + 82}Q{X1 - 40} {Y0 + 100} {X1 - 82} {Y0 + 84}Q{X1 - 92} {Y0 + 44} {X1 - 74} {Y0 + 6}Z" fill="#f08a78"/>'
o += f'<path d="M{X0 + 84} {Y1 - 2}Q{X0 + 66} {Y1 - 70} {X0 - 4} {Y1 - 90}Q{X0 + 40} {Y1 - 118} {X0 + 96} {Y1 - 96}Q{X0 + 106} {Y1 - 46} {X0 + 84} {Y1 - 2}Z" fill="#f08a78"/>'
# the words
CX = 510
o += t(CX, 248, '找同事', 232, INK, BR, 400, 'middle', 'stroke="#160b08" stroke-width="4" letter-spacing="22"')
o += t(CX, 330, '不是真的招工，没有工资，也不用面试。', 47, '#fff6dc', SANS, 900, 'middle', 'textLength="836" lengthAdjust="spacingAndGlyphs"')
o += t(CX, 404, '本办公室想找几位同事，人数不限，', 51, anchor='middle') + t(CX, 462, '不用打卡，午饭自带。', 51, anchor='middle')
o += f'<path d="M110 490Q500 480 934 494" stroke="{INK}" stroke-width="7" fill="none" stroke-linecap="round" filter="url(#worn)"/>'
def head(y, s): return t(106, y, s, 64, INK, BR, 400, extra='stroke="#160b08" stroke-width="1.2"')
def url(y, s): return t(196, y, s, 46, '#fff1d2', MONO, 700)
def slab(y, h): return f'<path d="M180 {y}Q560 {y - 6} 936 {y + 3}L932 {y + h}Q540 {y + h + 6} 182 {y + h - 2}Z" fill="{INK}" filter="url(#worn)"/>'
o += head(566, '一、办个 Solana 地址') + slab(586, 66) + url(634, 'phantom.com/download')
o += head(728, '二、办个 Tezos 地址') + slab(748, 66) + url(796, 'wallet.kukai.app')
o += head(890, '三、地址回复给我们') + t(196, 948, '节日大礼包免费送，每人一份：', 52) + t(196, 1002, 'OFFICENOUN 1、TEAMMOON 1、', 43) + t(196, 1052, 'TEAMOO 100、两美分', 43) + t(196, 1102, 'Tezos 送 Office Noun 画一幅', 43)
o += head(1174, '四、pump.fun 也能找到我们') + t(106, 1220, CA, 30, '#fff1d2', MONO, 700, extra='textLength="830" lengthAdjust="spacingAndGlyphs"')
o += t(CX, 1266, '这是 Meme 币，不承诺任何东西。', 31, '#ffe9c4', SANS, 700, 'middle') + t(CX, 1307, '办公室的人不会问你要密码或助记词。', 31, '#ffe9c4', SANS, 700, 'middle')
# a bicycle, leaning in
def wheel(x, y, R=112):
    s = f'<circle cx="{x}" cy="{y}" r="{R}" fill="none" stroke="#141414" stroke-width="14"/><circle cx="{x}" cy="{y}" r="{R - 12}" fill="none" stroke="#c6cbcc" stroke-width="4"/>'
    return s + ''.join(f'<path d="M{x} {y}l{(R - 12) * math.cos(k * math.pi / 12):.0f} {(R - 12) * math.sin(k * math.pi / 12):.0f}" stroke="#d2d6d6" stroke-width="1.4"/>' for k in range(24)) + f'<circle cx="{x}" cy="{y}" r="10" fill="#222"/>'
def tube(d, w=11, c='#1d2a28'): return f'<path d="{d}" stroke="{c}" stroke-width="{w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
bk = wheel(806, 1384, 100) + wheel(1090, 1384, 100)
bk += tube('M806 1384L880 1292H1034L954 1388Z') + tube('M954 1388L866 1270') + tube('M1090 1384L1032 1284L1022 1244') + tube('M806 1384H954') + tube('M1022 1244q-6-22-44-16', 9, '#141414') + tube('M838 1266q28-14 62-2', 16, '#2a1b12') + tube('M806 1284H870M820 1284L806 1384', 7) + '<circle cx="954" cy="1388" r="24" fill="none" stroke="#222" stroke-width="7"/>' + tube('M954 1388l18 40h22', 7, '#222')
o += f'<g transform="translate(42 0)">{bk}</g>'
# who has read it so far
for spec, x in ((('red', 'porkbao', 'square-black'), 64), (('gold', 'noodles', 'square-red'), 236), (('computerblue', 'trashcan', 'square-black'), 408)):
    o += f'<ellipse cx="{x + 80}" cy="1486" rx="64" ry="9" fill="#000" opacity=".3"/>' + nsvg(spec, x, 1326, 5)
o += t(660, 1484, '@officenoun', 26, '#fff5df', MONO, 700, 'middle')
with Shot() as s: im = s.svg(W, H, o, 'cn', False)
save(grain(im, .05), 'cn')
