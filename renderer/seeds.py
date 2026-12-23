"""somebody plants the seeds from her fruit.   python3 seeds.py out.png"""
import sys, math, random
from badge import *
W, H = 1600, 2000
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
def sprout(x, y, k, s=1.):
    """0 is a seed under the ground, 5 is a small tree"""
    o = [f'<ellipse cx="{x}" cy="{y+66}" rx="{20*s:.0f}" ry="{28*s:.0f}" fill="#ffd994" transform="rotate(18 {x} {y+66})"/>']
    if k == 0: return ''.join(o)
    h = (0, 46, 120, 220, 330, 470)[k] * s; o.append(f'<path d="M{x} {y+50}V{y-h:.0f}" stroke="{"#79d3bd" if k < 4 else "#a4552f"}" stroke-width="{(0, 9, 12, 15, 20, 28)[k]}" stroke-linecap="round" fill="none"/>'); o.append(f'<path d="M{x} {y+70}q-20 40 -52 58M{x} {y+70}q18 44 48 66M{x} {y+70}v74" stroke="#c98a4b" stroke-width="7" fill="none" stroke-linecap="round"/>')
    leaf = lambda px, py, d, z, c: f'<path d="M{px} {py}q{d*z*.5:.0f} {-z*.62:.0f} {d*z} {-z*.32:.0f}q{-d*z*.42:.0f} {z*.5:.0f} {-d*z} {z*.32:.0f}Z" fill="{c}"/>'
    if k < 4:
        for q in range(k + 1): o.append(leaf(x, y - h * (1 - q * .28), 1 if q % 2 else -1, 78 + k * 12, ('#5ed06a', '#79d3bd')[q % 2]))
    else:
        R0 = (0, 0, 0, 0, 112, 168)[k] * s; o += [O(x + a * R0, y - h - b * R0, R0 * c, d) for a, b, c, d in ((-.55, -.1, .62, '#2ba58d'), (.55, -.05, .62, '#1c7a68'), (0, .42, .74, '#5ed06a'), (0, -.18, .66, '#2ba58d'))] + [O(x + a * R0, y - h - b * R0, 15, '#ff5f3f') for a, b in ((-.5, 0), (.44, .1), (.02, .6), (-.1, -.2))]
    return ''.join(o)
def scene():
    random.seed(3); s = [R(0, 0, W, H, '#8fb4ff'), O(1330, 330, 128, '#ffb81f'), T(56, 246, 'she plants', 238, 700, INK, sp=-11.6), T(56, 466, 'the seeds.', 238, 700, INK, sp=-11.6)]
    G = 1290; s += [R(0, G, W, 330, '#7a3a18'), R(0, G, W, 26, '#5ed06a')] + [O(random.randint(0, W), random.randint(G + 60, G + 310), random.choice((5, 8, 11)), '#96471f') for _ in range(70)]
    s += [sprout(x, G + 8, k) for k, x in enumerate((130, 330, 540, 770, 1030, 1370))]
    s += [R(0, 1620, W, 380, INK), T(60, 1746, "fruit seeds don't go in the trash.", 92, 700, CREAM, sp=-3.8), T(60, 1842, 'many little trees so far.', 92, 700, SUN, sp=-3.8), T(60, 1946, 'officenoun.xyz/outside', 52, 700, CREAM, sp=-1.4), sig(1540, 1946, CREAM, 44)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/sd.png')]); Image.open('/tmp/sd.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
