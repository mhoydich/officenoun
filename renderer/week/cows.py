"""cows coming home at 5:12.   python3 cows.py out.png"""
import random, sys
from _a import *
W, H = 1200, 900; r = random.Random(512); COW = '#23163a'
o = []; a = o.append
for y, c in ((0, '#41316b'), (110, '#6a3f7c'), (200, '#9a4a7d'), (280, '#cf5a70'), (345, '#f0795c'), (400, '#ff9f55'), (450, '#ffc25c')): a(f'<rect y="{y}" width="1200" height="{600-y}" fill="{c}"/>')
a('<circle cx="372" cy="470" r="104" fill="#ffe08a"/>')
for x, y, w in ((90, 130, 260), (700, 96, 330), (820, 232, 220), (180, 300, 180)): a(f'<rect x="{x}" y="{y}" width="{w}" height="14" rx="7" fill="#fff" opacity=".13"/><rect x="{x+50}" y="{y+18}" width="{w*.55:.0f}" height="10" rx="5" fill="#fff" opacity=".1"/>')
a('<path d="M0 478Q190 420 420 486Q640 548 860 462Q1040 400 1200 452V900H0Z" fill="#7d3f68"/><path d="M0 560Q260 500 560 556Q860 606 1200 512V900H0Z" fill="#4f2f5c"/><path d="M0 636Q320 596 640 630Q930 656 1200 612V900H0Z" fill="#382450"/>')
# the farm, far off, with a light on
a('<g transform="translate(-300 34)"><g fill="#2b1a44"><path d="M900 478V440L945 406L990 440V478Z"/><rect x="990" y="448" width="72" height="30"/><path d="M984 450l42 -20l42 20Z"/></g><rect x="936" y="446" width="18" height="18" fill="#ffd45a"/></g>')
# the road
a('<path d="M0 726Q340 690 700 722Q960 744 1200 712V794Q940 832 660 806Q330 780 0 812Z" fill="#c98a6a"/><path d="M0 770Q340 734 690 764Q960 788 1200 754" stroke="#e0a67e" stroke-width="5" stroke-dasharray="30 34" fill="none"/>')
def cow(x, y, s, step, nod):
    leg = lambda px, k: f'<path d="M{px} -54L{px+k} -28L{px+k*1.4:.0f} 0" stroke="{COW}" stroke-width="13" fill="none" stroke-linejoin="round"/>'
    g = f'<ellipse cx="0" cy="3" rx="92" ry="9" fill="#000" opacity=".22"/>' + leg(-56, -9*step) + leg(-34, 9*step) + leg(34, -8*step) + leg(56, 10*step)
    g += f'<path d="M-72 -104Q-98 -92 -92 -44" stroke="{COW}" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="-92" cy="-37" rx="7" ry="13" fill="{COW}"/>'
    g += f'<path d="M-76 -92Q-76 -116 -46 -114L30 -112Q52 -126 70 -112Q80 -100 74 -72Q68 -46 44 -46L-52 -46Q-76 -52 -76 -92Z" fill="{COW}"/><path d="M-22 -46q10 20 30 0Z" fill="#b9648a"/>'
    g += f'<g transform="translate(64 {-102+nod})"><path d="M-10 -4L24 -20L48 -12L58 18Q56 34 38 30L4 20Z" fill="{COW}"/><path d="M28 -18q-2 -18 14 -20M42 -14q16 -4 18 -18" stroke="#ffe6c2" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="12" cy="-12" rx="16" ry="7" fill="{COW}" transform="rotate(-28 12 -12)"/><circle cx="34" cy="0" r="3.5" fill="#ffe6c2"/><path d="M44 16Q56 14 58 20Q56 32 42 30Z" fill="#c9748f"/></g>'
    g += f'<path d="M-58 -108q34 -6 44 14q-4 24 -30 18q-24 -6 -14 -32ZM8 -72q26 -14 38 4q0 20 -18 22q-24 2 -20 -26Z" fill="#f6ead9"/><circle cx="70" cy="{-62+nod*.6:.0f}" r="9" fill="#ffc93c"/>'
    return f'<g transform="translate({x} {y}) scale({s})">{g}</g>'
for x, y, step, nod in ((104, 757, 1, 4), (298, 753, -1, -3), (492, 756, .4, 6), (686, 764, -.7, 0), (880, 771, 1, -5)): a(cow(x, y, .8, step, nod))
# the sign
a('<rect x="1042" y="430" width="18" height="290" fill="#2b1a44"/><rect x="908" y="236" width="264" height="220" rx="14" fill="#2b1a44" opacity=".45" transform="translate(8 10)"/><rect x="908" y="236" width="264" height="220" rx="14" fill="#fff3da"/><rect x="920" y="248" width="240" height="196" rx="8" fill="none" stroke="#2b1a44" stroke-width="4"/>')
a(T(1040, 308, 44, 'cows home', '#2b1a44', 700, 'middle') + T(1040, 420, 112, '5:12', '#c92c12', 700, 'middle'))
a(N(('yellow', 'cow', 'square-black'), 1090, 716, 5))
for i in range(240):
    x, y = r.uniform(0, W), r.uniform(820, 900); a(f'<path d="M{x:.0f} {y:.0f}l{r.uniform(-5, 5):.0f} {-r.uniform(8, 20):.0f}" stroke="#5f3f6e" stroke-width="3" stroke-linecap="round"/>') if not (y > 852 and (x < 660 or x > 940)) else None
a(marks(W, H, '#f6dfe4', '#ffeecb', .85))
render(''.join(o), W, H, sys.argv[1], 1.6)
