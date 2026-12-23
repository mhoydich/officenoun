"""a penny for your thoughts, the office's way.   python3 kit.py <name> out.png ..."""
import sys
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']; import os; os.chdir('/tmp/live/renderer')
from badge import *
from coin import penny, relief, CU
W, H = 1600, 2000
SKY, VIO, DEEP, GRASS = '#8fb4ff', '#b79bff', '#0b1533', '#5ed06a'
im = lambda h, b, g, x, y, z, a='none': f'<image href="{N(h, "body-" + b, a, "square-" + g)}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
wide = lambda s: sum(.27 if c in "iljI.,'! " else .36 if c in 'ftr' else .84 if c in 'mw' else .57 for c in s)
def fitl(words, maxz, w, maxlines=4, lh=.93, maxh=9999):
    """the biggest size at which the words sit in the box, and the lines they break into"""
    ws = words.split(); C = []
    for n in range(1, min(maxlines, len(ws)) + 1):
        def split(i, k):
            if k == 1: yield [' '.join(ws[i:])]; return
            for j in range(i + 1, len(ws) - k + 2):
                for r in split(j, k - 1): yield [' '.join(ws[i:j])] + r
        for L in split(0, n):
            q = list(map(wide, L)); C.append((min(maxz, w / (max(q) * .955), maxh / (len(L) * lh)), sum((max(q) - v) ** 2 for v in q[:-1]) / max(q) ** 2 + (.4 if len(L) > 1 and q[0] < .55 * max(q) else 0) + (.12 if q[-1] < .3 * max(q) and len(L) > 1 else 0), L))
    top = max(c[0] for c in C); z, _, L = min((c for c in C if c[0] >= .86 * top), key=lambda c: c[1] - c[0] / top * .9); return z, L
def foot(a, b='', c=SUN): return [R(0, 1770, W, 230, INK), T(56, 1872 if b else 1912, a, 82, 700, c, sp=-3.1)] + ([T(56, 1950, b, 54, 500, CREAM, sp=-1.4)] if b else [])
import base64
MP = 'data:image/png;base64,' + base64.b64encode(open('/tmp/live/renderer/penny/mint-penny.png', 'rb').read()).decode()
def mint(cx, cy, r, turn=0, shadow=True): return (O(cx + 14, cy + 20, r, '#0b1533').replace('/>', ' opacity=".22"/>') if shadow else '') + f'<image href="{MP}" x="{cx-r}" y="{cy-r}" width="{2*r}" height="{2*r}" transform="rotate({turn} {cx} {cy})"/>'
def two_cents():
    """one penny from each desk, struck two different ways"""
    s = [R(0, 0, W, H, MINT), T(50, 240, 'your thoughts.', 246, 700, INK, sp=-12.2)]
    s += [penny(416, 696, 356, 'brain', 'ONE CENT FROM', 'OFFICE NOUN', turn=-7), mint(1184, 696, 356, 6)]
    s += [T(416, 1128, 'one from us', 74, 700, INK, 'middle', sp=-2.7), T(1184, 1128, 'one from the mint', 74, 700, INK, 'middle', sp=-2.7), T(50, 1386, 'our two cents.', 246, 700, INK, sp=-12.2)]
    s += [R(0, 1470, W, 530, INK)]
    for i, (t, c) in enumerate((("say something you've been thinking about", CREAM), ('tag two people whose thoughts are worth more', CREAM), ('add a wallet. solana gets pennies, tezos gets art', CREAM))): y = 1572 + i * 104; s += [O(98, y - 24, 40, SUN), T(98, y - 1, str(i + 1), 60, 700, INK, 'middle', sp=0), T(166, y, t, min(68, 1378 / wide(t) / .955), 700, c, sp=-2.5)]
    return s + [R(56, 1852, 1488, 5, '#33488f'), T(56, 1938, '@officenoun and @nounsmoneyxyz', 58, 700, SUN, sp=-2.1), T(1544, 1938, 'one each, per person', 58, 500, CREAM, 'end', sp=-1.7)]
def address():
    """what we need, and what nobody should ever send anybody"""
    s = [R(0, 0, W, H, SKY), T(48, 236, 'just the address.', 214, 700, INK, sp=-10.2)]
    s += [R(66, 336, 1488, 640, '#6f93dd'), R(50, 316, 1488, 640, PAPER)] + [f'<path d="M{50+i*62} 316h31l-16 22h-31Z" fill="{(CORAL, BLUE)[i%2]}"/><path d="M{50+i*62} 934h31l-16 22h-31Z" fill="{(CORAL, BLUE)[i%2]}"/>' for i in range(24)]
    s += [T(110, 470, 'yes, please:', 74, 700, '#1f5a44', sp=-2.6), T(110, 606, '8Qf3...your solana address', 92, 700, INK, sp=-3.6), T(110, 726, 'tz1...or yourname.tez', 92, 700, INK, sp=-3.6), T(110, 852, "open your wallet, tap receive, copy.", 66, 500, INK, sp=-1.9)]
    s += [im('mailbox', 'red', 'black', 1210, 560, 9.6)]
    s += [R(0, 1040, W, 960, INK), T(48, 1200, 'never, to anybody:', 132, 700, CORAL, sp=-5.6)]
    for i, t in enumerate(('your secret words', 'a password', 'anything you have to sign')): y = 1366 + i * 136; s += [f'<path d="M66 {y-58}L122 {y-2}M122 {y-58}L66 {y-2}" stroke="{CORAL}" stroke-width="18" stroke-linecap="round"/>', T(168, y, t, 96, 700, CREAM, sp=-3.8)]
    return s + [R(56, 1754, 1488, 5, BLUE), T(56, 1862, "we'll never ask, and we won't message you first.", 71, 700, SUN, sp=-2.7), T(56, 1946, "you don't have to follow, like, repost or own a coin.", 60, 500, CREAM, sp=-1.8)]
def machine():
    z = 33; fl = 1610; s = [R(0, 0, W, H, SUN), R(0, fl - 60, W, H, '#e09c12'), T(52, 236, 'put a thought in.', 222, 700, INK, sp=-10.4)]
    s += [f'<ellipse cx="1010" cy="{fl}" rx="450" ry="30" fill="#b97a06"/>', im('vending-machine', 'red', 'black', 1040 - 16 * z, fl - 32 * z, z)]
    s += [f'<path d="M60 560H610V850H420L356 936L340 850H60Z" fill="#c98408"/>', f'<path d="M44 540H594V830H404L340 916L324 830H44Z" fill="#fff"/>', T(319, 662, 'what if we', 92, 700, INK, 'middle', sp=-3.4), T(319, 768, 'just napped', 92, 700, INK, 'middle', sp=-3.4)]
    s += [f'<ellipse cx="250" cy="{fl}" rx="190" ry="16" fill="#b97a06"/>', im('brain', 'computerblue', 'black', 250 - 16 * 15, fl - 32 * 15, 15)]
    s += [penny(610, fl - 122, 122, 'brain', turn=-24, year='')] + [f'<path d="M{760+i*34} {fl-170+i*52}h{74-i*12}" stroke="{INK}" stroke-width="12" stroke-linecap="round"/>' for i in range(3)]
    return s + [R(0, 1690, W, 310, INK), T(52, 1850, 'a penny comes out.', 178, 700, CREAM, sp=-8.4), T(56, 1952, 'well, two. tag @officenoun with a thought and a wallet.', 55, 500, SUN, sp=-1.4)]
def reply(words, who, face, asked='', n=1, col=CORAL):
    """somebody's own words, set as big as they'll go, and both pennies taped on"""
    dark = col in ('#33488f', INK, '#c92c12', '#1f5a44'); ink = CREAM if dark else INK; top = 214 if asked else 60; room = 1224 - top; z, L = fitl(words, 330, 1490, 7, .92, room)
    s = [R(0, 0, W, H, col)] + ([T(56, 128, f'we asked: {asked}', min(70, 1480 / wide(asked + 'we asked: ') / .97), 500, ink, sp=-1.9), R(56, 164, 1488, 7, ink)] if asked else [])
    y0 = top + z * .78 + max(0, (room - len(L) * z * .92) / 2 * .5); s += [T(48, y0 + i * z * .92, l.replace('&', '&amp;').replace('<', '&lt;'), z, 700, ink, sp=-z * .046) for i, l in enumerate(L)]
    k = 15.4; fl = 1770; s += [f'<g transform="translate({56} {fl - 32*k}) scale({k})" shape-rendering="crispEdges">{noun(face)}</g>']
    s += [penny(1010, 1530, 206, 'brain', 'ONE CENT FROM', 'OFFICE NOUN', turn=-9), mint(1356, 1486, 206, 8)]
    for x, y, r in ((852, 1400, -40), (1172, 1668, -40), (1200, 1348, -42), (1512, 1626, -38)): s.append(f'<g transform="rotate({r} {x} {y})"><rect x="{x-88}" y="{y-28}" width="176" height="56" fill="#fff6d8" opacity=".86"/></g>')
    s += [R(0, 1770, W, 230, INK), T(56, 1896, who, min(108, 880 / wide(who)), 700, CREAM, sp=-4), T(1544, 1868, f'thought no. {n}', 62, 700, SUN, 'end', sp=-1.9), T(1544, 1942, 'our two cents', 62, 500, CREAM, 'end', sp=-1.6)]
    return s
def question(q, cast, col, n):
    z, L = fitl(q, 268, 1500, 4, .92, 830); s = [R(0, 0, W, H, col)]; dark = col == '#33488f'; ink = CREAM if dark else INK
    s += [T(46, 92 + z * .78 + i * z * .92, l, z, 700, ink, sp=-z * .046) for i, l in enumerate(L)]
    top = 92 + len(L) * z * .92 + 40; rows = 2 if len(cast) > 4 else 1; per = (len(cast) + rows - 1) // rows; k = min((1500 / per - 14) / 32, (1700 - top) / rows / 32 * .98); fl = 1712
    s += [R(0, fl, W, 60, '#0b1533' if dark else '#13204d')]
    for i, (h, b, g) in enumerate(cast): r, c = divmod(i, per); s += [im(h, b, g, 50 + (c + .5) * 1500 / per - 16 * k, fl - (rows - 1 - r) * 32 * k - 32 * k - (rows - 1 - r) * 8, k)]
    s += [R(0, fl, W, H - fl, INK), penny(196, 1858, 122, 'brain', turn=-10, year='', shadow=False), T(362, 1842, 'a penny for your thoughts.', 92, 700, SUN, sp=-3.6), T(364, 1922, 'we round up to two. tag us with a wallet.', 60, 500, CREAM, sp=-1.6)]
    return s
def ledger(day, n, best):
    s = [R(0, 0, W, H, INK), f'<g transform="rotate(-1.4 800 900)">', R(114, 104, 1400, 1640, DEEP), R(94, 80, 1400, 1640, PAPER), T(150, 262, f"{day}'s thoughts", min(170, 1280 / wide(day + "'s thoughts")), 700, INK, sp=-7), R(150, 306, 1288, 12, INK)]
    s += [T(150, 470, 'thoughts', 92, 500, INK, sp=-3), T(1438, 470, str(n), 118, 700, INK, 'end', sp=-3), R(150, 506, 1288, 4, '#d8d0bd'), T(150, 630, 'cost', 92, 500, INK, sp=-3), T(1438, 630, f'{n*2}¢', 118, 700, '#c92c12', 'end', sp=-3), R(150, 666, 1288, 12, INK), T(150, 784, 'our favorites', 62, 700, '#7d7663', sp=-1.8)]
    y = 784
    for t, w in best:
        z, L = fitl(t, 104, 1270, 2, 1.0, 230); y += 40
        for l in L: y += z * .98; s.append(T(150, y, l, z, 700, INK, sp=-z * .042))
        y += 78; s += [T(150, y, w, 50, 500, '#7d7663', sp=-1.2)]; y += 24; s += [R(150, y, 1288, 4, '#d8d0bd')]
    s += [f'<g transform="rotate(-10 1190 1560)"><rect x="946" y="1482" width="488" height="164" fill="none" stroke="{RED}" stroke-width="14"/>{T(1192, 1606, "worth it", 126, 700, RED, "middle", sp=-5)}</g>', '</g>']
    return s + [T(56, 1908, "tomorrow's question is at noon.", 92, 700, SUN, sp=-3.6), T(58, 1966, 'officenoun.xyz', 46, 500, CREAM, sp=-1)]
Q = {
 'gas': ('what do you always buy at the gas station?', [('chips', 'red', 'black'), ('pop', 'computerblue', 'red'), ('hotdog', 'green', 'black'), ('bubblegum', 'purple', 'black'), ('doughnut', 'gold', 'blue'), ('icepop-b', 'teal', 'black')], CORAL),
 'free': ('what should be free?', [('road', 'computerblue', 'black'), ('toothbrush-fresh', 'red', 'black'), ('outlet', 'green', 'red'), ('house', 'purple', 'black'), ('cordlessphone', 'gold', 'blue'), ('toiletpaper-full', 'teal', 'black')], SKY),
 'home': ("what sound means you're home?", [('dog', 'red', 'black'), ('microwave', 'computerblue', 'red'), ('lock', 'gold', 'black'), ('washingmachine', 'purple', 'black'), ('cat', 'green', 'blue'), ('fan', 'teal', 'black')], VIO),
}
def save(s, out): shoot([(svg(''.join(s), W, H), W, H, '/tmp/pk.png')]); Image.open('/tmp/pk.png').convert('RGB').quantize(240, dither=0).save(out)
if __name__ == '__main__':
    k, out = sys.argv[1:3]
    if k == 'two': save(two_cents(), out)
    elif k == 'address': save(address(), out)
    elif k == 'machine': save(machine(), out)
    elif k == 'reply': save(reply(*sys.argv[3:5], sys.argv[5], '', *(sys.argv[6:8])), out)   # words, who, whose noun, number, color
    elif k == 'ledger': save(ledger('wednesday', 23, [('parking at the hospital.', 'the front desk'), ('the second half of the sandwich.', 'the fish')]), out)
    else: save(question(*Q[k][:2], Q[k][2], 1), out)
