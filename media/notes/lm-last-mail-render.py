# Month desk check-in Mon 2026-12-21. Renderer = claude/source/mood.py with the Dec 18 changes
# (face None skips the big number; each text line must fit the 108px box). Only NOTES differ.
import json, os, hashlib, base64, sys
from PIL import Image
OUT = os.path.dirname(os.path.abspath(__file__)) + '/out'
D = json.load(open('/tmp/nm/img.json')); PAL = D['palette']; BG = D['bgcolors']; IM = D['images']

def decode(hexs):
    b = bytes.fromhex(hexs[2:] if hexs.startswith('0x') else hexs)
    top, right, bottom, left = b[1], b[2], b[3], b[4]
    px = {}; x = left; y = top
    for i in range(5, len(b), 2):
        n, c = b[i], b[i + 1]
        while n > 0:
            run = min(n, right - x)
            if c != 0:
                for k in range(run): px[(x + k, y)] = PAL[c]
            x += run; n -= run
            if x >= right: x = left; y += 1
    return px

def find(kind, name):
    for e in IM[kind]:
        f = e['filename']
        if f == name or f.split('-', 1)[-1] == name: return e
    raise KeyError(name)

def noun(body, acc, head, glasses):
    px = {}
    for kind, name in (('bodies', body), ('accessories', acc), ('heads', head), ('glasses', glasses)):
        px.update(decode(find(kind, name)['data']))
    return px

W, H, S = 240, 135, 10
F = {
'A':"01110 10001 10001 11111 10001 10001 10001",'B':"11110 10001 10001 11110 10001 10001 11110",
'C':"01111 10000 10000 10000 10000 10000 01111",'D':"11110 10001 10001 10001 10001 10001 11110",
'E':"11111 10000 10000 11110 10000 10000 11111",'F':"11111 10000 10000 11110 10000 10000 10000",
'G':"01111 10000 10000 10011 10001 10001 01111",'H':"10001 10001 10001 11111 10001 10001 10001",
'I':"11111 00100 00100 00100 00100 00100 11111",'J':"00111 00010 00010 00010 00010 10010 01100",
'K':"10001 10010 10100 11000 10100 10010 10001",'L':"10000 10000 10000 10000 10000 10000 11111",
'M':"10001 11011 10101 10101 10001 10001 10001",'N':"10001 11001 10101 10011 10001 10001 10001",
'O':"01110 10001 10001 10001 10001 10001 01110",'P':"11110 10001 10001 11110 10000 10000 10000",
'Q':"01110 10001 10001 10001 10101 10010 01101",'R':"11110 10001 10001 11110 10100 10010 10001",
'S':"01111 10000 10000 01110 00001 00001 11110",'T':"11111 00100 00100 00100 00100 00100 00100",
'U':"10001 10001 10001 10001 10001 10001 01110",'V':"10001 10001 10001 10001 10001 01010 00100",
'W':"10001 10001 10001 10101 10101 11011 10001",'X':"10001 10001 01010 00100 01010 10001 10001",
'Y':"10001 10001 01010 00100 00100 00100 00100",'Z':"11111 00001 00010 00100 01000 10000 11111",
'0':"01110 10001 10011 10101 11001 10001 01110",'1':"00100 01100 00100 00100 00100 00100 01110",
'2':"01110 10001 00001 00010 00100 01000 11111",'3':"11110 00001 00001 01110 00001 00001 11110",
'4':"00010 00110 01010 10010 11111 00010 00010",'5':"11111 10000 11110 00001 00001 10001 01110",
'6':"00110 01000 10000 11110 10001 10001 01110",'7':"11111 00001 00010 00100 01000 01000 01000",
'8':"01110 10001 10001 01110 10001 10001 01110",'9':"01110 10001 10001 01111 00001 00010 01100",
' ':"00000 00000 00000 00000 00000 00000 00000",'.':"00000 00000 00000 00000 00000 01100 01100",
'-':"00000 00000 00000 11111 00000 00000 00000",':':"00000 01100 01100 00000 01100 01100 00000",
}
def hexrgb(h): return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))
def lum(h):
    r, g, b = hexrgb(h); return 0.299*r + 0.587*g + 0.114*b
CREAM = 'fffdf2'

class Note:
    def __init__(s): s.g = {}
    def rect(s, x, y, w, h, c):
        for j in range(y, y+h):
            for i in range(x, x+w):
                if 0 <= i < W and 0 <= j < H: s.g[(i, j)] = c
    def text(s, x, y, t, c, k=1):
        for ch in t:
            for j, r in enumerate(F[ch].split()):
                for i, b in enumerate(r):
                    if b == '1': s.rect(x+i*k, y+j*k, k, k, c)
            x += 6*k
    def tw(s, t, k=1): return len(t)*6*k - k
    def image(s, scale=S):
        im = Image.new('RGB', (W, H), hexrgb(CREAM)); p = im.load()
        for (x, y), c in s.g.items(): p[x, y] = hexrgb(c)
        return im if scale == 1 else im.resize((W*scale, H*scale), Image.NEAREST)

def build(n):
    N = Note(); field = n['field']; assert field in PAL and n['bg'] in BG
    ink = '000000' if lum(field) > 140 else 'ffffff'
    red = n['serialink']; assert red in PAL
    N.rect(6, 6, 228, 123, '000000'); N.rect(9, 9, 222, 117, field)
    N.rect(12, 12, 102, 102, '000000'); N.rect(15, 15, 96, 96, n['bg'])
    for (x, y), c in noun(*n['noun']).items(): N.rect(15+x*3, 15+y*3, 3, 3, c)
    X = 120; R = 227
    N.text(X, 12, 'NOUNS MONEY', ink, 1)
    N.text(R - N.tw(n['series']) + 1, 12, n['series'], ink, 1)
    N.rect(X, 22, R-X+1, 1, ink)
    name = n['name']; k = 3
    while N.tw(name, k) > R-X+1: k -= 1
    N.text(X, 27, name, ink, k)
    y = 27 + 7*k + 5
    for line in n['lines']:
        assert N.tw(line) <= R-X+1, ('line too wide', line)
        N.text(X, y, line, ink, 1); y += 10
    N.rect(X, y, R-X+1, 1, ink); y += 5
    N.text(X, y, n['serial'], red, 1)
    if n['face'] is not None:
        d = str(n['face']); k = 4
        while N.tw(d, k) > 70: k -= 1
        N.text(R - N.tw(d, k) + 1, 114 - 7*k, d, ink, k)
    N.text(X, 107, n.get('count', '1 OF 1'), ink, 1)
    N.text(12, 117, 'ENJOY.', ink, 1)
    fp = 'ART NOTE  NO CASH VALUE  CC0'
    N.text(R - N.tw(fp) + 1, 117, fp, ink, 1)
    bad = [c for c in set(N.g.values()) - {CREAM} if c not in PAL and c not in BG]; assert not bad, bad
    return N

NOTES = [
 # Dec 18 draft, rendered again only to check this renderer matches (sha 5689b022...)
 dict(file='lm-last-mail-draft', series='LM', name='LAST MAIL', lines=['PAY TO WHOEVER', 'WROTE BACK', 'GOOD FOR THE LAST', 'POST BEFORE BREAK'],
      serial='NM-LM-12242026', face=None, count='100 EDITIONS', field='0b5027', serialink='4bea69', bg='d5d7e1',
      noun=('body-darkbrown', 'accessory-snowflake', 'head-mug', 'glasses-square-red')),
 # Dec 21: made out to the two people who wrote back all month (Opus weekly plan change, m_374s296s71)
 dict(file='lm-last-mail', series='LM', name='LAST MAIL', lines=['PAY TO DRCHRIS.TEZ', 'AND ZABO.TEZ', 'GOOD FOR THE LAST', 'POST BEFORE BREAK'],
      serial='NM-LM-12242026', face=None, count='100 EDITIONS', field='0b5027', serialink='4bea69', bg='d5d7e1',
      noun=('body-darkbrown', 'accessory-snowflake', 'head-mug', 'glasses-square-red')),
]
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for n in NOTES:
        N = build(n)
        N.image().save(f"{OUT}/{n['file']}.png")
        N.image(1).save(f"{OUT}/{n['file']}.webp", lossless=True, method=6)
        b = open(f"{OUT}/{n['file']}.webp", 'rb').read()
        print(n['file'], len(b), hashlib.sha256(b).hexdigest(), len(base64.b64encode(b)))
