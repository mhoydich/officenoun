"""what's in the holiday special, on the side of the box.   python3 nutrition.py out.png"""
import sys
from badge import *
W, H = 1600, 2000
K = '#13204d'; PAPER = '#fffdf6'
M = lambda x, y, s, z, a='start', w=600, c=K: T(x, y, s, z, w, c, a, fam='Plex', sp=-z * .02)
def scene():
    x, y, w, h = 150, 90, 1300, 1820; L, Q = x + 62, x + w - 62; s = [R(0, 0, W, H, '#c92c12'), R(x + 20, y + 26, w, h, '#8a1c0a'), R(x, y, w, h, PAPER), f'<rect x="{x+26}" y="{y+26}" width="{w-52}" height="{h-52}" fill="none" stroke="{K}" stroke-width="9"/>']
    bar = lambda yy, t: s.append(R(L, yy, w - 124, t, K))
    s += [T(L - 6, 300, 'holiday facts', 206, 700, K, sp=-10.4)]; bar(356, 7)
    s += [T(L, 440, 'about 450 servings', 64, 500, K, sp=-2), T(L, 518, 'serving size', 64, 700, K, sp=-2), T(Q, 518, 'one each', 64, 700, K, 'end', sp=-2)]; bar(550, 30)
    s += [T(L, 742, 'cents', 152, 700, K, sp=-7), T(Q, 748, '2', 200, 700, K, 'end', sp=-8)]; bar(784, 16)
    rows = [('office noun', '1', 700), ('team moon', '1', 700), ('promises', '0', 500), ('things to sign', '0', 500), ('friends you have to tag', '0', 500), ('added sugar', '0g', 500)]
    yy = 800
    for a, b, t in rows: yy += 84; s += [T(L, yy, a, 68, t, K, sp=-2.4), T(Q, yy, b, 68, 700, K, 'end', sp=-2.4)]; bar(yy + 22, 5)
    s[-1] = R(L, yy + 22, w - 124, 30, K)
    s += [T(L, yy + 128, 'not a significant source of income.', 71, 700, '#c92c12', sp=-3)]; bar(yy + 158, 5)
    s += [T(L, yy + 226, 'two memecoins we made. one of each is worth about a', 47, 500, K, sp=-1.3), T(L, yy + 282, 'hundredth of a cent, so we put two cents in as well.', 47, 500, K, sp=-1.3)]
    s += [T(L, yy + 364, 'ingredients:', 47, 700, K, sp=-1.3), M(L, yy + 412, 'office noun 8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu', 33.6), M(L, yy + 456, 'team moon   As8u7KjSeu2SismVWfz5R9bKWmSim9qWSr9o5MxHitMB', 33.6)]
    s += [T(L, yy + 540, 'directions:', 47, 700, K, sp=-1.3), T(L + 232, yy + 540, 'send an address. wait about five minutes.', 47, 500, K, sp=-1.3)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/nu.png')]); Image.open('/tmp/nu.png').convert('RGB').quantize(128, dither=0).save(sys.argv[1])
