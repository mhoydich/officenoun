"""a small band for short commercials: bass, two chords, brushes, and a tune on top."""
def band(g, a, b, bpm, CH, TUNE, three=False, soft=1., lead='bell', hush=()):
    bt = 60 / bpm; n = 3 if three else 4; i = 0
    while a + i * bt < b:
        q = a + i * bt; c = CH[i // n % len(CH)]; i += 1; k = (i - 1) % n
        if any(x <= q < y for x, y in hush): continue
        if k == 0 or (not three and k == 2): g.bass(q, c[0] - 12 if k == 0 else c[0] - 5, .16 * soft, .5)
        if k and (three or k % 2): [g.put(q, g.tone(g.hz(m + 12), .004, .3, 'sin', 6), .032 * soft, (-.35, 0, .35)[j % 3]) for j, m in enumerate(c[1:])]
        g.hiss(q, .05 if k % 2 else .03, 60, .03 * soft, .3)
        m = TUNE[(i - 1) % len(TUNE)]
        if m: g.put(q, g.tone(g.hz(m), .002, .8, 'sin', 5), .075 * soft, .15); g.put(q, g.tone(g.hz(m) * (3.01 if lead == 'bell' else 2), .001, .25, 'sin', 7), .016 * soft, .15)
def tada(g, t, ms=(60, 64, 67, 72, 76)):
    for j, m in enumerate(ms): g.bell(t + j * .07, m, .055, 1.6, (-.3, .3)[j % 2])
    g.bass(t, ms[0] - 24, .2, 1.5)
