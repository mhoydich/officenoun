"""a commercial for low tide. the biggest tides of the year: low at 3:07 pm, minus 1.8 feet, el porto, december 23 2026 (weather service)."""
from __main__ import *
import jing
LENGTH = LEN = 24; CAST = {'host': ('af_heart', 1.0, 'en-us', .8), 'fast': ('am_onyx', 1.4, 'en-us', .7)}
SAY = [('new', 'host', "Introducing, less ocean.", .7), ('low', 'host', "This afternoon, at three oh seven, the Pacific goes out further than it usually bothers to.", .45), ('low', 'host', "One point eight feet lower than low.", .7), ('more', 'host', "That's more beach, at no extra cost.", .8), ('end', 'host', "The beach. It's right where you left it.", .5), ('fine', 'fast', "Offer ends when it comes back. Don't turn your back on it. The ocean isn't affiliated with the moon. Actually, it is.", .3)]
LEAD, EARLY, DUCK, LOUD, NOCUT = .6, {}, .4, 1.4, ('more',)
SEA, SEA2, SAND, WET = '#3d7fe0', '#2f66bd', '#ffd98f', '#e9bd6c'
def plates(k):
    k.plate('new', [R(0, 0, W, H, '#ff5f3f'), rays(640, 760, 1500, 20, '#ff7a5e'), Z(56, 330, 'less', 300, CREAM), Z(56, 590, 'ocean.', fit('ocean.', 300, 740), CREAM)]); k.plate('star', [P('M' + 'L'.join(f'{130+(128 if i%2==0 else 98)*math.sin(i*math.pi/14):.0f} {130-(128 if i%2==0 else 98)*math.cos(i*math.pi/14):.0f}' for i in range(28)) + 'Z', SUN), Z(130, 158, 'new', 92, INK, 'middle')], 260, 260)
    k.plate('sky', [R(0, 0, W, H, '#bfe0ff'), O(120, 130, 78, SUN)]); k.plate('sea', [P('M0 40' + ''.join('q45 -44 90 0t90 0' for _ in range(9)) + 'V640H0Z', SEA), P('M0 140' + ''.join('q45 -34 90 0t90 0' for _ in range(9)) + 'V640H0Z', SEA2)], 1620, 640)
    k.plate('sand', [P(f'M0 {H}V640Q360 640 700 560T{W} 330V{H}Z', SAND), P(f'M0 {H}V640Q360 640 700 560T900 486Q620 640 0 690Z', WET), P('M430 632l10 -26 10 26 27 2 -21 16 8 26 -24 -14 -24 14 8 -26 -21 -16z', '#ff5f3f'), P('M590 612q22 -28 52 -10l26 14q10 8 -4 12h-66q-14 0 -8 -16z', '#13204d')])
    k.plate('pole', [R(40, 0, 20, 560, CREAM)] + [R(40, i * 56, 20, 28, RED) for i in range(10)], 100, 560); k.plate('t1', [Z(0, 150, '3:07', 190, INK), Z(6, 232, 'this afternoon', 70, INK)], 620, 260); k.plate('t2', [Z(0, 150, '1.8 feet', 170, RED), Z(6, 232, 'lower than low', 70, INK)], 720, 260); k.plate('t3', [Z(0, 130, 'more beach.', fit('more beach.', 156, 860), INK), Z(6, 246, '$0.00', 104, RED)], 960, 300)
    k.plate('end', [R(0, 0, W, H, SUN), arcs(640, 720, 560, 92, ('#ff9a3c', '#ff7a45', '#ff5f3f', RED)), Z(640, 200, 'the beach.', 210, INK, 'middle'), R(0, 600, W, 120, SAND)]); k.plate('fine', [R(0, 0, W, H, PAPER)] + [Z(56, 130 + i * 104, t, 80, c) for i, (t, c) in enumerate((('offer ends when it comes back.', INK), ("don't turn your back on it.", INK), ('the ocean is not affiliated', INK), ('with the moon.', INK)))]); k.plate('fine2', [Z(0, 90, 'actually, it is.', 104, RED)], 900, 130)
def pictures(k):
    bg = {q: k.solid(q) for q in ('new', 'sky', 'end', 'fine')}; o = {q: k.over(q) for q in ('star', 'sea', 'sand', 'pole', 't1', 't2', 't3', 'fine2')}; crab = cast('crab', 'computerblue', 'none', 'square-black', 9); trio = [cast(h, b, 'none', 'square-' + g, 9) for h, b, g in (('sand-castle', 'red', 'black'), ('wave', 'gold', 'red'), ('crab', 'computerblue', 'black'))]; moon = cast('moon', 'purple', 'none', 'square-black', 9)
    def shore(im, v, now): o['sea'].on(im, -170 + 60 * math.sin(now * .9), 250 + 330 * v + 7 * math.sin(now * 1.7)); o['pole'].on(im, 250, 170); o['sand'].on(im, 0, 0)
    def draw(s, t, hop, now):
        if s == 'new': im = bg[s].copy(); o['star'].on(im, 900 + 8 * math.sin(t * 5), 60); trio[1].on(im, 830, 720 - 288 + (0 if int(t * 4) % 2 else -8)); return im
        if s in ('low', 'more'):
            im = bg['sky'].copy(); u = now - k.at['low']; b = k.said('low')[1][0] - k.at['low']; shore(im, ease(clip((u - 1.2) / 6.4)), now); crab.on(im, 930, 414 - 288 + 30)
            if s == 'low': o['t1' if u < b - .1 else 't2'].on(im, 400, 14)
            else: o['t3'].on(im, 350, 6)
            return im
        if s == 'end': im = bg[s].copy(); [q.on(im, 170 + i * 330, 640 - 288 - (12 if (int(t * 3) + i) % 2 else 0)) for i, q in enumerate(trio)]; return im
        im = bg[s].copy(); a = k.said(s)[0]; f = clip((now - a[0]) / (a[1] - a[0])); moon.on(im, 960, 720 - 288)
        if f > .83: o['fine2'].on(im, 56, 556)
        return im
    return draw
def music(k, g):
    jing.band(g, .1, LEN - 1.9, 108, ((53, 57, 60, 64), (55, 58, 62, 65), (48, 55, 58, 64), (53, 57, 60, 65)), (77, 0, 81, 84, 0, 81, 0, 77, 79, 0, 82, 86, 0, 82, 0, 79, 76, 0, 79, 84, 0, 82, 0, 79, 77, 81, 0, 84, 0, 0, 0, 0)); jing.tada(g, LEN - 1.8, (53, 60, 65, 69, 72)); [g.hiss(q, 3.2, 9, .05, (-.4, .4)[i % 2]) for i, q in enumerate(np.arange(1, LEN - 4, 3.6))]
