"""a commercial for squirrels. they find most of the acorns. the rest are called a forest."""
from __main__ import *
import jing
LENGTH = LEN = 23; CAST = {'host': ('af_heart', 1.0, 'en-us', .8), 'fast': ('am_onyx', 1.4, 'en-us', .7)}
SAY = [('safe', 'host', "Do you ever put something somewhere safe,", .12), ('safe', 'host', "and never see it again?", .55), ('he', 'host', "So does he.", .7), ('oct', 'host', "He buried an acorn in October.", .45), ('oct', 'host', "He has no idea where.", .6), ('tree', 'host', "Give it forty years.", 1.5), ('end', 'host', "Squirrels. A terrible memory, and a lot of trees.", .55), ('fine', 'fast', "Not every acorn. They do find most of them. If you're bringing something, unsalted.", .3)]
LEAD, EARLY, DUCK, LOUD, NOCUT = .6, {}, .4, 1.4, ('tree',)
FUR, FUR2, TUM, GRASS, DIRT = '#c9652c', '#a64d1d', '#ffdcae', '#4fa35c', '#7a4a2b'
def acorn(x, y, z=1.):
    q = lambda v: f'{v*z:.1f}'
    return f'<g transform="translate({x} {y})">' + P(f'M{q(-26)} 0Q{q(-24)} {q(44)} 0 {q(56)}Q{q(24)} {q(44)} {q(26)} 0Z', '#d9943a') + P(f'M{q(-32)} {q(4)}Q{q(-34)} {q(-26)} 0 {q(-28)}Q{q(34)} {q(-26)} {q(32)} {q(4)}Z', '#54290f') + R(-4 * z, -42 * z, 8 * z, 18 * z, '#54290f') + '</g>'
def squirrel(x, y, z=1., hold=True):
    b = P('M250 470C330 470 380 400 360 320C345 255 285 240 285 190C285 150 330 140 345 170C400 150 390 60 310 50C220 40 170 120 190 210C200 260 225 300 215 360Z', FUR2) + P('M95 470C40 470 40 330 90 270C70 250 60 220 75 190C80 160 100 140 120 135L126 92C150 100 158 120 160 140C195 155 205 195 190 230C240 270 262 340 255 410C250 455 225 470 190 470Z', FUR) + P('M96 286C74 330 78 400 100 430C135 440 160 400 158 350C156 310 130 280 96 286Z', TUM) + O(118, 188, 11, INK) + O(122, 184, 3.6, '#fff') + O(74, 206, 9, INK) + P('M150 470C140 430 180 400 220 420C250 436 246 470 230 470Z', FUR2) + P('M60 470C58 452 90 446 120 452L122 470Z', FUR2)
    if hold: b += acorn(66, 300, 1.05) + P('M170 300C140 290 110 300 84 312C76 318 82 334 94 332C124 330 150 336 176 340Z', FUR2)
    return f'<g transform="translate({x} {y}) scale({z})">{b}</g>'
def tree(): return R(188, 330, 44, 230, '#6b4226') + P('M210 420L280 350M210 440L150 380', 'none', 'stroke="#6b4226" stroke-width="18" stroke-linecap="round"') + O(210, 180, 150, GRASS) + O(100, 250, 100, '#3f8f4d') + O(320, 250, 104, '#3f8f4d') + O(210, 270, 120, GRASS) + O(160, 130, 60, '#6fbf73') + O(290, 190, 46, '#6fbf73')
def plates(k):
    k.plate('safe', [R(0, 0, W, H, '#ff5f3f'), rays(960, 420, 1400, 18, '#ff7a5e'), Z(56, 250, 'somewhere', fit('somewhere', 200, 760), CREAM), Z(56, 450, 'safe.', 260, INK)]); k.plate('again', [Z(0, 90, 'where, though?', 96, CREAM)], 700, 120)
    k.plate('he', [R(0, 0, W, H, '#8fb4ff'), O(900, 330, 330, CREAM), R(0, 640, W, 80, GRASS), Z(56, 330, 'him', 250, INK), Z(56, 510, 'too.', 250, INK), squirrel(690, 92, 1.2)])
    k.plate('field', [R(0, 0, W, H, '#ffe2a8'), O(66, 74, 46, SUN), R(0, 460, W, 260, DIRT), R(0, 440, W, 34, GRASS)] + [O(x, y, r, '#8d5a37') for x, y, r in ((90, 560, 12), (240, 640, 9), (420, 580, 11), (640, 660, 13), (760, 540, 8), (1190, 620, 12))]); k.plate('acorn', [acorn(40, 46, 1.)], 80, 110)
    k.plate('sq', [squirrel(0, 0, .72, False)], 300, 345); k.plate('cal', [R(0, 0, 330, 300, PAPER), R(0, 0, 330, 74, RED), Z(165, 54, 'october', 58, CREAM, 'middle'), Z(165, 246, '14', 190, INK, 'middle')], 330, 300); k.plate('q', [Z(0, 170, '?', 210, RED)], 130, 220); k.plate('tree', [tree()], 440, 560)
    for n in (1, 5, 10, 20, 30, 40): k.plate(f'y{n}', [Z(0, 190, str(n), 230, INK), Z(6, 270, 'year' if n == 1 else 'years', 90, INK)], 460, 300)
    k.plate('end', [R(0, 0, W, H, SUN), rays(640, 720, 1500, 22, '#ffc84a'), R(0, 640, W, 80, GRASS), Z(640, 220, 'squirrels.', fit('squirrels.', 250, 1120), INK, 'middle')]); k.plate('sq2', [squirrel(0, 0, .8)], 320, 384); k.plate('t2', [f'<g transform="scale(.62)">{tree()}</g>'], 274, 350)
    k.plate('fine', [R(0, 0, W, H, PAPER)] + [Z(56, 150 + i * 112, t, 84, c) for i, (t, c) in enumerate((('not every acorn.', INK), ('they do find most of them.', INK), ("if you're bringing something:", INK), ('unsalted.', RED)))])
def pictures(k):
    bg = {q: k.solid(q) for q in ('safe', 'he', 'field', 'end', 'fine')}; o = {q: k.over(q) for q in ('again', 'acorn', 'sq', 'cal', 'q', 'tree', 'sq2', 't2') + tuple(f'y{n}' for n in (1, 5, 10, 20, 30, 40))}; N = cast('wallsafe', 'gold', 'none', 'square-black', 13); nut = cast('peanut', 'computerblue', 'none', 'square-black', 9)
    def draw(s, t, hop, now):
        if s == 'safe':
            im = bg[s].copy(); N.on(im, 850, 720 - 416 - (8 if int(t * 4) % 2 else 0))
            if now > k.said(s)[1][0] - .1: o['again'].on(im, 60, 520)
            return im
        if s == 'he': return bg[s].copy()
        if s in ('oct', 'tree'):
            im = bg['field'].copy(); u = now - k.at['oct']; a = k.said('oct'); lost = now > a[1][0] - .1
            if s == 'oct':
                v = ease(clip((u - .8) / 1.1)); y = 330 + 240 * v; o['acorn'].on(im, 930, y)
                o['cal'].on(im, 320, 60) if not lost else None; o['sq'].on(im, (690 if not lost else 120 + 60 * (int(u * 1.6) % 2)), 112)
                if lost: [o['q'].on(im, 420 + i * 120, 150 - 40 * (i % 2) + (10 if (int(u * 4) + i) % 2 else 0)) for i in range(2)]
            else:
                a = k.said('tree')[0][0] - k.at['tree']; v = ease(clip((t - a) / 2.3)); n = (1, 5, 10, 20, 30, 40)[min(5, int(v * 5.99))]; z = .06 + .73 * v; q = o['tree'].sized(440 * z, 560 * z)
                if v < .12: o['acorn'].on(im, 930, 570)
                if v > .02: q.on(im, 970 - 210 * z, 452 - q.h)
                o['sq'].on(im, 120, 112); o[f'y{n}'].on(im, 440, 100)
            return im
        if s == 'end':
            im = bg[s].copy(); [o['t2'].on(im, x, 640 - 345) for x in (20, 250, 770, 1000)]; o['sq2'].on(im, 490, 640 - 374 - (8 if hop else 0)); return im
        im = bg['fine'].copy(); nut.on(im, 960, 720 - 288); return im
    return draw
def music(k, g):
    jing.band(g, .1, LEN - 1.9, 132, ((55, 59, 62, 67), (52, 55, 59, 64), (48, 55, 60, 64), (50, 54, 57, 60)), (79, 83, 86, 0, 83, 0, 79, 0, 76, 79, 83, 0, 79, 0, 76, 0, 84, 0, 83, 81, 79, 0, 76, 0, 78, 81, 84, 0, 81, 0, 78, 0), hush=((k.said('oct')[1][0], k.said('tree')[0][0]),)); jing.tada(g, LEN - 1.8, (55, 62, 67, 71, 74)); a = k.said('tree')[0][0]; [g.bell(a + .15 + i * .4, 67 + i * 3, .05, .8, (-.3, .3)[i % 2]) for i in range(6)]
