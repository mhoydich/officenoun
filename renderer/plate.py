"""a job title, in gold leaf, on the glass.   python3 plate.py batch.json outdir
batch: [{"n": 1, "title": ["regional", "stapler", "lead"], "small": "please knock", "noun": ["body","head","square-red"], "wall": "#79d3bd"}]"""
import sys, json, html, os
J = json.load(open(sys.argv[1])); D = sys.argv[2]; sys.argv = ['x']; os.makedirs(D, exist_ok=True)
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/fifteen', '/tmp/live/renderer/receipts']
from show import PART, folk
from PIL import ImageFont
from playwright.sync_api import sync_playwright
W = H = 1080; F = '/tmp/wk/presents/public/lights/jost-latin-%d-normal.woff2'; LIM = os.path.expanduser('~/.fonts/Limelight.ttf')
def noun(b, h, g, x, y, z): gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-' + g]]); return '<g shape-rendering="crispEdges">' + ''.join(f'<rect x="{x + i * z}" y="{y + j * z}" width="{z}" height="{z}" fill="#{gr[j][i][:6]}"/>' for j in range(32) for i in range(32) if gr[j][i]) + '</g>'
def door(j):
    c = j.get('wall', '#79d3bd'); t = j['title']; fit = lambda s, w: min(j.get('max', 118), w / max(.1, ImageFont.truetype(LIM, 200).getlength(s) / 200)); z = min(fit(s, 452) for s in t); z = min(z, 330 / (len(t) * 1.04)); lh = z * 1.06; y0 = 372 - lh * (len(t) - 1) / 2 + z * .34
    o = ['<defs><linearGradient id="au" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset=".45" stop-color="#e2a92c"/><stop offset=".55" stop-color="#b97a10"/><stop offset="1" stop-color="#f3c758"/></linearGradient><linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dcebe8"/><stop offset=".5" stop-color="#c3dad8"/><stop offset="1" stop-color="#d4e6e2"/></linearGradient><pattern id="fr" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="2" cy="2" r="1.1" fill="#ffffff" opacity=".5"/><circle cx="5" cy="5" r=".9" fill="#8fb0ae" opacity=".35"/></pattern></defs>',
         f'<rect width="{W}" height="{H}" fill="{c}"/><rect y="0" width="{W}" height="{H}" fill="#0b1533" opacity=".06"/><rect y="962" width="{W}" height="118" fill="#13204d"/><rect y="940" width="{W}" height="24" fill="#fbf8f0" opacity=".7"/>',
         '<rect x="352" y="34" width="672" height="930" fill="#0b1533" opacity=".18"/><rect x="336" y="22" width="672" height="942" fill="#8a5a2b"/><rect x="360" y="46" width="624" height="918" fill="#b07a3c"/>', *(f'<path d="M{x} 46V964" stroke="#a06c32" stroke-width="{w}" opacity=".55"/>' for x, w in ((392, 3), (404, 2), (948, 3), (962, 2), (936, 2))),
         '<rect x="410" y="96" width="524" height="560" fill="#7c4f24"/><rect x="424" y="110" width="496" height="532" fill="url(#gl)"/><rect x="424" y="110" width="496" height="532" fill="url(#fr)"/><path d="M424 110H560L424 420z" fill="#ffffff" opacity=".28"/><path d="M700 642L920 196V330L770 642z" fill="#ffffff" opacity=".18"/>',
         '<rect x="410" y="706" width="524" height="212" fill="#9c6a31"/><rect x="430" y="726" width="484" height="172" fill="#b8823f"/><path d="M430 726H914L900 740H444z" fill="#8a5a2b" opacity=".6"/>',
         '<circle cx="952" cy="694" r="27" fill="#7a4f0c"/><circle cx="949" cy="690" r="25" fill="url(#au)"/><circle cx="941" cy="681" r="7" fill="#fff8dc" opacity=".9"/>']
    for i, s in enumerate(t): e = html.escape(s); y = y0 + i * lh; o.append(f'<g font-family="Lime" font-size="{z:.1f}" text-anchor="middle"><text x="675" y="{y + 4:.1f}" fill="#0b1533" opacity=".28">{e}</text><text x="672" y="{y:.1f}" fill="url(#au)" stroke="#5a3a08" stroke-width="{max(2.5, z * .035):.1f}" style="paint-order:stroke" stroke-linejoin="round">{e}</text></g>')
    yb = y0 + (len(t) - 1) * lh; o.append(f'<path d="M560 {min(yb + 34, 560):.0f}H784" stroke="#8a5a10" stroke-width="3"/>'); o.append(f'<text x="672" y="{min(yb + 80, 612):.0f}" font-size="31" font-weight="500" fill="#4a3108" text-anchor="middle">{html.escape(j.get("small", "please knock"))}</text>')
    n = j.get('noun', ['bluegrey', 'cone', 'square-red']); o += [f'<ellipse cx="176" cy="1008" rx="116" ry="15" fill="#0b1533" opacity=".4"/>', noun(*n, 176 - 160, 1006 - 320, 10), '<text x="1040" y="1046" font-size="29" font-weight="700" fill="#ffeecb" text-anchor="end">@officenoun</text>']
    return f'<svg width="{W}" height="{H}" xmlns="http://www.w3.org/2000/svg">{"".join(o)}</svg>'
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--allow-file-access-from-files']); g = b.new_page(viewport={'width': W, 'height': H})
    for j in J:
        open('/tmp/wk/plate/p.html', 'w').write(f'<meta charset="utf-8"><style>@font-face{{font-family:Lime;src:url(file://{LIM})}}@font-face{{font-family:J;src:url(file://{F % 700});font-weight:700}}@font-face{{font-family:J;src:url(file://{F % 500});font-weight:500}}body{{margin:0}}svg{{display:block;font-family:J}}</style>{door(j)}'); g.goto('file:///tmp/wk/plate/p.html'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(90); g.screenshot(path=f"{D}/plate-{j['n']}.png")
    b.close()
print(len(J), 'doors')
