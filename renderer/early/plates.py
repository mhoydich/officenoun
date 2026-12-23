"""the sets and the lettering for the boxed lunch show, in either language.   SHOW=zh python3 plates.py"""
import os, sys, math, random, io, base64
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(os.path.dirname(HERE)); sys.path[:0] = [os.path.dirname(HERE), os.path.join(os.path.dirname(HERE), 'penny'), HERE]
from badge import *
from coin import penny
SHOW = os.environ.get('SHOW', 'zh'); ZH = SHOW == 'zh'; OUT = f'/tmp/early/{SHOW}/pl'; os.makedirs(OUT, exist_ok=True)
tx = __import__('text_' + SHOW).X
W, H, SH = 1280, 720, 556; DEEP, SKY, BLUE, VIOLET, GREEN = '#0b1533', '#8fb4ff', '#33488f', '#b79bff', '#5ed06a'
jobs = []; plate = lambda name, body, w=W, h=SH: jobs.append((svg(''.join(body), w, h), w, h, f'{OUT}/{name}.png'))
def Z(x, y, s, z, c=INK, a='start', w=900, sp=None):
    """lettering. chinese is noto, everything else is jost"""
    k = any(ord(q) > 0x2e80 for q in s); sp = (-z * .01 if k else -z * .045) if sp is None else sp
    return f'<text x="{x}" y="{y}" font-family="Jost, Noto Sans CJK SC" font-weight="{w if k else min(w, 700)}" font-size="{z:.1f}" letter-spacing="{sp:.2f}" fill="{c}" text-anchor="{a}">{s}</text>'
wide = lambda s: sum(1.0 if ord(q) > 0x2e80 else .32 if q in " .,:;!'|iljtf" else .555 for q in s)
fit = lambda s, z, w: min(z, w / max(.1, wide(s)))
im = lambda a, x, y, s: f'<image href="{a}" x="{x:.1f}" y="{y:.1f}" width="{s}" height="{s}" {PIX}/>'
P = lambda d, f, more='': f'<path d="{d}" fill="{f}" {more}/>'
rays = lambda cx, cy, r, n, f, o=0: ''.join(P(f'M{cx} {cy}L{cx+r*math.cos(a):.0f} {cy+r*math.sin(a):.0f}L{cx+r*math.cos(a+math.pi/n):.0f} {cy+r*math.sin(a+math.pi/n):.0f}Z', f) for a in [o + 2 * math.pi * k / n for k in range(n)])
rnd = random.Random(23); stars = lambda n, y1, y0=0, f=CREAM, x1=W: ''.join(O(rnd.randint(0, x1), rnd.randint(y0, y1), rnd.choice([1.6, 2.2, 3]), f) for _ in range(n))
arcs = lambda cx, cy, R0, step, cs: ''.join(O(cx, cy, R0 - i * step, c) for i, c in enumerate(cs))
lines = lambda x, y, ls, z, w, c, lh=1.12: [Z(x, y + i * z * lh, l, min(fit(q, z, w) for q in ls), c) for i, l in enumerate(ls)]
def band(name, bg, fg, right=''): return [R(0, 458, W, 98, bg), Z(40, 530, name, 62, fg), Z(1240, 526, right, 34, fg, 'end', 500)]
# ---- the title and the way out
plate('title', [R(0, 0, W, H, '#c92c12'), rays(640, 780, 1500, 24, '#d8432a'), R(0, 560, W, 160, INK), Z(640, 366, tx['title'], fit(tx['title'], 250, 1160), CREAM, 'middle'), R(430, 420, 420, 10, SUN), Z(640, 506, tx['sub'], fit(tx['sub'], 52, 1100), CREAM, 'middle', 500), Z(640, 660, tx['chan'], 56, SUN, 'middle')], W, H)
plate('end', [R(0, 0, W, H, SUN), rays(980, 760, 1500, 22, '#ffc64c')] + lines(54, 210, tx['end'], 176, 800, INK, 1.02) + [Z(60, 470 + i * 62, l, 46, INK, 'start', 500) for i, l in enumerate(tx['end2'])] + [Z(60, 660, tx['voices'], 32, INK, 'start', 500)], W, H)
# ---- the desk: a red room with a round window, and a gold strip
plate('desk', [R(0, 0, W, SH, '#a8200b'), arcs(286, 270, 330, 44, ('#b92611', '#c92c12', '#d8432a', '#e35c3f')), ''.join(R(560 + i * 90, 0, 3, 458, '#96190a') for i in range(9))] + band(tx['desk'], INK, CREAM) + [R(0, 452, W, 8, SUN)])
PW, PH = 640, 372
def panel(name, bg, words, pic='', col=INK, z=118):
    n = len(words); w = 372 if pic else PW - 68; zz = min(fit(q, z, w) for q in words); y0 = PH / 2 - (n - 1) * zz * .56 + zz * .36; plate('p_' + name, [R(0, 0, PW, PH, bg), pic] + [Z(34, y0 + i * zz * 1.12, q, zz, col) for i, q in enumerate(words)], PW, PH)
big = lambda a, s=300: im(a, PW - s - 12, PH - s, s)
def crop(name, src, x0, y0, w0):
    a = Image.open(src).convert('RGB').crop((x0, y0, x0 + w0, y0 + round(w0 * PH / PW))).resize((PW, PH), Image.LANCZOS); b = io.BytesIO(); a.save(b, 'PNG'); plate('p_' + name, [f'<image href="data:image/png;base64,{base64.b64encode(b.getvalue()).decode()}" x="0" y="0" width="{PW}" height="{PH}"/>'], PW, PH)
C = '/tmp/live/public/live/cards/'
panel('hs', '#c92c12', tx['hs'], '', CREAM, 150)
crowd = [('crt-bsod', 'red', 'black'), ('robot', 'gold', 'red'), ('fax-machine', 'computerblue', 'red'), ('laptop', 'teal', 'black'), ('calculator', 'purple', 'yellow-saturated'), ('boombox', 'orange', 'blue'), ('microwave', 'green', 'red'), ('cassettetape', 'magenta', 'black')]
plate('p_who', [R(0, 0, PW, PH, SKY)] + [im(N(h, 'body-' + b, 'none', 'square-' + g), 18 + (i % 4) * 154, 18 + (i // 4) * 178, 144) for i, (h, b, g) in enumerate(crowd)] + [R(0, 162, PW, 6, INK), R(0, 340, PW, 32, INK)], PW, PH)
crop('book', C + 'page-one-15-uni.png', 0, 40, 1600)
DN = tx.get('dinner') or (('hefan.png', 40, 470, 1520) if ZH else ('holiday-special.png', 40, 616, 1520)); crop('dinner', C + DN[0], *DN[1:])
rows = tx['names']
for hi in range(len(rows)): plate(f'p_names{hi}', [R(0, 0, PW, PH, '#f7f3e8'), R(20, 16 + hi * 58, 596, 56, SUN)] + [v for i, (a, b) in enumerate(rows) for v in (T(76, 58 + i * 58, a, 32, 600, INK, 'end', fam='Plex', sp=-1), Z(104, 58 + i * 58, b, 42, INK), R(98, 70 + i * 58, 508, 4, INK))], PW, PH)
panel('ad', SUN, tx['ad'], big(N('film-strip', 'body-red', 'none', 'square-black')), z=128)
panel('back', MINT, tx['back'], big(N('mouse', 'body-computerblue', 'accessory-tie-red', 'square-black')), z=110)
def hire():
    a = Image.open(C + 'lilika.png').convert('RGB').crop((226, 306, 1386, 1716)).resize((293, 356), Image.LANCZOS); b = io.BytesIO(); a.save(b, 'PNG'); plate('p_lilika', [R(0, 0, PW, PH, GREEN), f'<image href="data:image/png;base64,{base64.b64encode(b.getvalue()).decode()}" x="336" y="8" width="293" height="356"/>'] + lines(34, 180 if len(tx['hire']) > 1 else 210, tx['hire'], 100, 300, INK), PW, PH)
hire(); crop('receipt', C + 'n4-tenth.png', 60, 602, 1480)
panel('coin', CREAM, tx['coin'], big(N('goldcoin', 'body-grayscale-7', 'accessory-tie-red', 'square-red')), z=128)
panel('quiz', PINK, tx['quiz'], big(N('bubble-speech', 'body-red', 'none', 'square-black')), z=118)
if 'today' in tx: plate('p_today', [R(0, 0, PW, PH, DEEP)] + [v for i, (a, b) in enumerate(tx['today']) for v in (R(14, 14 + i * 88, PW - 28, 80, SUN if i == 0 else '#22336f'), T(40, 70 + i * 88, a, 46, 600, INK if i == 0 else CREAM, fam='Plex', sp=-1.6), Z(214, 70 + i * 88, b, 45, INK if i == 0 else CREAM))], PW, PH)
panel('bye', SUN, tx['bye'], big(N('mailbox', 'body-gold', 'accessory-tie-red', 'square-black')), z=128)
# ---- the label
lab = lambda rows: [R(14, 16, 790, 372, '#070d22'), R(0, 0, 790, 372, '#fffdf6'), f'<rect x="12" y="12" width="766" height="348" fill="none" stroke="{INK}" stroke-width="7"/>'] + rows
plate('lab1', lab([Z(40, 104, tx['lab'][0], fit(tx['lab'][0], 92, 700), INK), R(40, 134, 710, 16, INK), Z(40, 222, 'office noun', 60, INK), Z(750, 222, '1', 60, INK, 'end'), R(40, 244, 710, 5, INK), Z(40, 316, 'team moon', 60, INK), Z(750, 316, '1', 60, INK, 'end')]), 806, 390)
plate('lab2', lab([v for i, (a, b) in enumerate(tx['lab2']) for v in (Z(40, 84 + i * 80, a, 52, INK, 'start', 500), Z(750, 86 + i * 80, b, 56, INK, 'end'), R(40, 104 + i * 80, 710, 5, INK))]), 806, 390)
plate('lab3', lab(lines(40, 150, tx['lab3'], 104, 700, '#c92c12', 1.1)), 806, 390)
# ---- the money room: a grid, and a strip of gold
plate('market', [R(0, 0, W, SH, '#0f1b45')] + [R(420, 40 + k * 82, 820, 2, '#2a3b7d') for k in range(6)] + [R(420 + k * 137, 40, 2, 410, '#1d2c62') for k in range(7)] + [arcs(246, 280, 210, 34, ('#142457', '#1a2d6b', '#22367f'))] + band(tx['market'], DEEP, SUN) + [T(1240, 522, '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu', 26, 600, CREAM, 'end', fam='Plex', sp=-.6), R(0, 452, W, 8, SUN)])
plate('scale', [R(0, 0, 830, 410, '#0f1b45'), R(60, 14, 250, 396, SUN), Z(185, 116, tx['goal'][0], 50, INK, 'middle'), Z(185, 176, tx['goal'][1], 44, INK, 'middle', 500), R(430, 409, 250, 1, CORAL), Z(555, 260, tx['goal'][2], 50, CREAM, 'middle'), Z(555, 318, tx['goal'][3], 42, CREAM, 'middle', 500), Z(555, 382, tx['goal'][4], 28, '#ffb3a3', 'middle', 500)], 830, 410)
plate('own', [R(14, 16, 790, 300, '#070d22'), R(0, 0, 790, 300, CREAM)] + lines(40, 116, tx['own'], 78, 710, INK, 1.24), 806, 318)
# ---- the moon
plate('sky', [R(0, 0, W, SH, INK), stars(150, SH), O(880, 278, 262, '#1b2b66'), O(880, 278, 240, '#ffeecb'), ''.join(O(880 + a, 278 + b, c, '#ecd6a4') for a, b, c in ((-118, -88, 44), (70, -136, 27), (138, 10, 54), (-160, 76, 23), (54, 158, 31), (-70, 178, 20), (170, -94, 18)))])
for i, (a, b) in enumerate(tx['moon']): plate(f'm{i}', [Z(236, 158, a, fit(a, 140, 420), INK, 'middle'), Z(236, 218, b, fit(b, 40, 396), INK, 'middle', 500)], 472, 260)
# ---- the commercial. fan art of real froggos: the drawings belong to their artist
Y = '/home/claude/pointcast/public/chain/posters/yoga-club/art/'
def pose(k, bg, fg, ls, n, no):
    a = Image.open(Y + k + '.png').convert('RGB').crop((0, 0, 1080, 1080)).resize((SH, SH), Image.LANCZOS); a.save(f'{OUT}/y_{k}.jpg', quality=95)
    plate('yt_' + k, [R(0, 0, W - SH, SH, bg), rays(W - SH, SH, 1000, 18, '#ffffff').replace('fill="#ffffff"', 'fill="#ffffff" opacity=".10"')] + lines(44, 278 - (len(ls) - 1) * 84, ls, 168, 636, fg, 1.1) + [Z(46, 508, n, 40, fg, 'start', 500), Z(W - SH - 34, 508, no, 40, fg, 'end', 500), f'<rect x="{W-SH-150}" y="28" width="116" height="56" rx="8" fill="none" stroke="{fg}" stroke-width="5"/>', Z(W - SH - 92, 68, tx['adtag'], 34, fg, 'middle')], W - SH, SH)
for k, bg, fg, ls, n, no in tx['poses']: pose(k, bg, fg, ls, n, no)
def wall():
    s = [R(0, 0, W, SH, '#f6b21b')]
    for i, k in enumerate(('YC02', 'YC03', 'YC04', 'YC06', 'YC08')): a = Image.open(Y + k + '.png').convert('RGB').crop((0, 0, 1080, 1080)).resize((256, 256), Image.LANCZOS); b = io.BytesIO(); a.save(b, 'JPEG', quality=92); s.append(f'<image href="data:image/jpeg;base64,{base64.b64encode(b.getvalue()).decode()}" x="{i*256}" y="0" width="256" height="256"/>')
    return s + [R(0, 256, W, 10, INK), Z(640, 410, tx['club'][0], fit(tx['club'][0], 170, 1180), INK, 'middle'), Z(640, 500, tx['club'][1], fit(tx['club'][1], 48, 1100), INK, 'middle', 500)]
plate('yclub', wall()); plate('yfine', [R(0, 0, W, SH, INK)] + [Z(60, 92 + i * 62, l, 42, CREAM, 'start', 500) for i, l in enumerate(tx['fine'])] + [Z(60, 510, 'pointcast.xyz/chain/posters/yoga-club', 46, SUN)])
# ---- the tezos desk: a pale blue room, and a mouse
plate('tez', [R(0, 0, W, SH, SKY), ''.join(R(0, 60 + i * 80, W, 4, '#7da5f5') for i in range(5)), arcs(246, 280, 210, 34, ('#a9c5ff', '#bdd2ff', '#d2e0ff'))] + band(tx['tez'], INK, CREAM, tx['tezr']) + [R(0, 452, W, 8, CORAL)])
card = lambda bg, body: [R(14, 16, 720, 388, '#4d74c9'), R(0, 0, 720, 388, bg)] + body
def tc(name, bg, a, b, c, col=INK, z=196, x=''): plate('t_' + name, card(bg, [Z(40, 200, a, fit(a, z, 640), col), Z(44, 300, b, fit(b, 54, 632), col), Z(44, 356, c, fit(c, 38, 632), col, 'start', 500), x]), 736, 406)
for k, v in tx['tezcards'].items(): tc(k, *v)
door = R(470, 20, 200, 368, '#7a3a18') + R(486, 36, 168, 352, '#96471f') + R(506, 58, 128, 130, '#7a3a18') + R(506, 212, 128, 150, '#7a3a18') + O(632, 204, 11, SUN) + ''.join(P(f'M{440-i*26} {150-i*10}q-16 40 0 80', 'none', f'stroke="{CREAM}" stroke-width="9" stroke-linecap="round"') for i in range(3))
a, b, c = tx['knock']; plate('t_knock', card('#1c7a68', [door, Z(40, 150, a[0], fit(a[0], 92, 340), CREAM), Z(40, 244, a[1], fit(a[1], 92, 340), CREAM), Z(44, 316, b, fit(b, 44, 330), CREAM), Z(44, 360, c, fit(c, 34, 330), CREAM, 'start', 500)]), 736, 406)
plate('t_cats', card('#ffd994', [R(0, 190, 720, 5, INK), R(0, 383, 720, 5, INK)]), 736, 406)
giraffe = lambda: ''.join(R(x, y, w, h, c) for x, y, w, h, c in ((30, 250, 12, 118, '#c98a2b'), (60, 250, 12, 118, '#b57637'), (112, 250, 12, 118, '#c98a2b'), (140, 250, 12, 118, '#b57637'), (24, 190, 132, 66, '#f2c230'), (128, 0, 30, 200, '#f2c230'))) + ''.join(R(x, y, w, h, '#a8641c') for x, y, w, h in ((36, 200, 24, 18), (74, 222, 26, 20), (104, 196, 18, 16), (62, 198, 10, 10), (134, 20, 14, 18), (142, 62, 14, 20), (132, 104, 14, 18), (142, 146, 12, 18), (30, 356, 12, 12), (60, 356, 12, 12), (112, 356, 12, 12), (140, 356, 12, 12), (12, 196, 12, 40)))
plate('giraffe', ['<g transform="scale(.62 1)">' + giraffe() + '</g>'], 112, 368)
plate('b_fine', [f'<path d="M12 12H288V110H190L150 146L144 110H12Z" fill="#fff" stroke="{INK}" stroke-width="12" stroke-linejoin="round"/>', Z(150, 84, tx['imfine'], fit(tx['imfine'], 58, 240), INK, 'middle')], 300, 160)
# ---- outside, and the window
def scene(k): d = base64.b64encode(open(f'/tmp/news/out_{k}.png', 'rb').read()).decode(); plate('win_' + k, [R(0, 0, W, SH, '#1c7a68'), arcs(246, 280, 210, 34, ('#23907b', '#2ba58d', '#3bbaa1')), R(452, 30, 790, 408, '#0f4a40'), R(440, 18, 790, 408, CREAM), f'<image href="data:image/png;base64,{d}" x="456" y="34" width="758" height="376"/>'] + band(tx['out'], '#0f4a40', SUN, 'officenoun.xyz/outside'))
scene('a'); scene('b')
if 'note' in tx:
    a = Image.open(C + tx.get('seeds', 'seeds.png')).convert('RGB').crop((0, 600, 1600, 1394)).resize((758, 376), Image.LANCZOS); a.save('/tmp/news/out_seeds.png'); scene('seeds')
    plate('win_note', [R(0, 0, W, SH, '#1c7a68'), arcs(246, 280, 210, 34, ('#23907b', '#2ba58d', '#3bbaa1')), R(452, 30, 790, 408, '#0f4a40'), R(440, 18, 790, 408, PAPER)] + lines(486, 176, tx['note'], 84, 700, INK, 1.16) + [Z(486, 356, tx['noteby'], 50, '#c92c12')] + band(tx['out'], '#0f4a40', SUN, 'officenoun.xyz/outside'))
if 'bday' in tx: panel('bday', PINK, tx['bday'], big(N('cake', 'body-teal', 'none', 'square-black'), 262), z=96)
if 'comm' in tx: panel('comm', MINT, tx['comm'], big(N('film-35mm', 'body-red', 'none', 'square-black'), 270), z=92)
# ---- the beach
plate('beach', [R(0, 0, W, 330, INK), stars(80, 230), R(0, 236, W, 40, BLUE), R(0, 276, W, 26, '#8a5fa8'), R(0, 302, W, 14, PINK), ''.join(R(1034 + i * 62, 60 + i * 10, 20, 256 - i * 10, DEEP) + R(1030 + i * 62, 60 + i * 10, 28, 8, DEEP) for i in range(3)), R(990, 288, 290, 28, DEEP), R(0, 316, W, 160, '#1f3a86')])
plate('sand', [P(f'M0 470C300 430 860 432 1280 462V{SH}H0Z', '#e9c68a'), P('M0 522C360 502 900 508 1280 526V556H0Z', '#dcb473'), Z(40, 540, tx['beach'], 52, INK)])
def fact(name, a, b, bg=CREAM, fg=INK): plate('f_' + name, [R(8, 10, 600, 190, DEEP), R(0, 0, 600, 190, bg), Z(28, 112, a, fit(a, 104, 544), fg), Z(30, 164, b, fit(b, 38, 546), fg, 'start', 500)], 612, 202)
fact('tide', *tx['tide'], SKY)
# ---- the question
plate('ask', [R(0, 0, W, SH, PINK), rays(330, 300, 1500, 20, '#ffb3c1')] + band(tx['qband'], '#c92c12', CREAM, tx['qwhere']))
for k, ls in tx['q'].items(): plate('q_' + k, lines(0, 130, ls, 150, 620, INK, 1.12), 640, 420)
if __name__ == '__main__': shoot(jobs); print(len(jobs), 'plates')
