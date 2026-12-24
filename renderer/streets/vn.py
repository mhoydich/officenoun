"""vietnam: a stencil ad sprayed fresh on an old yellow alley wall, over everyone else's.   python3 vn.py"""
import os; os.environ['SHOTDIR'] = '/tmp/wk/streets/tmp-vn'
from apac2 import *
fonts('saira-stencil-one/400', 'be-vietnam-pro/900', 'be-vietnam-pro/800', 'ibm-plex-mono/700')
ST, BV, MONO = "'Saira Stencil One'", "'Be Vietnam Pro'", "'IBM Plex Mono'"
RED, BLUE, BLK = '#b81708', '#0d3b8c', '#14100c'; r = random.Random(5)
def t(x, y, s, size, fill, fam=ST, w=400, anchor='start', extra=''): return tx(x, y, s, size, fill, fam, w, anchor, 'lang="vi" xml:space="preserve" ' + extra)
def fit(x, y, s, size, fill, wide, fam=ST, w=400, anchor='start', extra=''): return t(x, y, s, size, fill, fam, w, anchor, f'textLength="{wide}" lengthAdjust="spacingAndGlyphs" ' + extra)
def spray(body, halo=.45): return f'<g filter="url(#mist)" opacity="{halo}">{body}</g><g filter="url(#edge)">{body}</g>'
def dots(x, y, w, h, c, n): return ''.join(f'<circle cx="{r.gauss(x + w / 2, w * .36):.0f}" cy="{r.gauss(y + h / 2, h * .6):.0f}" r="{r.choice([1, 1.3, 1.8, 2.6])}" fill="{c}" opacity="{r.uniform(.25, .7):.2f}"/>' for _ in range(n))
def drip(x, y, l, c, w=7): return f'<path d="M{x} {y}v{l}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" opacity=".92"/><circle cx="{x}" cy="{y + l}" r="{w * .75}" fill="{c}" opacity=".92"/>'
o = '''<defs><filter id="mist" x="-10%" y="-30%" width="120%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>
<filter id="edge" x="-5%" y="-10%" width="110%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".3" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5"/></filter>
<filter id="peel" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency=".025" numOctaves="4" seed="8" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="70"/></filter>
<filter id="soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="30"/></filter></defs>'''
o += f'<rect width="{W}" height="{H}" fill="#dc9f27"/>'
for _ in range(46): o += f'<ellipse cx="{r.randint(0, W)}" cy="{r.randint(0, 1380)}" rx="{r.randint(60, 200)}" ry="{r.randint(40, 160)}" fill="{r.choice(["#eab63f", "#c4861a", "#e8ad2e", "#b9801f"])}" opacity=".45" filter="url(#soft)"/>'
for x, y, a, b in ((1185, 560, 46, 90), (8, 1050, 60, 130), (1150, 40, 90, 40), (20, 30, 50, 60)): o += f'<g filter="url(#peel)"><ellipse cx="{x}" cy="{y}" rx="{a + 14}" ry="{b + 14}" fill="#e9d9ae"/><ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="#948d80"/></g>'
# everybody else's ads, years of them
def old(x, y, s, size, c, rot, op=.5): return f'<g transform="rotate({rot} {x} {y})" opacity="{op}" filter="url(#edge)">' + t(x, y, s, size, c, ST, 400, 'middle') + '</g>'
for x, y, s, z, c, a, op in ((300, 70, 'KHOAN CẮT BÊ TÔNG', 62, RED, -3, .55), (960, 112, 'THÔNG TẮC CỐNG', 46, BLUE, 4, .55), (24, 640, 'KHOAN CẮT BÊ TÔNG', 54, BLUE, -90, .6), (1178, 900, 'THÔNG TẮC CỐNG', 58, RED, 90, .6), (330, 1352, 'THÔNG TẮC CỐNG', 70, BLUE, 2, .45), (900, 1372, 'KHOAN CẮT BÊ TÔNG', 56, RED, -4, .4)):
    o += old(x, y, s, z, c, a, op)
# somebody rolled a fresh patch before spraying; the old ones still show through
patch = 'M62 92Q600 78 1140 96L1134 420Q1148 800 1138 1300Q620 1318 58 1302Q70 900 56 620Z'
o += f'<g filter="url(#edge)"><path d="{patch}" fill="#f2d57e"/></g>' + ''.join(f'<rect x="{r.randint(70, 700)}" y="{y}" width="{r.randint(300, 440)}" height="{r.randint(30, 60)}" fill="#fae29a" opacity=".35"/>' for y in range(100, 1250, 58))
for x, y, s, z, c, a in ((820, 330, 'KHOAN CẮT BÊ TÔNG', 74, BLUE, -11), (330, 620, 'THÔNG TẮC CỐNG', 96, RED, 8), (760, 900, 'KHOAN CẮT BÊ TÔNG', 80, RED, 6), (420, 1190, 'THÔNG TẮC CỐNG', 84, BLUE, -7)): o += old(x, y, s, z, c, a, .13)
# ours
o += '<g transform="translate(0 -16)">'
o += dots(80, 130, 1040, 280, RED, 800)
o += spray(fit(600, 250, 'TÌM', 170, RED, 330, anchor='middle') + fit(600, 414, 'ĐỒNG NGHIỆP', 150, RED, 1000, anchor='middle'))
for x, y, l in ((150, 408, 40), (472, 246, 70), (938, 408, 56)): o += drip(x, y, l, RED)
o += fit(600, 500, 'KHÔNG PHẢI TUYỂN DỤNG.', 52, BLK, 860, BV, 900, 'middle') + fit(600, 564, 'KHÔNG LƯƠNG. KHÔNG PHỎNG VẤN.', 52, BLK, 1010, BV, 900, 'middle')
def num(y, n, c): return spray(f'<circle cx="136" cy="{y}" r="44" fill="{c}"/>' + t(136, y + 24, n, 66, '#fbe7a6', ST, 400, 'middle'), .4)
def url(y, s, size=56, extra=''): return t(204, y, s, size, BLK, MONO, 700, extra=extra)
o += num(644, '1', BLUE) + spray(fit(204, 642, 'TẠO ĐỊA CHỈ VÍ SOLANA', 54, BLUE, 900), .3) + url(704, 'phantom.com/download')
o += num(772, '2', BLUE) + spray(fit(204, 772, 'TẠO ĐỊA CHỈ VÍ TEZOS', 54, BLUE, 860), .3) + url(834, 'wallet.kukai.app')
o += dots(100, 860, 1000, 90, RED, 220) + num(904, '3', RED) + spray(fit(204, 902, 'TRẢ LỜI BẰNG MỘT TRONG HAI ĐỊA CHỈ', 50, RED, 900), .3)
o += fit(204, 954, 'NHẬN GÓI QUÀ LỄ, MIỄN PHÍ, MỖI NGƯỜI MỘT PHẦN', 34, BLK, 900, BV, 900)
o += fit(204, 1006, 'SOLANA: 1 OFFICENOUN, 1 TEAMMOON,', 34, BLK, 760, BV, 800) + fit(204, 1052, '100 TEAMOO, 2 XU MỸ', 34, BLK, 420, BV, 800) + fit(204, 1100, 'TEZOS: MỘT BỨC TRANH OFFICE NOUN', 34, BLK, 740, BV, 800)
o += num(1168, '4', BLUE) + spray(fit(204, 1167, 'CÓ CẢ TRÊN PUMP.FUN', 52, BLUE, 700), .3) + t(204, 1219, CA, 33, BLK, MONO, 700, extra='textLength="900" lengthAdjust="spacingAndGlyphs"')
o += '</g>'
o += fit(600, 1242, 'ĐÂY LÀ MEMECOIN, KHÔNG HỨA HẸN GÌ.', 27, BLK, 640, BV, 800, 'middle') + fit(600, 1277, 'VĂN PHÒNG KHÔNG BAO GIỜ HỎI MẬT KHẨU HAY CỤM TỪ KHÔI PHỤC.', 27, BLK, 1010, BV, 800, 'middle')
# the pavement, two stools, a coffee, and the neighbours
o += '<rect y="1402" width="1200" height="98" fill="#8c867b"/><rect y="1402" width="1200" height="10" fill="#5d584f"/>' + ''.join(f'<path d="M{x} 1412l-34 88" stroke="#6f6a61" stroke-width="3"/>' for x in range(60, 1300, 150))
def stool(x, y, w, c, d): return f'<ellipse cx="{x + w / 2}" cy="1482" rx="{w * .65}" ry="10" fill="#000" opacity=".25"/><path d="M{x + 8} {y + 14}L{x - 8} 1480h24l18 {-(1480 - y - 40)}h{w - 68}l18 {1480 - y - 40}h24L{x + w - 8} {y + 14}Z" fill="{d}"/><rect x="{x}" y="{y}" width="{w}" height="22" rx="8" fill="{c}"/>'
o += stool(70, 1430, 128, '#e03a28', '#b32818') + nsvg(('red', 'mug', 'square-black'), 70, 1302, 4)
o += stool(1010, 1430, 128, '#2c66c4', '#1d4b97') + nsvg(('computerblue', 'frog', 'square-red'), 1010, 1302, 4)
o += stool(820, 1430, 112, '#e03a28', '#b32818')
# the glass, the phin still dripping into it
o += '<g transform="translate(0 18)">'
o += '<path d="M848 1346h58l-6 66h-46z" fill="#e8f2f0" opacity=".55" stroke="#f7ffff" stroke-width="3"/><path d="M852 1376h50l-3 32h-44z" fill="#3a1d0e"/><path d="M852 1376h50l-1 8h-48z" fill="#c9955c"/><rect x="838" y="1334" width="78" height="11" rx="3" fill="#b9bfc2"/><path d="M851 1302h52l-4 32h-44z" fill="#d5dadd"/><rect x="846" y="1294" width="62" height="10" rx="4" fill="#9aa1a6"/><rect x="869" y="1286" width="16" height="9" rx="4" fill="#9aa1a6"/><circle cx="877" cy="1361" r="3" fill="#3a1d0e"/>'
o += '</g>'
o += nsvg(('gold', 'coffeebean', 'square-black'), 640, 1356, 4)
o += t(400, 1470, '@officenoun', 30, '#17130e', MONO, 700, 'middle')
with Shot() as s: im = s.svg(W, H, o, 'vn', False)
save(grain(im, .06), 'vn')
