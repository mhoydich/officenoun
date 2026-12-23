"""a commercial for 1931. everything from that year joins the public domain in the us on january 1, 2027 (duke's list). words only: nothing from 1931 is drawn here, it isn't ours yet."""
from __main__ import *
import jing
LENGTH = LEN = 24; CAST = {'host': ('af_heart', 1.0, 'en-us', .8), 'fast': ('am_onyx', 1.4, 'en-us', .7)}
SAY = [('year', 'host', "Nineteen thirty one.", .55), ('gate', 'host', "In nine days, it belongs to everybody.", .5), ('list', 'host', "Dracula.", .2), ('list', 'host', "Frankenstein.", .2), ('list', 'host', "City Lights.", .2), ('list', 'host', "As Time Goes By.", .5), ('how', 'host', "There's no sign up. You just wait ninety five years.", .45), ('how', 'host', "That part's done.", .55), ('fine', 'fast', "In the United States. The movies and the tune, not every remake of them. Happy new year.", .3)]
LEAD, EARLY, DUCK, LOUD, NOCUT = .5, {}, .4, 1.4, ()
NAMES = (('dracula', SUN, INK), ('frankenstein', MINT, INK), ('city lights', '#ff9fb0', INK), ('as time goes by', CREAM, RED))
def plates(k):
    k.plate('year', [R(0, 0, W, H, RED), rays(640, 360, 1300, 24, '#d63a20'), Z(640, 530, '1931', 560, CREAM, 'middle')])
    k.plate('gate', [R(0, 0, W, H, '#33488f'), R(250, 40, 780, 680, '#24376f'), O(640, 60, 14, CREAM), P('M640 60L380 230M640 60L900 230', 'none', f'stroke="{CREAM}" stroke-width="8"')]); k.plate('shut', [R(0, 0, 640, 330, RED), R(16, 16, 608, 298, 'none') , Z(320, 215, 'closed', 170, CREAM, 'middle')], 640, 330); k.plate('open', [R(0, 0, 640, 330, MINT), Z(320, 170, 'open', 180, INK, 'middle'), Z(320, 268, 'january 1', 88, INK, 'middle')], 640, 330)
    k.plate('list', [R(0, 0, W, H, INK), rays(1100, 500, 1300, 18, '#1b2a63')]); [k.plate(f'n{i}', [R(0, 0, 820, 138, b), O(0, 69, 20, INK), O(820, 69, 20, INK), Z(56, 98, t, fit(t, 100, 700), c)], 820, 138) for i, (t, b, c) in enumerate(NAMES)]
    k.plate('how', [R(0, 0, W, H, SUN), Z(640, 300, '95 years', 260, INK, 'middle'), R(120, 420, 1040, 110, CREAM), R(120, 420, 1040, 110, 'none')]); k.plate('bar', [R(0, 0, 1016, 86, RED)], 1016, 86); k.plate('ok', [Z(0, 100, "that part's done.", 110, INK)], 900, 140)
    k.plate('fine', [R(0, 0, W, H, PAPER)] + [Z(56, 150 + i * 112, t, 84, c) for i, (t, c) in enumerate((('in the united states.', INK), ('the movies and the tune,', INK), ('not every remake of them.', INK), ('happy new year.', RED)))])
def pictures(k):
    bg = {q: k.solid(q) for q in ('year', 'gate', 'list', 'how', 'fine')}; o = {q: k.over(q) for q in ('shut', 'open', 'bar', 'ok', 'n0', 'n1', 'n2', 'n3')}; F = cast('film-35mm', 'red', 'none', 'square-black', 11); B = cast('hair', 'computerblue', 'none', 'square-black', 9) if 'head-hair' in PART['heads'] else cast('owl', 'computerblue', 'none', 'square-black', 9)
    def draw(s, t, hop, now):
        im = bg[s].copy()
        if s == 'gate': u = clip((t - .9) / .5); c = abs(math.cos(math.pi * u)); q = (o['shut'] if u < .5 else o['open']).sized(max(2, 640 * c), 330); q.on(im, 640 - q.w / 2, 228 + 5 * math.sin(t * 5))
        if s == 'list': [o[f'n{i}'].on(im, 60 - 900 * (1 - back(clip((now - q[0] + .08) / .28))), 40 + i * 164) for i, q in enumerate(k.said(s)) if now > q[0] - .08]; F.on(im, 915, 720 - 352 - (9 if int(t * 5) % 2 else 0))
        if s == 'how':
            a, b = k.said(s); v = ease(clip((now - a[0]) / (a[1] - a[0]))); w = max(2, int(1016 * v)); im[432:518, 132:132 + w] = bgr(RED)
            if now > b[0] - .1: o['ok'].on(im, 210, 556)
        if s == 'fine': B.on(im, 960, 720 - 288)
        return im
    return draw
def music(k, g):
    jing.band(g, .1, LEN - 1.9, 116, ((57, 60, 64, 67), (62, 65, 69, 72), (55, 59, 62, 65), (60, 64, 67, 71)), (76, 0, 79, 0, 84, 83, 79, 0, 77, 0, 81, 0, 86, 84, 81, 0, 74, 0, 77, 0, 83, 81, 77, 0, 79, 0, 76, 0, 72, 74, 76, 0)); jing.tada(g, LEN - 1.8)
