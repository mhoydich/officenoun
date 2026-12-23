"""a free commercial for christina's beanie. her own words, from the form: "a beanie! that screams ahhhhh! cuz its soft and cuddly".
we haven't seen it, so ours stands in, and it says so."""
from __main__ import *
CAST = {'host': ('af_nicole', .95, 'en-us', .8), 'pillow': ('am_puck', .75, 'en-us', .6), 'cotton': ('bf_emma', .75, 'en-us', .6), 'couch': ('am_onyx', .7, 'en-us', .7)}
SAY = [
 ('made', 'host', "Christina made a beanie.", .55),
 ('velvet', 'host', "It's velvet. It's crochet.", .6),
 ('screams', 'host', "And it screams.", .9),
 ('ah', 'host', "/ɑːːːː./", 1.35),
 ('soft', 'host', "That's because it's soft.", .5),
 ('soft', 'host', "We asked three experts.", .3),
 ('soft', 'pillow', "/ɑːːːː./", .06), ('soft', 'cotton', "/ɑːːːː./", .06), ('soft', 'couch', "/ɑːːːː./", .55),
 ('one', 'host', "There's one of them. She has it.", .6),
 ('end', 'host', "We haven't seen it. We believe her.", .3)]
LEAD, EARLY, DUCK, LOUD, NOCUT = .7, {'ah': .12, 'screams': .3}, .35, 1.5, ('ah',)
PLUM, WINE, ROSE = '#3b1540', '#5a2160', '#8a3a86'
def folds(a, b, c, h=H):
    """a velvet curtain, flat"""
    return [R(0, 0, W, h, a)] + [f'<path d="M{x} 0C{x-10} 240 {x+18} 470 {x-6} {h}H{x+44}C{x+66} 470 {x+38} 240 {x+50} 0Z" fill="{b}"/><path d="M{x+18} 0C{x+10} 240 {x+34} 470 {x+14} {h}H{x+26}C{x+44} 470 {x+22} 240 {x+30} 0Z" fill="{c}"/>' for x in range(-30, W, 116)]
def plates(k):
    k.plate('made', folds(PLUM, WINE, '#6f2f73') + [O(330, 760, 420, '#6f2f73', 'opacity=".55"'), R(0, 640, W, 80, '#dd8a50'), R(0, 640, W, 12, '#f3b483')])
    k.plate('made_t', [Z(0, 170, 'christina', 168, CREAM), Z(0, 336, 'made', 168, CREAM), Z(0, 502, 'a beanie.', 168, PINK)], 740, 580)
    k.plate('stand', [f'<rect x="0" y="0" width="176" height="58" rx="29" fill="{SUN}"/>', Z(88, 40, 'stand-in', 38, INK, 'middle')], 176, 60)
    k.plate('v1', folds('#5a1238', '#7a1f4a', '#98305f', 360), W, 360); k.plate('v1t', [Z(60, 262, 'velvet.', 300, PINK)], W, 360)
    v = lambda x, y, c: P(f'M{x} {y}q20 6 24 44q-22 -4 -24 -44zM{x} {y}q-20 6 -24 44q22 -4 24 -44z', c)
    k.plate('v2', [R(0, 0, W, 360, '#e8a13a')] + [v(26 + i * 50, -14 + j * 34, ('#f6c15f', '#ffd98a')[(i // 1 + j) % 2]) for j in range(12) for i in range(26)], W, 360); k.plate('v2t', [Z(60, 256, 'crochet.', 300, INK)], W, 360)
    k.plate('screams', [R(0, 0, W, H, '#1d0a20'), O(640, 520, 430, '#2b1130'), O(640, 520, 330, PLUM), O(640, 520, 230, WINE)]); k.plate('screams_t', [Z(640, 150, 'and it screams.', 132, CREAM, 'middle')], W, 200)
    for i, c in enumerate('ahhhhh.'): k.plate(f'ah{i}', [Z(100, 190, c, 250, (PINK, '#ffb3c1', '#ffc2cd', '#ffd1d9', '#ffe0e5', '#ffeef0', PINK)[i], 'middle')], 200, 250)
    k.plate('soft', [R(0, 0, W, H, '#ffd1d9'), rays(640, 900, 1500, 20, '#ffdee4'), R(0, 640, W, 80, CREAM), R(0, 640, W, 10, '#f3b483')])
    k.plate('soft_a', [Z(56, 160, "that's because", 150, INK), Z(56, 310, "it's soft.", 150, RED)], W, 340); k.plate('soft_b', [Z(56, 160, 'we asked', 150, INK), Z(56, 310, 'three experts.', 150, RED)], W, 340)
    k.plate('bub', [P('M12 12H208V96H132L104 130L96 96H12Z', '#fff', f'stroke="{INK}" stroke-width="9" stroke-linejoin="round"'), Z(110, 72, 'ahhh.', 58, INK, 'middle')], 220, 140)
    k.plate('one', folds(PLUM, WINE, '#6f2f73') + [R(0, 640, W, 80, '#dd8a50'), R(0, 640, W, 12, '#f3b483')]); k.plate('one_a', [Z(0, 190, "there's one.", 190, CREAM)], 1100, 260); k.plate('one_b', [Z(0, 190, 'she has it.', 190, PINK)], 1100, 260)
    k.plate('end', [R(0, 0, W, H, PAPER)] + folds('#5a1238', '#7a1f4a', '#98305f', 452)[0:] + [R(0, 452, W, 268, PAPER), R(0, 452, W, 12, SUN), Z(56, 232, 'the beanie.', 218, PINK), Z(62, 350, 'by christina', 80, CREAM), Z(62 + wide('by christina', 80) + 28, 350, '@paraxenod', 62, '#ffb3c1', 'start', 500)])
    k.plate('end_a', [Z(60, 110, "we haven't seen it.", 78, INK), Z(60, 196, 'we believe her.', 78, RED)], 1000, 240); k.plate('end_b', [Z(60, 92, "that was thirty seconds. they're free.", fit("that was thirty seconds. they're free.", 66, 860), INK), Z(60, 172, 'officenoun.xyz/commercials', 58, RED)], 1000, 240)
def pictures(k):
    bg = {q: k.solid(q) for q in ('made', 'screams', 'soft', 'one', 'end')}; o = {q: k.over(q) for q in ('made_t', 'stand', 'v1', 'v1t', 'v2', 'v2t', 'screams_t', 'soft_a', 'soft_b', 'bub', 'one_a', 'one_b', 'end_a', 'end_b')}; ah = [k.over(f'ah{i}') for i in range(7)]
    B = {z: cast('beanie', 'purple', 'none', 'square-black', z) for z in (8, 12, 14)}; soft = [cast('pillow', 'teal', 'none', 'square-red', 9), cast('cottonball', 'red', 'none', 'square-blue', 9), cast('couch', 'gold', 'none', 'square-black', 9)]
    xs = np.cumsum([0] + [wide(c, 250) * .98 for c in 'ahhhhh']); tw = xs[-1] + wide('.', 250); x0 = 640 - tw / 2
    def draw(s, t, hop, now):
        if s == 'made': im = bg[s].copy(); B[14].on(im, 60, 648 - 448 - 14 * 0); o['stand'].on(im, 196, 658, 256 * clip((t - 1.3) / .25)); o['made_t'].on(im, 548 + 760 * (1 - back(clip((t - .45) / .5))), 40); return im
        if s == 'velvet':
            im = np.empty((H, W, 3), np.uint8); a = k.said(s)[0][0] - k.at[s]; q = ease(clip((t - a - 1.05) / .3)); o['v1'].on(im, 0, 0); o['v1t'].on(im, 8 * math.sin(t * 1.6), 0); o['v2'].on(im, W * (1 - q), 360)
            if q < 1: im[360:, :int(W * (1 - q))] = bgr('#5a1238')
            o['v2t'].on(im, W * (1 - q), 360); return im
        if s in ('screams', 'ah'):
            im = bg['screams'].copy(); u = now - k.at['screams']; B[12].on(im, 640 - 192, 720 - 384 + (0 if s == 'screams' else 6 * math.sin(t * 1.7)))
            if s == 'screams': o['screams_t'].on(im, 0, 20, 256 * clip((t - .25) / .25) * (1 - 0)); return im
            for i, g in enumerate(ah):
                a = clip((t - .1 - i * .13) / .5)
                if a > 0: g.on(im, x0 + xs[i] + wide('ahhhhh.'[i], 250) / 2 - 100, 28 + 26 * (1 - ease(a)) + 10 * math.sin(t * 2.1 - i * .7), 256 * ease(a))
            return im
        if s == 'soft':
            im = bg[s].copy(); d = [q[0] - k.at[s] for q in k.said(s)]; b = t > d[1] - .12; o['soft_b' if b else 'soft_a'].on(im, 0, 8)
            for i in range(3):
                a = clip((t - d[1] - .1 - i * .12) / .3); x = 84 + i * 376; y = 648 - 288 + 330 * (1 - back(a)); sq = t > d[2 + i] - .05
                if a > 0: soft[i].on(im, x, min(720, y) + (4 * math.sin((t - d[2 + i]) * 3) if sq else 0))
                if sq: o['bub'].on(im, x + 196, 352 - 20 * ease(clip((t - d[2 + i]) / .8)), 256 * clip((t - d[2 + i] + .05) / .15))
            return im
        if s == 'one': im = bg[s].copy(); a = k.said(s)[0][0] - k.at[s]; B[8].on(im, 930, 648 - 256); o['stand'].on(im, 976, 658); o['one_a'].on(im, 60, 60, 256 * clip((t - a + .1) / .2)); o['one_b'].on(im, 60, 270, 256 * clip((t - a - 1.45) / .2)); return im
        im = bg['end'].copy(); done = now > k.end + .5; o['end_b' if done else 'end_a'].on(im, 0, 470); B[8].on(im, 990, 720 - 256); return im
    return draw
def music(k, g):
    """a music box in three, brushes, and a small choir for the scream"""
    bt = 60 / 96; CH = ((53, 60, 65, 69), (50, 60, 65, 69), (46, 58, 62, 65), (48, 58, 64, 67)); TUNE = (81, 84, 86, 84, 81, 77, 79, 81, 77, 74, 72, 76, 81, 86, 89, 88, 84, 81, 79, 82, 81, 77, 79, 77); end = LEN - 2.2; a0, a1 = k.at['ah'], k.at['soft']
    for i in range(int(end / bt)):
        q, c = .1 + i * bt, CH[i // 3 % 4]; hush = a0 - .7 < q < a1 - .3
        if hush: continue
        if i % 3 == 0: g.bass(q, c[0] - 12, .16, .7)
        else: [g.put(q, g.tone(hz(m + 12), .005, .5, 'sin', 5), .03, (-.3, 0, .3)[j]) for j, m in enumerate(c[1:])]; g.hiss(q, .16, 4, .022, .3)
        m = TUNE[i % len(TUNE)]; g.put(q, g.tone(hz(m), .002, 1.1, 'sin', 6), .07, .15); g.put(q, g.tone(hz(m) * 3.01, .001, .3, 'sin', 7), .014, .15)
    def choir(t, d, ms, amp):
        x = np.arange(int(SR * d)) / SR; e = np.sin(np.linspace(0, np.pi, len(x))) ** 1.2
        for j, m in enumerate(ms):
            for det in (-.004, .003): f = hz(m) * (1 + det) * (1 + .004 * np.sin(2 * np.pi * 4.6 * x + j)); ph = 2 * np.pi * np.cumsum(f) / SR; w = sum(np.sin(ph * h + h) * sum(a * math.exp(-((hz(m) * h - c) / b) ** 2) for a, c, b in ((1, 730, 170), (.6, 1090, 190), (.18, 2500, 300))) for h in range(1, 13)); g.put(t, w * e, amp, (-.5, .5, 0, .2)[j % 4] + det * 60)
    choir(a0 + .02, 2.7, (57, 60, 65, 69), .06); i0 = [i for i, l in enumerate(SAY) if l[1] in ('pillow', 'cotton', 'couch')]
    for i, m in zip(i0, ((65,), (69,), (60, 65, 69))): choir(k.span[i][0], 1.25, m, .05)
    for j, m in enumerate((65, 69, 72, 77, 81)): g.bell(end + .05 + j * .14, m, .05, 1.8, (-.3, .3)[j % 2])
    g.bass(end + .05, 41, .2, 1.6)
