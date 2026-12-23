"""night school, last hour"""
from school3 import *
import os
def octopus(top):
    cx, hy = 800, top + 330; o = []; r = random.Random(3); DOT, SKIN, EDGE = SUN, CORAL, '#c93f22'; arms = []
    for s in (-1, 1):
        for a0, L, c0, c1, w in ((9, 800, .02, 3.6, 46), (33, 850, .35, 3.9, 48), (60, 850, .75, 4.1, 50), (90, 700, .95, 4.3, 48)):
            x, y, h = cx + s * (30 + a0 * 1.75), hy + 236 - a0 * .9, math.radians(90 - a0); n = 220; pts = []
            for i in range(n + 1):
                t = i / n; pts.append((x, y, w * (1 - t) ** .8 + 9)); h += (-c0 * math.sin(t * 5.2) + c1 * t ** 5 * 2.2) * 2.4 / n * -1 * 1.0; x += s * math.cos(h) * L / n; y += math.sin(h) * L / n
            arms.append(pts)
    for g, col in ((7, EDGE), (0, SKIN)):
        for p in arms: o.append(''.join(O(round(x, 1), round(y, 1), round(w + g, 1), col) for x, y, w in p))
        o.append(f'<ellipse cx="{cx}" cy="{hy}" rx="{268 + g}" ry="{300 + g}" fill="{col}"/>')
    n = 0
    for p in arms:
        for k in range(42): t = (k + 1.2) / 43.5; i = int(t * 220); x, y, w = p[min(i, 220)]; o.append(O(round(x, 1), round(y, 1), round(max(3.4, w * .2), 1), DOT)); n += 1
    k = 0; i = 0
    while k < 164:
        rr = math.sqrt((i + .5) / 206); th = i * 2.39996; x, y = cx + 238 * rr * math.cos(th), hy - 6 + 270 * rr * math.sin(th); i += 1
        if min(math.hypot(x - cx - 92, y - hy - 96), math.hypot(x - cx + 92, y - hy - 96)) < 62: continue
        o.append(O(round(x, 1), round(y, 1), 8, DOT)); k += 1
    for s in (-1, 1): o.append(O(cx + s * 92, hy + 96, 48, CREAM) + R(cx + s * 92 - 32, hy + 84, 64, 24, INK))
    o.append(T(W - 64, hy - 190, '1 dot is', 44, 700, SUN, 'end', sp=-1) + T(W - 64, hy - 142, 'a million neurons', 44, 700, SUN, 'end', sp=-1)); octopus.n = n + k
    return ''.join(o)
def bulb(top):
    cx, cy = 800, top + 610; o = [f'<clipPath id="bc"><rect y="{top + 4}" width="1600" height="1700"/></clipPath><g clip-path="url(#bc)">']
    for i in range(0, 48, 2): a, b = i * math.pi / 24, (i + 1) * math.pi / 24; o.append(D(f'M{cx} {cy}L{cx + 1900 * math.cos(a):.0f} {cy + 1900 * math.sin(a):.0f}L{cx + 1900 * math.cos(b):.0f} {cy + 1900 * math.sin(b):.0f}Z', '#182758'))
    for r_, op in ((560, .10), (450, .13), (360, .18)): o.append(O(cx, cy + 20, r_, SUN, f'opacity="{op}"'))
    o.append(R(cx - 9, top, 18, 170, CREAM) + R(cx - 74, top + 160, 148, 44, '#b87b11') + ''.join(R(cx - 68 + (q % 2) * 4, top + 204 + q * 26, 136 - (q % 2) * 8, 22, ['#d69a2b', '#b87b11'][q % 2]) for q in range(4)))
    y0 = top + 308; o.append(D(f'M{cx - 62} {y0}C{cx - 70} {y0 + 90} {cx - 282} {y0 + 170} {cx - 282} {y0 + 400}C{cx - 282} {y0 + 580} {cx - 150} {y0 + 690} {cx} {y0 + 722}C{cx + 150} {y0 + 690} {cx + 282} {y0 + 580} {cx + 282} {y0 + 400}C{cx + 282} {y0 + 170} {cx + 70} {y0 + 90} {cx + 62} {y0}Z', '#ffd06a', S_(12, CREAM)))
    f = f'M{cx - 34} {y0 + 10}V{y0 + 190}C{cx - 34} {y0 + 250} {cx - 170} {y0 + 250} {cx - 170} {y0 + 380}C{cx - 170} {y0 + 520} {cx - 20} {y0 + 540} {cx - 20} {y0 + 420}C{cx - 20} {y0 + 320} {cx + 20} {y0 + 320} {cx + 20} {y0 + 420}C{cx + 20} {y0 + 540} {cx + 170} {y0 + 520} {cx + 170} {y0 + 380}C{cx + 170} {y0 + 250} {cx + 34} {y0 + 250} {cx + 34} {y0 + 190}V{y0 + 10}'
    o.append(f'<path d="{f}" fill="none" stroke="{CREAM}" stroke-width="40" stroke-linecap="round" opacity=".55"/><path d="{f}" fill="none" stroke="{RED}" stroke-width="13" stroke-linecap="round"/></g>')
    return ''.join(o)
SHEET = ['lo', 'turing', 'worm', 'shannon', 'dots', 'voyager', 'ada', 'ox', 'two', 'leavitt', 'slime', 'paper', 'hans', 'eratos', 'turk', 'octopus', 'bulb']
def sheet(top):
    o = []; w, g = 233, 14.8; h = w * 1.25; y0 = top + 34
    for i, k in enumerate(SHEET):
        im = Image.open(f'/tmp/live/public/live/cards/school-{k}.png').convert('RGB').resize((466, 582), Image.LANCZOS); import io; b = io.BytesIO(); im.save(b, 'JPEG', quality=88)
        o.append(f'<image href="data:image/jpeg;base64,{base64.b64encode(b.getvalue()).decode()}" x="{64 + (i % 6) * (w + g):.1f}" y="{y0 + i // 6 * (h + g + 6):.1f}" width="{w}" height="{h:.1f}"/>')
    x, y = 64 + 5 * (w + g), y0 + 2 * (h + g + 6); o.append(R(round(x, 1), round(y, 1), w, round(h, 1), PINK) + f'<image href="{N("ghost-B", "body-computerblue", "none", "square-red")}" x="{x + 14:.1f}" y="{y + h - 206:.1f}" width="206" height="206" {PIX}/>' + T(x + w / 2, y + 62, 'goodnight', 42, 700, INK, 'middle', sp=-1.2))
    o.append(T(60, y + h + 176, 'same time tomorrow?', 158, 700, INK, sp=-6))
    return ''.join(o)
PL.update({
 'octopus': lambda: frame(16, INK, CREAM, ['an octopus keeps two thirds', 'of its neurons in its arms.'], ['each arm can work things out without asking the head.', 'this office runs the same way. every desk decides.'], '500 million neurons, 500 dots', 'officenoun.xyz/network', N('crab', 'body-computerblue', 'none', 'square-blue'), octopus, ac=CORAL),
 'bulb': lambda: frame(17, INK, CREAM, ['this light bulb has been', 'on since 1901.'], ["it's in a fire station in livermore, california. it's only", 'been off a few times, mostly to move house.'], 'the centennial light, 125 years old', 'officenoun.xyz/live', N('hardhat', 'body-red', 'none', 'square-black'), bulb),
 'sheet': lambda: frame(18, MINT, INK, ['class dismissed.'], ['seventeen true things, one every fifteen minutes or so.', "take any of them home. they're cc0."], 'tuesday, december 22, 2026', 'officenoun.xyz', None, sheet, ac=CORAL, most=230),
})
if __name__ == '__main__':
    out = sys.argv[1]; pick = sys.argv[2:]
    for k in pick:
        shoot([(PL[k](), W, H, f'/tmp/ns-{k}.png')]); Image.open(f'/tmp/ns-{k}.png').convert('RGB').quantize(240, dither=0).save(f'{out}/school-{k}.png')
    if 'octopus' in pick: print('dots', octopus.n)
