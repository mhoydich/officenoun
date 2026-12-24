"""the second run of street posters: own scratch folder per country, more lettering, and text that is made to fit."""
import os, sys, re, math, random
CC = os.path.splitext(os.path.basename(sys.argv[0]))[0]
TMPD = f'/tmp/wk/streets/shot-{CC}'; os.environ['SHOTDIR'] = TMPD; os.makedirs(TMPD, exist_ok=True); sys.path[:0] = ['/tmp/live/renderer/train']
from art import *
import art
CA = '8eR2JE36nE1J4DDYJugm5yCE4nxEtkfkoS5eCmcg8UKu'; assert len(CA) == 44
OUT = '/tmp/wk/streets'; W, H = 1200, 1500; NEW = '/tmp/wk/streets3-fonts/node_modules/@fontsource/'

def fonts(*names):
    for n in names:
        fam, _, wt = n.partition('/')
        for d in (NEW, G, J):
            f = f'{d}{fam}/{wt or "400"}.css'
            if os.path.exists(f): art.LINKS += f'<link rel="stylesheet" href="file://{f}">'; break
        else: raise SystemExit('no font ' + n)

def esc(s): return s.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')

def T(x, y, s, size, fill='#000', fam='Jost', wt=400, a='start', mx=None, extra=''):
    """one line of text. mx: the widest it may be, shrunk to fit."""
    m = f' data-max="{mx}"' if mx else ''
    return f'<text x="{x}" y="{y}" font-family="{fam}" font-weight="{wt}" font-size="{size}" fill="{fill}" text-anchor="{a}"{m} {extra}>{esc(s)}</text>'

def nsvg(spec, x, y, s):                                        # a whole noun, top left at x, y, s px a square
    b, h, g = spec; gr = folk.grid([PART['bodies']['body-' + b], PART['heads']['head-' + h], PART['glasses']['glasses-' + g]]); o = []
    for j in range(32):
        i = 0
        while i < 32:
            e = i + 1
            while e < 32 and gr[j][e] == gr[j][i]: e += 1
            if gr[j][i]: o.append(f'<path d="M{x + i * s} {y + j * s}h{(e - i) * s}v{s}h{-(e - i) * s}z" fill="#{gr[j][i].lstrip("#")}"/>')
            i = e
    return f'<g shape-rendering="crispEdges">{"".join(o)}</g>'

FIT = """async()=>{await document.fonts.ready;await Promise.all([...document.fonts].filter(f=>f.status=='unloaded').slice(0,0));
for(const t of document.querySelectorAll('text[data-max]')){const m=+t.dataset.max;let s=+t.getAttribute('font-size');const w=t.getComputedTextLength();if(w>m){t.setAttribute('font-size',(s*m/w).toFixed(2))}}
const out=[];for(const t of document.querySelectorAll('text')){const r=t.getBoundingClientRect();if(r.left<0||r.right>innerWidth+1||r.bottom>innerHeight+4)out.push(t.textContent)}
const bad=[...document.fonts].filter(f=>f.status=='error').map(f=>f.family);return {out,bad}}"""

def render(body, w=W, h=H):
    with Shot() as s:
        g = s.b.new_page(viewport={'width': w, 'height': h}); f = f'{TMPD}/page.html'
        open(f, 'w').write(f'<!doctype html><meta charset="utf-8">{art.LINKS}<style>{art.CSS}body{{margin:0}}svg{{display:block}}text{{white-space:pre}}</style><svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}">{body}</svg>')
        g.goto('file://' + f); g.wait_for_load_state('load'); g.evaluate('document.fonts.ready'); g.wait_for_timeout(250); r = g.evaluate(FIT); g.wait_for_timeout(350)
        if r['out'] or r['bad']: print('CHECK', r)
        o = f'{TMPD}/shot.png'; g.screenshot(path=o); g.close()
    return cv2.imread(o)

def paper(im, seed=1, amount=.035, speck=0.0):                  # tooth, so it did not come off a screen
    rng = np.random.default_rng(seed); h, w = im.shape[:2]; f = im.astype(np.float32)
    grain = cv2.resize(rng.normal(0, 1, (h // 2, w // 2)).astype(np.float32), (w, h)); f *= 1 + grain[..., None] * amount
    if speck: f += cv2.GaussianBlur((rng.random((h, w)) > 1 - speck).astype(np.float32), (3, 3), 0)[..., None] * 90
    return np.clip(f, 0, 255).astype(np.uint8)

def save(im):
    cv2.imwrite(f'{OUT}/{CC}.png', im)
    cv2.imwrite(f'{TMPD}/400.png', cv2.resize(im, (400, round(im.shape[0] * 400 / im.shape[1])), interpolation=cv2.INTER_AREA))
    print('saved', f'{OUT}/{CC}.png', im.shape)
