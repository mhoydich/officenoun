"""leave your wallet at the door: two coats, and what's in the pockets on the way out.   python3 thedoor.py out.png"""
import sys, math
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from special import *
from badge import sig
W, H = 1600, 2000
cow = lambda x, y, z: f'<image href="{N("cow", "body-magenta", "none", "square-yellow-orange-multi")}" x="{x:.1f}" y="{y:.1f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>'
def coat(cx, y, c, dark, lab, labc):
    """a coat on a hanger. y is where the hook meets the rail"""
    s = [f'<path d="M{cx} {y+72}v-34c26 -4 34 -40 6 -52c-24 -8 -40 12 -34 30" fill="none" stroke="{INK}" stroke-width="13" stroke-linecap="round"/>']
    t, b = y + 70, y + 830
    s += [f'<path d="M{cx-290} {t+120}L{cx-376} {t+600}h118L{cx-214} {t+250}Z" fill="{dark}"/><path d="M{cx+290} {t+120}L{cx+376} {t+600}h-118L{cx+214} {t+250}Z" fill="{dark}"/>']
    s += [f'<path d="M{cx-84} {t}L{cx-300} {t+96}L{cx-256} {t+240}L{cx-286} {b}H{cx+286}L{cx+256} {t+240}L{cx+300} {t+96}L{cx+84} {t}Z" fill="{c}"/>']
    s += [f'<path d="M{cx-84} {t}L{cx} {t+206}L{cx+84} {t}Z" fill="{CREAM}"/>', f'<path d="M{cx-84} {t}L{cx-150} {t+72}L{cx-104} {t+104}L{cx-126} {t+134}L{cx} {t+262}V{t+206}Z" fill="{dark}"/><path d="M{cx+84} {t}L{cx+150} {t+72}L{cx+104} {t+104}L{cx+126} {t+134}L{cx} {t+262}V{t+206}Z" fill="{dark}"/>']
    s += [f'<g transform="rotate(8 {cx+214} {t+150})"><path d="M{cx+190} {t+92}L{cx+214} {t+150}" stroke="{INK}" stroke-width="5"/><rect x="{cx+118}" y="{t+148}" width="212" height="86" rx="12" fill="{labc}"/><circle cx="{cx+214}" cy="{t+162}" r="8" fill="{INK}"/>{T(cx+224, t+216, lab, 58, 700, INK, "middle", sp=-2)}</g>']
    return ''.join(s), t
def pocket(x, y, w, h, fill): return rr(x - 12, y - 12, w + 24, h + 24, 40, INK) + rr(x, y, w, h, 30, fill)
def scene():
    s = [R(0, 0, W, H, '#ff9fb0'), T(54, 214, 'leave your wallet', 212, 700, INK, sp=-10), T(54, 410, 'at the door.', 204, 700, '#c92c12', sp=-10)]
    s += [T(1540, 342, 'just the address.', 54, 700, INK, 'end', sp=-1.8), T(1540, 408, 'you keep the wallet.', 54, 500, INK, 'end', sp=-1.8)]
    s += [R(0, 486, W, 20, INK)]
    a, t = coat(410, 506, '#33488f', '#22336f', 'solana', SUN); b, _ = coat(1190, 506, '#ffb81f', '#e09400', 'tezos', '#79d3bd'); s += [a, b]
    # the solana pocket
    px, py, pw, ph = 164, 846, 492, 446; s += [pocket(px, py, pw, ph, '#79d3bd'), R(px + 252, py, 6, 236, INK), R(px, py + 236, pw, 6, INK), R(px + 330, py + 236, 6, ph - 236, INK)]
    s += [f'<rect x="{px+258}" y="{py}" width="{pw-258}" height="236" fill="#0b1533"/><path d="M{px+pw-34} {py}h34v34z" fill="{INK}"/>']
    z = 6.7; s += [im('fax-machine', 'computerblue', 'red', px + 126 - 16 * z, py + 236 - 32 * z, z)]; z = 5.9; s += [im('moon', 'gold', 'black', px + 372 - 16 * z, py + 236 - 32 * z, z)]
    n = 0; z = 1.28
    for r in range(5):
        for c in range(10): s += [cow(px + 10 + c * 31.6, py + 246 + r * 40.3, z)]; n += 1
    s += [penny(px + 412, py + 292, 44, 'brain', 'ONE CENT', 'OFFICE NOUN', '2026', -10, shadow=False), penny(px + 412, py + 392, 44, 'queencrown', 'ONE CENT', 'NOUNS MONEY', '2026', 9, shadow=False)]
    # the tezos pocket: pictures
    qx = 944; s += [pocket(qx, py, pw, ph, CREAM)]
    F = [('calculator', 'rust', 'blue', '#8fb4ff'), ('stapler', 'teal', 'black', '#ff9fb0'), ('mug', 'red', 'honey', '#79d3bd'), ('whale-alive', 'purple', 'red', '#ffd67a'), ('fir', 'gold', 'teal', '#b79bff'), ('owl', 'green', 'magenta', '#ff5f3f')]
    for i, (h, b_, g, bg) in enumerate(F):
        x = qx + 24 + (i % 3) * 150; y = py + 22 + (i // 3) * 206; s += [R(x - 5, y - 5, 146, 196, INK), R(x + 5, y + 5, 126, 176, bg), im(h, b_, g, x + 68 - 16 * 3.8, y + 181 - 32 * 3.8, 3.8)]
    # what you get
    y = 1448; L = ['one office noun', 'one team moon', 'a hundred cows', 'two cents in dollars', 'two cents in sol']; M = ['one whole noun, sent to you', 'a hundred el segundos', '80 more nouns, free to take']
    s += [T(64, y + i * 68, v, 62, 700, INK, sp=-2.4) for i, v in enumerate(L)] + [T(844, y + i * 68, v, 58, 700, INK, sp=-2.4) for i, v in enumerate(M)]
    s += [T(844, y + 3 * 68 + 6, 'no wallet yet? two minutes:', 48, 500, INK, sp=-1.4), T(844, y + 4 * 68, 'officenoun.xyz/wallet', 48, 700, INK, sp=-1.4)]
    s += [T(512, y + 2 * 68, 'fifty a pocket', 44, 500, INK, sp=-1.2)]
    s += [R(0, 1786, W, 214, INK), T(60, 1880, 'check your pockets on the way out.', 82, 700, SUN, sp=-3.2), T(60, 1956, 'free, one each. officenoun.xyz/special', 50, 500, CREAM, sp=-1.4), sig(1540, 1956, CREAM, 50)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/td.png')]); Image.open('/tmp/td.png').convert('RGB').quantize(255, dither=0).save(sys.argv[1])
