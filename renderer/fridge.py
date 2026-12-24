"""something's been put on the fridge.   python3 fridge.py out.png '{"note": [...], ...}'"""
import sys, os, json, base64, math
OUT = sys.argv[1]; J = json.loads(sys.argv[2]) if len(sys.argv) > 2 else {}; sys.argv = ['x']
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
from show import PART, folk
from playwright.sync_api import sync_playwright
W, H, TMP = 1080, J.get('h', 1080), '/tmp/wk/fridge'
F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'
def noun(b, h, g, x, y, z): gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-' + g]]); return ''.join(f'<rect x="{x + i * z}" y="{y + j * z}" width="{z + .3}" height="{z + .3}" fill="#{gr[j][i]}"/>' for j in range(32) for i in range(32) if gr[j][i])
sh = lambda x, y, w, h, r=0: f'<rect x="{x + 7}" y="{y + 10}" width="{w}" height="{h}" rx="{r}" fill="#0b1533" opacity=".18"/>'
def magnet(x, y, c, r=17): return f'<circle cx="{x + 3}" cy="{y + 5}" r="{r}" fill="#0b1533" opacity=".25"/><circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/><circle cx="{x - 5}" cy="{y - 5}" r="{r * .28}" fill="#ffffff" opacity=".7"/>'
o = ['<rect width="1080" height="%d" fill="#ffcf7a"/>' % H, *(f'<path d="M0 {y}H1080" stroke="#f3bb5c" stroke-width="3"/>' for y in range(60, H - 130, 60)), *(f'<path d="M{x + (30 if (y // 60) % 2 else 0)} {y}v60" stroke="#f3bb5c" stroke-width="3"/>' for y in range(0, H - 150, 60) for x in range(0, 1100, 120)), f'<rect y="{H - 130}" width="1080" height="130" fill="#33488f"/><rect y="{H - 130}" width="1080" height="10" fill="#22336b"/>']
fx, fy, fw, fh = 330, 60, 690, H - 130
o += [f'<ellipse cx="{fx + fw / 2}" cy="{H - 62}" rx="{fw / 2 + 24}" ry="20" fill="#0b1533" opacity=".28"/>', f'<rect x="{fx + 30}" y="{fy + fh - 20}" width="60" height="34" rx="6" fill="#13204d"/><rect x="{fx + fw - 90}" y="{fy + fh - 20}" width="60" height="34" rx="6" fill="#13204d"/>', f'<rect x="{fx}" y="{fy}" width="{fw}" height="{fh}" rx="46" fill="#79d3bd"/><path d="M{fx + fw - 46} {fy}a46 46 0 0 1 46 46V{fy + fh - 46}a46 46 0 0 1 -46 46h-14V{fy}z" fill="#5fbda6"/>', f'<path d="M{fx} {fy + 206}H{fx + fw}" stroke="#3f9983" stroke-width="7"/>', f'<rect x="{fx + 34}" y="{fy + 84}" width="24" height="92" rx="12" fill="#fbf8f0"/><rect x="{fx + 34}" y="{fy + 244}" width="24" height="210" rx="12" fill="#fbf8f0"/>', f'<text x="{fx + fw / 2 + 20}" y="{fy + 122}" font-size="46" font-weight="700" fill="#fbf8f0" text-anchor="middle" letter-spacing="9">CHILLY</text>']
nx, ny, nw, nh = fx + 128, fy + 262, 440, J.get('nh', 500); o += [f'<g transform="rotate({J.get("tilt", -2.4)} {nx + nw / 2} {ny + nh / 2})">', sh(nx, ny, nw, nh), f'<rect x="{nx}" y="{ny}" width="{nw}" height="{nh}" fill="{J.get("paper", "#fbf8f0")}"/>']
y = ny + 40
for text, size, weight, color, gap in J.get('note', []): y += size * .92 + gap; o.append(f'<text x="{nx + nw / 2}" y="{y:.0f}" font-size="{size}" font-weight="{weight}" fill="{color}" text-anchor="middle" letter-spacing="{-size * .02:.1f}">{text}</text>')
o += ['</g>', magnet(nx + nw / 2 - 6, ny + 8, J.get('magnet', '#c92c12'), 20), magnet(fx + 610, fy + 300, '#ffb81f'), magnet(fx + 596, fy + 850 if H > 1000 else fy + 700, '#ff9fb0'), magnet(fx + 92, fy + 700, '#33488f')]
n = J.get('noun', ['bluegrey', 'milk', 'square-red']); o += [f'<ellipse cx="160" cy="{H - 58}" rx="112" ry="14" fill="#0b1533" opacity=".28"/>', f'<g shape-rendering="crispEdges">{noun(*n, 160 - 160, H - 60 - 320, 10)}</g>', f'<text x="1040" y="{H - 28}" font-size="30" font-weight="700" fill="#ffeecb" text-anchor="end">@officenoun</text>']
svg = f'<svg width="{W}" height="{H}" viewBox="0 0 {W} {H}" xmlns="http://www.w3.org/2000/svg">{"".join(o)}</svg>'
open(TMP + '/p.html', 'w').write(f'<meta charset="utf-8"><style>@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style>{svg}')
with sync_playwright() as p: b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H}, device_scale_factor=J.get('scale', 1)); g.goto(f'file://{TMP}/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(120); g.screenshot(path=OUT); b.close()
