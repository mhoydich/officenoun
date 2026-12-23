"""this space was available."""
from __main__ import *
LENGTH = LEN = 18; CAST = {'host': ('af_heart', .96, 'en-us', .7)}
SAY = [('space', 'host', "This space was available.", 9.2), ('you', 'host', "You're welcome.", .3)]
LEAD, EARLY, DUCK, LOUD, NOCUT = 1., {}, .2, 1., ('you',)
def plates(k): k.plate('bg', [R(0, 0, W, H, MINT)]); k.plate('t', [Z(0, 60, 'this space was available.', 64, INK)], 900, 90); k.plate('y', [Z(0, 60, "you're welcome.", 64, INK)], 900, 90)
def pictures(k):
    bg = k.solid('bg'); a, b = k.over('t'), k.over('y'); N = cast('cloud', 'computerblue', 'none', 'square-black', 4)
    def draw(s, t, hop, now): im = bg.copy(); q = k.said('space')[0]; a.on(im, 60, 590, 256 * clip((q[1] + 1.2 - now) / .5)) if now < q[1] + 1.2 else None; b.on(im, 60, 590) if s == 'you' else None; N.on(im, 1090, 720 - 128 - (4 if hop else 0)); return im
    return draw
def music(k, g):
    x = g.rng.normal(0, 1, g.n); c = np.exp(-np.arange(400) / 90.); y = np.convolve(x, c / c.sum(), 'same') * .02; [np.add(m, y, out=m) for m in g.M]
    [g.hiss(q, .012, 300, .05, .5) for q in np.arange(.5, LEN - .6, 1.)]; g.bell(8.2, 76, .03, 2.2, -.3); g.bell(k.said('you')[0][1] + .5, 79, .05, 2., .2)
