"""what's it for?   python3 whatfor.py out.png"""
import sys
from badge import *
W, H = 1600, 2000
def scene():
    s = [R(0, 0, W, H, SUN), T(48, 232, "what's it for?", 262, 700, INK, sp=-12.8), T(58, 338, 'two people asked tonight, so we made a form.', 72, 500, INK, sp=-2.3)]
    s += [R(74, 424, 1476, 1130, '#d9931a'), R(56, 406, 1476, 1130, CREAM), R(80, 430, 1428, 1082, 'none').replace('/>', f' stroke="{INK}" stroke-width="5"/>'), T(130, 540, 'the coin should be for', 80, 700, INK, sp=-2.8)]
    for i, t in enumerate(('a stamp', 'a seat at the meeting', 'paying the bots', 'nothing. leave it alone.', '')):
        y = 660 + i * 172; s += [R(130, y - 62, 88, 88, PAPER).replace('/>', f' stroke="{INK}" stroke-width="9"/>'), T(262, y + 12, t, 96, 700, INK, sp=-3.6) if t else f'<line x1="264" y1="{y+20}" x2="1060" y2="{y+20}" stroke="{INK}" stroke-width="8"/>']
    z = 12; s += [f'<image href="{N("goldcoin", "body-grayscale-7", "tie-red", "square-red")}" x="1130" y="{1536-32*z}" width="{32*z}" height="{32*z}" {PIX}/>']
    s += [R(0, 1660, W, 340, INK), T(52, 1790, "right now it isn't for anything.", 104, 700, CREAM, sp=-4), T(52, 1908, "we'd rather ask than make one up.", 97, 700, SUN, sp=-3.7)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/wf.png')]); Image.open('/tmp/wf.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
