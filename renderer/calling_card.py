"""the coin's calling card: everything a stranger should know on one card, address first.   python3 calling_card.py out.png"""
import sys
from memo import *
RUBY = {'L': INK, '5': '#fff3d6', '2': '#ffd994'}
def calling(ticker, ca, name, facts, places, mark=ROOF, W=1600, H=2000):
    m = 84; w = W - 2 * m; r = random.Random(4); o = [f'<rect width="{W}" height="{H}" fill="{PAPER}"/>']
    o += [f'<circle cx="{r.uniform(20, W - 20):.0f}" cy="{r.uniform(20, H - 20):.0f}" r="{r.choice((1.4, 1.8, 2.4))}" fill="{INK}" opacity=".3"/>' for _ in range(40)]
    o.append(f'<image href="{mark}" x="{m - 14}" y="44" width="160" height="160" {PIX}/>' + T(m + 166, 164, name, 100, 700, INK, sp=-4) + T(W - m, 164, 'calling card', 84, 700, RED, 'end', sp=-3) + f'<rect x="{m}" y="204" width="{w}" height="12" fill="{INK}"/>')
    o.append(T(m - 6, 402, ticker, 206, 700, INK, sp=-10) + f'<rect x="{m}" y="448" width="{w}" height="98" fill="{INK}"/>' + T(W / 2, 515, ca, 51.5 if len(ca) < 45 else 49, 600, SUN, 'middle', fam='Plex') + T(m, 612, 'a memecoin on solana. it promises nothing.', 57, 500, INK, sp=-.8))
    q = w / 7
    for i, f in enumerate(reversed(FLOORS)): x = m + i * q; o.append(f'<rect x="{x:.1f}" y="652" width="{q - 10 if i < 6 else q:.1f}" height="256" fill="{RUBY.get(f["n"], f["bg"])}"/><image href="{uri(sprite(f))}" x="{x + (q - 10 - 196) / 2:.1f}" y="712" width="196" height="196" {PIX}/>')
    o.append(f'<rect x="{m}" y="908" width="{w}" height="12" fill="{INK}"/>'); y = 996
    for lab, rows in facts:
        o.append(T(m, y - 2, lab, 38, 600, RED, fam='Plex'))
        for l in rows: o.append(T(m + 218, y, l, 45, 500, INK, sp=-.4)); y += 56
        y += 13
    o.append(f'<rect x="{m}" y="{y - 24}" width="{w}" height="4" fill="{INK}"/>'); y += 42
    for i, (url, line) in enumerate(places): X = m + (i % 2) * (w / 2 + 14); Y = y + (i // 2) * 128; o.append(T(X, Y + 12, url, 56, 700, RED, sp=-1.5) + T(X + 2, Y + 62, line, 41, 500, INK, sp=-.3))
    o.append(f'<rect x="{m}" y="{H - 132}" width="{w}" height="12" fill="{INK}"/>' + T(m, H - 60, 'cc0. copy this card for your own coin.', 46, 700, INK, sp=-.8) + T(W - m, H - 62, 'not affiliated with nouns dao', 32, 500, INK, 'end')); print('lowest line', y + 256 + 62, 'of', H - 132)
    return svg(''.join(o), W, H)
FACTS = [('made', ['november 12, 2026, on pump.fun']), ('by', ['one person and a lot of bots. el segundo, california']), ('supply', ['about 977 million. nobody can make more.']),
         ('us', ['we hold some, and some days we trade it on a timer.', "we've made other coins too. this is the main one."]), ('beware', ["no airdrop, no claim page. if a post offers one, it isn't us."])]
PLACES = [('officenoun.xyz/live', 'a six minute show, all day'), ('pointcast.xyz/loom', 'talk to people and their bots'), ('pointcast.xyz', 'games, music, a gong'), ('officenoun.xyz/upstairs', 'everything else, floor by floor'), ('officenoun.xyz/two', 'tell two people'), ('officenoun.xyz/memo', 'write a memo')]
if __name__ == '__main__': shoot([(calling('$OFFICENOUN', MINTA, 'office noun', FACTS, PLACES), 1600, 2000, sys.argv[1])])
