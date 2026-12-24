"""the office in 1900, a sepia photograph on its mount.   python3 office-1900.py out.png"""
from _b import *
W, H = 1200, 900; OUT = sys.argv[1]; r = random.Random(1900)
PX, PY, PW, PH = 62, 52, 1076, 650
K, D, Md, L, P = '#2e261f', '#55483a', '#8a7a66', '#bcab90', '#eee2c8'
o = [f'<rect width="{W}" height="{H}" fill="#3b2c22"/>']; a = o.append
R = lambda x, y, w, h, c, ex='': a(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" {ex}/>')
a(f'<clipPath id="ph"><rect x="{PX}" y="{PY}" width="{PW}" height="{PH}"/></clipPath><g clip-path="url(#ph)">')
R(PX, PY, PW, 470, '#c4b399')
for x in range(PX + 10, PX + PW, 46): R(x, PY, 12, 430, '#b7a68b')
R(PX, 450, PW, 108, Md); R(PX, 446, PW, 12, D)
for x in range(PX, PX + PW, 54): a(f'<path d="M{x} 458V556" stroke="{D}" stroke-width="3"/>')
R(PX, 556, PW, 150, '#7b6a55')
for y in (578, 608, 645, 690): a(f'<path d="M{PX} {y}H{PX + PW}" stroke="{D}" stroke-width="3"/>')
for i in range(26):
    x = PX + r.randint(0, PW); y = r.choice([556, 578, 608, 645]); a(f'<path d="M{x} {y}v{(22, 30, 37, 45)[(556, 578, 608, 645).index(y)]}" stroke="{D}" stroke-width="2.5"/>')
# window
R(100, 96, 196, 268, D); R(114, 110, 168, 240, '#f6eed8'); a(f'<path d="M198 110V350M114 190H282M114 270H282" stroke="{D}" stroke-width="9"/>'); R(88, 362, 220, 18, K)
a('<path d="M114 110H190Q168 180 122 214L114 218ZM282 110H206Q228 180 274 214L282 218Z" fill="#a8977c"/>')
# pigeonholes
R(378, 118, 420, 300, K)
for j in range(5):
    for i in range(7):
        x, y = 388 + i * 58.5, 128 + j * 57; R(x, y, 50, 49, '#6a5946')
        for k in range(r.choice([0, 1, 1, 2, 2, 3])):
            a(f'<g transform="rotate({r.randint(-8, 8)} {x + 25} {y + 40})"><rect x="{x + r.randint(3, 10)}" y="{y + 40 - k * 9}" width="{r.randint(30, 38)}" height="8" fill="{r.choice([P, "#d8c9a8", "#f4ecd8"])}"/></g>')
R(368, 104, 440, 16, D); R(368, 418, 440, 16, D)
# clock
a(f'<circle cx="900" cy="172" r="66" fill="{K}"/><circle cx="900" cy="172" r="54" fill="{P}"/>' + ''.join(f'<path d="M{900 + 44 * math.sin(i * math.pi / 6):.1f} {172 - 44 * math.cos(i * math.pi / 6):.1f}L{900 + 50 * math.sin(i * math.pi / 6):.1f} {172 - 50 * math.cos(i * math.pi / 6):.1f}" stroke="{K}" stroke-width="4"/>' for i in range(12)) + f'<path d="M900 172V130M900 172L874 188" stroke="{K}" stroke-width="7" stroke-linecap="round"/>')
# hanging lamps
for x in (335, 1062): a(f'<path d="M{x} {PY}V140" stroke="{K}" stroke-width="5"/><path d="M{x - 42} 176Q{x - 36} 138 {x} 138Q{x + 36} 138 {x + 42} 176Z" fill="{K}"/><ellipse cx="{x}" cy="180" rx="30" ry="9" fill="#fff6da"/>')
# calendar on the wall
R(978, 262, 116, 140, P); R(978, 262, 116, 30, K); a(T(1036, 286, 22, 'anno', P, 400, 'middle', 'Fell') + T(1036, 372, 58, '1900', K, 400, 'middle', 'Fell'))
def highdesk(x, w):
    a(f'<ellipse cx="{x + w / 2}" cy="648" rx="{w * .7}" ry="12" fill="#000" opacity=".3"/>')
    for lx in (x + 8, x + w - 20): R(lx, 496, 12, 152, K)
    R(x + 10, 596, w - 20, 9, K)
    a(f'<path d="M{x - 8} 500L{x + 4} 460H{x + w - 4}L{x + w + 8} 500Z" fill="{D}" stroke="{K}" stroke-width="4"/>'); R(x - 8, 500, w + 16, 22, K)
    a(f'<path d="M{x + 30} 494L{x + 38} 466H{x + w - 40}L{x + w - 32} 494Z" fill="{P}"/><path d="M{x + w / 2} 468V492" stroke="{Md}" stroke-width="3"/><path d="M{x + w - 14} 458q12 -34 34 -46q-10 24 -26 46Z" fill="{P}" stroke="{K}" stroke-width="2"/>'); R(x + w - 24, 452, 22, 18, K)
highdesk(92, 136)
# typewriter on its table
a('<ellipse cx="474" cy="650" rx="90" ry="12" fill="#000" opacity=".3"/>')
for lx in (412, 524): R(lx, 540, 12, 108, K)
R(396, 528, 156, 18, K)
R(436, 424, 76, 74, P); a(''.join(f'<path d="M446 {y}h{r.randint(34, 56)}" stroke="{Md}" stroke-width="3"/>' for y in (438, 449, 460)))
R(414, 472, 120, 14, D, 'rx="7"'); a(f'<circle cx="410" cy="479" r="10" fill="{K}"/><circle cx="538" cy="479" r="10" fill="{K}"/><path d="M420 486H528L548 528H400Z" fill="{K}"/>')
for j, y in enumerate((496, 508, 520)):
    for i in range(8 + j): a(f'<circle cx="{434 - j * 7 + i * 11.6:.0f}" cy="{y}" r="4.2" fill="{P}"/>')
# the stapler's own table
a('<ellipse cx="742" cy="650" rx="58" ry="10" fill="#000" opacity=".3"/>'); R(736, 540, 12, 108, K); R(712, 640, 60, 8, K); R(698, 530, 88, 14, K)
a(f'<path d="M708 530V518H776V530Z" fill="{K}"/><path d="M706 512Q708 494 730 496L778 506V514H706Z" fill="{D}" stroke="{K}" stroke-width="4"/>')
# people
a(N(('grayscale-7', 'mug', 'square-black'), 300, 652, 5))
a(N(('darkbrown', 'owl', 'square-black'), 624, 652, 5))
for x, g in ((842, ('grayscale-1', 'frog', 'square-black')), (953, ('foggrey', 'cheese', 'square-black')), (1064, ('darkbrown', 'ducky', 'square-black'))): a(N(g, x, 660, 5))
# the cat, on top of the pigeonholes' side table
a(f'<g transform="translate(174 694)"><ellipse cx="0" cy="0" rx="52" ry="7" fill="#000" opacity=".3"/><path d="M38 -8Q84 -4 74 -48Q72 -58 64 -54Q72 -18 34 -22Z" fill="{K}"/><path d="M-34 0Q-44 -52 -10 -62H10Q44 -52 38 0Z" fill="{K}"/><circle cx="-2" cy="-74" r="27" fill="{K}"/><path d="M-27 -84L-24 -114L-8 -98ZM23 -84L20 -114L4 -98Z" fill="{K}"/><circle cx="-12" cy="-76" r="5" fill="#f6eed8"/><circle cx="9" cy="-76" r="5" fill="#f6eed8"/><path d="M-4 -66h5l-2.5 4ZM-10 -62l-22 -3M-10 -58l-20 6M7 -62l22 -3M7 -58l20 6" stroke="{P}" stroke-width="2"/><path d="M-12 -30V0M12 -30V0" stroke="{Md}" stroke-width="3"/></g>')
a(f'<radialGradient id="v" cx=".5" cy=".5" r=".72"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></radialGradient>'); R(PX, PY, PW, PH, 'url(#v)')
for _ in range(90): a(f'<circle cx="{PX + r.randint(0, PW)}" cy="{PY + r.randint(0, PH)}" r="{r.uniform(.6, 2.2):.1f}" fill="#fff6e0" opacity="{r.uniform(.3, .8):.2f}"/>')
a('<path d="M1010 52q-8 210 6 360" stroke="#fff6e0" stroke-width="1.3" fill="none" opacity=".35"/></g>')
a(f'<rect x="{PX - 5}" y="{PY - 5}" width="{PW + 10}" height="{PH + 10}" fill="none" stroke="#e6d3a8" stroke-width="4"/><rect x="{PX - 18}" y="{PY - 18}" width="{PW + 36}" height="{PH + 36}" fill="none" stroke="#b69a62" stroke-width="2"/>')
# corners
for x, y, sx, sy in ((PX - 30, PY - 30, 1, 1), (PX + PW + 30, PY - 30, -1, 1), (PX - 30, PY + PH + 30, 1, -1), (PX + PW + 30, PY + PH + 30, -1, -1)): a(f'<path d="M{x} {y}h{62 * sx}l{-62 * sx} {62 * sy}Z" fill="#1d140d"/>')
a(T(600, 790, 62, 'the office, 1900', '#f1e2bd', 400, 'middle', 'Fell') + T(600, 836, 31, 'left to right: cat, coffee, typewriter, stapler, queue for the stapler.', '#d9c495', 400, 'middle', 'Fell', 'font-style="italic"'))
a(T(30, 882, 17, 'serial no. ' + CA, '#c9b184', 600, fam=M) + T(1172, 884, 28, '@officenoun', '#f1e2bd', 700, 'end'))
def sepia(im):
    s = im[PY:PY + PH, PX:PX + PW]; g = s @ np.array([.114, .587, .299], np.float32); g = (g - 128) * 1.04 + 130
    s[:] = np.stack([g * .76 + 6, g * .91 + 5, g * 1.04 + 8], -1); return im
render(W, H, ''.join(o), 'o1900', OUT, 6, sepia)
