"""a commercial for the moon. up at 4:29, full at 5:28, december 23 2026, los angeles. no coin near it."""
from __main__ import *
import jing
LENGTH = LEN = 21; CAST = {'host': ('af_heart', .96, 'en-us', .8), 'fast': ('am_onyx', 1.4, 'en-us', .7)}
SAY = [('moon', 'host', "The moon.", .7), ('seen', 'host', "You've seen it.", .45), ('look', 'host', "But have you looked at it?", .7), ('up', 'host', "Tonight it's up at four twenty nine, and full at five twenty eight.", .55), ('no', 'host', "There's no app.", .4), ('no', 'host', "There's no line.", .4), ('seats', 'host', "It seats eight billion.", .6), ('fine', 'fast', "The moon may be behind something. It's still there. Please don't try to own it.", .3)]
LEAD, EARLY, DUCK, LOUD, NOCUT = .8, {}, .35, 1.5, ('seen', 'look')
SEAS = ((-.32, -.30, .20), (.12, -.38, .15), (.36, -.12, .13), (.30, .12, .12), (-.42, .10, .22), (-.10, .02, .10), (.05, .34, .09), (-.18, .52, .06), (.46, .34, .05))
disc = lambda x, y, r, c='#fff4d6', d='#ecdcb4': O(x, y, r, c) + ''.join(O(x + a * r, y + b * r, q * r, d) for a, b, q in SEAS)
star = lambda x, y, r, c=CREAM: P(f'M{x} {y-r}Q{x} {y} {x+r} {y}Q{x} {y} {x} {y+r}Q{x} {y} {x-r} {y}Q{x} {y} {x} {y-r}Z', c)
SKYS = ((90, 90, 16), (240, 210, 10), (430, 80, 12), (560, 300, 9), (160, 420, 12), (400, 520, 10), (1190, 80, 14), (1120, 260, 10), (1220, 470, 12), (720, 60, 9), (980, 640, 10), (60, 640, 9), (620, 610, 12))
def plates(k):
    k.plate('sky', [R(0, 0, W, H, DEEP)] + [star(x, y, r, '#8fb4ff') for x, y, r in SKYS]); k.plate('disc', [disc(330, 330, 330)], 660, 660); k.plate('t1', [Z(0, 190, 'the', 170, CREAM), Z(0, 370, 'moon.', fit('moon.', 240, 500), SUN)], 760, 440)
    k.plate('t2', [Z(0, 190, "you've", 150, CREAM), Z(0, 340, 'seen it.', fit('seen it.', 190, 500), CREAM)], 700, 400); k.plate('look', [disc(640, 400, 780)])
    k.plate('up', [R(0, 0, W, H, '#1c2f66'), P(f'M0 560H{W}V720H0Z', '#0b1533')] + [star(x, y, r, '#8fb4ff') for x, y, r in SKYS if y < 420] + [P('M0 560' + ''.join(f'L{x} {y}' for x, y in ((90, 520), (150, 520), (150, 470), (210, 470), (210, 540), (300, 540), (300, 500), (420, 500), (420, 548), (1280, 548))) + 'V720H0Z', '#0b1533')])
    k.plate('u1', [Z(0, 130, '4:29', 170, SUN), Z(6, 206, "it's up", 68, CREAM)], 460, 230); k.plate('u2', [Z(0, 130, '5:28', 170, SUN), Z(6, 206, "it's full", 68, CREAM)], 460, 230); k.plate('small', [disc(110, 110, 110)], 220, 220)
    k.plate('no', [R(0, 0, W, H, CREAM)]); k.plate('n1', [Z(0, 210, 'no app.', 240, INK)], 1000, 270); k.plate('n2', [Z(0, 210, 'no line.', 240, RED)], 1000, 270)
    k.plate('seats', [R(0, 0, W, H, '#33488f'), Z(640, 210, 'seats', 150, CREAM, 'middle'), Z(640, 400, '8,000,000,000', fit('8,000,000,000', 230, 1160), SUN, 'middle')])
    k.plate('fine', [R(0, 0, W, H, PAPER)] + [Z(56, 150 + i * 112, t, 84, c) for i, (t, c) in enumerate((('the moon may be', INK), ('behind something.', INK), ("it's still there.", INK), ("please don't try to own it.", RED)))])
def pictures(k):
    bg = {q: k.solid(q) for q in ('sky', 'up', 'no', 'seats', 'fine')}; o = {q: k.over(q) for q in ('disc', 't1', 't2', 'look', 'u1', 'u2', 'small', 'n1', 'n2')}; M = cast('moon', 'purple', 'none', 'square-black', 9); row = [cast(h, b, 'none', 'square-' + g, 6) for h, b, g in (('whale', 'red', 'black'), ('cat', 'gold', 'black'), ('mug', 'computerblue', 'red'), ('frog', 'purple', 'black'), ('taxi', 'computerblue', 'black'), ('bonsai', 'red', 'black'), ('owl', 'gold', 'red'))]
    def draw(s, t, hop, now):
        if s in ('moon', 'seen'):
            im = bg['sky'].copy(); u = ease(clip(now / 1.6)); o['disc'].on(im, 590, 40 + 700 * (1 - u))
            (o['t1'] if s == 'moon' else o['t2']).on(im, 56, 150, 256 * clip(t / .25)); return im
        if s == 'look': u = 1 + .02 * t; im = bg['sky'].copy(); im[:] = bgr('#fff4d6'); o['look'].on(im, 0, 0); return im
        if s == 'up':
            im = bg['up'].copy(); a, b = k.said('up')[0]; c = a + (b - a) * .56; v = ease(clip((now - k.at['up'] - .3) / (b - k.at['up'] - .2))); o['small'].on(im, 200 + 330 * v, 470 - 410 * v)
            low = bg['up'][460:]; town = (low == np.array(bgr(DEEP))).all(2); im[460:][town] = low[town]
            o['u1'].on(im, 850, 40)
            if now > c: o['u2'].on(im, 850, 290)
            return im
        if s == 'no':
            im = bg['no'].copy(); q = k.said('no'); o['n1'].on(im, 56, 60)
            if now > q[1][0] - .1: o['n2'].on(im, 56, 330)
            M.on(im, 960, 720 - 288); return im
        if s == 'seats': im = bg['seats'].copy(); [q.on(im, -20 + i * 188, 720 - 192 - (12 if (int(t * 4) + i) % 2 else 0)) for i, q in enumerate(row)]; return im
        im = bg['fine'].copy(); M.on(im, 960, 720 - 288); return im
    return draw
def music(k, g):
    jing.band(g, .1, LEN - 1.9, 84, ((57, 60, 64, 67), (53, 57, 60, 64), (50, 57, 60, 65), (55, 59, 62, 65)), (76, 0, 0, 79, 0, 0, 72, 0, 74, 0, 0, 77, 0, 0, 69, 0), soft=.8); jing.tada(g, LEN - 1.8, (57, 64, 69, 72, 76))
