"""the pictures under the coin report's thread.   python3 cards.py OUTDIR [names…]"""
import os, sys, json, random
os.environ.setdefault('SHOTDIR', '/tmp/wk/thousand/shot'); sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/train']
import cv2, numpy as np
from punch import FACE, b64, noun, Shot, CA
W = H = 1200; NIGHT, WALL, LINE, CREAM, SOFT, SUN, CORAL, MINT, SKY, NAVY = '#0b1130', '#1d2247', '#343b72', '#ffeecb', '#b9c3f0', '#ffb81f', '#ff7a5c', '#79d3bd', '#8fb4ff', '#13204d'
T = lambda x, y, z, t, fill=CREAM, w=700, an='start', fam='J', ex='': f'<text x="{x}" y="{y}" font-size="{z}" font-weight="{w}" fill="{fill}" text-anchor="{an}" font-family="{fam}" {ex}>{t}</text>'
R = lambda x, y, w, h, c, r=0, ex='': f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}" {ex}/>'
N = lambda p, x, y, s, ex='': f'<image x="{x}" y="{y}" width="{32 * s}" height="{32 * s}" href="{b64(noun(p, s))}" style="image-rendering:pixelated" {ex}/>'
FOOT = T(60, 1152, 19, 'serial no. ' + CA, SOFT, 500, fam="'IBM Plex Mono'") + T(1140, 1152, 32, '@officenoun', CREAM, 700, 'end')
title = lambda *l, z=104, y=140: ''.join(T(56, y + i * z * .93, z, t, ex='letter-spacing="-4.4"') for i, t in enumerate(l))
HEADS = 'aardvark bagpipe banana bear beet bell blueberry bonsai boombox boot burger-dollarmenu cake calendar camcorder cheese cherry chicken clover cloud cookie cow crab diamond-blue dino dog doughnut ducky earth egg fir flamingo flower fox frog garlic ghost-b goldfish hotdog house igloo jellyfish jupiter kangaroo ketchup laptop lock mailbox maze milk moose mouse mushroom noodles onion orca otter owl panda peanut piano pickle pie pillow pineapple pizza plane potato pumpkin rabbit rainbow robot sailboat saturn shark snowglobe sponge squid star-sparkles taco-classic taxi toaster tooth ufo unicorn volcano watermelon whale zebra'.split()
BODY = 'teal red gold green blue-sky purple peachy-a orange redpinkish computerblue slimegreen magenta'.split(); GLASS = 'square-black square-red square-blue square-teal square-magenta square-orange hip-rose square-frog-green'.split()
rnd = random.Random(12); import art; HD = [h for h in HEADS if 'head-' + h in art.PART['heads']]; rnd.shuffle(HD); who = lambda i: (BODY[i % len(BODY)], HD[i % len(HD)], GLASS[(i * 3) % len(GLASS)])
coin = lambda x, y, r=30: f'<circle cx="{x}" cy="{y}" r="{r}" fill="#e09a12"/><circle cx="{x}" cy="{y - 3}" r="{r}" fill="{SUN}"/><rect x="{x - r * .4}" y="{y - 3 - r * .4}" width="{r * .8}" height="{r * .8}" fill="#e09a12"/>'
bolt = lambda x, y, s, c=SUN: f'<path transform="translate({x} {y}) scale({s})" d="M22 0L0 30h15L10 54 36 20H20z" fill="{c}"/>'

def makers():
    o = title('one maker in 200', 'makes nearly half of them.', z=92, y=126)
    o += R(60, 292, 1080, 330, SUN) + T(92, 584, 190, '48%', NAVY, ex='letter-spacing="-9"') + T(548, 534, 38, 'the busiest one made a coin', NAVY) + T(548, 580, 38, 'every four minutes.', NAVY)
    o += N(('computerblue', 'factory-dark', 'square-red'), 536, 312, 5) + R(712, 440, 390, 18, '#c98a10', 9) + ''.join(f'<circle cx="{738 + i * 67}" cy="470" r="13" fill="{NAVY}"/>' for i in range(6)) + ''.join(f'<circle cx="{746 + i * 64}" cy="410" r="28" fill="#fbf8f0" stroke="{NAVY}" stroke-width="5"/>' for i in range(6))
    o += R(60, 640, 1080, 440, SKY) + ''.join(N(who(i), 84 + (i % 15) * 69, 660 + (i // 15) * 66, 2) for i in range(60)) + R(60, 930, 1080, 150, SKY) + T(92, 1056, 150, '52%', NAVY, ex='letter-spacing="-7"') + T(446, 1000, 40, 'the other 199.', NAVY) + T(446, 1046, 34, 'most of them made one, and stopped.', NAVY, 500)
    return o + FOOT

def landlord():
    o = title('the landlord’s', 'gone.', y=140)
    bx, by, bw, bh = 620, 300, 520, 780; o += R(bx, by, bw, bh, '#c46a4c') + R(bx - 14, by - 22, bw + 28, 26, '#a8553b') + ''.join(R(bx + 34 + c * 116, by + 40 + r * 122, 94, 94, ['#ffd873', '#ffcb57', '#ffe39a'][(c + r) % 3]) + N(who(20 + r * 4 + c), bx + 34 + c * 116 + 15, by + 40 + r * 122 + 30, 2) for r in range(4) for c in range(4))
    o += R(bx + 34, by + 566, 326, 190, '#2a1f2c') + R(bx + 390, by + 566, 96, 214, '#7a3a28') + f'<circle cx="{bx + 470}" cy="{by + 680}" r="7" fill="{SUN}"/>' + R(bx + 34, by + 532, 326, 34, NAVY) + T(bx + 197, by + 558, 26, 'landlord', CREAM, 700, 'middle') + f'<g transform="rotate(-5 {bx + 197} {by + 650})">' + R(bx + 88, by + 610, 218, 92, '#fbf8f0', 5) + T(bx + 197, by + 650, 32, 'back never', NAVY, 700, 'middle') + T(bx + 197, by + 684, 25, 'thank you', NAVY, 500, 'middle') + '</g>' + R(0, 1080, W, 6, LINE)
    o += T(44, 700, 400, '49', CORAL, ex='letter-spacing="-26"') + ''.join(T(60, 790 + i * 52, 44, t, CREAM, 700) for i, t in enumerate(('times in 100, the wallet', 'that made the coin had', 'sold inside a minute.'))) + T(60, 990, 30, '380,245 launches, dec 14 to 20.', SOFT, 500) + T(60, 1030, 30, 'counted by guoqing feng.', SOFT, 500)
    return o + FOOT

def class_photo():
    o = title('class of', 'three minutes, 27 seconds.', z=92, y=126) + T(60, 268, 36, 'of the coins that graduate, half do it in less than that.', SUN, 500)
    rows = [(5, 420, 5), (6, 590, 5), (6, 770, 5)]; k = 40
    o += R(60, 320, 1080, 700, '#33488f') + R(60, 900, 1080, 120, '#28396f')
    cap = lambda x, y, r: f'<g transform="translate({x} {y}) rotate({r})"><path d="M-34 0L0 -15 34 0 0 15z" fill="#0b1130"/><path d="M-18 8v14q18 12 36 0V8L0 16z" fill="#1d2247"/><path d="M34 0v22" stroke="{SUN}" stroke-width="4"/><circle cx="34" cy="25" r="5" fill="{SUN}"/></g>'
    caps = [(110, 372, -14), (228, 352, 22), (330, 396, -30), (452, 356, 12), (560, 384, -8), (676, 350, 28), (770, 398, -20), (884, 358, 10), (1000, 382, -26), (1092, 356, 16)]
    o += ''.join(cap(*c) for c in caps)
    for n, y, s in rows:
        gap = 172; x0 = 600 - (n * gap) / 2 + (gap - 160) / 2
        for i in range(n): o += N(who(k), x0 + i * gap, y - 0, s); k += 1
        o += ''
    o += R(60, 930, 1080, 90, '#8a5a34') + R(60, 930, 1080, 12, '#a97448') + T(600, 992, 40, 'one coin in 58. it isn’t a grade.', CREAM, 700, 'middle')
    return o + T(60, 1082, 30, 'bitquery. the 3:27 is from coins made nov 26 to dec 2, 2026.', SOFT, 500) + FOOT

def drawer():
    o = title('two counts.', 'both right.', y=140)
    o += R(60, 330, 530, 560, MINT) + R(610, 330, 530, 560, CORAL) + T(84, 500, 180, '73%', NAVY, ex='letter-spacing="-9"') + T(634, 500, 180, '74%', NAVY, ex='letter-spacing="-9"') + T(92, 552, 38, 'came out ahead.', NAVY) + T(642, 552, 38, 'ended up behind.', NAVY)
    desk = lambda x, open_: R(x, 744, 450, 24, '#8a5a34') + R(x, 744, 450, 6, '#a97448') + R(x + 14, 768, 20, 122, '#6b4427') + R(x + 416, 768, 20, 122, '#6b4427') + (R(x + 226, 768, 196, 70, '#6b4427') + R(x + 210, 790, 226, 78, '#a97448') + ''.join(coin(x + 244 + i * 38, 782 - (i % 2) * 8, 21) for i in range(5)) + R(x + 210, 800, 226, 68, '#8a5a34') + R(x + 300, 826, 46, 10, SUN) if open_ else R(x + 226, 768, 196, 62, '#75492a') + R(x + 300, 794, 46, 10, SUN))
    o += N(('blue-sky', 'calculator', 'square-red'), 108, 616, 4) + desk(100, False) + ''.join(coin(330 + (i % 4) * 46, 726 - (i // 4) * 16, 21) for i in range(8)) + N(('gold', 'owl', 'square-blue'), 658, 616, 4) + desk(650, True)
    o += T(60, 946, 34, 'coingecko counted', CREAM) + T(60, 988, 34, 'what people had sold.', CREAM, 500) + T(610, 946, 34, 'bitquery opened the drawer,', CREAM) + T(610, 988, 34, 'and counted what they still had.', CREAM, 500)
    return o + T(60, 1062, 28, 'coingecko: april 2026. bitquery: new coins, two weeks later.', SOFT, 500) + FOOT

def bolts():
    o = title('does the lightning', 'bolt work?', z=100, y=132) + T(60, 288, 34, 'dollars traded in the hour after, next to the hour before.', SOFT, 500)
    y = 350
    for price, a, b, line, sub in (('$99', 70, 82, 'no difference we could see.', '51 boosts, 22 coins'), ('$249', 80, 59, 'a bump, for about an hour.', '15 boosts, 9 coins')):
        o += R(60, y, 1080, 3, LINE) + bolt(66, y + 28, 1.7) + T(144, y + 104, 92, price, SUN, ex='letter-spacing="-3"') + T(1140, y + 66, 40, line, CREAM, 700, 'end') + T(1140, y + 108, 30, sub, SOFT, 500, 'end')
        for i, (v, c, t) in enumerate(((a, SUN, 'boosted'), (b, SKY, 'didn’t'))): o += R(60, y + 142 + i * 76, 9 * v, 68, c) + T(84, y + 190 + i * 76, 42, f'0.{v}×', NAVY) + T(232, y + 190 + i * 76, 34, t, NAVY, 500)
        o += f'<path d="M960 {y + 138}v152" stroke="{SOFT}" stroke-width="4" stroke-dasharray="9 9"/>' + T(976, y + 226, 28, '1.00×', SOFT, 500); y += 342
    return o + T(60, 1072, 30, 'each one’s next to a similar coin that didn’t buy. the middle case.', SOFT, 500) + FOOT

def ours():
    o = title('then we bought one.', z=112, y=146)
    o += '<g transform="rotate(-2.4 380 640)">' + R(96, 236, 560, 790, '#fbf8f0') + ''.join(f'<path d="M{96 + i * 28} 1026l14 18 14 -18z" fill="#fbf8f0"/>' for i in range(20)) + T(376, 310, 44, 'one ad', NAVY, 700, 'middle') + T(376, 350, 28, 'twelve hours, december 23', NAVY, 500, 'middle')
    rows = (('10 boosts', '$99.00'), ('extra fees', '$243.23'), ('the price', '0.1% lower'), ('some of the trades', 'us')); o += ''.join(R(136, 392 + i * 92, 480, 2, '#d9cfb8') + T(136, 454 + i * 92, 35, a, NAVY, 500) + T(616, 454 + i * 92, 38, b, NAVY, 700, 'end') for i, (a, b) in enumerate(rows)) + R(136, 760, 480, 2, '#d9cfb8')
    o += T(376, 836, 42, 'both of those are true.', '#c92c12', 700, 'middle') + ''.join(R(150 + i * 9.2, 880, [3, 5, 2, 6][(i * 7) % 4], 84, NAVY) for i in range(50)) + '</g>'
    o += N(('purple', 'cash-register', 'square-orange'), 740, 560, 12) + R(690, 944, 510, 26, '#a97448') + R(690, 970, 510, 110, '#8a5a34') + T(728, 330, 44, 'it paid for itself.', CREAM) + T(728, 384, 44, 'the price didn’t move.', CREAM) + T(728, 446, 32, 'it’d be easy to only', SOFT, 500) + T(728, 486, 32, 'tell you one of those.', SOFT, 500)
    return o + FOOT

def coffee():
    o = title('if you asked us', 'at the coffee machine', z=96, y=128)
    o += R(60, 262, 1080, 800, '#c92c12', 22) + R(60, 262, 1080, 64, '#a8230d', 22) + R(60, 300, 1080, 26, '#a8230d')
    L = ('look at the pool before the market cap.', 'look at what the maker did in the first minute.', 'graduating isn’t a grade.', 'a lightning bolt means somebody paid.', 'if you make one, be nice to the first ten.')
    o += ''.join(R(96, 356 + i * 92, 1008, 78, '#fbf8f0', 10) + f'<circle cx="140" cy="{395 + i * 92}" r="28" fill="{SUN}"/>' + T(140, 409 + i * 92, 38, str(i + 1), NAVY, 700, 'middle') + T(190, 408 + i * 92, 38, t, NAVY, 700) for i, t in enumerate(L))
    o += R(96, 828, 470, 204, '#0b1130', 12) + R(270, 828, 120, 30, '#5b6684') + R(312, 858, 36, 22, '#5b6684') + f'<path d="M286 924h88l-10 86q-2 10 -12 10h-44q-10 0 -12 -10z" fill="#fbf8f0"/><path d="M374 946q36 0 32 28t-40 20" stroke="#fbf8f0" stroke-width="9" fill="none"/><path d="M330 880v44" stroke="#6b4427" stroke-width="9"/>' + N(('green', 'mug', 'square-black'), 640, 838, 6) + T(850, 916, 40, 'it’s free.', CREAM) + T(850, 962, 32, 'press anything.', '#ffd6c4', 500)
    return o + FOOT

ALL = dict(makers=makers, landlord=landlord, class_photo=class_photo, drawer=drawer, bolts=bolts, ours=ours, coffee=coffee)
if __name__ == '__main__':
    out = sys.argv[1]; names = sys.argv[2:] or list(ALL)
    with Shot() as h:
        for n in names: cv2.imwrite(f'{out}/{n}.jpg', h.svg(W, H, '<defs>' + FACE + '</defs>' + R(0, 0, W, H, NIGHT) + ALL[n](), n, False)[..., :3], [1, 91])
