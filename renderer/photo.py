"""the team photo. everybody who's had a special, sk and gene on chairs, and the moon behind.   python3 photo.py big.png small.png"""
import sys, json, math, random
ARGS = sys.argv[1:]; ZH = '--zh' in ARGS; ARGS = [x for x in ARGS if x != '--zh']; sys.argv = ['photo']      # --zh: the same photo with chinese words
BOARD = (('办公室', 66), ('2026 年 12 月 23 日', 46), ('下午 5:28，满月', 50)) if ZH else (('the office', 66), ('december 23, 2026', 50), ('5:28 pm, full moon', 52))
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import show
from show import text, fit, cast, HEAD, BODY, SPEC, np, cv2, Over
O = {int(k): v for k, v in json.load(open('/tmp/private/orders.json')).items()}
Z, S = 5, 160; N = max(O); BIG = N > 340; W, H = (4000, 5000) if BIG else (3200, 4000); MID = W // 2; DY = H - 4000      # past 340 the photographer stepped back
def plan(n):
    """so many across, so many on the grass. whole rows if it works out, and a short back row in the middle if it doesn't"""
    best = None
    for cols in (22, 21, 23, 24, 25) if BIG else (18, 17, 19, 20) if n < 332 else (21,):       # 21 is a squeeze: the widest Nouns touch their neighbours
        for f in range(6, 15 if BIG else 12):
            r = math.ceil((n - f) / cols); short = (n - f) % cols
            if r > (21 if BIG else 16) or 0 < short < 5: continue
            c = (r > (19 if BIG else 15)) * 10 + bool(short) * 3 + abs(f - 9.5) * .5 + (abs(cols - 22) * .8 if BIG else (cols == 17) * .4 + max(0, cols - 18) * 4)
            if best is None or c < best[0]: best = (c, cols, r, short or cols, f)
    return best[1:]
COLS, FULL, R0, REST = plan(N); PITCH = 204 if FULL < (20 if BIG else 16) else 192; STRIP = PITCH - S
CW = min(186, (W - 120) // COLS); M = (W - COLS * CW) // 2; BASE = H - 440; TOP = BASE - FULL * PITCH          # feet of the back row are at TOP + PITCH - STRIP
LEFT = M + (COLS - R0) // 2 * CW      # a short back row stands in line with the rows in front, so anybody's own picture can be cut between people
wide = lambda r: (M - 34, W - 2 * M + 68) if r or R0 == COLS else (LEFT - 34, R0 * CW + 68)
who = lambda n: cast(HEAD[n], BODY[(n // 6 + n) % 6], SPEC[(n // 6 + n) % 6], Z)
def back():
    from floors import shoot, svg
    q = random.Random(528); mx, my, mr = W - 780, 560, 440
    o = ['<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1236"/><stop offset=".3" stop-color="#27327a"/><stop offset="1" stop-color="#6d5aa6"/></linearGradient></defs>', f'<rect width="{W}" height="{H}" fill="url(#s)"/>']
    o += [(lambda x, y, r, a: '' if x < 1760 and y < 400 else f'<circle cx="{x:.0f}" cy="{y:.0f}" r="{r:.1f}" fill="#fff8e0" opacity="{a:.2f}"/>')(q.uniform(0, W), q.uniform(0, TOP + 200), q.uniform(2, 6.5), q.uniform(.3, .95)) for _ in range(230 if BIG else 150)]
    o += [f'<circle cx="{mx}" cy="{my}" r="{mr+w}" fill="#fff3cf" opacity="{a}"/>' for w, a in ((170, .07), (90, .1))] + [f'<circle cx="{mx}" cy="{my}" r="{mr}" fill="#fff3cf"/>'] + [f'<ellipse cx="{mx+x*mr/530:.0f}" cy="{my+y*mr/530:.0f}" rx="{a*mr/530:.0f}" ry="{b*mr/530:.0f}" fill="#ecd9a8"/>' for x, y, a, b in ((-250, -300, 130, 92), (60, -390, 88, 62), (210, -190, 118, 90), (-90, -150, 84, 60), (-370, -80, 70, 54), (350, -330, 46, 34))]
    # the benches. somebody brought them out onto the grass
    for r in range(FULL):
        y = TOP + r * PITCH + PITCH - STRIP; x_, w_ = wide(r); X_, W_ = wide(1); o += [f'<rect x="{X_}" y="{y+(0 if r or R0==COLS else STRIP)}" width="{W_}" height="{(PITCH if r<FULL-1 else 60)-(0 if r or R0==COLS else STRIP)}" fill="{"#1a2558" if r%2 else "#1f2c66"}"/>', f'<rect x="{x_}" y="{y}" width="{w_}" height="{STRIP}" fill="#0b1236"/><rect x="{x_}" y="{y}" width="{w_}" height="6" fill="#ffb81f"/>']
    o += [f'<rect y="{BASE-2}" width="{W}" height="{H-BASE+2}" fill="#1f5a4c"/>'] + [f'<path d="M{q.uniform(0,W):.0f} {q.uniform(BASE+20,H-10):.0f}l7 -26 7 26" stroke="#2f7a64" stroke-width="5" fill="none"/>' for _ in range(330 if BIG else 260)]
    # two chairs and a board
    ch = lambda x: f'<g transform="translate({x} {DY})"><path d="M-96 3868V3620M96 3868V3620" stroke="#5a3a22" stroke-width="16"/><rect x="-112" y="3806" width="224" height="22" fill="#8a5a34"/><path d="M-88 3828V3920M88 3828V3920" stroke="#5a3a22" stroke-width="16"/></g>'
    o += [ch(MID - 420), ch(MID + 420)]
    o += [f'<g transform="translate({MID - 1600} {DY})">', '<rect x="1322" y="3624" width="556" height="292" fill="#0b1236" opacity=".35" transform="translate(12 14)"/><rect x="1322" y="3624" width="556" height="292" fill="#23262e" stroke="#c79a5a" stroke-width="16"/>'] + [f'<text x="1600" y="{y}" font-family="{'Noto Sans CJK SC' if ZH else 'Comic Relief'}" font-weight="700" font-size="{z}" fill="{c}" text-anchor="middle">{s}</text>' for y, (s, z), c in zip((3710, 3786, 3864), BOARD, ('#fffdf6', '#fffdf6', '#ffd23f'))] + ['</g>']
    o += ['<text x="84" y="262" font-family="Noto Sans CJK SC" font-weight="900" font-size="230" fill="#ffeecb">合影。</text>' if ZH else '<text x="96" y="262" font-family="Jost" font-weight="700" font-size="236" fill="#ffeecb" letter-spacing="-9">the team photo.</text>']
    shoot([(svg(''.join(o), W, H), W, H, '/tmp/crt/photo.png')]); return cv2.imread('/tmp/crt/photo.png')[:, :, :3]
SPOT = {}
def main():
    im = back().copy()
    def put(n, cx, feet, room=164):
        SPOT[n] = [int(cx), int(feet)]
        who(n).on(im, cx - S // 2, feet - S); nm = O[n]['name']; z = fit(nm, 27 if STRIP > 40 else 23, min(room, CW - 6) if feet < BASE + 40 else room, low=12); t = text(nm, z, '#ffeecb', sp=0); t.on(im, cx - t.wd // 2 - 8, feet + (34 if STRIP > 40 or feet > BASE + 40 else 26) - t.up)
    for r in range(FULL):
        for c in range(COLS if r else R0):
            n = (r - 1) * COLS + R0 + c + 1 if r else c + 1; cx = (M if r or R0 == COLS else LEFT) + c * CW + CW // 2; feet = TOP + r * PITCH + PITCH - STRIP
            if n == 10:
                for k, s in enumerate(('在前排', '坐着') if ZH else ('down the', 'front')): t = text(s, 31, '#8fb4ff', sp=0); t.on(im, cx - t.wd // 2 - 8, feet - 84 + k * 34 - t.up)
                SPOT['down'] = [int(cx), int(feet)]; t = text(O[10]['name'], 27 if STRIP > 40 else 23, '#ffeecb', sp=0); t.on(im, cx - t.wd // 2 - 8, feet + (34 if STRIP > 40 or feet > BASE + 40 else 26) - t.up); continue
            put(n, cx, feet)
    # the front. the newest stand, sk and gene sit, and there's one place left
    rest = list(range(N - REST + 1, N + 1)); GAP = 190 if REST < 10 else 172; h_ = (len(rest) + 1) // 2; left, right = rest[:h_], rest[h_:]
    fx = lambda k, side: (124 + k * GAP) if side < 0 else (W - 124 - k * GAP)
    for k, n in enumerate(left): put(n, fx(k, -1), (H - 150), GAP - 8)
    for k, n in enumerate(reversed(right + ['you'])):
        if n == 'you':
            cx = fx(k, 1); SPOT['next'] = [int(cx), (H - 150)]; x0, y0 = cx - 62, (H - 150) - S
            for y in range(y0, (H - 150), 24): cv2.line(im, (x0, y), (x0, min((H - 150), y + 12)), (203, 238, 255), 6); cv2.line(im, (x0 + 124, y), (x0 + 124, min((H - 150), y + 12)), (203, 238, 255), 6)
            for x in range(x0, x0 + 124, 24): cv2.line(im, (x, y0), (min(x0 + 124, x + 12), y0), (203, 238, 255), 6)
            t = text('?', 110, '#ffb81f', sp=0); t.on(im, cx - t.wd // 2 - 8, (H - 150) - 44 - t.up); t = text(f'{N+1}. 您' if ZH else f'{N+1}. you', 34, '#ffb81f', sp=0); t.on(im, cx - t.wd // 2 - 8, (H - 150) + 42 - t.up); continue
        put(n, fx(k, 1), (H - 150), GAP - 8)
    for cx, a, nm in ((MID - 420, cast('rabbit', 'computerblue', 'red', 7), 'SK'), (MID + 420, cast(HEAD[10], BODY[(10 // 6 + 10) % 6], SPEC[(10 // 6 + 10) % 6], 7), 'Gene')):
        a.on(im, cx - 112, H - 194 - 224); t = text(nm, 50, '#ffeecb'); t.on(im, cx - t.wd // 2 - 8, H - 30 - t.up)
    SPOT[10] = [MID + 420, H - 194]; SPOT['sk'] = [MID - 420, H - 194]
    t = text('到现在为止来过的都在，两把椅子，还空一个位置。按先来后到排的。' if ZH else 'everybody so far, two chairs, and one place left. it’s in the order you came in.', 50, '#ffeecb', 5, sp=-.01); t.on(im, 92, 358 - t.up)
    t = text('@officenoun', 52, '#ffb81f'); t.on(im, MID - t.wd // 2 - 8, H - 16 - t.up)
    return im
def reach():
    """how far the widest Noun in the photo goes from its own middle, in pixels"""
    far = 0
    for n in O:
        a = np.full((S, S * 2, 3), 7, np.uint8); who(n).on(a, S // 2, 0); x = np.where((a != 7).any(2).any(0))[0]; far = max(far, S - int(x[0]), int(x[-1]) + 1 - S)
    return far
if __name__ == '__main__':
    im = main(); cv2.imwrite(ARGS[0], im, [cv2.IMWRITE_PNG_COMPRESSION, 7]); cv2.imwrite(ARGS[1], cv2.resize(im, (1080, 1350), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6]); print(im.shape, FULL, REST, len(SPOT))
    if len(ARGS) > 2: json.dump(dict(w=W, h=H, size=S, strip=STRIP, half=min(S // 2 + 2, CW // 2 - 1), reach=reach(), taken='2026-12-23T17:28:00-08:00', people=[dict(n=n, name=O[n]['name'], x=SPOT[n][0], y=SPOT[n][1], **(dict(big=1) if n == 10 else {})) for n in sorted(O)], words=dict(x0=80, y0=60, x1=1700, y1=390), chairs=[dict(name='SK', x=SPOT['sk'][0], y=SPOT['sk'][1], big=1)], next=dict(n=N + 1, x=SPOT['next'][0], y=SPOT['next'][1])), open(ARGS[2], 'w'), ensure_ascii=False, separators=(',', ':'))
