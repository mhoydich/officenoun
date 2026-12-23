"""writes the /upstairs page from the same floors as the show and the poster"""
import sys, html
from floors import *
OUT = sys.argv[1]
E = html.escape
rows = []
for i, f in enumerate(FLOORS):
    lob = f['n'] == 'L'; out = f['href'].startswith('http')
    small = (f'{f["url"]} · {MINTA[:4]}…{MINTA[-4:]}' if lob else f['url'])
    rows.append(f'<li class="f{f["n"]}" style="--bg:{INK if lob else f["bg"]};--fg:{f["fg"]}"><a href="{E("../desk/" if lob else f["href"])}"><span class="no" aria-hidden="true">{f["n"]}</span><span class="who" aria-hidden="true"><img src="{uri(sprite(f))}" alt="" width="32" height="32"><svg viewBox="-4 -4 208 206">{prop(f["prop"])}</svg></span><span class="say"><b>{E(f["name"])}</b><i>{E(f["line"])}</i><u>{E(small)}</u></span></a></li>')
page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>Upstairs · Office Noun</title>
<meta name="description" content="You came in for the coin. Everything else is upstairs: Nouns Money, the university, the prayer room, the drum, the loom and El Segundo.">
<meta property="og:title" content="you came in for the coin. everything else is upstairs.">
<meta property="og:description" content="the rest of the building, one floor at a time.">
<meta property="og:image" content="https://officenoun.xyz/upstairs/card.jpg">
<meta property="og:image:alt" content="A building seen from the front. Each floor is a different color and has a whole Noun standing in it.">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="upstairs.css">
</head>
<body>
<header><a href="/">office noun</a><a href="/live/">on the air</a></header>
<main>
  <h1>you came in for the coin. <em>everything else is upstairs.</em></h1>
  <nav aria-label="The building"><span class="car" id="car" aria-hidden="true"></span><ol reversed>
{chr(10).join(rows)}
  </ol></nav>
  <section class="also"><h2>Also in the building</h2>
    <p><a href="/two/">Tell two people</a>. <a href="/memo/">Write a memo</a>. <a href="/card/">Make a coin its calling card</a>. <a href="/pm/">Meet the PM</a>. <a href="/network/">See the whole network</a>. <a href="/vault/">Look in the vault</a>. <a href="/live/">The show</a>, six minutes, all day. <a href="/lights/">The lights</a>, one window for every holder. <a href="/13/">The 13th floor</a>. <a href="https://pointcast.xyz/hired">Get hired</a> by typing your name. <a href="/stamps/">Stamp something</a>. <a href="/arcade/">Play something</a>.</p>
    <p><a href="poster.png" download="everything-else-is-upstairs.png">Save the poster</a>. It's cc0, so put it anywhere.</p>
  </section>
  <section class="coin"><h2>About the coin</h2>
    <p>OFFICENOUN is a memecoin this office made on November 12, 2026. It entitles you to nothing, and you could lose all of what you put in. The office holds some, and on some days trades it on a timer. <a href="/desk/">Facts and risk</a>.</p>
    <p><strong>There's no airdrop and no claim page for it.</strong> If a post, a reply or a live stream offers you one, it isn't us, whatever name is on it.</p>
    <p class="addr"><code>{MINTA}</code><button type="button" id="copy">copy address</button></p>
  </section>
</main>
<footer>cc0. official Nouns art, not affiliated with Nouns DAO.</footer>
<script src="upstairs.js"></script>
</body>
</html>
'''
open(OUT + '/index.html', 'w').write(page)
