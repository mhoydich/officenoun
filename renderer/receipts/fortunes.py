"""something else in the bag: a fortune for a few of the people who had the special.   python3 fortunes.py -> cards/fortune-NNN.png"""
import json, sys, os
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/receipts']
from receipts import *
FW, FH = 1600, 1200
F = {37: ('somebody will hold a door for you,', 'and you’ll do a small run.'), 45: ('you already have some luck.', 'check the other pocket.'), 55: ('it was ready before you were.', 'write down the date.'), 58: ('somebody will say thank you today', 'and actually mean it.'), 59: ('the next door says pull.', 'pull it.'), 71: ('the meeting started without you.', 'you didn’t miss anything.'), 74: ('the stapler is exactly', 'where you left it. trust us.'), 79: ('there’s a good view coming,', 'and it has a chair.'), 83: ('today’s easier than it looked', 'at three in the morning.'), 84: ('you’ll be thanked for something', 'you don’t remember doing.'), 100: ('the hundredth one gets to say so.', 'you may say so.'), 104: ('it’s real.', 'so are you, probably.'), 112: ('you’ll only need one.', ''), 118: ('the lights come back on.', 'they did this time.'), 122: ('you’ll sleep well tonight.', 'somebody else is counting.'), 128: ('the last one out', 'gets to choose the song.')}
def cookie(x, y, k):
    """back, then front: the slip goes in between"""
    g = f'<g transform="translate({x} {y}) rotate(-14) scale({k})">'
    back = g + '<path d="M-300 60C-316 -110 -170 -236 0 -214C170 -236 316 -110 300 60C292 150 200 196 128 150C70 112 44 60 0 60C-44 60 -70 112 -128 150C-200 196 -292 150 -300 60Z" fill="#96471f"/></g>'
    front = g + '<path d="M-300 60C-316 -110 -170 -236 0 -214C-54 -130 -58 -20 0 60C-44 60 -70 112 -128 150C-200 196 -292 150 -300 60Z" fill="#dd8a50"/><path d="M-300 60C-316 -110 -170 -236 0 -214C-120 -196 -232 -110 -300 60Z" fill="#f3b483"/><path d="M0 -214C170 -236 316 -110 300 60C214 -34 96 -40 14 -20C-30 -90 -26 -160 0 -214Z" fill="#dd8a50"/><path d="M0 -214C170 -236 316 -110 300 60C246 -90 130 -176 0 -214Z" fill="#f3b483"/><path d="M0 -214C-54 -130 -58 -20 0 60" fill="none" stroke="#bd6431" stroke-width="10" stroke-linecap="round"/></g>'
    return back, front
def fortune(no, r):
    g, d = GROUND[no % 6]; a, b = F[no]; e = lambda s: html.escape(s, quote=False); w = max(wide(a), wide(b)); z = min(96, 1240 / w); hr, mi = r['wait'] // 3600, r['wait'] % 3600 // 60
    s = [R(0, 0, FW, FH, g), T(60, 158, 'there was something', 128, 700, INK, sp=-5.6), T(60, 282, 'else in the bag.', 128, 700, INK, sp=-5.6)]
    ws = (a + ' ' + b).split(); best = None
    for n in (1, 2, 3):
        import itertools
        for cut in itertools.combinations(range(1, len(ws)), n - 1):
            q = [0, *cut, len(ws)]; L_ = [' '.join(ws[q[k]:q[k + 1]]) for k in range(n)]; zz = min(92 if n < 3 else 84, 820 / max(wide(x) for x in L_)); sc = zz - (max(wide(x) for x in L_) - min(wide(x) for x in L_)) * .9
            if best is None or sc > best[0]: best = (sc, zz, L_)
    _, z, L_ = best; n = len(L_); y0, hgt = 440, 400; bk, fr = cookie(310, 660, 1.0); sl = '<g transform="rotate(-2.4 900 640)">' + R(338, y0 + 16, 1204, hgt, d) + R(322, y0, 1204, hgt, '#fffdf6'); mid = y0 + 168; lh = z * 1.06
    s += [bk, sl] + [T(1086, round(mid - (n - 1) * lh / 2 + k * lh + z * .32, 1), e(x), round(z, 1), 700, '#c92c12', 'middle', sp=round(-z * .03, 2)) for k, x in enumerate(L_)]
    s += [T(1086, y0 + hgt - 34, f'your numbers: {no}  {no+2}  {hr}  {mi}  {r["wait"]%60}', 36, 700, INK, 'middle', fam=MO), '</g>', fr]
    k = 11; s += [R(0, 1064, FW, 136, INK), im(HEAD[no], BODY[(no // 6 + no) % 6], SPEC[(no // 6 + no) % 6], 1206, 402 - 32 * k + 26, k), T(60, 1152, f'for {e(r["name"])}', 70, 700, CREAM, sp=-2.4), sig(1540, 1150, SUN, 48)]
    return svg(''.join(s), FW, FH)
if __name__ == '__main__':
    O_ = {int(k): v for k, v in json.load(open('/tmp/private/orders.json')).items()}; want = [int(a) for a in sys.argv[1:]] or sorted(F); os.makedirs('/tmp/rc', exist_ok=True); shoot([(fortune(n, O_[n]), FW, FH, f'/tmp/rc/f{n}.png') for n in want])
    for n in want: Image.open(f'/tmp/rc/f{n}.png').convert('RGB').resize((1200, 900), Image.LANCZOS).quantize(64, dither=0).save(f'/tmp/live/public/live/cards/fortune-{n:03d}.png')
    print(len(want), 'fortunes')
