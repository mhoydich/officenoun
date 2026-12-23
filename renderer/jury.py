"""jury duty: the case, and twelve seats, one of them yours.   python3 jury.py out.png"""
import sys

from court import *
J = ['cheese', 'tomato', 'onion', 'mushroom', 'olive', 'chilli']
def jury(juror='', verdict='', W=1600, H=2000):
    a, w, h = court('paraxenod'); inner = a[a.index('>') + 1:a.rindex('</svg>')]
    s = [R(0, 0, W, H, INK), f'<svg x="0" y="0" width="{W}" height="1010" viewBox="0 0 1600 1010">{inner}</svg>', R(0, 1010, W, H - 1010, SUN)]
    z = 5.6; S = 32 * z; L = [('cheese','body-gold','none','square-black'),('mushroom','body-red','none','square-red'),('garlic','body-green','none','square-blue'),('onion','body-purple','tie-red','square-green-blue-multi'),('chilli','body-teal','none','square-yellow-saturated'),('beer','body-orange','none','square-black'),('cow','body-computerblue','none','square-red'),('ketchup','body-grayscale-7','none','square-frog-green'),('macaroni','body-yellow','none','square-magenta'),('taco-classic','body-red','tie-red','square-teal'),('hotdog','body-bluegrey','none','square-orange')]
    for r in range(2):
        base = 1250 + r * 256; s.append(R(48, base, 1504, 26, '#a4552f') + R(48, base + 26, 1504, 30, '#7f3f21'))
        for i in range(6):
            k = r * 6 + i; x = 70 + i * 246
            if k < 11: hd, b, ac, g = L[k]; s.append(f'<image href="{N(hd, b, ac, g)}" x="{x}" y="{base-S}" width="{S}" height="{S}" {PIX}/>')
            elif juror: s.append(f'<g transform="translate({x} {base-S}) scale({z})" shape-rendering="crispEdges">{noun(juror)}</g>')
            else: s.append(f'<rect x="{x+16}" y="{base-176}" width="152" height="172" fill="{CREAM}" stroke="{INK}" stroke-width="8" stroke-dasharray="19 14"/>' + T(x + 92, base - 70, 'you', 66, 700, INK, 'middle', sp=-2))
    s.append(T(52, 1716, 'you have jury duty.', 172, 700, INK, sp=-8.4) + T(60, 1826, 'should pineapple go on pizza?', 96, 700, INK, sp=-3.4) + T(60, 1930, "we need twelve. there's one seat left.", 66, 500, INK, sp=-1.4) if not juror else
        T(52, 1716, 'juror no. 12', 172, 700, INK, sp=-8.4) + T(60, 1826, '@' + juror, min(96, 1480 / max(1, len(juror) + 1) / .56), 700, INK, sp=-3) + T(60, 1930, verdict, min(66, 1480 / max(1, len(verdict)) / .47), 500, INK, sp=-1.4))
    return svg(''.join(s), W, H), W, H
if __name__ == '__main__':
    a, W, H = jury(*sys.argv[2:4]); shoot([(a, W, H, '/tmp/jr.png')]); Image.open('/tmp/jr.png').convert('RGB').quantize(220, dither=0).save(sys.argv[1])
