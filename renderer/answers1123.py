"""answers with a picture in them, december 23, 11:23 am.   python3 answers1123.py [aisle rose file] -> /tmp/hi/ans-*.png"""
import sys, os, base64
sys.path[:0] = ['/tmp/live/renderer']; os.chdir('/tmp/live/renderer')
from calls import *
W, H = 1600, 2000; MINT, RED, CORAL, PINK, PAPER, DEEP, SKY = '#79d3bd', '#c92c12', '#ff5f3f', '#ff9fb0', '#fbf8f0', '#0b1533', '#8fb4ff'
P = lambda d, f, more='': f'<path d="{d}" fill="{f}" {more}/>'
RR = lambda x, y, w, h, r, f, more='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" {more}/>'
def foot(t, bg=INK, c=CREAM, s=SUN): return [R(0, H - 118, W, 118, bg), T(56, H - 40, t, 58, 700, c, sp=-1.9), sig(W - 56, H - 42, s, 42)]
def pack(x, y, w, h, c, name, price, inside, tilt=0):
    return f'<g transform="translate({x} {y}) rotate({tilt} {w/2} 0)">' + RR(14, 18, w, h, 22, '#d8c79c') + RR(0, 0, w, h, 22, c) + RR(w / 2 - 46, 26, 92, 26, 13, '#f3e3bb') + inside + T(30, h - 40, name, w * .115, 700, INK, sp=-w * .004) + O(w - 70, h - 62, 52, '#fff') + T(w - 70, h - 48, price, 37, 700, RED, 'middle', sp=-1.4) + '</g>'
def aisle():
    s = [R(0, 0, W, H, '#f3e3bb')] + [O(40 + i * 80, 640 + j * 80, 9, '#d8c79c') for i in range(20) for j in range(16)] + [R(0, 0, W, 560, RED), T(52, 226, 'aisle two, between', 178, 700, CREAM, sp=-8.2), T(52, 420, 'the gum and the batteries.', 134, 700, SUN, sp=-6.1)]
    gum = RR(48, 90, 224, 150, 18, '#ffd3dc') + ''.join(RR(66 + i * 50, 112, 38, 106, 10, PINK) for i in range(4)); bat = ''.join(RR(62 + i * 104, 116, 78, 220, 10, '#2b3a6b') + RR(62 + i * 104, 116, 78, 62, 10, SUN) + RR(84 + i * 104, 100, 34, 18, 4, '#c9d3ea') + T(101 + i * 104, 164, '+', 54, 700, INK, 'middle') for i in range(2))
    for x, c in ((40, '#fff'), (1240, '#fff')): pass
    s += [R(180 + i * 0, 660, 16, 60, '#8b97b8') for i in range(1)] + [R(1404, 660, 16, 60, '#8b97b8'), R(792, 640, 16, 60, '#8b97b8'), R(180, 1220, 16, 60, '#8b97b8'), R(1404, 1220, 16, 60, '#8b97b8')]
    s += [pack(30, 690, 320, 420, '#ff9fb0', 'gum', '$1.50', gum, -2), pack(30, 1250, 320, 420, '#ff9fb0', 'gum', '$1.50', gum, 2), pack(1250, 690, 320, 480, MINT, 'batteries', '$6', bat, 2), pack(1250, 1250, 320, 480, MINT, 'batteries', '$6', bat, -1)]
    z = 19.5; big = RR(50, 86, 660, 720, 40, SKY) + im('boombox', 'red', 'black', 380 - 16 * z, 800 - 32 * z, z) + P('M96 640V190Q96 130 156 130H300', 'none', 'stroke="#fff" stroke-width="20" stroke-linecap="round" opacity=".7"') + T(50, 908, 'office noun', 116, 700, INK, sp=-5.2) + T(50, 984, 'one count. batteries not needed.', 48, 500, INK, sp=-1.4)
    s += ['<g transform="translate(420 676)">' + RR(18, 24, 760, 1100, 30, '#d8c79c') + RR(0, 0, 760, 1100, 30, CREAM) + RR(310, 26, 140, 34, 17, '#f3e3bb') + big + O(664, 150, 92, CORAL) + T(664, 171, '$0.00', 64, 700, '#fff', 'middle', sp=-2.6) + '</g>']
    return s + foot("this one's amp's. we've only made the one.")
def rose():
    r = np.random.default_rng(8); s = [R(0, 0, W, H, '#33488f')] + [T(52, 222, 'rose city', 232, 700, CREAM, sp=-10.6), T(52, 436, 'branch.', 232, 700, PINK, sp=-10.6)]
    s += [R(150, 640, 1300, 1080, '#8f3b2e')] + [R(150 + (i * 130 + (65 if j % 2 else 0)) % 1300, 640 + j * 54, 122 if (i * 130 + (65 if j % 2 else 0)) % 1300 < 1180 else 1300 - (i * 130 + 65) % 1300, 46, '#a34a3a') for j in range(20) for i in range(10)]
    s += [R(230, 830, 800, 720, CREAM), R(260, 860, 740, 660, '#ffd98f'), R(260, 1390, 740, 130, '#b97726'), R(260, 1376, 740, 20, '#d9943a')]
    z = 15.5; s += [im('rosebud', 'green', 'black', 640 - 16 * z, 1382 - 32 * z + 60, z), R(260, 1440, 740, 80, '#b97726'), R(300, 1330, 90, 110, '#fff'), P('M390 1356q46 0 46 34t-46 34', 'none', 'stroke="#fff" stroke-width="16"'), R(830, 1390, 120, 50, PAPER), R(822, 1378, 136, 14, RED)]
    s += [R(200, 770, 860, 74, INK)] + [P(f'M{200+i*123} 844h122v52a61 61 0 0 1 -122 0z', (PINK, CREAM)[i % 2]) for i in range(7)] + [T(630, 826, 'office noun', 62, 700, CREAM, 'middle', sp=-2.4)]
    s += [R(1110, 900, 270, 820, '#24376f'), R(1140, 930, 210, 360, SKY), O(1346, 1370, 17, SUN), R(1150, 1010, 190, 110, CREAM), T(1245, 1064, 'come in,', 45, 700, INK, 'middle', sp=-1.5), T(1245, 1106, "it's wet", 45, 700, RED, 'middle', sp=-1.5)]
    s += [R(0, 1720, W, 170, '#5f6f9e'), R(0, 1708, W, 16, '#8c9bc6'), P('M340 1812q130 -34 280 0t-280 0Z', '#8fb4ff', 'opacity=".7"'), P('M980 1846q110 -26 240 0t-240 0Z', '#8fb4ff', 'opacity=".7"')]
    s += [R(1478, 700, 18, 1070, '#c9d3ea'), RR(1210, 660, 372, 96, 14, '#0f7a4a'), T(1396, 730, 'burnside', 68, 700, '#fff', 'middle', sp=-2.4)]
    z = 12.5; s += [im('doughnut', 'computerblue', 'red', 330 - 16 * z, 1790 - 32 * z, z)]
    s += [f'<path d="M{int(x)} {int(y)}l-14 58" stroke="#cfe0ff" stroke-width="7" stroke-linecap="round" opacity=".6"/>' for x, y in zip(r.integers(20, W, 130), r.integers(480, 1800, 130)) if not (210 < x < 1060 and 740 < y < 1560) and not (90 < x < 560 and 1330 < y < 1810) and not (1190 < x < 1600 and 600 < y < 770)]
    return s + foot("open now. nobody's brought an umbrella.", CREAM, INK, RED)
def file():
    n = 'data:image/png;base64,' + base64.b64encode(open('/tmp/live/public/live/cards/christinas-noun.png', 'rb').read()).decode()
    s = [R(0, 0, W, H, '#5b2350')] + [R(i * 80, 0, 40, H, '#662a5a') for i in range(20)] + [T(52, 220, "caller eight, you're", 172, 700, PINK, sp=-7.9), T(52, 410, 'on the air.', 200, 700, CREAM, sp=-9.2)]
    s += [RR(118, 590, 1390, 1260, 26, '#3d1536'), P('M100 640Q100 560 170 560H560Q610 560 640 604L664 640H1430Q1490 640 1490 700V1800Q1490 1850 1440 1850H150Q100 1850 100 1800Z', '#e8c06a'), T(196, 630, 'file no. 8', 66, 700, INK, sp=-2.4)]
    s += ['<g transform="rotate(-1.4 800 1240)">', R(176, 720, 1240, 1080, PAPER), R(232, 780, 420, 480, PINK), f'<image href="{n}" x="252" y="820" width="380" height="440" preserveAspectRatio="xMidYMax meet" {PIX}/>', R(204, 760, 120, 40, '#fff', 'opacity=".55" transform="rotate(-28 264 780)"')]
    rows = (('name', 'christina'), ('desk', 'the one with the window'), ('hours', 'whenever she likes')); y = 830
    for a, b in rows: s += [T(704, y, a, 44, 500, '#8a7f9c', sp=-1), T(704, y + 78, b, 78 if len(b) < 14 else 60, 700, INK, sp=-2.4), R(704, y + 104, 650, 5, '#e2d9c6')]; y += 160
    s += [T(232, 1366, 'notes', 44, 500, '#8a7f9c', sp=-1), T(232, 1490, 'the best beanie', 132, 700, RED, sp=-6), T(232, 1624, 'in the building.', 132, 700, RED, sp=-6), P('M232 1666Q640 1642 1080 1660', 'none', f'stroke="{RED}" stroke-width="11" stroke-linecap="round"'), P('M240 1694Q660 1672 1068 1690', 'none', f'stroke="{RED}" stroke-width="11" stroke-linecap="round"')]
    s += ['<g transform="translate(1262 1716) rotate(-10)">', RR(-150, -70, 300, 130, 16, 'none', 'stroke="#33488f" stroke-width="12"'), T(0, 24, 'keep', 92, 700, '#33488f', 'middle', sp=-3), '</g></g>']
    return s + foot('from the night shift, with a cup of tea.', SUN, INK, INK)
os.makedirs('/tmp/hi', exist_ok=True); A = sys.argv[1:] or ['aisle', 'rose', 'file']; shoot([(svg(''.join(globals()[a]()), W, H), W, H, f'/tmp/hi/ans-{a}.png') for a in A]); print(A)
