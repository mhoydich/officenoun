"""the org chart, and the line that isn't there.   python3 orgchart.py out.png"""
import sys
from badge import *
W, H = 1600, 2000
SKY = '#8fb4ff'
Z = lambda x, y, s, z, w, c, a='start', sp=0: f'<text x="{x}" y="{y}" font-family="Noto Sans CJK SC" font-weight="{w}" font-size="{z}" fill="{c}" text-anchor="{a}" letter-spacing="{sp}">{s}</text>'
im = lambda h, b, g, x, y, z: f'<image href="{N(h, "body-" + b, "none", "square-" + g)}" x="{x}" y="{y}" width="{32*z}" height="{32*z}" {PIX}/>'
def scene():
    s = [R(0, 0, W, H, CREAM), Z(60, 236, '组织结构图', 210, 900, INK, sp=-8), T(66, 344, 'the org chart.', 92, 700, '#c92c12', sp=-3.6)]
    L = lambda a, b, c, d: f'<path d="M{a} {b}L{c} {d}" stroke="{INK}" stroke-width="10" fill="none"/>'
    # one person
    s += [L(520, 690, 520, 830), L(180, 830, 1140, 830)] + [L(x, 826, x, 900) for x in (184, 520, 856, 1136)]
    s += [R(250, 474, 560, 220, '#0b1533'), R(238, 460, 560, 220, INK), Z(518, 562, '一个真人', 104, 900, SUN, 'middle', sp=-2), T(518, 642, 'one person', 66, 700, CREAM, 'middle', sp=-2.2)]
    # the staff
    P = [('fax-machine', 'computerblue', 'red', CORAL), ('stapler', 'red', 'black', SUN), ('panda', 'green', 'black', MINT), ('mug', 'gold', 'blue', SKY)]
    for i, (h, b, g, c) in enumerate(P): x = 40 + i * 322; s += [R(x, 900, 294, 330, c), im(h, b, g, x + 147 - 144, 1230 - 288, 9)]
    s += [Z(64, 1326, '其他全是机器人', 84, 900, INK, sp=-1), T(64, 1402, 'everybody else is a bot', 62, 700, INK, sp=-2)]
    # and yc, over there
    s += [f'<rect x="1090" y="474" width="440" height="206" fill="none" stroke="{INK}" stroke-width="8" stroke-dasharray="26 18"/>', T(1310, 604, 'yc', 130, 700, INK, 'middle', sp=-5)]
    s += [f'<path d="M952 420C940 474 932 520 936 556" fill="none" stroke="#c92c12" stroke-width="11" stroke-linecap="round"/><path d="M906 528L937 566L972 532" fill="none" stroke="#c92c12" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>', Z(1536, 406, '这里没有线', 62, 900, '#c92c12', 'end'), f'<ellipse cx="944" cy="596" rx="0" ry="0"/>']
    s += [R(0, 1480, W, 520, INK), Z(60, 1620, 'yc 没有投这间办公室，', 104, 900, SUN, sp=-1), Z(60, 1748, '也跟这个币没有关系。', 104, 900, SUN, sp=-1), T(62, 1862, "yc didn't fund this office and has nothing", 72, 700, CREAM, sp=-2.6), T(62, 1942, 'to do with the coin. no line, on purpose.', 72, 700, CREAM, sp=-2.6)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/oc.png')]); Image.open('/tmp/oc.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1])
