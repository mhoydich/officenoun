"""three switches to look for: a wall plate with three big light switches.   python3 switches.py out.png"""
from _x import *
W, H = 1200, 1500; OUT = sys.argv[1]
INK, CREAM, RED, SUN, NAVY = '#1c2b2a', '#fbf6e8', '#c92c12', '#ffb81f', '#13204d'
o = []; a = o.append
a(face('Play', 'playfair-display', 700))
a('<defs><pattern id="paper" width="80" height="80" patternUnits="userSpaceOnUse"><rect width="80" height="80" fill="#8fd3bd"/><rect width="34" height="80" fill="#82c9b2"/><circle cx="57" cy="20" r="5" fill="#a9e2d0"/><circle cx="57" cy="60" r="5" fill="#a9e2d0"/></pattern>'
  '<linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe8a6"/><stop offset=".3" stop-color="#d9a93f"/><stop offset=".55" stop-color="#f6d57a"/><stop offset=".8" stop-color="#b98a2a"/><stop offset="1" stop-color="#e8c264"/></linearGradient>'
  '<linearGradient id="up" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfc8b4"/><stop offset="1" stop-color="#e9e3d2"/></linearGradient>'
  '<linearGradient id="dn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e4ddca"/></linearGradient></defs>')
a(f'<rect width="{W}" height="{H}" fill="url(#paper)"/>')
a(T(40, 56, 26, 'the office explains · no. 5', NAVY, 700))
a(T(600, 160, 88, 'three switches', NAVY, 700, 'middle', 'Play'))
a(T(600, 248, 88, 'to look for', NAVY, 700, 'middle', 'Play'))
# the plate
PY, PH = 290, 750
a(f'<rect x="62" y="{PY + 14}" width="330" height="{PH}" rx="34" fill="#1c3b33" opacity=".35"/><rect x="50" y="{PY}" width="330" height="{PH}" rx="34" fill="url(#brass)" stroke="#7c5a14" stroke-width="4"/><rect x="66" y="{PY + 16}" width="298" height="{PH - 32}" rx="22" fill="none" stroke="#8a6718" stroke-width="3" opacity=".7"/>')
def screw(x, y, q): return f'<circle cx="{x}" cy="{y}" r="14" fill="#cfa13b" stroke="#6e4f10" stroke-width="3"/><path d="M{x - 10} {y}h20" stroke="#6e4f10" stroke-width="5" transform="rotate({q} {x} {y})"/>'
def engrave(x, y, z, t, fam='Play', ex=''): return T(x, y + 2, z, t, '#fff1c4', 700, 'middle', fam, ex) + T(x, y, z, t, '#4a3406', 700, 'middle', fam, ex)
for x, y, q in ((96, PY + 40, 20), (334, PY + 40, -55), (96, PY + PH - 40, 70), (334, PY + PH - 40, -10)): a(screw(x, y, q))
rows = (('mint', 'somebody can print more', 'of the coin whenever', 'they like.'),
        ('freeze', 'somebody can lock the', 'coins in your wallet so', 'you can’t move them.'),
        ('update', 'somebody can change', 'the name and the', 'picture.'))
for i, (name, l1, l2, l3) in enumerate(rows):
    y = PY + 36 + i * 236; cx = 215
    a(engrave(cx, y + 36, 44, name))
    # a rocker, pushed to off: the bottom half is in
    a(f'<rect x="{cx - 66}" y="{y + 54}" width="132" height="164" rx="16" fill="#5a4210"/>')
    a(f'<path d="M{cx - 56} {y + 64}H{cx + 56}L{cx + 52} {y + 130}H{cx - 52}Z" fill="url(#dn)"/><path d="M{cx - 52} {y + 130}H{cx + 52}L{cx + 56} {y + 208}H{cx - 56}Z" fill="url(#up)"/><path d="M{cx - 52} {y + 130}H{cx + 52}" stroke="#a89f86" stroke-width="3"/>')
    a(T(cx, y + 108, 30, 'on', '#8d8670', 700, 'middle') + T(cx, y + 180, 34, 'off', NAVY, 700, 'middle'))
    a(f'<circle cx="{cx + 108}" cy="{y + 136}" r="13" fill="#4a3406"/><circle cx="{cx + 108}" cy="{y + 136}" r="8" fill="#7d7460"/>')
    # what on would do
    ty = y + 22
    a(f'<rect x="410" y="{ty}" width="750" height="208" rx="22" fill="{CREAM}" stroke="{NAVY}" stroke-width="4"/>')
    a(T(440, ty + 48, 32, f'if {name} is on:', RED, 700))
    for k, l in enumerate((l1, l2, l3)): a(T(440, ty + 96 + k * 45, 39, l, INK, 700))
    ix, iy = 1050, ty + 110
    if i == 0:
        for k in range(3): a(f'<ellipse cx="{ix}" cy="{iy + 56 - k * 17}" rx="50" ry="18" fill="{SUN}" stroke="#7a4a00" stroke-width="4"/>')
        for dx, dy in ((-34, -18), (16, -46), (44, -8)): a(f'<circle cx="{ix + dx}" cy="{iy + dy}" r="23" fill="{SUN}" stroke="#7a4a00" stroke-width="4"/>' + T(ix + dx, iy + dy + 10, 30, '+', '#7a4a00', 700, 'middle'))
    elif i == 1:
        a(f'<path d="M{ix - 36} {iy - 8}v-24a36 36 0 0 1 72 0v24" fill="none" stroke="#5c6f7a" stroke-width="18"/><rect x="{ix - 60}" y="{iy - 12}" width="120" height="96" rx="14" fill="#8fb4ff" stroke="{NAVY}" stroke-width="5"/><circle cx="{ix}" cy="{iy + 28}" r="14" fill="{NAVY}"/><path d="M{ix - 7} {iy + 30}h14l5 30h-24Z" fill="{NAVY}"/>')
    else:
        a(f'<g transform="rotate(-7 {ix} {iy})"><rect x="{ix - 72}" y="{iy - 52}" width="144" height="110" rx="12" fill="#fff" stroke="{NAVY}" stroke-width="4"/><rect x="{ix - 72}" y="{iy - 52}" width="144" height="34" rx="12" fill="{RED}"/>' + T(ix, iy - 27, 23, 'name', '#fff', 700, 'middle') + f'<path d="M{ix - 48} {iy + 24}h96M{ix - 36} {iy + 42}h72" stroke="#b9b2a0" stroke-width="7" stroke-linecap="round"/>' + f'<path d="M{ix - 46} {iy + 6}h92" stroke="{NAVY}" stroke-width="5"/></g>')
        a(f'<g transform="translate({ix + 46} {iy + 50}) rotate(40)"><rect x="-10" y="-52" width="20" height="62" fill="{SUN}" stroke="{NAVY}" stroke-width="3"/><path d="M-10 10L0 32L10 10Z" fill="#f2d2a4" stroke="{NAVY}" stroke-width="3"/><rect x="-10" y="-66" width="20" height="14" fill="#ff9fb0" stroke="{NAVY}" stroke-width="3"/></g>')
# our reading
a(f'<rect x="40" y="1062" width="1120" height="92" rx="16" fill="{NAVY}"/>')
a(T(68, 1100, 29, 'ours, looked up on the chain,', '#cdd9ff', 500)); a(T(68, 1136, 29, '24 dec 2026:', '#cdd9ff', 500))
a(T(1134, 1128, 62, 'off, off, off.', SUN, 700, 'end'))
# what the explorers call them
a(T(600, 1199, 29, 'on block explorers (solscan is one) these are called “authority”.', NAVY, 700, 'middle'))
a(T(600, 1237, 29, 'off is written as “none”, “null” or “revoked”.', NAVY, 700, 'middle'))
# not safe
a(f'<rect x="40" y="1262" width="930" height="148" rx="16" fill="{CREAM}" stroke="{RED}" stroke-width="5"/>')
a(T(70, 1309, 36, 'all three off doesn’t mean safe.', RED, 700))
a(T(70, 1352, 29, 'somebody can still own most of it.', INK, 500)); a(T(70, 1389, 29, 'that’s what a bubble map is for.', INK, 500))
for x, y, q, c in ((820, 1340, 56, '#ff5f3f'), (902, 1307, 27, '#b79bff'), (912, 1374, 23, '#8fb4ff'), (740, 1377, 19, '#ffb81f'), (734, 1310, 14, '#79d3bd')):
    a(f'<circle cx="{x}" cy="{y}" r="{q}" fill="{c}" stroke="{NAVY}" stroke-width="3"/>')
a(N(('rust', 'outlet', 'square-black'), 1078, 1410, 4, .3))
a(T(40, 1446, 25, 'our own coin. we made it, we hold some, it promises nothing.', NAVY, 500))
a(marks(W, H, NAVY, NAVY))
render(''.join(o), OUT)
