"""officenoun.xyz/tour: the same building, for anybody.   python3 page.py anybody.json /tmp/fauc/public/tour"""
import sys, os, json, html
sys.path[:0] = ['/tmp/live/renderer', '/tmp/live/renderer/tour']; os.chdir('/tmp/live/renderer')
from rooms import *
from lines_page import WRITE
import folk
OUT = sys.argv[2]; PART = {k: {p['filename']: p for p in folk.IMGS[k]} for k in ('bodies', 'heads', 'glasses')}
def noun(h, b, g):
    gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-' + (g if g.startswith('square') else 'square-' + g)]]); by = {}
    for y in range(32):
        x = 0
        while x < 32:
            c = gr[y][x]; x0 = x
            while x < 32 and gr[y][x] == c: x += 1
            if c: by.setdefault(c, []).append(f'M{x0} {y}h{x-x0}v1h-{x-x0}z')
    return ''.join(f'<path fill="#{c}" d="{"".join(d)}"/>' for c, d in by.items())
GO = {'roof': ('/outside/', 'go outside'), '13': ('/13/', 'have a look anyway'), '12': ('/moon/', 'pick a moonshot'), '11': ('/vault/', 'open a box'), '10': ('/live/', 'watch tv'), '9': ('/grievances/', 'the grievance desk'), '8': ('/greenhouse/', 'plant something'), '7': ('/pets/', 'bring your pet to work'),
      '6': ('/fishbowl/', 'drop your card in'), '5': ('/meeting/', 'walk in late'), '4': ('/drum/', 'tap the drum'), '3': ('/breakroom/', 'pin up a small victory'), '2': ('/printer/', 'print yourself a card'), '1': ('/crew/', 'read the group chat'), 'g': ('/network/', 'see where it goes')}
ALT = {'g': 'The garage. A parking space marked reserved, you, with the outline of a car in it. The attendant is a traffic cone.', '1': 'The lobby. A desk with a bell on it, a stapler on one side and a phone on the other.', '2': 'The print room. A paintbrush running a printer. The card coming out has your name on it.', '3': 'The break room. A doughnut, a coffee machine and one cocktail with an umbrella.', '4': 'The short meeting. A cassette tape and a large drum.',
       '5': 'The other meeting. Four people at a table, somebody at the door, and a clock that says minute 1.', '6': 'The fishbowl. A goldfish looking after a bowl of business cards.', '7': 'The pets department. A dog in security, a cat in sales and an owl on nights.', '8': 'The greenhouse. A bonsai looking after four flowers.', '9': 'Grievances. A fax machine, a bell and a sign that says be brief.', '10': 'The tv studio. A microwave in front of a camera, under a light that says on air.',
       '11': 'The vault. 24 boxes, five of them open. One has a drum in it.', '12': 'The moon desk. A ufo with a telescope and a screen that says 85.', '13': 'Not a floor. The lights are off and there is a ghost in it.', 'roof': 'The roof. A sign that says office noun, with tonight\'s moon behind it.'}
def extra(l):
    if l == '10': return f'<g class="air">{rr(440, 120, 236, 76, 12, RED)}{T(558, 176, "on air", 56, 700, CREAM, "middle", sp=-1.6)}</g>'
    if l == '3': return ''.join(f'<path class="steam" style="--i:{q}" d="M{306+q*18} 366q8 -16 0 -32t0 -32" fill="none" stroke="{CREAM}" stroke-width="5" stroke-linecap="round"/>' for q in range(3))
    if l == '4': return f'<ellipse class="ring" cx="459" cy="294" rx="150" ry="38" fill="none" stroke="{CREAM}" stroke-width="12"/>'
    if l == 'g': return f'<g class="lamps"><circle cx="180" cy="420" r="24" fill="{SUN}"/><circle cx="478" cy="420" r="24" fill="{SUN}"/></g>'
    return ''
def floor(l, title, body, vb):
    u, w = GO[l]; return f'''<section class="floor" id="{'roof' if l == 'roof' else 'f' + l}" data-f="{l}"><b class="no" aria-hidden="true">{'' if l == 'roof' else l}</b><a href="{u}"><svg viewBox="0 0 730 {vb}" role="img" aria-label="{html.escape(ALT[l])}">{body}</svg><span class="go">{w}</span></a></section>'''
rows = []; names = {}
for l, f in zip(LABEL, ROOMS):
    body, title, tc, who = f(); names[l] = title; ppl = ''
    for n, w in enumerate(who): h, b, g, x, z = w[:5]; fy = w[5] if len(w) > 5 else 530; ppl += f'<g transform="translate({x} {fy-32*z:g}) scale({z:g})"><g class="n" style="--i:{n}" shape-rendering="crispEdges">{noun(h, b, g)}</g></g>'
    if l == '5': ppl += f'<g transform="translate(564 370) scale(5)"><g class="n late" shape-rendering="crispEdges">{noun("snowman", "purple", "black")}</g></g>'
    rows.append((l, floor(l, title, ''.join(body) + T(24, 76, title, 66, 700, tc, sp=-2.8) + ppl + extra(l), 530)))
names['roof'] = 'the roof'; r = random.Random(8); stars = ''.join(f'<circle cx="{r.random()*730:.0f}" cy="{r.random()*560:.0f}" r="{r.choice((2,2,3,4))}" fill="{CREAM}" opacity=".8"/>' for _ in range(46))
spots = ''.join(f'<circle cx="{x*240:.0f}" cy="{y*240:.0f}" r="{k*240:.0f}" fill="#f3dca6"/>' for x, y, k in ((-.35, -.3, .2), (.25, -.45, .13), (.35, .1, .24), (-.2, .35, .17), (-.55, .1, .1), (.05, .02, .08), (.1, .62, .12)))
moon = f'<g transform="translate(420 300)"><circle r="240" fill="#1b2856"/><clipPath id="lit"><path id="moon" d="M0-240A240 240 0 0 1 0 240A240 240 0 0 1 0-240"/></clipPath><g clip-path="url(#lit)"><circle r="240" fill="#fff1cf"/>{spots}</g></g>'
roof = stars + moon + ''.join(L(f'M{x} 592V730', STEEL, 9) for x in (54, 210, 362, 514, 670)) + T(362, 580, 'office noun', 124, 700, SUN, 'middle', sp=-5) + R(0, 730, 730, 30, WOOD2)
rows.append(('roof', floor('roof', 'the roof', roof, 760))); rows = rows[::-1]
RIDERS = [('mug', 'grayscale-7', 'black'), ('toaster', 'red', 'black'), ('pizza', 'teal', 'black'), ('cloud', 'gold', 'red'), ('house', 'computerblue', 'black'), ('watermelon', 'grayscale-1', 'black'), ('robot', 'orange', 'black'), ('cake', 'purple', 'red'), ('saguaro', 'red', 'black'), ('duck', 'computerblue', 'black'), ('taxi', 'grayscale-1', 'red'), ('lightning-bolt', 'purple', 'black'), ('beanie', 'green', 'black'), ('otter', 'gold', 'black')]
WHOIS = {'saguaro': 'cactus', 'lightning-bolt': 'lightning bolt'}
floors = '\n'.join(x for _, x in rows); order = [l for l, _ in rows]
direc = ''.join(f'<li><a href="#{"roof" if l == "roof" else "f" + l}"><b>{l}</b>{names[l]}</a></li>' for l in order)
panel = ''.join(f'<button type="button" data-to="{l}" aria-label="{"the roof" if l == "roof" else "the garage" if l == "g" else "floor " + l}">{l}</button>' for l in order[::-1])
PAGE = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>The office tour · Office Noun</title>
<meta name="description" content="Fourteen rooms, one roof and one elevator. It talks. Every room's a real page you can walk into.">
<meta property="og:title" content="the office tour.">
<meta property="og:description" content="fourteen rooms, one roof and one elevator. it talks.">
<meta property="og:image" content="https://officenoun.xyz/tour/card.jpg">
<meta property="og:image:alt" content="The office building, cut open so you can see in. A pink room with a drum, a blue one with a fishbowl, and an elevator with a coffee mug in it.">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="tour.css">
</head>
<body>
<header><a href="/">office noun</a><a href="#directory">directory</a></header>
<main>
  <div class="top"><h1>the office tour.</h1><p>Fourteen rooms, one roof and one elevator. It talks.</p><div class="btns" id="in" hidden><button type="button" id="ride">take the elevator</button><span>or scroll. that's the stairs.</span></div></div>
  <div class="building">
    <div class="shaft"><button type="button" id="car" aria-label="Change who's riding"><span id="n">roof</span><svg viewBox="0 0 32 32" id="who" shape-rendering="crispEdges" aria-hidden="true">{noun(*RIDERS[0])}</svg></button></div>
{floors}
  </div>
  <section id="directory"><h2>directory</h2><ol>{direc}</ol><p>Tap whoever's in the elevator and somebody else gets in. Everybody in the building's a whole Noun, drawn from the official traits. The rooms are ours, and they're free to use.</p><p>There's nothing to buy on any floor of this page.</p></section>
</main>
<footer>cc0. Not affiliated with Nouns DAO.</footer>
<div id="bar" hidden><div class="keys"><button type="button" id="up" aria-label="Up a floor"></button><button type="button" id="down" aria-label="Down a floor"></button></div><p id="cap" role="status"></p><a id="tell" hidden href="https://x.com/intent/post?text=i%20took%20the%20office%20tour.%20they%20don%27t%20stop%20at%2013.%0A%0Aofficenoun.xyz%2Ftour">say you were here</a><button type="button" id="snd" aria-pressed="false">sound off</button><div class="panel">{panel}</div></div>
<script type="module" src="tour.js"></script>
</body>
</html>
'''
open(OUT + '/index.html', 'w').write(PAGE); open(OUT + '/riders.js', 'w').write('// who might be in the elevator. whole Nouns from the official traits, cc0.\nexport const RIDERS = ' + json.dumps([[WHOIS.get(h, h), noun(h, b, g)] for h, b, g in RIDERS], separators=(',', ':')) + ';\n')
open(OUT + '/lines.js', 'w').write('// what the elevator says on each floor. say/<floor>.m4a is the same thing out loud.\nexport const SAID = ' + json.dumps(WRITE, indent=1) + ';\n'); print(len(PAGE), os.path.getsize(OUT + '/riders.js'))
