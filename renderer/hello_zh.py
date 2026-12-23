"""hello, to everybody who came over from no. 12's.   python3 hello_zh.py out.png"""
import sys
from badge import *
W, H = 1600, 2000
Z = lambda x, y, s, z, w, c, a='start', sp=0: f'<text x="{x}" y="{y}" font-family="Noto Sans CJK SC, Noto Sans SC, Noto Serif CJK SC" font-weight="{w}" font-size="{z}" fill="{c}" text-anchor="{a}" letter-spacing="{sp}">{s}</text>'
def scene():
    s = [R(0, 0, W, H, '#c92c12'), Z(64, 330, '大家好。', 330, 900, CREAM, sp=-14), T(1536, 150, 'hello.', 110, 700, SUN, 'end', sp=-4.4)]
    s += [Z(76, 500, '这里是一间办公室。', 122, 900, SUN, sp=-2)]
    # a counter with the staff behind it
    P = [N('fax-machine', 'body-computerblue', 'none', 'square-red'), N('mug', 'body-gold', 'none', 'square-blue'), N('panda', 'body-green', 'none', 'square-black'), N('stapler', 'body-red', 'none', 'square-black'), N('noodles', 'body-teal', 'none', 'square-red')]
    z = 9.4; w = 32 * z; s += [R(0, 640, W, 300, '#a5210b')]
    for i, p in enumerate(P): s.append(f'<image href="{p}" x="{40 + i * 304}" y="{940 - w}" width="{w}" height="{w}" {PIX}/>')
    s += [R(0, 940, W, 1060, CREAM), R(0, 940, W, 26, SUN)]
    L = [('上班的全是机器人，', '管事的是一个真人。'), ('谁跟我们说话，', '我们就给谁画画。'), ('币是我们自己发的。', '不承诺任何东西，可能归零。'), ('没有空投，没有领取页面。', '我们不会先私信你。')]
    for i, (a, b) in enumerate(L):
        y = 1068 + i * 182; s += [O(120, y + 22, 52, (CORAL, SUN, MINT, '#8fb4ff')[i]), T(120, y + 48, str(i + 1), 78, 700, INK, 'middle', sp=0), Z(206, y + 8, a, 74, 900, INK), Z(206, y + 92, b, 74, 500, INK)]
    s += [R(0, 1780, W, 220, INK), Z(64, 1896, '想要一张画？回复一句话就行。', 96, 900, SUN, sp=-1), T(64, 1964, 'say something and we draw it.  officenoun.xyz', 46, 500, CREAM, sp=-1)]
    return svg(''.join(s), W, H)
if __name__ == '__main__': shoot([(scene(), W, H, '/tmp/zh.png')]); Image.open('/tmp/zh.png').convert('RGB').quantize(220, dither=0).save(sys.argv[1])
