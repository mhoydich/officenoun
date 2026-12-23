"""chicken.   python3 chicken.py out.png "@who" """
import sys, math
from badge import *
W, H = 1600, 2000
def scene(who):
    BG, RED2 = '#79d3bd', '#c92c12'; s = [R(0, 0, W, H, BG), T(48, 300, 'chicken.', 372, 700, INK, sp=-18)]
    s += [R(0, 1720, W, 280, INK)]
    # one big chicken, cut out of paper
    s += [f'<ellipse cx="790" cy="1724" rx="470" ry="26" fill="#4fae97"/>']
    for x in (690, 850): s += [f'<path d="M{x} 1440V1700M{x} 1700L{x-74} 1722M{x} 1700L{x+76} 1722M{x} 1700L{x+4} 1724" stroke="{SUN}" stroke-width="22" stroke-linecap="round" fill="none"/>']
    s += [f'<path d="M1130 1010C1190 850 1330 740 1490 700C1450 780 1450 820 1462 850C1500 850 1530 850 1560 866C1490 910 1470 950 1470 990C1510 1000 1530 1016 1552 1040C1440 1050 1360 1110 1300 1200Z" fill="{CORAL}"/>', f'<path d="M1150 1040C1230 920 1330 850 1430 820C1400 900 1370 980 1290 1110Z" fill="{SUN}"/>', f'<path d="M1160 1080C1230 1000 1290 960 1350 940C1330 1000 1300 1060 1260 1120Z" fill="{INK}"/>']
    BODY = 'M430 560C560 520 640 610 650 740C664 880 800 960 960 950C1110 940 1210 960 1290 1090C1320 1330 1120 1500 830 1500C560 1500 380 1330 352 1080C336 930 330 760 360 650C372 604 396 572 430 560Z'
    s += [f'<defs><clipPath id="b"><path d="{BODY}"/></clipPath><clipPath id="w"><path d="M620 1080C760 980 980 1000 1120 1110C1090 1290 930 1390 780 1360C680 1330 626 1220 620 1080Z"/></clipPath></defs>', f'<path d="{BODY}" fill="{CREAM}"/>', '<g clip-path="url(#b)">']
    for r in range(13):                                                                 # feathers, in rows
        for c in range(17): x = 300 + c * 72 + (36 if r % 2 else 0); y = 960 + r * 50; k = (r * 5 + c * 3) % 7; col = {0: '#ffd98a', 3: '#ffc9b8', 5: '#ffe3a0'}.get(k, '#fff6de'); s.append(f'<path d="M{x-36} {y}A36 36 0 0 0 {x+36} {y}Z" fill="{col}" stroke="#ead9ae" stroke-width="4"/>')
    s += [f'<path d="M330 900C420 960 560 960 668 860L720 960C600 1070 430 1070 320 1000Z" fill="{SUN}"/>', f'<path d="M322 960C440 1030 590 1020 700 930L716 962C600 1066 440 1070 322 1004Z" fill="{CORAL}"/>', '</g>']
    s += [f'<path d="M620 1080C760 980 980 1000 1120 1110C1090 1290 930 1390 780 1360C680 1330 626 1220 620 1080Z" fill="{INK}"/>', '<g clip-path="url(#w)">']
    for i, c in enumerate((BLUE, '#8fb4ff', BLUE, INK, CORAL)): y = 1120 + i * 62; s += [f'<path d="M{560+j*74} {y}A37 37 0 0 0 {634+j*74} {y}Z" fill="{c}"/>' for j in range(9)]
    s += ['</g>']
    s += [f'<path d="M404 580C372 548 372 486 410 470C420 440 470 430 488 462C516 436 566 452 566 492C600 494 612 536 590 566C540 560 470 548 404 580Z" fill="{RED2}"/>', f'<path d="M372 690L220 742C214 750 220 760 230 760L372 768Z" fill="{SUN}"/>', f'<path d="M372 730L226 752L372 768Z" fill="#d9930a"/>', f'<path d="M352 772C322 800 320 860 350 884C384 880 396 820 384 780Z" fill="{RED2}"/>', O(470, 676, 42, '#fff'), O(458, 678, 25, INK), O(449, 668, 8, '#fff')]
    # and somebody who's come to see it
    z = 9.6; s.append(f'<image href="{N("chicken", "body-computerblue", "none", "square-black")}" x="{1590-32*z}" y="{1722-32*z}" width="{32*z}" height="{32*z}" {PIX}/>')
    return svg(''.join(s) + T(52, 1846, 'you said chicken.', 118, 700, CREAM, sp=-5) + T(56, 1944, f'for {who}. we take requests.', 62, 500, SUN, sp=-1.8), W, H)
if __name__ == '__main__': shoot([(scene(sys.argv[2]), W, H, '/tmp/ck.png')]); Image.open('/tmp/ck.png').convert('RGB').quantize(220, dither=0).save(sys.argv[1])
