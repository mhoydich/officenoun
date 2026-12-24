"""an org chart of the office plants.   python3 plants-chart.py out.png"""
from _b import *
W, H = 1200, 1500; OUT = sys.argv[1]; r = random.Random(1228)
NAVY, GREY, BG, LINE = '#0f2a43', '#5b6b7b', '#f4f6f8', '#8a9bac'
L1, L2, L3, POT, SOIL = '#2f8f5b', '#57b377', '#1f6e48', '#c8673f', '#5a3a26'
o = [f'<rect width="{W}" height="{H}" fill="{BG}"/>']; a = o.append
a(f'<rect width="1200" height="220" fill="{NAVY}"/><rect y="220" width="1200" height="10" fill="#57b377"/>')
a(T(64, 118, 72, 'the plants', '#ffffff', 700)); a(T(64, 178, 34, 'organization chart. as of this week, roughly.', '#a9c3da', 500))
a(T(1136, 118, 26, 'internal', '#ffffff', 700, 'end', ex='letter-spacing="4"') + T(1136, 154, 26, 'please water', '#a9c3da', 500, 'end'))
leaf = lambda x, y, q, l, w, c: f'<path d="M0 0Q{l * .5} {-w} {l} 0Q{l * .5} {w} 0 0Z" fill="{c}" transform="translate({x} {y}) rotate({q})"/>'
def pot(c=POT): return f'<path d="M-42 -54H42L32 0H-32Z" fill="{c}"/><rect x="-49" y="-68" width="98" height="17" rx="4" fill="{c}"/><path d="M-42 -51H42" stroke="#000" stroke-width="3" opacity=".18"/>'
def fern():
    s = ''
    for q in (-172, -148, -122, -98, -70, -44, -12):
        cx, cy = math.cos(math.radians(q)), math.sin(math.radians(q)); ex, ey = 78 * cx, -66 + 82 * cy + (30 if abs(cx) > .6 else 0); mx, my = 50 * cx, -66 + 100 * cy
        s += f'<path d="M0 -66Q{mx:.0f} {my:.0f} {ex:.0f} {ey:.0f}" stroke="{L3}" stroke-width="4" fill="none"/>'
        for k in range(1, 8):
            t = k / 8; x = 2 * (1 - t) * t * mx + t * t * ex; y = (1 - t) ** 2 * -66 + 2 * (1 - t) * t * my + t * t * ey; d = math.degrees(math.atan2(2 * (1 - t) * (my + 66) + 2 * t * (ey - my), 2 * (1 - t) * mx + 2 * t * (ex - mx)))
            s += leaf(round(x), round(y), round(d + 62), 19, 6, L1) + leaf(round(x), round(y), round(d - 62), 19, 6, L2)
    return s + pot()
def cactus():
    return f'<path d="M-20 -60V-154Q-20 -176 0 -176Q20 -176 20 -154V-60Z" fill="{L1}"/><path d="M-20 -100H-36Q-54 -100 -54 -118V-136Q-54 -148 -43 -148Q-32 -148 -32 -136V-122H-20ZM20 -116H36Q32 -116 32 -130V-150Q32 -162 43 -162Q54 -162 54 -150V-112Q54 -94 36 -94H20Z" fill="{L1}"/><path d="M-7 -168V-70M7 -168V-70" stroke="{L3}" stroke-width="3"/>' + ''.join(f'<path d="M{x} {y}l{d} -5" stroke="#10301f" stroke-width="2.5"/>' for x, y, d in ((-20, -150, -7), (-20, -130, -7), (-20, -82, -7), (20, -150, 7), (20, -80, 7), (-54, -124, -7), (54, -136, 7), (0, -176, 2))) + pot('#3f6fa3')
def monstera(): return ''.join(f'<path d="M0 -66Q{x * .3} {y * .8} {x} {y}" stroke="{L3}" stroke-width="5" fill="none"/>' + f'<g transform="translate({x} {y}) rotate({q})"><path d="M0 -36C36 -40 46 4 0 40C-46 4 -36 -40 0 -36Z" fill="{c}"/><path d="M0 -26V34M0 -8L30 -18M0 12L30 6M0 -8L-30 -18M0 12L-30 6" stroke="{BG}" stroke-width="3.5"/></g>' for x, y, q, c in ((-48, -124, -38, L1), (48, -128, 40, L2), (0, -160, 4, L3))) + pot('#e0a53a')
def snake(): return ''.join(f'<path d="M{x - 11} -60Q{x - 18 + l} {-h * .65} {x + l * 2} {-h}Q{x + 17 + l} {-h * .6} {x + 11} -60Z" fill="{c}" stroke="#d9d46a" stroke-width="4"/>' for x, h, l, c in ((-24, 148, -9, L3), (22, 160, 8, L3), (0, 184, 1, L1))) + pot('#6b5b8c')
def pothos():
    s = ''.join(leaf(x, y, q, 40, 20, c) for x, y, q, c in ((-8, -72, -160, L1), (6, -74, -20, L2), (-2, -78, -110, L3), (10, -76, -68, L1), (-14, -70, 178, L2), (16, -70, 4, L3)))
    s += f'<path d="M38 -66Q92 -70 90 -22T100 6M-36 -66Q-82 -66 -78 -12" stroke="{L3}" stroke-width="4" fill="none"/>' + ''.join(leaf(x, y, q, 25, 13, L2) for x, y, q in ((66, -70, -30), (90, -44, 20), (90, -26, 160), (92, -8, 10), (98, 4, 60), (-64, -64, -130), (-78, -40, 180), (-78, -14, 70)))
    return pot('#d86a6a') + s
def corner(): return f'<path d="M2 -66Q-4 -122 26 -144Q44 -150 50 -126" stroke="{L3}" stroke-width="7" fill="none" stroke-linecap="round"/>' + leaf(50, -126, 92, 42, 17, '#a9a54a') + leaf(2, -104, -150, 40, 16, L2) + f'<g transform="translate(-66 -8) rotate(-12)">{leaf(0, 0, 0, 40, 13, "#b98a3a")}</g>' + pot('#8d97a3')
def cutting(): return f'<path d="M0 -26Q-4 -70 4 -108" stroke="{L3}" stroke-width="5" fill="none"/>' + leaf(2, -84, -155, 40, 17, L2) + leaf(4, -106, -40, 40, 17, L1) + '<path d="M-30 -70H30V-6Q30 0 22 0H-22Q-30 0 -30 -6Z" fill="#cfe6f4" opacity=".55" stroke="#5b6b7b" stroke-width="4"/><path d="M-30 -44H30" stroke="#6fa8cc" stroke-width="3"/><path d="M0 -26q-10 8 -14 20M0 -26q8 10 8 20M0 -24v16" stroke="#e8e0cc" stroke-width="2.5" fill="none"/>'
def box(cx, y, w, plant, name, role, hi=False):
    a(f'<rect x="{cx - w / 2 + 4}" y="{y + 6}" width="{w}" height="300" rx="10" fill="#0f2a43" opacity=".12"/><rect x="{cx - w / 2}" y="{y}" width="{w}" height="300" rx="10" fill="#fff" stroke="{LINE}" stroke-width="2"/><rect x="{cx - w / 2}" y="{y}" width="{w}" height="10" rx="4" fill="{"#57b377" if hi else NAVY}"/>')
    a(f'<g transform="translate({cx} {y + 204}) scale(.98)">{plant}</g>')
    a(T(cx, y + 250, 30, name, NAVY, 700, 'middle')); a(T(cx, y + 283, 24, role, GREY, 500, 'middle'))
ln = lambda d, dash='': a(f'<path d="{d}" stroke="{LINE}" stroke-width="4" fill="none" {dash}/>')
# lines first
ln('M600 570V606M210 606H990M210 606V640M600 606V640M990 606V640'); ln('M210 940V1010M600 940V1010M990 940V1010')
ln('M748 420H880', 'stroke-dasharray="10 9"')
box(600, 270, 300, fern(), 'the fern', 'long-term planning', True)
box(990, 270, 310, cutting(), 'a cutting', 'intern. in water.')
box(210, 640, 340, cactus(), 'the cactus', 'legal')
box(600, 640, 340, monstera(), 'the big leafy one', 'facilities. and shade.')
box(990, 640, 340, snake(), 'the snake plant', 'nights and weekends')
box(210, 1010, 340, pothos(), 'the trailing one', 'outreach')
box(600, 1010, 340, corner(), 'the one in the corner', 'doing its best', True)
# the person with the watering can
a(f'<rect x="820" y="1010" width="340" height="300" rx="10" fill="none" stroke="{LINE}" stroke-width="3" stroke-dasharray="12 10"/>')
a(N(('blue-sky', 'firehydrant', 'square-black'), 990, 1216, 5, .15))
a(T(990, 1260, 30, 'watering', NAVY, 700, 'middle') + T(990, 1293, 24, 'acting. anyone else?', '#c92c12', 700, 'middle'))
a(T(600, 1382, 30, 'the trailing one reports to legal. it was not consulted.', NAVY, 700, 'middle'))
a(foot(W, H, GREY, NAVY, 1466, 64, 64))
render(W, H, ''.join(o), 'plants', OUT, 1.6)
