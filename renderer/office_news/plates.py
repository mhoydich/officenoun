"""every still thing in the office news."""
import sys, os, json, random, math
sys.path[:0] = ['/tmp/live/renderer/spots', '/tmp/live/renderer', '/tmp/live/renderer/penny']
from kit import *
from coin import penny
sys.path.insert(0, '/tmp/wk/news')
PL = '/tmp/wk/news/pl/'; C = '/tmp/live/public/live/cards/'; ST = 510                     # the stage is 1280 x 510. under it: the red strip, the words, the ticker
CORAL, PINK, SUN, CREAM, INK, BLUE, VIO = '#ff5f3f', '#ff9fb0', '#ffb81f', '#ffeecb', '#13204d', '#33488f', '#b79bff'
rr = lambda x, y, w, h, r, c, e='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {e}/>'
nn = lambda h, b, g, x, y, z, a='none': f'<image href="{N(h, "body-" + b, a if a == "none" else "accessory-" + a, "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
J = []
def plate(n, b, w=W, h=H): J.append((svg(''.join(b), w, h), w, h, f'{PL}{n}.png'))
def low(): return [R(0, ST, W, 42, RED), R(0, ST + 42, W, 112, PAPER), R(0, 664, W, 56, DEEP)]
def cows(b, rnd=None, moonless=False):
    """ninety-nine of them, bigger as they get nearer"""
    r = random.Random(4); n = 0; out = []
    for z, cnt, y in ((1.0, 26, 262), (1.25, 22, 300), (1.6, 19, 348), (2.05, 17, 414), (2.6, 15, 500)):                            # they leave room for the reporter
        gap = (1262 - 486) / cnt
        for i in range(cnt):
            x = 486 + (i + .5) * gap + r.uniform(-.1, .1) * gap - 16 * z; up = r.random(); hop = (z * 1.6 if rnd is not None and (up * 97 + rnd * 37) % 1 < .16 else 0); out.append((y, x, z, hop)); n += 1
    assert n == 99, n
    return [nn('cow', 'magenta', 'yellow-orange-multi', x, y - 32 * z - hop, z) for y, x, z, hop in sorted(out)]
def crater(cx, cy, r): return O(cx, cy, r, '#fbf4dc') + ''.join(O(cx + a * r, cy + b * r, q * r, '#e9deb9') for a, b, q in ((-.36, -.3, .19), (.3, -.44, .1), (.34, .2, .23), (-.3, .4, .13), (.02, .02, .07), (-.62, .12, .09)))
def stars(n, seed, y1=ST, c='#ffeecb'): r = random.Random(seed); return ''.join(O(round(r.random() * W), round(r.random() * y1), r.choice((1.6, 2.2, 3)), c) for _ in range(n))
def build():
    # ---- the studio
    wall = [R(0, 0, W, ST, MINT), rays(640, 190, 1100, 18, '#8bdcc7')]
    plate('wide', wall + [''.join(P(f'M{x-3} 0h6v46h-6z', INK) + P(f'M{x-58} 88Q{x} 6 {x+58} 88Z', CORAL) + O(x, 90, 15, '#fff3d6') for x in (92, 1188))] + [rr(402, 26, 476, 316, 42, INK), rr(412, 36, 456, 296, 34, CREAM)] +
          [R(0, 400, W, 110, INK), P('M0 510V452Q640 404 1280 452V510Z', BLUE), P('M0 452Q640 404 1280 452V462Q640 414 0 462Z', SUN), Z(640, 494, 'the office news', 58, CREAM, 'middle')] + low())
    city = [R(0, 0, 440, 280, '#8fb4ff'), O(352, 66, 30, CREAM)]; r = random.Random(3); x = -10
    while x < 450: w = r.randint(38, 70); h = r.randint(90, 190); c = r.choice((INK, BLUE, '#24387a')); city += [R(x, 280 - h, w, h, c)] + [R(x + 8 + i * 14, 292 - h + j * 20, 7, 10, SUN if r.random() < .36 else '#5b74c9') for i in range((w - 12) // 14) for j in range((h - 20) // 20)]; x += w + 3
    plate('w-city', city, 440, 280)
    plate('w-cow', [R(0, 0, 440, 280, '#8fb4ff'), P('M0 130Q120 84 250 128T440 112V280H0Z', '#5cc0a4'), P('M0 176Q150 140 440 182V280H0Z', '#3ea789')] + [nn('cow', 'magenta', 'yellow-orange-multi', 30 + i * 98 + (j % 2) * 24, 116 + j * 44, 2.2) for j in range(3) for i in range(4)], 440, 280)
    plate('w-door', [R(0, 0, 440, 280, VIO), R(0, 236, 440, 44, '#7d62c9'), rr(146, 30, 148, 212, 6, '#c9402a'), rr(160, 44, 120, 84, 4, '#e8573d'), rr(160, 142, 120, 86, 4, '#e8573d'), O(276, 140, 8, SUN)], 440, 280)
    plate('w-moon', [R(0, 0, 440, 280, DEEP), ''.join(O((i * 97) % 440, (i * 53) % 200, 2, CREAM) for i in range(26)), crater(220, 128, 84), R(0, 236, 440, 44, '#1b3a7a')], 440, 280)
    plate('w-map', [R(0, 0, 440, 280, '#8fb4ff'), P('M150 0H292L262 280H120Z', CREAM), ''.join(P(f'M{140 - i*0 - 0.107*y:.0f} {y}h134v4h-134z', '#e6cf9a') for i, y in enumerate(range(20, 280, 26))), Z(206, 176, '?', 150, RED, 'middle')], 440, 280)
    plate('A', [R(0, 0, W, ST, MINT), rays(930, 255, 1300, 16, '#8bdcc7')] + low()); plate('B', [R(0, 0, W, ST, PINK), rays(330, 255, 1300, 16, '#ffb1bf')] + low())
    # ---- the pasture
    hill = lambda: [R(0, 0, W, ST, '#8fb4ff'), ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{a*.3:.0f}" fill="#b4ccff"/>' for x, y, a in ((170, 70, 110), (250, 84, 90), (640, 48, 90), (720, 60, 80))), crater(1066, 122, 82), P('M0 232Q300 170 640 226T1280 206V510H0Z', '#5cc0a4'), P('M0 300Q400 250 1280 312V510H0Z', '#46b094'), P('M0 398Q640 352 1280 402V510H0Z', '#369a7f')]
    for k in range(3): plate(f'cow{k}', hill() + cows([], k) + low())
    plate('cowmoon', [R(0, 0, W, ST, DEEP), stars(90, 8), crater(640, 590, 320)] + low())
    plate('moo', [R(0, 0, W, ST, '#5cc0a4'), P('M0 300Q640 230 1280 300V510H0Z', '#46b094')] + [nn('cow', 'magenta', 'yellow-orange-multi', x, 486 - 32 * 4.2 - (i % 2) * 22, 4.2) for i, x in enumerate(range(770, 1140, 118))] + [rr(760, 60, 420, 210, 40, CREAM), P('M800 230L700 330L880 262Z', CREAM), Z(970, 206, 'moo.', 150, INK, 'middle')] + low())
    # ---- a chart of cows
    plate('chart', [R(0, 0, W, ST, PAPER), Z(70, 74, 'cows, by time of day.', 58, INK)] + [R(150, y, 1060, 3, '#d9d3bf') + Z(132, y + 12, str(v), 34, '#7b83a6', 'end') for v, y in ((100, 130), (50, 270), (0, 410))] + [Z(x, 462, l, 34, INK, 'middle') for x, l in ((230, '10:30'), (520, '11:00'), (810, '11:30'), (935, '11:41'), (1130, 'noon'))] + low())
    # ---- a split screen
    plate('two', [R(0, 0, W, ST, INK), rr(26, 24, 604, 462, 30, CREAM), rr(650, 24, 604, 462, 30, CREAM)] + low())
    bx = lambda n, b: plate(n, [f'<clipPath id="c"><rect width="588" height="446" rx="23"/></clipPath><g clip-path="url(#c)">' + ''.join(b) + '</g>'], 588, 446)
    bx('b-A', [R(0, 0, 588, 446, MINT), rays(294, 220, 700, 14, '#8bdcc7')]); bx('b-B', [R(0, 0, 588, 446, PINK), rays(294, 220, 700, 14, '#ffb1bf')])
    bx('b-cow', [R(0, 0, 588, 446, '#8fb4ff'), P('M0 150Q300 90 588 150V446H0Z', '#5cc0a4'), P('M0 280Q300 240 588 290V446H0Z', '#369a7f')] + [nn('cow', 'magenta', 'yellow-orange-multi', 318 + (i % 4) * 66 - (i // 4 % 2) * 26, 116 + (i // 4) * 66, 2.6) for i in range(20)])
    bx('b-calc', [R(0, 0, 588, 446, SUN), rays(200, 220, 700, 14, '#ffc748')]); bx('b-tap', [R(0, 0, 588, 446, '#8fb4ff'), P('M588 44H520Q440 44 440 124V168H420V196H530V168H508V124Q508 112 520 112H588Z', INK), rr(452, 330, 110, 76, 6, CORAL), R(0, 400, 588, 46, BLUE)])
    bx('b-door', [R(0, 0, 588, 446, VIO), R(0, 398, 588, 48, '#7d62c9'), rr(388, 60, 180, 340, 6, '#c9402a'), rr(404, 78, 148, 132, 4, '#e8573d'), rr(404, 230, 148, 152, 4, '#e8573d'), O(412, 222, 9, SUN)])
    bx('b-moon', [R(0, 0, 588, 446, DEEP), ''.join(O((i * 211 + i * i * 17) % 588, (i * 97 + i * i * 29) % 330, 2.4, CREAM) for i in range(34)), P('M0 390Q150 370 300 390T588 390V446H0Z', '#1b3a7a')])
    # ---- the money desk
    plate('calc', [R(0, 0, W, ST, SUN), rays(320, 260, 1200, 16, '#ffc748'), rr(640, 40, 600, 206, 26, CREAM), rr(640, 266, 600, 206, 26, CREAM), Z(1206, 118, 'sol', 60, INK, 'end'), LET(1206, 160, 'moves about', 34, 500, INK, 'end', sp=-.8), Z(1206, 344, 'dollars', 60, INK, 'end'), LET(1206, 386, 'sit still', 34, 500, INK, 'end', sp=-.8)] + low())
    plate('board', [R(0, 0, W, ST, '#0f3d2e'), rr(22, 22, 1236, 466, 18, '#17543f'), R(60, 440, 1160, 6, '#2c7a5f')] + low())
    for i, (h, a) in enumerate((('brain', -10), ('queencrown', 9))): plate(f'p{i}', [penny(130, 130, 122, h, 'ONE CENT', 'OFFICE NOUN' if not i else 'NOUNS MONEY', '2026', a, shadow=False)], 260, 260)
    for i in range(2): plate(f'd{i}', [O(130, 130, 122, '#0f6b4f'), O(130, 130, 108, '#2aa57e'), O(130, 130, 98, '#1c8a68'), Z(130, 178, '1¢', 130, CREAM, 'middle')], 260, 260)
    plate('pennies', [R(0, 0, W, ST, MINT), rays(640, 540, 1300, 18, '#8bdcc7'), R(0, 440, W, 70, '#4fae95')] + low())
    plate('sorry', [R(0, 0, 500, 440, PAPER), Z(250, 250, '100', 230, '#7b83a6', 'middle'), P('M50 190L450 130V162L50 222Z', RED), Z(250, 410, '99', 190, INK, 'middle')], 500, 440)
    # ---- outside the door
    def hall(x, w, far): return [R(0, 0, W, ST, VIO), ''.join(R(q, 0, 40, ST, '#c0a7ff') for q in range(0, W, 120)), R(0, 452, W, 58, '#7d62c9'), R(0, 444, W, 8, '#6a50b8'), rr(x - 14, 24, w + 28, 430, 8, '#6a50b8'), rr(x, 38, w, 414, 4, '#c9402a'), rr(x + w * .1, 62, w * .8, 160, 4, '#e8573d'), rr(x + w * .1, 246, w * .8, 180, 4, '#e8573d'), O(x + w * .08 + 6, 240, 13, SUN), rr(x - 20, 462, w + 40, 26, 6, INK), Z(x + w / 2, 483, 'welcome', 24, SUN, 'middle')]
    plate('door', hall(780, 270, 0) + [R(1130, 372, 90, 80, CORAL), P('M1175 372C1130 330 1120 280 1128 240C1160 280 1168 320 1175 372C1182 300 1200 260 1232 230C1236 290 1216 340 1175 372', '#0f6b4f')] + low())
    plate('door2', hall(250, 330, 1) + [O(720, 120, 62, INK), O(720, 120, 52, CREAM), ''.join(P(f'M{720 + 44 * math.sin(k * math.pi / 6) - 2:.0f} {120 - 44 * math.cos(k * math.pi / 6) - 2:.0f}h5v5h-5z', INK) for k in range(12))] + low())
    # ---- the tap
    plate('tap', [R(0, 0, W, ST, '#8fb4ff'), rays(940, 200, 1300, 16, '#9dbeff'), R(0, 448, W, 62, BLUE), P('M1280 34H960Q860 34 860 134V178H838V206H956V178H934V134Q934 108 960 108H1280Z', INK), R(1050, 0, 26, 40, INK), rr(996, -10, 134, 26, 13, RED), P('M790 400H1006L988 492H808Z', CORAL), R(780, 386, 236, 18, '#d8432a')] + low())
    # ---- the sky
    plate('moon', [R(0, 0, W, ST, DEEP), stars(80, 5, 420), P('M0 452Q160 432 320 452T640 452T960 452T1280 452V510H0Z', '#1b3a7a')] + [rr(640, 34 + i * 128, 600, 114, 20, '#1b2f6b') + Z(672, 112 + i * 128, a, 78, SUN) + LET(1210, 88 + i * 128, b, 37, 700, CREAM, 'end', sp=-1.2) + LET(1210, 126 + i * 128, c, 28, 500, '#b4ccff', 'end', sp=-.6) for i, (a, b, c) in enumerate((('4:29', 'moonrise', 'this afternoon, los angeles'), ('5:28', 'full', 'to the minute'), ('2018', 'the last time', 'it came this close')))] + low())
    xs = [150 + i * 10 for i in range(107)]; ty = lambda x: 250 - 118 * math.cos((x - 250) / 900 * 2 * math.pi * 1.0) if x >= 0 else 0
    pts = ' '.join(f'{x},{250 + 112 * -math.cos((x - 215) / 470 * math.pi):.0f}' for x in xs)
    plate('tide', [R(0, 0, W, ST, '#8fb4ff'), Z(70, 74, 'the ocean, this afternoon.', 54, INK), f'<polygon points="150,510 {pts} 1210,510" fill="{BLUE}"/>', f'<polyline points="{pts}" fill="none" stroke="{CREAM}" stroke-width="8"/>'] + low())
    plate('pool', [R(0, 0, W, ST, '#8fb4ff'), P('M0 120Q300 80 640 130T1280 110V510H0Z', '#c9a87c'), P('M0 190Q200 150 420 200T900 180T1280 210V510H0Z', '#8b6f4e'), f'<ellipse cx="700" cy="352" rx="470" ry="128" fill="#2c6f9e"/><ellipse cx="700" cy="344" rx="446" ry="112" fill="#46a3c4"/>'] +
          [P('M' + ' L'.join(f'{960 + 62 * (1 if k % 2 == 0 else .42) * math.sin(k * math.pi / 5):.0f} {380 - 44 * (1 if k % 2 == 0 else .42) * math.cos(k * math.pi / 5):.0f}' for k in range(10)) + 'Z', CORAL)] + [''.join(P(f'M{430 + 40 * math.sin(a):.0f} {400 - 22 * math.cos(a):.0f}l{12 * math.sin(a):.0f} {-34 + 8 * math.cos(a):.0f}l10 4z', '#ff9fb0') for a in [k * math.pi / 6 for k in range(12)])] + [O(430, 400, 26, '#ff7d97')] + low())
    # ---- december 23, 1947
    plate('trans', [R(0, 0, W, ST, CREAM), Z(60, 82, 'december 23, 1947.', 62, INK), rr(330, 430, 620, 38, 6, INK), rr(470, 384, 340, 46, 6, '#8d97b5'), Z(640, 418, 'germanium', 30, CREAM, 'middle')] + [P('M522 214H758L652 378H628Z', '#eaf3ff', f'stroke="{INK}" stroke-width="5" stroke-linejoin="round"'), P('M522 214L628 378H616L504 214Z', SUN), P('M758 214L652 378H664L776 214Z', SUN)] + ['<path d="M640 214V150Q640 118 672 118H700Q732 118 732 146V160Q732 184 706 184H690" fill="none" stroke="#5b6793" stroke-width="13" stroke-linecap="round"/>'] +
          [f'<path d="M500 250C430 240 360 260 330 430M780 250C850 240 920 260 950 430" fill="none" stroke="{CORAL}" stroke-width="7"/>'] + [LET(832, 150, 'a spring', 40, 700, INK, sp=-1.2), LET(872, 250, 'gold foil', 40, 700, '#c98a00', sp=-1.2), LET(300, 300, 'a triangle', 40, 700, INK, 'end', sp=-1.2), P('M312 288H520v5H312z', INK), P('M744 138H822v5H744z', INK), P('M768 238H862v5H768z', '#c98a00')] + low())
    # ---- lunch, against the clock
    plate('podium', [R(0, 0, W, ST, BLUE), rays(420, 200, 1200, 16, '#3b529f'), Z(1220, 82, 'served, from asking.', 46, CREAM, 'end'), R(300, 300, 240, 210, SUN), R(60, 360, 240, 150, MINT), R(540, 400, 240, 110, CORAL)] + [Z(x, y, a, 52, INK, 'middle') + LET(x, y + 36, b, 28, 700, INK, 'middle', sp=-.8) for x, y, a, b in ((420, 372, '35 s', 'romero'), (180, 430, '39 s', 'mistr beard'), (660, 460, '46 s', 'res3t'))] + [nn('rabbit', 'computerblue', 'red', 420 - 96, 300 - 192, 6)] + low())
    # ---- a public notice
    plate('notice', [R(0, 0, W, ST, PAPER), rr(20, 20, 1240, 470, 10, RED), rr(34, 34, 1212, 442, 4, PAPER)] + [Z(76, 118 + i * 86, s, 66, c) for i, (s, c) in enumerate((('we don\'t message you first.', INK), ('we never ask for a password.', INK), ('or for a list of words.', INK), ('an address is all we need.', RED)))] + [nn('lock', 'red', 'black', 934, 470 - 288, 9)] + low())
    # ---- new york, without any names on it
    r = random.Random(11); hood = [R(0, 0, W, ST, '#8fb4ff'), P('M360 0H1010L880 510H230Z', CREAM)] + [P(f'M{360 - y * .2549:.0f} {y}h650v5h-650z', '#e6cf9a') for y in range(24, 510, 34)] + [P(f'M{360 + k * 72} 0h5L{235 + k * 72} 510h-5z', '#e6cf9a') for k in range(1, 9)] + [P('M612 60H822L782 220H572Z', '#a5ddc4')]
    plate('map', hood + [Z(60, 90, 'where?', 78, INK), Z(1236, 480, 'when?', 78, INK, 'end')] + low())
    for n_, c, c2 in (('taxi', SUN, '#ffc748'), ('goldfish', MINT, '#8bdcc7'), ('owl', DEEP, '#13245a')): plate('v-' + n_, [R(0, 0, W, ST, c), rays(900, 255, 1300, 16, c2)] + low())
    # ---- bits
    plate('pin', [P('M44 4C70 4 86 24 86 46C86 76 44 116 44 116C44 116 2 76 2 46C2 24 18 4 44 4Z', RED), Z(44, 72, '?', 74, CREAM, 'middle')], 88, 120)
    plate('drop', [P('M40 4C58 34 74 54 74 74A34 34 0 0 1 6 74C6 54 22 34 40 4Z', BLUE), Z(40, 88, '4.7¢', 25, CREAM, 'middle')], 80, 112)
    plate('mic', [rr(8, 0, 44, 58, 22, INK), rr(2, 60, 56, 40, 6, RED), Z(30, 87, 'news', 21, CREAM, 'middle'), R(24, 100, 12, 124, '#24387a')], 60, 224)
    plate('mapcard', [R(0, 0, 640, 440, '#8fb4ff'), P('M130 0H620L530 440H40Z', CREAM)] + [P(f'M{130 - y * .2045:.0f} {y}h490v5h-490z', '#e6cf9a') for y in range(22, 440, 33)] + [P(f'M{130 + k * 70} 0h5L{45 + k * 70} 440h-5z', '#e6cf9a') for k in range(1, 7)] + [Z(326, 322, '?', 300, RED, 'middle')], 640, 440)
    SN = P('M4 40Q30 34 60 40Q80 40 84 22Q92 22 92 34Q92 48 74 48H6Z', '#ffd994') + O(38, 24, 21, CORAL) + O(38, 24, 13, '#ffb1a1') + O(38, 24, 6, CORAL) + P('M86 24l5-14l3 1l-4 14z', '#ffd994')
    plate('snail', [f'<g transform="translate(98 0) scale(-1 1)">{SN}</g>'], 98, 52)
    # ---- and finally: the corridor
    plate('snail-big', [f'<g transform="translate(0 76) scale(3.3)">{SN}</g>', f'<g transform="rotate(-4 126 50)">', rr(84, 22, 84, 62, 5, RED), R(120, 22, 12, 62, SUN), R(84, 46, 84, 12, SUN), P('M126 24C104 -4 88 6 100 18C106 24 118 25 126 24C134 25 146 24 152 18C164 6 148 -4 126 24Z', SUN), '</g>'], 330, 250)
    plate('corridor', [R(0, 0, W, ST, CREAM), R(0, 250, W, 160, MINT), R(0, 244, W, 12, '#5cc0a4'), R(0, 392, W, 26, INK), R(0, 418, W, 92, BLUE)] + [R(x, 418, 3, 92, '#4a62b0') for x in range(60, W, 160)] + [rr(690, 52, 520, 132, 14, INK), Z(728, 140, 'stationery', 76, CREAM), P('M1116 104h44v-24l38 38l-38 38v-24h-44z', SUN)] +
          [R(x, 256, 5, 40, INK) + Z(x + 18, 298, d, 44, INK) for x, d in ((90, 'wed'), (620, 'thu'), (1150, 'fri'))] + low())
    # ---- the floors: the dial over the elevator, and all fourteen rooms
    a = lambda i, r: (289 + r * math.cos(math.pi - i / 13 * math.pi), 356 - r * math.sin(i / 13 * math.pi)); rooms = json.load(open('/tmp/wk/news/rooms.json'))
    plate('floors-bg', [R(0, 0, W, ST, DEEP), P('M43 372A246 246 0 0 1 535 372V384H43Z', SUN), P('M61 372A228 228 0 0 1 517 372Z', CREAM)] + [Z(a(i, 196)[0], a(i, 196)[1] + 12, r['l'], 34, INK, 'middle') for i, r in enumerate(rooms)] + [R(562, 0, 16, ST, INK)] + low())
    y = 0; b = []
    for r in rooms[::-1]:
        b += [f'<svg x="0" y="{y}" width="730" height="530" viewBox="0 0 730 530">', r['body'], Z(24, 76, r['title'], 66, r['tc']), ''.join(nn(q[0], q[1], q[2], q[3], (q[5] if len(q) > 5 else 530) - 32 * q[4], q[4]) for q in r['who']), '</svg>']; y += 530
    plate('floors', b, 730, y)
    plate('bumper', [R(0, 0, W, H, RED), rays(640, 380, 1200, 20, '#d43f22'), Z(640, 250, 'the office news', 128, CREAM, 'middle'), Z(640, 352, 'will be right back.', 88, SUN, 'middle'), R(0, 600, W, 120, INK)] + [nn('cow', 'magenta', 'yellow-orange-multi', 60 + i * 200, 600 - 32 * 5, 5) for i in range(6)])
    # ---- the titles
    r = random.Random(9); sky = [R(0, 0, W, H, DEEP), stars(120, 2, 600)]; x = -20
    while x < W + 20:
        w = r.randint(70, 130); h = r.randint(120, 300); sky += [R(x, H - h, w, h, r.choice(('#13204d', '#1b2f6b', '#0f1b42')))] + [R(x + 12 + i * 20, H - h + 14 + j * 26, 9, 13, SUN if r.random() < .3 else '#24387a') for i in range((w - 18) // 20) for j in range((h - 20) // 26)]; x += w + 4
    sky += [R(540, 190, 200, 530, BLUE), R(556, 170, 168, 20, BLUE), R(634, 90, 12, 84, CREAM)] + [R(560 + i * 34, 206 + j * 35, 22, 20, SUN if (i * 7 + j * 5) % 3 else '#5b74c9') for i in range(5) for j in range(14)]
    plate('t-sky', sky); plate('t-sun', [R(0, 0, W, H, RED), rays(640, 400, 1300, 24, '#d43f22')])
    for i, (s, z, c) in enumerate((('the', 150, CREAM), ('office', 250, CREAM), ('news.', 250, SUN))): plate(f't-{i}', [Z(500, 230, s, z, c, 'middle')], 1000, 320)
    plate('t-line', [LET(600, 50, 'from the fourteenth floor. live, more or less.', 44, 500, CREAM, 'middle', sp=-1.4)], 1200, 70)
    # ---- the test card
    cs = (CREAM, SUN, MINT, '#8fb4ff', PINK, CORAL, BLUE); plate('test', [R(i * 183, 0, 184, 470, c) for i, c in enumerate(cs)] + [R(i * 160, 470, 160, 250, c) for i, c in enumerate(('#0b1533', '#13204d', '#24387a', '#33488f', '#5b74c9', '#8fb4ff', '#b4ccff', CREAM))] + [O(640, 344, 262, INK), O(640, 344, 250, PAPER), R(392, 420, 496, 90, INK), Z(640, 483, 'the office news', 58, CREAM, 'middle'), f'<clipPath id="q"><circle cx="640" cy="344" r="250"/></clipPath>'] + [nn('cow', 'magenta', 'yellow-orange-multi', 640 - 16 * 9, 420 - 288, 9)] + [R(330, 624, 620, 74, INK)])
    # ---- everybody who's had lunch
    ppl = [x['name'] for x in json.load(open('/tmp/fauc/data/receipts.json'))]; rows = math.ceil(len(ppl) / 3); esc = lambda s: s.replace('&', '&amp;').replace('<', '&lt;')
    FAM = "Jost, 'Noto Sans SC', 'Noto Sans CJK SC', 'Noto Sans JP', 'Noto Sans Thai', 'Noto Sans', sans-serif"
    b = [Z(640, 70, 'with thanks to', 52, SUN, 'middle'), Z(640, 140, "everybody who's had the special.", 64, CREAM, 'middle')] + [f'<text x="{(230, 640, 1050)[i % 3]}" y="{236 + (i // 3) * 46}" text-anchor="middle" font-family="{FAM}" font-weight="500" font-size="31" fill="{CREAM}">{esc(s if len(s) < 26 else s[:25] + "…")}</text>' for i, s in enumerate(ppl)]
    y = 236 + rows * 46 + 90; b += [Z(640, y, 'and to 99 cows.', 60, SUN, 'middle'), Z(640, y + 74, 'one of them is out.', 44, CREAM, 'middle'), LET(640, y + 190, 'the office made the coins, and holds them. they promise nothing.', 30, 500, '#8fb4ff', 'middle', sp=-.8), LET(640, y + 236, 'nouns are cc0. not affiliated with nouns dao.', 30, 500, '#8fb4ff', 'middle', sp=-.8)]
    plate('crawl', b, W, y + 280); json.dump(y + 280, open(PL + 'crawl.json', 'w'))
if __name__ == '__main__':
    build(); want = sys.argv[1:]; shoot([j for j in J if not want or os.path.basename(j[3])[:-4] in want]); print(len(J))
