"""a day pass: three stops off the network map.   python3 daypass.py outdir"""
import sys, math, random
from floors import *
from net import *
import memo as M
from PIL import Image
PAPER, RED, G, PIX = '#fbf8f0', '#c92c12', '#1f6f5e', 'style="image-rendering:pixelated"'
STOP = {n: (col, dom + p.rstrip('/'), l, line) for line, dom, col, S in LINES for n, p, l in S}
R = lambda x, y, w, h, c, e='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" {e}/>'
O = lambda x, y, r, c, e='': f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" {e}/>'
D = lambda d, c='none', e='': f'<path d="{d}" fill="{c}" {e}/>'
S_ = lambda w, c=INK: f'stroke="{c}" stroke-width="{w}"'
def art(k):
    if k == 'gong': return D('M14 200V20H186V200', 'none', S_(15)) + D('M66 24L72 52M134 24L128 52', 'none', S_(5)) + O(100, 112, 66, SUN) + O(100, 112, 46, 'none', S_(6, CORAL)) + O(100, 112, 17, CORAL)
    if k == 'clover': return ''.join(O(100 + 38 * math.cos(a), 84 + 38 * math.sin(a), 37, c) for a, c in ((math.pi / 4, G), (3 * math.pi / 4, '#2b8b74'), (5 * math.pi / 4, G), (7 * math.pi / 4, '#2b8b74'))) + D('M100 90C108 140 96 170 124 200', 'none', S_(13, G))
    if k == 'tree': return R(88, 110, 24, 90, '#7a4a2b') + O(100, 72, 62, G) + O(58, 100, 36, '#2b8b74') + O(144, 102, 34, '#2b8b74') + R(140, 164, 58, 9, INK) + R(146, 172, 8, 28, INK) + R(184, 172, 8, 28, INK)
    if k == 'band': return D('M40 74H160L148 200H52Z', CREAM) + ''.join(D(f'M{66 + i * 23} 92L{70 + i * 20} 186', 'none', S_(7)) for i in range(4)) + R(30, 56, 140, 20, INK, 'transform="rotate(-9 100 66)"') + D('M30 6L88 44M178 2L112 40', 'none', S_(9, CORAL) + ' stroke-linecap="round"')
    if k == 'arcade': return D('M36 200V24Q36 6 56 6H144Q164 6 164 24V200Z', INK) + R(52, 22, 96, 22, CORAL) + R(52, 54, 96, 62, MINT) + R(72, 84, 16, 16, INK) + R(104, 70, 16, 16, CREAM) + D('M44 128H156L166 152H34Z', SUN) + R(68, 112, 8, 24, CORAL) + O(72, 110, 11, CORAL) + O(116, 138, 7, INK) + O(136, 138, 7, INK) + R(78, 166, 44, 18, CREAM)
    if k == 'cup': return D('M24 84H150V150Q150 188 112 188H62Q24 188 24 150Z', CREAM) + D('M150 98H166Q186 98 186 120T166 142H150', 'none', S_(15, CREAM)) + R(8, 188, 158, 12, INK) + D('M62 66q-14 -16 0 -30t0 -30M106 66q-14 -16 0 -30t0 -30', 'none', S_(8) + ' stroke-linecap="round"')
    if k == 'radio': return D('M44 62L120 2', 'none', S_(7)) + O(122, 4, 8, CORAL) + R(8, 62, 184, 138, INK) + R(20, 74, 78, 114, CORAL) + ''.join(R(30, 88 + i * 18, 58, 7, INK) for i in range(5)) + R(110, 78, 70, 40, CREAM) + D('M118 100H172M150 84V112', 'none', S_(4)) + O(128, 154, 17, SUN) + O(166, 154, 12, MINT)
    if k == 'grand': return R(4, 58, 192, 112, CREAM) + R(12, 66, 176, 96, 'none', S_(4)) + D('M58 128A42 42 0 0 1 142 128Z', SUN) + ''.join(D(f'M18 {y}q10 -10 20 0t20 0t20 0t20 0t20 0t20 0t20 0t24 0', 'none', S_(7, c)) for y, c in ((136, BLUE), (150, MINT))) + D('M46 200L62 170M154 200L138 170', 'none', S_(8))
    if k == 'card': return f'<g transform="rotate(-7 100 100)">' + R(26, 10, 148, 186, PAPER) + R(38, 26, 70, 13, INK) + R(130, 26, 32, 13, RED) + R(38, 48, 124, 22, INK) + ''.join(R(38 + i * 32, 82, 27, 36, c) for i, c in enumerate((MINT, SUN, CORAL, PINK))) + ''.join(R(38, 132 + i * 15, w, 6, INK) for i, w in enumerate((124, 96, 110))) + '</g>'
    if k == 'clock': return R(24, 18, 152, 182, INK) + O(100, 84, 54, CREAM) + D('M100 84V46M100 84L124 98', 'none', S_(8) + ' stroke-linecap="round"') + O(100, 84, 7, CORAL) + R(48, 154, 104, 10, '#000') + R(62, 160, 76, 40, SUN) + R(70, 168, 60, 24, 'none', S_(4))
    if k == 'paddle': return f'<g transform="rotate(-14 84 100)">' + R(38, 4, 96, 124, CORAL, 'rx="34"') + R(72, 124, 28, 68, INK) + R(72, 140, 28, 7, CREAM) + R(72, 158, 28, 7, CREAM) + '</g>' + O(160, 164, 35, SUN) + ''.join(O(160 + x, 164 + y, 5, INK) for x, y in ((0, 0), (-15, -9), (15, -9), (-15, 11), (15, 11), (0, -19), (0, 20)))
    if k == 'hex': return ''.join(D('M' + 'L'.join(f'{x + 35 * math.sin(a * math.pi / 3):.1f} {y + 35 * math.cos(a * math.pi / 3):.1f}' for a in range(6)) + 'Z', c, S_(5)) for x, y, c in ((68, 44, SUN), (130, 44, G), (37, 98, CORAL), (99, 98, CREAM), (161, 98, BLUE), (68, 152, MINT), (130, 152, PINK)))
    if k == 'frame': return R(6, 10, 188, 150, INK) + R(20, 24, 160, 122, SUN) + R(34, 48, 132, 74, CREAM) + R(41, 55, 118, 60, 'none', S_(4)) + O(100, 85, 20, MINT) + D('M60 200L78 160M140 200L122 160', 'none', S_(8))
    if k == 'bars': return ''.join(R(6 + i * 39, 200 - h, 32, h, c) for i, (h, c) in enumerate(((70, CORAL), (120, SUN), (96, PINK), (168, BLUE), (140, INK))))
    if k in ('tv', 'town'): return M.figure(k)
    return prop(k)
N = lambda h, b, a, g: uri(sprite(dict(head=h, body=b, acc=a, gl=g)))
def daypass(day, stops, bg, coin=True, W=1600, H=2000):
    o = [f'<rect width="{W}" height="{H}" fill="{bg}"/>', D('M70 60H1530V' + ''.join(f'{y}a22 22 0 0 0 0 44V' for y in range(118, 1880, 88)) + '1940H70V' + ''.join(f'{y}a22 22 0 0 0 0 -44V' for y in range(1898, 140, -88)) + '60Z', PAPER)]
    o.append(T(140, 258, 'day pass', 190, 700, INK, sp=-9) + f'<g transform="translate(1452 150) rotate(4)"><rect x="-{len(day) * 28 + 84}" y="-52" width="{len(day) * 28 + 84}" height="92" fill="{RED}"/>' + T(-(len(day) * 28 + 84) / 2, 14, day, 56, 700, PAPER, 'middle', sp=-1) + '</g>' + T(148, 330, 'admits one. three stops, any order.', 50, 500, INK, sp=-.5) + f'<path d="M140 380H1460" stroke="{INK}" stroke-width="6" stroke-dasharray="6 18" stroke-linecap="round"/>')
    for i, (n, k, tile, who) in enumerate(stops):
        col, url, line, lname = STOP[n]; Y = 430 + i * 414; w = 480; x = 1460 - w
        if i < 2: o.append(f'<rect x="{160}" y="{Y + 66}" width="42" height="414" fill="{INK}"/>')
        o.append(f'<rect x="{x}" y="{Y}" width="{w}" height="330" fill="{tile}"/><rect x="{x}" y="{Y + 318}" width="{w}" height="12" fill="{INK}"/><image href="{who}" x="{x + 12}" y="{Y + 78}" width="240" height="240" {PIX}/><g transform="translate({x + 250} {Y + 106}) scale(1.06)">{art(k)}</g>')
        z = min(108, 700 / (len(n) * .5)); u = min(54, 700 / (len(url) * .5)); o.append(T(250, Y + 98, n, z, 700, INK, sp=-z * .035) + T(254, Y + 168, line, min(44, 690 / (len(line) * .47)), 500, INK, sp=-.3) + T(254, Y + 252, url, u, 700, RED, sp=-1) + f'<rect x="254" y="{Y + 282}" width="{len(lname) * 15.4 + 28:.0f}" height="42" fill="{INK}"/>' + T(254 + (len(lname) * 15.4 + 28) / 2, Y + 312, lname, 29, 700, col, 'middle'))
        o.append(O(181, Y + 66, 41, INK) + O(181, Y + 66, 30, col) + T(181, Y + 82, str(i + 1), 46, 700, INK, 'middle'))
    F = 1688; o.append(f'<path d="M140 {F}H1460" stroke="{INK}" stroke-width="6" stroke-dasharray="6 18" stroke-linecap="round"/>')
    if coin: o.append(T(140, F + 84, '$OFFICENOUN', 56, 700, INK, sp=-2) + T(1460, F + 80, MINTA, 33.5, 600, INK, 'end', fam='Plex') + T(142, F + 142, "our address on solana. it's a memecoin and it promises nothing.", 36, 500, INK) + T(142, F + 190, 'no airdrop, no claim page. the whole map: officenoun.xyz/network', 36, 500, INK))
    else: o.append(T(140, F + 88, 'no coin on this one.', 66, 700, INK, sp=-2.5) + T(142, F + 150, 'three quiet places for a long evening. nothing to buy, nothing to sign.', 38, 500, INK) + T(142, F + 200, 'the whole map: officenoun.xyz/network', 36, 500, INK))
    return svg(''.join(o), W, H)
B = '#8fb4ff'
PASSES = [('1223', 'wednesday', [('today in town', 'sun', B, N('wave', 'body-orange', 'sunset', 'square-blue')), ('the gong', 'gong', PINK, N('bell', 'body-peachy-a', 'heart', 'square-teal')), ('the pm', 'bars', MINT, N('chart-bars', 'body-computerblue', 'tie-black-on-white', 'square-red'))], SUN, True),
          ('1224', 'christmas eve', [('light a fire', 'fire', BLUE, N('snowman', 'body-red', 'none', 'square-black')), ('good luck', 'clover', '#ffd994', N('clover', 'body-gold', 'clover', 'square-red')), ('tell two people', 'notes', PINK, N('bubble-speech', 'body-green', 'txt-yay', 'square-orange'))], G, False),
          ('1226', 'saturday', [('six little parks', 'tree', SUN, N('bonsai', 'body-green', 'leaf', 'square-black')), ('the office band', 'band', MINT, N('boombox', 'body-yellow', 'stripes-blit', 'square-black')), ('the arcade', 'arcade', PINK, N('console-handheld', 'body-purple', 'checker-RGB', 'square-orange'))], B, True),
          ('1227', 'sunday', [('coffee', 'cup', CORAL, N('mug', 'body-computerblue', 'none', 'square-red')), ('shortwave', 'radio', '#ffd994', N('satellite', 'body-red', 'none', 'square-blue')), ('south bay grands', 'grand', PINK, N('sailboat', 'body-teal', 'wave', 'square-black'))], MINT, True),
          ('1228', 'monday', [('the university', 'board', SUN, N('pencil-tip', 'body-computerblue', 'tie-black-on-white', 'square-red')), ('calling cards', 'card', B, N('index-card', 'body-teal', 'pocket-pencil', 'square-red')), ('the time clock', 'clock', MINT, N('watch', 'body-gold', 'tie-red', 'square-black'))], PINK, True),
          ('1229', 'tuesday', [('pickleball', 'paddle', MINT, N('ducky', 'body-red', 'none', 'square-blue')), ('hex and harbor', 'hex', '#ffd994', N('pirateship', 'body-green', 'none', 'square-red')), ('the gallery', 'frame', B, N('paintbrush', 'body-purple', 'none', 'square-orange'))], CORAL, True)]
if __name__ == '__main__':
    out = sys.argv[1]; shoot([(daypass(d, s, bg, c), 1600, 2000, f'/tmp/dp-{k}.png') for k, d, s, bg, c in PASSES])
    for k, *_ in PASSES: Image.open(f'/tmp/dp-{k}.png').convert('RGB').quantize(128, dither=0).save(f'{out}/pass-{k}.png')
