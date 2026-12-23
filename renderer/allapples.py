"""christmas eve. somebody said it should be an apple, not a boxed dinner, so it's all apples.   python3 allapples.py out.png"""
import sys, math
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from special import *
import cv2
zh = lambda x, y, s, z, w=900, f=CREAM, a='start', sp=0: f'<text x="{x}" y="{y}" font-family="Noto Sans CJK SC" font-weight="{w}" font-size="{z}" fill="{f}" text-anchor="{a}" letter-spacing="{sp}">{s}</text>'
def ap(cx, cy, k, c, hi, word=None, wc=RED):
    t = f'translate({cx-800*k:.1f} {cy-1170*k:.1f}) scale({k})'
    return f'<g transform="{t}"><ellipse cx="800" cy="1580" rx="400" ry="38" fill="#0b1533" opacity=".28"/><path d="M800 800C700 700 420 690 380 980C346 1230 520 1560 690 1570C740 1572 770 1546 800 1546C830 1546 860 1572 910 1570C1080 1560 1254 1230 1220 980C1180 690 900 700 800 800Z" fill="{c}"/><path d="M800 800C700 700 420 690 380 980C346 1230 520 1560 690 1570C560 1500 450 1240 480 1020C506 850 640 770 800 800Z" fill="{hi}"/><path d="M800 812C790 740 806 660 860 600" fill="none" stroke="#5a2a12" stroke-width="30" stroke-linecap="round"/><path d="M846 690C930 590 1060 580 1130 620C1080 710 950 750 846 690Z" fill="#2f8f5b"/><path d="M856 688C940 660 1020 640 1100 628" fill="none" stroke="#1f6b40" stroke-width="8"/>' + (zh(800, 1250, word, 300, 900, wc, 'middle', -4) if word else '') + '</g>'
def scene():
    s = [R(0, 0, W, H, '#1f6b52')] + [f'<circle cx="{(i*397)%W}" cy="{(i*211)%H}" r="{5+i%4*2}" fill="#fff" opacity=".5"/>' for i in range(110) if not ((i*397)%W < 1360 and ((i*211)%H < 430 or (i*211)%H > 1580)) and not ((i*211)%H > 1860)]
    s += [zh(56, 262, '平安夜快乐。', 236, 900, CREAM, sp=-8), T(60, 396, "it's christmas eve.", 104, 700, SUN, sp=-4)]
    x, y, w, h = 60, 500, 1480, 1066
    s += [rr(x + 18, y + 26, w, h, 96, '#134736'), rr(x, y, w, h, 96, FOIL), rr(x + 16, y + 16, w - 32, h - 32, 82, RIM), rr(x + 26, y + 26, w - 52, h - 52, 74, FOIL)] + [''.join(f'<path d="M{x+150+i*42} {y+7}v9M{x+150+i*42} {y+h-16}v9" stroke="{DEEP}" stroke-width="4"/>' for i in range(29))]
    s += [well(124, 566, 790, 934, RED), well(976, 566, 500, 436, '#ffeecb'), well(976, 1064, 500, 436, '#79d3bd')]
    s += [f'<path d="M519 1040L{519+900*math.cos(t):.0f} {1040+900*math.sin(t):.0f}L{519+900*math.cos(t+.105):.0f} {1040+900*math.sin(t+.105):.0f}Z" fill="#d63c22" clip-path="url(#big)"/>' for t in [q * math.pi / 15 for q in range(30)]]; s.insert(1, '<clipPath id="big"><rect x="130" y="584" width="778" height="910" rx="58"/></clipPath>')
    s += [ap(519, 1086, .86, '#ffb81f', '#ffd36b', '平安'), ap(1226, 802, .4, '#d9302a', '#f0665a'), ap(1226, 1300, .4, '#8cc14b', '#b5dc7c')]
    # whose it is
    s += ['<g transform="rotate(9 700 700)"><path d="M604 700Q640 640 700 668" fill="none" stroke="#5a2a12" stroke-width="7"/><rect x="690" y="620" width="196" height="96" rx="12" fill="#fffaf0" stroke="#5a2a12" stroke-width="5"/><circle cx="712" cy="668" r="9" fill="#5a2a12"/>', zh(800, 688, '东方木', 50, 900, '#5a2a12', 'middle'), '</g>']
    s += [zh(60, 1694, '您说得对。盒饭撤了，全是苹果。', 88, 900, CREAM, sp=-2), T(60, 1790, "you were right. no boxed dinner, just apples.", 62, 500, CREAM, sp=-2)]
    s += [T(60, 1932, 'one of them’s got your name on it.', 54, 700, SUN, sp=-1.6), T(1540, 1932, '@officenoun', 46, 700, SUN, 'end', sp=-1)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/crt/aa.png')]); a = cv2.imread('/tmp/crt/aa.png'); cv2.imwrite(sys.argv[1], cv2.resize(a, (1080, 1350), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
