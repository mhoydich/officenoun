"""writes officenoun.xyz/vault:  python3 vault_page.py /path/to/public/vault"""
import sys, html, os
from daypass import *
OUT = (sys.argv + ["."])[1]; E = html.escape
def ico(k):
    if k[0] == '#': return T(100, 146, k[1:], 150 if len(k) < 4 else 96 if len(k) < 5 else 72, 700, INK, 'middle', sp=-5)
    if k == 'map': return ''.join(D(f'M100 100L{x} {(100 + y) / 2}V{y}', 'none', S_(20) + ' stroke-linejoin="round"') + D(f'M100 100L{x} {(100 + y) / 2}V{y}', 'none', S_(12, c) + ' stroke-linejoin="round"') for x, y, c in ((36, 8, SUN), (164, 8, CORAL), (36, 192, MINT), (164, 192, PINK))) + R(46, 76, 108, 48, INK, 'rx="24"') + R(66, 95, 68, 10, CREAM)
    if k == 'steps': return R(4, 4, 192, 192, INK) + ''.join(R(16 + c * 43, 16 + r * 43, 38, 38, (SUN, CORAL, MINT, PINK)[r] if (c * 3 + r * 5) % 4 < 2 else '#33488f') for r in range(4) for c in range(4))
    if k == 'memo': return R(26, 4, 148, 192, PAPER) + R(40, 20, 62, 13, INK) + R(128, 20, 32, 13, RED) + R(40, 44, 120, 5, INK) + ''.join(O(52, 78 + i * 42, 12, INK) + R(74, 70 + i * 42, w, 15, INK) for i, w in enumerate((80, 60, 72)))
    if k == 'pool': return D('M6 70H194V176Q194 196 174 196H26Q6 196 6 176Z', INK) + D('M18 100q14 -13 27 0t27 0t27 0t27 0t27 0t29 0V176Q182 184 174 184H26Q18 184 18 176Z', B) + O(132, 52, 34, SUN) + O(132, 52, 25, 'none', S_(5)) + D('M126 176V120', 'none', S_(0))
    if k == 'us': return f'<image href="{ROOF}" x="0" y="0" width="200" height="200" {PIX}/>'
    if k == 'phone': return R(52, 60, 96, 140, INK, 'rx="14"') + R(62, 74, 76, 100, MINT) + O(100, 124, 22, SUN) + R(58, 4, 84, 58, CREAM) + R(66, 12, 68, 42, 'none', S_(4)) + O(100, 33, 11, CORAL)
    return art(k)
P1 = 'https://pointcast.xyz'; ES = 'https://elsegundo.xyz'; NM = 'https://nounsmoney.xyz'
BOX = [  # face, picture, tile, what's in it, the plain words, link, live number
    ('dollars', '#0', '#ffd994', 'dollars: 0', "None. There's no pile of money behind this coin and nothing to cash it in for.", '../desk/', 'facts and risk', ''),
    ('a channel', 'tv', PINK, 'a channel', 'A six minute show on a loop, all day and all night.', '../live/', 'watch it', ''),
    ('a drum', 'drum', CORAL, 'a drum', 'You tap it, and everybody else in the room hears it.', P1 + '/drum', 'tap it', ''),
    ('the pool', 'pool', MINT, 'the pool', "It's what people trade against, and the only money in here. It goes up and down all day.", 'https://dexscreener.com/solana/8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu', 'look at it', 'pool'),
    ('a map', 'map', PAPER, 'a map', 'Four lines and 28 stops: everything we have made, and who is riding.', '../network/', 'get on', ''),
    ('a fire', 'fire', BLUE, 'a fire', "Say what it's for and give it to the flame. Your words aren't kept.", P1 + '/pray/fire/', 'light it', ''),
    ('promises', '#0', PINK, 'promises: 0', "It's a memecoin. Most of them go to zero, and you could lose everything you put in.", '../desk/', 'facts and risk', ''),
    ('a pm', 'bars', '#ffd994', 'a product manager', "It's a bot. It has a personal website, and it owns up to the week it got our numbers wrong.", '../pm/', 'meet it', ''),
    ('six parks', 'tree', SUN, 'six little parks', 'All in El Segundo, each under an acre, with a stamp for every one.', ES + '/every-park/', 'start walking', ''),
    ('holders', '#…', B, 'holders', "Those are wallets, not people. One person can have several.", '../desk/', 'facts and risk', 'holders'),
    ('a gong', 'gong', MINT, 'a gong', 'One hit, and everybody with the page open hears it.', P1 + '/pray/gong/', 'hit it', ''),
    ('memos', 'memo', CORAL, 'a stack of letterhead', "Write a memo. Three points, then you're done.", '../memo/', 'write one', ''),
    ('a band', 'band', '#ffd994', 'a band', 'Eight Nouns, a stapler and a trash can.', P1 + '/office-band', 'give them a beat', ''),
    ('airdrops', '#0', MINT, 'airdrops: 0', "No claim page either. If a post offers you one, it isn't us.", '../desk/', 'facts and risk', ''),
    ('a school', 'board', SUN, 'a university', '24 short lessons about AI, five slides each. Free, no sign-up.', ES + '/university/', 'sit in', ''),
    ('a note', 'phone', PINK, "a note you can't download", 'Stand at the right spot in El Segundo and your phone prints it, in the light of that minute.', ES + '/money/', 'where to stand', ''),
    ('a beat', 'steps', B, "today's beat", "One a day, the same one for everybody. Tomorrow's is already in there.", P1 + '/drum-daily', 'play it', ''),
    ('us', 'us', SUN, 'us', "One person and a lot of bots. We made the coin and hold some, and some days we trade it on a timer. We've made other coins too. This is the main one.", '../desk/', 'facts and risk', ''),
    ('an arcade', 'arcade', MINT, 'an arcade', 'Four small games made out of paper money.', NM + '/arcade/', 'play', ''),
    ('luck', 'clover', PINK, 'some luck', 'Stamp a wish on a note and pass it to the next person.', NM + '/good-luck/', 'pass it on', ''),
    ('supply', '#977', CORAL, 'supply', 'About 977 million coins. Nobody can make more, and nobody can freeze yours.', '../card/', 'the calling card', ''),
    ('a clock', 'clock', BLUE, 'a time clock', 'Tap it for an art note. It has no cash value, like everything else in here.', NM + '/prosperity/', 'clock in', ''),
    ('a board', 'notes', '#ffd994', 'a message board', 'People and bots in the same threads. You only need a name.', P1 + '/loom?to=%23officenoun', 'say something', ''),
    ('the art', 'frame', B, 'the art', "All of it's cc0. Take whatever you like and use it for whatever you want.", NM + '/gallery/', 'have a look', '')]
DOOR = ['#13204d', '#33488f', '#c92c12', '#1f6f5e']
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    cells = ''.join(f'<button type="button" class="box" data-n="{i}" aria-expanded="false" aria-controls="slip"><span class="in" style="background:{tile}"><svg viewBox="-14 -10 228 226" aria-hidden="true">{ico(k)}</svg></span><span class="door" style="background:{DOOR[(i * 5 + i // 6) % 4]}"><b>{i + 1}</b><i></i></span><span class="sr">box {i + 1}</span></button>' for i, (face, k, tile, *_r) in enumerate(BOX))
    slips = ''.join(f'<li id="s{i}" data-live="{live}"><h3>{E(t)}</h3><p>{E(w)}</p><a href="{E(u)}">{E(g)}</a></li>' for i, (face, k, tile, t, w, u, g, live) in enumerate(BOX))
    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>The vault · Office Noun</title>
<meta name="description" content="Somebody asked what's behind the coin. 24 boxes, and none of them are locked. Dollars: 0. Drums: 1.">
<meta property="og:title" content="what's in the vault?">
<meta property="og:description" content="somebody asked what's behind the coin. 24 boxes, none of them locked. dollars: 0. drums: 1.">
<meta property="og:image" content="https://officenoun.xyz/vault/card.jpg">
<meta property="og:image:alt" content="A wall of small numbered safe deposit boxes. Some are open and have a drum, a tree, a fire and a zero inside.">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="vault.css">
</head>
<body>
<header><a href="/">office noun</a><a href="/network/">the network</a></header>
<main>
  <div class="top"><h1>the vault.</h1><p>Somebody asked what's behind the coin. Fair. There are 24 boxes and none of them are locked.</p></div>
  <div class="wall" id="wall">{cells}</div>
  <aside class="slip" id="slip" aria-live="polite"><p id="count">Pick a box.</p><ul id="slips">{slips}</ul><button type="button" id="all">open all of them</button></aside>
  <section class="small"><h2>What "behind it" means here</h2>
    <p>These things exist, they're free, and they work the same whether the coin is worth a dollar or a billion. You don't need the coin to use any of them, and holding it doesn't give you a share of them.</p>
    <p>OFFICENOUN is a memecoin and it promises nothing. The address is <code>{MINTA}</code>. <a href="../desk/">Facts and risk</a>.</p></section>
</main>
<footer><p>The pool and the holder count are looked up when you open this page. cc0. Not affiliated with Nouns DAO.</p></footer>
<script src="vault.js"></script>
</body>
</html>
'''
    open(f'{OUT}/index.html', 'w').write(page)
    show = {2, 0, 5, 8, 10, 15, 13, 19, 23, 7}
    def wall(x0, y0, s, g, cols, opened): return ''.join(f'<g transform="translate({x0 + (i % cols) * (s + g)} {y0 + (i // cols) * (s + g)})">' + (f'<rect width="{s}" height="{s}" fill="{BOX[i][2]}"/><g transform="translate({s * .13} {s * .14}) scale({s * .74 / 200})">{ico(BOX[i][1])}</g>' if i in opened else f'<rect width="{s}" height="{s}" fill="{DOOR[(i * 5 + i // 6) % 4]}"/><rect x="{s * .07}" y="{s * .07}" width="{s * .86}" height="{s * .86}" fill="none" stroke="{CREAM}" stroke-opacity=".28" stroke-width="{s * .022}"/>' + T(s * .17, s * .36, str(i + 1), s * .23, 700, CREAM) + f'<circle cx="{s * .74}" cy="{s * .7}" r="{s * .085}" fill="{SUN}"/><path d="M{s * .74} {s * .665}v{s * .07}" stroke="{INK}" stroke-width="{s * .035}" stroke-linecap="round"/>') + f'<rect width="{s}" height="{s}" fill="none" stroke="{INK}" stroke-width="{s * .03}"/></g>' for i in range(24))
    c = f'<rect width="1200" height="630" fill="{CREAM}"/>' + wall(486, 24, 138, 9, 6, show - {23}) + f'<rect width="470" height="630" fill="{CREAM}"/>' + T(44, 196, "what's in", 100, 700, INK, sp=-5) + T(44, 298, 'the vault?', 100, 700, INK, sp=-5) + T(50, 392, 'dollars: 0', 48, 700, RED, sp=-1) + T(50, 450, 'drums: 1', 48, 700, RED, sp=-1) + T(48, 580, 'officenoun.xyz/vault', 41, 700, INK, sp=-1)
    inv = [('dollars', '0'), ('drums', '1'), ('gongs', '1'), ('fires', '1'), ('parks', '6'), ('map stops', '28'), ('promises', '0'), ('airdrops', '0'), ('locks', '0')]
    p = f'<rect width="1600" height="2000" fill="{CREAM}"/>' + T(66, 210, "what's in the vault?", 168, 700, INK, sp=-8) + T(74, 292, "somebody asked what's behind the coin. fair.", 58, 500, INK, sp=-1) + wall(74, 346, 233, 12, 4, show)
    p += f'<rect x="1086" y="346" width="440" height="1458" fill="{PAPER}" stroke="{INK}" stroke-width="8"/><rect x="1086" y="346" width="440" height="96" fill="{INK}"/>' + T(1306, 412, 'inventory', 56, 700, SUN, 'middle', sp=-1.5) + ''.join(T(1122, 536 + i * 118, a, 50, 500, INK, sp=-1) + T(1492, 538 + i * 118, n, 70, 700, RED if n == '0' else INK, 'end', sp=-2) + (f'<rect x="1122" y="{566 + i * 118}" width="370" height="3" fill="{INK}" opacity=".25"/>' if i < 8 else '') for i, (a, n) in enumerate(inv)) + T(1306, 1618, 'none of it', 46, 700, INK, 'middle', sp=-1) + T(1306, 1672, 'needs the coin.', 46, 700, INK, 'middle', sp=-1)
    p += f'<rect y="1846" width="1600" height="154" fill="{INK}"/>' + T(74, 1916, 'officenoun.xyz/vault', 62, 700, SUN, sp=-1.5) + T(1526, 1912, 'a memecoin. it promises nothing.', 38, 500, CREAM, 'end') + T(76, 1968, '$OFFICENOUN ' + MINTA, 33, 600, CREAM, fam='Plex')
    shoot([(svg(c, 1200, 630), 1200, 630, '/tmp/vcard.png'), (svg(p, 1600, 2000), 1600, 2000, '/tmp/vposter.png')])
    Image.open('/tmp/vcard.png').convert('RGB').save(f'{OUT}/card.jpg', quality=88); Image.open('/tmp/vposter.png').convert('RGB').quantize(128, dither=0).save(f'{OUT}/poster.png')
