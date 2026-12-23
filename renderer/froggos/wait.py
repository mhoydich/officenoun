"""the waiting room, in four pictures. the froggos are the real ones, by lucas, for @FroggosTez.   python3 wait.py 1|2|3|4 out.png"""
import sys, os, json, base64, io, random
sys.path[:0] = [os.path.dirname(os.path.dirname(os.path.abspath(__file__)))]; os.chdir(sys.path[0])
from badge import *
from PIL import Image
SKY, VIO, DEEP = '#8fb4ff', '#b79bff', '#0b1533'; F = '/tmp/news/frogs/'; W, H = 1600, 2000
def frog(n, h):
    a = Image.open(F + f'{n}.png').convert('RGBA'); a = a.crop(a.getbbox()); w = round(a.width * h / a.height); a = a.resize((w, h), Image.LANCZOS); b = io.BytesIO(); a.save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(), w
def fr(n, x, base, h): u, w = frog(n, h); return f'<image href="{u}" x="{x}" y="{base-h}" width="{w}" height="{h}"/>', w
def chair(x, base, w, c):
    return R(x - 16, base - 330, 34, 330, INK) + f'<rect x="{x-26}" y="{base-420}" width="56" height="330" rx="28" fill="{c}"/>' + f'<rect x="{x-10}" y="{base-34}" width="{w}" height="54" rx="27" fill="{c}"/>' + R(x + 34, base + 18, 20, 150, INK) + R(x + w - 70, base + 18, 20, 150, INK)
def one():
    s = [R(0, 0, W, H, MINT), T(56, 232, '850 froggos', 258, 700, INK, sp=-12.4), T(56, 474, 'are waiting.', 258, 700, INK, sp=-12.4)]
    b = 1500; s += [R(0, 1200, W, 520, '#63bfa9'), R(0, b + 168, W, 400, INK)]
    s += [O(1420, 720, 92, CREAM), f'<circle cx="1420" cy="720" r="92" fill="none" stroke="{INK}" stroke-width="14"/><path d="M1420 660V720L1466 746" fill="none" stroke="{INK}" stroke-width="13" stroke-linecap="round"/>']
    for i, (n, c) in enumerate(((294, CORAL), (1710, CORAL), (0, CORAL), (222, CORAL))):
        x = 42 + i * 392; s.append(chair(x, b, 336, c))
        if n: g, w = fr(n, x + 34, b - 26, 420); s.append(g)
        else: s += [R(x + 62, b - 214, 214, 138, PAPER), f'<path d="M{x+76} {b-76}L{x+60} {b-34}M{x+262} {b-76}L{x+278} {b-34}" stroke="{INK}" stroke-width="10"/>', T(x + 169, b - 124, 'saved', 72, 700, INK, 'middle', sp=-2.6)]
    s += [T(56, 1812, 'since february 2022.', 128, 700, CREAM, sp=-5.4), T(60, 1924, "nobody's told them what for.", 88, 500, SUN, sp=-3)]
    return svg(''.join(s), W, H)
def two():
    s = [R(0, 0, W, H, SKY), R(56, 56, 1488, 560, INK), T(120, 232, 'now serving', 128, 700, CREAM, sp=-5.4), T(112, 560, '222', 420, 700, CORAL, sp=-14)]
    g, w = fr(222, 40, 1660, 900); s += [g]
    s += [f'<rect x="800" y="700" width="744" height="430" fill="{PAPER}" stroke="{INK}" stroke-width="14"/><polygon points="812,960 812,1080 706,1046" fill="{PAPER}"/><path d="M800 950L690 1046L800 1090" fill="none" stroke="{INK}" stroke-width="14" stroke-linejoin="round"/>', T(850, 856, 'no thanks.', 118, 700, INK, sp=-4.8), T(850, 970, "i'm just holding", 88, 700, INK, sp=-3.2), T(850, 1070, 'the seat.', 88, 700, INK, sp=-3.2)]
    s += [R(0, 1660, W, 340, INK), T(56, 1802, 'we opened a window', 120, 700, CREAM, sp=-5), T(56, 1930, 'and called a number.', 120, 700, SUN, sp=-5)]
    return svg(''.join(s), W, H)
def three():
    ids = set(json.load(open('froggos/ids.json'))); s = [R(0, 0, W, H, INK), T(50, 212, '2,500 seats.', 236, 700, CREAM, sp=-11.2), T(58, 330, '850 taken. the other 1,650 are saved.', 87, 500, SUN, sp=-3)]
    C = [MINT, '#5ed06a', SUN, CORAL, SKY, PINK, VIO, '#5ed06a']; rnd = random.Random(222); p = 30; x0, y0 = 65, 400
    for n in range(1, 2501):
        r, c = divmod(n - 1, 50); x, y = x0 + c * p, y0 + r * p + 8
        if n in ids: k = rnd.choice(C); s.append(f'<g fill="{k}"><circle cx="{x}" cy="{y}" r="11"/><circle cx="{x-6.5}" cy="{y-9}" r="5"/><circle cx="{x+6.5}" cy="{y-9}" r="5"/></g><circle cx="{x-6.5}" cy="{y-9}" r="2" fill="{INK}"/><circle cx="{x+6.5}" cy="{y-9}" r="2" fill="{INK}"/>')
        else: s.append(f'<circle cx="{x}" cy="{y}" r="8.5" fill="none" stroke="#33488f" stroke-width="2.6"/>')
    s += [T(50, 1968, 'every froggo, in its own seat, by number.', 56, 700, CREAM, sp=-1.8)]
    return svg(''.join(s), W, H)
def four():
    N_ = [1006, 1024, 1103, 1179, 1234, 1401, 1482, 1684, 1710, 1800, 1999, 2080, 222, 2222, 2360, 294, 416, 420, 777, 829]; B = [SUN, SKY, PINK, MINT, VIO, CORAL, CREAM]
    s = [R(0, 0, W, H, CREAM), T(50, 196, 'got a froggo?', 222, 700, INK, sp=-11), T(58, 346, "tell us the number. we'll call it.", 94, 700, CORAL, sp=-3.6)]; cw, ch = 296, 328
    for i, n in enumerate(sorted(N_)):
        r, c = divmod(i, 5); x, y = 60 + c * cw, 404 + r * ch; s += [R(x, y, cw - 14, ch - 14, B[(i * 3 + r) % 7] if B[(i * 3 + r) % 7] != CREAM else '#5ed06a')]; g, w = fr(n, 0, 0, 262); u, w = frog(n, 262); s += [f'<image href="{u}" x="{x+(cw-14-w)//2}" y="{y+ch-14-262}" width="{w}" height="262"/>', R(x, y, 26 * len(str(n)) + 20, 52, INK), T(x + 10, y + 40, str(n), 42, 700, CREAM, sp=-.8)]
    s += [R(0, 1744, W, 256, INK), T(50, 1852, 'drawn by hand by an artist called lucas.', 76, 700, CREAM, sp=-2.7), T(50, 1946, 'on tezos, 2022. @FroggosTez', 76, 700, SUN, sp=-2.7)]
    return svg(''.join(s), W, H)
if __name__ == '__main__':
    k, out = sys.argv[1:3]; shoot([({'1': one, '2': two, '3': three, '4': four}[k](), W, H, f'/tmp/fg{k}.png')]); Image.open(f'/tmp/fg{k}.png').convert('RGB').quantize(256, dither=0).save(out)
