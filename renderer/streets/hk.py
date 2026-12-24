"""hong kong: the hand-painted plates of a red minibus, at night after rain.   python3 hk.py"""
import os; os.environ['SHOTDIR'] = '/tmp/wk/streets/tmp-hk'
from apac2 import *
fonts('lxgw-wenkai-tc/700', 'ibm-plex-mono/700')
KAI, MONO, GO = "'LXGW WenKai TC'", "'IBM Plex Mono'", "'Noto Sans CJK HK'"
RED, BLUE, INK = '#d3170f', '#0d3f9e', '#151313'; r = random.Random(9)
def t(x, y, s, size, fill, fam=KAI, w=700, anchor='start', extra=''): return tx(x, y, s, size, fill, fam, w, anchor, 'lang="zh-HK" xml:space="preserve" ' + extra)
def brush(x, y, s, size, c, anchor='middle', extra=''): return t(x, y, s, size, c, KAI, 700, anchor, f'stroke="{c}" stroke-width="{size * .035:.1f}" stroke-linejoin="round" ' + extra)
o = '''<defs><filter id="glow" x="-60%" y="-30%" width="220%" height="160%"><feGaussianBlur stdDeviation="9"/></filter><filter id="soft" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation="7"/></filter>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0c22"/><stop offset="1" stop-color="#231432"/></linearGradient>
<linearGradient id="body" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d0f0a"/><stop offset=".1" stop-color="#d32015"/><stop offset=".9" stop-color="#d32015"/><stop offset="1" stop-color="#8d0f0a"/></linearGradient>
<linearGradient id="roof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fdf6e2"/><stop offset="1" stop-color="#cfc7ae"/></linearGradient></defs>'''
o += f'<rect width="{W}" height="{H}" fill="url(#sky)"/>'
def neon(x, y, chars, c, size=50):
    h = len(chars) * (size + 8) + 22; box = f'<rect x="{x - size / 2 - 7}" y="{y}" width="{size + 14}" height="{h}" rx="10" fill="none" stroke="{c}" stroke-width="5"/>' + ''.join(t(x, y + 12 + size * .9 + i * (size + 8), ch, size, c, GO, 900, 'middle') for i, ch in enumerate(chars))
    return f'<g filter="url(#glow)">{box}</g>{box}'
o += neon(36, 130, '冰室', '#3df0e0') + neon(36, 420, '涼茶', '#7dff5a') + neon(36, 760, '糖水', '#ff4fb0') + neon(1164, 40, '茶餐廳', '#ff4fb0') + neon(1164, 420, '雲吞麵', '#ffd23f') + neon(1164, 850, '燒味', '#3df0e0')
for x, y, w_, c in ((90, 14, 180, '#ff4fb0'), (380, 8, 130, '#3df0e0'), (660, 18, 200, '#ffd23f'), (930, 10, 140, '#7dff5a')): o += f'<rect x="{x}" y="{y}" width="{w_}" height="34" rx="8" fill="none" stroke="{c}" stroke-width="5" filter="url(#glow)"/><rect x="{x}" y="{y}" width="{w_}" height="34" rx="8" fill="none" stroke="{c}" stroke-width="3"/>'
# the wet road and what it gives back
o += '<rect y="1412" width="1200" height="88" fill="#15121d"/>'
for c, x0 in (('#3df0e0', 40), ('#ff4fb0', 1150), ('#ffd23f', 350), ('#ff3b2a', 620), ('#7dff5a', 880)):
    for i in range(22): o += f'<rect x="{x0 + r.randint(-70, 70)}" y="{1430 + i * 3 + r.randint(0, 6)}" width="{r.randint(20, 110)}" height="3" rx="1.5" fill="{c}" opacity="{r.uniform(.15, .65):.2f}"/>'
# the minibus: cream roof, red body, the windscreen
o += '<path d="M76 150Q90 62 220 58H980Q1110 62 1124 150Z" fill="url(#roof)"/><rect x="76" y="124" width="1048" height="1300" rx="34" fill="url(#body)"/><rect x="104" y="150" width="992" height="1228" rx="20" fill="#17212a" stroke="#0b0d10" stroke-width="10"/><path d="M130 160L420 160L140 700Z" fill="#fff" opacity=".05"/><path d="M980 160h80L560 1370h-80Z" fill="#fff" opacity=".035"/>'
o += t(600, 108, '紅色小巴  ·  19 座', 40, '#a9140d', GO, 900, 'middle')
for x in (150, 1050): o += f'<circle cx="{x}" cy="108" r="20" fill="#ffb81f"/><circle cx="{x}" cy="108" r="11" fill="#ffe7a8"/>'
def plate(x, y, w_, h, fill='#fbfaf4', rot=0):
    s = f'<g transform="rotate({rot} {x + w_ / 2} {y + h / 2})"><rect x="{x + 7}" y="{y + 10}" width="{w_}" height="{h}" rx="12" fill="#000" opacity=".5" filter="url(#soft)"/><rect x="{x}" y="{y}" width="{w_}" height="{h}" rx="12" fill="{fill}" stroke="#c9c6bb" stroke-width="3"/><path d="M{x + 30} {y + 4}h{w_ * .2:.0f}l{-h * .5:.0f} {h - 8}h{-w_ * .05:.0f}Z" fill="#fff" opacity=".55"/>'
    for sx, sy in ((x + 19, y + 19), (x + w_ - 19, y + 19), (x + 19, y + h - 19), (x + w_ - 19, y + h - 19)): a = r.random() * 3; s += f'<circle cx="{sx}" cy="{sy}" r="8" fill="#a7adb1" stroke="#63696d" stroke-width="2"/><path d="M{sx - 5 * math.cos(a):.1f} {sy - 5 * math.sin(a):.1f}l{10 * math.cos(a):.1f} {10 * math.sin(a):.1f}" stroke="#474c50" stroke-width="2.5"/>'
    return s + '</g>'
o += plate(132, 168, 936, 180) + brush(600, 310, f'返工 <tspan fill="{BLUE}" stroke="{BLUE}">⇄</tspan> 收工', 148, RED)
o += plate(212, 362, 776, 76, '#ffe34a', -.6) + brush(600, 418, '唔係請人，冇糧出。', 52, INK)
def step(y, head, url, c): return plate(132, y, 936, 148) + brush(600, y + 74, head, 68, c) + t(600, y + 126, url, 48, INK, MONO, 700, 'middle')
o += step(454, 'Solana 地址', 'phantom.com/download', RED) + step(616, 'Tezos 地址', 'wallet.kukai.app', BLUE)
o += plate(132, 778, 936, 224) + brush(600, 846, '留言貼地址　送節日大禮包', 61, RED) + brush(600, 901, '免費，每人一份', 42, BLUE) + t(600, 946, 'OFFICENOUN 1、TEAMMOON 1、TEAMOO 100、兩美仙', 34, INK, GO, 900, 'middle') + t(600, 987, 'Tezos：Office Noun 畫一幅', 34, INK, GO, 900, 'middle')
o += plate(132, 1016, 936, 132) + brush(600, 1078, 'pump.fun 有落', 62, BLUE) + t(600, 1125, CA, 33, INK, MONO, 700, 'middle', 'textLength="846" lengthAdjust="spacingAndGlyphs"')
# the driver, in his own window, wheel in front of the seat
o += '<rect x="132" y="1164" width="262" height="202" rx="14" fill="#3b5566"/><rect x="132" y="1330" width="262" height="36" fill="#0e1318"/>'
o += '<ellipse cx="263" cy="1354" rx="112" ry="20" fill="none" stroke="#0a0a0a" stroke-width="13"/>' + nsvg(('red', 'taxi', 'square-black'), 167, 1158, 6)
o += plate(416, 1164, 652, 84, '#fbfaf4', .5) + brush(742, 1224, f'車費　兩仙<tspan fill="{BLUE}" stroke="{BLUE}" font-size="40">（我哋畀你）</tspan>', 56, RED)
o += t(742, 1294, '迷因幣嚟㗎，咩都唔應承。', 33, '#fff4d6', GO, 700, 'middle') + t(742, 1336, '公司冇人會問你攞密碼或者助記詞。', 33, '#fff4d6', GO, 700, 'middle')
o += t(1070, 1371, '@officenoun', 22, '#9fd8e8', MONO, 700, 'end')
# bumper, lamps and the number
o += '<rect x="90" y="1388" width="1020" height="42" rx="18" fill="#c7ccce"/><rect x="90" y="1388" width="1020" height="12" rx="6" fill="#eef1f2"/><rect x="505" y="1392" width="190" height="34" rx="5" fill="#ffd61f" stroke="#111" stroke-width="2"/>' + t(600, 1418, 'ON 2424', 26, '#111', MONO, 700, 'middle')
for x in (200, 1000): o += f'<circle cx="{x}" cy="1409" r="17" fill="#fff6c8" filter="url(#glow)"/><circle cx="{x}" cy="1409" r="13" fill="#fffbe6"/>'
with Shot() as s: im = s.svg(W, H, o, 'hk', False)
save(grain(im, .03), 'hk')
