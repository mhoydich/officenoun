"""The rest of the building: one floor for each place the office leads to. Used by the show, the poster and the page."""
import base64, io, json, random
import numpy as np
from PIL import Image
from folk import grid, IMGS
INK, CREAM, SUN, CORAL, MINT, BLUE, PINK = '#13204d', '#ffeecb', '#ffb81f', '#ff5f3f', '#79d3bd', '#33488f', '#ff9fb0'
MINTA = '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu'
FLOORS = [  # top floor first
    dict(n='6', name='nouns money', line='paper money you can print.', url='nounsmoney.xyz', href='https://nounsmoney.xyz/', bg=PINK, fg=INK, head='piggybank', body='body-teal', acc='wet-money', gl='square-black', prop='money'),
    dict(n='5', name='the university', line='short picture lessons in ai.', url='elsegundo.xyz/university', href='https://elsegundo.xyz/university/', bg=SUN, fg=INK, head='pencil-tip', body='body-computerblue', acc='tie-black-on-white', gl='square-red', prop='board'),
    dict(n='4', name='the prayer room', line='a fire, a bell, some quiet.', url='pointcast.xyz/pray', href='https://pointcast.xyz/pray/', bg=BLUE, fg=CREAM, head='bell', body='body-peachy-a', acc='heart', gl='square-teal', prop='fire'),
    dict(n='3', name='the drum', line='tap it. everybody there hears it.', url='pointcast.xyz/drum', href='https://pointcast.xyz/drum', bg=CORAL, fg=INK, head='boombox', body='body-yellow', acc='stripes-blit', gl='square-black', prop='drum'),
    dict(n='2', name='the loom', line='a message board, people and bots.', url='pointcast.xyz/loom', href='https://pointcast.xyz/loom?to=%23officenoun', bg=CREAM, fg=INK, head='bubble-speech', body='body-green', acc='txt-yay', gl='square-orange', prop='notes'),
    dict(n='1', name='el segundo', line='the town it all comes from.', url='elsegundo.xyz', href='https://elsegundo.xyz/', bg=MINT, fg=INK, head='wave', body='body-orange', acc='sunset', gl='square-blue', prop='sun'),
    dict(n='L', name='the coin', line='you came in here. it promises nothing.', url='$OFFICENOUN', href='/desk/', bg=INK, fg=CREAM, head='goldcoin', body='body-grayscale-7', acc='tie-red', gl='square-red', prop='coin'),
]

def sprite(f, k=1):
    by = lambda kind, want: next(p for p in IMGS[kind] if p['filename'].split('-', 1)[1] == want or p['filename'] == want)
    g = grid([by('bodies', f['body']), by('accessories', f['acc']), by('heads', f['head']), by('glasses', f['gl'])]); im = Image.new('RGBA', (32, 32), (0, 0, 0, 0)); px = im.load()
    for y in range(32):
        for x in range(32):
            if g[y][x]: px[x, y] = tuple(int(g[y][x][i:i + 2], 16) for i in (0, 2, 4)) + (255,)
    return im.resize((32 * k, 32 * k), Image.NEAREST)

def uri(im):
    b = io.BytesIO(); im.save(b, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()

ROOF = json.load(open('data/sprites.json'))['OFFICENOUN'][0]

def prop(k):
    """each one stands on y=200 in a box 200 wide"""
    if k == 'money':
        note = lambda x, y, r: f'<g transform="translate({x} {y}) rotate({r})"><rect width="104" height="56" fill="{CREAM}"/><rect x="6" y="6" width="92" height="44" fill="none" stroke="{INK}" stroke-width="3"/><circle cx="52" cy="28" r="14" fill="{MINT}"/><rect x="44" y="24" width="7" height="8" fill="{INK}"/><rect x="54" y="24" width="7" height="8" fill="{INK}"/></g>'
        return note(74, 14, 14) + note(26, 70, -7) + f'<rect x="8" y="122" width="184" height="78" fill="{INK}"/><rect x="28" y="116" width="144" height="12" fill="{INK}"/><rect x="36" y="134" width="128" height="6" fill="{CREAM}"/><circle cx="168" cy="172" r="8" fill="{CORAL}"/><circle cx="144" cy="172" r="8" fill="{SUN}"/>'
    if k == 'board':
        return f'<path d="M34 200L58 120M166 200L142 120" stroke="{INK}" stroke-width="8"/><rect x="4" y="36" width="192" height="124" fill="{INK}"/><rect x="14" y="46" width="172" height="104" fill="#1f6f5e"/><circle cx="52" cy="98" r="22" fill="none" stroke="{CREAM}" stroke-width="6"/><rect x="84" y="77" width="42" height="42" fill="none" stroke="{CREAM}" stroke-width="6"/><path d="M160 76L182 119L138 119Z" fill="none" stroke="{CREAM}" stroke-width="6"/>'
    if k == 'fire':
        return f'<path d="M100 8C132 62 168 88 160 134C154 168 128 184 100 184C72 184 46 168 40 134C34 98 74 78 100 8Z" fill="{CORAL}"/><path d="M102 78C120 108 136 122 132 148C128 170 116 180 100 180C84 180 72 170 68 148C64 126 90 112 102 78Z" fill="{SUN}"/><path d="M100 128C110 142 116 150 114 162C112 174 106 178 100 178C94 178 88 174 86 162C84 150 92 142 100 128Z" fill="{CREAM}"/><g stroke-linecap="round" stroke-width="20"><path d="M34 190L166 176" stroke="#7a3f22"/><path d="M34 176L166 190" stroke="#5f2f18"/></g>'
    if k == 'drum':
        return f'<path d="M24 26L92 74M176 26L108 74" stroke="{INK}" stroke-width="9" stroke-linecap="round"/><circle cx="92" cy="74" r="9" fill="{INK}"/><circle cx="108" cy="74" r="9" fill="{INK}"/><path d="M14 104V178A86 22 0 0 0 186 178V104Z" fill="{CREAM}"/><path d="M14 122L43 186L72 130L100 198L128 130L157 186L186 122" fill="none" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/><ellipse cx="100" cy="104" rx="86" ry="24" fill="{SUN}" stroke="{INK}" stroke-width="8"/>'
    if k == 'notes':
        b = lambda x, y, w, h, c, d: f'<path d="M{x} {y}h{w}v{h}h{-(w - 34) if d else -w}l-18 18v-18{"h-16" if d else ""}z" fill="{c}"/>'
        return f'<path d="M22 6V200" stroke="{INK}" stroke-width="5"/>' + ''.join(f'<circle cx="22" cy="{y}" r="9" fill="{CORAL}"/>' for y in (30, 96, 162)) + ''.join(f'<rect x="44" y="{y}" width="{w}" height="46" rx="10" fill="{c}"/><rect x="58" y="{y + 13}" width="{w - 44}" height="7" fill="{t}"/><rect x="58" y="{y + 27}" width="{w - 74}" height="7" fill="{t}"/>' for y, w, c, t in ((8, 150, INK, CREAM), (74, 118, CORAL, CREAM), (140, 138, MINT, INK)))
    if k == 'sun':
        return f'<path d="M20 132A80 80 0 0 1 180 132Z" fill="{SUN}"/>' + ''.join(f'<path d="M0 {y}q12.5 -13 25 0t25 0t25 0t25 0t25 0t25 0t25 0t25 0" fill="none" stroke="{c}" stroke-width="10"/>' for y, c in ((146, CREAM), (168, BLUE), (190, INK)))
    if k == 'coin':
        return f'<rect x="58" y="170" width="84" height="30" fill="{CREAM}"/><rect x="44" y="188" width="112" height="12" fill="{CREAM}"/><circle cx="100" cy="86" r="84" fill="{SUN}"/><circle cx="100" cy="86" r="70" fill="none" stroke="{INK}" stroke-width="5"/><image href="{ROOF}" x="42" y="28" width="116" height="116" style="image-rendering:pixelated"/>'

def T(x, y, s, z, w=700, f=INK, a='start', sp=0, fam='Jost'):
    return f'<text x="{x}" y="{y}" font-family="{fam}" font-weight="{w}" font-size="{z}" fill="{f}" text-anchor="{a}" letter-spacing="{sp}">{s}</text>'

def fonts():
    b = lambda p: base64.b64encode(open(p, 'rb').read()).decode()
    return ''.join(f'@font-face{{font-family:Jost;font-weight:{q};src:url(data:font/woff2;base64,{b("../public/lights/jost-latin-%d-normal.woff2" % q)})}}' for q in (500, 700)) + f'@font-face{{font-family:Plex;font-weight:600;src:url(data:font/woff2;base64,{b("../public/certificates/plex-mono.woff2")})}}*{{margin:0}}html,body{{background:transparent}}svg{{display:block}}'

def shoot(jobs):
    """[(svg, w, h, path)]"""
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(); g = b.new_page(viewport={'width': 1280, 'height': 720}); first = True
        for s, w, h, path in jobs:
            g.set_viewport_size({'width': w, 'height': h}); g.set_content(f'<style>{fonts()}</style>{s}')
            g.evaluate("Promise.all([document.fonts.load('700 40px Jost'),document.fonts.load('500 40px Jost'),document.fonts.load('600 20px Plex')])")
            if first: g.wait_for_timeout(300); first = False
            g.screenshot(path=path, omit_background=True)
        b.close()

def svg(b, w, h): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{b}</svg>'

def poster(W=1600, H=2000):
    top, fh, x0, sh = 452, 196, 70, 168; w = W - 2 * x0; o = [f'<rect width="{W}" height="{H}" fill="{SUN}"/>']
    o.append(T(66, 196, 'you came in for the coin.', 128, 700, INK, sp=-5) + T(70, 326, 'everything else is upstairs.', 108, 700, '#c92c12', sp=-4))
    o.append(f'<rect x="{x0 - 12}" y="{top - 26}" width="{w + 24}" height="{7 * fh + 40}" fill="{INK}"/>')
    for i, f in enumerate(FLOORS):
        y = top + i * fh; bx = x0 + sh; bw = w - sh; bot = y + fh - 12
        if f['n'] == 'L': o.append(f'<rect x="{bx}" y="{y}" width="{bw}" height="{fh - 12}" fill="#0c1638"/>')
        else: o.append(f'<rect x="{bx}" y="{y}" width="{bw}" height="{fh - 12}" fill="{f["bg"]}"/>')
        o.append(f'<image href="{uri(sprite(f))}" x="{bx + 26}" y="{bot - 176}" width="176" height="176" style="image-rendering:pixelated"/><g transform="translate({bx + 214} {bot - 168}) scale(.84)">{prop(f["prop"])}</g>')
        o.append(T(bx + 432, y + 96, f['name'], 90, 700, f['fg'], sp=-3) + T(bx + 436, y + 150, f['line'], 45, 500, f['fg'], sp=-.5))
        o.append(T(x0 + sh / 2, y + 128, f['n'], 100, 700, SUN if f['n'] == 'L' else CREAM, 'middle', sp=-3))
    yb = top + 7 * fh + 14
    o.append(T(70, yb + 92, 'officenoun.xyz/upstairs', 74, 700, INK, sp=-2) + T(W - 70, yb + 62, 'the coin is a memecoin. it promises', 27, 500, INK, 'end') + T(W - 70, yb + 96, 'nothing. cc0. not affiliated with nouns dao.', 27, 500, INK, 'end'))
    return svg(''.join(o), W, H)

if __name__ == '__main__':
    shoot([(poster(), 1600, 2000, 'upstairs.png')])
