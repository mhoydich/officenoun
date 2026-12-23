"""the end of the hour of commercials, which is six minutes. it's an ad for the ads."""
from __main__ import *
import jing
LENGTH = LEN = 25; CAST = {'host': ('af_heart', 1.0, 'en-us', .8), 'fast': ('am_onyx', 1.4, 'en-us', .7)}
SAY = [('six', 'host', "That was six minutes of commercials.", .6), ('make', 'host', "Do you make something, and does nobody know about it?", .55), ('tell', 'host', "Tell us what it is.", .5), ('we', 'host', "We'll write it.", .3), ('we', 'host', "We'll film it.", .3), ('we', 'host', "And we'll put it on here.", .6), ('free', 'host', "It's thirty seconds, and it's free.", .6), ('url', 'host', "Office noun dot x y z, slash commercials.", .4), ('url', 'fast', "One each. If we haven't tried it, we'll say so. We now return you to whatever you were doing.", .3)]
LEAD, EARLY, DUCK, LOUD, NOCUT = .6, {}, .4, 1.4, ()
def plates(k):
    k.plate('six', [R(0, 0, W, H, INK), rays(640, 360, 1300, 20, '#1b2a63'), Z(640, 420, '6:00', 420, SUN, 'middle'), Z(640, 580, 'of commercials.', 110, CREAM, 'middle')])
    k.plate('make', [R(0, 0, W, H, '#8fb4ff'), Z(56, 230, 'you make', 170, INK), Z(56, 400, 'something?', fit('something?', 190, 740), RED), P('M96 560l40 -60h330l-40 60z', '#d9943a'), R(96, 560, 330, 160, '#e8ad55'), P('M426 560l40 -60v220h-40z', '#b97726'), Z(261, 676, 'it', 110, INK, 'middle')])
    k.plate('tell', [R(0, 0, W, H, '#ff5f3f'), P('M80 90H1000Q1060 90 1060 150V440Q1060 500 1000 500H420L300 610V500H80Q20 500 20 440V150Q20 90 80 90Z', CREAM), Z(540, 375, 'tell us.', 260, INK, 'middle')])
    k.plate('we', [R(0, 0, 427, H, SUN), R(427, 0, 426, H, MINT), R(853, 0, 427, H, '#ff9fb0')])
    k.plate('w1', [Z(213, 150, 'write it.', 92, INK, 'middle'), R(83, 220, 260, 330, PAPER)] + [R(113, 260 + i * 46, 200 if i % 3 != 2 else 120, 12, '#cfc6b4') for i in range(6)] + [P('M330 560L250 430l26 -16 80 130 -2 34z', RED)], 427, 720); k.plate('w2', [Z(213, 150, 'film it.', 92, INK, 'middle'), R(70, 310, 210, 170, INK), P('M290 370l80 -50v150l-80 -50z', INK), O(130, 262, 52, INK), O(230, 262, 52, INK), O(130, 262, 18, MINT), O(230, 262, 18, MINT), P('M175 480L110 640M175 480L240 640', 'none', f'stroke="{INK}" stroke-width="16" stroke-linecap="round"')], 427, 720)
    k.plate('w3', [Z(213, 150, 'show it.', 92, INK, 'middle'), R(53, 250, 320, 240, INK), R(77, 274, 272, 192, CREAM), P('M182 330l78 40 -78 40z', RED), P('M150 250L100 190M276 250L326 190', 'none', f'stroke="{INK}" stroke-width="12" stroke-linecap="round"'), R(113, 490, 30, 50, INK), R(283, 490, 30, 50, INK)], 427, 720)
    k.plate('free', [R(0, 0, W, H, '#33488f'), O(330, 360, 270, CREAM), Z(330, 420, ':30', 230, INK, 'middle'), Z(690, 420, "it's", 130, CREAM), Z(690, 600, 'free.', 250, SUN)])
    k.plate('url', [R(0, 0, W, H, CREAM), R(0, 0, W, 26, RED), R(0, 694, W, 26, RED), Z(56, 170, 'your commercial', 118, INK), Z(56, 296, 'goes here.', 118, INK), Z(56, 430, 'officenoun.xyz/commercials', fit('officenoun.xyz/commercials', 120, 1160), RED), Z(56, 530, "one each. if we haven't tried it, we'll say so.", 40, INK, w=500), Z(56, 584, 'we now return you to whatever you were doing.', 40, INK, w=500)])
def pictures(k):
    bg = {q: k.solid(q) for q in ('six', 'make', 'tell', 'we', 'free', 'url')}; o = {q: k.over(q) for q in ('w1', 'w2', 'w3')}; A = cast('paintbrush', 'gold', 'none', 'square-black', 13); B = cast('crt-bsod', 'gold', 'none', 'square-black', 8); C = cast('mailbox', 'computerblue', 'none', 'square-black', 9); D = cast('piggybank', 'gold', 'none', 'square-red', 9); E = cast('paperclip', 'red', 'none', 'square-black', 7)
    def draw(s, t, hop, now):
        im = bg[s].copy()
        if s == 'six': B.on(im, 30, 720 - 256 - (8 if int(t * 5) % 2 else 0))
        if s == 'make': A.on(im, 830, 720 - 416 - (10 if hop else 0))
        if s == 'tell': C.on(im, 960, 720 - 288)
        if s == 'we': [o[f'w{i+1}'].on(im, i * 427, 40 * (1 - back(clip((now - q[0] + .05) / .3))), 256 * clip((now - q[0] + .05) / .15)) for i, q in enumerate(k.said(s))]
        if s == 'free': D.on(im, 900, 194 - (8 if int(t * 5) % 2 else 0))
        if s == 'url': E.on(im, 1030, 694 - 224)
        return im
    return draw
def music(k, g):
    jing.band(g, .1, LEN - 1.9, 120, ((60, 64, 67, 71), (57, 60, 64, 67), (62, 65, 69, 72), (55, 59, 62, 65)), (84, 0, 79, 0, 81, 79, 76, 0, 77, 0, 81, 0, 79, 77, 74, 0, 84, 0, 88, 0, 86, 84, 81, 0, 83, 0, 79, 0, 81, 83, 84, 0)); jing.tada(g, LEN - 1.8)
