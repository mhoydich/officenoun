"""poland: the polish school. one painted idea (a chair has grown out of a cup of tea), torn paper, hand lettering."""
from common3 import *
fonts('caveat-brush/400', 'ibm-plex-mono/700', 'caveat/700')
BK, CREAM, RED, DRED, GRN, DGRN, OCH, BLUE = '#14101a', '#f3ead3', '#d8321f', '#8c1710', '#4f8f3a', '#2c5a25', '#e8a81e', '#27356b'
CB, M = "'Caveat Brush'", "'IBM Plex Mono'"
def H_(x, y, s, size, fill, a='start', mx=None): return T(x, y, s, size, fill, CB, 400, a, mx, extra='filter="url(#paint)"')
def torn(x0, y0, x1, y1, fill, seed, rot=0):
    r = random.Random(seed); pts = []
    for (ax, ay), (bx, by) in (((x0, y0), (x1, y0)), ((x1, y0), (x1, y1)), ((x1, y1), (x0, y1)), ((x0, y1), (x0, y0))):
        n = max(2, int(math.hypot(bx - ax, by - ay) / 16))
        for i in range(n): pts.append((ax + (bx - ax) * i / n + r.uniform(-5, 5), ay + (by - ay) * i / n + r.uniform(-5, 5)))
    p = 'M' + 'L'.join(f'{x:.0f} {y:.0f}' for x, y in pts) + 'Z'
    return f'<g transform="rotate({rot} {(x0 + x1) / 2} {(y0 + y1) / 2})"><path d="{p}" fill="#000" opacity=".35" transform="translate(9 12)"/><path d="{p}" fill="#fffdf6" transform="translate(-3 -3)"/><path d="{p}" fill="{fill}" transform="translate(1 2)"/></g>'
def daub(d, c, w=0): return f'<path d="{d}" fill="{c if not w else "none"}" stroke="{c}" stroke-width="{w or 3}" stroke-linecap="round" stroke-linejoin="round" filter="url(#paint)"/>'
o = '<defs><filter id="paint" filterUnits="userSpaceOnUse" x="0" y="0" width="1200" height="1500"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="8"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter></defs>'
# the chair that grew: cup, stem, leaves, chair
o += daub('M600 800C560 730 690 700 640 640C600 596 560 590 590 540', DGRN, 34) + daub('M596 796C560 730 686 700 636 640C598 596 558 590 586 540', GRN, 18)
o += daub('M628 700C700 640 790 650 826 700C760 742 680 744 628 700Z', GRN) + daub('M628 700C700 690 750 690 800 698', DGRN, 7) + daub('M592 620C540 560 440 566 410 620C470 664 550 668 592 620Z', DGRN) + daub('M592 620C540 612 500 610 440 618', GRN, 7)
o += daub('M486 792H716C712 860 668 896 601 896C534 896 490 860 486 792Z', CREAM) + daub('M712 806C790 792 786 872 692 866', CREAM, 22) + daub('M486 794H716', OCH, 26) + daub('M500 832C560 850 650 850 704 830', RED, 14) + daub('M440 904C520 934 690 934 762 904', CREAM, 24)
o += daub('M448 330C452 296 500 286 596 286C700 286 742 300 746 334L736 520H458Z', RED) + daub('M486 340V500M548 328V500M648 328V500M710 340V500', DRED, 13)
o += daub('M424 520H772L752 556H444Z', DRED) + daub('M448 530C440 450 392 446 388 468M748 530C756 450 806 446 810 468', DRED, 20)
o += nsvg(('computerblue', 'cloud', 'square-black'), 486, 298, 7)
# hand lettering over the paint
o += H_(58, 140, 'CHODŹ,', 150, CREAM) + H_(600, 248, 'WYROSŁO CI KRZESŁO.', 122, OCH, 'middle', 1100)
o += H_(96, 440, 'biuro', 64, CREAM) + H_(84, 504, 'Office Noun', 64, CREAM) + daub('M92 528C170 516 260 524 372 514', RED, 9) + H_(1100, 440, 'herbata', 64, CREAM, 'end') + H_(1100, 504, 'jeszcze ciepła', 64, CREAM, 'end', 300) + daub('M1010 530C960 560 880 640 790 800', CREAM, 5) + daub('M790 800l4 -34M790 800l32 -12', CREAM, 5)
# the plain line
o += torn(60, 938, 1140, 1046, OCH, 4, -.8) + T(600, 988, 'To nie jest prawdziwa praca.', 52, BK, CB, 400, 'middle', 1020) + T(600, 1032, 'Bez pensji, bez rozmowy, bez formularzy.', 42, BK, CB, 400, 'middle', 1020)
# the steps
o += torn(48, 1062, 1152, 1408, CREAM, 9, .4)
def num(y, n): return daub(f'M100 {y - 30}C124 {y - 36} 134 {y - 6} 122 {y + 14}C104 {y + 34} 72 {y + 20} 76 {y - 6}C78 {y - 24} 90 {y - 30} 108 {y - 27}', RED) + T(101, y + 17, n, 52, CREAM, CB, 400, 'middle')
def L(y, s, size=40, c=BK, mx=None): return T(148, y, s, size, c, CB, 400, 'start', mx)
o += num(1106, '1') + L(1119, 'Załóż adres Solana') + T(1122, 1119, 'phantom.com/download', 34, BLUE, M, 700, 'end', 560)
o += num(1166, '2') + L(1179, 'Załóż adres Tezos') + T(1122, 1179, 'wallet.kukai.app', 34, BLUE, M, 700, 'end')
o += num(1236, '3') + L(1231, 'Odpisz jednym z nich pod postem.', 40, BK, 970) + L(1273, 'Paczka świąteczna za darmo, po jednej na osobę.', 40, DRED, 975) + L(1308, 'Solana: 1 OFFICENOUN, 1 TEAMMOON, 100 TEAMOO i dwa centy. Tezos: obrazek Office Noun.', 27, BK, 975)
o += num(1358, '4') + L(1345, 'Jesteśmy też na pump.fun', 36) + T(148, 1387, CA, 33, BK, M, 700, mx=970)
o += T(600, 1446, 'To memecoin, niczego nie obiecuje.  @officenoun', 40, CREAM, CB, 400, 'middle', 1100)
o += T(600, 1487, 'Nikt z biura nie poprosi o hasło ani o tajne słowa.', 40, OCH, CB, 400, 'middle', 1100)
# the painted night behind it all
rng = np.random.default_rng(31); g = np.zeros((H, W, 3), np.uint8); g[:] = (96, 52, 36)
for n, cols, box in ((1100, [(107, 53, 39), (118, 66, 45), (84, 40, 30), (130, 82, 50), (96, 46, 52)], (-100, -40, 1200, 1500)), (130, [(120, 96, 52), (98, 40, 90), (140, 90, 60)], (100, 250, 1000, 850))):
    for _ in range(n):
        x, y = rng.uniform(box[0], box[2]), rng.uniform(box[1], box[3]); a = math.atan2(y - 600, x - 600) + 1.45 + rng.uniform(-.2, .2); l = rng.uniform(80, 200); w = int(rng.uniform(16, 40)); c = cols[rng.integers(len(cols))]
        for b in range(-w // 2, w // 2, 2):
            s = rng.uniform(-9, 9); t1 = rng.uniform(.6, 1); p = [(x + math.cos(a) * l * t - math.sin(a) * b, y + math.sin(a) * l * t + math.cos(a) * b) for t in (rng.uniform(0, .2), t1)]
            cv2.line(g, *[tuple(map(int, q)) for q in p], tuple(int(np.clip(v + s, 0, 255)) for v in c), 3, cv2.LINE_AA)
with Shot() as s: top = s.svg(W, H, o, 'top')
a = top[..., 3:].astype(np.float32) / 255; im = (g * (1 - a) + top[..., :3] * a).astype(np.uint8)
tooth = cv2.resize(rng.normal(0, 1, (500, 400)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
save(paper(np.clip(im * (1 + tooth[..., None] * .03), 0, 255).astype(np.uint8), 5, .025))
