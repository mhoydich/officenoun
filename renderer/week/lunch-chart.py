"""lunch by the numbers. the pie chart is a pie.   python3 lunch-chart.py out.png"""
import math, random, sys
from _a import *
W, H = 1200, 1200; INK = '#20262e'; r = random.Random(12)
o = [face('Type', 'courier-prime', 700), face('Type', 'courier-prime', 400)]; a = o.append
a(f'<rect width="{W}" height="{H}" fill="#eef1e8"/>')
for k in range(0, 1201, 24):
    major = k % 120 == 0; c = '#8fb3a5' if major else '#c3d8cc'; a(f'<path d="M{k} 0V{H}M0 {k}H{W}" stroke="{c}" stroke-width="{1.6 if major else 1}" fill="none"/>')
a(T(64, 112, 68, 'lunch, by the numbers.', INK, 700, 'start', 'Type', 'letter-spacing="-2"') + T(66, 168, 32, 'we had no numbers. we had a pie.', INK, 400, 'start', 'Type'))
CX, CY, R = 600, 660, 292
a(f'<circle cx="{CX+14}" cy="{CY+20}" r="{R+62}" fill="#20262e" opacity=".14"/><circle cx="{CX}" cy="{CY}" r="{R+60}" fill="#fdfdfb"/><circle cx="{CX}" cy="{CY}" r="{R+48}" fill="none" stroke="#33488f" stroke-width="6"/><circle cx="{CX}" cy="{CY}" r="{R+38}" fill="none" stroke="#33488f" stroke-width="2"/>')
P = lambda t, rr, x=CX, y=CY: (x + rr * math.sin(math.radians(t)), y - rr * math.cos(math.radians(t)))
CUTS = [(0, 108), (108, 176), (176, 228), (228, 270), (270, 342), (342, 360)]
mids = []
for i, (t0, t1) in enumerate(CUTS):
    m = (t0 + t1) / 2; dx, dy = P(m, 15, 0, 0); cx, cy = CX + dx, CY + dy; mids.append((m, cx, cy))
    arc = lambda rr: f'M{cx} {cy}L{P(t0, rr, cx, cy)[0]:.1f} {P(t0, rr, cx, cy)[1]:.1f}A{rr} {rr} 0 {1 if t1-t0 > 180 else 0} 1 {P(t1, rr, cx, cy)[0]:.1f} {P(t1, rr, cx, cy)[1]:.1f}Z'
    a(f'<path d="{arc(R)}" transform="translate(5 9)" fill="#6b3410" opacity=".35"/><path d="{arc(R)}" fill="#8e1f2c"/><clipPath id="c{i}"><path d="{arc(R-9)}"/></clipPath><g clip-path="url(#c{i})">')
    a(''.join(f'<circle cx="{cx + r.uniform(-R, R):.0f}" cy="{cy + r.uniform(-R, R):.0f}" r="{r.uniform(9, 17):.0f}" fill="{r.choice(["#a92a37", "#7a1624", "#b8333d"])}"/>' for _ in range(230)))
    for ang in (38, -52):
        a(f'<g transform="rotate({ang} {CX} {CY})">')
        for k in range(-4, 5):
            a(f'<rect x="{CX + k*78 - 19 + dx}" y="{CY - R - 40}" width="38" height="{2*R+80}" fill="#e9aa4d"/><rect x="{CX + k*78 - 19 + dx}" y="{CY - R - 40}" width="7" height="{2*R+80}" fill="#c9822d"/><rect x="{CX + k*78 - 6 + dx}" y="{CY - R - 40}" width="11" height="{2*R+80}" fill="#f6c873"/>')
        a('</g>')
    a('</g>')
    # the crimped rim
    n = max(2, round((t1 - t0) / 8.6)); step = (t1 - t0) / n
    for k in range(n):
        x, y = P(t0 + step * (k + .5), R - 9, cx, cy); a(f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="{R*math.radians(step)/2 + 1:.1f}" ry="19" transform="rotate({t0 + step*(k+.5):.1f} {x:.1f} {y:.1f})" fill="#e3a041" stroke="#a5651d" stroke-width="3"/>')
def flag(i, fx, fy, w, lines, c, rr=.6):
    m, cx, cy = mids[i]; x, y = P(m, R * rr, cx, cy); h = 24 + 36 * len(lines)
    ex, ey = fx + w / 2, fy + h / 2
    a(f'<ellipse cx="{x:.0f}" cy="{y:.0f}" rx="10" ry="6" fill="#5a2a08" opacity=".45"/><path d="M{x:.0f} {y:.0f}L{ex:.0f} {ey:.0f}" stroke="#7b5a2e" stroke-width="6" stroke-linecap="round"/><circle cx="{x:.0f}" cy="{y:.0f}" r="6" fill="{INK}"/>')
    a(f'<path d="M{fx} {fy}H{fx+w}L{fx+w-18} {fy+h/2}L{fx+w} {fy+h}H{fx}Z" transform="translate(4 7)" fill="#20262e" opacity=".2"/><path d="M{fx} {fy}H{fx+w}L{fx+w-18} {fy+h/2}L{fx+w} {fy+h}H{fx}Z" fill="{c}" stroke="{INK}" stroke-width="3" stroke-linejoin="round"/>')
    a(''.join(T(fx + (w - 14) / 2, fy + 39 + 36 * k, 30, l, INK, 700, 'middle', 'Type') for k, l in enumerate(lines)))
flag(0, 862, 262, 280, ['deciding'], '#ffd45a')
flag(1, 812, 942, 344, ['standing at the', 'open fridge'], '#ff9fb0')
flag(2, 452, 1006, 332, ['watching the', 'microwave'], '#8fe3cd')
flag(3, 36, 898, 300, ['one of your', 'chips'], '#c9b5ff')
flag(4, 36, 330, 210, ['lunch'], '#ffffff')
flag(5, 252, 222, 392, ['crumbs, counted'], '#ffb08f', .72)
a(T(66, 1138, 24, 'fig. 1. drawn from memory, shortly before lunch.', INK, 400, 'start', 'Type'))
a(marks(W, H, INK, INK))
render(''.join(o), W, H, sys.argv[1])
