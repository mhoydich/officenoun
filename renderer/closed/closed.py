"""christmas day. closed, and somebody came in to water the plant.   python3 closed.py out.png"""
import sys, os, math, base64, random
OUT = sys.argv[1]; sys.argv = ['x']; sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
import numpy as np, cv2
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H = 1600, 2000; R = random.Random(25)
WALL, WALL2, FLOOR, FLOOR2, INK, SUNL, CREAM, SUN, CORAL, MINT, RED, WOOD, WOOD2 = '#35557a', '#2d496b', '#1f3350', '#2a4263', '#0f1c36', '#ffd58a', '#ffeecb', '#ffb81f', '#ff7a55', '#79d3bd', '#c92c12', '#8a5a3a', '#6e4530'
def noun(b, h, g, x, y, z, flip=False):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-square-' + g]]); im = np.zeros((32, 32, 4), np.uint8)
    for j in range(32):
        for i in range(32):
            if gr[j][i]: im[j, i] = [int(gr[j][i][k:k + 2], 16) for k in (4, 2, 0)] + [255]
    s = 32 * z; u = base64.b64encode(cv2.imencode('.png', cv2.resize(im, (s, s), interpolation=cv2.INTER_NEAREST))[1]).decode()
    return f'<g transform="translate({x + (s // 2 if flip else -(s // 2))} {y - s}){" scale(-1 1)" if flip else ""}"><image href="data:image/png;base64,{u}" width="{s}" height="{s}" style="image-rendering:pixelated"/></g>'
def poly(pts, f, e=''): return f'<path d="M{"L".join(f"{x:.1f} {y:.1f}" for x, y in pts)}z" fill="{f}" {e}/>'
def rect(x, y, w, h, f, r=0, e=''): return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{f}" {e}/>'
o = [rect(0, 0, W, H, WALL), rect(0, 0, W, 150, WALL2)]
HOR = 1190                                                             # where the wall meets the floor
# ---- the window: late sun, the sea, two palms and a wire
wx, wy, ww, wh = 150, 260, 860, 700
o.append(rect(wx - 34, wy - 34, ww + 68, wh + 68, CREAM)); o.append(f'<clipPath id="w"><rect x="{wx}" y="{wy}" width="{ww}" height="{wh}"/></clipPath><g clip-path="url(#w)">')
o += [rect(wx, wy, ww, wh, '#ffcf86'), rect(wx, wy, ww, 190, '#f7a672'), rect(wx, wy + 190, ww, 130, '#ffb978'), f'<circle cx="{wx+610}" cy="{wy+430}" r="104" fill="#fff3cf"/>', rect(wx, wy + 470, ww, 240, '#e8865d'), rect(wx, wy + 470, ww, 14, '#f3a06f')]
o += [rect(wx + 610 - d, wy + 494 + k * 27, 2 * d, 9, '#ffd89a', 4) for k, d in enumerate((92, 66, 108, 50, 76, 34, 58))]
def palm(x, y, h, s, lean):
    top = (x + lean, y - h); q = [f'<path d="M{x-7*s} {y}Q{x+lean*.2-5*s} {y-h*.5} {top[0]-4*s} {top[1]}L{top[0]+4*s} {top[1]}Q{x+lean*.2+6*s} {y-h*.5} {x+8*s} {y}z" fill="#5b2f3b"/>']
    for a in (-168, -140, -112, -70, -40, -12, 14, 196):
        L = 92 * s * (1 if abs(a + 90) > 30 else .8); ex, ey = top[0] + L * math.cos(math.radians(a)), top[1] + L * math.sin(math.radians(a)) + 34 * s
        cx, cy = top[0] + L * .55 * math.cos(math.radians(a)), top[1] + L * .62 * math.sin(math.radians(a)) - 16 * s
        q.append(f'<path d="M{top[0]} {top[1]}Q{cx} {cy} {ex} {ey}Q{cx+3*s} {cy+20*s} {top[0]} {top[1]+7*s}z" fill="#5b2f3b"/>')
    return ''.join(q)
o += [palm(wx + 190, wy + 720, 470, 1.25, 26), palm(wx + 372, wy + 720, 330, 1.0, -18), rect(wx, wy + 640, ww, 70, '#5b2f3b')]
o += [f'<path d="M{wx} {wy+300}Q{wx+430} {wy+352} {wx+ww} {wy+286}" fill="none" stroke="#5b2f3b" stroke-width="4"/>'] + [f'<path d="M{wx+x} {wy+y}q9 -14 18 0q-9 8 -18 0z" fill="#5b2f3b"/>' for x, y in ((486, 316), (512, 317))]
o.append('</g>'); o += [rect(wx + ww / 3 - 9, wy, 18, wh, CREAM), rect(wx + 2 * ww / 3 - 9, wy, 18, wh, CREAM), rect(wx - 60, wy + wh + 34, ww + 120, 30, '#e6cfa3')]
# ---- the door, with the sign the right way round for people outside, so from in here it says open
dx, dy, dw = 1150, 330, 330; o += [rect(dx - 26, dy - 26, dw + 52, HOR - dy + 26, WALL2), rect(dx, dy, dw, HOR - dy, WOOD), rect(dx + 42, dy + 42, dw - 84, 400, '#ffc98a'), rect(dx + 42, dy + 42, dw - 84, 90, '#f7a672'), rect(dx + dw / 2 - 7, dy + 42, 14, 400, WOOD), rect(dx + 42, dy + 500, dw - 84, 300, WOOD2), f'<circle cx="{dx+dw-28}" cy="{dy+476}" r="15" fill="{SUN}"/>']
o += [f'<path d="M{dx+dw/2} {dy+118}L{dx+76} {dy+196}M{dx+dw/2} {dy+118}L{dx+dw-76} {dy+196}" stroke="{INK}" stroke-width="5"/><circle cx="{dx+dw/2}" cy="{dy+116}" r="8" fill="{INK}"/>', f'<g transform="rotate(-2 {dx+dw/2} {dy+240})">' + rect(dx + 58, dy + 192, dw - 116, 104, CREAM, 10, f'stroke="{INK}" stroke-width="6"') + f'<text x="{dx+dw/2}" y="{dy+265}" font-size="68" font-weight="700" fill="{RED}" text-anchor="middle" letter-spacing="-1">open</text></g>']
# ---- the floor, and the sun lying across it
o += [rect(0, HOR, W, H - HOR, FLOOR), rect(0, HOR - 16, W, 16, WALL2)]
for k in range(3):
    a = wx + k * ww / 3 + 9; b = a + ww / 3 - 18; o.append(poly([(a + 170, HOR + 60), (b + 170, HOR + 60), (b * 1.18 + 300, HOR + 520), (a * 1.18 + 300, HOR + 520)], '#dba367', 'opacity=".62"'))
# ---- the string of lamps from the party, switched off, except the one that never does what it's told
pts = [(0, 176), (400, 214), (800, 196), (1200, 218), (1600, 170)]; o.append(f'<path d="M0 150Q200 250 420 196T840 196T1230 196T1600 150" fill="none" stroke="{INK}" stroke-width="7"/>')
WIRE = [((0, 150), (200, 250), (420, 196)), ((420, 196), (640, 142), (840, 196)), ((840, 196), (1040, 250), (1230, 196)), ((1230, 196), (1420, 142), (1600, 150))]
for k in range(17):
    u = (k + .5) / 17 * 4; q0, q1, q2 = WIRE[int(u)]; u %= 1; x, y = ((1 - u) ** 2 * q0[i] + 2 * u * (1 - u) * q1[i] + u * u * q2[i] for i in (0, 1)); on = k == 12; c = (CORAL, MINT, SUN, '#8fb4ff')[k % 4] if on else ('#5d5366', '#46666c', '#6d6350', '#4a5f86')[k % 4]
    o.append((f'<circle cx="{x}" cy="{y+31}" r="46" fill="{c}" opacity=".24"/>' if on else '') + f'<path d="M{x} {y+8}c18 0 20 22 13 34c-5 9 -8 14 -13 18c-5 -4 -8 -9 -13 -18c-7 -12 -5 -34 13 -34z" fill="{c}"/><path d="M{x-8} {y-4}h16v15h-16z" fill="{INK}"/>')
# ---- two desks nobody's at, hats on the screens
def desk(x, y, s, hat):
    q = [rect(x, y, 560 * s, 34 * s, '#e6cfa3'), rect(x + 24 * s, y + 34 * s, 28 * s, 250 * s, '#b99a6c'), rect(x + 508 * s, y + 34 * s, 28 * s, 250 * s, '#b99a6c'), rect(x + 330 * s, y + 34 * s, 178 * s, 170 * s, '#cdb184')] + [rect(x + 344 * s, y + (48 + 52 * k) * s, 150 * s, 40 * s, '#b99a6c') + rect(x + 402 * s, y + (62 + 52 * k) * s, 34 * s, 9 * s, INK) for k in range(3)]
    sx, sy = x + 96 * s, y - 226 * s; q += [rect(sx + 66 * s, sy + 190 * s, 110 * s, 38 * s, '#b8b2a2'), rect(sx, sy, 242 * s, 196 * s, '#d9d3c2', 16 * s), rect(sx + 22 * s, sy + 20 * s, 198 * s, 140 * s, '#22344f', 12 * s), rect(sx + 184 * s, sy + 171 * s, 26 * s, 9 * s, '#8b8676', 4 * s)]
    q.append(f'<path d="M{sx+64*s} {sy+2*s}L{sx+121*s} {sy-128*s}L{sx+178*s} {sy+2*s}z" fill="{hat[0]}"/>' + f'<path d="M{sx+82*s} {sy-40*s}L{sx+160*s} {sy-40*s}L{sx+148*s} {sy-68*s}L{sx+94.5*s} {sy-68*s}z" fill="{hat[1]}"/><circle cx="{sx+121*s}" cy="{sy-130*s}" r="{17*s}" fill="{CREAM}"/>')
    q += [rect(x + 400 * s, y - 62 * s, 58 * s, 62 * s, hat[1], 6 * s), f'<path d="M{x+458*s} {y-48*s}c34 -4 34 40 0 36" fill="none" stroke="{hat[1]}" stroke-width="{10*s}"/>']
    return ''.join(q)
o += [desk(930, 1420, 1.0, (RED, SUN)), desk(1100, 1730, 1.16, ('#33488f', MINT))]
# ---- what's left on the floor
o += [f'<path d="M700 1880l64 -22l18 30l-52 26z" fill="{RED}"/><path d="M764 1858l22 -6l14 26l-18 10z" fill="{CORAL}"/>', f'<g transform="translate(-330 214) rotate(14 640 1650)">{rect(590, 1636, 100, 30, MINT, 6)}<path d="M590 1636l-34 -12v54l34 -12zM690 1636l34 -12v54l-34 -12z" fill="{MINT}"/>{rect(612, 1636, 10, 30, CREAM)}{rect(658, 1636, 10, 30, CREAM)}</g>']
o += [f'<g transform="rotate({R.randint(0, 90)} {x} {y})">{rect(x, y, 13, 13, c)}</g>' for x, y, c in [(R.randint(60, 900), R.randint(1800, 1900) if _ % 2 else R.randint(1640, 1960), R.choice([SUN, CORAL, MINT, CREAM, '#8fb4ff'])) for _ in range(30)] if not (x < 400 and y > 1870) and not (560 < x < 940 and y < 1800)]
# ---- the plant, in the sun
px, py = 330, 1560
o.append(f'<path d="M{px-112} {py}L{px+112} {py}L{px+84} {py+214}L{px-84} {py+214}z" fill="{CORAL}"/><path d="M{px-126} {py-34}h252v50h-252z" fill="#e5633f"/><path d="M{px+40} {py+16}L{px+112} {py+16}L{px+84} {py+214}L{px+36} {py+214}z" fill="#e5633f"/>')
def leaf(a, L, w, c, c2):
    x0, y0 = px, py - 30; ux, uy = math.cos(math.radians(a)), math.sin(math.radians(a)); sx, sy = x0 + ux * L * .42, y0 + uy * L * .42 - 20; ex, ey = x0 + ux * L, y0 + uy * L; nx, ny = -(ey - sy), ex - sx; n = math.hypot(nx, ny); nx, ny = nx / n * w, ny / n * w; mx, my = (sx + ex) / 2, (sy + ey) / 2
    return f'<path d="M{x0} {y0}Q{x0+ux*L*.1} {y0-L*.3} {sx} {sy}" fill="none" stroke="#2f7d62" stroke-width="12"/><path d="M{sx} {sy}Q{mx+nx} {my+ny} {ex} {ey}Q{mx-nx} {my-ny} {sx} {sy}z" fill="{c}"/><path d="M{sx} {sy}Q{mx+nx} {my+ny} {ex} {ey}z" fill="{c2}"/>'
for a, L, w, k in ((-160, 320, 92, 0), (-136, 440, 104, 1), (-49, 440, 104, 0), (-112, 520, 104, 0), (-70, 540, 108, 1), (-91, 420, 92, 0)): o.append(leaf(a, L, w, *(('#3fa27c', '#56b98f') if k else ('#2f8a69', '#46a882'))))
# ---- and whoever it is
nx, ny = 744, 1790; o.append(f'<ellipse cx="{nx+40}" cy="{ny+4}" rx="170" ry="20" fill="{INK}" opacity=".35"/>'); o.append(noun('computerblue', 'owl', 'red', nx, ny, 12, True))
cx, cy = 548, 1440; o.append(f'<g transform="rotate(-20 {cx} {cy})"><path d="M{cx-58} {cy-44}h116v96h-116z" fill="{SUN}"/><path d="M{cx+26} {cy-44}h32v96h-32z" fill="#e09a10"/><path d="M{cx-58} {cy+30}L{cx-150} {cy-44}L{cx-132} {cy-60}L{cx-58} {cy-6}z" fill="{SUN}"/><path d="M{cx-168} {cy-34}l40 -44l14 14l-40 44z" fill="#e09a10"/><path d="M{cx-20} {cy-44}c0 -64 96 -56 88 8c-4 30 -10 40 -10 50" fill="none" stroke="#e09a10" stroke-width="15"/></g>')
for k in range(4):
    x, y = cx - 158 + k * 9, cy + 14 + k * 9; o.append(f'<path d="M{x} {y}q-{12+k*3} 14 -{16+k*4} {62-k*8}" fill="none" stroke="#bfe6ff" stroke-width="6" stroke-linecap="round" stroke-dasharray="22 14" stroke-dashoffset="{k*9}"/>')
o.append(f'<text x="60" y="{H-56}" font-size="44" font-weight="700" fill="{CREAM}">@officenoun</text>')
F = '/tmp/wk/presents/public/lights/jost-latin-700-normal.woff2'
html = f'<style>@font-face{{font-family:J;src:url(file://{F});font-weight:700}}body{{margin:0}}svg{{display:block;font-family:J}}</style><svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">{"".join(o)}</svg>'
open('/tmp/wk/closed.html', 'w').write(html)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H}); g.goto('file:///tmp/wk/closed.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(250); g.screenshot(path=OUT); b.close()
