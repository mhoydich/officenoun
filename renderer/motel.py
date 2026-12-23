"""the tone bloom motel. twelve rooms, sound on.   python3 motel.py big.png small.png"""
import sys, math, random
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from candycane import *
W9, H9 = 1600, 2000; BX, RW, FY, FH = 96, 352, 760, 300; WALLM, TRIM, RAIL = '#e8b7a0', '#f6e6c8', '#2b2f6b'
ROOMS = ['cedar rain', 'singing bowls', 'office noun', 'nouns money', 'subway sounds', 'kitchen sounds', 'bell play', 'sunbreak', 'campfire', 'ferry crossing', 'night crickets', 'record shop']
GL = ['#2f8f88', '#e0a63c', '#20244f', '#4fa873', '#f0c53a', '#f2b98a', '#a9c6e8', '#ffcf5a', '#f07a35', '#9fb6c9', '#1c2f66', '#d65a6a']
def neon(x, y, s, z, c, fam='Yesteryear', a='middle', w=None):
    w = w or z * .045; b = f'x="{x}" y="{y}" font-family="{fam}" font-size="{z}" text-anchor="{a}"'
    return ''.join(f'<text {b} fill="none" stroke="{c}" stroke-width="{k}" stroke-linejoin="round" opacity="{o}">{s}</text>' for k, o in ((w * 7, .10), (w * 4.4, .16), (w * 2.6, .28))) + f'<text {b} fill="none" stroke="{c}" stroke-width="{w*1.3:.1f}" stroke-linejoin="round">{s}</text><text {b} fill="#fff6ec">{s}</text>'
def room(i):
    c = i % 4; f = i // 4; x = BX + c * RW; y = FY + f * FH; q = random.Random(i); g = GL[i]; o = []
    dx, wx, ww, wy, wh = x + 26, x + 142, 184, y + 62, 122; base = y + FH - 34
    o.append(R(x, y, RW, FH, WALLM if (c + f) % 2 else '#e3ae97'))
    on = i != 2
    if on: o.append(f'<rect x="{wx-26}" y="{wy-26}" width="{ww+52}" height="{wh+52}" rx="26" fill="{g}" opacity=".28"/>')
    o += [f'<clipPath id="w{i}"><rect x="{wx}" y="{wy}" width="{ww}" height="{wh}"/></clipPath>', f'<rect x="{wx-9}" y="{wy-9}" width="{ww+18}" height="{wh+18}" fill="{TRIM}"/>', f'<g clip-path="url(#w{i})">', R(wx, wy, ww, wh, g)]
    cx, cy = wx + ww / 2, wy + wh / 2; L = lambda d, col, w, e='': f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round" {e}/>'
    if i == 0: o += [L(f'M{wx+q.uniform(0,ww):.0f} {wy+q.uniform(-10,wh):.0f}l-9 30', '#d6f3ee', 4) for _ in range(34)]
    if i == 1: o += [f'<circle cx="{cx}" cy="{wy+wh}" r="{r}" fill="none" stroke="#fff1c4" stroke-width="5" opacity="{1-r/190:.2f}"/>' for r in range(28, 180, 22)]
    if i == 3: o += [f'<rect x="{wx+26}" y="{wy+28}" width="{ww-52}" height="{wh-56}" fill="#dff2d8" stroke="#1f5b3b" stroke-width="6"/><circle cx="{cx}" cy="{cy}" r="21" fill="#4fa873" stroke="#1f5b3b" stroke-width="5"/>']
    if i == 4: o += [R(wx, wy + 24, ww, 76, '#2b2f6b')] + [f'<rect x="{wx-14+k*50}" y="{wy+36}" width="38" height="34" rx="5" fill="#fff0b0"/>' for k in range(5)] + [R(wx, wy + 84, ww, 7, '#ff5f3f')]
    if i == 5: o += [L(f'M{wx} {wy+14}H{wx+ww}', '#7a4a2c', 6)] + [f'<path d="M{wx+34+k*56} {wy+14}v26" stroke="#7a4a2c" stroke-width="5"/><circle cx="{wx+34+k*56}" cy="{wy+62}" r="{(25,19,22)[k]}" fill="{("#c9632c","#8a99a8","#e08a3c")[k]}"/>' for k in range(3)]
    if i == 6: o += [f'<g transform="translate({wx+36+k*56} {wy+8}) rotate({(-16,10,-6)[k]})"><path d="M0 0v22" stroke="#33488f" stroke-width="5"/><path d="M-22 66q0 -46 22 -46t22 46Z" fill="#e0a63c" stroke="#7a5312" stroke-width="4"/><circle cy="71" r="6" fill="#7a5312"/></g>' for k in range(3)]
    if i == 7: o += [f'<circle cx="{cx}" cy="{wy+wh}" r="60" fill="#fff6d0"/>'] + [f'<path d="M{cx} {wy+wh}L{cx+260*math.cos(a-.05):.0f} {wy+wh-260*math.sin(a-.05):.0f}L{cx+260*math.cos(a+.05):.0f} {wy+wh-260*math.sin(a+.05):.0f}Z" fill="#fff6d0" opacity=".7"/>' for a in [.25 + k * .33 for k in range(9)]]
    if i == 8: o += [f'<path d="M{cx-44} {wy+wh}Q{cx-58} {wy+62} {cx-16} {wy+34}Q{cx-10} {wy+62} {cx+8} {wy+18}Q{cx+58} {wy+66} {cx+42} {wy+wh}Z" fill="#ffd23f"/><path d="M{cx-20} {wy+wh}Q{cx-24} {wy+88} {cx} {wy+66}Q{cx+24} {wy+92} {cx+18} {wy+wh}Z" fill="#fff6d0"/>']
    if i == 9: o += [f'<path d="M{wx} {wy+92}h{ww}v40h-{ww}z" fill="#3a5570"/><path d="M{cx-52} {wy+92}l10 -22h84l14 22Z" fill="#fbf8f0"/><rect x="{cx-22}" y="{wy+44}" width="44" height="28" fill="#fbf8f0"/><rect x="{cx-6}" y="{wy+22}" width="15" height="24" fill="#c92c12"/>'] + [f'<ellipse cx="{wx+q.uniform(0,ww):.0f}" cy="{wy+q.uniform(20,wh):.0f}" rx="{q.uniform(30,70):.0f}" ry="10" fill="#e6eef4" opacity=".5"/>' for _ in range(7)]
    if i == 10: o += [f'<circle cx="{(a:=wx+q.uniform(10,ww-10)):.0f}" cy="{(b:=wy+q.uniform(10,wh-30)):.0f}" r="9" fill="#e8f58a" opacity=".3"/><circle cx="{a:.0f}" cy="{b:.0f}" r="3.6" fill="#f3ffa8"/>' for _ in range(13)] + [L(f'M{wx+k*17} {wy+wh}q{q.uniform(-7,7):.0f} -18 {q.uniform(-4,6):.0f} -{q.uniform(24,42):.0f}', '#0c1838', 5) for k in range(12)]
    if i == 11: o += [f'<circle cx="{cx}" cy="{cy+4}" r="50" fill="#1b1b22"/><circle cx="{cx}" cy="{cy+4}" r="38" fill="none" stroke="#3a3a46" stroke-width="3"/><circle cx="{cx}" cy="{cy+4}" r="28" fill="none" stroke="#3a3a46" stroke-width="3"/><circle cx="{cx}" cy="{cy+4}" r="17" fill="#ffb81f"/><circle cx="{cx}" cy="{cy+4}" r="4" fill="#1b1b22"/><path d="M{wx+ww-22} {wy+10}L{cx+30} {cy-18}" stroke="#fbf8f0" stroke-width="7" stroke-linecap="round"/>']
    o += ['</g>', f'<path d="M{wx+ww/2} {wy}v{wh}" stroke="{TRIM}" stroke-width="6" opacity="{.0 if i in (2, 3, 4, 11) else .55}"/>']
    o += [R(dx - 8, base - 196, 100, 196, TRIM), R(dx, base - 188, 84, 188, ('#2f6f6a', '#c23b46', '#33488f', '#d98a2b')[(c + f) % 4]), f'<circle cx="{dx+70}" cy="{base-90}" r="6" fill="{TRIM}"/>', tx(dx + 42, base - 140, str(i + 1), 40, f=TRIM), tx(wx + ww / 2, wy + wh + 46, ROOMS[i], 31, f='#3a1f2e', sp=-.5)]
    if i == 2: o += [f'<g transform="rotate(-4 {cx} {cy})"><path d="M{cx-60} {wy-2}L{cx-52} {cy-30}M{cx+60} {wy-2}L{cx+52} {cy-30}" stroke="#fff6d0" stroke-width="3"/><rect x="{cx-80}" y="{cy-32}" width="160" height="72" fill="#fff6d0" stroke="#3a1f2e" stroke-width="4"/>', tx(cx, cy - 2, 'decorating.', 27, 'Comic Relief', f='#3a1f2e', sp=0), tx(cx, cy + 27, 'back soon', 27, 'Comic Relief', f='#3a1f2e', sp=0), '</g>']
    # what gets out under the door
    if i == 0: o += [f'<ellipse cx="{dx+44}" cy="{base+4}" rx="66" ry="9" fill="#8fd6d0" opacity=".9"/>']
    if i == 9: o += [f'<ellipse cx="{dx+44+k*26}" cy="{base+2-k%2*7}" rx="{52-k*5}" ry="{15-k*2}" fill="#eaf1f6" opacity=".72"/>' for k in range(-1, 4)]
    if i == 8: o += [f'<path d="M{dx} {base}h84l26 9h-130z" fill="#ffb45a" opacity=".85"/>']
    if i == 7: o += [f'<path d="M{dx} {base}h84l40 12h-160z" fill="#fff0a8" opacity=".9"/>']
    if i in (1, 6, 11): o += [tx(wx + ww - 34 + k * 30, wy - 22 - k * 9, '♪', 36 + k * 5, 'DejaVu Sans', f='#3a1f2e') for k in range(2)]
    return ''.join(o)
def art():
    q = random.Random(12); o = ['<defs><linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a1033"/><stop offset="1" stop-color="#4a3f86"/></linearGradient></defs>', R(0, 0, W9, H9, 'url(#n)')]
    o += [f'<circle cx="{q.uniform(0,W9):.0f}" cy="{q.uniform(0,640):.0f}" r="{q.uniform(1.4,4):.1f}" fill="#fff8e0" opacity="{q.uniform(.3,.95):.2f}"/>' for _ in range(90)]
    for x, h in ((40, 420), (1540, 520), (1452, 400)):      # palms, behind
        o += [f'<path d="M{x} 1700Q{x+14} {1100-h/2} {x+4} {740-h*.4:.0f}" fill="none" stroke="#0d1230" stroke-width="17"/>'] + [f'<path d="M{x+4} {740-h*.4:.0f}q{60*math.cos(a):.0f} {60*math.sin(a)-46:.0f} {128*math.cos(a):.0f} {128*math.sin(a)+16:.0f}q{-60*math.cos(a):.0f} {-60*math.sin(a)-6:.0f} {-128*math.cos(a):.0f} {-128*math.sin(a)-16:.0f}Z" fill="#0d1230"/>' for a in [k * .72 + .2 for k in range(9)]]
    o += [R(BX - 26, FY - 44, 4 * RW + 52, 44, RAIL), R(BX - 26, FY - 50, 4 * RW + 52, 9, '#ff9fb0')] + [room(i) for i in range(12)]
    for f in (1, 2, 3):
        y = FY + f * FH; o += [R(BX - 26, y - 34, 4 * RW + 52, 34, RAIL)]
        if f < 3: o += [R(BX - 26, y - 38, 4 * RW + 52, 6, '#ff9fb0')]
    # the sign on the roof
    o += [f'<path d="M420 {FY-44}V560M1180 {FY-44}V560M800 {FY-44}V600" stroke="#0d1230" stroke-width="16"/>', neon(800, 520, 'Tone Bloom', 372, '#ff4f9a'), neon(800, 660, '12 rooms · vacancy · sound on', 74, '#5fe3d3', 'Oswald', w=4)]
    o += [neon(800, 140, 'if it’s been a loud day', 82, '#ffd23f', 'Oswald', w=4)]
    # the lot
    o += [R(0, FY + 3 * FH, W9, 400, '#23264f')] + [f'<path d="M{x} {FY+3*FH+96}L{x-70} {H9-124}" stroke="#ffeecb" stroke-width="9" opacity=".7"/>' for x in (260, 620, 980, 1340)] + [f'<ellipse cx="{800+q.uniform(-560,560):.0f}" cy="{FY+3*FH+q.uniform(24,200):.0f}" rx="{q.uniform(40,150):.0f}" ry="7" fill="{c}" opacity=".2"/>' for c in ('#ff4f9a', '#5fe3d3', '#ffd23f', '#ff4f9a', '#5fe3d3', '#ff4f9a')]
    z = 7.4; nx, ny = 402, 1864 - 32 * z; o += [f'<ellipse cx="{nx+16*z:.0f}" cy="1864" rx="102" ry="13" fill="#0a0e2a" opacity=".6"/>', f'<image href="{NN("pillow","body-cold","none","square-blue")}" x="{nx}" y="{ny:.0f}" width="{32*z:.0f}" height="{32*z:.0f}" {PIX}/>']
    o += ['<g transform="translate(596 1764)"><rect x="28" y="-20" width="44" height="26" rx="8" fill="none" stroke="#5a3a22" stroke-width="9"/><rect width="104" height="98" rx="10" fill="#c98a4a"/><path d="M22 0v98M82 0v98" stroke="#8a5a2c" stroke-width="9"/></g>']
    o += [R(0, 1886, W9, 114, '#0a0e2a'), tx(56, 1958, 'about three minutes each. tonebloom.xyz/field/v2', 48, f='#ffeecb', a='start', sp=-1), tx(1544, 1958, '@officenoun', 40, f='#ff9fb0', a='end', sp=-.6)]
    return svg(''.join(o), W9, H9)
if __name__ == '__main__':
    shoot([(art(), W9, H9, '/tmp/crt/motel.png')]); a = cv2.imread('/tmp/crt/motel.png'); cv2.imwrite(sys.argv[1], a, [cv2.IMWRITE_PNG_COMPRESSION, 6]); cv2.imwrite(sys.argv[2], cv2.resize(a, (1080, 1350), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_PNG_COMPRESSION, 6])
