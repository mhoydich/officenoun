"""the ad's finished: twelve hours, counted.   python3 prize.py out.png view.json
view.json is what `node scripts/swing.mjs` prints, as JSON (see /tmp/wk/swing/after.sh). every number on the poster comes from it."""
import re, sys, json, re
OUT, V = sys.argv[1], json.load(open(sys.argv[2])); sys.argv = ['x']
from striker import *
num = lambda s: float(re.sub(r'[^0-9.]', '', s) or 0); earned, extra = num(V['earned']) * (-1 if '-' in V['earned'] or '−' in V['earned'] else 1), V['extraSix'] if V['useSix'] else V['extraHour']; paid = earned >= 99; drop = re.sub(r'([\d.]+)%', lambda m: (f'{float(m[1]):.0f}%' if float(m[1]) >= 1 else f'{float(m[1]):.1f}%'), V['price'])
def poster():
    o = [R(0, 0, W2, H2, PAP), f'<rect x="38" y="38" width="{W2-76}" height="{H2-76}" fill="none" stroke="{RED2}" stroke-width="16"/>', f'<rect x="64" y="64" width="{W2-128}" height="{H2-128}" fill="none" stroke="{BLU}" stroke-width="5"/>']
    o += [t(800, 158, 'THE COIN BOUGHT ITS OWN AD', 62, 'Oswald', RED2, sp=9)]
    a, b = ('the ad paid', 'for itself.') if paid else ('the ad didn’t', 'pay for itself.')
    o += [t(800, 360, a, fit(a, 'Ultra', 1330, 200), 'Ultra', BLU), t(800, 556, b, fit(b, 'Ultra', 1330, 200), 'Ultra', BLU)]
    flat = bool(re.match(r'0(\.\d+)?% ', drop)); low = 'lower' in drop; c = 'the price ended where it started.' if flat else ('the price went down anyway.' if paid else 'and the price went down.') if low else 'the price went up, too.' if paid else 'the price went up, though.'
    o += [t(800, 676, c, fit(c, 'Alfa Slab One', 1330, 84), 'Alfa Slab One', RED2), R(110, 730, 1380, 8, RED2), R(110, 746, 1380, 3, BLU)]
    rows = [('what the ad cost', '$99', BLU), ('extra trading it needed to earn that back', '$11,000', BLU), ('extra trading it got, in twelve hours', extra, RED2), ('what that earned back, about', f'${earned:,.0f}', RED2), ('the price, twelve hours later', drop, BLU)]
    for i, (l, v, col) in enumerate(rows):
        y = 846 + i * 118; o += [t(112, y, l, 54, 'Oswald', BLU, 'start', sp=.4), t(1488, y + 10, v, min(92, fit(v, 'Alfa Slab One', 470, 92)), 'Alfa Slab One', col, 'end')]
        x0, x1 = 112 + wid(l, 'Oswald') * 54 + len(l) * .4 + 26, 1488 - wid(v, 'Alfa Slab One') * min(92, fit(v, 'Alfa Slab One', 470, 92)) - 26
        if x1 - x0 > 40: o.append(f'<path d="M{x0:.0f} {y}H{x1:.0f}" stroke="{BLU}" stroke-width="6" stroke-dasharray="1 16" stroke-linecap="round"/>')
    # the prize shelf: a bear, first prize, and the machine's operator
    o += [R(110, 1636, 1380, 26, '#a86f34'), R(110, 1662, 1380, 9, BLU)]; z = 9
    def ros(x, y, r=54): return ''.join(f'<path d="M{x} {y}l-20 104l20 -18l20 18z" fill="{RED2}" stroke="{BLU}" stroke-width="5" transform="rotate({a} {x} {y})"/>' for a in (-14, 14)) + ''.join(f'<circle cx="{x + r * .86 * math.cos(k * math.pi / 7):.1f}" cy="{y + r * .86 * math.sin(k * math.pi / 7):.1f}" r="15" fill="{RED2}"/>' for k in range(14)) + f'<circle cx="{x}" cy="{y}" r="{r}" fill="{RED2}"/><circle cx="{x}" cy="{y}" r="{r * .7}" fill="{PAP}" stroke="{BLU}" stroke-width="5"/>' + t(x, y + 16, '1st' if paid else '2nd', 42, 'Alfa Slab One', BLU)
    o += [im('bear', 'gold', 'black', 560 - 16 * z, 1636 - 32 * z, z), ros(330, 1494, 60), im('fax-machine', 'computerblue', 'red', 1120 - 16 * z, 1636 - 32 * z, z)]
    say = ['the prize was', 'a bear.'] if paid else ['second prize', 'was also a bear.']
    o += [t(838, 1518, say[0], 48, 'Oswald', BLU, sp=.4), t(838, 1578, say[1], 48, 'Oswald', BLU, sp=.4)]
    o += [t(800, 1738, 'counted the strict way, against the six hours before it. 51 other ads like this one,', 35, 'Jost', BLU, w=500), t(800, 1784, 'on 22 coins, did nothing we could measure. every number: officenoun.xyz/swing', 35, 'Jost', BLU, w=500)]
    o += [t(800, 1850, 'office noun, on solana: 8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu', 35, 'Jost', BLU, w=700, sp=-.3)]
    o += [t(112, 1914, 'we made it, we hold it, some of the trades are ours. it promises nothing.', 30, 'Jost', RED2, 'start', w=700, sp=-.4), t(1488, 1914, '@officenoun', 40, 'Jost', RED2, 'end', w=700, sp=-.6)]
    return svg(''.join(o), W2, H2)
shoot([(poster(), W2, H2, '/tmp/crt/prize.png')]); pull('/tmp/crt/prize.png', OUT); print(OUT, {'paid': paid, 'earned': earned, 'extra': extra, 'price': drop})
