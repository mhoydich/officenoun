"""one o'clock. there's no program."""
from __main__ import *
import jing
LENGTH = LEN = 17; CAST = {'host': ('af_heart', 1.0, 'en-us', .8)}
SAY = [('one', 'host', "It's one o'clock.", .75), ('no', 'host', "There's no program today.", .6), ('why', 'host', "We looked into it, and everybody liked the commercials better.", .7), ('so', 'host', "So that's all there is.", .55), ('go', 'host', "Six minutes of commercials.", .3), ('go', 'host', "Please don't adjust anything.", .3)]
LEAD, EARLY, DUCK, LOUD, NOCUT = .8, {}, .4, 1.4, ()
def plates(k):
    k.plate('one', [R(0, 0, W, H, SUN), rays(900, 360, 1500, 16, '#ffc84a'), O(912, 372, 300, '#dd9408'), O(900, 360, 300, CREAM), O(900, 360, 262, '#fff')] + [f'<path d="M{900+222*math.sin(a):.0f} {360-222*math.cos(a):.0f}L{900+250*math.sin(a):.0f} {360-250*math.cos(a):.0f}" stroke="{INK}" stroke-width="{12 if i%3==0 else 6}" stroke-linecap="round"/>' for i, a in enumerate(2 * math.pi * j / 12 for j in range(12))] + [f'<path d="M900 360L{900+118*math.sin(math.pi/6):.0f} {360-118*math.cos(math.pi/6):.0f}" stroke="{INK}" stroke-width="26" stroke-linecap="round"/><path d="M900 360V172" stroke="{INK}" stroke-width="16" stroke-linecap="round"/>', Z(52, 330, "it's", 210, INK), Z(52, 510, 'one.', 210, RED)])
    k.plate('no', [R(0, 0, W, H, '#33488f'), R(700, 70, 480, 580, '#24376f'), R(680, 50, 480, 580, PAPER), R(680, 50, 480, 96, RED), Z(920, 118, 'today', 72, CREAM, 'middle')] + [Z(720, 226 + i * 92, t, 50, INK) + R(850, 212 + i * 92, 270, 8, '#cfc6b4') for i, t in enumerate(('1:00', '1:01', '1:02', '1:03', '1:04'))] + [Z(52, 300, 'no', 250, CREAM), Z(52, 500, 'program.', fit('program.', 250, 600), SUN)])
    k.plate('why', [R(0, 0, W, H, CREAM), R(0, 630, W, 90, INK), Z(330, 690, 'the program', 56, CREAM, 'middle'), Z(900, 690, 'the commercials', 56, SUN, 'middle')]); k.plate('b1', [R(0, 0, 260, 60, '#8fb4ff')], 260, 60); k.plate('b2', [R(0, 0, 430, 360, RED)], 430, 360)
    k.plate('so', [R(0, 0, W, H, INK)] + [O(60 + i * 58, 60, 15, (SUN, '#fff')[i % 2]) + O(60 + i * 58, 660, 15, ('#fff', SUN)[i % 2]) for i in range(21)] + [Z(640, 330, 'just the', 210, CREAM, 'middle'), Z(640, 520, 'commercials.', 210, SUN, 'middle')])
    k.plate('go', [R(0, 0, W, H, '#ff5f3f'), rays(640, 900, 1600, 22, '#ff7355'), Z(60, 330, 'six', 330, CREAM), Z(60, 600, 'minutes.', fit('minutes.', 330, 770), INK)])
def pictures(k):
    bg = {q: k.solid(q) for q in ('one', 'no', 'why', 'so', 'go')}; b1, b2 = k.over('b1'), k.over('b2'); A = cast('film-35mm', 'computerblue', 'none', 'square-black', 9); B = [cast(h, b, 'none', 'square-' + g, 7) for h, b, g in (('whale', 'red', 'black'), ('beanie', 'purple', 'red'), ('stapler', 'gold', 'black'))]; C = cast('crt-bsod', 'gold', 'none', 'square-black', 13)
    def draw(s, t, hop, now):
        im = bg[s].copy()
        if s == 'one':
            a = 2 * math.pi * (int(now * 2) / 2 / 60 * 4 + .02); cv2.line(im, (900, 360), (int(900 + 214 * math.sin(a)), int(360 - 214 * math.cos(a))), bgr(RED), 7, cv2.LINE_AA); cv2.circle(im, (900, 360), 18, bgr(RED), -1, cv2.LINE_AA)
        if s == 'no': A.on(im, 960, 720 - 288 + 0, 256 * clip((t - .5) / .2))
        if s == 'why':
            a = k.said(s)[0][0] - k.at[s]; u = back(clip((t - a - .2) / .4)); v = ease(clip((t - a - 1.3) / 1.1)); b1.on(im, 200, 630 - 60 * u); top = int(630 - 352 * v); b2.on(im, 700, top); im[630:] = bg[s][630:]
            if t > a + .9: [q.on(im, 686 + i * 118, top - 224 - (8 if v >= 1 and (int(t * 4) + i) % 2 else 0)) for i, q in enumerate(B)]
            im[630:] = bg[s][630:]
        if s == 'go': C.on(im, 850, 720 - 416 - (10 if int(t * 5) % 2 else 0))
        return im
    return draw
def music(k, g):
    jing.band(g, .15, LEN - 1.9, 124, ((60, 64, 67, 71), (57, 60, 64, 67), (62, 65, 69, 72), (55, 59, 62, 65)), (84, 0, 79, 0, 81, 79, 76, 0, 77, 0, 81, 0, 79, 77, 74, 0, 84, 0, 88, 0, 86, 84, 81, 0, 83, 0, 79, 0, 81, 83, 84, 0)); jing.tada(g, LEN - 1.8)
