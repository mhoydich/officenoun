"""now serving. the office delicatessen, with whatever number it's got to.   python3 deli.py 259 out.png ["nobody's waiting."]"""
import sys, math
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from crates import *
from daypass import N as NN
W7, H7 = 1600, 2000; RED7, CRM7, NV, DP, PAP7, SN, PK = '#c92c12', '#ffeecb', '#13204d', '#0b1533', '#fbf8f0', '#ffb81f', '#ff9fb0'
def T7(x, y, s, z, w=700, f=NV, a='middle', sp=None): return f'<text x="{x}" y="{y}" font-family="Jost" font-weight="{w}" font-size="{z}" fill="{f}" text-anchor="{a}" letter-spacing="{-z*.035 if sp is None else sp}">{html.escape(s, quote=False)}</text>'
def deli(n, line):
    o = [R(0, 0, W7, H7, PAP7)] + [R(0, y, W7, 3, '#cfd9ea') for y in range(236, H7, 86)] + [R(x + (86 if (y // 86) % 2 else 0), y, 3, 86, '#cfd9ea') for y in range(236, H7, 86) for x in range(40, W7 + 100, 172)]
    o += [R(0, 0, W7, 96, RED7)]; w = W7 / 13
    for i in range(13): o.append(f'<path d="M{i*w:.1f} 90h{w:.1f}v96a{w/2:.1f} {w/2:.1f} 0 0 1 {-w:.1f} 0z" fill="#13204d" opacity=".14" transform="translate(0 16)"/><path d="M{i*w:.1f} 90h{w+.6:.1f}v96a{w/2:.1f} {w/2:.1f} 0 0 1 {-w:.1f} 0z" fill="{RED7 if i % 2 == 0 else CRM7}"/>')
    # the sign
    o += [f'<rect x="100" y="318" width="1400" height="838" rx="72" fill="{NV}" opacity=".2" transform="translate(0 24)"/><rect x="100" y="318" width="1400" height="838" rx="72" fill="{NV}"/><rect x="126" y="344" width="1348" height="786" rx="50" fill="{PAP7}"/><rect x="146" y="364" width="1308" height="746" rx="36" fill="{CRM7}" stroke="{RED7}" stroke-width="10"/>', T7(800, 556, 'NOW SERVING', 164, 700, RED7, sp=1)]
    s = str(n); dw, gap = 344, 34; x0 = 800 - (len(s) * dw + (len(s) - 1) * gap) / 2
    for i, c in enumerate(s): x = x0 + i * (dw + gap); o += [f'<rect x="{x:.0f}" y="622" width="{dw}" height="392" rx="22" fill="{DP}"/>', T7(x + dw / 2, 948, c, 372, 700, CRM7, sp=0), R(x, 814, dw, 7, '#4a5478')]
    o += [T7(800, 1078, 'OFFICE NOUN DELICATESSEN', 46, 700, NV, sp=7), T7(800, 1306, line, 132)]
    # the ticket machine. the next one's already sticking out
    X, Y = 470, 1392
    o += [f'<path d="M{X-262} {Y+262}V{Y+212}A262 212 0 0 1 {X+262} {Y+212}V{Y+262}q0 36 -36 36H{X-226}q-36 0 -36 -36z" fill="{NV}" opacity=".16" transform="translate(12 22)"/><path d="M{X-262} {Y+262}V{Y+212}A262 212 0 0 1 {X+262} {Y+212}V{Y+262}q0 36 -36 36H{X-226}q-36 0 -36 -36z" fill="{RED7}"/><path d="M{X+36} {Y+2}A262 212 0 0 1 {X+262} {Y+212}V{Y+262}q0 36 -36 36h-8V{Y+206}A226 200 0 0 0 {X+36} {Y+2}Z" fill="#a3210d"/><circle cx="{X}" cy="{Y+118}" r="74" fill="{PAP7}" stroke="{NV}" stroke-width="18"/><rect x="{X-196}" y="{Y+232}" width="392" height="26" rx="13" fill="{DP}"/>']
    o += [f'<path d="M{X-176} {Y+246}H{X+176}V{Y+478}' + ''.join(f'l-22 {-20 if k % 2 == 0 else 20}' for k in range(16)) + f'Z" fill="{PK}"/>', T7(X, Y + 372, str(n + 1), 128, 700, NV), T7(X, Y + 432, 'this one’s yours', 47, 700, NV, sp=-1)]
    o += [R(0, 1870, W7, 26, SN), R(0, 1896, W7, 104, NV)]
    z = 14.6; o += [f'<image href="{NN(*CL)}" x="{1130-16*z:.0f}" y="{1872-32*z:.0f}" width="{32*z:.1f}" height="{32*z:.1f}" {PIX}/>']
    o += [T7(64, 1966, 'take a number: officenoun.xyz/counter', 52, 700, CRM7, 'start'), T7(1536, 1966, '@officenoun', 46, 700, SN, 'end')]
    return svg(''.join(o), W7, H7)
CL = ('pickle', 'body-red', 'stripes-red-cold', 'square-black')
if __name__ == '__main__':
    shoot([(deli(int(sys.argv[1]), sys.argv[3] if len(sys.argv) > 3 else 'nobody’s waiting.'), W7, H7, '/tmp/crt/deli.png')]); a = cv2.imread('/tmp/crt/deli.png'); cv2.imwrite(sys.argv[2], cv2.resize(a, (1080, 1350), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
