"""what happens at the window, reel by reel. nothing much, on purpose.
words: (second, line). acts are called in the order the light falls: sky, air, sea, sand, path, in."""
import math, random
from art import *
GROUND = VY + STRAND + 27; HOR = VY + SEA
def setup(m):
    global M, K, Sprite, smooth; M, K, Sprite, smooth = m, m.KIT, m.Sprite, m.smooth
def N(head, body='teal', gl='square-black', z=3, flip=False): return Sprite(np.dstack([big(noun(head, body, gl, None, flip), z)[..., :3], big(noun(head, body, gl, None, flip), z)[..., 3:]]))
def walk(who, t0, dur, way=1, z=3, props=(), hop=2.4, dy=0, op=1., rate=1.7, stop=None):
    """somebody goes by. props: (name, dx, dy, in front?). stop=(at, for) and they have a look"""
    def make(w):
        s = N(*who, z=z, flip=way < 0); q = 32 * z; pr = [(K[n] if way > 0 else K[n].flip(), dx * way, d, f) for n, dx, d, f in props]
        def act(ph, t):
            if ph != 'path' or not t0 <= t <= t0 + dur: return
            u = t - t0; still = 0
            if stop: a, b = stop; still = a < u < a + b; u = u if u < a else a if still else u - b
            L = dur - (stop[1] if stop else 0); x = VX - 110 + (VW + 220) * (u / L if way > 0 else 1 - u / L); b = 0 if still else -abs(math.sin(3.1416 * rate * t)) * hop
            for p, dx, d, f in pr:
                if not f: w.prop(p, x + dx, GROUND + d, op, w.tint)
            w.put(s, x - q / 2, GROUND - q + b + dy, op, w.tint)
            for p, dx, d, f in pr:
                if f: w.prop(p, x + dx, GROUND + d + (b if d < -6 else 0), op, w.tint)
        return act
    return make
def plane(t0, dur, x0=880, y0=150, x1=300, y1=34, z0=1., z1=.34):
    """one leaving. at night it's only its lights"""
    def make(w):
        big_ = K['plane'].flip().s
        def act(ph, t):
            if ph != 'air' or not t0 <= t <= t0 + dur: return
            u = (t - t0) / dur; e = u ** .8; z = z0 + (z1 - z0) * e; x, y = VX + x0 + (x1 - x0) * e, VY + y0 + (y1 - y0) * e; op = min(1, (1 - u) * 6); n = w.n
            if n < .95: s = big_.size(z).turn(-9 if x1 < x0 else 9); w.put(s, x - s.w / 2, y - s.h / 2, op * (1 - n), w.tint)
            if n > .2:
                w.bars([(x - 1.6, y - 1.6, 3.2, 3.2, op), (x + 12 * z, y - 1, 2.6, 2.6, op * .8)], '#fff6e2'); g = max(0, math.sin(6.2832 * t / 1.6)) ** 6
                w.shine(M.HALO[1], x - 44 + 5 * z, y - 44, .7 * g * op); w.shine(M.HALO[0], x - 44, y - 44, .22 * op)
        return act
    return make
def landing(t0, dur): return plane(t0, dur, -40, 40, 860, 122, .4, 1.05)
def flock(t0, dur, n=5, y=96, name='pel', z=1., way=-1, every=1.5):
    def make(w):
        f = [(K[f'{name}{k}'] if (way > 0 or name == 'gull') else K[f'{name}{k}'].flip()) for k in range(3)]
        def act(ph, t):
            if ph != 'air' or not t0 <= t <= t0 + dur: return
            u = (t - t0) / dur
            for i in range(n):
                d = abs(i - n // 2) if name == 'pel' else i * .7; x = VX + (-60 + (VW + 120 + 34 * n) * u - 34 * i if way > 0 else VW + 60 - (VW + 120 + 34 * n) * u + 34 * i); yy = VY + y + 7 * i + 5 * math.sin(t * .7 + i * .8) + 4 * d; c = (t / every + i * .13) % 2.4; k = [0, 1, 2, 1][int(c * 6) % 4] if c < .7 else 1
                w.prop(f[k], x, yy, 1, w.tint)
        return act
    return make
def whale(t0):
    def make(w):
        def act(ph, t):
            if ph != 'sea' or not t0 <= t <= t0 + 34: return
            u = t - t0; y = HOR + 34; clip = (VX, VY, VX + VW, y); tint = tuple(min(256, c * 1.0) for c in w.tint)
            if u < 20: r = smooth(u / 4) * (1 - smooth((u - 15) / 4)); x = VX + 560 - u * 5; w.prop(K['whale'].flip(), x, y + 46 * (1 - r), 1, tint, clip); s = smooth((u - 5) / .8) * (1 - smooth((u - 8) / 2.4)); w.prop(K['spout'], x - 22, y - 38 + 46 * (1 - r) + 8 * (1 - s), s, None, clip)
            elif u < 32: r = smooth((u - 21) / 3) * (1 - smooth((u - 27) / 3.5)); w.prop(K['tail'], VX + 452, y + 60 * (1 - r), 1, tint, clip)
            if u < 33: e = min(1, u / 3, (33 - u) / 3); w.bars([(VX + (560 - u * 5 if u < 20 else 452) - a / 2, y + d, a, 2.4, .6 * e) for a, d in ((150, 0), (96, 6))], w.light['foam'])
        return act
    return make
def kite(t0, dur, way=1):
    """follows whoever's walking at the same time"""
    def make(w):
        def act(ph, t):
            if ph != 'path' or not t0 <= t <= t0 + dur: return
            u = (t - t0) / dur; x = VX - 110 + (VW + 220) * u; kx, ky = x + 118 + 26 * math.sin(t * .8), VY + 84 + 16 * math.sin(t * 1.3); hx, hy = x + 24, GROUND - 34
            pts = np.array([[(hx + (kx - hx) * a) * 16, (hy + (ky + 20 - hy) * a + 26 * math.sin(math.pi * a)) * 16] for a in np.linspace(0, 1, 24)], np.int32); v = w.f[VY:VY + VH, VX:VX + VW]; cv2.polylines(v, [pts - np.array([VX * 16, VY * 16])], False, (245, 246, 255), 1, cv2.LINE_AA, 4); w.prop(K['kite'], kx, ky, 1, w.tint)
        return act
    return make
def crab(t0, dur):
    """two steps on, one step back, all of it sideways"""
    def make(w):
        s = N('crab', 'orange', 'square-black')
        def act(ph, t):
            if ph != 'path' or not t0 <= t <= t0 + dur: return
            u = t - t0; c = u % 3.6; k = int(u / 3.6); p = k * 1.15 + (2 * smooth(c / 1.5) if c < 1.9 else 2 - .85 * smooth((c - 1.9) / 1.1)); x = VX - 90 + p / (dur / 3.6 * 1.15 + .85) * (VW + 200); w.put(s, x - 48, GROUND - 96 - (abs(math.sin(t * 9)) * 3 if c < 1.5 or 1.9 < c < 3 else 0), 1, w.tint)
        return act
    return make
def ducks(t0, dur):
    def make(w):
        S_ = [N('duck', 'yellow', 'square-black', 2), N('duck', 'blue-sky', 'square-red', 2), N('ducky', 'orange', 'square-blue', 2)]
        def act(ph, t):
            if ph != 'path' or not t0 <= t <= t0 + dur: return
            for i, s in enumerate(S_): x = VX - 60 + (VW + 260) * (t - t0) / dur - i * 72; w.put(s, x - 32, GROUND - 64 - abs(math.sin(3.1416 * 2.1 * t + i)) * 3, 1, w.tint)
        return act
    return make
def ghost(t0, dur):
    def make(w):
        s = N('ghost-B', 'cold', 'square-smoke')
        def act(ph, t):
            if ph == 'path' and t0 <= t <= t0 + dur: u = (t - t0) / dur; w.put(s, VX - 110 + (VW + 220) * u - 48, GROUND - 112 + 7 * math.sin(t * 1.2), .62 * min(1, u * 8, (1 - u) * 8), w.tint)
        return act
    return make
def sun(track):
    """the sun, and its road on the water. track(t) gives how far its middle is above the sea"""
    def make(w):
        disc = Sprite(M.ST.shoot(O(42, 42, 40, '#ffffff'), 84, 84)); g1, g2 = M.halo(240, '#8a4a1e', 1.5), M.halo(110, '#a86a30', 1.4)
        def act(ph, t):
            up = track(t); X = VX + 430
            if ph == 'sky':
                k = smooth((up + 46) / 40); w.shine(g1, X - 240, HOR - up - 240, .85 * smooth((up + 150) / 150), (VX, VY, VX + VW, HOR)); w.shine(g2, X - 110, HOR - up - 110, .8 * k, (VX, VY, VX + VW, HOR)); r = smooth(up / 150); w.put(disc, X - 42, HOR - up - 42, 1, (256, 214 + 34 * r, 120 + 90 * r), (VX, VY, VX + VW, HOR))
            if ph == 'sea':
                k = smooth((up + 44) / 60)
                w.bars([(X - z / 2 + 5 * math.sin(t * (1.1 + i * .13) + i), HOR + 5 + i * 8, z, 3.4, k * .85) for i in range(9) for z in ((78 - i * 5) * (.72 + .28 * math.sin(t * (.9 + .17 * i) + i * 1.9)),)], '#ffdf9a')
        return act
    return make
def watchers(times):
    """they come down one at a time and stand facing the wrong way"""
    cast = [('panda', 'teal', 'square-red'), ('rabbit', 'redpinkish', 'square-black'), ('sand-castle', 'blue-sky', 'square-black'), ('pineapple', 'purple', 'square-smoke'), ('lock', 'yellow', 'square-black'), ('bell', 'red', 'square-black')]; X = (250, 318, 548, 612, 380, 484)
    def make(w):
        S_ = [N(*c, z=2) for c in cast]
        def act(ph, t):
            if ph != 'sand': return
            for i, (s, x, t0) in enumerate(zip(S_, X, times)):
                if t < t0: continue
                u = smooth((t - t0) / 9); a = VX + (-60 if x < 420 else VW + 60); w.put(s, a + (VX + x - a) * u - 32, VY + BEACH + 34 - 64 + (i % 2) * 4 - (abs(math.sin(t * 6)) * 3 if u < 1 else 0), 1, w.tint)
        return act
    return make
def cows(t0, dur, n=8):
    def make(w):
        C = [K[f'cow{k}'] for k in range(4)]; me = N('cow', 'yellow', 'square-black')
        def act(ph, t):
            if ph != 'path': return
            a = min(1, max(0, (t - 1) / 6), max(0, (300 - t) / 6)); 
            lit = tuple(min(256, c + 64) for c in w.tint); w.prop(K['sign'], VX + 556, GROUND - 16, 1, lit); w.put(me, VX + 634 - 48, GROUND - 96 - 14, 1, lit)
            for i in range(n):
                u = t - t0 - i * 14.5 - (14 if i == n - 1 else 0); hold = 16 if i == n - 1 else 0; A = 34
                if u < 0: continue
                still = hold and A < u < A + hold; v = u if u < A or not hold else A if still else u - hold; x = VX + VW + 90 - v * (VW + 190) / dur
                if x > VX - 100: w.prop(C[0 if still else int(t * 3.1 + i * 1.7) % 4], x, GROUND + 4 - (i % 3), 1, lit)
        return act
    return make
def lighthouse(w):
    g = M.halo(70, '#ffe9a8', 2.6)
    def act(ph, t):
        if ph == 'air' and w.n > .25:
            c = t % 20; f = max(math.exp(-((c - 3) / .22) ** 2), math.exp(-((c - 5) / .22) ** 2)); w.shine(g, VX + 26 - 70, VY + 158 - 70, f * w.n); w.bars([(VX + 24, VY + 156, 4, 4, .5 + .5 * f)], CREAM)
    return act
def tanker(w):
    """its lights. it's the nearest thing it has to a tree"""
    L = [(262, 176, 0), (300, 170, 2), (338, 176, 1), (372, 168, 4), (404, 162, 0)]
    def act(ph, t):
        if ph == 'air' and w.n > .2:
            for i, (x, y, c) in enumerate(L): w.bars([(VX + x - 1.7, VY + y - 1.7, 3.4, 3.4, w.n)], (SUN, CORAL, MINT, PINK, SKY)[c]); w.shine(M.HALO[c], VX + x - 44, VY + y - 44, w.n * (.26 + .1 * math.sin(t * .8 + i)))
        if ph == 'sea' and w.n > .2: w.bars([(VX + x - 5, HOR + 6 + k * 7 + 2 * math.sin(t + i), 10 - k * 2, 2, w.n * (.42 - k * .1) * (.6 + .4 * math.sin(t * 1.3 + i * 2 + k))) for i, (x, y, c) in enumerate(L) for k in range(3)], '#ffd98a')
    return act
def snore(seat, rate=5.2, z=0):
    """somebody on the couch is asleep"""
    x = (216, 382, 548)[seat] + 124
    def make(w):
        Z = [Sprite(M.ST.shoot(T(16, 26, q, 'z', '#8fb4ff', a='middle'), 32, 34)) for q in (18, 23, 29)]
        def act(ph, t):
            if ph == 'in':
                for k in range(3):
                    u = (t / rate + k / 3) % 1; w.put(Z[k], x - 16 + 26 * u + 5 * math.sin(u * 9), 486 - 74 * u, min(1, u * 5, (1 - u) * 3) * .85, None, M.ALL)
        return act
    return make
def carolers(cast, songs):
    """songs: (from, to). while one's on, whoever's singing bobs and the notes go up"""
    X = [118, 216, 314, 412, 510][:len(cast)]
    def make(w):
        S_ = [N(*c) for c in cast]; g = M.halo(150, '#8a6428', 1.8); q = random.Random(8); NT = [(q.randrange(2), q.choice(X), q.random(), q.uniform(-26, 26)) for _ in range(14)]
        def act(ph, t):
            if ph != 'path': return
            on = max(min(1, (t - a) / 1.5, (b - t) / 1.5) for a, b in songs); on = max(0, on); w.prop(K['lantern'], VX + 668, GROUND + 2, 1, tuple(min(256, c + 60) for c in w.tint)); w.shine(g, VX + 692 - 150, GROUND - 106 - 150, .8)
            for i, (s, x) in enumerate(zip(S_, X)):
                b = -abs(math.sin(3.1416 * t / 1.6 + i * .7)) * 4 * on; lit = tuple(min(256, c + 74 + 10 * i) for c in w.tint); w.put(s, VX + x - 48, GROUND - 96 + b, 1, lit); w.prop(K['sheet'], VX + x + 6, GROUND - 2 + b, 1, tuple(min(256, c + 96) for c in w.tint))
            for k, x, p, d in NT: u = (t / 7 + p) % 1; w.prop(K[f'note{k}'], VX + x + d + 9 * math.sin(u * 7 + p * 6), GROUND - 104 - 130 * u, on * min(1, u * 6, (1 - u) * 2.4) * .9)
        return act
    return make
def santa(t0):
    def make(w):
        q = random.Random(3); SP = [(q.random(), q.uniform(-14, 14), q.uniform(1.4, 3)) for _ in range(60)]; s0 = K['sleigh']
        def act(ph, t):
            if ph != 'air' or not t0 <= t <= t0 + 46: return
            u = (t - t0) / 34; z = .82 - .3 * u; pos = lambda v: (VX - 170 + (VW + 330) * v, VY + 150 - 92 * math.sin(math.pi * min(1, v * .62)) + 3 * math.sin(v * 40)); x, y = pos(u); sp = s0.s.size(z)
            for p, d, r in SP:
                v = u - p * .34; a = (1 - p) * (.5 + .5 * math.sin(t * 7 + p * 50))
                if 0 < v < 1.1: X, Y = pos(v); w.bars([(X - 40 + d - r / 2, Y + 12 + d + 34 * p - r / 2, r, r, a * .95)], '#ffe9a8')
            w.shine(M.halo(150, '#24386e', 1.6), x - 150 + 20, y - 150 - 10, .9); w.put(sp, x + s0.x * z, y + s0.y * z, 1)
        return act
    return make
def snowflake(t0, t1):
    """there's one"""
    def make(w):
        F = [K['flake'].s.turn(a * 5) for a in range(12)]; g = M.halo(60, '#5f7fd0', 1.8); X = lambda u: 235 + 330 * (1 - u) + 70 * math.sin(u * 15) * (1 - u) + 16 * math.sin(u * 47) * (1 - u); Y0, Y1 = VY - 20, 330
        def act(ph, t):
            if ph != 'path' or t < t0: return
            u = min(1, (t - t0) / (t1 - t0)); x, y = X(u), Y0 + (Y1 - Y0) * u; s = F[int(u * 90) % 12]; z = 1 - smooth((t - t1 - 26) / 16); w.shine(g, x - 60, y - 60, .75 * z, M.ALL); w.put(s, x - s.w / 2, y - s.h / 2, z, None, (VX, VY, VX + VW, VY + VH + 20))
        return act
    return make
def boxes(when):
    """in the box there's a box"""
    Z = [.92, .68, .5, .36, .25, .17]
    def make(w):
        shut = [Sprite(np.ascontiguousarray(M.ST.shoot(gift(60, 116, z), 120, 120))) for z in Z]; who = N('cat', 'blue-sky', 'square-red', 4, True); by = [Sprite(M.ST.shoot(G(32, 48, 1.7, M.battery), 64, 52))]
        def act(ph, t):
            if ph != 'in': return
            a = smooth((t - 4) / 5) * (1 - smooth((t - 338) / 8)); w.put(who, 1290 - 420 * a - 64, FL - 128 - (abs(math.sin(t * 5)) * 4 if 0 < a < 1 else 0), 1, None, M.ALL) if a > 0 else None
            back = smooth((t - 306) / 14); y = FL
            for k, z in enumerate(Z):
                h = 76 * z
                if k and t >= when[k - 1]:
                    u = smooth((t - when[k - 1]) / 1.4) * (1 - back); lift = 60 * math.sin(math.pi * min(1, (t - when[k - 1]) / 1.4)) * (1 - back); op = 1 if back < .98 else 0; w.put(shut[k], 976 - 60, (y - 116) * u + (FL - 116) * (1 - u) - lift, op if u > .02 else 0, None, M.ALL)
                    y -= h * u
                elif not k: y -= h
            if t >= when[5]: u = smooth((t - when[5]) / 1.2) * (1 - back); w.put(by[0], 976 - 32, y - 47 * u, u, None, M.ALL)
        return act
    return make
def water(w):
    who = N('cloud', 'blue-sky', 'square-blue', 4); q = random.Random(2); D = [(q.random(), q.uniform(-5, 5), q.uniform(.7, 1.2)) for _ in range(26)]; can = [K['can'].s.size(1.2).turn(-a) for a in range(0, 25, 4)]
    def act(ph, t):
        if ph != 'in': return
        a = smooth((t - 14) / 9) * (1 - smooth((t - 322) / 9)); 
        if a <= 0: return
        x = 1330 - 356 * a; walkin = 0 < a < 1; b = -abs(math.sin(t * 5)) * 4 if walkin else 0; pour = smooth((t - 40) / 3) * (1 - smooth((t - 250) / 3)); w.put(who, x - 64, FL - 128 + b, 1, None, M.ALL); s = can[int(pour * 6)]; w.put(s, x + 76 - s.w / 2, FL - 50 + b - s.h / 2 - 10 * pour, 1, None, M.ALL)
        if pour > .9:
            for p, d, v in D: u = (t * v + p) % 1; w.bars([(x + 126 + 8 * u + d * .7 - 1.6, FL - 74 + 4 * u + 12 * u * u - 4, 3.2, 7, .9 * (1 - u * .3))], '#8fc4f5', M.ALL)
    return act

MUG, OWL = ('mug', 'blue-sky', 'square-black'), ('owl', 'gold', 'square-red')
NIGHTS = [lighthouse, tanker]
def dayA(l='day'): return dict(light=l, couch=[('cat', 'purple', 'square-yellow-saturated'), ('snowglobe', 'redpinkish', 'square-black'), ('sandwich', 'teal', 'square-red')], clouds=5, words=[(0, "nothing much happens here. this is all of it."), (28, "a tree, going home by itself."), (74, "a crab. he's heard about going forwards."), (124, "the radio's on. it only gets one station."), (158, "a whale. nobody move."), (194, "the mail. one package left, then he's done."), (240, "a carton of milk, flying a kite."), (290, "ducks. one of them's rubber."), (330, "the sun goes down at 4:49. it does that.")], acts=[walk(('fir', 'red', 'square-black'), 26, 42), crab(74, 48), whale(156), walk(('mailbox', 'blue-sky', 'square-blue'), 192, 44, -1, props=[('parcel', 24, -14, 1)]), walk(('milk', 'bluegrey', 'square-red'), 238, 48), kite(238, 48), ducks(288, 50), flock(8, 40, 3, 60, 'gull', way=1), plane(100, 46), flock(306, 48, 4, 80, 'gull')])
def dayB(l='day'): return dict(light=l, couch=[('stapler', 'yellow', 'square-black'), ('hotdog', 'teal', 'square-smoke'), ('peyote', 'purple', 'square-red')], clouds=4, words=[(0, "you haven't missed anything."), (26, "a shark, on the path. just visiting."), (72, "a pizza. it said thirty minutes."), (104, "a plane. somebody's going to see somebody."), (150, "the tanker's been there since tuesday."), (190, "a piano. it's easier when it walks."), (238, "pelicans. they've got somewhere to be."), (280, "a ghost. two months late, no hurry."), (326, "cows at 5:12. both days.")], acts=[walk(('shark', 'grayscale-8', 'square-black'), 24, 44), walk(('pizza', 'red', 'square-black'), 74, 17, -1, hop=0, dy=-18, props=[('skate', 0, 2, 0)]), plane(102, 46), walk(('piano', 'grayscale-1', 'square-black'), 188, 46), flock(236, 42, 6, 128), ghost(278, 46), flock(150, 44, 3, 54, 'gull', way=1), walk(('volleyball', 'orange', 'square-blue'), 132, 40, 1, hop=16, rate=1.1)])
def dayAl(): return dayA('late')
def dayBl(): return dayB('late')
def gold(): return dict(light='gold', couch=[('fox', 'teal', 'square-red'), ('beluga', 'redpinkish', 'square-black'), ('toaster', 'yellow', 'square-black')], words=[(0, "it's going gold. nobody had to ask."), (36, "a wave, on the way home from the waves."), (86, "the light's doing all the work now."), (124, "an otter in a scarf. it isn't cold."), (174, "somebody on the couch moved. that's the news."), (212, "a plane. window seats, all of them."), (258, "everybody gets this one. there's no ticket."), (306, "it goes down at 4:49. there's room on the sand.")], acts=[sun(lambda t: 128), walk(('wave', 'teal', 'square-red'), 34, 46, 1, props=[('board', -34, 0, 0)]), walk(('otter', 'blue-sky', 'square-black'), 122, 46, -1, props=[('scarf', 2, 4, 1)]), plane(210, 44), flock(84, 40, 5, 116), flock(260, 44, 3, 70, 'gull', way=1), walk(('dog', 'purple', 'square-black'), 270, 46, 1, props=[('hot', 74, 0, 1)])], hop={2: lambda t: -14 * math.sin(math.pi * min(1, max(0, (t - 174) / .7)))})
def set1(): return dict(light=[(0, 'gold'), (360, ('gold', 'red', .72))], couch=gold()['couch'], words=[(0, "seven minutes. good spots still going."), (50, "six."), (110, "five. here's somebody."), (170, "four."), (200, "they're all facing us. somebody should say."), (230, "three."), (290, "two. shh.")], acts=[sun(lambda t: 128 - 62 * t / 360), watchers((20, 74, 118, 178, 206, 262)), flock(134, 46, 6, 92), plane(236, 46)])
def set2():
    up = lambda t: 66 - 108 * min(1.35, t / 112)
    return dict(light=[(0, ('gold', 'red', .72)), (70, 'red'), (150, ('red', 'dusk', .22)), (240, ('red', 'dusk', .7)), (360, 'dusk')], couch=gold()['couch'], bulbs=lambda t: .35 + .65 * smooth((t - 262) / 6), words=[(0, "one."), (58, "there it goes."), (113, "that was it. well done, everybody."), (140, "somebody clapped. it was the toaster."), (178, "now it does the pink."), (214, "and the purple. no extra charge."), (262, "the lights have waited all day for this."), (306, "cows in nineteen minutes.")], acts=[sun(up), watchers((-20,) * 6), lighthouse, tanker, flock(186, 48, 3, 70, 'gull')], hop={2: lambda t: -16 * abs(math.sin((t - 138) * 5)) if 138 < t < 144 else 0})
def dusk(): return dict(light='dusk', couch=[('milk', 'bluegrey', 'square-red'), ('cheese', 'orange', 'square-black'), ('burger-dollarmenu', 'green', 'square-black')], words=[(0, "it's dark enough to see the lights now."), (40, "a wine glass, holding it together."), (90, "the milk's early. it knows somebody."), (134, "a plane coming in. somebody's nearly home."), (184, "that's the lighthouse. it says hello twice."), (232, "a robot. he's on foot tonight."), (284, "the tanker's put its tree up."), (326, "cows at 5:12.")], acts=[*NIGHTS, walk(('wine', 'purple', 'square-black'), 38, 46), landing(132, 44), walk(('robot', 'grayscale-8', 'square-red'), 230, 48, -1), flock(20, 44, 3, 60, 'gull')])
def cowsat(): return dict(light=('dusk', 'night', .3), couch=dusk()['couch'], words=[(0, "5:12."), (14, "there they are."), (48, "that's clover. so's that."), (92, "they come home every day. nobody taught them."), (140, "the milk's gone quiet."), (176, "one more. she likes the view."), (218, "take your time."), (252, "eight. that's everybody."), (300, "same time tomorrow.")], acts=[*NIGHTS, cows(6, 62)])
def eveA(): return dict(light='night', couch=[OWL, ('pillow', 'blue-sky', 'square-black'), ('gnome', 'red', 'square-black')], words=[(0, "evening. the lights are doing most of it."), (36, "a star, late for a tree."), (84, "a plane coming in. somebody's nearly home."), (130, "god rest ye merry. the radio only knows eleven."), (176, "somebody's walking a hot dog."), (224, "the gnome's off duty. don't ask him about it."), (268, "if you're on your own tonight, there's room."), (314, "there's a list on the wall. it's not long.")], acts=[*NIGHTS, walk(('star-sparkles', 'purple', 'square-black'), 34, 46), landing(82, 44), walk(('dog', 'gold', 'square-black'), 174, 48, 1, props=[('hot', 74, 0, 1)]), plane(280, 46), snore(1)])
def eveB(): return dict(light='night', couch=[('cookie', 'teal', 'square-black'), ('retainer', 'purple', 'square-black'), OWL], words=[(0, "still here. so's the sea."), (34, "a snowman, taking the long way."), (82, "he's fine. it's only sixty."), (118, "the lighthouse says hello. you can say it back."), (160, "a couch, looking for somewhere to sit."), (210, "in the bleak midwinter. it's a beach town."), (252, "a taxi. it's off for the night."), (300, "nobody's checking their email. well done.")], acts=[*NIGHTS, walk(('snowman', 'bluegrey', 'square-black'), 32, 62, props=[('scarf', 2, 4, 1)]), walk(('couch', 'orange', 'square-black'), 158, 46, -1), walk(('taxi', 'yellow', 'square-black'), 250, 30), plane(120, 46), landing(308, 44)])
SING = [('bell', 'red', 'square-black'), ('snowman', 'blue-sky', 'square-red'), ('cow', 'yellow', 'square-black'), ('boombox', 'purple', 'square-black'), ('macaroni', 'teal', 'square-red')]
import song
def carolA(): p = song.PLAY['carolA']; return dict(light='night', couch=[('mixer', 'red', 'square-black'), ('hair', 'teal', 'square-red'), OWL], words=[(0, "carols. they've practiced once.")] + [(max(5, a - 1), song.NAMES[k]) for a, b, k in p] + [(346, "that's half. they're having some water.")], acts=[*NIGHTS, carolers(SING, [(a, b) for a, b, _ in p])])
def carolB(): p = song.PLAY['carolB']; return dict(light='night', couch=[('mixer', 'red', 'square-black'), ('hair', 'teal', 'square-red'), OWL], words=[(0, "the second half. nobody left.")] + [(max(5, a - 1), song.NAMES[k]) for a, b, k in p] + [(346, "bow. there's no bowing. they're doing it.")], acts=[*NIGHTS, carolers(SING, [(a, b) for a, b, _ in p])])
def sleighride(): return dict(light='night', couch=[('milk', 'bluegrey', 'square-red'), None, ('cookie', 'teal', 'square-black')], words=[(0, "five minutes. act natural."), (56, "milk and a cookie. they volunteered."), (112, "the middle seat's saved."), (164, "everybody's asleep. nobody's asleep."), (216, "he's over torrance."), (262, "any second."), (296, "there."), (332, "you didn't see that.")], acts=[*NIGHTS, santa(294), landing(60, 44)])
def midnight(): return dict(light='night', couch=[('snowman', 'blue-sky', 'square-black'), ('igloo', 'red', 'square-black'), OWL], words=[(0, "midnight. look up."), (34, "it's el segundo. there's one."), (88, "it's come a long way. let it land."), (150, "nobody breathe."), (206, "nearly."), (252, "it's down. it picked the radio."), (290, "that was winter."), (318, "merry christmas, if it's yours. good night, if it isn't.")], acts=[*NIGHTS, snowflake(16, 250)])
def nightA(): return dict(light='deep', couch=[('pillow', 'blue-sky', 'square-black'), OWL, ('bear', 'red', 'square-black')], bulbs=lambda t: .8, words=[(0, "it's late. the owl's got it."), (44, "that's the sea. it doesn't clock out."), (92, "a plane full of parcels. somebody's up."), (142, "if you're working tonight, so's the owl."), (194, "the pillow's been out since nine."), (240, "somebody's going home. drive safe."), (290, "go to bed. it'll all be here.")], acts=[*NIGHTS, snore(0), snore(2, 6), plane(90, 46), walk(('hardhat', 'orange', 'square-black'), 238, 50), landing(200, 44)])
def dawn(): return dict(light=[(0, ('deep', 'dawn', .55)), (180, ('deep', 'dawn', .72)), (360, ('deep', 'dawn', .55))], couch=[('chicken', 'red', 'square-black'), ('egg', 'blue-sky', 'square-black'), OWL], words=[(0, "it's thinking about it."), (40, "the chicken was up first. that settles that."), (92, "somebody's running. nobody's after them."), (134, "no paper today. the paper's got the day off."), (182, "the sun comes up behind us. watch the tower."), (232, "pelicans. first ones in."), (276, "the owl's off at seven."), (318, "quiet, isn't it.")], acts=[*NIGHTS, walk(('watch', 'orange', 'square-black'), 90, 26, rate=2.8), flock(230, 44, 6, 126), plane(150, 44)])
def sunup(): return dict(light=[(0, ('deep', 'dawn', .55)), (90, 'dawn'), (175, 'sunup'), (270, ('sunup', 'morn', .6)), (360, 'morn')], couch=dawn()['couch'], bulbs=lambda t: 1 - .4 * smooth((t - 170) / 30), words=[(0, "any minute."), (52, "you can't see it from here. it's behind us."), (104, "there. it's on the tower."), (156, "now it's got the sand."), (204, "and the tanker, who's been up all night."), (254, "that's the owl off. good shift."), (300, "morning.")], acts=[*NIGHTS, flock(120, 46, 5, 90, 'gull', way=1), flock(262, 44, 5, 126), walk(('mug', 'teal', 'square-red'), 296, 46)])
def morn(): return dict(light='morn', couch=[MUG, ('dictionary', 'red', 'square-black'), ('chicken', 'yellow', 'square-black')], words=[(0, "morning. the coffee's sitting down."), (34, "a wave, going to see the waves."), (84, "a dog, walking a hot dog."), (134, "a plane. somebody's going to see somebody."), (180, "a snowman, in no hurry. he should be."), (236, "pelicans. they're not doing it for you."), (278, "a sandcastle, keeping an eye on the tide."), (326, "that's the beach so far. there's more.")], acts=[walk(('wave', 'teal', 'square-red'), 32, 46, 1, props=[('board', -34, 0, 0)]), walk(('dog', 'purple', 'square-black'), 82, 48, 1, props=[('hot', 74, 0, 1)]), plane(132, 46), walk(('snowman', 'blue-sky', 'square-black'), 178, 60, -1), flock(234, 42, 6, 128), walk(('sand-castle', 'red', 'square-black'), 276, 50), flock(4, 40, 3, 60, 'gull', way=1)])
def boxday(): return dict(light='morn', couch=[MUG, ('box', 'red', 'square-black'), ('dog', 'yellow', 'square-black')], words=[(0, "8:30. the box gets opened."), (24, "it's a box."), (64, "in the box, there's a box."), (106, "you're not going to believe this."), (134, "it's a box."), (170, "this one's lighter. that's a clue."), (206, "it wasn't a clue."), (238, "last one."), (262, "batteries. nothing else included."), (308, "it's all gone back in. it'll do for next year.")], acts=[boxes([62, 130, 168, 204, 236, 260]), flock(80, 44, 5, 126), plane(190, 46), walk(('cone', 'purple', 'square-black'), 290, 48)])
def watering(): return dict(light='day', couch=[('flower', 'green', 'square-black'), ('garlic', 'teal', 'square-red'), ('watermelon', 'red', 'square-black')], words=[(0, "noon. the plant gets watered."), (18, "a cloud. that's a professional."), (56, "that's about right."), (98, "that's plenty."), (148, "that's more than plenty."), (196, "nobody wants to say anything."), (252, "there. he only does the one plant."), (300, "the plant's fine. the plant's always fine.")], acts=[water, flock(60, 44, 4, 70, 'gull', way=1), walk(('goldfish', 'orange', 'square-black'), 150, 46), plane(220, 46)])
def lightsoff():
    k = [150 + 9 * i for i in range(14)]
    return dict(light=[(0, 'night'), (120, 'night'), (300, 'deep'), (360, 'deep')], couch=[None, OWL, None], bulbs=lambda t: 1 - smooth((t - 170) / 70), words=[(0, "that's the two days."), (34, "everybody's gone home. the cow went at 5:12."), (84, "thanks for sitting with us."), (128, "somebody get the lights."), (178, "not all at once."), (246, "the owl's staying. he likes it."), (296, "good night.")], acts=[*NIGHTS, landing(90, 44)])
SHOWS = dict(dayA=dayA, dayB=dayB, dayAl=dayAl, dayBl=dayBl, gold=gold, set1=set1, set2=set2, dusk=dusk, cows=cowsat, eveA=eveA, eveB=eveB, carolA=carolA, carolB=carolB, sleigh=sleighride, midnight=midnight, nightA=nightA, dawn=dawn, sunup=sunup, morn=morn, box=boxday, water=watering, off=lightsoff)
