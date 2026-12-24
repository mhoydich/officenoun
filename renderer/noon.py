"""noon in athens, for somebody who was born then.   python3 noon.py out.png"""
import sys, math, os
OUT = sys.argv[1]; sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/penny']
from daypass import N as NN
from playwright.sync_api import sync_playwright
W, H = 1080, 1350; F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; o = []; a = o.append
a('<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6fc4"/><stop offset=".7" stop-color="#7cc3ee"/><stop offset="1" stop-color="#cfeaf6"/></linearGradient></defs><rect width="1080" height="1350" fill="url(#s)"/>')
cx, cy, r = 540, 330, 196                                                                  # the sun, which is also the clock
for i in range(24):
    t = i * math.pi / 12; l = 330 if i % 2 == 0 else 286; w = .062; a(f'<path d="M{cx + (r + 26) * math.sin(t - w):.1f} {cy - (r + 26) * math.cos(t - w):.1f}L{cx + l * math.sin(t):.1f} {cy - l * math.cos(t):.1f}L{cx + (r + 26) * math.sin(t + w):.1f} {cy - (r + 26) * math.cos(t + w):.1f}Z" fill="#ffc93c"/>')
a(f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="#ffc93c"/><circle cx="{cx}" cy="{cy}" r="{r - 22}" fill="#fff3cf"/>')
for i in range(12): t = i * math.pi / 6; q = r - 44; a(f'<path d="M{cx + q * math.sin(t):.1f} {cy - q * math.cos(t):.1f}L{cx + (q - (26 if i % 3 == 0 else 15)) * math.sin(t):.1f} {cy - (q - (26 if i % 3 == 0 else 15)) * math.cos(t):.1f}" stroke="#13204d" stroke-width="{10 if i % 3 == 0 else 6}" stroke-linecap="round"/>')
a(f'<path d="M{cx} {cy + 26}V{cy - 82}" stroke="#13204d" stroke-width="18" stroke-linecap="round"/><path d="M{cx} {cy + 26}V{cy - 126}" stroke="#c92c12" stroke-width="8" stroke-linecap="round"/><circle cx="{cx}" cy="{cy}" r="15" fill="#13204d"/>')
a('<path d="M0 930C160 866 300 880 430 902S760 850 1080 912V1350H0Z" fill="#2f86c9"/>')    # the sea, then the town
for x, y, w, h, c in ((-20, 862, 170, 300, '#ffffff'), (120, 900, 150, 260, '#f3f6fb'), (236, 842, 124, 320, '#ffffff'), (748, 872, 140, 290, '#ffffff'), (866, 836, 128, 330, '#f3f6fb'), (972, 888, 140, 280, '#ffffff')):
    a(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}"/><rect x="{x + w * .36:.0f}" y="{y + 54}" width="{w * .28:.0f}" height="58" rx="{w * .14:.0f}" fill="#2468ad"/><rect x="{x + w * .36:.0f}" y="{y + 84}" width="{w * .28:.0f}" height="34" fill="#2468ad"/>')
a('<path d="M224 842a74 74 0 0 1 148 0Z" fill="#2468ad"/><path d="M298 768v-26M288 752h20" stroke="#2468ad" stroke-width="0"/><path d="M856 836a74 74 0 0 1 148 0Z" fill="#2468ad"/>')
for i in range(2): a(f'<rect x="{-10}" y="{1116 + i * 50}" width="1100" height="300" fill="{["#ffffff", "#eef2f8"][i % 2]}"/><rect x="-10" y="{1116 + i * 50}" width="1100" height="7" fill="#d5dfec"/>')
for x, y in ((40, 1098), (1010, 1098)): a(f'<rect x="{x - 32}" y="{y - 26}" width="64" height="60" rx="6" fill="#d0673c"/>' + ''.join(f'<circle cx="{x + dx}" cy="{y - 48 + dy}" r="17" fill="{c}"/>' for dx, dy, c in ((-26, 4, '#e0457b'), (0, -14, '#ff6fa3'), (26, 4, '#e0457b'), (-12, -28, '#ff6fa3'), (14, -30, '#e0457b'))))
Z = 15; NX, NY = 540 - 16 * Z, 1150 - 32 * Z; a(f'<ellipse cx="540" cy="1152" rx="116" ry="15" fill="#13204d" opacity=".32"/><image x="{NX}" y="{NY}" width="{32 * Z}" height="{32 * Z}" href="{NN("tuba", "body-redpinkish", "snowflake", "square-honey")}" style="image-rendering:pixelated"/>')
note = lambda x, y, s, c, r_: f'<g transform="translate({x} {y}) rotate({r_}) scale({s})"><ellipse cx="0" cy="0" rx="17" ry="13" fill="{c}" transform="rotate(-18)"/><path d="M15 -5V-66C22 -50 40 -48 38 -26" stroke="{c}" stroke-width="7" fill="none" stroke-linecap="round"/></g>'
for q in ((790, 700, 1.15, '#13204d', 8), (872, 628, 1.3, '#c92c12', -8), (960, 706, 1.05, '#13204d', 12), (800, 560, .95, '#c92c12', 14), (936, 540, 1.1, '#13204d', -4)): a(note(*q))
a('<text x="540" y="1246" font-size="74" font-weight="700" fill="#13204d" text-anchor="middle" letter-spacing="-2">right on time.</text><text x="540" y="1306" font-size="34" font-weight="500" fill="#13204d" text-anchor="middle">athens, 12:00, december 24</text><text x="1040" y="1330" font-size="0" fill="#13204d">.</text><text x="36" y="58" font-size="28" font-weight="700" fill="#ffffff">@officenoun</text>')
open('/tmp/wk/noon/p.html', 'w').write(f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style><svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}">{"".join(o)}</svg>')
with sync_playwright() as p: b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H}); g.goto('file:///tmp/wk/noon/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(150); g.screenshot(path=OUT); b.close(); print(OUT, os.path.getsize(OUT))
