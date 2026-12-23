"""the building, floor by floor. everything that doesn't move.   python3 rooms.py -> /tmp/tour/{building.png,rooms.json}"""
import sys, json, math, random
sys.path[:0] = ['/tmp/live/renderer']
from calls import *
from PIL import Image
BW, FH, SX, RW = 1080, 560, 350, 730            # building width, floor height, where the rooms start, how wide they are
LINE = '#5a2a12'; STEEL, MIST = '#aeb2c4', '#d5d7e1'; WOOD, WOOD2 = '#96471f', '#6e2f14'
P = lambda d, c, e='': f'<path d="{d}" fill="{c}" {e}/>'; L = lambda d, c, w, e='': f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" {e}/>'
E = lambda x, y, a, b, c: f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" fill="{c}"/>'
NAME = json.load(open('/tmp/live/renderer/tour/guest.json')) if len(sys.argv) < 2 else json.load(open(sys.argv[1]))
G = 530  # the floor of a room
def pend(x, c, y=0): return [L(f'M{x} {y}V{y+70}', INK, 5), P(f'M{x-46} {y+112}Q{x} {y+34} {x+46} {y+112}Z', c), E(x, y + 113, 17, 10, '#fff1cf')]
def garage():
    s = [R(0, 0, RW, FH, STEEL), R(0, 0, RW, 96, '#8f94aa'), R(0, 430, RW, 130, '#6b7280')] + [R(x, 430, 12, 100, CREAM) for x in (128, 512)]
    s += [rr(176, 112, 300, 150, 14, INK), T(326, 176, 'reserved', 52, 700, SUN, 'middle', sp=-1.8), T(326, 236, NAME['short'], 58, 700, CREAM, 'middle', sp=-2)]
    s += [f'<g transform="translate(-60 0)">', L('M232 470V430C232 404 250 398 278 394L316 346C324 336 332 332 346 332H440C456 332 466 338 476 348L512 392C536 396 546 408 546 430V470', CREAM, 7, 'stroke-dasharray="20 16"'), f'<circle cx="304" cy="472" r="30" fill="none" stroke="{CREAM}" stroke-width="7" stroke-dasharray="16 13"/>', f'<circle cx="474" cy="472" r="30" fill="none" stroke="{CREAM}" stroke-width="7" stroke-dasharray="16 13"/>', '</g>']
    return s, 'the garage', INK, [('cone', 'orange', 'black', 534, 6)]
def lobby():
    s = [R(0, 0, RW, FH, SUN), R(0, 372, RW, 158, '#e09a0c')] + pend(620, RED)
    s += [rr(206, 168, 340, 122, 12, INK), T(376, 246, 'office noun', 58, 700, CREAM, 'middle', sp=-2.2)]
    s += [rr(262, 392, 206, 138, 8, WOOD), R(252, 376, 226, 26, WOOD2), P('M330 374a34 30 0 0 1 68 0z', '#f3b483'), R(324, 370, 80, 9, INK), O(364, 340, 6, INK)]
    s += [R(664, 470, 40, 60, RED)] + [L(f'M684 470Q{684+dx} {470-h} {684+dx*1.5} {470-h-24}', '#1c7a68', 11) for dx, h in ((-30, 70), (-8, 118), (18, 92))]
    return s, 'the lobby', INK, [('stapler', 'red', 'black', 26, 7), ('cordlessphone', 'computerblue', 'red', 484, 5)]
def prints():
    s = [R(0, 0, RW, FH, MINT), R(0, 400, RW, 130, '#58b7a1')]
    s += [rr(248, 300, 446, 230, 16, INK), rr(270, 322, 402, 60, 8, '#050a1c'), rr(292, 408, 90, 34, 8, SUN), O(424, 425, 17, CORAL), O(474, 425, 17, CREAM), R(288, 466, 366, 40, '#0b1533')]
    s += [f'<g transform="rotate(-2 470 240)">', R(300, 142, 352, 206, '#3f9c86'), R(288, 130, 352, 206, PAPER), T(312, 196, NAME['name'], 58, 700, INK, sp=-2.4), T(314, 236, NAME['job'], 31, 500, INK, sp=-.8), T(314, 312, 'officenoun.xyz', 27, 700, RED, sp=-.6), '</g>']
    return s, 'the print room', INK, [('paintbrush', 'gold', 'black', 14, 7)]
def coffee():
    s = [R(0, 0, RW, FH, CORAL), R(0, 372, RW, 158, '#e04a2c')]
    s += [R(214, 414, 500, 22, CREAM), R(226, 436, 476, 94, '#ffd9b0')] + [R(226 + i * 119, 446, 3, 84, '#e0a878') for i in range(1, 4)]
    s += [rr(244, 236, 168, 178, 14, INK), rr(262, 254, 132, 50, 8, '#8fb4ff'), O(286, 330, 12, RED), O(320, 330, 12, SUN), R(272, 362, 112, 8, '#050a1c'), P('M300 372h48l-6 42h-36z', PAPER), L('M348 380q22 2 14 18t-20 8', PAPER, 7)]
    s += [P('M520 258H664L592 356Z', '#8fe0c8'), P('M536 280H648L592 356Z', '#ff9fb0'), L('M592 356V410M560 412H624', INK, 7), L('M640 262L690 190', INK, 6), P('M640 196a50 50 0 0 1 96 -22z', SUN), O(568, 262, 15, '#1c7a68'), O(568, 262, 5, RED), L('M604 250h44a11 11 0 0 1 0 22h-36a7 7 0 0 1 0-14h32', INK, 5)]
    return s, 'the break room', INK, [('doughnut', 'computerblue', 'black', -8, 7)]
def drum():
    s = [R(0, 0, RW, FH, PINK), R(0, 430, RW, 100, '#ef8398')] + pend(640, INK)
    s += [L('M330 528L378 404M588 528L540 404', INK, 12), P('M300 300h318v118q-159 66-318 0z', RED)] + [L(f'M{300+i*53} {306 if i%2 else 306}L{326+i*53} {430}L{353+i*53} 306', CREAM, 6) for i in range(6)] + [E(459, 300, 162, 46, INK), E(459, 294, 150, 38, PAPER), E(459, 294, 60, 14, '#ffe3a3')]
    return s, 'the short meeting', INK, [('cassettetape', 'gold', 'black', 28, 7)]
def meeting():
    s = [R(0, 0, RW, FH, VIOLET), R(0, 400, RW, 130, '#9a7be6'), rr(248, 132, 210, 122, 12, INK), T(353, 176, 'minute', 34, 500, LB, 'middle', sp=-1), T(353, 236, '1', 66, 700, SUN, 'middle')]
    s += [R(596, 176, 134, 354, INK), R(612, 192, 118, 338, '#ffe3a3'), R(0, 452, 588, 22, WOOD), R(40, 474, 22, 56, WOOD2), R(520, 474, 22, 56, WOOD2)]
    return s, 'the other meeting', INK, [('mailbox', 'red', 'black', 4, 4, 452), ('potato', 'green', 'red', 150, 4, 452), ('chart-bars', 'gold', 'black', 296, 4, 452), ('camcorder', 'computerblue', 'red', 442, 4, 452)]
def bowl():
    s = [R(0, 0, RW, FH, '#8fb4ff'), R(0, 440, RW, 90, '#6f97ea'), R(286, 446, 400, 26, WOOD), R(316, 472, 26, 58, WOOD2), R(630, 472, 26, 58, WOOD2)]
    s += [P('M346 236C268 306 300 446 416 446H556C672 446 704 306 626 236Z', '#dbe9ff'), P('M322 300C296 360 326 446 416 446H556C646 446 676 360 650 300Z', '#bfe3f5')]
    r = random.Random(5)
    for i in range(13): x, y, a = 366 + r.random() * 200, 330 + r.random() * 84, r.random() * 70 - 35; s.append(f'<g transform="rotate({a:.0f} {x:.0f} {y:.0f})">' + R(round(x), round(y), 78, 46, (PAPER, SUN, PINK, MINT, CREAM)[i % 5]) + R(round(x) + 9, round(y) + 12, 40, 5, INK) + R(round(x) + 9, round(y) + 24, 28, 5, INK) + '</g>')
    s += [E(486, 236, 140, 20, '#eef5ff'), L('M346 236a140 20 0 0 1 280 0a140 20 0 0 1 -280 0', '#ffffff', 6)]
    return s, 'the fishbowl', INK, [('goldfish', 'orange', 'black', 26, 7)]
def pets():
    s = [R(0, 0, RW, FH, CREAM), R(0, 440, RW, 90, '#f3d79c')]
    for x, c, w in ((44, CORAL, 'security'), (284, MINT, 'sales'), (524, '#8fb4ff', 'nights')): s += [L(f'M{x+78} 96L{x+78} 150', RED, 8), rr(x, 140, 162, 104, 12, c), R(x + 20, 162, 122, 8, INK), T(x + 81, 220, w, 38, 700, INK, 'middle', sp=-1.2)]
    return s, 'the pets department', INK, [('dog', 'red', 'black', 12, 7), ('cat', 'purple', 'red', 252, 7), ('owl', 'teal', 'black', 492, 7)]
def green():
    s = [R(0, 0, RW, FH, '#1c7a68')] + [L(f'M{x} 0V530', '#2f9a84', 8) for x in range(60, RW, 122)] + [L('M0 250H730', '#2f9a84', 8), R(0, 452, RW, 78, WOOD2)]
    def plant(x, h, c, n):
        o = [L(f'M{x} 456V{456-h}', '#8fd06a', 10)]
        for i in range(n): y = 440 - i * (h - 30) / n; o += [P(f'M{x} {y}q{44*(-1)**i} -44 {74*(-1)**i} -14q{-30*(-1)**i} 34 {-74*(-1)**i} 14z', '#8fd06a')]
        k = 456 - h; o += [''.join(E(round(x + 26 * math.cos(a * math.pi / 3), 1), round(k + 26 * math.sin(a * math.pi / 3), 1), 19, 19, c) for a in range(6)), O(x, k, 16, SUN)]; return o
    s += plant(318, 170, PINK, 3) + plant(436, 262, CORAL, 5) + plant(560, 206, CREAM, 4) + plant(664, 140, VIOLET, 2)
    return s, 'the greenhouse', CREAM, [('bonsai', 'gold', 'red', 22, 7)]
def griev():
    s = [R(0, 0, RW, FH, '#1f6f52'), R(0, 440, RW, 90, '#185a42'), f'<g transform="rotate(-2 420 190)">', R(236, 132, 380, 116, PAPER), T(426, 212, 'be brief.', 78, 700, INK, 'middle', sp=-3.2), '</g>']
    s += [R(262, 404, 420, 26, '#d0803f'), R(276, 430, 392, 100, '#b9743a'), P('M536 402a42 38 0 0 1 84 0z', SUN), R(528, 398, 100, 10, '#8a5c00'), O(578, 360, 7, '#8a5c00')]
    return s, 'grievances', CREAM, [('fax-machine', 'red', 'black', 22, 7)]
def studio():
    s = [R(0, 0, RW, FH, '#33488f'), R(0, 440, RW, 90, '#26386f')] + [P(f'M{x} 60L{x-90} 440H{x+90}Z', '#8fb4ff', 'opacity=".16"') for x in (150, 430)]
    s += [rr(430, 366, 262, 164, 10, WOOD), R(416, 348, 290, 26, WOOD2)] if False else []
    s += [rr(400, 252, 178, 122, 14, INK), P('M578 284L640 254V372L578 342Z', INK), O(452, 238, 34, INK), O(524, 238, 34, INK), O(452, 238, 12, STEEL), O(524, 238, 12, STEEL), L('M488 374L430 528M488 374V528M488 374L546 528', INK, 11), O(612, 313, 0, INK)]
    return s, 'the tv studio', CREAM, [('microwave', 'red', 'black', 62, 8)]
def vault():
    s = [R(0, 0, RW, FH, MIST), R(0, 460, RW, 70, STEEL)]
    for i in range(24):
        c, r = i % 6, i // 6; x, y = 270 + c * 74, 132 + r * 82; op = i in (3, 8, 13, 16, 22); s += [R(x, y, 66, 74, '#0b1533' if op else '#8f94aa'), ''.join([R(x + 5, y + 5, 56, 64, '#c3c7d6'), O(x + 48, y + 38, 6, INK)]) if not op else P(f'M{x} {y}L{x-20} {y+10}V{y+84}L{x} {y+74}Z', '#c3c7d6')]
        if i == 16: s += [E(x + 33, y + 38, 24, 7, PAPER), P(f'M{x+9} {y+38}h48v22q-24 10-48 0z', RED)]
        if i == 3: s += [O(x + 33, y + 50, 14, SUN)]
    return s, 'the vault', INK, [('wallsafe', 'computerblue', 'black', 22, 7)]
def moondesk():
    s = [R(0, 0, RW, FH, '#0b1533'), rr(300, 116, 390, 250, 18, '#33488f'), rr(314, 130, 362, 222, 10, '#050a1c')]; r = random.Random(9)
    s += [O(round(322 + r.random() * 346), round(138 + r.random() * 206), r.choice((2, 3, 3, 4)), CREAM) for _ in range(40)] + [T(496, 270, '85', 130, 700, SUN, 'middle', sp=-5)]
    s += [L('M420 528L470 432M546 528L496 432', STEEL, 11), f'<g transform="rotate(-24 480 424)">', rr(372, 398, 210, 52, 14, CORAL), rr(562, 390, 40, 68, 8, CREAM), rr(346, 408, 34, 32, 8, CREAM), '</g>', R(0, 500, RW, 30, '#13204d')]
    return s, 'the moon desk', CREAM, [('ufo', 'purple', 'black', 26, 7, 500)]
def thirteen():
    s = [R(0, 0, RW, FH, '#07090f'), P('M210 530L300 170H560L660 530Z', '#171c2c'), E(434, 516, 226, 26, '#1f2740')]
    return s, 'not a floor', '#4a5270', [('ghost-B', 'grayscale-1', 'black', 322, 7)]
ROOMS = [garage, lobby, prints, coffee, drum, meeting, bowl, pets, green, griev, studio, vault, moondesk, thirteen]
LABEL = ['g', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12', '13']
if __name__ == '__main__':
    N_ = len(ROOMS); ROOF = 1240; HH = ROOF + N_ * FH + 40; s = [R(0, 0, BW, HH, '#0b1533')]; meta = []; r = random.Random(3)
    s += [f'<circle cx="{r.random()*BW:.0f}" cy="{r.random()*(ROOF-330):.0f}" r="{r.choice((2,2,3,4))}" fill="{CREAM}" opacity=".8"/>' for _ in range(120)]
    # the roof: a sign you can read from the street, two chairs and a railing
    y0 = ROOF - 30; s += [L(f'M{x} {y0-138}V{y0}', STEEL, 9) for x in (404, 560, 712, 864, 1020)] + [T(712, y0 - 150, 'office noun', 124, 700, SUN, 'middle', sp=-5), R(0, y0, BW, 30, WOOD2)]
    s += [L('M0 1206V1130M116 1206V1130M232 1206V1130M340 1206V1130M0 1134H340', STEEL, 8)]
    for i, f in enumerate(ROOMS):
        y = ROOF + (N_ - 1 - i) * FH; body, title, tc, who = f(); s += [f'<g transform="translate({SX} {y})"><clipPath id="c{i}"><rect width="{RW}" height="{FH-30}"/></clipPath><g clip-path="url(#c{i})">', *body, T(24, 76, title, 66, 700, tc, sp=-2.8), '</g></g>', R(SX, y + FH - 30, RW, 30, INK), R(0, y, SX, FH, '#0b1533'), R(SX - 20, y, 20, FH, INK), R(40, y, 10, FH, '#1d2a55'), R(SX - 70, y, 10, FH, '#1d2a55'), T(165, y + 330, LABEL[i], 150, 700, '#26356b', 'middle', sp=-6)]
        meta.append(dict(i=i, y=y, title=title, label=LABEL[i], who=who))
    s += [R(0, HH - 40, BW, 40, INK)]
    shoot([(svg(''.join(s), BW, HH), BW, HH, '/tmp/tour/building.png')]); json.dump(dict(roof=ROOF, h=HH, rooms=meta), open('/tmp/tour/rooms.json', 'w')); print(HH, len(meta))
