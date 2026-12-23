"""for threads that ask for it: an honest shill.   python3 shill.py outdir"""
from school3 import *
def body(top):
    o = []; y = top + 46; w = 716
    L = [('what we have', MINT, INK, ['a six minute show', 'a drum we all share', '28 stops on a map', 'about 330 wallets', 'a noun for your name']), ("what we don't", CORAL, PAPER, ['a roadmap', 'an airdrop', 'a promise', 'influencers', 'a reason to go up'])]
    for i, (h, c, f, it) in enumerate(L):
        x = 64 + i * (w + 40); o.append(R(x, y, w, 960, c) + T(x + 40, y + 104, h, 82, 700, f, sp=-3) + R(x + 40, y + 140, w - 80, 7, f))
        for j, t in enumerate(it):
            Y = y + 246 + j * 146; o.append((D(f'M{x + 48} {Y - 22}l20 22l38 -50', 'none', S_(14, f) + ' stroke-linecap="square"') if i == 0 else D(f'M{x + 50} {Y - 48}l46 46M{x + 96} {Y - 48}l-46 46', 'none', S_(14, f) + ' stroke-linecap="square"')) + T(x + 134, Y, t, min(56, 54), 700, f, sp=-1.4))
    return ''.join(o)
def shill(no='shill'):
    s = frame('', SUN, INK, ['you said shill.', "here's an honest one."], ["we made the coin and we hold some. the pool is about", '$10k deep, so go easy. you can use all of it for free.'], '', 'officenoun.xyz/desk', N('boombox', 'body-red', 'tie-black-on-white', 'square-blue'), body, ac=CORAL)
    return s.replace(flap('night school', 64, 21), flap('office noun', 64, 21)).replace(flap('no ', W - 64 - 3 * 58 + 6, 21), flap('hi', W - 64 - 2 * 58 + 6, 21))
if __name__ == '__main__':
    shoot([(shill(), W, H, '/tmp/ns-shill.png')]); Image.open('/tmp/ns-shill.png').convert('RGB').quantize(200, dither=0).save(sys.argv[1] + '/shill.png')
    Image.open('/tmp/ns-shill.png').convert('RGB').resize((800, 1000), Image.LANCZOS).save('/tmp/ns.jpg', quality=90)
