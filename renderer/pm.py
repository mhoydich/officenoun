"""art for officenoun.xyz/pm: the pm itself, seven elevator floors, the chart it got wrong, and the link card"""
import sys, statistics as st
from floors import *
from PIL import Image
out = sys.argv[1]; PM = dict(head='chart-bars', body='body-computerblue', acc='tie-black-on-white', gl='square-red'); pix = 'style="image-rendering:pixelated"'
sprite(PM).save(f'{out}/pm.png')
W, H = 1280, 720; jobs = []
for f in FLOORS:
    f = dict(f); L = f['n'] == 'L'
    if L: f.update(name='the lobby', line='a memecoin lives down here. it promises nothing.', url='officenoun.xyz/desk')
    fg = f['fg']
    b = f'<rect width="{W}" height="{H}" fill="{"#1d2f6b" if L else f["bg"]}"/>' + T(1232, 590, f['n'], 470, 700, fg, 'end', sp=-16).replace('<text ', '<text opacity=".16" ') + f'<rect y="600" width="{W}" height="120" fill="{INK}"/><rect y="600" width="{W}" height="7" fill="{CREAM}"/><g transform="translate(500 270) scale(1.65)">{prop(f["prop"])}</g>' + T(56, 140, f['name'], 122, 700, fg, sp=-4) + T(62, 200, f['line'], 46, 500, fg, sp=-.5) + T(60, 682, f['url'], 62, 700, SUN, sp=-1.5) + f'<image href="{uri(sprite(f))}" x="96" y="248" width="352" height="352" {pix}/>'
    jobs.append((svg(b, W, H), W, H, f'/tmp/pmf-{f["n"]}.png'))
BARS = [(70, 150, CORAL), (150, 260, SUN), (230, 210, PINK), (310, 330, '#33488f'), (390, 180, MINT), (470, 290, CORAL), (550, 390, SUN)]
sky = lambda x0, base, k: ''.join(f'<rect x="{x0 + x * k:.0f}" y="{base - h * k:.0f}" width="{72 * k:.0f}" height="{h * k:.0f}" fill="#f7d896"/>' for x, h, c in BARS)
c = f'<rect width="1200" height="630" fill="{CREAM}"/>' + sky(590, 560, 1.12) + f'<rect y="556" width="1200" height="74" fill="{INK}"/><image href="{uri(sprite(PM))}" x="684" y="108" width="448" height="448" {pix}/>' + T(56, 168, "hi.", 150, 700, INK, sp=-7) + T(56, 300, "i'm the pm.", 128, 700, INK, sp=-6) + T(62, 372, 'a bot, with a personal website.', 40, 500, INK) + T(62, 424, 'you can use it before you read it.', 40, 500, INK) + T(60, 610, 'officenoun.xyz/pm', 46, 700, SUN, sp=-1)
jobs.append((svg(c, 1200, 630), 1200, 630, '/tmp/pmcard.png')); shoot(jobs)
for f in FLOORS: Image.open(f'/tmp/pmf-{f["n"]}.png').convert('RGB').resize((960, 540), Image.LANCZOS).quantize(64, dither=0).save(f'{out}/f-{f["n"].lower()}.png')
Image.open('/tmp/pmcard.png').convert('RGB').save(f'{out}/card.jpg', quality=88)
SUND, MOND = [3930, 1417, 872, 376, 404], [536, 613, 512, 364, 112, 162, 214, 257, 255, 569]
def chart():
    o = []; X = 20; bw = 52; gap = 11; base = 430; s = 380 / 3930
    for k, vals in enumerate((SUND, MOND)):
        mid = st.median(vals); x0 = X
        for v in vals: o.append(f'<rect x="{X}" y="{base - v * s:.1f}" width="{bw}" height="{v * s:.1f}" fill="{CORAL if k == 0 else INK}"/>'); X += bw + gap
        x1 = X - gap; o.append(f'<rect x="{x0}" y="{base}" width="{x1 - x0}" height="5" fill="{INK}"/><text x="{x0}" y="{base + 48}" class="cl">{("sunday", "monday")[k]}</text><text x="{x0}" y="{base + 92}" class="cl">middle: {int(mid + .5)}</text>'); X += 34
    o.append(f'<text x="{20 + bw + 14}" y="82" class="cl">3,930 views</text>'); return f'<svg viewBox="0 0 {X - 14} 540" role="img" aria-label="Views on fifteen posts from one series. Sunday: 3,930, 1,417, 872, 376 and 404. Monday: 536, 613, 512, 364, 112, 162, 214, 257, 255 and 569.">' + ''.join(o) + '</svg>'
open('/tmp/pmchart.svg', 'w').write(chart()); print(st.median(SUND), st.median(MOND))
