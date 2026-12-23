"""writes officenoun.xyz/network:  python3 network_page.py /path/to/public/network"""
import sys, html, os
from urllib.parse import quote
from netmap import *
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); E = html.escape
talk = lambda u: 'https://pointcast.xyz/loom?to=' + quote(u, safe='')
lines = []
for name, dom, col, S in LINES:
    li = ''.join(f'<li data-stop="{dom}{p}"><a href="https://{dom}{p}"><b>{E(n)}</b><i>{E(l)}</i></a><a class="talk" href="{talk("https://" + dom + p)}" aria-label="Talk about {E(n)} on the Loom">talk</a></li>' for n, p, l in S)
    lines.append(f'<section style="--c:{col}"><h3>{name}</h3><ol>{li}</ol></section>')
cars = []
glass = ['#8fb4ff', '#ffd994', '#ffb3bf', '#79d3bd', '#ffb3bf', '#8fb4ff']
for r in range(6):
    seats = ''
    for c in range(3):
        i = r * 3 + c; X = 22 + c * 113
        seats += f'<image data-rider="{i}" href="{P(spr(RIDERS[i]))}" x="{X}" y="16" width="111" height="111" {PIX}/>' if i < len(RIDERS) else f'<g class="seat"><path d="M{X + 21} 33h70v48h-70zM{X + 21} 126v-45h70v45" fill="none" stroke="{INK}" stroke-width="4" stroke-dasharray="8 7"/><text x="{X + 56}" y="66" class="yo" text-anchor="middle">you?</text></g>'
    cars.append(f'<svg viewBox="0 0 368 136" aria-hidden="true"><rect width="368" height="136" rx="22" fill="{INK}"/><rect x="8" y="8" width="352" height="120" rx="15" fill="{glass[r]}"/>{seats}</svg>')
page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>The network · Office Noun</title>
<meta name="description" content="Four lines, 28 stops and the people riding them. A map of everything the office makes, from the drum to the parks. Every stop has a thread on the Loom.">
<meta property="og:title" content="the network.">
<meta property="og:description" content="4 lines, 28 stops, 17 riders, 1 empty seat.">
<meta property="og:image" content="https://officenoun.xyz/network/card.jpg">
<meta property="og:image:alt" content="A map with four colored lines meeting at the Loom, and train windows full of Nouns.">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="network.css">
</head>
<body>
<header><a href="/">office noun</a><a href="/upstairs/">upstairs</a></header>
<main>
  <div class="top"><h1>the network.</h1><p>Four lines, 28 stops, and the people riding them. Every stop opens. A stop lights up when somebody's been talking about it on the Loom today.</p></div>
  <div class="find"><form id="form"><label for="who">are you on it?</label><input id="who" maxlength="24" placeholder="your handle" autocapitalize="off" autocomplete="off" spellcheck="false"></form><p id="said" aria-live="polite">The 17 riders are people who talked with us on X this month. Type your handle and we'll look for you.</p></div>
  <svg class="map" viewBox="20 232 1560 1684" role="group" aria-label="Map of the network">{inner(True)}</svg>
  <div class="cars">{"".join(cars)}</div>
  <div class="lines">{"".join(lines)}</div>
  <div class="more"><h2>got a stop?</h2><p>If you've made a place that belongs on this map, tell us on the Loom. It's a public message board, and you only need a name.</p><p><a class="go" href="{HUB[1]}">put it on the loom</a><a class="go two" href="poster.png" download="the-network.png">save the map</a></p></div>
</main>
<footer><p>We list places, never handles: the page only knows what your Noun looks like, and what you type stays on your screen. If you're riding and want off, say so and you're off. One stop is a memecoin, and it promises nothing. cc0. Not affiliated with Nouns DAO.</p></footer>
<script src="../billion/data.js"></script><script src="../two/two.js"></script><script src="network.js"></script>
</body>
</html>
'''
open(f'{OUT}/index.html', 'w').write(page)
c = f'<rect width="1200" height="630" fill="{PAPER}"/><g transform="translate(330 -362) scale(.635)">{inner()}</g><rect width="470" height="630" fill="{PAPER}"/>' + T(46, 200, 'the', 150, 700, INK, sp=-8) + T(46, 330, 'network.', 122, 700, INK, sp=-6) + T(52, 404, '4 lines, 28 stops,', 44, 500, INK) + T(52, 456, '17 riders, 1 empty seat.', 44, 500, INK) + T(50, 574, 'officenoun.xyz/network', 42, 700, RED, sp=-1)
shoot([(poster(), 1600, 2000, '/tmp/net.png'), (svg(c, 1200, 630), 1200, 630, '/tmp/netcard.png')])
sheet = Image.new('RGBA', (32 * len(RIDERS), 32), (0, 0, 0, 0))
for i, n in enumerate(RIDERS): sheet.paste(Image.fromarray(spr(n)[:, :, [2, 1, 0, 3]]), (i * 32, 0))
sheet.save(f'{OUT}/riders.png'); Image.open('/tmp/net.png').convert('RGB').quantize(128, dither=0).save(f'{OUT}/poster.png'); Image.open('/tmp/netcard.png').convert('RGB').save(f'{OUT}/card.jpg', quality=88)
