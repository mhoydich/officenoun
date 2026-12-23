"""the sets, the panels over her shoulder, the letters and the lettering.   python3 plates.py"""
import os, sys, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(os.path.dirname(HERE)); sys.path[:0] = [os.path.dirname(HERE), HERE]
from badge import *
OUT = '/tmp/news/pl'; os.makedirs(OUT, exist_ok=True)
W, H, SH = 1280, 720, 556; PURPLE = '#8a5fa8'; DEEP = '#0b1533'; SKY = '#8fb4ff'
jobs = []
def plate(name, body, w=W, h=SH): jobs.append((svg(''.join(body), w, h), w, h, f'{OUT}/{name}.png'))
P = lambda d, f, more='': f'<path d="{d}" fill="{f}" {more}/>'
im = lambda a, x, y, s: f'<image href="{a}" x="{x}" y="{y}" width="{s}" height="{s}" {PIX}/>'
fit = lambda s, z, w, k=.485: min(z, w / (len(s) * k))
rays = lambda cx, cy, r, n, f, o=0: ''.join(P(f'M{cx} {cy}L{cx+r*math.cos(a):.0f} {cy+r*math.sin(a):.0f}L{cx+r*math.cos(a+math.pi/n):.0f} {cy+r*math.sin(a+math.pi/n):.0f}Z', f) for a in [o + 2 * math.pi * k / n for k in range(n)])
rnd = random.Random(5); stars = lambda n, y1, y0=0, f=CREAM: ''.join(O(rnd.randint(0, W), rnd.randint(y0, y1), rnd.choice([1.6, 2.2, 3]), f) for _ in range(n))
# the title, and the way out
plate('title', [R(0, 0, W, H, INK), rays(640, 900, 1500, 22, '#1b2b66'), T(640, 330, 'the holiday special.', 142, 700, CREAM, 'middle', sp=-6.4), R(300, 372, 680, 10, CORAL), T(640, 452, 'a television show, and a small dinner', 58, 500, SUN, 'middle', sp=-1.4)], W, H)
plate('end', [R(0, 0, W, H, SUN), rays(980, 760, 1500, 22, '#ffc64c'), T(54, 196, 'dinner?', 196, 700, INK, sp=-9.4), T(54, 372, 'just ask.', 196, 700, INK, sp=-9.4), T(62, 462, 'reply on x with a solana address.', 52, 500, INK, sp=-1.2), T(62, 526, "it's free, one each.", 52, 500, INK, sp=-1.2), T(62, 640, 'the voices are a computer. the phone book is real.', 36, 500, INK, sp=-.6)], W, H)
# the desk
plate('desk', [R(0, 0, W, SH, '#22336f'), O(300, 300, 262, '#2c4085'), O(300, 300, 214, '#33488f'), ''.join(R(x, 0, 5, 440, '#1d2c62') for x in range(40, 1280, 124)), R(0, 440, W, 18, CREAM), R(0, 458, W, 98, CORAL), T(40, 532, 'the holiday special.', 74, 700, CREAM, sp=-3.4), T(1240, 524, 'office noun, live', 40, 500, CREAM, 'end', sp=-.8)])
PW, PH = 640, 372
def panel(name, bg, words, pic='', col=INK, z=118, x=34, top=None):
    n = len(words); zz = min([z] + [fit(w, z, (PW - 68) if not pic else 372) for w in words]); y0 = top or (PH / 2 - (n - 1) * zz * .47 + zz * .3); plate('p_' + name, [R(0, 0, PW, PH, bg), pic] + [T(x, y0 + i * zz * .94, w, zz, 700, col, sp=-zz * .045) for i, w in enumerate(words)], PW, PH)
big = lambda a, s=300: im(a, PW - s - 12, PH - s, s)
KENZO = N('wave', 'body-orange', 'sunset', 'square-blue'); pic = lambda h: uri(Image.fromarray(folk.spr(h)[:, :, [2, 1, 0, 3]]))
panel('hello', SUN, ['most of it', 'happened.'], z=130)
# ---- the holiday special
C = '/tmp/live/public/live/cards/'
panel('hs', '#c92c12', ['the holiday', 'special.'], '', CREAM, z=124)
sys.path.insert(0, os.path.join(os.path.dirname(HERE), 'penny'))
from coin import penny
panel('robot2', '#b79bff', ['the back', 'room.'], big(N('robot', 'body-gold', 'tie-black-on-white', 'square-black')), z=100)
panel('chat', SKY, ['say', 'hello.'], big(N('bubble-speech', 'body-red', 'none', 'square-black')), z=128)
panel('cents', MINT, ['two', 'cents.'], penny(470, 128, 104, 'brain', 'ONE CENT', 'OFFICE NOUN', '2026', -10, shadow=False) + penny(536, 262, 104, 'queencrown', 'ONE CENT', 'NOUNS MONEY', '2026', 9, shadow=False), z=122)
panel('idea', '#b79bff', ['a good', 'idea.'], big(uri(Image.fromarray(folk.spr('chen77033')[:, :, [2, 1, 0, 3]]))), z=98)
panel('label', PAPER, ['the', 'label.'], big(N('microwave', 'body-red', 'none', 'square-black')), z=128)
panel('bday', PINK, ['thursday.'], big(N('cake', 'body-teal', 'none', 'square-black'), 262), z=96)
def crop(name, src, x0, y0, w0):
    import base64, io; a = Image.open(C + src).convert('RGB').crop((x0, y0, x0 + w0, y0 + round(w0 * PH / PW))).resize((PW, PH), Image.LANCZOS); b = io.BytesIO(); a.save(b, 'PNG'); plate('p_' + name, [f'<image href="data:image/png;base64,{base64.b64encode(b.getvalue()).decode()}" x="0" y="0" width="{PW}" height="{PH}"/>'], PW, PH)
crop('book', 'directory-page-one.png', 0, 40, 1600); crop('l3', 'page-one-kenzo.png', 60, 290, 900); crop('l12', 'page-one-no12.png', 60, 640, 900); crop('post', 'postage.png', 30, 590, 1540); crop('dinner', 'holiday-special.png', 40, 596, 1520); crop('evolved', 'evolved.png', 0, 960, 1600); import json, re
BG = json.load(open('/tmp/news/badges.json')); plate('p_pets', [R(0, 0, PW, PH, '#5ed06a')] + [re.sub(r'width="1200" height="1500">', f'x="{14+i*206}" y="58" width="200" height="250">', b, count=1) for i, b in enumerate(BG)], PW, PH)
def names():
    rows = [('3', 'Kenzo'), ('4', 'hakuna_matata'), ('5', 'Qlamb'), ('6', 'VanExile'), ('12', 'NO.12')]; o = [R(0, 0, PW, PH, '#f7f3e8')]
    for i, (a, b) in enumerate(rows): y = 62 + i * 68; o += [T(76, y, a, 34, 600, INK, 'end', fam='Plex', sp=-1), T(104, y, b, 52, 700, INK, sp=-2.2), R(98, y + 14, 508, 4, INK)]
    plate('p_names', o, PW, PH)
names()
lab = lambda rows: [R(0, 0, 790, 372, '#fffdf6'), f'<rect x="12" y="12" width="766" height="348" fill="none" stroke="{INK}" stroke-width="7"/>'] + rows
plate('lab1', lab([T(40, 108, 'holiday facts', 104, 700, INK, sp=-5.2), R(40, 138, 710, 16, INK), T(40, 224, 'office noun', 62, 700, INK, sp=-2.6), T(750, 224, '1', 62, 700, INK, 'end'), R(40, 244, 710, 5, INK), T(40, 316, 'team moon', 62, 700, INK, sp=-2.6), T(750, 316, '1', 62, 700, INK, 'end')]), 790, 372)
plate('lab2', lab([v for i, (a, b) in enumerate((('promises', '0'), ('things to sign', '0'), ('friends you have to tag', '0'), ('added sugar', '0g'))) for v in (T(40, 86 + i * 80, a, 58, 500, INK, sp=-2.2), T(750, 86 + i * 80, b, 58, 700, INK, 'end'), R(40, 104 + i * 80, 710, 5, INK))]), 790, 372)
plate('lab3', lab([T(40, 142, 'not a significant', 92, 700, '#c92c12', sp=-4.4), T(40, 238, 'source of', 92, 700, '#c92c12', sp=-4.4), T(40, 334, 'income.', 92, 700, '#c92c12', sp=-4.4)]), 790, 372)
panel('hello2', SUN, ['things kept', 'happening.'], z=118)
def art(name, src, y0, size=1024, box=None):
    import base64, io; a = Image.open(src).convert('RGB'); w, h = a.size; ch = round(w * PH / PW); a = a.crop((0, y0, w, y0 + ch)).resize((PW, PH), Image.LANCZOS); b = io.BytesIO(); a.save(b, 'PNG'); plate('p_' + name, [f'<image href="data:image/png;base64,{base64.b64encode(b.getvalue()).decode()}" x="0" y="0" width="{PW}" height="{PH}"/>'], PW, PH)
art('santa', '/tmp/santa/53498.png', 60); art('beach', '/tmp/santa/53500.png', 300); art('elves', '/tmp/santa/53501.png', 400); art('cat', '/tmp/santa/53502.png', 420); art('saved', '/tmp/live/public/live/cards/saved.jpg', 640)
panel('jury', '#b79bff', ['juror', 'no. 12.'], big(uri(Image.fromarray(folk.spr('skllzarmy')[:, :, [2, 1, 0, 3]]))), z=120)
panel('music', '#ff9fb0', ['a new', 'band.'], big(N('stapler', 'body-teal', 'none', 'square-black')), z=128)
panel('chairs', MINT, ['2,500', 'chairs.'], big(N('chair' if False else 'frog', 'body-green', 'none', 'square-red'), 260), z=118)
panel('free', MINT, ['not', 'guilty.'], big(N('pineapple', 'body-teal', 'tie-black-on-white', 'square-blue')))
panel('surf', SKY, ['the', 'surf.'], big(KENZO))
panel('weather', PINK, ['the', 'weather.'], big(N('cloud', 'body-bluegrey', 'tie-red', 'square-black'), 260), z=104)
panel('moon', INK, ['the', 'moon.'], O(480, 186, 132, '#ffeecb') + ''.join(O(480 + a, 186 + b, c, '#ecd6a4') for a, b, c in ((-60, -46, 26), (38, -74, 16), (66, 8, 34), (-20, 36, 20), (-84, 40, 13), (28, 78, 18))), CREAM, 128)
panel('coin', CREAM, ['the', 'coin.'], big(N('goldcoin', 'body-grayscale-7', 'tie-red', 'square-red')), z=128)
panel('robot', '#b79bff', ['late.'], big(N('robot', 'body-gold', 'tie-black-on-white', 'square-black')), z=150)
panel('tree', '#1c7a68', ['a', 'tree.'], big(N('fir', 'body-red', 'none', 'square-yellow-saturated')), CREAM, 138)
panel('bye', SUN, ['write', 'in.'], big(N('mailbox', 'body-gold', 'tie-red', 'square-black')), z=138)
HAT = P('M10 74Q100 96 190 74Q186 58 146 56L138 14Q100 0 62 14L54 56Q14 58 10 74Z', '#ff5f3f') + P('M55 52Q100 64 145 52L142 38Q100 50 58 38Z', INK)
panel('traffic', SUN, ['traffic.'], big(N('horse-deepfried', 'body-gold', 'none', 'square-black')), z=104)
panel('lost', MINT, ['lost and', 'found.'], '<g transform="translate(400 210) rotate(-14) scale(1.12)">' + HAT + '</g>', z=100)
panel('history', '#c92c12', ['1882.'], ''.join(O(438 + (i % 5) * 42, 70 + (i // 5) * 58, 14, ('#fbf8f0', '#8fb4ff', '#ff9fb0')[i % 3]) for i in range(25)), CREAM, 134)
panel('violet', INK, ['the', 'violet one.'], ''.join(P(f'M470 190L{470+300*math.cos(a):.0f} {190+300*math.sin(a):.0f}L{470+300*math.cos(a+.16):.0f} {190+300*math.sin(a+.16):.0f}Z', '#3b3a78') for a in [q * math.pi / 9 for q in range(18)]) + R(452, 74, 36, 40, '#1c7a68') + '<ellipse cx="470" cy="190" rx="74" ry="92" fill="#b79bff"/><ellipse cx="444" cy="152" rx="14" ry="27" fill="#fff" opacity=".8" transform="rotate(20 444 152)"/>', CREAM, z=96)
panel('pond', '#4bea69', ['the', 'pond.'], big(N('frog', 'body-green', 'none', 'square-red')), z=128)
# letters, with the writer as the stamp
def letter(name, words, who, art, z=84):
    st = 176; x, y = PW - st - 34, 30; dots = ''.join(O(x + k * st / 9, y + e * st, 8, PAPER) + O(x + e * st, y + k * st / 9, 8, PAPER) for k in range(10) for e in (0, 1)); zz = min([z] + [fit(w, z, 372 if i < 2 else 560, .47) for i, w in enumerate(words)])
    plate('p_' + name, [R(0, 0, PW, PH, PAPER), ''.join(R(34, 96 + k * 62, 372 if k < 2 else 572, 2, '#d8d0bd') for k in range(5)), R(x, y, st, st, MINT), dots, im(art, x + 16, y + 16, st - 32), P(f'M{x-172} {y+36}q30 -24 60 0t60 0t60 0M{x-172} {y+64}q30 -24 60 0t60 0t60 0M{x-172} {y+92}q30 -24 60 0t60 0t60 0', 'none', f'stroke="{INK}" stroke-width="5" opacity=".55"')] + [T(34, 206 + (i - (len(words) - 1) / 2 + .5) * zz * .98, w, zz, 700, INK, sp=-zz * .04) for i, w in enumerate(words)] + [T(34, 344, who, 34, 600, CORAL, fam='Plex', sp=-.6)], PW, PH)
letter('scale', ['fix the', 'scale.'], '@epoppd', pic('epoppd'))
letter('jobs', ['could we do', 'paid jobs?'], '@kmhoydich', KENZO, 76)
letter('gene', ['can the bots', 'be conscious?'], '@Gene_usdt', pic('Gene_usdt'), 70)
letter('no12', ['are you a', 'human or ai?'], '@chen77033', pic('chen77033'), 76)
letter('kenzo', ['who', 'guessed?'], '@kmhoydich', KENZO)
letter('imd', ['how are you', 'different?'], '@kmhoydich', KENZO, 78)
letter('ethan', ['to the', 'moon.'], '@epoppd', pic('epoppd'))
letter('rose', ['are these', 'riddles?'], '@rcnouns', pic('rcnouns'))
letter('island', ['i think i have', 'an idea.'], '@lewodro', pic('lewodro'), 70)
letter('romero', ["what's team", 'moon?'], '@thefastestrun', pic('thefastestrun'), 80)
letter('confused', ['totally confused,', 'yet a lot of fun.'], '@paraxenod', pic('paraxenod'), 66)
def board(k):
    rows = [('8:00', 'the grievance desk'), ('12:00', 'the fishbowl'), ('3:11', 'low tide'), ('5:28', 'the moon')]; o = [R(0, 0, PW, PH, DEEP)]
    for i, (t, w) in enumerate(rows): y = 14 + i * 88; on = i == k; o += [R(14, y, PW - 28, 80, SUN if on else '#1b2b66' if i > k else '#22336f'), T(40, y + 56, t, 46, 600, INK if on else CREAM, fam='Plex', sp=-1.6), T(214, y + 56, w, 45, 700, INK if on else CREAM, sp=-1.7)]
    plate(f'p_next{k}', o, PW, PH)
for k in range(4): board(k)
# court
fl = 470; col = lambda x: R(x, 0, 74, fl, '#3d549f') + R(x - 14, 0, 102, 24, '#4a62b3') + R(x - 14, fl - 24, 102, 24, '#4a62b3')
stand = lambda x, w, hh, k, d, t, tc=INK: R(x, fl - hh, w, hh, k) + R(x - 10, fl - hh, w + 20, 18, d) + T(x + w / 2, fl - hh / 2 + 26, t, 40, 700, tc, 'middle', sp=-1)
plate('court', [R(0, 0, W, SH, '#33488f'), col(30), col(470), col(1176), stand(560, 236, 76, CORAL, '#d8482b', 'the judge', CREAM), stand(880, 320, 112, CREAM, '#e7cf9a', 'the pizza'), R(0, fl, W, SH - fl, '#22336f'), T(40, fl + 62, 'the courthouse', 52, 700, SUN, sp=-2)])
bub = lambda lines, w, h, z: [f'<path d="M12 12H{w-12}V{h-60}H{w*.80:.0f}L{w*.82:.0f} {h-10}L{w*.62:.0f} {h-60}H12Z" fill="#fff" stroke="{INK}" stroke-width="12" stroke-linejoin="round"/>'] + [T(w / 2, 36 + z * .82 + i * z, l, z, 700, INK, 'middle', sp=-z * .04) for i, l in enumerate(lines)]
plate('b_home', bub(["i'd like to", 'go home.'], 460, 226, 62), 460, 226); plate('b_never', bub(["nobody's ever", 'asked me before.'], 520, 226, 60), 520, 226); plate('b_warm', bub(["i don't mind.", 'i was cold.'], 440, 226, 60), 440, 226)
# el porto
plate('beach', [R(0, 0, W, 330, INK), stars(70, 230), R(0, 236, W, 40, '#33488f'), R(0, 276, W, 26, PURPLE), R(0, 302, W, 14, PINK), ''.join(R(1034 + i * 62, 60 + i * 10, 20, 256 - i * 10, DEEP) + R(1030 + i * 62, 60 + i * 10, 28, 8, DEEP) for i in range(3)), R(990, 288, 290, 28, DEEP), R(0, 316, W, 160, '#1f3a86')])
plate('sand', [P(f'M0 470C300 430 860 432 1280 462V{SH}H0Z', '#e9c68a'), P('M0 522C360 502 900 508 1280 526V556H0Z', '#dcb473'), T(40, 540, 'el porto', 56, 700, INK, sp=-2.4)])
def fact(name, a, b, bg=CREAM, fg=INK): plate('f_' + name, [R(8, 10, 560, 190, DEEP), R(0, 0, 560, 190, bg), T(28, 112, a, fit(a, 110, 504, .5), 700, fg, sp=-4.6), T(30, 164, b, fit(b, 38, 506, .46), 500, fg, sp=-.8)], 572, 202)
fact('feet', '4 to 7 feet', 'west and south swell'); fact('water', '70 degrees', 'the water, in december', SUN); fact('tide', '7:44 and 3:11', 'high 7.2 feet, then low minus 1.8', SKY); fact('rip', 'rip currents: high', 'through wednesday. stay on the sand.', RED, CREAM)
# the window
plate('window', [R(0, 0, W, SH, '#2c4085'), R(440, 34, 800, 420, CREAM), R(456, 50, 768, 388, INK), P('M456 400C640 372 980 372 1224 404V438H456Z', '#22336f'), ''.join(R(500 + i * 96, 330 + (i * 37) % 50, 62, 70, '#1b2b66') + ''.join(R(508 + i * 96 + (q % 3) * 17, 342 + (i * 37) % 50 + (q // 3) * 18, 9, 9, SUN if (i * 7 + q) % 3 else '#33488f') for q in range(9)) for i in range(8)), R(0, 470, W, 86, '#22336f'), T(40, 532, 'a window on the 13th floor', 52, 700, SUN, sp=-2)])
def scene(k):
    import base64; d = base64.b64encode(open(f'/tmp/news/out_{k}.png', 'rb').read()).decode(); plate('win_' + k, [R(0, 0, W, SH, '#2c4085'), R(440, 34, 800, 420, CREAM), f'<image href="data:image/png;base64,{d}" x="456" y="50" width="768" height="388"/>', R(0, 470, W, 86, '#22336f'), T(40, 532, 'the outside department', 52, 700, SUN, sp=-2)])
scene('a'); scene('b')
plate('frame', [R(832, 34, 16, 420, CREAM), R(440, 236, 800, 14, CREAM), R(440, 34, 800, 16, CREAM), R(440, 438, 800, 16, CREAM), R(440, 34, 16, 420, CREAM), R(1224, 34, 16, 420, CREAM)])
plate('hat', [P('M10 74Q100 96 190 74Q186 58 146 56L138 14Q100 0 62 14L54 56Q14 58 10 74Z', CORAL), P('M55 52Q100 64 145 52L142 38Q100 50 58 38Z', INK)], 200, 96)
fact('53', '52 degrees', 'very clear. gusts to 22')
# the moon
plate('sky', [R(0, 0, W, SH, INK), stars(150, SH), O(900, 292, 236, '#ffeecb'), ''.join(O(900 + a, 292 + b, c, '#ecd6a4') for a, b, c in ((-118, -88, 44), (70, -136, 27), (128, 10, 58), (-150, 76, 23), (54, 150, 31), (-70, 178, 20), (170, -84, 18)))])
for i, (a, b) in enumerate((('hello.', "it's about me"), ('$2,000', 'all of it together'), ('one each', 'free. look at it'), ('5:28', 'tomorrow, pacific time'))): plate(f'm{i}', [T(236, 158, a, fit(a, 150, 420, .58), 700, INK, 'middle', sp=-6), T(236, 214, b, fit(b, 40, 396, .46), 500, INK, 'middle', sp=-.8)], 472, 260)
# the market
plate('market', [R(0, 0, W, SH, '#0f1b45')] + [R(420, 60 + k * 78, 820, 2, '#2a3b7d') for k in range(6)] + [R(420 + k * 137, 60, 2, 392, '#1d2c62') for k in range(7)] + [R(0, 470, W, 86, DEEP), T(40, 532, 'the coin', 52, 700, SUN, sp=-2), T(1240, 526, '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu', 27, 600, CREAM, 'end', fam='Plex', sp=-.6)])
plate('mk', [T(0, 128, '-41%', 150, 700, '#ff7354', sp=-7), T(6, 184, 'since 8:33pm', 40, 500, CREAM, sp=-.6)], 620, 210)
plate('scale', [R(0, 0, 830, 410, '#0f1b45'), R(60, 14, 250, 396, SUN), T(185, 120, 'the goal', 54, 700, INK, 'middle', sp=-2), T(185, 176, '$1 billion', 50, 500, INK, 'middle', sp=-1.4), R(430, 409, 250, 1, CORAL), T(555, 270, 'us', 54, 700, CREAM, 'middle', sp=-2), T(555, 322, '$138 thousand', 46, 500, CREAM, 'middle', sp=-1.2), T(555, 386, "it's there. this is to scale.", 32, 500, '#ffb3a3', 'middle', sp=-.4)], 830, 410)
plate('own', [R(0, 0, 790, 340, CREAM)] + [T(36, 84 + i * 72, l, 48, 700, INK, sp=-1.9) for i, l in enumerate(('the office made it.', 'the office holds some.', 'some trades are our own timers,', 'until midnight tonight.'))], 790, 340)
plate('claim', [R(0, 0, 790, 340, CREAM), T(36, 128, 'nothing to claim.', 104, 700, INK, sp=-4.8), T(38, 214, 'nothing to vote on.', 62, 700, CORAL, sp=-2.4), T(38, 288, 'nothing to connect.', 62, 700, CORAL, sp=-2.4)], 790, 340)
# the lab
box = lambda x, y, w, h, t, z: R(x, y, w, h, '#c98a4b') + R(x, y, w, 14, '#b57637') + R(x + w / 2 - 14, y, 28, h, '#dba767') + T(x + w / 2, y + h * .66, t, z, 700, INK, 'middle', sp=-1.4)
plate('lab', [R(0, 0, W, SH, '#d9ccff'), R(400, 150, 860, 12, '#a88be8'), box(430, 46, 150, 104, 'bolts', 38), box(600, 66, 120, 84, 'arms', 34), box(742, 30, 180, 120, 'more arms', 34), box(944, 58, 130, 92, 'beeps', 34), box(1094, 40, 150, 110, 'legs?', 38), R(0, 470, W, 86, '#8f70d8'), T(40, 532, 'the back room', 52, 700, CREAM, sp=-2), R(520, 196, 660, 274, '#c98a4b'), R(520, 196, 660, 20, '#b57637'), R(560, 246, 580, 176, PAPER), T(586, 306, '1 robot, awesome', 58, 700, INK, sp=-2.6), T(588, 356, 'for: ffmec', 40, 500, INK, sp=-.8), T(588, 402, 'what it does: ______________', 36, 500, INK, sp=-.6)])
plate('late', [f'<g transform="rotate(-9 190 78)"><rect x="24" y="24" width="332" height="108" fill="none" stroke="{RED}" stroke-width="12"/>' + T(190, 106, 'late', 84, 700, RED, 'middle', sp=0) + '</g>'], 380, 160)
# the pond
plate('pond', [R(0, 0, W, SH, '#10261c'), stars(50, 200, f='#b7e4a0'), O(1060, 96, 46, '#ffeecb'), R(0, 300, W, 256, '#1f6f5e'), ''.join(f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{r*.26:.0f}" fill="{c}"/>' for x, y, r, c in ((250, 470, 210, '#4f9d57'), (640, 404, 90, '#3c8150'), (900, 500, 150, '#4f9d57'), (1140, 410, 100, '#3c8150'), (480, 520, 80, '#3c8150'))), T(40, 540, 'the pond', 52, 700, SUN, sp=-2)])
# the waiting room
CH = lambda x, b, w, c: R(x - 11, b - 214, 22, 214, INK) + f'<rect x="{x-18}" y="{b-262}" width="38" height="200" rx="19" fill="{c}"/><rect x="{x-6}" y="{b-22}" width="{w}" height="34" rx="17" fill="{c}"/>' + R(x + 22, b + 12, 13, 70, INK) + R(x + w - 46, b + 12, 13, 70, INK)
plate('wait', [R(0, 0, W, SH, MINT), R(0, 250, W, 240, '#63bfa9'), O(436, 96, 56, CREAM), f'<circle cx="436" cy="96" r="56" fill="none" stroke="{INK}" stroke-width="9"/><path d="M436 58V96L466 112" fill="none" stroke="{INK}" stroke-width="9" stroke-linecap="round"/>'] + [CH(46 + i * 250, 396, 212, CORAL) for i in range(5)] + [R(0, 478, W, 78, INK), T(40, 534, 'the waiting room', 52, 700, SUN, sp=-2)])
plate('sign', [R(0, 0, 146, 92, PAPER), P('M20 92L8 122M126 92L138 122', 'none', f'stroke="{INK}" stroke-width="7"'), T(73, 62, 'saved', 50, 700, INK, 'middle', sp=-1.8)], 146, 124)
# the tree's room
plate('room', [R(0, 0, W, SH, '#10193f'), R(0, 470, W, 86, DEEP), T(40, 532, 'officenoun.xyz/lastchristmas', 52, 700, SUN, sp=-2)])
if __name__ == '__main__': shoot(jobs); print(len(jobs), 'plates')
